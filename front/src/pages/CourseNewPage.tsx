import {
  Link,
  useNavigate,
  useOutletContext,
} from "react-router";

import { CourseForm } from "../components/CourseForm.tsx";
import { createCourse } from "../api/courses.ts";
import type { LayoutContext } from "./Layout.tsx";

export function CourseNewPage() {
  const navigate = useNavigate();

  const { applySavedCourse } =
    useOutletContext<LayoutContext>();

  return (
    <div>
      <Link
        to="/courses"
        className="text-blue-600 hover:underline"
      >
        授業一覧へ戻る
      </Link>

      <h1 className="my-5 text-2xl font-bold">
        授業登録
      </h1>

      <CourseForm
        buttonLabel="登録する"
        onSave={async (input) => {
          const result = await createCourse(input);

          if (result.ok) {
            applySavedCourse(result.data);
          }

          return result;
        }}
        onSuccess={(id) =>
          navigate(`/courses/${id}`)
        }
      />
    </div>
  );
}