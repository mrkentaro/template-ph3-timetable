import { useEffect, useState } from "react";

import type { Course } from "../types.ts";
import { fetchCourses } from "../api/courses.ts";

import {
  loadEntries,
  createEntry,
  deleteEntry,
} from "../api/entries.ts";

import type {
  Entry,
  EntryStatus,
} from "../api/entries.ts";

import { TimetableGrid } from "../components/TimetableGrid.tsx";

const statusLabels: Record<EntryStatus, string> = {
  pending: "申請中",
  approved: "承認",
  rejected: "却下",
};

const statusStyles: Record<EntryStatus, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
};

export function MyTimetablePage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);

  const [day, setDay] = useState(1);
  const [courseId, setCourseId] = useState("");

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");

  async function reloadEntries() {
    const data = await loadEntries();
    setEntries(data);
  }

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        const result = await fetchCourses();

        if (!result.ok) {
          throw new Error("授業を取得できませんでした");
        }

        const data = await loadEntries();

        if (!active) return;

        setCourses(result.data);
        setEntries(data);
      } catch {
        if (active) {
          setMessage("データの取得に失敗しました。");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void initialize();

    return () => {
      active = false;
    };
  }, []);

  const availableCourses = courses.filter(
    (course) =>
      course.day === day &&
      !entries.some(
        (entry) => entry.course.id === course.id
      )
  );

  function findConflictingEntries(course: Course) {
    return entries.filter(
      (entry) =>
        entry.status !== "rejected" &&
        entry.course.day === course.day &&
        entry.course.period === course.period
    );
  }

  const selectedCourse = availableCourses.find(
    (course) => course.id === Number(courseId)
  );

  const conflictingEntries = selectedCourse
    ? findConflictingEntries(selectedCourse)
    : [];

  const totalCredits = entries
    .filter((entry) => entry.status !== "rejected")
    .reduce(
      (total, entry) =>
        total + (entry.course.credits ?? 0),
      0
    );

  async function handleAdd() {
    if (
      !courseId ||
      sending ||
      conflictingEntries.length > 0
    ) return;

    setSending(true);
    setMessage("");

    try {
      const response = await createEntry(
        Number(courseId)
      );

      if (response.status === 401) return;

      if (response.status === 422) {
        const body = await response.json();

        setMessage(
          body.errors?.course_id?.[0] ??
            body.message ??
            "授業を登録できませんでした。"
        );

        return;
      }

      if (!response.ok) {
        setMessage(
          `登録に失敗しました（HTTP ${response.status}）`
        );
        return;
      }

      await reloadEntries();

      setCourseId("");
      setMessage("授業を申請しました。");
    } catch {
      setMessage("通信に失敗しました。");
    } finally {
      setSending(false);
    }
  }

  async function handleDelete(id: number) {
    if (sending) return;

    setSending(true);
    setMessage("");

    try {
      const response = await deleteEntry(id);

      if (response.status === 401) return;

      if (!response.ok) {
        setMessage(
          `削除できませんでした（HTTP ${response.status}）`
        );
        return;
      }

      await reloadEntries();
      setMessage("授業を削除しました。");
    } catch {
      setMessage("通信に失敗しました。");
    } finally {
      setSending(false);
    }
  }

  if (loading) {
    return <p>時間割を読み込み中...</p>;
  }

  return (
    <section className="space-y-6">

      <h1 className="text-3xl font-bold text-slate-900">
        自分の時間割
      </h1>

      <p className="text-xl font-bold text-slate-800">
        合計単位数：{totalCredits}単位
      </p>

      {/* 授業登録フォーム */}
      <div className="space-y-5 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">

        <div>
          <label
            htmlFor="day"
            className="mb-2 block font-medium text-gray-700"
          >
            曜日
          </label>

          <select
            id="day"
            value={day}
            disabled={sending}
            onChange={(event) => {
              setDay(Number(event.target.value));
              setCourseId("");
            }}
            className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3"
          >
            <option value={1}>月曜日</option>
            <option value={2}>火曜日</option>
            <option value={3}>水曜日</option>
            <option value={4}>木曜日</option>
            <option value={5}>金曜日</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="course"
            className="mb-2 block font-medium text-gray-700"
          >
            授業
          </label>

          <select
            id="course"
            value={courseId}
            disabled={sending}
            onChange={(event) =>
              setCourseId(event.target.value)
            }
            className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3"
          >
            <option value="">
              授業を選択してください
            </option>

            {availableCourses.map((course) => (
              <option
                key={course.id}
                value={course.id}
              >
                {course.period}限 {course.name}
                {findConflictingEntries(course).length > 0 &&
                  `（${findConflictingEntries(course)
                    .map((entry) => entry.course.name)
                    .join("、")}と重複）`}
              </option>
            ))}
          </select>
        </div>

        {conflictingEntries.length > 0 && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 p-3 text-red-700"
          >
            重なっている授業：
            {conflictingEntries
              .map((entry) => entry.course.name)
              .join("、")}
          </p>
        )}

        <button
          type="button"
          disabled={
            !courseId ||
            sending ||
            conflictingEntries.length > 0
          }
          onClick={handleAdd}
          className="w-full cursor-pointer rounded-lg bg-blue-600 px-5 py-3 font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {sending ? "処理中..." : "時間割に入れる"}
        </button>

        {message && (
          <p
            role="status"
            className="rounded-lg bg-slate-100 p-3 text-slate-800"
          >
            {message}
          </p>
        )}
      </div>

      {/* 時間割 */}
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white p-4">
        <TimetableGrid
          courses={entries.map((entry) => entry.course)}
        />
      </div>

      {/* 履修申請一覧 */}
      <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-6">

        <h2 className="text-xl font-bold">
          履修申請一覧
        </h2>

        {entries.length === 0 && (
          <p className="text-gray-500">
            登録されている授業はありません。
          </p>
        )}

        <ul className="divide-y divide-gray-200">
          {entries.map((entry) => (
            <li
              key={entry.id}
              className="flex flex-wrap items-center justify-between gap-4 py-4"
            >
              <div>
                <p className="font-bold">
                  {entry.course.name}
                </p>

                <p className="text-sm text-gray-500">
                  {entry.course.credits}単位
                </p>
              </div>

              <div className="flex items-center gap-3">

                <span
                  className={`rounded-full px-3 py-1 text-sm font-medium ${statusStyles[entry.status]}`}
                >
                  {statusLabels[entry.status]}
                </span>

                <button
                  type="button"
                  disabled={sending}
                  onClick={() =>
                    handleDelete(entry.id)
                  }
                  className="cursor-pointer rounded-lg border border-red-300 px-3 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
                >
                  削除
                </button>

              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
