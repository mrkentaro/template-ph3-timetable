import { useState } from "react";
import { Link } from "react-router";

import { useAuth } from "../auth/AuthContext.tsx";

export function AuthHeader() {
  const { auth, logout } = useAuth();

  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  async function handleLogout() {
    setSending(true);
    setMessage("");

    try {
      const success = await logout();

      if (!success) {
        setMessage("ログアウトに失敗しました。");
      }
    } finally {
      setSending(false);
    }
  }

  if (auth.status === "checking") {
    return (
      <span className="text-sm text-gray-500">
        確認中...
      </span>
    );
  }

  if (auth.status === "guest") {
    return (
      <Link
        to="/login"
        className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700"
      >
        ログイン
      </Link>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-4">

      <span className="font-medium text-gray-700">
        {auth.user.name} さん
      </span>

      <button
        type="button"
        disabled={sending}
        onClick={handleLogout}
        className="cursor-pointer rounded-lg border border-gray-300 bg-white px-4 py-2 hover:bg-gray-100 disabled:opacity-50"
      >
        {sending ? "ログアウト中..." : "ログアウト"}
      </button>

      {message && (
        <p
          role="alert"
          className="text-sm text-red-600"
        >
          {message}
        </p>
      )}
    </div>
  );
}