import { Outlet, useOutletContext } from "react-router";

import { useAuth } from "../auth/AuthContext.tsx";

export function RequireAdmin() {
  const { auth } = useAuth();
  const layout = useOutletContext();

  if (
    auth.status !== "signedIn" ||
    !auth.user.is_admin
  ) {
    return <p>このページを見る権限がありません</p>;
  }

  return <Outlet context={layout} />;
}
