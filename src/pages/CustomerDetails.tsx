import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Plus,
  CreditCard,
  Receipt,
  ArrowUpRight,
  ArrowDownRight,
  Pencil,
  Trash2,
  Phone,
  User,
  RefreshCw,
  Calendar,
  Eye,
  BookOpen,
} from "lucide-react";
import { AR, formatCurrency, formatDate } from "@/lib/constants";
import { InvoiceDetailDialog } from "@/components/invoices/InvoiceDetailDialog";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useInstallmentConfigs } from "@/hooks/useInstallmentConfigs";
import { TablePagination } from "@/components/shared/TablePagination";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CustomerDialog } from "@/components/customers/CustomerDialog";
import { PaymentDialog } from "@/components/customers/PaymentDialog";
import {
  useCustomer,
  useCustomerTransactionsWithUser,
  useUpdateCustomer,
  useDeleteCustomer,
  useAddTransaction,
  CreateCustomerData,
} from "@/hooks/useCustomers";
import { cn } from "@/lib/utils";

import { useAuth } from "@/hooks/useAuth";

export default function CustomerDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { hasPermission } = useAuth();
  const canManage = hasPermission("customers.manage");
  const canPay = hasPermission("customers.payment");
  const [customerDialogOpen, setCustomerDialogOpen] = useState(false);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedInvoice, setSelectedInvoice] = useState<any | null>(null);

  // Queries
  const { data: customer, isLoading: isLoadingCustomer } = useCustomer(
    id || null,
  );
  const { data: transactions = [], isLoading: isLoadingTransactions } =
    useCustomerTransactionsWithUser(id || null);
  const { data: configs = [] } = useInstallmentConfigs();

  // Mutations
  const updateCustomer = useUpdateCustomer();
  const deleteCustomer = useDeleteCustomer();
  const addTransaction = useAddTransaction();

  // Pagination
  const totalPages = Math.max(1, Math.ceil(transactions.length / pageSize));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const paginatedTransactions = transactions.slice(
    (safeCurrentPage - 1) * pageSize,
    safeCurrentPage * pageSize,
  );

  const handleUpdateCustomer = (
    data: CreateCustomerData & { total_debt?: number },
  ) => {
    if (!customer) return;
    updateCustomer.mutate(
      { id: customer.id, data },
      {
        onSuccess: () => setCustomerDialogOpen(false),
      },
    );
  };

  const handleDeleteCustomer = () => {
    if (!customer) return;
    deleteCustomer.mutate(customer.id, {
      onSuccess: () => navigate("/customers"),
    });
  };

  const handleAddPayment = (
    amount: number,
    note?: string,
    paymentMethod?: string,
  ) => {
    if (!customer) return;
    addTransaction.mutate(
      {
        customer_id: customer.id,
        amount,
        type: "payment_installment",
        payment_method: paymentMethod || "cash",
        note,
      },
      {
        onSuccess: () => setPaymentDialogOpen(false),
      },
    );
  };

  if (isLoadingCustomer) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 md:grid-cols-3">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <p className="text-lg text-muted-foreground">العميل غير موجود</p>
        <Button variant="link" onClick={() => navigate("/customers")}>
          العودة للعملاء
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with back button */}
      <PageHeader
        title={customer.name}
        description={`رقم العميل #${customer.id} • دفتر: ${customer.ledger_type || "الجديد"}${customer.ledger_page ? ` (صفحة ${customer.ledger_page})` : ""}`}
        actionsLeft={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate("/customers")}
            >
              <ArrowRight className="h-5 w-5" />
            </Button>
            {canManage && (
              <>
                <Button
                  variant="outline"
                  onClick={() => setCustomerDialogOpen(true)}
                >
                  <Pencil className="ml-2 h-4 w-4" />
                  تعديل
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive">
                      <Trash2 className="ml-2 h-4 w-4" />
                      حذف
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>حذف العميل</AlertDialogTitle>
                      <AlertDialogDescription>
                        هل أنت متأكد من حذف العميل "{customer.name}"؟ سيتم حذف جميع
                        معاملاته أيضاً.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>إلغاء</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={handleDeleteCustomer}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        حذف
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </>
            )}
          </div>
        }
      />

      {/* Customer Info Cards */}
      {(() => {
        const matchingPlans = configs.filter(
          (c) =>
            customer.total_debt >= c.min_amount &&
            customer.total_debt <= c.max_amount,
        );
        const activePlan =
          matchingPlans.length > 0
            ? [...matchingPlans].sort((a, b) => a.months - b.months)[0]
            : null;

        return (
          <div
            className="grid gap-4 text-right grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
            dir="rtl"
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  معلومات العميل
                </CardTitle>
                <User className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary text-lg font-bold">
                    {customer.name.charAt(0)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-medium">{customer.name}</p>
                      <span className="font-mono text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                        {customer.id}
                      </span>
                    </div>
                    {customer.phone ? (
                      <p
                        dir="ltr"
                        className="text-sm text-muted-foreground flex items-center gap-1 justify-end"
                      >
                        <Phone className="h-3 w-3" />
                        {customer.phone}
                      </p>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        لا يوجد رقم هاتف
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-primary/20 bg-primary/5">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-primary">
                  الدفتر الورقي
                </CardTitle>
                <BookOpen className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge
                    variant="secondary"
                    className="bg-primary/10 text-primary font-bold"
                  >
                    دفتر: {customer.ledger_type || "الجديد"}
                  </Badge>
                </div>
                <div className="text-lg font-bold text-foreground pt-1">
                  {customer.ledger_page
                    ? `صفحة ${customer.ledger_page}`
                    : "الصفحة غير محددة"}
                </div>
                <p className="text-xs text-muted-foreground">
                  رقم الصفحة في السجل اليدوي
                </p>
              </CardContent>
            </Card>

            <Card className="border-debt/20 bg-debt/5">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  {AR.customers.currentDebt}
                </CardTitle>
                <CreditCard className="h-4 w-4 text-debt" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-debt">
                  {formatCurrency(customer.total_debt)}
                </div>
                {customer.total_debt === 0 && (
                  <Badge
                    variant="secondary"
                    className="mt-2 bg-success/10 text-success"
                  >
                    لا يوجد ديون
                  </Badge>
                )}
              </CardContent>
            </Card>

            {customer.total_debt > 0 && (
              <Card className="border-primary/20 bg-primary/5">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-primary">
                    {customer.monthly_installment > 0
                      ? "القسط الشهري المحدد"
                      : "القسط الشهري المقترح"}
                  </CardTitle>
                  <Calendar className="h-4 w-4 text-primary" />
                </CardHeader>
                <CardContent className="space-y-1">
                  {customer.monthly_installment > 0 ? (
                    <>
                      <div className="text-xl font-bold text-primary">
                        {formatCurrency(customer.monthly_installment)} / شهر
                      </div>
                      <p className="text-xs text-muted-foreground">
                        القسط الشهري المتفق عليه للعميل
                      </p>
                    </>
                  ) : activePlan ? (
                    <>
                      <div className="text-xl font-bold text-primary">
                        {formatCurrency(
                          Math.ceil(customer.total_debt / activePlan.months),
                        )}{" "}
                        / شهر
                      </div>
                      <p className="text-xs text-muted-foreground">
                        بناءً على {activePlan.name} ({activePlan.months} أشهر)
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="text-xl font-bold text-muted-foreground">
                        سداد عادي
                      </div>
                      <p className="text-xs text-muted-foreground">
                        لا توجد خطة تقسيط مطابقة
                      </p>
                    </>
                  )}
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  عدد المعاملات
                </CardTitle>
                <Receipt className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{transactions.length}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  منذ {formatDate(customer.created_at)}
                </p>
              </CardContent>
            </Card>
          </div>
        );
      })()}

      {/* Add Payment Button */}
      {canPay && (
        <Button
          onClick={() => setPaymentDialogOpen(true)}
          className="w-full sm:w-auto"
        >
          <Plus className="ml-2 h-4 w-4" />
          {AR.customers.addPayment}
        </Button>
      )}

      {/* Transactions Table */}
      <Card>
        <CardHeader>
          <CardTitle>{AR.customers.paymentHistory}</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoadingTransactions ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : transactions.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">
              <Receipt className="mx-auto h-10 w-10 opacity-30" />
              <p className="mt-2 text-sm">لا توجد معاملات</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto rounded-lg border" dir="rtl">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>النوع</TableHead>
                      <TableHead>طريقة الدفع</TableHead>
                      <TableHead>المبلغ</TableHead>
                      <TableHead>الملاحظات</TableHead>
                      <TableHead>بواسطة</TableHead>
                      <TableHead>التاريخ</TableHead>
                      <TableHead className="text-center">الفاتورة</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedTransactions.map((tx) => {
                      const isPurchase = tx.type === "purchase_on_credit";
                      const isReturn = tx.type === "return_refund";
                      return (
                        <TableRow key={tx.id}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div
                                className={cn(
                                  "flex h-8 w-8 items-center justify-center rounded-full",
                                  isPurchase
                                    ? "bg-debt/10 text-debt"
                                    : isReturn
                                      ? "bg-red-100 text-red-600 dark:bg-red-950/20 dark:text-red-400"
                                      : "bg-success/10 text-success",
                                )}
                              >
                                {isPurchase ? (
                                  <ArrowUpRight className="h-4 w-4" />
                                ) : isReturn ? (
                                  <RefreshCw className="h-4 w-4" />
                                ) : (
                                  <ArrowDownRight className="h-4 w-4" />
                                )}
                              </div>
                              <span className="text-sm font-medium">
                                {isPurchase
                                  ? AR.customers.transactionType.purchase
                                  : isReturn
                                    ? "مرتجع بضاعة"
                                    : AR.customers.transactionType.payment}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            {!isPurchase && !isReturn ? (
                              <Badge
                                variant="outline"
                                className={cn(
                                  "font-normal text-xs",
                                  tx.payment_method === "wallet"
                                    ? "border-purple-200 bg-purple-50 text-purple-700 dark:border-purple-800 dark:bg-purple-950/30 dark:text-purple-300"
                                    : tx.payment_method === "instapay"
                                      ? "border-pink-200 bg-pink-50 text-pink-700 dark:border-pink-800 dark:bg-pink-950/30 dark:text-pink-300"
                                      : "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300",
                                )}
                              >
                                {tx.payment_method === "wallet"
                                  ? "محفظة"
                                  : tx.payment_method === "instapay"
                                    ? "انستا باى"
                                    : "كاش"}
                              </Badge>
                            ) : isPurchase ? (
                              <span className="text-xs text-muted-foreground">
                                آجل
                              </span>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                مرتجع
                              </span>
                            )}
                          </TableCell>
                          <TableCell>
                            <span
                              className={cn(
                                "font-bold",
                                isPurchase
                                  ? "text-debt"
                                  : isReturn
                                    ? "text-red-500"
                                    : "text-success",
                              )}
                            >
                              {isPurchase ? "+" : "-"}
                              {formatCurrency(tx.amount)}
                            </span>
                          </TableCell>
                          <TableCell>
                            <span className="text-sm text-muted-foreground">
                              {tx.note || "-"}
                            </span>
                          </TableCell>
                          <TableCell>
                            <span className="text-sm text-muted-foreground">
                              {tx.performed_by_user?.username || "-"}
                            </span>
                          </TableCell>
                          <TableCell>
                            <span className="text-sm text-muted-foreground">
                              {formatDate(tx.created_at)}
                            </span>
                          </TableCell>
                          <TableCell className="text-center">
                            {tx.invoice_id ? (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() =>
                                  setSelectedInvoice({ id: tx.invoice_id })
                                }
                                title="عرض الفاتورة"
                              >
                                <Eye className="h-4 w-4 text-primary" />
                              </Button>
                            ) : (
                              "-"
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              <TablePagination
                currentPage={safeCurrentPage}
                totalPages={totalPages}
                pageSize={pageSize}
                totalItems={transactions.length}
                onPageChange={setCurrentPage}
                onPageSizeChange={(newSize) => {
                  setPageSize(newSize);
                  setCurrentPage(1);
                }}
                itemLabel="معاملة"
              />
            </>
          )}
        </CardContent>
      </Card>

      {/* Edit Customer Dialog */}
      <CustomerDialog
        open={customerDialogOpen}
        onOpenChange={setCustomerDialogOpen}
        customer={customer}
        onSave={handleUpdateCustomer}
        isLoading={updateCustomer.isPending}
      />

      {/* Payment Dialog */}
      <PaymentDialog
        open={paymentDialogOpen}
        onOpenChange={setPaymentDialogOpen}
        customer={customer}
        onSave={handleAddPayment}
        isLoading={addTransaction.isPending}
      />

      {/* Invoice Detail Dialog */}
      <InvoiceDetailDialog
        invoice={selectedInvoice}
        onClose={() => setSelectedInvoice(null)}
      />
    </div>
  );
}
