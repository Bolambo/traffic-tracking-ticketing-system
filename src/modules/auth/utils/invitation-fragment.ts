export type InvitationSessionTokens = {
  accessToken: string;
  refreshToken: string;
};

export function getInvitationSessionTokens(fragment: string): InvitationSessionTokens | null {
  if (!fragment.startsWith("#") || fragment.length > 16384) {
    return null;
  }

  const parameters = new URLSearchParams(fragment.slice(1));
  const accessToken = parameters.get("access_token");
  const refreshToken = parameters.get("refresh_token");

  if (
    parameters.get("type") !== "invite" ||
    parameters.get("token_type") !== "bearer" ||
    parameters.has("error") ||
    parameters.has("error_description") ||
    !accessToken ||
    accessToken.length > 8192 ||
    !refreshToken ||
    refreshToken.length > 4096
  ) {
    return null;
  }

  return { accessToken, refreshToken };
}
