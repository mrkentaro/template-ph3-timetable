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

export function CoursesPage() {
  const { auth } = useAuth();
  const { courses, loading, error } =
    useOutletContext<LayoutContext>();

  const [searchParams, setSearchParams] =
    useSearchParams();

  const rawDay = searchParams.get("day");

  const day =
    rawDay !== null && /^[1-5]$/.test(rawDay)
      ? Number(rawDay)
      : null;

  const shown =
    day === null
      ? courses
      : courses.filter((course) => course.day === day);

  function changeDay(value: string) {
    if (value === "") {
      setSearchParams({});
    } else {
      setSearchParams({ day: value });
    }
  }

  if (loading) return <p>読み込み中...</p>;
  if (error) return <p>{error}</p>;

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

      <div className="mb-5 flex items-center gap-3">
        <label htmlFor="day" className="font-bold">
          曜日で絞り込む
        </label>

        <select
          id="day"
          value={day === null ? "" : String(day)}
          onChange={(e) => changeDay(e.target.value)}
          className="rounded border bg-white px-4 py-2"
        >
          <option value="">全部</option>
          <option value="1">月曜日</option>
          <option value="2">火曜日</option>
          <option value="3">水曜日</option>
          <option value="4">木曜日</option>
          <option value="5">金曜日</option>
        </select>
      </div>

      <p className="mb-4">{shown.length}件の授業</p>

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
