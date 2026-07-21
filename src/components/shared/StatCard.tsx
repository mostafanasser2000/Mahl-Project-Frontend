import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type StatVariant = "primary" | "success" | "warning" | "danger";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  variant?: StatVariant;
  subtitle?: string;
  trend?: {
    value: number;
    isPositive: boolean;
  };
}

const variantStyles: Record<StatVariant, { border: string; icon: string }> = {
  primary: {
    border: "border-r-primary",
    icon: "bg-primary/10 text-primary",
  },
  success: {
    border: "border-r-success",
    icon: "bg-success/10 text-success",
  },
  warning: {
    border: "border-r-warning",
    icon: "bg-warning/10 text-warning",
  },
  danger: {
    border: "border-r-debt",
    icon: "bg-debt/10 text-debt",
  },
};

export function StatCard({
  title,
  value,
  icon: Icon,
  variant = "primary",
  subtitle,
  trend,
}: StatCardProps) {
  const styles = variantStyles[variant];

  return (
    <div
      className={cn(
        "stat-card border-r-4 animate-fade-in",
        styles.border
      )}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight">{value}</p>
          {subtitle && (
            <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>
          )}
          {trend && (
            <div
              className={cn(
                "mt-2 flex items-center gap-1 text-xs font-medium",
                trend.isPositive ? "text-success" : "text-debt"
              )}
            >
              <span>{trend.isPositive ? "+" : ""}{trend.value}%</span>
              <span className="text-muted-foreground">من الأمس</span>
            </div>
          )}
        </div>
        <div className={cn("rounded-lg p-3", styles.icon)}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}
