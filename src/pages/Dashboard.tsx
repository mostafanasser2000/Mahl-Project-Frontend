import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Users,
  ShoppingCart,
  Plus,
  CreditCard,
  ArrowUpRight,
  ArrowDownLeft,
  FileText,
  Receipt,
} from "lucide-react";
import {
  AR,
  formatCurrency,
  formatTime,
  formatDate,
  formatInvoiceNumber,
  formatReceiptNumber,
} from "@/lib/constants";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PaymentDialog } from "@/components/customers/PaymentDialog";
import { useCustomers } from "@/hooks/useCustomers";
import { useDashboardStats } from "@/hooks/useDashboardStats";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";

interface Transaction {
  id: string;
  type: "invoice" | "payment";
  amount: number;
  created_at: string;
  customer_name: string | null;
  is_credit?: boolean;
  payment_status?: string;
  payment_method?: string;
  category?: string;
  category_label?: string;
  note?: string;
}

function useRecentTransactions(limit = 10) {
  return useQuery({
    queryKey: ["recent-transactions", limit],
    queryFn: () =>
      api.get<Transaction[]>(`/dashboard/recent-transactions?limit=${limit}`),
  });
}

export default function Dashboard() {
  const { isAdmin, hasPermission } = useAuth();
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  
  const { data: customers } = useCustomers();
  const { data: stats, isLoading: statsLoading } = useDashboardStats();
  const { data: recentTransactions, isLoading: transactionsLoading } = useRecentTransactions(10);
  
  // Get customers with debt
  const customersWithDebt = customers?.filter(c => c.total_debt > 0) || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={AR.dashboard.title}
        description={`${AR.dashboard.welcomeBack} 👋`}
      />

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-3">
        {hasPermission("pos.view") && (
          <Button asChild>
            <Link to="/pos">
              <ShoppingCart className="ml-2 h-4 w-4" />
              {AR.dashboard.newRevenue}
            </Link>
          </Button>
        )}
        {hasPermission("invoices.view") && (
          <Button variant="outline" asChild>
            <Link to="/invoices">
              <FileText className="ml-2 h-4 w-4" />
              سجل الفواتير
            </Link>
          </Button>
        )}
        {hasPermission("revenue.view") && (
          <Button variant="outline" asChild>
            <Link to="/revenue">
              <Receipt className="ml-2 h-4 w-4" />
              سجل الإيرادات
            </Link>
          </Button>
        )}
        {hasPermission("inventory.view") && (
          <Button variant="outline" asChild>
            <Link to="/inventory">
              <Plus className="ml-2 h-4 w-4" />
              {AR.dashboard.addProduct}
            </Link>
          </Button>
        )}
        {hasPermission("customers.view") && (
          <Button variant="outline" asChild>
            <Link to="/customers">
              <Users className="ml-2 h-4 w-4" />
              {AR.dashboard.addCustomer}
            </Link>
          </Button>
        )}
        {hasPermission("customers.payment") && (
          <Button 
            variant="outline" 
            onClick={() => setPaymentDialogOpen(true)}
            disabled={customersWithDebt.length === 0}
          >
            <CreditCard className="ml-2 h-4 w-4" />
            {AR.dashboard.receivePayment}
          </Button>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statsLoading ? (
          <>
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
          </>
        ) : (
          <>
            <StatCard
              title={AR.dashboard.todaySales}
              value={formatCurrency(stats?.totalSales || 0)}
              icon={TrendingUp}
              variant="success"
              subtitle={
                stats?.actualCashCollected !== undefined
                  ? `المحصل نقدياً: ${formatCurrency(stats.actualCashCollected)}`
                  : undefined
              }
            />
            <StatCard
              title={AR.dashboard.todayExpenses}
              value={formatCurrency(stats?.totalExpenses || 0)}
              icon={TrendingDown}
              variant="warning"
            />
            {isAdmin && (
              <StatCard
                title={AR.dashboard.netProfit}
                value={formatCurrency(stats?.netProfit || 0)}
                icon={DollarSign}
                variant="primary"
              />
            )}
            <StatCard
              title={AR.dashboard.totalDebt}
              value={formatCurrency(stats?.totalDebt || 0)}
              icon={Users}
              variant="danger"
              subtitle={`${stats?.invoicesCount || 0} فاتورة آجلة`}
            />
          </>
        )}
      </div>

      {/* Recent Transactions */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-2">
          <div>
            <CardTitle className="text-lg">أحدث المعاملات</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">
              متابعة فواتير المبيعات الصادرة وحركات تحصيل الإيرادات النقدية
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link to="/invoices">
                <FileText className="ml-1.5 h-3.5 w-3.5" />
                سجل الفواتير
              </Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link to="/revenue">
                <Receipt className="ml-1.5 h-3.5 w-3.5" />
                سجل الإيرادات
              </Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {transactionsLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : recentTransactions && recentTransactions.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>النوع / المعاملة</TableHead>
                    <TableHead>العميل</TableHead>
                    <TableHead>{AR.common.amount}</TableHead>
                    <TableHead>طريقة الدفع</TableHead>
                    <TableHead>التاريخ</TableHead>
                    <TableHead>الوقت</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentTransactions.map((transaction) => {
                    const isInvoice = transaction.type === "invoice";
                    const isCreditInvoice = isInvoice && transaction.is_credit;
                    const isDelayedCash =
                      isInvoice && !transaction.is_credit && transaction.payment_status === "pending";
                    const isPaidInvoice =
                      isInvoice && !transaction.is_credit && transaction.payment_status?.startsWith("paid");

                    return (
                      <TableRow
                        key={`${transaction.type}-${transaction.id}`}
                        className="table-row-hover"
                      >
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            {isInvoice ? (
                              <div
                                className={cn(
                                  "flex h-8 w-8 items-center justify-center rounded-lg shrink-0",
                                  isCreditInvoice
                                    ? "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400"
                                    : isDelayedCash
                                      ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-950/40 dark:text-yellow-400"
                                      : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
                                )}
                              >
                                <FileText className="h-4 w-4" />
                              </div>
                            ) : (
                              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 shrink-0">
                                <Receipt className="h-4 w-4" />
                              </div>
                            )}

                            <div>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {isInvoice ? (
                                  <>
                                    <Badge
                                      variant={isPaidInvoice ? "default" : "outline"}
                                      className={cn(
                                        "font-semibold text-xs",
                                        isPaidInvoice && "bg-emerald-600 hover:bg-emerald-600 text-white",
                                        isCreditInvoice &&
                                          "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300",
                                        isDelayedCash &&
                                          "border-yellow-300 bg-yellow-50 text-yellow-800 dark:border-yellow-800 dark:bg-yellow-950/30 dark:text-yellow-300"
                                      )}
                                    >
                                      {isCreditInvoice
                                        ? "فاتورة بيع آجل"
                                        : isDelayedCash
                                          ? "فاتورة كاش مؤجل"
                                          : "فاتورة بيع نقدي"}
                                    </Badge>
                                    <span className="text-xs text-muted-foreground font-mono bg-muted/60 px-1.5 py-0.5 rounded">
                                      {formatInvoiceNumber(transaction.id)}
                                    </span>
                                  </>
                                ) : (
                                  <>
                                    <Badge
                                      variant="secondary"
                                      className="font-semibold text-xs bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300"
                                    >
                                      {transaction.category_label || "تحصيل إيراد"}
                                    </Badge>
                                    <span className="text-xs text-muted-foreground font-mono bg-muted/60 px-1.5 py-0.5 rounded">
                                      {formatReceiptNumber(transaction.id)}
                                    </span>
                                  </>
                                )}
                              </div>
                              {transaction.note && (
                                <p className="text-[11px] text-muted-foreground mt-0.5 truncate max-w-[200px]">
                                  {transaction.note}
                                </p>
                              )}
                            </div>
                          </div>
                        </TableCell>

                        <TableCell>
                          {transaction.customer_name ? (
                            <span className="font-medium">{transaction.customer_name}</span>
                          ) : (
                            <span className="text-muted-foreground">عميل نقدي</span>
                          )}
                        </TableCell>

                        <TableCell className="price-display font-semibold">
                          <span
                            className={cn(
                              isInvoice
                                ? isCreditInvoice
                                  ? "text-amber-700 dark:text-amber-400"
                                  : isDelayedCash
                                    ? "text-yellow-700 dark:text-yellow-400"
                                    : "text-emerald-600 dark:text-emerald-400"
                                : "text-blue-600 dark:text-blue-400"
                            )}
                          >
                            {isInvoice ? "" : "+ "}
                            {formatCurrency(transaction.amount)}
                          </span>
                        </TableCell>

                        <TableCell>
                          {isInvoice && isCreditInvoice ? (
                            <Badge variant="outline" className="text-xs font-normal text-muted-foreground">
                              آجل
                            </Badge>
                          ) : isInvoice && isDelayedCash ? (
                            <Badge variant="outline" className="text-xs font-normal border-yellow-200 text-yellow-700">
                              مستحق لاحقاً
                            </Badge>
                          ) : transaction.payment_method ? (
                            <Badge
                              variant="outline"
                              className={cn(
                                "font-normal text-xs",
                                transaction.payment_method === "wallet"
                                  ? "border-purple-200 bg-purple-50 text-purple-700 dark:border-purple-800 dark:bg-purple-950/30 dark:text-purple-300"
                                  : transaction.payment_method === "instapay"
                                    ? "border-pink-200 bg-pink-50 text-pink-700 dark:border-pink-800 dark:bg-pink-950/30 dark:text-pink-300"
                                    : "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300"
                              )}
                            >
                              {transaction.payment_method === "wallet"
                                ? "محفظة"
                                : transaction.payment_method === "instapay"
                                  ? "انستا باى"
                                  : "كاش"}
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">-</span>
                          )}
                        </TableCell>

                        <TableCell className="text-muted-foreground text-xs">
                          {formatDate(new Date(transaction.created_at))}
                        </TableCell>
                        <TableCell className="text-muted-foreground text-xs">
                          {formatTime(new Date(transaction.created_at))}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <ShoppingCart className="h-10 w-10 text-muted-foreground" />
              <p className="mt-2 text-sm text-muted-foreground">
                لا توجد معاملات حتى الآن
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Payment Dialog */}
      {customersWithDebt.length > 0 && (
        <PaymentDialog
          open={paymentDialogOpen}
          onOpenChange={setPaymentDialogOpen}
          customer={customersWithDebt[0]}
          customers={customersWithDebt}
        />
      )}
    </div>
  );
}