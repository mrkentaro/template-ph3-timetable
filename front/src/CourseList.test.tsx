import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { it, expect, vi } from "vitest";

import { AuthProvider } from "./auth/AuthContext.tsx";
import { router as appRouter } from "./routes.tsx";

// テスト用の授業データ
const course = {
  id: 1,
  code: "CS101",
  name: "プログラミング入門",
  teacher: "前田 光",
  day: 1,
  period: 1,
  room: "J201",
  credits: 2,
  required: true,
};

const courses = [
  course,
  {
    ...course,
    id: 2,
    code: "DB210",
    name: "データベース論",
    day: 2,
    room: "J201",
  },
  {
    ...course,
    id: 3,
    code: "SE300",
    name: "ゼミ",
    day: 5,
    room: "A101",
  },
  {
    ...course,
    id: 4,
    code: "EC100",
    name: "経済学入門",
    day: 1,
    room: "A101",
  },
];

// APIの通信結果を再現する共通処理
function mockApi(
  courseResponse: () => Promise<Response>,
) {
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async (input) => {
      const url =
        input instanceof Request
          ? input.url
          : String(input);

      // 学生としてログインしている状態
      if (url.includes("/api/user")) {
        return Response.json({
          id: 1,
          name: "テスト学生",
          email: "student@example.com",
          is_admin: false,
        });
      }

      // 授業一覧の取得
      if (url.includes("/api/courses")) {
        return courseResponse();
      }

      // その他のAPI
      return Response.json({
        data: [],
      });
    }),
  );
}

// 授業一覧画面を表示する
function renderList(initialEntry = "/courses") {
  const router = createMemoryRouter(appRouter.routes, {
    initialEntries: [initialEntry],
  });

  render(
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>,
  );

  return router;
}

function mockCourses(data = courses) {
  mockApi(async () => Response.json({ data }));
}

// 01 APIの返事が届くまでは読み込み中と表示する
it("APIの応答が届くまでは読み込み中と表示される", async () => {
  let resolveResponse: (response: Response) => void =
    () => {};

  const pendingResponse = new Promise<Response>(
    (resolve) => {
      resolveResponse = resolve;
    },
  );

  mockApi(() => pendingResponse);

  renderList();

  expect(
    await screen.findByText(/読み込み中/),
  ).toBeInTheDocument();

  // APIからデータが届いた状態にする
  resolveResponse(
    Response.json({
      data: [course],
    }),
  );

  expect(
    await screen.findByText("プログラミング入門"),
  ).toBeInTheDocument();
});

// 02 サーバーエラーの場合
it("500が返ったらサーバーエラーの理由を表示する", async () => {
  mockApi(async () => {
    return new Response(null, {
      status: 500,
    });
  });

  renderList();

  expect(
    await screen.findByText(/サーバー|server/i),
  ).toBeInTheDocument();
});

// 03 通信エラーの場合
it("通信に失敗したら通信エラーの理由を表示する", async () => {
  mockApi(async () => {
    throw new TypeError("Failed to fetch");
  });

  renderList();

  expect(
    await screen.findByText(/通信|ネットワーク|network/i),
  ).toBeInTheDocument();
});

// 04 正常に授業を取得した場合
it("正常に取得した授業が一覧に表示される", async () => {
  mockApi(async () => {
    return Response.json({
      data: [course],
    });
  });

  renderList();

  expect(
    await screen.findByText("プログラミング入門"),
  ).toBeInTheDocument();

  expect(
    screen.queryByText(/読み込み中/),
  ).not.toBeInTheDocument();
});

it("条件を指定していない場合はすべての授業が表示される", async () => {
  mockCourses();
  renderList();

  for (const item of courses) {
    expect(await screen.findByText(item.name)).toBeInTheDocument();
  }
});

it("曜日を選択するとその曜日の授業だけが表示される", async () => {
  mockCourses();
  renderList();
  const user = userEvent.setup();

  await user.selectOptions(await screen.findByLabelText("曜日で絞り込む"), "2");

  expect(screen.getByText("データベース論")).toBeInTheDocument();
  expect(screen.queryByText("プログラミング入門")).not.toBeInTheDocument();
});

it("学年を選択するとその学年の授業だけが表示される", async () => {
  mockCourses();
  renderList();
  const user = userEvent.setup();

  await user.selectOptions(await screen.findByLabelText("学年で絞り込む"), "2");

  expect(screen.getByText("データベース論")).toBeInTheDocument();
  expect(screen.queryByText("経済学入門")).not.toBeInTheDocument();
});

it("教室を選択するとその教室の授業だけが表示される", async () => {
  mockCourses();
  renderList();
  const user = userEvent.setup();

  await user.selectOptions(await screen.findByLabelText("教室で絞り込む"), "J201");

  expect(screen.getByText("プログラミング入門")).toBeInTheDocument();
  expect(screen.getByText("データベース論")).toBeInTheDocument();
  expect(screen.queryByText("経済学入門")).not.toBeInTheDocument();
});

it("2つの条件を選択すると両方に一致する授業だけが表示される", async () => {
  mockCourses();
  renderList();
  const user = userEvent.setup();

  await user.selectOptions(await screen.findByLabelText("曜日で絞り込む"), "1");
  await user.selectOptions(screen.getByLabelText("教室で絞り込む"), "A101");

  expect(screen.getByText("経済学入門")).toBeInTheDocument();
  expect(screen.queryByText("ゼミ")).not.toBeInTheDocument();
});

it("3つの条件を選択するとすべてに一致する授業だけが表示される", async () => {
  mockCourses();
  renderList();
  const user = userEvent.setup();

  await user.selectOptions(await screen.findByLabelText("曜日で絞り込む"), "1");
  await user.selectOptions(screen.getByLabelText("学年で絞り込む"), "1");
  await user.selectOptions(screen.getByLabelText("教室で絞り込む"), "A101");

  expect(screen.getByText("経済学入門")).toBeInTheDocument();
  expect(screen.queryByText("プログラミング入門")).not.toBeInTheDocument();
});

it("条件を選択するとURLに反映される", async () => {
  mockCourses();
  const router = renderList();
  const user = userEvent.setup();

  await user.selectOptions(await screen.findByLabelText("学年で絞り込む"), "2");

  expect(router.state.location.search).toBe("?grade=2");
});

it("1つの条件を変更してもほかの条件がURLに残る", async () => {
  mockCourses();
  const router = renderList("/courses?day=1&grade=1");
  const user = userEvent.setup();

  await user.selectOptions(await screen.findByLabelText("教室で絞り込む"), "J201");

  expect(router.state.location.search).toContain("day=1");
  expect(router.state.location.search).toContain("grade=1");
  expect(router.state.location.search).toContain("room=J201");
});

it("1つの条件を解除してもほかの条件がURLに残る", async () => {
  mockCourses();
  const router = renderList("/courses?day=1&grade=1&room=J201");
  const user = userEvent.setup();

  await user.selectOptions(await screen.findByLabelText("学年で絞り込む"), "");

  expect(router.state.location.search).toContain("day=1");
  expect(router.state.location.search).not.toContain("grade=");
  expect(router.state.location.search).toContain("room=J201");
});

it("条件付きURLからアクセスすると選択欄と授業一覧へ反映される", async () => {
  mockCourses();
  renderList("/courses?day=2&grade=2&room=J201");

  expect(await screen.findByLabelText("曜日で絞り込む")).toHaveValue("2");
  expect(screen.getByLabelText("学年で絞り込む")).toHaveValue("2");
  expect(screen.getByLabelText("教室で絞り込む")).toHaveValue("J201");
  expect(screen.getByText("データベース論")).toBeInTheDocument();
  expect(screen.queryByText("プログラミング入門")).not.toBeInTheDocument();
});

it("すべての条件を解除すると全授業が表示される", async () => {
  mockCourses();
  const router = renderList("/courses?day=1&grade=1&room=J201");
  const user = userEvent.setup();

  await user.selectOptions(await screen.findByLabelText("曜日で絞り込む"), "");
  await user.selectOptions(screen.getByLabelText("学年で絞り込む"), "");
  await user.selectOptions(screen.getByLabelText("教室で絞り込む"), "");

  expect(router.state.location.search).toBe("");
  for (const item of courses) {
    expect(screen.getByText(item.name)).toBeInTheDocument();
  }
});

it("教室の選択肢は重複せずほかの条件を選んでも失われない", async () => {
  mockCourses();
  renderList();
  const user = userEvent.setup();
  const roomSelect = await screen.findByLabelText("教室で絞り込む");

  expect(within(roomSelect).getAllByRole("option", { name: "J201" })).toHaveLength(1);
  await user.selectOptions(screen.getByLabelText("曜日で絞り込む"), "5");
  expect(within(roomSelect).getByRole("option", { name: "J201" })).toBeInTheDocument();
});

it("条件に合う授業がない場合は案内が表示される", async () => {
  mockCourses();
  renderList("/courses?day=2&grade=3");

  expect(await screen.findByText("条件に合う授業がありません")).toBeInTheDocument();
});

it("不正な曜日がURLにある場合は曜日のエラーが表示される", async () => {
  mockCourses();
  renderList("/courses?day=9");
  expect(await screen.findByText(/曜日の指定が不正/)).toBeInTheDocument();
});

it("不正な学年がURLにある場合は学年のエラーが表示される", async () => {
  mockCourses();
  renderList("/courses?grade=abc");
  expect(await screen.findByText(/学年の指定が不正/)).toBeInTheDocument();
});

it("不正な教室がURLにある場合は教室のエラーが表示される", async () => {
  mockCourses();
  renderList("/courses?room=UNKNOWN");
  expect(await screen.findByText(/教室の指定が不正/)).toBeInTheDocument();
});

it("複数条件が不正な場合はそれぞれのエラーが表示される", async () => {
  mockCourses();
  renderList("/courses?day=9&grade=abc&room=UNKNOWN");

  expect(await screen.findByText(/曜日の指定が不正/)).toBeInTheDocument();
  expect(screen.getByText(/学年の指定が不正/)).toBeInTheDocument();
  expect(screen.getByText(/教室の指定が不正/)).toBeInTheDocument();
});

it("不正な条件と正常な条件が混在すると正常な条件だけ適用される", async () => {
  mockCourses();
  renderList("/courses?day=2&grade=abc");

  expect(await screen.findByText("データベース論")).toBeInTheDocument();
  expect(screen.queryByText("プログラミング入門")).not.toBeInTheDocument();
  expect(screen.getByText(/学年の指定が不正/)).toBeInTheDocument();
});

it("不正な条件を正常値へ変更すると対応するエラーが消える", async () => {
  mockCourses();
  renderList("/courses?grade=abc");
  const user = userEvent.setup();

  expect(await screen.findByText(/学年の指定が不正/)).toBeInTheDocument();
  await user.selectOptions(screen.getByLabelText("学年で絞り込む"), "2");

  expect(screen.queryByText(/学年の指定が不正/)).not.toBeInTheDocument();
  expect(screen.getByText("データベース論")).toBeInTheDocument();
});

it.each([
  ["曜日", "/courses?day=9&grade=2", "曜日で絞り込む", "?grade=2"],
  ["学年", "/courses?grade=abc&day=2", "学年で絞り込む", "?day=2"],
  ["教室", "/courses?room=UNKNOWN&day=2", "教室で絞り込む", "?day=2"],
])(
  "不正な%s条件を全部に戻すと対象だけURLから削除される",
  async (_name, initialEntry, label, expectedSearch) => {
    mockCourses();
    const router = renderList(initialEntry);
    const user = userEvent.setup();

    const select = await screen.findByLabelText(label);
    expect(select).toHaveValue("__invalid__");

    await user.selectOptions(select, "");

    expect(router.state.location.search).toBe(expectedSearch);
    expect(select).toHaveValue("");
  },
);

it("学年を判定できない授業コードがあっても画面がクラッシュしない", async () => {
  const unknownGrade = { ...course, id: 9, code: "INVALID", name: "学年不明の授業" };
  mockCourses([...courses, unknownGrade]);
  renderList();
  const user = userEvent.setup();

  expect(await screen.findByText("学年不明の授業")).toBeInTheDocument();
  await user.selectOptions(screen.getByLabelText("学年で絞り込む"), "1");
  expect(screen.queryByText("学年不明の授業")).not.toBeInTheDocument();
});

it("読み込み中は教室を不正と判定せず取得後に判定する", async () => {
  let resolveResponse: (response: Response) => void = () => {};
  const pending = new Promise<Response>((resolve) => {
    resolveResponse = resolve;
  });
  mockApi(() => pending);
  renderList("/courses?room=UNKNOWN");

  expect(await screen.findByText("読み込み中...")).toBeInTheDocument();
  expect(screen.queryByText(/教室の指定が不正/)).not.toBeInTheDocument();

  resolveResponse(Response.json({ data: courses }));
  expect(await screen.findByText(/教室の指定が不正/)).toBeInTheDocument();
});
