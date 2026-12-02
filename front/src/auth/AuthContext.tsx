import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import type { ReactNode } from "react";

import {
  getUser,
  login as loginApi,
  logout as logoutApi,
} from "../api/auth.ts";

import type { User } from "../api/auth.ts";
import { setOnUnauthorized } from "../api/client.ts";

export type Auth =
  | { status: "checking" }
  | { status: "guest" }
  | { status: "signedIn"; user: User };

type AuthValue = {
  auth: Auth;
  login: (
    email: string,
    password: string
  ) => Promise<Response>;
  logout: () => Promise<boolean>;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [auth, setAuth] = useState<Auth>({
    status: "checking",
  });

  useEffect(() => {
    let active = true;

    setOnUnauthorized(() => {
      setAuth({ status: "guest" });
    });

    getUser()
      .then((user) => {
        if (!active) return;

        if (user) {
          setAuth({
            status: "signedIn",
            user,
          });
        } else {
          setAuth({ status: "guest" });
        }
      })
      .catch(() => {
        if (active) {
          setAuth({ status: "guest" });
        }
      });

    return () => {
      active = false;
      setOnUnauthorized(() => {});
    };
  }, []);

  async function login(
    email: string,
    password: string
  ) {
    const response = await loginApi(email, password);

    if (response.ok) {
      const user = await getUser();

      if (!user) {
        throw new Error("ログイン情報を確認できませんでした");
      }

      setAuth({
        status: "signedIn",
        user,
      });
    }

    return response;
  }

  async function logout(): Promise<boolean> {
    try {
      const response = await logoutApi();

      if (!response.ok) return false;

      setAuth({ status: "guest" });

      return true;
    } catch {
      return false;
    }
  }

  return (
    <AuthContext.Provider value={{ auth, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);

  if (value === null) {
    throw new Error(
      "useAuthはAuthProviderの中で使ってください"
    );
  }

  return value;
}