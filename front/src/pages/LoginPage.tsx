import { useState } from "react";
import type { FormEvent } from "react";

import {
  useLocation,
  useNavigate,
} from "react-router";

import { useAuth } from "../auth/AuthContext.tsx";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<
    Record<string, string[]>
  >({});
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const from: unknown = location.state?.from;

  const destination =
    typeof from === "string" &&
    from.startsWith("/") &&
    !from.startsWith("//") &&
    !from.startsWith("/\\")
      ? from
      : "/";

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setErrors({});
    setMessage("");
    setSending(true);

    try {
      const response = await login(email, password);

      if (response.ok) {
        navigate(destination, { replace: true });
        return;
      }

      if (response.status === 422) {
        const body = await response.json();
        setErrors(body.errors ?? {});
        return;
      }

      if (response.status === 429) {
        setMessage(
          "ログイン試行が多すぎます。60秒後にもう一度お試しください。"
        );
        return;
      }

      setMessage("ログインできませんでした。");
    } catch {
      setMessage("通信に失敗しました。");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="mx-auto mt-12 w-full max-w-md rounded-xl border border-gray-200 bg-white p-8 shadow-sm">

      <h1 className="mb-2 text-2xl font-bold text-gray-900">
        ログイン
      </h1>

      <p className="mb-8 text-sm text-gray-500">
        ログインして自分の時間割を確認しましょう。
      </p>

      <form
        onSubmit={handleSubmit}
        className="space-y-6"
      >
        <div>
          <label
            htmlFor="email"
            className="mb-2 block font-medium text-gray-700"
          >
            メールアドレス
          </label>

          <input
            id="email"
            type="email"
            value={email}
            placeholder="student1@example.com"
            autoComplete="email"
            onChange={(event) =>
              setEmail(event.target.value)
            }
            required
            className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
          />

          {errors.email?.map((error, index) => (
            <p
              key={index}
              role="alert"
              className="mt-2 text-sm text-red-600"
            >
              {error}
            </p>
          ))}
        </div>

        <div>
          <label
            htmlFor="password"
            className="mb-2 block font-medium text-gray-700"
          >
            パスワード
          </label>

          <input
            id="password"
            type="password"
            value={password}
            placeholder="パスワードを入力"
            autoComplete="current-password"
            onChange={(event) =>
              setPassword(event.target.value)
            }
            required
            className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
          />

          {errors.password?.map((error, index) => (
            <p
              key={index}
              role="alert"
              className="mt-2 text-sm text-red-600"
            >
              {error}
            </p>
          ))}
        </div>

        {message && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 p-3 text-sm text-red-600"
          >
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={sending}
          className="w-full cursor-pointer rounded-lg bg-blue-600 px-4 py-3 font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {sending ? "ログイン中..." : "ログイン"}
        </button>
      </form>
    </section>
  );
}
