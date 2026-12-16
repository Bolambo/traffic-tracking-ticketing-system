const fineNumberFormat = new Intl.NumberFormat("en-NG", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatViolationFine(amount: number): string {
  return `NGN ${fineNumberFormat.format(amount)}`;
}

export function formatViolationStatus(isActive: boolean): string {
  return isActive ? "Active" : "Inactive";
}
