import type { Course, Day } from "../types.ts";
import { PeriodCell } from "./PeriodCell.tsx";

type TimetableGridProps = {
  courses: Course[];
  onSelect?: (course: Course) => void;
};

const days: Day[] = [1, 2, 3, 4, 5];
const dayNames = ["月", "火", "水", "木", "金"];
const periods = [1, 2, 3, 4, 5, 6];

export function TimetableGrid({
  courses,
  onSelect,
}: TimetableGridProps) {
  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full min-w-[1000px] table-fixed border-collapse">
        <thead>
          <tr>
            <th className="w-16"></th>

            {days.map((day) => (
              <th
                key={day}
                scope="col"
                className="border border-slate-300 bg-slate-100 p-3"
              >
                {dayNames[day - 1]}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {periods.map((period) => (
            <tr key={period}>
              <th
                scope="row"
                className="border border-slate-300 bg-slate-100 p-2"
              >
                {period}限
              </th>

              {days.map((day) => {
                const cellCourses = courses.filter(
                  (course) =>
                    course.day === day &&
                    course.period === period
                );

                return (
                  <td
                    key={day}
                    className="h-28 border border-slate-300 p-2 align-top"
                  >
                    <PeriodCell
                      courses={cellCourses}
                      {...(onSelect ? { onSelect } : {})}
                    />
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}