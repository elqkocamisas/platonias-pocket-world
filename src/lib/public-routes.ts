const PUBLIC_ROUTES = new Set(["/auth", "/reset-password", "/privacidad", "/terminos"]);

export function isPublicRoute(pathname: string): boolean {
  return PUBLIC_ROUTES.has(pathname);
}
