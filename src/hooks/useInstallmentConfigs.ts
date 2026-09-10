import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { toast } from "sonner";

export interface InstallmentPlanConfig {
  id: number;
  name: string;
  months: number;
  min_amount: number;
  max_amount: number;
  created_at: string;
}

export interface CreateInstallmentConfigInput {
  name: string;
  months: number;
  min_amount: number;
  max_amount: number;
}

export interface UpdateInstallmentConfigInput {
  id: number | string;
  data: Partial<CreateInstallmentConfigInput>;
}

export function useInstallmentConfigs() {
  return useQuery<InstallmentPlanConfig[]>({
    queryKey: ["installment-configs"],
    queryFn: async () => {
      const response = await api.get<InstallmentPlanConfig[]>(
        "/installment-configs",
      );
      return response;
    },
  });
}

export function useCreateInstallmentConfig() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateInstallmentConfigInput) =>
      api.post("/installment-configs", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["installment-configs"] });
      toast.success("تم إنشاء خطة التقسيط بنجاح");
    },
    onError: (error: Error) => {
      console.error("Error creating installment config:", error);
      toast.error("حدث خطأ أثناء إنشاء خطة التقسيط");
    },
  });
}

export function useUpdateInstallmentConfig() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: UpdateInstallmentConfigInput) =>
      api.put(`/installment-configs/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["installment-configs"] });
      toast.success("تم تحديث خطة التقسيط بنجاح");
    },
    onError: (error: Error) => {
      console.error("Error updating installment config:", error);
      toast.error("حدث خطأ أثناء تحديث خطة التقسيط");
    },
  });
}

export function useDeleteInstallmentConfig() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number | string) =>
      api.delete(`/installment-configs/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["installment-configs"] });
      toast.success("تم حذف خطة التقسيط بنجاح");
    },
    onError: (error: Error) => {
      console.error("Error deleting installment config:", error);
      toast.error("حدث خطأ أثناء حذف خطة التقسيط");
    },
  });
}
