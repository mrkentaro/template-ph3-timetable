import { createBrowserRouter } from "react-router";

import { Layout } from "./pages/Layout.tsx";
import { TimetablePage } from "./pages/TimetablePage.tsx";
import { CoursesPage } from "./pages/CoursesPage.tsx";
import { CourseDetailPage } from "./pages/CourseDetailPage.tsx";
import { NotFoundPage } from "./pages/NotFoundPage.tsx";
import { CourseNewPage } from "./pages/CourseNewPage.tsx";
import { CourseEditPage } from "./pages/CourseEditPage.tsx";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />,

    children: [
      {
        index: true,
        element: <TimetablePage />,
      },
      {
        path: "courses",
        element: <CoursesPage />,
      },
      {
        path: "courses/new",
        element: <CourseNewPage />,
      },
      {
        path: "courses/:id",
        element: <CourseDetailPage />,
      },
      {
        path: "courses/:id/edit",
        element: <CourseEditPage />,
      },
      {
        path: "*",
        element: <NotFoundPage />,
      },
    ],
  },
]);