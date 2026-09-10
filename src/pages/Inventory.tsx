import { useState, useMemo, useRef, useEffect } from "react";
import {
  Plus,
  Package,
  Edit,
  Trash2,
  Eye,
  Tag,
  Search,
  X,
  Check,
  SlidersHorizontal,
} from "lucide-react";
import { AR, formatCurrency } from "@/lib/constants";
import { PageHeader } from "@/components/shared/PageHeader";
import { SearchInput } from "@/components/shared/SearchInput";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { ProductDialog } from "@/components/products/ProductDialog";
import { ProductDetailDialog } from "@/components/products/ProductDetailDialog";
import { CategoryManager } from "@/components/products/CategoryManager";
import {
  useProducts,
  useCategories,
  useCreateProduct,
  useUpdateProduct,
  useDeleteProduct,
  Product,
  CreateProductData,
} from "@/hooks/useProducts";
import { useProductSalesStats } from "@/hooks/useProductStats";
import { useAuth } from "@/hooks/useAuth";

const ITEMS_PER_PAGE = 10;
const LOW_STOCK_THRESHOLD = 5;
const PINNED_CATEGORIES = 5;

type StockFilter = "all" | "low_stock" | "best_sellers" | "least_sellers";

// ── CategoryFilterDialog ─────────────────────────────────────────────────────
interface CategoryFilterDialogProps {
  categories: { id: number | string; name: string }[];
  value: number | string;
  onChange: (value: number | string) => void;
}

function CategoryFilterDialog({
  categories,
  value,
  onChange,
}: CategoryFilterDialogProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) setTimeout(() => searchRef.current?.focus(), 50);
    else setSearch("");
  }, [open]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q
      ? categories.filter((c) => c.name.toLowerCase().includes(q))
      : categories;
  }, [categories, search]);

  const selectedName = categories.find(
    (c) => String(c.id) === String(value),
  )?.name;
  const isFiltered = String(value) !== "all";

  function select(id: number | string) {
    onChange(id);
    setOpen(false);
  }

  const pinned = filtered.slice(0, PINNED_CATEGORIES);
  const overflow = filtered.slice(PINNED_CATEGORIES);

  return (
    <>
      <Button
        variant={isFiltered ? "default" : "outline"}
        size="sm"
        className="gap-1.5 h-9"
        onClick={() => setOpen(true)}
      >
        <Tag className="h-3.5 w-3.5" />
        {isFiltered ? selectedName : AR.inventory.category}
        {isFiltered && (
          <span
            role="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange("all");
            }}
            className="ml-1 rounded-full hover:bg-primary-foreground/20 p-0.5"
          >
            <X className="h-3 w-3" />
          </span>
        )}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm p-0 gap-0 overflow-hidden">
          <DialogHeader className="px-4 pt-4 pb-3 border-b">
            <DialogTitle className="flex items-center gap-2 text-sm">
              <Tag className="h-4 w-4" /> تصفية حسب الفئة
            </DialogTitle>
          </DialogHeader>

          {/* Search */}
          <div className="px-4 py-3 border-b">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                ref={searchRef}
                placeholder="ابحث في الفئات..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pr-8 h-8 text-sm"
              />
              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>

          <div>
            {/* "All" option */}
            {!search && (
              <button
                onClick={() => select("all")}
                className={`w-full flex items-center justify-between px-4 py-2.5 text-sm hover:bg-muted/60 transition-colors ${
                  value === "all" ? "bg-muted" : ""
                }`}
              >
                <span className="font-medium">{AR.common.all}</span>
                {value === "all" && <Check className="h-4 w-4 text-primary" />}
              </button>
            )}

            {/* Pinned (first 5) — always visible */}
            {pinned.map((cat) => (
              <button
                key={cat.id}
                onClick={() => select(cat.id)}
                className={`w-full flex items-center justify-between px-4 py-2.5 text-sm hover:bg-muted/60 transition-colors ${
                  value === cat.id ? "bg-muted" : ""
                }`}
              >
                <span>{cat.name}</span>
                {value === cat.id && <Check className="h-4 w-4 text-primary" />}
              </button>
            ))}

            {/* Overflow — scrollable */}
            {overflow.length > 0 && (
              <ScrollArea className="max-h-48 border-t">
                <div>
                  {overflow.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => select(cat.id)}
                      className={`w-full flex items-center justify-between px-4 py-2.5 text-sm hover:bg-muted/60 transition-colors ${
                        value === cat.id ? "bg-muted" : ""
                      }`}
                    >
                      <span>{cat.name}</span>
                      {value === cat.id && (
                        <Check className="h-4 w-4 text-primary" />
                      )}
                    </button>
                  ))}
                </div>
              </ScrollArea>
            )}

            {filtered.length === 0 && (
              <div className="py-8 text-center text-sm text-muted-foreground">
                لا توجد فئات مطابقة
              </div>
            )}
          </div>

          {/* Clear filter footer */}
          {isFiltered && (
            <div className="border-t px-4 py-2">
              <Button
                variant="ghost"
                size="sm"
                className="w-full text-muted-foreground"
                onClick={() => {
                  onChange("all");
                  setOpen(false);
                }}
              >
                <X className="ml-1 h-3.5 w-3.5" />
                إلغاء التصفية
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function Inventory() {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<number | string>("all");
  const [stockFilter, setStockFilter] = useState<StockFilter>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [viewingProduct, setViewingProduct] = useState<Product | null>(null);

  const { isAdmin } = useAuth();

  // Queries
  const { data: products = [], isLoading } = useProducts();
  const { data: categories = [] } = useCategories();
  const { data: salesStats = [] } = useProductSalesStats();

  // Mutations
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();

  // Create a map of product sales for quick lookup
  const productSalesMap = useMemo(() => {
    const map = new Map<number | string, number>();
    salesStats.forEach((stat) => {
      map.set(stat.productId, stat.totalQuantity);
    });
    return map;
  }, [salesStats]);

  // Filter and sort products
  const filteredProducts = useMemo(() => {
    let result = products.filter((product) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        product.name.toLowerCase().includes(q) ||
        (product.sku && product.sku.toLowerCase().includes(q)) ||
        (product.barcode && product.barcode.toLowerCase().includes(q)) ||
        String(product.id) === q;
      const matchesCategory =
        categoryFilter === "all" ||
        String(product.category_id) === String(categoryFilter);
      return matchesSearch && matchesCategory && product.is_active;
    });

    // Apply stock/sales filter
    switch (stockFilter) {
      case "low_stock":
        result = result.filter((p) => p.stock <= LOW_STOCK_THRESHOLD);
        break;
      case "best_sellers":
        result = result.sort((a, b) => {
          const aSales =
            productSalesMap.get(a.id) || productSalesMap.get(String(a.id)) || 0;
          const bSales =
            productSalesMap.get(b.id) || productSalesMap.get(String(b.id)) || 0;
          return bSales - aSales;
        });
        break;
      case "least_sellers":
        result = result.sort((a, b) => {
          const aSales =
            productSalesMap.get(a.id) || productSalesMap.get(String(a.id)) || 0;
          const bSales =
            productSalesMap.get(b.id) || productSalesMap.get(String(b.id)) || 0;
          return aSales - bSales;
        });
        break;
    }

    return result;
  }, [products, search, categoryFilter, stockFilter, productSalesMap]);

  // Pagination
  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE,
  );

  // Reset page when filters change
  const handleFilterChange = (filter: StockFilter) => {
    setStockFilter(filter);
    setCurrentPage(1);
  };

  const handleCategoryChange = (category: string) => {
    setCategoryFilter(category);
    setCurrentPage(1);
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const getStockBadge = (stock: number) => {
    if (stock === 0) {
      return <Badge variant="destructive">{AR.inventory.outOfStock}</Badge>;
    }
    if (stock <= LOW_STOCK_THRESHOLD) {
      return (
        <Badge className="bg-warning/10 text-warning border-warning/20">
          {stock} متبقي
        </Badge>
      );
    }
    return <Badge variant="secondary">{stock}</Badge>;
  };

  // Handlers
  const handleCreate = (data: CreateProductData) => {
    createProduct.mutate(data, {
      onSuccess: () => setDialogOpen(false),
    });
  };

  const handleUpdate = (data: CreateProductData) => {
    if (!editingProduct) return;
    updateProduct.mutate(
      { id: editingProduct.id, data },
      {
        onSuccess: () => {
          setEditingProduct(null);
          setDialogOpen(false);
        },
      },
    );
  };

  const handleDelete = (id: number | string) => {
    deleteProduct.mutate(id);
  };

  const openEditDialog = (product: Product) => {
    setEditingProduct(product);
    setDialogOpen(true);
  };

  const openAddDialog = () => {
    setEditingProduct(null);
    setDialogOpen(true);
  };

  const openDetailFromEdit = () => {
    if (viewingProduct) {
      setEditingProduct(viewingProduct);
      setViewingProduct(null);
      setDialogOpen(true);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={AR.inventory.title}
        actions={
          <div className="flex items-center gap-2">
            <CategoryManager categories={categories} />
            <Button onClick={openAddDialog}>
              <Plus className="ml-2 h-4 w-4" />
              {AR.inventory.addProduct}
            </Button>
          </div>
        }
      />

      {/* Filters */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:flex-wrap">
        <SearchInput
          value={search}
          onChange={handleSearchChange}
          placeholder="ابحث بالاسم أو الباركود..."
          className="sm:w-80"
        />

        <CategoryFilterDialog
          categories={categories}
          value={categoryFilter}
          onChange={handleCategoryChange}
        />

        <Select
          value={stockFilter}
          onValueChange={(v) => handleFilterChange(v as StockFilter)}
        >
          <SelectTrigger className="w-full sm:w-48 h-9">
            <SlidersHorizontal className="ml-2 h-3.5 w-3.5 text-muted-foreground" />
            <SelectValue placeholder="فلتر المخزون" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">جميع المنتجات</SelectItem>
            <SelectItem value="low_stock">قاربت على النفاذ</SelectItem>
            <SelectItem value="best_sellers">الأكثر مبيعاً</SelectItem>
            <SelectItem value="least_sellers">الأقل مبيعاً</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Products Table/Cards */}
      {isLoading ? (
        <Card>
          <CardContent className="p-6 space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : paginatedProducts.length === 0 ? (
        <Card>
          <CardContent className="p-0">
            <EmptyState
              icon={Package}
              title="لا توجد منتجات"
              description={
                search ? "لا توجد نتائج للبحث" : "أضف منتجات جديدة لتظهر هنا"
              }
            />
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Mobile Card Layout */}
          <div className="grid gap-4 sm:hidden">
            {paginatedProducts.map((product, index) => {
              const sales = productSalesMap.get(product.id) || 0;
              return (
                <Card
                  key={product.id}
                  className="cursor-pointer hover:shadow-md transition-shadow animate-fade-in stagger-item"
                  style={{ animationDelay: `${index * 0.05}s` }}
                  onClick={() => setViewingProduct(product)}
                >
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <h3 className="font-semibold text-base">
                          {product.name}
                        </h3>
                        <div className="flex flex-wrap gap-1.5 items-center">
                          {(product.barcode || product.sku) && (
                            <Badge
                              variant="secondary"
                              className="font-mono text-xs text-primary font-bold"
                            >
                              {product.barcode || product.sku}
                            </Badge>
                          )}
                          <Badge variant="outline" className="text-xs">
                            {product.category?.name || "-"}
                          </Badge>
                        </div>
                      </div>
                      <div>{getStockBadge(product.stock)}</div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs border-t border-b py-2 my-2 bg-muted/20 px-2 rounded-md">
                      <div>
                        <span className="text-muted-foreground block">
                          سعر كاش
                        </span>
                        <span className="font-bold text-success text-sm">
                          {formatCurrency(product.sell_price_cash)}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block">
                          سعر آجل
                        </span>
                        <span className="font-bold text-primary text-sm">
                          {formatCurrency(product.sell_price_credit)}
                        </span>
                      </div>
                      {isAdmin && (
                        <>
                          <div>
                            <span className="text-muted-foreground block">
                              سعر الشراء
                            </span>
                            <span className="font-bold text-muted-foreground">
                              {formatCurrency(product.buy_price)}
                            </span>
                          </div>
                          <div>
                            <span className="text-muted-foreground block">
                              الربح (كاش)
                            </span>
                            <span className="font-bold text-green-600">
                              {formatCurrency(
                                product.sell_price_cash - product.buy_price,
                              )}
                            </span>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">
                        المبيعات:{" "}
                        <span className="font-semibold text-foreground">
                          {sales} قطعة
                        </span>
                      </span>

                      <div
                        className="flex items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => setViewingProduct(product)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => openEditDialog(product)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>حذف المنتج</AlertDialogTitle>
                              <AlertDialogDescription>
                                هل أنت متأكد من حذف "{product.name}"؟
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>إلغاء</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDelete(product.id)}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              >
                                حذف
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Desktop Table Layout */}
          <Card className="hidden sm:block">
            <CardContent className="p-0">
              <div className="overflow-x-auto" dir="rtl">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{AR.inventory.productName}</TableHead>
                      <TableHead>الباركود / رمز المنتج</TableHead>
                      <TableHead>{AR.inventory.category}</TableHead>
                      {isAdmin && (
                        <TableHead>{AR.inventory.buyPrice}</TableHead>
                      )}
                      <TableHead>سعر كاش</TableHead>
                      <TableHead>سعر آجل</TableHead>
                      {isAdmin && <TableHead>{AR.inventory.profit}</TableHead>}
                      <TableHead>{AR.inventory.stock}</TableHead>
                      <TableHead>المبيعات</TableHead>
                      <TableHead>{AR.common.actions}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedProducts.map((product, index) => (
                      <TableRow
                        key={product.id}
                        className="table-row-hover animate-fade-in stagger-item cursor-pointer"
                        style={{ animationDelay: `${index * 0.05}s` }}
                        onClick={() => setViewingProduct(product)}
                      >
                        <TableCell className="font-medium">
                          {product.name}
                        </TableCell>
                        <TableCell className="font-mono text-sm font-semibold text-primary">
                          {product.barcode || product.sku || "-"}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {product.category?.name || "-"}
                          </Badge>
                        </TableCell>
                        {isAdmin && (
                          <TableCell className="price-display">
                            {formatCurrency(product.buy_price)}
                          </TableCell>
                        )}
                        <TableCell className="price-display text-success">
                          {formatCurrency(product.sell_price_cash)}
                        </TableCell>
                        <TableCell className="price-display text-primary">
                          {formatCurrency(product.sell_price_credit)}
                        </TableCell>
                        {isAdmin && (
                          <TableCell className="price-display price-profit">
                            {formatCurrency(
                              product.sell_price_cash - product.buy_price,
                            )}
                          </TableCell>
                        )}
                        <TableCell>{getStockBadge(product.stock)}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {productSalesMap.get(product.id) || 0}
                        </TableCell>
                        <TableCell>
                          <div
                            className="flex items-center gap-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setViewingProduct(product)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEditDialog(product)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="text-destructive hover:text-destructive"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>
                                    حذف المنتج
                                  </AlertDialogTitle>
                                  <AlertDialogDescription>
                                    هل أنت متأكد من حذف "{product.name}"؟
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>إلغاء</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => handleDelete(product.id)}
                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                  >
                                    حذف
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className={
                  currentPage === 1
                    ? "pointer-events-none opacity-50"
                    : "cursor-pointer"
                }
              />
            </PaginationItem>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <PaginationItem key={page}>
                <PaginationLink
                  onClick={() => setCurrentPage(page)}
                  isActive={currentPage === page}
                  className="cursor-pointer"
                >
                  {page}
                </PaginationLink>
              </PaginationItem>
            ))}
            <PaginationItem>
              <PaginationNext
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                className={
                  currentPage === totalPages
                    ? "pointer-events-none opacity-50"
                    : "cursor-pointer"
                }
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}

      {/* Add/Edit Product Dialog */}
      <ProductDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        product={editingProduct}
        categories={categories}
        onSave={editingProduct ? handleUpdate : handleCreate}
        isLoading={createProduct.isPending || updateProduct.isPending}
      />

      {/* Product Detail Dialog */}
      <ProductDetailDialog
        open={!!viewingProduct}
        onOpenChange={() => setViewingProduct(null)}
        product={viewingProduct}
        isAdmin={isAdmin}
        onEdit={openDetailFromEdit}
      />
    </div>
  );
}
