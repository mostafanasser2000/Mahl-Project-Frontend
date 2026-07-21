import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Customer } from "./useCustomers";

export interface OverdueCustomer extends Customer {
  last_payment_date: string | null;
  days_overdue: number;
}

export function useOverdueCustomers(daysThreshold = 30) {
  return useQuery({
    queryKey: ["overdue-customers", daysThreshold],
    queryFn: () =>
      api.get<OverdueCustomer[]>(`/reports/overdue-customers?days=${daysThreshold}`),
  });
}
