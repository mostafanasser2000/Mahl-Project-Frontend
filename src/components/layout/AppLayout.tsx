import { useState, ReactNode } from "react";
import { AppSidebar } from "./AppSidebar";
import { cn } from "@/lib/utils";

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="min-h-screen bg-background" dir="rtl">
      <AppSidebar
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
      />
      <main
        className={cn(
          "min-h-screen transition-all duration-300",
          // Sidebar is fixed on the RIGHT in RTL
          sidebarCollapsed ? "mr-20" : "mr-64"
        )}
      >
        <div className="p-6">{children}</div>
      </main>
    </div>
  );
}
