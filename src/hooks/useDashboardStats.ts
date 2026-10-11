import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export interface DashboardStats {
  totalSales: number;
  totalExpenses: number;
  netProfit: number;
  totalDebt: number;
  invoicesCount: number;
  actualCashCollected?: number;
}

export interface RecentInvoice {
  id: string;
  total_amount: number;
  is_credit: boolean;
  created_at: string;
  customer?: {
    name: string;
  } | null;
}

export function useDashboardStats() {
  return useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: () => api.get<DashboardStats>("/dashboard/stats"),
  });
}

export function useRecentInvoices(limit = 5) {
  return useQuery({
    queryKey: ["recent-invoices", limit],
    queryFn: () => api.get<RecentInvoice[]>(`/dashboard/recent-invoices?limit=${limit}`),
  });
}
