import "server-only";

export function getAppUrl(path: string): string {
  const configuredUrl = process.env.APP_BASE_URL?.trim();
  const baseUrlValue = configuredUrl || (process.env.NODE_ENV === "development" ? "http://localhost:3000" : "");

  if (!baseUrlValue || !path.startsWith("/") || path.startsWith("//")) {
    throw new Error("The application base URL is not configured.");
  }

  const baseUrl = new URL(baseUrlValue);

  if (
    !["http:", "https:"].includes(baseUrl.protocol) ||
    baseUrl.pathname !== "/" ||
    baseUrl.search ||
    baseUrl.hash ||
    baseUrl.username ||
    baseUrl.password ||
    (process.env.NODE_ENV === "production" && baseUrl.protocol !== "https:")
  ) {
    throw new Error("The application base URL is invalid.");
  }

  return new URL(path, baseUrl.origin).toString();
}
