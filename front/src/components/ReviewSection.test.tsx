import {
  afterEach,
  expect,
  test,
} from "vitest";

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";

import { ReviewSection } from "./ReviewSection.tsx";

import type {
  CreateReviewResult,
  ReviewPermission,
} from "../api/courses.ts";

afterEach(cleanup);

// APIの応答を好きなタイミングで返す仕組み
function deferred() {
  let resolve!: (result: CreateReviewResult) => void;

  const promise = new Promise<CreateReviewResult>(
    (res) => {
      resolve = res;
    }
  );

  return { promise, resolve };
}

// APIから返ってくる正式なレビュー
const savedReview = {
  id: 100,
  author: "佐藤 湊",
  body: "分かりやすい授業でした",
  created_at: "2026-12-03T00:00:00Z",
};

// テスト用の画面を準備する
function setup(
  permission: ReviewPermission = "allowed"
) {
  const request = deferred();

  render(
    <ReviewSection
      courseId={1}
      initialReviews={[]}
      permission={permission}
      author="佐藤 湊"
      sendReview={() => request.promise}
    />
  );

  return request;
}

// 入力欄に本文を入力し、送信ボタンを押す
function submitReview(body: string) {
  fireEvent.change(
    screen.getByRole("textbox", {
      name: "レビューを書く",
    }),
    {
      target: { value: body },
    }
  );

  fireEvent.click(
    screen.getByRole("button", {
      name: "レビューを送信",
    })
  );
}

// 01：APIの応答前に一覧へ表示される
test("送信直後に仮のレビューが表示される", () => {
  setup();

  submitReview("分かりやすい授業でした");

  const list = within(
    screen.getByLabelText("レビュー一覧")
  );

  expect(
    list.getByText("分かりやすい授業でした")
  ).toBeTruthy();

  expect(
    list.getByText("送信中...")
  ).toBeTruthy();
});

// 02：投稿成功時に正式なレビューへ置き換わる
test("成功したら仮のレビューが正式なレビューに置き換わる", async () => {
  const request = setup();

  submitReview("分かりやすい授業でした");

  await act(async () => {
    request.resolve({
      ok: true,
      data: savedReview,
    });
  });

  const list = within(
    screen.getByLabelText("レビュー一覧")
  );

  // 同じレビューが2件表示されていないか
  expect(
    list.getAllByText("分かりやすい授業でした")
  ).toHaveLength(1);

  // 正式なレビューの日時が表示されているか
  expect(
    list.getByText(savedReview.created_at)
  ).toBeTruthy();

  // 送信中の表示が消えているか
  expect(
    list.queryByText("送信中...")
  ).toBeNull();

  expect(
    screen.getByText(
      "この授業にはもうレビューを書いています"
    )
  ).toBeTruthy();

  expect(
    screen.queryByRole("textbox")
  ).toBeNull();
});

// 03：失敗した場合は一覧から消え、本文が戻る
test("失敗したら仮のレビューが消えて本文とエラーが戻る", async () => {
  const request = setup();

  const body = "あ".repeat(501);

  submitReview(body);

  const list = within(
    screen.getByLabelText("レビュー一覧")
  );

  // APIの応答前は表示されている
  expect(
    list.getByText(body)
  ).toBeTruthy();

  // 422の応答を再現する
  await act(async () => {
    request.resolve({
      ok: false,
      message:
        "レビューは500文字以内で入力してください",
    });
  });

  // 仮のレビューが一覧から消えている
  expect(
    list.queryByText(body)
  ).toBeNull();

  // 入力欄に本文が戻っている
  const textarea = screen.getByRole(
    "textbox"
  ) as HTMLTextAreaElement;

  expect(textarea.value).toBe(body);

  // エラーメッセージが表示されている
  expect(
    screen.getByRole("alert").textContent
  ).toContain(
    "レビューは500文字以内で入力してください"
  );

  // 再び送信できる状態になっている
  const button = screen.getByRole(
    "button",
    { name: "レビューを送信" }
  ) as HTMLButtonElement;

  expect(button.disabled).toBe(false);
});

// 04：未ログインの場合
test("未ログインならログインを促す理由が表示される", () => {
  setup("guest");

  expect(
    screen.getByText(
      "ログインするとレビューを書けます"
    )
  ).toBeTruthy();

  expect(
    screen.queryByRole("textbox")
  ).toBeNull();
});

// 05：受講が承認されていない場合
test("未承認ならレビューを書けない理由が表示される", () => {
  setup("not_approved");

  expect(
    screen.getByText(
      "受講が承認された授業にだけレビューを書けます"
    )
  ).toBeTruthy();

  expect(
    screen.queryByRole("textbox")
  ).toBeNull();
});

// 06：すでに投稿している場合
test("投稿済みならレビューを書けない理由が表示される", () => {
  setup("already_reviewed");

  expect(
    screen.getByText(
      "この授業にはもうレビューを書いています"
    )
  ).toBeTruthy();

  expect(
    screen.queryByRole("textbox")
  ).toBeNull();
});