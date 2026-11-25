import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { toast } from "sonner";

export interface SystemHealthData {
  online: boolean;
  latencyMs: number | null;
  error: string | null;
  localDb: {
    exists: boolean;
    sizeBytes: number;
    sizeFormatted: string;
    updatedAt?: string;
  };
  backupDir?: string;
  localStats: Record<string, number>;
  cloudStats: Record<string, number>;
  lastSync: {
    timestamp: string;
    direction: string;
    backupFile: string;
    results: {
      pulled: Record<string, number | string>;
      pushed: Record<string, number | string>;
    };
    status: string;
  } | null;
  recentBackups: Array<{
    filename: string;
    sizeBytes: number;
    sizeFormatted: string;
    createdAt: string;
  }>;
  serverTime: string;
}

export interface BackupItem {
  filename: string;
  sizeBytes: number;
  sizeFormatted: string;
  createdAt: string;
}

export interface UpdateStatus {
  updateAvailable: boolean;
  backend: {
    behind: number;
    currentCommit: string;
    remoteCommit: string;
    error: string | null;
  };
  frontend: {
    behind: number;
    currentCommit: string;
    remoteCommit: string;
    error: string | null;
  };
  checkedAt: string;
}

export function useSystemHealth(enabled: boolean = true) {
  return useQuery<SystemHealthData>({
    queryKey: ["system-health"],
    queryFn: () => api.get<SystemHealthData>("/system/health"),
    refetchInterval: enabled ? 20000 : false, // Poll every 20s for status
    enabled,
  });
}

export function useBackups() {
  return useQuery<BackupItem[]>({
    queryKey: ["system-backups"],
    queryFn: () => api.get<BackupItem[]>("/system/backups"),
  });
}

export function useSyncDatabase() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (direction: "two-way" | "push" | "pull") =>
      api.post<{
        success: boolean;
        message: string;
        timestamp: string;
        direction: string;
        backup: string;
        results: any;
      }>("/system/sync", { direction }),
    onSuccess: (data) => {
      toast.success(data.message || "تمت المزامنة بنجاح!");
      queryClient.invalidateQueries({ queryKey: ["system-health"] });
      queryClient.invalidateQueries({ queryKey: ["system-backups"] });
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
    },
    onError: (err: any) => {
      toast.error(err.message || "فشلت عملية المزامنة");
    },
  });
}

export function useCreateBackup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () =>
      api.post<{
        success: boolean;
        filename: string;
        sizeFormatted: string;
      }>("/system/backup"),
    onSuccess: (data) => {
      toast.success(`تم إنشاء نسخة احتياطية بنجاح: ${data.filename}`);
      queryClient.invalidateQueries({ queryKey: ["system-health"] });
      queryClient.invalidateQueries({ queryKey: ["system-backups"] });
    },
    onError: (err: any) => {
      toast.error(err.message || "فشل إنشاء النسخة الاحتياطية");
    },
  });
}

export function useCheckUpdates(enabled: boolean = true) {
  return useQuery<UpdateStatus>({
    queryKey: ["system-updates"],
    queryFn: () => api.get<UpdateStatus>("/system/updates/check"),
    staleTime: 60000,
    enabled,
  });
}

export function useApplyUpdates() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () =>
      api.post<{
        success: boolean;
        logs: string[];
        completedAt: string;
      }>("/system/updates/apply"),
    onSuccess: () => {
      toast.success("تم تحديث التطبيق بنجاح!");
      queryClient.invalidateQueries({ queryKey: ["system-updates"] });
    },
    onError: (err: any) => {
      toast.error(err.message || "فشل تحديث التطبيق");
    },
  });
}

export function useRestoreBackup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: { filename?: string; file?: File }) => {
      const API_BASE = import.meta.env.VITE_API_URL || "/api";
      const token = localStorage.getItem("auth_token");

      if (params.file) {
        const formData = new FormData();
        formData.append("file", params.file);
        const res = await fetch(`${API_BASE}/system/backups/restore`, {
          method: "POST",
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          body: formData,
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({ message: res.statusText }));
          throw new Error(err.message || "فشلت عملية الاستعادة");
        }
        return res.json();
      }

      return api.post<{
        success: boolean;
        message: string;
        safetyBackup: string | null;
      }>("/system/backups/restore", { filename: params.filename });
    },
    onSuccess: (data) => {
      toast.success(data.message || "تم استعادة قاعدة البيانات بنجاح!");
      queryClient.invalidateQueries();
    },
    onError: (err: any) => {
      toast.error(err.message || "فشل استعادة النسخة الاحتياطية");
    },
  });
}

export async function downloadBackupFile(filename: string) {
  const API_BASE = import.meta.env.VITE_API_URL || "/api";
  const token = localStorage.getItem("auth_token");

  const res = await fetch(
    `${API_BASE}/system/backups/${encodeURIComponent(filename)}/download`,
    {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }
  );
  if (!res.ok) {
    throw new Error("فشل تحميل ملف النسخة الاحتياطية");
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
