import type { Course } from "../types.ts";

type SelectedCourseListProps = {
courses: Course[];
onRemove: (id: number) => void;
};

const dayNames = ["月", "火", "水", "木", "金"];

export function SelectedCourseList({
courses,
onRemove
}: SelectedCourseListProps) {
return (
    <div className="rounded-md border p-4">
        <h2 className="mb-3 text-lg font-bold">
        選んだ授業
        </h2>

        {courses.length === 0 && (
        <p className="text-slate-500">
            まだ授業が入っていません。
        </p>
        )}

        <ul className="space-y-2">
        {courses.map((course) => (
            <li
            key={course.id}
            className="flex items-center justify-between gap-3 border-b pb-2"
            >
            <div>
                {dayNames[course.day - 1]}
                {course.period}限 {course.name}
            </div>

            <button
                type="button"
                onClick={() => onRemove(course.id)}
                className="rounded bg-red-500 px-3 py-1 text-white"
            >
                外す
            </button>
            </li>
        ))}
        </ul>
    </div>
    );
}
