import type { Course } from "../types.ts";
import { isCourse } from "../w02/api.ts";
import { apiRequest } from "./client.ts";

export type EntryStatus =
  | "pending"
  | "approved"
  | "rejected";

export type Entry = {
  id: number;
  status: EntryStatus;
  course: Course;
};

function isEntry(value: unknown): value is Entry {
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
    "status" in value &&
    (
      value.status === "pending" ||
      value.status === "approved" ||
      value.status === "rejected"
    ) &&
    "course" in value &&
    isCourse(value.course)
  );
}

export async function loadEntries(): Promise<Entry[]> {
  const response = await apiRequest("/api/me/entries");

  if (!response.ok) {
    throw new Error("時間割を取得できませんでした");
  }

  const body: unknown = await response.json();

  if (
    typeof body !== "object" ||
    body === null ||
    !("data" in body) ||
    !Array.isArray(body.data) ||
    !body.data.every(isEntry)
  ) {
    throw new Error("時間割のデータ形式が正しくありません");
  }

  return body.data;
}

export async function createEntry(
  courseId: number
): Promise<Response> {
  return apiRequest("/api/me/entries", {
    method: "POST",
    body: JSON.stringify({
      course_id: courseId,
    }),
  });
}

export async function deleteEntry(
  id: number
): Promise<Response> {
  return apiRequest(`/api/me/entries/${id}`, {
    method: "DELETE",
  });
}