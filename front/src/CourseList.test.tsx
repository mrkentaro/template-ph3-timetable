import { render, screen } from "@testing-library/react";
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
function renderList() {
  const router = createMemoryRouter(appRouter.routes, {
    initialEntries: ["/courses"],
  });

  render(
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>,
  );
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

it.todo("条件を指定していない場合はすべての授業が表示される");
it.todo("曜日を選択するとその曜日の授業だけが表示される");
it.todo("学年を選択するとその学年の授業だけが表示される");
it.todo("教室を選択するとその教室の授業だけが表示される");
it.todo("2つの条件を選択すると両方に一致する授業だけが表示される");
it.todo("3つの条件を選択するとすべてに一致する授業だけが表示される");
it.todo("条件を選択するとURLに反映される");
it.todo("1つの条件を変更してもほかの条件がURLに残る");
it.todo("1つの条件を解除してもほかの条件がURLに残る");
it.todo("条件付きURLからアクセスすると選択欄と授業一覧へ反映される");
it.todo("すべての条件を解除すると全授業が表示される");
it.todo("教室の選択肢は重複せずほかの条件を選んでも失われない");
it.todo("条件に合う授業がない場合は案内が表示される");
it.todo("不正な曜日がURLにある場合は曜日のエラーが表示される");
it.todo("不正な学年がURLにある場合は学年のエラーが表示される");
it.todo("不正な教室がURLにある場合は教室のエラーが表示される");
it.todo("複数条件が不正な場合はそれぞれのエラーが表示される");
it.todo("不正な条件と正常な条件が混在すると正常な条件だけ適用される");
it.todo("不正な条件を正常値へ変更すると対応するエラーが消える");
it.todo("学年を判定できない授業コードがあっても画面がクラッシュしない");
it.todo("読み込み中は教室を不正と判定せず取得後に判定する");
