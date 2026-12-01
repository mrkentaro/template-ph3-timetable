import { useEffect, useRef, useState } from "react";
import type { Course } from "./types.ts";
import {
  fetchCourses,
  fetchCourseDetail,
} from "./api/courses.ts";
import type { CourseDetail as CourseDetailData } from "./api/courses.ts";
import { TimetableGrid } from "./components/TimetableGrid.tsx";
import { AddCourseForm } from "./components/AddCourseForm.tsx";
import { SelectedCourseList } from "./components/SelectedCourseList.tsx";
import { CourseDetail } from "./components/CourseDetail.tsx";

type LoadState<T> =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; data: T }
  | {
      status: "error";
      reason: "network" | "server" | "invalid";
    };

const dayNames = ["月", "火", "水", "木", "金"];

const errorMessages = {
  network: "通信できませんでした",
  server: "授業を読み込めませんでした",
  invalid: "授業のデータに不備があります",
};

function App() {
  const [listState, setListState] = useState<
    LoadState<Course[]>
  >({ status: "loading" });

  const [detailState, setDetailState] = useState<
    LoadState<CourseDetailData>
  >({ status: "idle" });

  const [myCourses, setMyCourses] = useState<Course[]>([]);
  const [message, setMessage] = useState("");
  const latestRequestId = useRef(0);

  useEffect(() => {
    let active = true;

    async function load() {
      const result = await fetchCourses();

      if (!active) {
        return;
      }

      if (result.ok) {
        setListState({
          status: "success",
          data: result.data,
        });
      } else {
        setListState({
          status: "error",
          reason: result.reason,
        });
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, []);

  async function handleSelect(course: Course) {
  const requestId = ++latestRequestId.current;

  setDetailState({ status: "loading" });

  const result = await fetchCourseDetail(course.id);

  if (requestId !== latestRequestId.current) {
    return;
  }

  if (result.ok) {
    setDetailState({
      status: "success",
      data: result.data,
    });
  } else {
    setDetailState({
      status: "error",
      reason: result.reason,
    });
  }
}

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

  const courses =
    listState.status === "success"
      ? listState.data
      : [];

  return (
    <main className="w-full min-w-0 space-y-8 p-4">
      <section>
        <h1 className="mb-4 text-2xl font-bold">
          授業一覧
        </h1>

        {listState.status === "loading" && (
          <p>読み込み中</p>
        )}

        {listState.status === "error" && (
          <p className="text-red-600">
            {errorMessages[listState.reason]}
          </p>
        )}

        {listState.status === "success" && (
          <>
            {courses.length === 0 ? (
              <p>授業はまだありません</p>
            ) : (
              <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
                <div className="min-w-0">
                  <TimetableGrid
                    courses={courses}
                    onSelect={handleSelect}
                  />
                </div>

                <aside className="min-w-0">
                  <h2 className="mb-2 text-lg font-bold">
                    授業詳細
                  </h2>

                  {detailState.status === "idle" && (
                    <p>授業を選択してください</p>
                  )}

                  {detailState.status === "loading" && (
                    <p>読み込み中</p>
                  )}

                  {detailState.status === "error" && (
                    <p className="text-red-600">
                      {errorMessages[detailState.reason]}
                    </p>
                  )}

                  {detailState.status === "success" && (
                    <CourseDetail
                      course={detailState.data}
                    />
                  )}
                </aside>
              </div>
            )}
          </>
        )}
      </section>

      <section className="space-y-4 border-t pt-6">
        <h2 className="text-2xl font-bold">
          自分の時間割
        </h2>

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
      </section>
    </main>
  );
}

export default App;
