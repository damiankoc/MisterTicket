export function decodeJwtPayload(token: string): any | null {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + (4 - (base64.length % 4)) % 4, '=');
    const json = atob(padded);
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function getRolesFromToken(token: string): string[] {
  const p = decodeJwtPayload(token);
  if (!p) return [];

  const r =
    p['role'] ??
    p['roles'] ??
    p['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'];

  if (!r) return [];
  return Array.isArray(r) ? r : [r];
}
