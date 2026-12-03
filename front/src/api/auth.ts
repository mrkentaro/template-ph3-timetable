import { apiRequest } from "./client.ts";

export type User = {
  id: number;
  name: string;
  email: string;
  is_admin: boolean;
};

export function isUser(value: unknown): value is User {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    return false;
  }

  return (
    "id" in value &&
    typeof value.id === "number" &&
    "name" in value &&
    typeof value.name === "string" &&
    "email" in value &&
    typeof value.email === "string" &&
    "is_admin" in value &&
    typeof value.is_admin === "boolean"
  );
}

export async function getUser(): Promise<User | null> {
  const response = await apiRequest("/api/user");

  if (response.status === 401) return null;

  if (!response.ok) {
    throw new Error("ユーザー情報を取得できませんでした");
  }

  const body: unknown = await response.json();

  if (!isUser(body)) {
    throw new Error("ユーザー情報の形式が正しくありません");
  }

  return body;
}

export async function login(
  email: string,
  password: string
): Promise<Response> {
  return apiRequest("/api/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function logout(): Promise<Response> {
  return apiRequest("/api/logout", {
    method: "POST",
  });
}
