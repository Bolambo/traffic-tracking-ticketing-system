type ReportRpcError = {
  code?: string | null;
  message?: string | null;
  details?: string | null;
  hint?: string | null;
};

type ReportRpcResponse = { error: ReportRpcError | null };
type ReportName = "tickets" | "payments";

function sanitizeDiagnosticText(value: unknown): string | null {
  if (typeof value !== "string" || !value) return null;

  return value
    .replace(/https?:\/\/[^\s"'<>]+/gi, "[redacted-url]")
    .replace(/\bBearer\s+\S+/gi, "Bearer [redacted]")
    .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, "[redacted-token]")
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[redacted-email]")
    .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\b/gi, "[redacted-id]")
    .replace(/\bFailing row contains\s*\([^)]*\)/gi, "[redacted-row]")
    .replace(/\bKey\s*\([^)]*\)\s*=\s*\([^)]*\)/gi, "[redacted-row-value]")
    .replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`/g, "[redacted-value]")
    .replace(/\b(?:p_)?(?:email|phone|address|full[_ -]?name|offender[_ -]?name|vehicle[_ -]?registration(?:[_ -]?number)?|registration[_ -]?number|search|password|token|secret|authorization|cookie)\b\s*[:=]\s*[^\s,;]+/gi, "[redacted-field]=[redacted]")
    .replace(/(?<!\w)\+?\d[\d(). -]{6,}\d(?!\w)/g, "[redacted-number]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 500);
}

function safeCode(value: unknown): string | null {
  return typeof value === "string" && /^[A-Z0-9_-]{1,32}$/i.test(value) ? value : null;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : "A non-Error exception was thrown.";
}

function isNetworkException(error: unknown): boolean {
  const message = errorText(error);
  return /fetch|network|socket|timed?\s*out|connection|econn|enotfound|eai_again/i.test(message);
}

function logReportRpcFailure(
  report: ReportName,
  rpc: string,
  failureType: "returned_rpc_error" | "thrown_network_exception" | "thrown_exception",
  error: ReportRpcError | unknown,
) {
  const rpcError = failureType === "returned_rpc_error" && typeof error === "object" && error !== null
    ? error as ReportRpcError
    : null;
  const thrownMessage = rpcError ? null : errorText(error);

  console.warn("[phase9-report-rpc]", {
    report,
    rpc,
    failureType,
    code: rpcError ? safeCode(rpcError.code) : null,
    message: sanitizeDiagnosticText(rpcError?.message ?? thrownMessage),
    details: sanitizeDiagnosticText(rpcError?.details),
    hint: sanitizeDiagnosticText(rpcError?.hint),
  });
}

export async function withReportRpcDiagnostics<T extends ReportRpcResponse>(
  report: ReportName,
  rpc: string,
  call: () => PromiseLike<T>,
): Promise<T> {
  let result: T;
  try {
    result = await call();
  } catch (error) {
    logReportRpcFailure(report, rpc,
      isNetworkException(error) ? "thrown_network_exception" : "thrown_exception", error);
    throw error;
  }

  if (result.error) logReportRpcFailure(report, rpc, "returned_rpc_error", result.error);
  return result;
}
