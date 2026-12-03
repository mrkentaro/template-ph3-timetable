import {
  render,
  screen,
  waitFor,
} from "@testing-library/react";

import {
  createMemoryRouter,
  RouterProvider,
} from "react-router";

import { it, expect, vi } from "vitest";

import { AuthProvider } from "./auth/AuthContext.tsx";
import { router as appRouter } from "./routes.tsx";

// ログイン状態を再現する
function mockApi(signedIn: boolean) {
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async (input) => {
      const url =
        input instanceof Request
          ? input.url
          : String(input);

      // ログイン状態の確認
      if (url.includes("/api/user")) {

        // 未ログインの場合
        if (!signedIn) {
          return Response.json(
            {
              message: "Unauthenticated.",
            },
            {
              status: 401,
            },
          );
        }

        // ログイン済みの場合
        return Response.json({
          id: 1,
          name: "テスト学生",
          email: "student@example.com",
          is_admin: false,
        });
      }

      // 授業一覧・自分の時間割の取得
      return Response.json({
        data: [],
      });
    }),
  );
}

// 自分の時間割の画面を開く
function renderTimetable() {
  const router = createMemoryRouter(
    appRouter.routes,
    {
      initialEntries: ["/"],
    },
  );

  render(
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>,
  );

  return router;
}

// 01 未ログインの場合
it("未ログインならログイン画面に移動する", async () => {
  mockApi(false);

  const router = renderTimetable();

  await waitFor(() => {
    expect(
      router.state.location.pathname,
    ).toBe("/login");
  });

  expect(
    await screen.findByRole("button", {
      name: /ログイン/,
    }),
  ).toBeInTheDocument();
});

// 02 ログイン済みの場合
it("ログイン済みなら自分の時間割を表示する", async () => {
  mockApi(true);

  const router = renderTimetable();

  expect(
    await screen.findByRole("heading", {
      name: /自分の時間割/,
    }),
  ).toBeInTheDocument();

  expect(
    router.state.location.pathname,
  ).toBe("/");
});