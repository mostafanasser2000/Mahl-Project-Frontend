import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export interface RevenueItem {
  id: string;
  raw_id: number;
  source: "invoice" | "customer_transaction";
  category: "cash_sale" | "installment" | "down_payment";
  category_label: string;
  amount: number;
  original_amount: number;
  returned_amount: number;
  payment_method: string;
  customer_id?: number | null;
  customer_name: string;
  created_at: string;
  reference_id?: string | null;
  user_name?: string | null;
  note?: string | null;
}

export interface RevenueSummary {
  total_collected: number;
  by_method: {
    cash: number;
    wallet: number;
    instapay: number;
  };
  by_category: {
    cash_sale: number;
    installment: number;
    down_payment: number;
  };
  total_count: number;
}

export interface RevenueResponse {
  items: RevenueItem[];
  summary: RevenueSummary;
}

export type PeriodType = "today" | "week" | "month" | "year";

export function getDateRange(period: PeriodType): { start: Date; end: Date } {
  const now = new Date();
  const end = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    23,
    59,
    59,
    999,
  );
  let start: Date;

  switch (period) {
    case "today":
      start = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        0,
        0,
        0,
        0,
      );
      break;
    case "week":
      const dayOfWeek = now.getDay();
      const diffToSaturday = dayOfWeek === 6 ? 0 : dayOfWeek + 1;
      start = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - diffToSaturday,
        0,
        0,
        0,
        0,
      );
      break;
    case "month":
      start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      break;
    case "year":
      start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
      break;
    default:
      start = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        0,
        0,
        0,
        0,
      );
  }

  return { start, end };
}

export function useRevenue(period: PeriodType) {
  const { start, end } = getDateRange(period);
  return useQuery<RevenueResponse>({
    queryKey: ["revenue", period],
    queryFn: () =>
      api.get<RevenueResponse>(
        `/revenue?start=${start.toISOString()}&end=${end.toISOString()}`,
      ),
  });
}
