import { useState } from "react";
import type { Course } from "./types.ts";
import coursesData from "./data/courses.json";
import { isCourse } from "./w02/api.ts";
import { TimetableGrid } from "./components/TimetableGrid.tsx";
import { AddCourseForm } from "./components/AddCourseForm.tsx";
import { SelectedCourseList } from "./components/SelectedCourseList.tsx";

const dayNames = ["月", "火", "水", "木", "金"];

function App() {
  const courses = coursesData.filter(isCourse);

  const [myCourses, setMyCourses] = useState<Course[]>([]);
  const [message, setMessage] = useState("");

  function handleAdd(course: Course) {
    const existingCourse = myCourses.find(
      (item) =>
        item.day === course.day &&
        item.period === course.period
    );

    if (existingCourse) {
      setMessage(
        `${dayNames[course.day - 1]}${course.period}にはすでに ${existingCourse.name} があります`
      );
      return;
    }

    setMyCourses([...myCourses, course]);
    setMessage("");
  }

  function handleRemove(id: number) {
    setMyCourses(
      myCourses.filter((course) => course.id !== id)
    );
  }

  const totalCredits = myCourses.reduce(
    (total, course) => total + course.credits,
    0
  );

  return (
    <main className="w-full min-w-0 space-y-4 p-4">
      <h1 className="text-2xl font-bold">
        自分の時間割
      </h1>

      <AddCourseForm
        courses={courses}
        onAdd={handleAdd}
      />

      {message && (
        <p className="rounded bg-red-100 p-3 text-red-700">
          {message}
        </p>
      )}

      <SelectedCourseList
        courses={myCourses}
        onRemove={handleRemove}
      />

      <p className="text-lg font-bold">
        合計 {totalCredits} 単位
      </p>

      <TimetableGrid courses={myCourses} />
    </main>
  );
}

export default App;
