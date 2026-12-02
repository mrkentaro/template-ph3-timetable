import { useEffect, useState } from "react";

import {
  Link,
  useNavigate,
  useOutletContext,
  useParams,
} from "react-router";

import { CourseForm } from "../components/CourseForm.tsx";

import {
  fetchCourseDetail,
  updateCourse,
} from "../api/courses.ts";

import type {
  CourseDetail,
  CourseInput,
} from "../api/courses.ts";

import type { LayoutContext } from "./Layout.tsx";

type EditState =
  | {
      status: "loading";
    }
  | {
      status: "error";
      message: string;
    }
  | {
      status: "success";
      course: CourseDetail;
    };

export function CourseEditPage() {
  const params = useParams();

  const id =
    params.id !== undefined &&
    /^[1-9][0-9]*$/.test(params.id) &&
    Number.isSafeInteger(Number(params.id))
      ? Number(params.id)
      : null;

  if (id === null) {
    return <p>授業が見つかりません</p>;
  }

  return <CourseEditContent key={id} id={id} />;
}

function CourseEditContent({
  id,
}: {
  id: number;
}) {
  const navigate = useNavigate();

  const { applySavedCourse } =
    useOutletContext<LayoutContext>();

  const [state, setState] = useState<EditState>({
    status: "loading",
  });

  useEffect(() => {
    let active = true;

    fetchCourseDetail(id).then((result) => {
      if (!active) return;

      if (result.ok) {
        setState({
          status: "success",
          course: result.data,
        });
      } else {
        setState({
          status: "error",
          message:
            result.reason === "notFound"
              ? "授業が見つかりません"
              : "授業を読み込めませんでした",
        });
      }
    });

    return () => {
      active = false;
    };
  }, [id]);

  if (state.status === "loading") {
    return <p>読み込み中...</p>;
  }

  if (state.status === "error") {
    return <p>{state.message}</p>;
  }

  const course = state.course;

  const initial: CourseInput = {
    code: course.code,
    name: course.name,
    teacher: course.teacher,
    day: course.day,
    period: course.period,
    room: course.room,
    credits: course.credits,
    required: course.required,
  };

  return (
    <div>
      <Link
        to={`/courses/${id}`}
        className="text-blue-600 hover:underline"
      >
        授業詳細へ戻る
      </Link>

      <h1 className="my-5 text-2xl font-bold">
        授業更新
      </h1>

      <CourseForm
        initial={initial}
        buttonLabel="更新する"
        onSave={async (input) => {
          const patch: Partial<CourseInput> = {};

          if (input.code !== initial.code) {
            patch.code = input.code;
          }

          if (input.name !== initial.name) {
            patch.name = input.name;
          }

          if (input.teacher !== initial.teacher) {
            patch.teacher = input.teacher;
          }

          if (input.day !== initial.day) {
            patch.day = input.day;
          }

          if (input.period !== initial.period) {
            patch.period = input.period;
          }

          if (input.room !== initial.room) {
            patch.room = input.room;
          }

          if (input.credits !== initial.credits) {
            patch.credits = input.credits;
          }

          if (input.required !== initial.required) {
            patch.required = input.required;
          }

          const result = await updateCourse(id, patch);

          if (result.ok) {
            applySavedCourse(result.data);
          }

          return result;
        }}
        onSuccess={(savedId) =>
          navigate(`/courses/${savedId}`)
        }
      />
    </div>
  );
}