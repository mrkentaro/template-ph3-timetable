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
export type CourseInput = {
  code: string;
  name: string;
  teacher: string | null;
  day: number | null;
  period: number | null;
  room: string;
  credits: number | null;
  required: boolean;
};

export type CourseErrors = Record<string, string[]>;

export type SaveCourseResult =
  | { ok: true; data: Course }
  | {
      ok: false;
      reason: "validation";
      errors: CourseErrors;
    }
  | {
      ok: false;
      reason: "network" | "server" | "invalid" | "notFound";
    };

function isCourseErrors(
  value: unknown
): value is CourseErrors {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    return false;
  }

  return Object.values(value).every(
    (messages: unknown) =>
      Array.isArray(messages) &&
      messages.every(
        (message: unknown) =>
          typeof message === "string"
      )
  );
}

async function saveCourse(
  url: string,
  method: "POST" | "PATCH",
  input: Partial<CourseInput>
): Promise<SaveCourseResult> {
  let response: Response;

  try {
    response = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(input),
    });
  } catch {
    return { ok: false, reason: "network" };
  }

  if (response.status === 404) {
    return { ok: false, reason: "notFound" };
  }

  if (response.status === 422) {
    try {
      const body: unknown = await response.json();

      if (
        typeof body === "object" &&
        body !== null &&
        "errors" in body &&
        isCourseErrors(body.errors)
      ) {
        return {
          ok: false,
          reason: "validation",
          errors: body.errors,
        };
      }
    } catch {
      return { ok: false, reason: "invalid" };
    }

    return { ok: false, reason: "invalid" };
  }

  const expectedStatus = method === "POST" ? 201 : 200;

  if (response.status !== expectedStatus) {
    return { ok: false, reason: "server" };
  }

  try {
    const body: unknown = await response.json();

    if (
      typeof body === "object" &&
      body !== null &&
      "data" in body &&
      isCourse(body.data)
    ) {
      return {
        ok: true,
        data: body.data,
      };
    }

    return { ok: false, reason: "invalid" };
  } catch {
    return { ok: false, reason: "invalid" };
  }
}

export function createCourse(
  input: CourseInput
): Promise<SaveCourseResult> {
  return saveCourse(
    "/api/courses",
    "POST",
    input
  );
}

export function updateCourse(
  id: number,
  input: Partial<CourseInput>
): Promise<SaveCourseResult> {
  return saveCourse(
    `/api/courses/${id}`,
    "PATCH",
    input
  );
}