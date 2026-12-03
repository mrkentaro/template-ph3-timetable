import { useEffect, useState } from "react";
import type {
  Dispatch,
  SetStateAction,
} from "react";
import { Link, Outlet } from "react-router";
import { fetchCourses } from "../api/courses.ts";
import type { Course } from "../types.ts";
import { AuthHeader } from "../components/AuthHeader.tsx";

export type LayoutContext = {
  courses: Course[];
  selectedCourses: Course[];
  setSelectedCourses: Dispatch<SetStateAction<Course[]>>;
  loading: boolean;
  error: string | null;
  applySavedCourse: (course: Course) => void;
};

export function Layout() {
  const [courses, setCourses] =
    useState<Course[]>([]);

  const [selectedCourses, setSelectedCourses] =
    useState<Course[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] =
    useState<string | null>(null);

  useEffect(() => {
    let active = true;

    fetchCourses().then((result) => {
      if (!active) return;

      if (result.ok) {
  setCourses(result.data);
} else {
  const failureText = {
    network: "通信エラーが発生しました",
    server: "サーバーエラーが発生しました",
    invalid: "データの形式が正しくありません",
    notFound: "授業が見つかりません",
  };

  setError(failureText[result.reason]);
}

      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  // W8：登録・更新した授業を一覧に反映する
  function applySavedCourse(course: Course) {
    setCourses((prev) => {
      if (prev.some((c) => c.id === course.id)) {
        return prev.map((c) =>
          c.id === course.id ? course : c
        );
      }

      return [...prev, course];
    });

    setSelectedCourses((prev) =>
      prev.map((c) =>
        c.id === course.id ? course : c
      )
    );
  }

  const context: LayoutContext = {
    courses,
    selectedCourses,
    setSelectedCourses,
    loading,
    error,
    applySavedCourse,
  };

  return (
    <div className="min-h-screen bg-slate-50">
        <header className="border-b border-gray-200 bg-white">
  <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-5">

    <nav className="flex items-center gap-6">
      <Link
        to="/"
        className="font-bold text-blue-600"
      >
        自分の時間割
      </Link>

      <Link
        to="/courses"
        className="font-bold text-blue-600"
      >
        授業一覧
      </Link>
    </nav>

    <AuthHeader />

  </div>
</header>

        <main className="mx-auto max-w-6xl p-6">
        <Outlet context={context} />
      </main>
    </div>
  );
}