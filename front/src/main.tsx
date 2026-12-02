import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router";

import "./index.css";
import { router } from "./routes.tsx";
import { AuthProvider } from "./auth/AuthContext.tsx";
const root = document.getElementById("root")!;

createRoot(root).render(
  <StrictMode>
  <AuthProvider>
    <RouterProvider router={router} />
  </AuthProvider>
</StrictMode>
);