import { Link } from "react-router";

export function NotFoundPage() {
  return (
    <div className="py-16 text-center">
      <h1 className="mb-4 text-3xl font-bold">
        ページが見つかりません
      </h1>

      <Link
        to="/"
        className="text-blue-600 hover:underline"
      >
        自分の時間割に戻る
      </Link>
    </div>
  );
}
