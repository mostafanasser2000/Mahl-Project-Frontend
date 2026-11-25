import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  BarChart3,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Store,
  UserCog,
  Receipt,
  FileText,
  ClipboardList,
  Activity,
  RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { AR } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useSystemHealth, useSyncDatabase, useCheckUpdates } from "@/hooks/useSystemHealth";
import { PermissionKey } from "@/lib/permissions";

interface NavItem {
  title: string;
  icon: React.ElementType;
  path: string;
  permission?: PermissionKey;
  adminOnly?: boolean;
}

const navItems: NavItem[] = [
  { title: AR.nav.dashboard, icon: LayoutDashboard, path: "/", permission: "dashboard.view" },
  { title: AR.nav.inventory, icon: Package, path: "/inventory", permission: "inventory.view" },
  { title: AR.nav.pos, icon: ShoppingCart, path: "/pos", permission: "pos.view" },
  { title: "الفواتير", icon: FileText, path: "/invoices", permission: "invoices.view" },
  { title: "الإيرادات", icon: Receipt, path: "/revenue", permission: "revenue.view" },
  { title: AR.nav.customers, icon: Users, path: "/customers", permission: "customers.view" },
  { title: "الطلبات", icon: ClipboardList, path: "/orders", permission: "orders.view" },
  { title: "المصروفات", icon: Store, path: "/expenses", permission: "expenses.view" },
  { title: AR.nav.reports, icon: BarChart3, path: "/reports", permission: "reports.view" },
  { title: "المستخدمين", icon: UserCog, path: "/users", adminOnly: true },
  { title: "صحة النظام والمزامنة", icon: Activity, path: "/system-health", adminOnly: true },
];

interface AppSidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

export function AppSidebar({ collapsed, onToggle, mobileOpen, onMobileClose }: AppSidebarProps) {
  const location = useLocation();
  const { user, isAdmin, hasPermission, logout } = useAuth();
  const { data: health } = useSystemHealth(isAdmin);
  const syncMutation = useSyncDatabase();
  const { data: updateStatus } = useCheckUpdates(isAdmin);

  const filteredItems = navItems.filter((item) => {
    if (item.adminOnly) return isAdmin;
    if (isAdmin) return true;
    if (item.permission) return hasPermission(item.permission);
    return true;
  });

  const handleLogout = async () => {
    await logout();
  };

  return (
    <aside
      className={cn(
        "fixed right-0 top-0 z-50 flex h-screen flex-col bg-sidebar text-sidebar-foreground transition-all duration-300 md:translate-x-0",
        collapsed ? "md:w-20" : "md:w-64",
        mobileOpen ? "translate-x-0 w-64" : "translate-x-full w-64 md:translate-x-0"
      )}
    >
      {/* Logo */}
      <div className="flex h-14 items-center justify-between border-b border-sidebar-border px-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sidebar-primary">
            <Store className="h-5 w-5 text-sidebar-primary-foreground" />
          </div>
          <span
            className={cn(
              "text-sm font-bold text-sidebar-foreground truncate",
              collapsed && "md:hidden"
            )}
          >
            النور للأدوات المنزلية
          </span>
        </div>
        {/* Toggle button for desktop */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggle}
          className="hidden md:inline-flex h-8 w-8 text-sidebar-foreground hover:bg-sidebar-accent"
        >
          {collapsed ? (
            <ChevronLeft className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
        </Button>
        {/* Close button for mobile */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onMobileClose}
          className="inline-flex md:hidden h-8 w-8 text-sidebar-foreground hover:bg-sidebar-accent"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-0.5 p-2 overflow-y-auto scrollbar-none">
        {filteredItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onMobileClose}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200",
                isActive
                  ? "bg-sidebar-primary text-sidebar-primary-foreground"
                  : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground",
                collapsed && "md:justify-center md:px-2"
              )}
            >
              <Icon className="h-4.5 w-4.5 flex-shrink-0" />
              <span
                className={cn(
                  "transition-opacity duration-200 flex-1 flex items-center justify-between",
                  collapsed && "md:hidden md:w-0 md:opacity-0"
                )}
              >
                <span>{item.title}</span>
                {item.path === "/system-health" && updateStatus?.updateAvailable && (
                  <span className="h-2 w-2 rounded-full bg-blue-500 animate-ping" />
                )}
              </span>
            </NavLink>
          );
        })}
      </nav>

      {/* System Health Status Widget */}
      <div className="border-t border-sidebar-border p-2">
        <NavLink
          to="/system-health"
          onClick={onMobileClose}
          className={cn(
            "flex items-center justify-between rounded-lg bg-sidebar-accent/40 hover:bg-sidebar-accent px-2 py-1.5 text-xs transition-colors",
            collapsed && "md:justify-center md:p-1.5"
          )}
        >
          <div className={cn("flex items-center gap-2 min-w-0", collapsed && "md:hidden")}>
            <span
              className={cn(
                "h-2 w-2 rounded-full shrink-0",
                health?.online ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
              )}
            />
            <span className="font-semibold text-sidebar-foreground truncate text-xs">
              {health?.online ? "متصل بالسحاب" : "يعمل محلياً"}
            </span>
          </div>

          {isAdmin && (
            <Button
              variant="ghost"
              size="icon"
              title="رفع نسخة احتياطية إلى السحاب (Neon)"
              disabled={syncMutation.isPending || !health?.online}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                syncMutation.mutate("push");
              }}
              className={cn(
                "h-6 w-6 text-sidebar-foreground/80 hover:text-sidebar-foreground",
                collapsed && "h-7 w-7"
              )}
            >
              <RefreshCw
                className={cn(
                  "h-3.5 w-3.5",
                  syncMutation.isPending && "animate-spin text-primary"
                )}
              />
            </Button>
          )}
        </NavLink>
      </div>

      {/* User section */}
      <div className="border-t border-sidebar-border p-2.5">
        <div
          className={cn(
            "mb-1.5 flex items-center gap-2.5 rounded-lg bg-sidebar-accent/50 px-2.5 py-1.5",
            collapsed && "md:justify-center"
          )}
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-sidebar-primary text-xs font-bold text-sidebar-primary-foreground shrink-0">
            {user?.fullName?.charAt(0) || user?.username?.charAt(0) || "م"}
          </div>
          <div
            className={cn(
              "flex-1 min-w-0 transition-opacity duration-200",
              collapsed && "md:hidden md:w-0 md:opacity-0"
            )}
          >
            <p className="text-xs font-medium truncate">{user?.fullName || user?.username}</p>
            <p className="text-[11px] text-sidebar-foreground/60">
              {isAdmin ? AR.auth.adminRole : AR.auth.workerRole}
            </p>
          </div>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            handleLogout();
            onMobileClose?.();
          }}
          className={cn(
            "w-full justify-start gap-2.5 text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground h-8 text-xs font-medium",
            collapsed && "md:justify-center md:px-0"
          )}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span
            className={cn(
              "transition-opacity duration-200",
              collapsed && "md:hidden md:w-0 md:opacity-0"
            )}
          >
            {AR.nav.logout}
          </span>
        </Button>
      </div>
    </aside>
  );
}