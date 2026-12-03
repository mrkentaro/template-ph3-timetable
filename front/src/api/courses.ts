import type { Course } from "../types.ts";
import { isCourse } from "../w02/api.ts";
import { apiRequest } from "./client.ts";
export type Review = {
  id: number;
  body: string;
  author: string;
  created_at: string;
};

export type ReviewPermission =
  | "guest"
  | "not_approved"
  | "already_reviewed"
  | "allowed";

export type CourseDetail = Course & {
  tags: string[];
  reviews: Review[];
  review_permission?: ReviewPermission;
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
    value.reviews.every(isReview) &&
    (
      !("review_permission" in value) ||
      value.review_permission === "guest" ||
      value.review_permission === "not_approved" ||
      value.review_permission === "already_reviewed" ||
      value.review_permission === "allowed"
    )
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
    response = await apiRequest(url);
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
  response = await apiRequest(url, {
    method,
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
// W12：レビュー送信結果の型
export type CreateReviewResult =
  | {
      ok: true;
      data: Review;
    }
  | {
      ok: false;
      message: string;
    };

// W12：レビューを投稿する
export async function createReview(
  courseId: number,
  text: string
): Promise<CreateReviewResult> {
  let response: Response;

  try {
    response = await apiRequest(
      `/api/courses/${courseId}/reviews`,
      {
        method: "POST",
        body: JSON.stringify({
          body: text,
        }),
      }
    );
  } catch {
    return {
      ok: false,
      message: "通信に失敗しました。もう一度お試しください",
    };
  }

  // 401：未ログイン
  if (response.status === 401) {
    return {
      ok: false,
      message: "ログインしてください",
    };
  }

  // 403：受講が承認されていない
  if (response.status === 403) {
    return {
      ok: false,
      message:
        "受講が承認された授業にだけレビューを書けます",
    };
  }

  // 404：授業が存在しない
  if (response.status === 404) {
    return {
      ok: false,
      message: "授業が見つかりません",
    };
  }

  // 422：文字数や重複などの入力エラー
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
          message:
            body.errors.body?.[0] ??
            "レビューの入力内容を確認してください",
        };
      }
    } catch {
      // JSONが正しくない場合は下のエラーを返す
    }

    return {
      ok: false,
      message: "レビューの入力内容を確認してください",
    };
  }

  // 201以外は失敗
  if (response.status !== 201) {
    return {
      ok: false,
      message: "レビューの送信に失敗しました",
    };
  }

  // 201：投稿成功
  try {
    const body: unknown = await response.json();

    if (
      typeof body === "object" &&
      body !== null &&
      "data" in body &&
      isReview(body.data)
    ) {
      return {
        ok: true,
        data: body.data,
      };
    }
  } catch {
    // JSONが正しくない場合は下のエラーを返す
  }

  return {
    ok: false,
    message: "レビューのデータに不備があります",
  };
}