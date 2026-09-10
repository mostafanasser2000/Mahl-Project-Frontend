import { useState, useMemo } from "react";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import {
  Plus,
  Receipt,
  ShoppingBag,
  Trash2,
  Calendar,
  Loader2,
  ChevronDown,
  ChevronUp,
  Edit,
  TrendingDown,
  Hash,
} from "lucide-react";
import { AR, formatCurrency } from "@/lib/constants";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { useExpenses, useDeleteExpense, Expense } from "@/hooks/useExpenses";
import { ExpenseDialog } from "@/components/expenses/ExpenseDialog";
import { PurchaseDialog } from "@/components/expenses/PurchaseDialog";
import { DateRangePicker } from "@/components/shared/DateRangePicker";
import { cn } from "@/lib/utils";

type FilterType = "all" | "purchase" | "other";
const ITEMS_PER_PAGE = 10;

export default function Expenses() {
  const [filterType, setFilterType] = useState<FilterType>("all");
  const [dateRange, setDateRange] = useState<{ from?: Date; to?: Date }>({});
  const [expenseDialogOpen, setExpenseDialogOpen] = useState(false);
  const [purchaseDialogOpen, setPurchaseDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | string | null>(null);
  const [expandedId, setExpandedId] = useState<number | string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  const { data: expenses, isLoading } = useExpenses(
    dateRange.from && dateRange.to
      ? { from: dateRange.from, to: dateRange.to }
      : undefined
  );
  const deleteExpense = useDeleteExpense();

  const filteredExpenses = expenses?.filter((expense) => {
    if (filterType === "all") return true;
    return expense.type === filterType;
  });

  // Calculate statistics based on current date range
  const stats = useMemo(() => {
    const list = expenses || [];
    const total = list.reduce((sum, e) => sum + e.amount, 0);
    const purchase = list.filter(e => e.type === "purchase").reduce((sum, e) => sum + e.amount, 0);
    const other = list.filter(e => e.type === "other").reduce((sum, e) => sum + e.amount, 0);
    const count = list.length;
    return { total, purchase, other, count };
  }, [expenses]);

  // Pagination
  const totalPages = Math.ceil((filteredExpenses?.length || 0) / ITEMS_PER_PAGE);
  const paginatedExpenses = filteredExpenses?.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const totalAmount =
    filteredExpenses?.reduce((sum, e) => sum + e.amount, 0) || 0;

  const handleDelete = async () => {
    if (deleteId) {
      await deleteExpense.mutateAsync(deleteId);
      setDeleteId(null);
    }
  };

  // Reset to page 1 when filter changes
  const handleFilterChange = (v: FilterType) => {
    setFilterType(v);
    setCurrentPage(1);
  };

  const openEditDialog = (expense: Expense) => {
    setEditingExpense(expense);
    setExpenseDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="المصروفات"
        description="إدارة فواتير الشراء والمصاريف"
        actions={
          <div className="flex items-center gap-2">
            <Button onClick={() => setPurchaseDialogOpen(true)}>
              <ShoppingBag className="ml-2 h-4 w-4" />
              فاتورة شراء
            </Button>
            <Button variant="outline" onClick={() => setExpenseDialogOpen(true)}>
              <Plus className="ml-2 h-4 w-4" />
              مصروف عادي
            </Button>
          </div>
        }
      />

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4" dir="rtl">
        <Card className="bg-card shadow-sm border-r-4 border-r-destructive">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground text-right w-full">إجمالي المصروفات</CardTitle>
            <TrendingDown className="h-4 w-4 text-destructive shrink-0" />
          </CardHeader>
          <CardContent className="text-right">
            <div className="text-xl font-bold text-debt">{formatCurrency(stats.total)}</div>
            <p className="text-xs text-muted-foreground mt-1">خلال الفترة المحددة</p>
          </CardContent>
        </Card>

        <Card className="bg-card shadow-sm border-r-4 border-r-primary">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground text-right w-full">فواتير الشراء</CardTitle>
            <ShoppingBag className="h-4 w-4 text-primary shrink-0" />
          </CardHeader>
          <CardContent className="text-right">
            <div className="text-xl font-bold text-primary">{formatCurrency(stats.purchase)}</div>
            <p className="text-xs text-muted-foreground mt-1">لتغذية المخزون</p>
          </CardContent>
        </Card>

        <Card className="bg-card shadow-sm border-r-4 border-r-warning">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground text-right w-full">مصاريف التشغيل</CardTitle>
            <Receipt className="h-4 w-4 text-warning shrink-0" />
          </CardHeader>
          <CardContent className="text-right">
            <div className="text-xl font-bold text-warning">{formatCurrency(stats.other)}</div>
            <p className="text-xs text-muted-foreground mt-1">فواتير وصيانة وأخرى</p>
          </CardContent>
        </Card>

        <Card className="bg-card shadow-sm border-r-4 border-r-muted-foreground">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground text-right w-full">عدد المعاملات</CardTitle>
            <Hash className="h-4 w-4 text-muted-foreground shrink-0" />
          </CardHeader>
          <CardContent className="text-right">
            <div className="text-xl font-bold text-foreground">{stats.count}</div>
            <p className="text-xs text-muted-foreground mt-1">سجل منفصل</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4">
        <Select
          value={filterType}
          onValueChange={handleFilterChange}
        >
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">الكل</SelectItem>
            <SelectItem value="purchase">فواتير الشراء</SelectItem>
            <SelectItem value="other">مصاريف عادية</SelectItem>
          </SelectContent>
        </Select>

        <DateRangePicker
          from={dateRange.from}
          to={dateRange.to}
          onChange={setDateRange}
        />

        <div className="mr-auto">
          <span className="text-sm text-muted-foreground">الإجمالي: </span>
          <span className="font-bold text-lg">{formatCurrency(totalAmount)}</span>
        </div>
      </div>

      {/* Expenses List */}
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : paginatedExpenses && paginatedExpenses.length > 0 ? (
        <>
          <div className="space-y-3">
            {paginatedExpenses.map((expense) => (
              <ExpenseCard
                key={expense.id}
                expense={expense}
                expanded={expandedId === expense.id}
                onToggle={() =>
                  setExpandedId(expandedId === expense.id ? null : expense.id)
                }
                onDelete={() => setDeleteId(expense.id)}
                onEdit={() => openEditDialog(expense)}
              />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-4 flex justify-center">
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
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                    (page) => (
                      <PaginationItem key={page}>
                        <PaginationLink
                          onClick={() => setCurrentPage(page)}
                          isActive={currentPage === page}
                          className="cursor-pointer"
                        >
                          {page}
                        </PaginationLink>
                      </PaginationItem>
                    )
                  )}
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
            </div>
          )}
        </>
      ) : (
        <Card className="py-12">
          <CardContent className="flex flex-col items-center justify-center text-center">
            <Receipt className="h-12 w-12 text-muted-foreground/50" />
            <p className="mt-4 text-lg font-medium">لا توجد مصروفات</p>
            <p className="text-sm text-muted-foreground">
              أضف أول مصروف أو فاتورة شراء
            </p>
          </CardContent>
        </Card>
      )}

      {/* Dialogs */}
      <ExpenseDialog
        open={expenseDialogOpen}
        onOpenChange={(open) => {
          setExpenseDialogOpen(open);
          if (!open) setEditingExpense(null);
        }}
        expense={editingExpense}
      />

      <PurchaseDialog
        open={purchaseDialogOpen}
        onOpenChange={setPurchaseDialogOpen}
      />

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد الحذف</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من حذف هذا المصروف؟ لا يمكن التراجع عن هذا الإجراء.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteExpense.isPending && (
                <Loader2 className="ml-2 h-4 w-4 animate-spin" />
              )}
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function ExpenseCard({
  expense,
  expanded,
  onToggle,
  onDelete,
  onEdit,
}: {
  expense: Expense;
  expanded: boolean;
  onToggle: () => void;
  onDelete: () => void;
  onEdit: () => void;
}) {
  const isPurchase = expense.type === "purchase";
  const hasItems =
    isPurchase && expense.purchase_invoice?.items && expense.purchase_invoice.items.length > 0;

  return (
    <Card className="overflow-hidden">
      <div
        className={cn(
          "flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4",
          hasItems && "cursor-pointer hover:bg-muted/50"
        )}
        onClick={hasItems ? onToggle : undefined}
      >
        <div className="flex items-center gap-4">
          <div
            className={cn(
              "flex h-10 w-10 items-center justify-center rounded-lg",
              isPurchase ? "bg-primary/10" : "bg-warning/10"
            )}
          >
            {isPurchase ? (
              <ShoppingBag className="h-5 w-5 text-primary" />
            ) : (
              <Receipt className="h-5 w-5 text-warning" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <p className="font-medium">{expense.title}</p>
              <Badge variant={isPurchase ? "default" : "secondary"}>
                {isPurchase ? "شراء منتجات" : "مصروف"}
              </Badge>
            </div>
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                {format(new Date(expense.date), "d MMMM yyyy", { locale: ar })}
              </span>
              {expense.purchase_invoice?.supplier_name && (
                <span>المورد: {expense.purchase_invoice.supplier_name}</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-lg font-bold text-debt">
            {formatCurrency(expense.amount)}
          </span>
          {!isPurchase && (
            <Button
              variant="ghost"
              size="icon"
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
              }}
            >
              <Edit className="h-4 w-4 text-muted-foreground hover:text-foreground" />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
          >
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
          {hasItems && (
            <div className="text-muted-foreground">
              {expanded ? (
                <ChevronUp className="h-5 w-5" />
              ) : (
                <ChevronDown className="h-5 w-5" />
              )}
            </div>
          )}
        </div>
      </div>

      {/* Purchase Items */}
      {expanded && hasItems && (
        <div className="border-t bg-muted/30 p-4">
          <p className="mb-3 text-sm font-medium text-muted-foreground">
            تفاصيل المنتجات:
          </p>
          <div className="space-y-2">
            {expense.purchase_invoice?.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-lg bg-background p-3"
              >
                <div>
                  <p className="font-medium">{item.product_name}</p>
                  <p className="text-sm text-muted-foreground">
                    {item.quantity} × {formatCurrency(item.unit_price)}
                  </p>
                </div>
                <span className="font-semibold">
                  {formatCurrency(item.quantity * item.unit_price)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}