import { useEffect, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import { Link, Outlet } from "react-router";
import { fetchCourses } from "../api/courses.ts";
import type { Course } from "../types.ts";

export type LayoutContext = {
  courses: Course[];
  selectedCourses: Course[];
  setSelectedCourses: Dispatch<SetStateAction<Course[]>>;
  loading: boolean;
  error: string | null;
};

export function Layout() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourses, setSelectedCourses] =
    useState<Course[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    fetchCourses().then((result) => {
      if (!active) return;

      if (result.ok) {
        setCourses(result.data);
      } else {
        setError("授業を読み込めませんでした");
      }

      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  const context: LayoutContext = {
    courses,
    selectedCourses,
    setSelectedCourses,
    loading,
    error,
    };

    return (
    <div className="min-h-screen bg-slate-50">
        <header className="border-b bg-white">
        <nav className="mx-auto flex max-w-6xl gap-6 p-5">
            <Link
            to="/"
            className="font-bold text-blue-600 hover:underline"
            >
            自分の時間割
            </Link>

            <Link
            to="/courses"
            className="font-bold text-blue-600 hover:underline"
            >
            授業一覧
            </Link>
        </nav>
        </header>

        <main className="mx-auto max-w-6xl p-6">
        <Outlet context={context} />
        </main>
    </div>
  );
}