import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

export interface Expense {
  id: number;
  title: string;
  description?: string;
  amount: number;
  date: string;
  type: "purchase" | "other";
  user_id: number;
  created_at: string;
  purchase_invoice?: PurchaseInvoice;
}

export interface PurchaseInvoice {
  id: number;
  supplier_name?: string | null;
  items: PurchaseInvoiceItem[];
}

export interface PurchaseInvoiceItem {
  id: number;
  purchase_invoice_id: number;
  product_id?: number | null;
  product_name: string;
  quantity: number;
  unit_price: number;
}

export interface CreateExpenseInput {
  title: string;
  description?: string;
  amount: number;
  date?: string;
  type: "purchase" | "other";
}

export interface CreatePurchaseInput {
  title: string;
  description?: string;
  supplier_name?: string;
  items: {
    product_id?: number | string;
    product_name: string;
    quantity: number;
    unit_price: number;
  }[];
}

function buildDateQuery(dateRange?: { from: Date; to: Date }) {
  if (!dateRange) return "";
  const params = new URLSearchParams();
  if (dateRange.from) params.set("from", dateRange.from.toISOString());
  if (dateRange.to) params.set("to", dateRange.to.toISOString());
  const str = params.toString();
  return str ? `?${str}` : "";
}

export function useExpenses(dateRange?: { from: Date; to: Date }) {
  return useQuery<Expense[]>({
    queryKey: ["expenses", dateRange?.from?.toISOString(), dateRange?.to?.toISOString()],
    queryFn: () => api.get<Expense[]>(`/expenses${buildDateQuery(dateRange)}`),
  });
}

export function useCreateExpense() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: (data: CreateExpenseInput) => api.post<Expense>("/expenses", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      queryClient.invalidateQueries({ queryKey: ["report-stats"] });
      toast({ title: "تم إضافة المصروف بنجاح" });
    },
    onError: (error: Error) => {
      toast({
        title: "خطأ في إضافة المصروف",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

export function useCreatePurchase() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: (data: CreatePurchaseInput) => api.post<Expense>("/expenses/purchase", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["report-stats"] });
      toast({ title: "تم إضافة فاتورة الشراء وتحديث المخزون بنجاح" });
    },
    onError: (error: Error) => {
      toast({
        title: "خطأ في إضافة فاتورة الشراء",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

export function useDeleteExpense() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: (id: number | string) => api.delete<{ success: boolean }>(`/expenses/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      queryClient.invalidateQueries({ queryKey: ["report-stats"] });
      toast({ title: "تم حذف المصروف بنجاح" });
    },
    onError: (error: Error) => {
      toast({
        title: "خطأ في حذف المصروف",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

export interface UpdateExpenseInput {
  id: number | string;
  data: Partial<CreateExpenseInput>;
}

export function useUpdateExpense() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: ({ id, data }: UpdateExpenseInput) =>
      api.put<Expense>(`/expenses/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      queryClient.invalidateQueries({ queryKey: ["report-stats"] });
      toast({ title: "تم تحديث المصروف بنجاح" });
    },
    onError: (error: Error) => {
      toast({
        title: "خطأ في تحديث المصروف",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}
