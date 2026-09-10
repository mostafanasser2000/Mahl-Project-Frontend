import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { useAuth } from "./useAuth";

export interface Order {
  id: number;
  customer_name: string;
  request: string;
  status: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
  user_id: number;
}

export function useOrders() {
  return useQuery({
    queryKey: ["orders"],
    queryFn: () => api.get<Order[]>("/orders"),
  });
}

export function useCreateOrder() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: (data: {
      customer_name: string;
      request: string;
      notes?: string;
    }) => {
      if (!user) throw new Error("User not authenticated");
      return api.post<Order>("/orders", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      toast.success("تم إضافة الطلب بنجاح");
    },
    onError: (error: Error) => {
      toast.error("حدث خطأ أثناء إضافة الطلب");
      console.error("Error creating order:", error);
    },
  });
}

export function useUpdateOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: number | string;
      data: {
        customer_name?: string;
        request?: string;
        status?: string;
        notes?: string;
      };
    }) => api.put<Order>(`/orders/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      toast.success("تم تحديث الطلب بنجاح");
    },
    onError: (error: Error) => {
      toast.error("حدث خطأ أثناء تحديث الطلب");
      console.error("Error updating order:", error);
    },
  });
}

export function useDeleteOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number | string) =>
      api.delete<{ success: boolean }>(`/orders/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      toast.success("تم حذف الطلب بنجاح");
    },
    onError: (error: Error) => {
      toast.error("حدث خطأ أثناء حذف الطلب");
      console.error("Error deleting order:", error);
    },
  });
}
