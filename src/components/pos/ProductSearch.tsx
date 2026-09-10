import { useState, useMemo, useRef, useEffect } from "react";
import { Search, Package, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { formatCurrency } from "@/lib/constants";
import { Product, Category } from "@/hooks/useProducts";
import { cn } from "@/lib/utils";

interface ProductSearchProps {
  products: Product[];
  categories: Category[];
  onSelect: (product: Product) => void;
  isCredit: boolean;
  cartQuantities: Record<string, number>;
}

export function ProductSearch({
  products,
  categories,
  onSelect,
  isCredit,
  cartQuantities,
}: ProductSearchProps) {
  const [search, setSearch] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | "all">(
    "all",
  );
  const inputRef = useRef<HTMLInputElement>(null);

  // Filter products based on search term AND selected category
  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      // Must be active and have stock > 0 to be sellable in POS
      if (!product.is_active || product.stock <= 0) return false;

      const matchesCategory =
        selectedCategoryId === "all" ||
        product.category_id === selectedCategoryId;

      const query = search.trim().toLowerCase();
      const matchesSearch =
        query === "" ||
        product.name.toLowerCase().includes(query) ||
        (product.sku && product.sku.toLowerCase().includes(query)) ||
        (product.barcode && product.barcode.toLowerCase().includes(query)) ||
        (product.category?.name &&
          product.category.name.toLowerCase().includes(query)) ||
        String(product.id) === query;

      return matchesCategory && matchesSearch;
    });
  }, [products, selectedCategoryId, search]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && filteredProducts.length > 0) {
      e.preventDefault();
      onSelect(filteredProducts[0]);
      setSearch("");
    }
  };

  return (
    <div className="space-y-4">
      {/* Search Input */}
      <div className="relative">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          ref={inputRef}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="ابحث بالاسم، الباركود، أو الفئة..."
          className="pr-10 text-base py-5"
          autoComplete="off"
        />
      </div>

      {/* Category Tabs */}
      <div
        className="flex gap-1.5 overflow-x-auto pb-2 scrollbar-none"
        dir="rtl"
      >
        <Button
          variant={selectedCategoryId === "all" ? "default" : "outline"}
          size="sm"
          onClick={() => setSelectedCategoryId("all")}
          className="shrink-0 rounded-full px-4 h-8"
        >
          الكل
        </Button>
        {categories.map((cat) => (
          <Button
            key={cat.id}
            variant={selectedCategoryId === cat.id ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedCategoryId(cat.id)}
            className="shrink-0 rounded-full px-4 h-8"
          >
            {cat.name}
          </Button>
        ))}
      </div>

      {/* Catalog Grid */}
      <ScrollArea className="h-[520px] rounded-lg border p-4 bg-muted/20">
        {filteredProducts.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-[400px] text-center">
            <Package className="h-12 w-12 text-muted-foreground opacity-30 mb-3" />
            <p className="text-muted-foreground text-sm">
              لا توجد منتجات مطابقة للبحث أو الفئة المحددة
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3" dir="rtl">
            {filteredProducts.map((product) => {
              const cartQty = cartQuantities[product.id] || 0;
              const remainingStock = product.stock - cartQty;
              const displayPrice = isCredit
                ? product.sell_price_credit
                : product.sell_price_cash;
              const hasLowStock = remainingStock <= 5;

              return (
                <div
                  key={product.id}
                  onClick={() => remainingStock > 0 && onSelect(product)}
                  className={cn(
                    "group relative flex flex-col justify-between p-3.5 rounded-xl border bg-card cursor-pointer transition-all hover:shadow-md hover:border-primary active:scale-[0.98]",
                    cartQty > 0
                      ? "border-primary bg-primary/[0.03]"
                      : "border-border",
                    remainingStock === 0 &&
                      "opacity-50 cursor-not-allowed hover:border-border hover:shadow-none",
                  )}
                >
                  {cartQty > 0 && (
                    <Badge className="absolute -top-1.5 -left-1.5 px-2 py-0.5 text-[11px] bg-primary text-primary-foreground font-bold shadow-sm rounded-full">
                      {cartQty}
                    </Badge>
                  )}

                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] text-muted-foreground truncate">
                        {product.category?.name || "بدون فئة"}
                      </span>
                      {(product.barcode || product.sku) && (
                        <span
                          className="text-[10px] bg-primary/10 text-primary font-bold px-1.5 py-0.5 rounded font-mono shrink-0"
                          dir="ltr"
                        >
                          {product.barcode || product.sku}
                        </span>
                      )}
                    </div>

                    <h3 className="font-semibold text-sm line-clamp-2 text-foreground group-hover:text-primary transition-colors min-h-[40px] pr-0">
                      {product.name}
                    </h3>
                  </div>

                  <div className="flex items-end justify-between mt-3 pt-2.5 border-t border-dashed">
                    <div className="flex flex-col">
                      <span className="text-[10px] text-muted-foreground">
                        السعر
                      </span>
                      <span
                        className={cn(
                          "font-bold text-sm",
                          isCredit
                            ? "text-primary"
                            : "text-green-600 dark:text-green-400",
                        )}
                      >
                        {formatCurrency(displayPrice)}
                      </span>
                    </div>

                    <div className="flex flex-col items-end">
                      <span className="text-[10px] text-muted-foreground">
                        المتاح
                      </span>
                      <span
                        className={cn(
                          "text-xs font-semibold",
                          remainingStock === 0
                            ? "text-muted-foreground"
                            : hasLowStock
                              ? "text-destructive"
                              : "text-muted-foreground",
                        )}
                      >
                        {remainingStock === 0 ? "نفذ" : remainingStock}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
