import { useState } from "react";
import type { Course, Day } from "../types.ts";

type AddCourseFormProps = {
courses: Course[];
onAdd: (course: Course) => void;
};

export function AddCourseForm({ courses, onAdd }: AddCourseFormProps) {
    const [day, setDay] = useState<Day | null>(null);
    const [courseId, setCourseId] = useState<number | null>(null);

    const filteredCourses = courses.filter(
    (course) => course.day === day
    );

    const selectedCourse = filteredCourses.find(
    (course) => course.id === courseId
    );

    function changeDay(value: string) {
    const num = Number(value);

    if (num === 1 || num === 2 || num === 3 || num === 4 || num === 5) {
        setDay(num);
    } else {
        setDay(null);
    }

    setCourseId(null);
    }

    return (
    <form
        className="flex flex-wrap items-end gap-4 rounded-md border p-4"
        onSubmit={(event) => {
        event.preventDefault();

        if (selectedCourse) {
            onAdd(selectedCourse);
        }
        }}
    >
        <label className="flex flex-col gap-1">
        曜日
        <select
            className="rounded border p-2"
            value={day ?? ""}
            onChange={(event) => changeDay(event.target.value)}
        >
            <option value="">曜日を選択</option>
            <option value="1">月</option>
            <option value="2">火</option>
            <option value="3">水</option>
            <option value="4">木</option>
            <option value="5">金</option>
        </select>
        </label>

        <label className="flex flex-col gap-1">
        授業
        <select
            className="rounded border p-2"
            value={courseId ?? ""}
            disabled={day === null}
            onChange={(event) => {
            const value = event.target.value;
            setCourseId(value === "" ? null : Number(value));
            }}
        >
            <option value="">授業を選択</option>

            {filteredCourses.map((course) => (
            <option key={course.id} value={course.id}>
                {course.period}限 {course.name}
            </option>
            ))}
        </select>
        </label>

        <button
        type="submit"
        disabled={!selectedCourse}
        className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
        >
        時間割に入れる
        </button>
    </form>
    );
}
