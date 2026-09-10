import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, uploadImage } from "@/lib/api";
import { toast } from "sonner";

export interface Category {
  id: number;
  name: string;
  created_at: string;
}

export interface Product {
  id: number;
  sku: string | null;
  name: string;
  barcode: string | null;
  buy_price: number;
  sell_price_cash: number;
  sell_price_credit: number;
  stock: number;
  category_id: number | null;
  category?: Category | null;
  is_active: boolean;
  image_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateProductData {
  name: string;
  sku?: string;
  barcode?: string;
  buy_price: number;
  sell_price_cash: number;
  sell_price_credit: number;
  stock: number;
  category_id?: number | string;
  image_url?: string;
}

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: () => api.get<Category[]>("/products/categories"),
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (name: string) =>
      api.post<Category>("/products/categories", { name: name.trim() }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      toast.success("تم إضافة الفئة بنجاح");
    },
    onError: (error: Error) => {
      console.error("Error creating category:", error);
      toast.error("حدث خطأ أثناء إضافة الفئة");
    },
  });
}

export function useUpdateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name }: { id: number | string; name: string }) =>
      api.put<Category>(`/products/categories/${id}`, { name: name.trim() }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast.success("تم تحديث الفئة بنجاح");
    },
    onError: (error: Error) => {
      console.error("Error updating category:", error);
      toast.error("حدث خطأ أثناء تحديث الفئة");
    },
  });
}

export function useProducts() {
  return useQuery({
    queryKey: ["products"],
    queryFn: () => api.get<Product[]>("/products"),
  });
}

export function useProduct(id: number | string | null) {
  return useQuery({
    queryKey: ["product", id],
    queryFn: () => (id ? api.get<Product>(`/products/${id}`) : null),
    enabled: !!id,
  });
}

export function useCreateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateProductData) =>
      api.post<Product>("/products", {
        name: data.name.trim(),
        sku: data.sku?.trim() || undefined,
        barcode: data.barcode?.trim() || null,
        buy_price: data.buy_price,
        sell_price_cash: data.sell_price_cash,
        sell_price_credit: data.sell_price_credit,
        stock: data.stock,
        category_id: data.category_id || null,
        image_url: data.image_url || null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast.success("تم إضافة المنتج بنجاح");
    },
    onError: (error: Error) => {
      console.error("Error creating product:", error);
      toast.error("حدث خطأ أثناء إضافة المنتج");
    },
  });
}

export function useUpdateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: number | string;
      data: Partial<CreateProductData>;
    }) =>
      api.put<Product>(`/products/${id}`, {
        ...(data.name !== undefined ? { name: data.name.trim() } : {}),
        ...(data.sku !== undefined ? { sku: data.sku?.trim() || null } : {}),
        ...(data.barcode !== undefined
          ? { barcode: data.barcode?.trim() || null }
          : {}),
        ...(data.buy_price !== undefined ? { buy_price: data.buy_price } : {}),
        ...(data.sell_price_cash !== undefined
          ? { sell_price_cash: data.sell_price_cash }
          : {}),
        ...(data.sell_price_credit !== undefined
          ? { sell_price_credit: data.sell_price_credit }
          : {}),
        ...(data.stock !== undefined ? { stock: data.stock } : {}),
        ...(data.category_id !== undefined
          ? { category_id: data.category_id || null }
          : {}),
        ...(data.image_url !== undefined
          ? { image_url: data.image_url || null }
          : {}),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast.success("تم تحديث المنتج بنجاح");
    },
    onError: (error: Error) => {
      console.error("Error updating product:", error);
      toast.error("حدث خطأ أثناء تحديث المنتج");
    },
  });
}

export function useDeleteProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number | string) =>
      api.put<Product>(`/products/${id}`, { is_active: false }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast.success("تم حذف المنتج بنجاح");
    },
    onError: (error: Error) => {
      console.error("Error deleting product:", error);
      toast.error("حدث خطأ أثناء حذف المنتج");
    },
  });
}

export function useUploadProductImage() {
  return useMutation({
    mutationFn: (file: File) => uploadImage(file),
    onError: (error: Error) => {
      console.error("Error uploading image:", error);
      toast.error("حدث خطأ أثناء رفع الصورة");
    },
  });
}

export function useDeleteProductImage() {
  return useMutation({
    mutationFn: (imageUrl: string) =>
      api.delete<{ success: boolean }>("/products/image", { imageUrl }),
    onError: (error: Error) => {
      console.error("Error deleting image:", error);
    },
  });
}
