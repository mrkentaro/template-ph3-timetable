import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";

import type { Course } from "../types.ts";
import type { Entry, EntryStatus } from "../api/entries.ts";
import { MyTimetablePage } from "./MyTimetablePage.tsx";

function course(
  id: number,
  name: string,
  overrides: Partial<Course> = {}
): Course {
  return {
    id,
    code: `TS${String(id).padStart(3, "0")}`,
    name,
    teacher: "テスト教員",
    day: 1,
    period: 1,
    room: "J201",
    credits: 2,
    required: false,
    ...overrides,
  };
}

function entry(
  id: number,
  status: EntryStatus,
  entryCourse: Course
): Entry {
  return {
    id,
    status,
    course: entryCourse,
  };
}

type MockApiOptions = {
  courses: Course[];
  entries?: Entry[];
  entriesAfterCreate?: Entry[];
};

function mockApi({
  courses,
  entries = [],
  entriesAfterCreate,
}: MockApiOptions) {
  let entriesRequestCount = 0;
  let createRequestCount = 0;

  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async (input, init) => {
      const url =
        input instanceof Request
          ? input.url
          : String(input);

      const method = (
        init?.method ??
        (input instanceof Request ? input.method : "GET")
      ).toUpperCase();

      if (url.includes("/sanctum/csrf-cookie")) {
        return new Response(null, { status: 204 });
      }

      if (
        url.includes("/api/me/entries") &&
        method === "POST"
      ) {
        createRequestCount += 1;

        const body = JSON.parse(String(init?.body)) as {
          course_id: number;
        };

        const createdCourse = courses.find(
          (item) => item.id === body.course_id
        );

        return Response.json(
          {
            data: {
              id: 999,
              status: "pending",
              course: createdCourse,
            },
          },
          { status: 201 }
        );
      }

      if (url.includes("/api/me/entries")) {
        const data =
          entriesRequestCount === 0
            ? entries
            : entriesAfterCreate ?? entries;

        entriesRequestCount += 1;

        return Response.json({ data });
      }

      if (url.includes("/api/courses")) {
        return Response.json({ data: courses });
      }

      throw new Error(`想定していない通信です: ${method} ${url}`);
    })
  );

  return {
    createRequestCount: () => createRequestCount,
    entriesRequestCount: () => entriesRequestCount,
  };
}

async function renderPage(options: MockApiOptions) {
  const requests = mockApi(options);
  const user = userEvent.setup();

  render(<MyTimetablePage />);

  await screen.findByRole("heading", {
    name: "自分の時間割",
  });

  return { user, requests };
}

async function selectCourse(
  user: ReturnType<typeof userEvent.setup>,
  courseId: number
) {
  await user.selectOptions(
    screen.getByLabelText("授業"),
    String(courseId)
  );
}

test("申請中の授業と重なる授業を選ぶと重なっている授業名が警告に表示される", async () => {
  const registered = course(1, "プログラミング入門");
  const candidate = course(2, "経済学入門");
  const { user } = await renderPage({
    courses: [registered, candidate],
    entries: [entry(1, "pending", registered)],
  });

  await selectCourse(user, candidate.id);

  expect(screen.getByRole("alert")).toHaveTextContent(
    "重なっている授業：プログラミング入門"
  );
});

test("承認済みの授業と重なる授業を選ぶと重なっている授業名が警告に表示される", async () => {
  const registered = course(1, "プログラミング入門");
  const candidate = course(2, "経済学入門");
  const { user } = await renderPage({
    courses: [registered, candidate],
    entries: [entry(1, "approved", registered)],
  });

  await selectCourse(user, candidate.id);

  expect(screen.getByRole("alert")).toHaveTextContent(
    "プログラミング入門"
  );
});

test("却下済みの授業と同じ曜日・時限の授業は重複と判定されない", async () => {
  const rejected = course(1, "却下された授業");
  const candidate = course(2, "登録できる授業");
  const { user } = await renderPage({
    courses: [rejected, candidate],
    entries: [entry(1, "rejected", rejected)],
  });

  await selectCourse(user, candidate.id);

  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "時間割に入れる" })
  ).toBeEnabled();
});

test("重複する授業を選んでいる間は時間割に入れるボタンを押せない", async () => {
  const registered = course(1, "登録済みの授業");
  const candidate = course(2, "重複する授業");
  const { user, requests } = await renderPage({
    courses: [registered, candidate],
    entries: [entry(1, "pending", registered)],
  });

  await selectCourse(user, candidate.id);

  const button = screen.getByRole("button", {
    name: "時間割に入れる",
  });

  expect(button).toBeDisabled();
  await user.click(button);
  expect(requests.createRequestCount()).toBe(0);
});

test("曜日を選ぶと重複する授業の選択肢に重なっている授業名が表示される", async () => {
  const registered = course(1, "登録済みの授業");
  const candidate = course(2, "候補の授業");
  await renderPage({
    courses: [registered, candidate],
    entries: [entry(1, "approved", registered)],
  });

  expect(
    screen.getByRole("option", {
      name: "1限 候補の授業（登録済みの授業と重複）",
    })
  ).toBeInTheDocument();
});

test("重ならない授業を選び直すと警告が消えて登録ボタンが有効になる", async () => {
  const registered = course(1, "登録済みの授業");
  const conflict = course(2, "重複する授業");
  const safe = course(3, "重ならない授業", { period: 2 });
  const { user } = await renderPage({
    courses: [registered, conflict, safe],
    entries: [entry(1, "pending", registered)],
  });

  await selectCourse(user, conflict.id);
  expect(screen.getByRole("alert")).toBeInTheDocument();

  await selectCourse(user, safe.id);

  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "時間割に入れる" })
  ).toBeEnabled();
});

test("重ならない授業は時間割に登録できる", async () => {
  const candidate = course(1, "登録する授業");
  const { user, requests } = await renderPage({
    courses: [candidate],
  });

  await selectCourse(user, candidate.id);
  await user.click(
    screen.getByRole("button", { name: "時間割に入れる" })
  );

  expect(
    await screen.findByText("授業を申請しました。")
  ).toBeInTheDocument();
  expect(requests.createRequestCount()).toBe(1);
  expect(requests.entriesRequestCount()).toBe(2);
});

test("授業を登録した後は新しい申請中の授業が次の重複判定に反映される", async () => {
  const created = course(1, "新しく登録した授業");
  const nextCandidate = course(2, "次に選ぶ授業");
  const { user } = await renderPage({
    courses: [created, nextCandidate],
    entriesAfterCreate: [entry(99, "pending", created)],
  });

  await selectCourse(user, created.id);
  await user.click(
    screen.getByRole("button", { name: "時間割に入れる" })
  );
  await screen.findByText("授業を申請しました。");

  await selectCourse(user, nextCandidate.id);

  expect(screen.getByRole("alert")).toHaveTextContent(
    "新しく登録した授業"
  );
});

test("曜日が異なる授業は重複と判定されない", async () => {
  const registered = course(1, "月曜日の授業");
  const candidate = course(2, "火曜日の授業", { day: 2 });
  const { user } = await renderPage({
    courses: [registered, candidate],
    entries: [entry(1, "pending", registered)],
  });

  await user.selectOptions(screen.getByLabelText("曜日"), "2");
  await selectCourse(user, candidate.id);

  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("時限が異なる授業は重複と判定されない", async () => {
  const registered = course(1, "1限の授業");
  const candidate = course(2, "2限の授業", { period: 2 });
  const { user } = await renderPage({
    courses: [registered, candidate],
    entries: [entry(1, "approved", registered)],
  });

  await selectCourse(user, candidate.id);

  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("教室が異なっても同じ曜日・時限の授業は重複と判定される", async () => {
  const registered = course(1, "J201の授業", { room: "J201" });
  const candidate = course(2, "A101の授業", { room: "A101" });
  const { user } = await renderPage({
    courses: [registered, candidate],
    entries: [entry(1, "approved", registered)],
  });

  await selectCourse(user, candidate.id);

  expect(screen.getByRole("alert")).toHaveTextContent("J201の授業");
});

test("複数の履修と重なる場合は重なっている授業名がすべて表示される", async () => {
  const first = course(1, "申請中の授業");
  const second = course(2, "承認済みの授業");
  const candidate = course(3, "重複する候補");
  const { user } = await renderPage({
    courses: [first, second, candidate],
    entries: [
      entry(1, "pending", first),
      entry(2, "approved", second),
    ],
  });

  await selectCourse(user, candidate.id);

  await waitFor(() => {
    expect(screen.getByRole("alert")).toHaveTextContent(
      "申請中の授業、承認済みの授業"
    );
  });
});
