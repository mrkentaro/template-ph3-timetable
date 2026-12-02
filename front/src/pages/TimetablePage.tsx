import { useState } from "react";
import { useOutletContext } from "react-router";
import type { LayoutContext } from "./Layout.tsx";

const days = [1, 2, 3, 4, 5];
const periods = [1, 2, 3, 4, 5, 6];
const dayNames = ["月", "火", "水", "木", "金"];

export function TimetablePage() {
  const {
    courses,
    selectedCourses,
    setSelectedCourses,
    loading,
    error,
  } = useOutletContext<LayoutContext>();

  const [courseId, setCourseId] = useState("");
  const [message, setMessage] = useState("");

  function addCourse() {
    const course = courses.find(
      (c) => c.id === Number(courseId)
    );

    if (!course) {
      setMessage("授業を選択してください");
      return;
    }

    const duplicate = selectedCourses.some(
      (c) =>
        c.day === course.day &&
        c.period === course.period
    );

    if (duplicate) {
      setMessage("同じ曜日・時限に授業があります");
      return;
    }

    setSelectedCourses((prev) => [...prev, course]);
    setCourseId("");
    setMessage("");
  }

  function removeCourse(id: number) {
    setSelectedCourses((prev) =>
      prev.filter((course) => course.id !== id)
    );
  }

  const totalCredits = selectedCourses.reduce(
    (sum, course) => sum + course.credits,
    0
  );

  if (loading) return <p>読み込み中...</p>;
  if (error) return <p>{error}</p>;

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">
        自分の時間割
      </h1>

      <div className="mb-5 flex flex-wrap gap-3">
        <select
          value={courseId}
          onChange={(e) => setCourseId(e.target.value)}
          className="rounded border bg-white p-2"
          aria-label="授業を選択"
        >
          <option value="">授業を選択してください</option>

          {courses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.name}
              （{dayNames[course.day - 1]}曜
              {course.period}限）
            </option>
          ))}
        </select>

        <button
          onClick={addCourse}
          className="rounded bg-blue-600 px-4 py-2 text-white"
        >
          追加
        </button>
      </div>

      {message && (
        <p className="mb-4 text-red-600">{message}</p>
      )}

      <p className="mb-4 font-bold">
        合計 {totalCredits} 単位
        （{selectedCourses.length}件）
      </p>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] border-collapse bg-white">
          <thead>
            <tr>
              <th className="border bg-slate-100 p-3">
                時限
              </th>

              {dayNames.map((day) => (
                <th
                  key={day}
                  className="border bg-slate-100 p-3"
                >
                  {day}曜日
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {periods.map((period) => (
              <tr key={period}>
                <th className="border p-3">
                  {period}限
                </th>

                {days.map((day) => (
                  <td
                    key={day}
                    className="h-24 border p-2 align-top"
                  >
                    {selectedCourses
                      .filter(
                        (c) =>
                          c.day === day &&
                          c.period === period
                      )
                      .map((course) => (
                        <div
                          key={course.id}
                          className="rounded bg-blue-50 p-2"
                        >
                          <p className="font-bold">
                            {course.name}
                          </p>

                          <p className="text-xs">
                            {course.room}
                          </p>

                          <button
                            onClick={() =>
                              removeCourse(course.id)
                            }
                            className="mt-2 text-xs text-red-600"
                          >
                            削除
                          </button>
                        </div>
                      ))}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}