import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export interface ReportStats {
  totalSales: number;
  cashSales: number;
  creditSales: number;
  invoicesCount: number;
  grossProfit: number;
  totalExpenses: number;
  netProfit: number;
  totalDebt: number;
}

export interface TopProduct {
  id: string;
  name: string;
  totalQuantity: number;
  totalAmount: number;
}

export interface TopDebtor {
  id: string;
  name: string;
  totalDebt: number;
}

export type PeriodType = "today" | "week" | "month" | "year" | "custom";

export interface DateRange {
  from: Date;
  to: Date;
}

function getDateRange(
  period: PeriodType,
  customRange?: DateRange
): { start: Date; end: Date } {
  if (period === "custom" && customRange) {
    return {
      start: new Date(
        customRange.from.getFullYear(),
        customRange.from.getMonth(),
        customRange.from.getDate(),
        0, 0, 0, 0
      ),
      end: new Date(
        customRange.to.getFullYear(),
        customRange.to.getMonth(),
        customRange.to.getDate(),
        23, 59, 59, 999
      ),
    };
  }

  const now = new Date();
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  let start: Date;

  switch (period) {
    case "today":
      start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
      break;
    case "week": {
      const dayOfWeek = now.getDay();
      const diffToSaturday = dayOfWeek === 6 ? 0 : dayOfWeek + 1;
      start = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - diffToSaturday,
        0, 0, 0, 0
      );
      break;
    }
    case "month":
      start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      break;
    case "year":
      start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
      break;
    default:
      start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  }

  return { start, end };
}

export function useReportStats(period: PeriodType, customRange?: DateRange) {
  return useQuery({
    queryKey: [
      "report-stats",
      period,
      customRange?.from?.toISOString(),
      customRange?.to?.toISOString(),
    ],
    queryFn: () => {
      const { start, end } = getDateRange(period, customRange);
      return api.get<ReportStats>(
        `/reports/stats?start=${start.toISOString()}&end=${end.toISOString()}`
      );
    },
  });
}

export function useTopProducts(period: PeriodType, customRange?: DateRange, limit = 5) {
  return useQuery({
    queryKey: [
      "top-products",
      period,
      customRange?.from?.toISOString(),
      customRange?.to?.toISOString(),
      limit,
    ],
    queryFn: () => {
      const { start, end } = getDateRange(period, customRange);
      return api.get<TopProduct[]>(
        `/reports/top-products?start=${start.toISOString()}&end=${end.toISOString()}&limit=${limit}`
      );
    },
  });
}

export function useTopDebtors(limit = 5) {
  return useQuery({
    queryKey: ["top-debtors", limit],
    queryFn: () => api.get<TopDebtor[]>(`/reports/top-debtors?limit=${limit}`),
  });
}
