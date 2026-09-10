import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Product } from "@/hooks/useProducts";

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface CreateInvoiceData {
  items: CartItem[];
  isCredit: boolean;
  customerId?: number | string;
  customerName?: string;
  userId: number | string;
  downPayment?: number;
  paymentStatus?: "paid" | "pending";
}

export function useCreateInvoice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateInvoiceData) => api.post("/invoices", data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      queryClient.invalidateQueries({ queryKey: ["invoices-history"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      queryClient.invalidateQueries({ queryKey: ["reports"] });

      if (variables.isCredit && variables.customerId) {
        queryClient.invalidateQueries({ queryKey: ["customers"] });
        queryClient.invalidateQueries({
          queryKey: ["customer", variables.customerId],
        });
        queryClient.invalidateQueries({ queryKey: ["customer-transactions"] });
      }

      toast.success(
        variables.isCredit
          ? "تم إنشاء فاتورة آجل بنجاح"
          : variables.paymentStatus === "pending"
            ? "تم تسجيل فاتورة كاش مؤجل بنجاح"
            : "تم إنشاء فاتورة نقدية بنجاح",
      );
    },
    onError: (error: Error) => {
      console.error("Error creating invoice:", error);
      toast.error("حدث خطأ أثناء إنشاء الفاتورة");
    },
  });
}

export function useConfirmDelayedPayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (invoiceId: number | string) =>
      api.put(`/invoices/${invoiceId}/confirm-payment`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      queryClient.invalidateQueries({ queryKey: ["invoices-history"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      queryClient.invalidateQueries({ queryKey: ["reports"] });
      toast.success("تم تأكيد دفع الفاتورة بنجاح");
    },
    onError: (error: Error) => {
      console.error("Error confirming payment:", error);
      toast.error("حدث خطأ أثناء تأكيد الدفع");
    },
  });
}

export interface ReturnItemInput {
  product_id?: number | string;
  product_name: string;
  quantity: number;
  price: number;
}

export interface CreateReturnInput {
  invoiceId: number | string;
  items: ReturnItemInput[];
}

export function useCreateReturn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ invoiceId, items }: CreateReturnInput) =>
      api.post(`/invoices/${invoiceId}/returns`, { items }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      queryClient.invalidateQueries({ queryKey: ["invoices-history"] });
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      queryClient.invalidateQueries({ queryKey: ["customer-transactions"] });
      queryClient.invalidateQueries({
        queryKey: ["customer-transactions-with-user"],
      });
      queryClient.invalidateQueries({ queryKey: ["customer"] });
      queryClient.invalidateQueries({ queryKey: ["invoice-detail"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      queryClient.invalidateQueries({ queryKey: ["reports"] });
      toast.success("تم إتمام عملية المرتجع بنجاح");
    },
    onError: (error: Error) => {
      console.error("Error processing return:", error);
      toast.error("حدث خطأ أثناء إتمام المرتجع");
    },
  });
}
