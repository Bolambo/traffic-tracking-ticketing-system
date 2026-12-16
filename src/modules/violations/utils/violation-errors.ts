export function getViolationSaveError(code: unknown): string {
  if (code === "23505") {
    return "A violation with that name already exists, ignoring letter case. Choose a different name.";
  }
  if (code === "42501") {
    return "You are not authorized to change violation configuration.";
  }
  return "The violation could not be saved. Check the information and try again.";
}

export function getViolationStatusError(code: unknown): string {
  if (code === "42501") {
    return "You are not authorized to change violation status.";
  }
  return "Violation status could not be changed. Check your access and try again.";
}
