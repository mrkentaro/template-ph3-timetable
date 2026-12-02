import type { Course } from "../types.ts";
import { isCourse } from "../w02/api.ts";

export type Review = {
  id: number;
  body: string;
  author: string;
  created_at: string;
};

export type CourseDetail = Course & {
  tags: string[];
  reviews: Review[];
};

export type ApiResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      reason: "network" | "server" | "invalid" | "notFound";
    };

function isReview(value: unknown): value is Review {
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
    "body" in value &&
    typeof value.body === "string" &&
    "author" in value &&
    typeof value.author === "string" &&
    "created_at" in value &&
    typeof value.created_at === "string"
  );
}

function isCourseDetail(
  value: unknown
): value is CourseDetail {
  if (!isCourse(value)) {
    return false;
  }

  return (
    "tags" in value &&
    Array.isArray(value.tags) &&
    value.tags.every(
      (tag: unknown) => typeof tag === "string"
    ) &&
    "reviews" in value &&
    Array.isArray(value.reviews) &&
    value.reviews.every(isReview)
  );
}

function isCourseArray(
  value: unknown
): value is Course[] {
  return Array.isArray(value) && value.every(isCourse);
}

async function fetchData<T>(
  url: string,
  validate: (value: unknown) => value is T
): Promise<ApiResult<T>> {
  let response: Response;

  try {
    response = await fetch(url);
  } catch {
    return { ok: false, reason: "network" };
  }

  // W7で追加：404を区別する
  if (response.status === 404) {
    return { ok: false, reason: "notFound" };
  }

  if (!response.ok) {
    return { ok: false, reason: "server" };
  }

  let body: unknown;

  try {
    body = await response.json();
  } catch {
    return { ok: false, reason: "invalid" };
  }

  if (
    typeof body !== "object" ||
    body === null ||
    Array.isArray(body) ||
    !("data" in body)
  ) {
    return { ok: false, reason: "invalid" };
  }

  if (!validate(body.data)) {
    return { ok: false, reason: "invalid" };
  }

  return {
    ok: true,
    data: body.data,
  };
}

export function fetchCourses(): Promise<ApiResult<Course[]>> {
  return fetchData("/api/courses", isCourseArray);
}

export function fetchCourseDetail(
  id: number
): Promise<ApiResult<CourseDetail>> {
  return fetchData(`/api/courses/${id}`, isCourseDetail);
}
