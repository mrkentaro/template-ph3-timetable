import { createBrowserRouter } from "react-router";

import { Layout } from "./pages/Layout.tsx";
import { CoursesPage } from "./pages/CoursesPage.tsx";
import { CourseDetailPage } from "./pages/CourseDetailPage.tsx";
import { NotFoundPage } from "./pages/NotFoundPage.tsx";
import { CourseNewPage } from "./pages/CourseNewPage.tsx";
import { CourseEditPage } from "./pages/CourseEditPage.tsx";
import { RequireAuth } from "./pages/RequireAuth.tsx";
import { RequireAdmin } from "./pages/RequireAdmin.tsx";
import { LoginPage } from "./pages/LoginPage.tsx";
import { MyTimetablePage } from "./pages/MyTimetablePage.tsx";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />,

    children: [
      {
        element: <RequireAuth />,
        children: [
          {
            index: true,
            element: <MyTimetablePage />,
          },
          {
            element: <RequireAdmin />,
            children: [
              {
                path: "courses/new",
                element: <CourseNewPage />,
              },
              {
                path: "courses/:id/edit",
                element: <CourseEditPage />,
              },
            ],
          },
        ],
      },
      {
        path: "login",
        element: <LoginPage />,
      },
      {
        path: "courses",
        element: <CoursesPage />,
      },
      {
        path: "courses/:id",
        element: <CourseDetailPage />,
      },
      {
        path: "*",
        element: <NotFoundPage />,
      },
    ],
  },
]);
