import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export interface ProductSalesStats {
  productId: string;
  productName: string;
  totalQuantity: number;
  totalAmount: number;
}

export function useProductSalesStats() {
  return useQuery({
    queryKey: ["product-sales-stats"],
    queryFn: () => api.get<ProductSalesStats[]>("/reports/product-sales-stats"),
  });
}
