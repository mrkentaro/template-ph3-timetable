import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { it, expect, vi } from "vitest";

import { AuthProvider } from "./auth/AuthContext.tsx";
import { router as appRouter } from "./routes.tsx";

// Laravelからのレスポンスを再現する
function mockApi(errors: Record<string, string[]>) {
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

      // 職員としてログインしている状態
      if (url.includes("/api/user")) {
        return Response.json({
          id: 1,
          name: "テスト職員",
          email: "staff@example.com",
          is_admin: true,
        });
      }

      // CSRFトークンの取得
      if (url.includes("/sanctum/csrf-cookie")) {
        return new Response(null, { status: 204 });
      }

      // 授業登録時に422を返す
      if (
        url.includes("/api/courses") &&
        method === "POST"
      ) {
        return Response.json(
          {
            message: "入力内容を確認してください",
            errors,
          },
          { status: 422 },
        );
      }

      // 授業一覧や時間割などの取得
      return Response.json({
        data: [],
      });
    }),
  );
}

// 授業登録画面を表示する
function renderForm() {
  const router = createMemoryRouter(appRouter.routes, {
    initialEntries: ["/courses/new"],
  });

  render(
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>,
  );
}

// 入力欄に値を入れる共通処理
async function fillField(
  user: ReturnType<typeof userEvent.setup>,
  label: RegExp,
  value: string,
) {
  const field = await screen.findByLabelText(label);

  if (field instanceof HTMLSelectElement) {
    await user.selectOptions(field, value);
  } else {
    await user.clear(field);
    await user.type(field, value);
  }
}

// 授業登録フォームに入力して送信する
async function submitForm() {
  const user = userEvent.setup();

  await fillField(user, /授業コード/, "ZZ997");
  await fillField(user, /授業名/, "テスト授業");
  await fillField(user, /担当/, "テスト教員");
  await fillField(user, /曜日/, "1");
  await fillField(user, /時限/, "1");
  await fillField(user, /教室/, "J201");
  await fillField(user, /単位/, "2");

  await user.click(
    screen.getByRole("button", { name: /登録/ }),
  );
}

// エラーが該当する入力欄の近くにあるか確認する
async function expectFieldError(
  label: RegExp,
  message: string,
) {
  const field = screen.getByLabelText(label);
  const error = await screen.findByText(message);

  expect(error).toBeInTheDocument();

  let parent = field.parentElement;
  let found = false;

  while (parent && parent.tagName !== "FORM") {
    const fields = parent.querySelectorAll(
      "input, select, textarea",
    );

    if (fields.length === 1 && parent.contains(error)) {
      found = true;
      break;
    }

    parent = parent.parentElement;
  }

  expect(found).toBe(true);
}

// 01 授業コードのエラー表示
it("422の授業コードのエラーが入力欄の近くに表示される", async () => {
  const message = "この授業コードは既に使われています";

  mockApi({
    code: [message],
  });

  renderForm();

  await submitForm();

  await expectFieldError(/授業コード/, message);
});

// 02 教室のエラー表示
it("422の教室のエラーが入力欄の近くに表示される", async () => {
  const message = "同じ教室・曜日・時限に授業があります";

  mockApi({
    room: [message],
  });

  renderForm();

  await submitForm();

  await expectFieldError(/教室/, message);
});