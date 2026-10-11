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
} from "lucide-react";
import { cn } from "@/lib/utils";
import { AR } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";

interface NavItem {
  title: string;
  icon: React.ElementType;
  path: string;
  adminOnly?: boolean;
}

const navItems: NavItem[] = [
  { title: AR.nav.dashboard, icon: LayoutDashboard, path: "/" },
  { title: AR.nav.inventory, icon: Package, path: "/inventory" },
  { title: AR.nav.pos, icon: ShoppingCart, path: "/pos" },
  { title: "الفواتير", icon: FileText, path: "/invoices" },
  { title: "الإيرادات", icon: Receipt, path: "/revenue" },
  { title: AR.nav.customers, icon: Users, path: "/customers" },
  { title: "الطلبات", icon: ClipboardList, path: "/orders" },
  { title: "المصروفات", icon: Store, path: "/expenses" },
  { title: AR.nav.reports, icon: BarChart3, path: "/reports", adminOnly: true },
  { title: "المستخدمين", icon: UserCog, path: "/users", adminOnly: true },
];

interface AppSidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

export function AppSidebar({ collapsed, onToggle, mobileOpen, onMobileClose }: AppSidebarProps) {
  const location = useLocation();
  const { user, isAdmin, logout } = useAuth();

  const filteredItems = navItems.filter(
    (item) => !item.adminOnly || isAdmin
  );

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
      <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sidebar-primary">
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
          className="hidden md:inline-flex text-sidebar-foreground hover:bg-sidebar-accent"
        >
          {collapsed ? (
            <ChevronLeft className="h-5 w-5" />
          ) : (
            <ChevronRight className="h-5 w-5" />
          )}
        </Button>
        {/* Close button for mobile */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onMobileClose}
          className="inline-flex md:hidden text-sidebar-foreground hover:bg-sidebar-accent"
        >
          <ChevronRight className="h-5 w-5" />
        </Button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 p-3 overflow-y-auto">
        {filteredItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onMobileClose}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                isActive
                  ? "bg-sidebar-primary text-sidebar-primary-foreground"
                  : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground",
                collapsed && "md:justify-center md:px-2"
              )}
            >
              <Icon className="h-5 w-5 flex-shrink-0" />
              <span
                className={cn(
                  "transition-opacity duration-200",
                  collapsed && "md:hidden md:w-0 md:opacity-0"
                )}
              >
                {item.title}
              </span>
            </NavLink>
          );
        })}
      </nav>

      {/* User section */}
      <div className="border-t border-sidebar-border p-3">
        <div
          className={cn(
            "mb-2 flex items-center gap-3 rounded-lg bg-sidebar-accent/50 px-3 py-2",
            collapsed && "md:justify-center"
          )}
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-sidebar-primary text-sm font-bold text-sidebar-primary-foreground shrink-0">
            {user?.fullName?.charAt(0) || user?.username?.charAt(0) || "م"}
          </div>
          <div
            className={cn(
              "flex-1 min-w-0 transition-opacity duration-200",
              collapsed && "md:hidden md:w-0 md:opacity-0"
            )}
          >
            <p className="text-sm font-medium truncate">{user?.fullName || user?.username}</p>
            <p className="text-xs text-sidebar-foreground/60">
              {isAdmin ? AR.auth.adminRole : AR.auth.workerRole}
            </p>
          </div>
        </div>

        <Button
          variant="ghost"
          onClick={() => {
            handleLogout();
            onMobileClose?.();
          }}
          className={cn(
            "w-full justify-start gap-3 text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground",
            collapsed && "md:justify-center md:px-0"
          )}
        >
          <LogOut className="h-5 w-5 shrink-0" />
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