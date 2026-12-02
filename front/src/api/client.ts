let onUnauthorized: () => void = () => {};

export function setOnUnauthorized(
  handler: () => void
) {
  onUnauthorized = handler;
}

function getCsrfToken(): string {
  const cookie = document.cookie
    .split("; ")
    .find((row) => row.startsWith("XSRF-TOKEN="));

  if (!cookie) return "";

  return decodeURIComponent(
    cookie.substring("XSRF-TOKEN=".length)
  );
}

export async function apiRequest(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const method = (options.method ?? "GET").toUpperCase();

  const headers = new Headers(options.headers);

  headers.set("Accept", "application/json");

  if (options.body) {
    headers.set("Content-Type", "application/json");
  }

  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    const csrfResponse = await apiRequest(
      "/sanctum/csrf-cookie"
    );

    if (!csrfResponse.ok) {
      throw new Error("CSRFトークンを取得できませんでした");
    }

    headers.set("X-XSRF-TOKEN", getCsrfToken());
  }

  const response = await fetch(url, {
    ...options,
    method,
    headers,
    credentials: "include",
  });

  if (response.status === 401) {
    onUnauthorized();
  }

  return response;
}