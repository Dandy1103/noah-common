export interface SessionCheckOptions {
  reuseResult?: boolean;
  redirectOnNetworkError?: boolean;
  requestOptions?: RequestInit;
}

export function sendToLogin(): void {
  const next = location.pathname + location.search;
  location.replace('/auth/login?' + new URLSearchParams({ next }));
}

export function createSessionCheck({
  reuseResult = false,
  redirectOnNetworkError = false,
  requestOptions = { credentials: 'same-origin', cache: 'no-store' },
}: SessionCheckOptions = {}): () => Promise<boolean> {
  async function check(): Promise<boolean> {
    const response = await fetch('/api/session', requestOptions).catch(() => null);
    if (response?.status === 401 || (!response && redirectOnNetworkError)) sendToLogin();
    return response?.ok ?? false;
  }

  if (!reuseResult) return check;

  let result: Promise<boolean> | undefined;
  return () => (result ??= check());
}
