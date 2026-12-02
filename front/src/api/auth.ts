import { apiRequest } from "./client.ts";

export type User = {
  id: number;
  name: string;
  email: string;
};

export async function getUser(): Promise<User | null> {
  const response = await apiRequest("/api/user");

  if (response.status === 401) return null;

  if (!response.ok) {
    throw new Error("ユーザー情報を取得できませんでした");
  }

  return await response.json();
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