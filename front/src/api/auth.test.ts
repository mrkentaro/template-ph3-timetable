import { describe, expect, it } from "vitest";

import { isUser } from "./auth.ts";

describe("isUser", () => {
  it("is_adminがbooleanのユーザーを受け入れる", () => {
    expect(
      isUser({
        id: 1,
        name: "教務課",
        email: "admin@example.com",
        is_admin: true,
      })
    ).toBe(true);
  });

  it("is_adminが数値や文字列なら拒否する", () => {
    expect(
      isUser({
        id: 2,
        name: "学生",
        email: "student@example.com",
        is_admin: 0,
      })
    ).toBe(false);

    expect(
      isUser({
        id: 2,
        name: "学生",
        email: "student@example.com",
        is_admin: "false",
      })
    ).toBe(false);
  });
});
