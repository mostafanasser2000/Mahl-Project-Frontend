import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { toast } from "sonner";

export interface Customer {
  id: number;
  name: string;
  phone: string | null;
  total_debt: number;
  monthly_installment: number;
  created_at: string;
  updated_at: string;
}

export type PaymentMethod = "cash" | "wallet" | "instapay";

export const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: "cash", label: "كاش" },
  { value: "wallet", label: "محفظة" },
  { value: "instapay", label: "انستا باى" },
];

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: "كاش",
  wallet: "محفظة",
  instapay: "انستا باى",
};

export interface CustomerTransaction {
  id: number;
  customer_id: number;
  amount: number;
  type: "purchase_on_credit" | "payment_installment" | "return_refund";
  payment_method?: PaymentMethod | string | null;
  note: string | null;
  reference_id: string | null;
  invoice_id?: number | string | null;
  created_at: string;
  performed_by: number | null;
}

export interface CustomerTransactionWithUser extends CustomerTransaction {
  performed_by_user: {
    username: string;
    full_name: string | null;
  } | null;
}

export interface CreateCustomerData {
  name: string;
  phone?: string;
  total_debt?: number;
  monthly_installment?: number;
}

export interface CreateTransactionData {
  customer_id: number | string;
  amount: number;
  type: "purchase_on_credit" | "payment_installment";
  payment_method?: PaymentMethod | string;
  note?: string;
  reference_id?: string;
}

export function useCustomers() {
  return useQuery({
    queryKey: ["customers"],
    queryFn: () => api.get<Customer[]>("/customers"),
  });
}

export function useCustomer(id: number | string | null) {
  return useQuery({
    queryKey: ["customer", id],
    queryFn: () => (id ? api.get<Customer>(`/customers/${id}`) : null),
    enabled: !!id,
  });
}

export function useCustomerTransactions(customerId: number | string | null) {
  return useQuery({
    queryKey: ["customer-transactions", customerId],
    queryFn: () =>
      customerId
        ? api.get<CustomerTransaction[]>(
            `/customers/${customerId}/transactions`,
          )
        : [],
    enabled: !!customerId,
  });
}

export function useCustomerTransactionsWithUser(
  customerId: number | string | null,
) {
  return useQuery({
    queryKey: ["customer-transactions-with-user", customerId],
    queryFn: () =>
      customerId
        ? api.get<CustomerTransactionWithUser[]>(
            `/customers/${customerId}/transactions`,
          )
        : [],
    enabled: !!customerId,
  });
}

export function useCreateCustomer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateCustomerData) =>
      api.post<Customer>("/customers", {
        name: data.name.trim(),
        phone: data.phone?.trim() || null,
        total_debt: data.total_debt || 0,
        monthly_installment: data.monthly_installment || 0,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      toast.success("تم إضافة العميل بنجاح");
    },
    onError: (error: Error) => {
      console.error("Error creating customer:", error);
      toast.error("حدث خطأ أثناء إضافة العميل");
    },
  });
}

export function useUpdateCustomer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: number | string;
      data: CreateCustomerData;
    }) =>
      api.put<Customer>(`/customers/${id}`, {
        name: data.name.trim(),
        phone: data.phone?.trim() || null,
        ...(data.total_debt !== undefined
          ? { total_debt: data.total_debt }
          : {}),
        ...(data.monthly_installment !== undefined
          ? { monthly_installment: data.monthly_installment }
          : {}),
      }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      queryClient.invalidateQueries({ queryKey: ["customer", variables.id] });
      toast.success("تم تحديث بيانات العميل بنجاح");
    },
    onError: (error: Error) => {
      console.error("Error updating customer:", error);
      toast.error("حدث خطأ أثناء تحديث بيانات العميل");
    },
  });
}

export function useDeleteCustomer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number | string) =>
      api.delete<{ success: boolean }>(`/customers/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      toast.success("تم حذف العميل بنجاح");
    },
    onError: (error: Error) => {
      console.error("Error deleting customer:", error);
      toast.error("حدث خطأ أثناء حذف العميل");
    },
  });
}

export function useAddTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateTransactionData) =>
      api.post(`/customers/${data.customer_id}/transactions`, {
        amount: data.amount,
        type: data.type,
        payment_method: data.payment_method || "cash",
        note: data.note?.trim() || null,
        reference_id: data.reference_id || null,
      }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      queryClient.invalidateQueries({
        queryKey: ["customer", variables.customer_id],
      });
      queryClient.invalidateQueries({
        queryKey: ["customer-transactions", variables.customer_id],
      });
      queryClient.invalidateQueries({
        queryKey: ["customer-transactions-with-user", variables.customer_id],
      });
      toast.success(
        variables.type === "payment_installment"
          ? "تم تسجيل الدفعة بنجاح"
          : "تم تسجيل المشتريات الآجلة بنجاح",
      );
    },
    onError: (error: Error) => {
      console.error("Error adding transaction:", error);
      toast.error("حدث خطأ أثناء تسجيل المعاملة");
    },
  });
}

export function useAddPayment() {
  const addTransaction = useAddTransaction();
  return useMutation({
    mutationFn: ({
      customerId,
      amount,
      note,
      paymentMethod = "cash",
    }: {
      customerId: number | string;
      amount: number;
      note?: string;
      paymentMethod?: PaymentMethod | string;
    }) =>
      addTransaction.mutateAsync({
        customer_id: customerId,
        amount,
        type: "payment_installment",
        payment_method: paymentMethod,
        note,
      }),
  });
}
