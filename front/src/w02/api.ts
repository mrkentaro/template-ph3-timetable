import type { Course } from "../w01/timetable.ts";
import type { FetchFn } from "./fake-api.ts";

export type LoadResult =
  | { ok: true; courses: Course[] }
  | { ok: false; reason: "server" | "network" }
  | { ok: false; reason: "invalid"; ids: number[] };

export function isCourse(value: unknown): value is Course {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const days: unknown[] = [1, 2, 3, 4, 5];

  return (
    "id" in value && typeof value.id === "number" &&
    "code" in value && typeof value.code === "string" &&
    "name" in value && typeof value.name === "string" &&
    "teacher" in value &&
    (typeof value.teacher === "string" || value.teacher === null) &&
    "day" in value && days.includes(value.day) &&
    "period" in value && typeof value.period === "number" &&
    "room" in value && typeof value.room === "string" &&
    "credits" in value && typeof value.credits === "number" &&
    "required" in value && typeof value.required === "boolean"
  );
}

export async function loadCourses(fetchFn: FetchFn): Promise<LoadResult> {
  let response: Response;

  try {
    response = await fetchFn("/api/courses");
  } catch {
    return { ok: false, reason: "network" };
  }

  if (!response.ok) {
    return { ok: false, reason: "server" };
  }

  let body: unknown;

  try {
    body = await response.json();
  } catch {
    return { ok: false, reason: "invalid", ids: [] };
  }

  if (!Array.isArray(body)) {
    return { ok: false, reason: "invalid", ids: [] };
  }

  const courses: Course[] = [];
  const ids: number[] = [];
  let invalid = false;

  for (const value of body) {
    if (isCourse(value)) {
      courses.push(value);
    } else {
      invalid = true;

      if (
        typeof value === "object" &&
        value !== null &&
        "id" in value &&
        typeof value.id === "number"
      ) {
        ids.push(value.id);
      }
    }
  }

  if (invalid) {
    return { ok: false, reason: "invalid", ids: ids };
  }

  return { ok: true, courses: courses };
}

