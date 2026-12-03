import {
  Link,
  useOutletContext,
  useSearchParams,
} from "react-router";

import type { LayoutContext } from "./Layout.tsx";
import { useAuth } from "../auth/AuthContext.tsx";

const days = [1, 2, 3, 4, 5];
const periods = [1, 2, 3, 4, 5, 6];
const dayNames = ["月", "火", "水", "木", "金"];

type FilterName = "day" | "grade" | "room";
const invalidFilterValue = "__invalid__";

function gradeFromCourseCode(code: string): number | null {
  const match = code.match(/(\d{3})$/);

  if (match === null) return null;

  return Number(match[1][0]);
}

export function CoursesPage() {
  const { auth } = useAuth();
  const { courses, loading, error } =
    useOutletContext<LayoutContext>();

  const [searchParams, setSearchParams] =
    useSearchParams();

  const rawDay = searchParams.get("day");
  const rawGrade = searchParams.get("grade");
  const rawRoom = searchParams.get("room");

  const day =
    rawDay !== null && /^[1-5]$/.test(rawDay)
      ? Number(rawDay)
      : null;

  const grade =
    rawGrade !== null && /^[1-3]$/.test(rawGrade)
      ? Number(rawGrade)
      : null;

  const rooms = [...new Set(courses.map((course) => course.room))];

  const room =
    rawRoom !== null && rooms.includes(rawRoom)
      ? rawRoom
      : null;

  const shown = courses.filter((course) =>
    (day === null || course.day === day) &&
    (grade === null || gradeFromCourseCode(course.code) === grade) &&
    (room === null || course.room === room)
  );

  function changeFilter(name: FilterName, value: string) {
    const nextParams = new URLSearchParams(searchParams);

    if (value === "") {
      nextParams.delete(name);
    } else {
      nextParams.set(name, value);
    }

    setSearchParams(nextParams);
  }

  if (loading) return <p>読み込み中...</p>;
  if (error) return <p>{error}</p>;

  const filterErrors = [
    rawDay !== null && day === null
      ? "曜日の指定が不正です。1〜5を選んでください"
      : null,
    rawGrade !== null && grade === null
      ? "学年の指定が不正です。1〜3を選んでください"
      : null,
    rawRoom !== null && room === null
      ? "教室の指定が不正です。選択肢から選んでください"
      : null,
  ].filter((message): message is string => message !== null);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
  <h1 className="text-2xl font-bold">
    授業一覧
  </h1>

  {auth.status === "signedIn" && auth.user.is_admin && (
    <Link
      to="/courses/new"
      className="rounded bg-blue-600 px-4 py-2 font-bold text-white hover:bg-blue-700"
    >
      授業を登録
    </Link>
  )}
</div>

      <div className="mb-5 flex flex-wrap items-center gap-5">
        <div className="flex items-center gap-3">
          <label htmlFor="day" className="font-bold">
            曜日で絞り込む
          </label>

          <select
            id="day"
            value={
              rawDay !== null && day === null
                ? invalidFilterValue
                : day === null
                  ? ""
                  : String(day)
            }
            onChange={(e) => changeFilter("day", e.target.value)}
            className="rounded border bg-white px-4 py-2"
          >
            <option value="">全部</option>
            {rawDay !== null && day === null && (
              <option value={invalidFilterValue} disabled>
                不正な値（「全部」で解除できます）
              </option>
            )}
            <option value="1">月曜日</option>
            <option value="2">火曜日</option>
            <option value="3">水曜日</option>
            <option value="4">木曜日</option>
            <option value="5">金曜日</option>
          </select>
        </div>

        <div className="flex items-center gap-3">
          <label htmlFor="grade" className="font-bold">
            学年で絞り込む
          </label>

          <select
            id="grade"
            value={
              rawGrade !== null && grade === null
                ? invalidFilterValue
                : grade === null
                  ? ""
                  : String(grade)
            }
            onChange={(e) => changeFilter("grade", e.target.value)}
            className="rounded border bg-white px-4 py-2"
          >
            <option value="">全部</option>
            {rawGrade !== null && grade === null && (
              <option value={invalidFilterValue} disabled>
                不正な値（「全部」で解除できます）
              </option>
            )}
            <option value="1">1年生</option>
            <option value="2">2年生</option>
            <option value="3">3年生</option>
          </select>
        </div>

        <div className="flex items-center gap-3">
          <label htmlFor="room" className="font-bold">
            教室で絞り込む
          </label>

          <select
            id="room"
            value={
              rawRoom !== null && room === null
                ? invalidFilterValue
                : room ?? ""
            }
            onChange={(e) => changeFilter("room", e.target.value)}
            className="rounded border bg-white px-4 py-2"
          >
            <option value="">全部</option>
            {rawRoom !== null && room === null && (
              <option value={invalidFilterValue} disabled>
                不正な値（「全部」で解除できます）
              </option>
            )}
            {rooms.map((roomName) => (
              <option key={roomName} value={roomName}>
                {roomName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filterErrors.length > 0 && (
        <div role="alert" className="mb-4 rounded border border-red-300 bg-red-50 p-3 text-red-700">
          {filterErrors.map((message) => (
            <p key={message}>{message}</p>
          ))}
        </div>
      )}

      <p className="mb-4">{shown.length}件の授業</p>

      {shown.length === 0 && (
        <p className="mb-4 font-bold text-gray-700">
          条件に合う授業がありません
        </p>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] border-collapse bg-white">
          <thead>
            <tr>
              <th className="border bg-slate-100 p-3">
                時限
              </th>

              {days.map((d) => (
                <th
                  key={d}
                  className="border bg-slate-100 p-3"
                >
                  {dayNames[d - 1]}曜日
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

                {days.map((d) => (
                  <td
                    key={d}
                    className="h-24 border p-2 align-top"
                  >
                    {shown
                      .filter(
                        (course) =>
                          course.day === d &&
                          course.period === period
                      )
                      .map((course) => (
                        <Link
                          key={course.id}
                          to={`/courses/${course.id}`}
                          className="mb-2 block rounded border border-blue-200 bg-blue-50 p-2 hover:bg-blue-100"
                        >
                          <p className="font-bold text-blue-700">
                            {course.name}
                          </p>

                          <p className="text-xs">
                            {course.teacher ?? "担当未定"}
                          </p>

                          <p className="text-xs">
                            {course.room} / {course.credits}単位
                          </p>
                        </Link>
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
