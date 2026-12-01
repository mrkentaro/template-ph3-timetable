import type { Course } from "../types.ts";
type CourseCardProps = {
course: Course;
};

export function CourseCard({ course }: CourseCardProps) {
return (
    <div className="border border-slate-300 rounded-md p-2">
    <div className="font-bold text-slate-900">
        {course.name}
        {course.required && (
        <span className="ml-2 rounded bg-red-100 px-1 text-sm text-red-700">
            必修
        </span>
        )}
    </div>

    <div className="text-slate-700">{course.room}</div>
    <div className="text-slate-700">
        {course.teacher ?? "担当未定"}
    </div>
    </div>
);
}