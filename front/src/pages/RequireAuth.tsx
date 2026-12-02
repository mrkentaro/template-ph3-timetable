import {
  Navigate,
  Outlet,
  useLocation,
  useOutletContext,
} from "react-router";

import { useAuth } from "../auth/AuthContext.tsx";

export function RequireAuth() {
  const { auth } = useAuth();
  const location = useLocation();
  const layout = useOutletContext();

  if (auth.status === "checking") {
    return <p>確認中</p>;
  }

  if (auth.status === "guest") {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location.pathname + location.search,
        }}
      />
    );
  }

  return <Outlet context={layout} />;
}