import type { ViolationTypeRow } from "@/types/database";

export type ViolationEditableRecord = Pick<
  ViolationTypeRow,
  "id" | "name" | "description" | "fine_amount"
>;
