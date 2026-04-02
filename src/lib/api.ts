const rawApiBaseUrl = (import.meta.env.VITE_API_BASE_URL || "").trim();
const API_BASE_URL = rawApiBaseUrl.replace(/\/+$/, "");

export function apiUrl(path: string): string {
  if (!path.startsWith("/")) {
    throw new Error(`apiUrl expects an absolute path, got: ${path}`);
  }
  return API_BASE_URL ? `${API_BASE_URL}${path}` : path;
}

export function buildShareLink(token: string): string {
  const basePath = (import.meta.env.BASE_URL || "/").replace(/\/?$/, "/");
  return `${window.location.origin}${basePath}#/share/${token}`;
}
