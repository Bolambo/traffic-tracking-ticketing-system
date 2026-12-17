import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

import { canReadPayments, canRecordPayments } from "../../src/modules/payments/utils/payment-access.ts";
import { parsePaymentAmount, parsePaymentMethod, paymentMethodLabel, validatePaymentInput } from "../../src/modules/payments/schemas/payment-input.ts";

const ticketId = "76000000-0000-4000-8000-000000000001";

test("payment access is limited to active-profile authorization for Administrator and Finance roles", () => {
  for (const role of ["administrator", "finance_officer"]) {
    assert.equal(canReadPayments(role), true);
    assert.equal(canRecordPayments(role), true);
  }
  assert.equal(canReadPayments("traffic_officer"), false);
  assert.equal(canRecordPayments("traffic_officer"), false);
});

test("payment amount accepts exact positive decimal strings with at most two places", () => {
  assert.equal(parsePaymentAmount("875.5"), "875.50");
  assert.equal(parsePaymentAmount("875.50"), "875.50");
  assert.equal(parsePaymentAmount("9999999999.99"), "9999999999.99");
});

test("payment amount rejects zero, negative, excessive precision, grouping, exponent and over-range values", () => {
  for (const amount of ["0", "0.00", "-1", "1.001", "1,000.00", "1e3", "10000000000.00", "", "  "]) {
    assert.equal(parsePaymentAmount(amount), null, `Expected ${amount} to be rejected`);
  }
});

test("payment input validates method, ticket identifier and optional transaction reference", () => {
  const valid = validatePaymentInput({ ticketId, amount: "875.50", method: "bank_transfer", transactionReference: " Bank Ref 1 " });
  assert.equal(valid.success, true);
  if (valid.success) {
    assert.equal(valid.data.amount, "875.50");
    assert.equal(valid.data.transactionReference, "Bank Ref 1");
  }
  assert.equal(validatePaymentInput({ ticketId, amount: "875.50", method: "gateway" }).success, false);
  assert.equal(validatePaymentInput({ ticketId: "bad-id", amount: "875.50", method: "cash" }).success, false);
  assert.equal(validatePaymentInput({ ticketId, amount: "875.50", method: "cash", transactionReference: "x".repeat(121) }).success, false);
  assert.equal(validatePaymentInput({ ticketId, amount: "875.50", method: "cash", transactionReference: "bad\nref" }).success, false);
});

test("only the four approved manual payment methods are accepted and clearly labeled", () => {
  assert.deepEqual(["bank_transfer", "pos", "cash", "other"].map(parsePaymentMethod), ["bank_transfer", "pos", "cash", "other"]);
  assert.deepEqual(["bank_transfer", "pos", "cash", "other"].map(paymentMethodLabel), ["Bank Transfer", "POS", "Cash", "Other"]);
});

test("payment application routes and actions enforce active Admin/Finance authorization", async () => {
  const [history, record, detail, receipt, action, auth, recordForm] = await Promise.all([
    readFile(new URL("../../src/app/(dashboard)/payments/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../../src/app/(dashboard)/payments/new/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../../src/app/(dashboard)/payments/[paymentId]/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../../src/app/(dashboard)/payments/[paymentId]/receipt/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../../src/modules/payments/actions/payments.ts", import.meta.url), "utf8"),
    readFile(new URL("../../src/modules/payments/services/payment-authorization.ts", import.meta.url), "utf8"),
    readFile(new URL("../../src/modules/payments/components/payment-record-form.tsx", import.meta.url), "utf8"),
  ]);
  assert.match(history, /requirePaymentReadAccess/);
  assert.match(record, /requirePaymentRecordAccess/);
  assert.match(detail, /requirePaymentReadAccess/);
  assert.match(receipt, /requirePaymentReadAccess/);
  assert.match(action, /requirePaymentRecordAccess/);
  assert.match(action, /rpc\("record_ticket_payment"/);
  assert.match(auth, /requireActiveProfile/);
  assert.match(auth, /canReadPayments/);
  assert.match(auth, /canRecordPayments/);
  assert.match(recordForm, /submissionInFlight = useRef\(false\)/);
  assert.match(recordForm, /disabled=\{pending\}/);
});

test("payment migration enforces atomic full payment, uniqueness, role checks, RLS and immutable receipts", async () => {
  const migration = await readFile(new URL("../../supabase/migrations/20261217000200_create_payments_and_receipts.sql", import.meta.url), "utf8");
  assert.match(migration, /ticket_id uuid not null unique references public\.tickets \(id\) on delete restrict/i);
  assert.match(migration, /amount numeric\(12, 2\) not null check \(amount > 0\)/i);
  assert.match(migration, /payment_reference text not null unique/i);
  assert.match(migration, /receipt_reference text not null unique/i);
  assert.match(migration, /select ticket\.\* into v_ticket[\s\S]*for update/i);
  assert.match(migration, /p_amount <> v_ticket\.fine_amount_snapshot/i);
  assert.match(migration, /insert into public\.payments[\s\S]*update public\.tickets set status = 'paid'[\s\S]*insert into public\.activity_logs/i);
  assert.match(migration, /payment\.recorded_by = \(select auth\.uid\(\)\)/i);
  assert.match(migration, /profile\.role in \('administrator'::public\.app_role, 'finance_officer'::public\.app_role\)/i);
  assert.match(migration, /payments_prevent_mutation/i);
  assert.match(migration, /alter table public\.payments enable row level security/i);
  assert.match(migration, /payments_select_active_admin_finance/i);
  assert.match(migration, /grant select on table public\.payments to authenticated/i);
  assert.match(migration, /revoke all on table public\.payments from public, anon, authenticated, service_role/i);
  assert.match(migration, /ticket\.status <> 'cancelled'/i);
  assert.match(migration, /set search_path = ''/i);
  assert.doesNotMatch(migration, /create extension|http\.request|net\./i);
});

test("payment SQL test covers rollback, roles, amount mismatch, duplicate and cancelled tickets", async () => {
  const sql = await readFile(new URL("../../supabase/tests/payment_permissions_check.sql", import.meta.url), "utf8");
  assert.match(sql, /phase8-payment-admin@example\.test/);
  assert.match(sql, /phase8-payment-finance@example\.test/);
  assert.match(sql, /phase8-payment-officer@example\.test/);
  assert.match(sql, /phase8-payment-inactive@example\.test/);
  assert.match(sql, /v_amount\s*\+\s*1/);
  assert.match(sql, /A duplicate payment was accepted/);
  assert.match(sql, /A cancelled ticket accepted payment/);
  assert.match(sql, /Traffic Officers cannot record payments/);
  assert.match(sql, /Traffic Officer RLS exposed payment rows/);
  assert.match(sql, /inactive accounts cannot record payments/);
  assert.match(sql, /Inactive-account RLS exposed payment rows/);
  assert.match(sql, /anonymous users cannot execute payment reads/);
  assert.match(sql, /Administrator can record\/manage payment history/);
  assert.match(sql, /v_total_before_admin_payment/);
  assert.match(sql, /count\(\*\) from public\.payments where ticket_id in/);
  assert.match(sql, /array_agg\(value\.enumlabel::text order by value\.enumsortorder\)/i);
  assert.match(sql, /rollback;\s*$/i);
});

test("receipt presents generated references, ticket identity, amount, method, time and recorder", async () => {
  const receipt = await readFile(new URL("../../src/modules/payments/components/receipt-document.tsx", import.meta.url), "utf8");
  for (const field of ["receipt_reference", "payment_reference", "ticket_reference", "offender_name", "vehicle_registration_number", "violation_name_snapshot", "payment.amount", "payment.method", "payment.paid_at", "payment.recorder_name", "Payment status"]) {
    assert.ok(receipt.includes(field), `Receipt must display ${field}`);
  }
});
