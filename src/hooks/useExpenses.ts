import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

export interface Expense {
  id: string;
  title: string;
  description?: string;
  amount: number;
  date: string;
  type: "purchase" | "other";
  user_id: string;
  created_at: string;
  purchase_invoice?: PurchaseInvoice;
}

export interface PurchaseInvoice {
  id: string;
  supplier_name?: string | null;
  items: PurchaseInvoiceItem[];
}

export interface PurchaseInvoiceItem {
  id: string;
  purchase_invoice_id: string;
  product_id?: string;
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
    product_id?: string;
    product_name: string;
    quantity: number;
    unit_price: number;
  }[];
}

function buildDateQuery(dateRange?: { from: Date; to: Date }) {
  if (!dateRange) return "";
  return `?start=${dateRange.from.toISOString()}&end=${dateRange.to.toISOString()}`;
}

export function useExpenses(dateRange?: { from: Date; to: Date }) {
  return useQuery({
    queryKey: ["expenses", dateRange?.from, dateRange?.to],
    queryFn: () => api.get<Expense[]>(`/expenses${buildDateQuery(dateRange)}`),
  });
}

export function useCreateExpense() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: (input: CreateExpenseInput) =>
      api.post<Expense>("/expenses", {
        title: input.title,
        description: input.description,
        amount: input.amount,
        date: input.date || new Date().toISOString(),
        type: input.type,
      }),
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
    mutationFn: (input: CreatePurchaseInput) =>
      api.post<Expense>("/expenses/purchase", {
        title: input.title,
        description: input.description,
        supplier_name: input.supplier_name,
        items: input.items,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["report-stats"] });
      toast({
        title: "تم إضافة فاتورة الشراء بنجاح",
        description: "تم تحديث المخزون تلقائياً",
      });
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
    mutationFn: (id: string) => api.delete<{ success: boolean }>(`/expenses/${id}`),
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
  id: string;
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
