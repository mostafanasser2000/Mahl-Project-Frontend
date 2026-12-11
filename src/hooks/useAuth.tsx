import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api, getAuthToken, setAuthToken, clearAuthToken } from "@/lib/api";
import { PermissionKey } from "@/lib/permissions";

export type AppRole = "admin" | "worker";

export interface AuthUser {
  id: string;
  username: string;
  fullName: string;
  role: AppRole;
  permissions?: PermissionKey[];
}

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  isAdmin: boolean;
  permissions: PermissionKey[];
  hasPermission: (permission: PermissionKey) => boolean;
  hasAnyPermission: (permissions: PermissionKey[]) => boolean;
  getDefaultRoute: () => string;
  login: (username: string, password: string) => Promise<{ error: string | null }>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const queryClient = useQueryClient();

  useEffect(() => {
    // Ensure stale localStorage tokens never bypass the launch user selection screen
    localStorage.removeItem("auth_token");
    const token = getAuthToken();
    if (token) {
      api
        .get<AuthUser>("/auth/me")
        .then((u) => setUser(u))
        .catch(() => clearAuthToken())
        .finally(() => setIsLoading(false));
    } else {
      setIsLoading(false);
    }
  }, []);

  const login = async (
    username: string,
    password: string
  ): Promise<{ error: string | null }> => {
    try {
      const { token, user: u } = await api.post<{
        token: string;
        user: AuthUser;
      }>("/auth/login", { username, password });
      setAuthToken(token);
      setUser(u);
      return { error: null };
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "حدث خطأ أثناء تسجيل الدخول";
      return { error: message };
    }
  };

  const logout = () => {
    clearAuthToken();
    queryClient.clear();
    setUser(null);
  };

  const isAdmin = user?.role === "admin";
  const permissions = (user?.permissions || []) as PermissionKey[];

  const hasPermission = (permission: PermissionKey): boolean => {
    if (!user) return false;
    if (isAdmin) return true;
    return permissions.includes(permission);
  };

  const hasAnyPermission = (perms: PermissionKey[]): boolean => {
    if (!user) return false;
    if (isAdmin) return true;
    return perms.some((p) => permissions.includes(p));
  };

  const getDefaultRoute = (): string => {
    if (!user) return "/login";
    if (isAdmin || hasPermission("dashboard.view")) return "/";
    if (hasPermission("pos.view")) return "/pos";
    if (hasPermission("customers.view")) return "/customers";
    if (hasPermission("invoices.view")) return "/invoices";
    if (hasPermission("revenue.view")) return "/revenue";
    if (hasPermission("inventory.view")) return "/inventory";
    if (hasPermission("orders.view")) return "/orders";
    if (hasPermission("expenses.view")) return "/expenses";
    if (hasPermission("reports.view")) return "/reports";
    return "/unauthorized";
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAdmin,
        permissions,
        hasPermission,
        hasAnyPermission,
        getDefaultRoute,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
