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
} from "lucide-react";
import { AR, formatCurrency, formatTime, formatDate } from "@/lib/constants";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
}

function useRecentTransactions(limit = 10) {
  return useQuery({
    queryKey: ["recent-transactions", limit],
    queryFn: () =>
      api.get<Transaction[]>(`/dashboard/recent-transactions?limit=${limit}`),
  });
}

export default function Dashboard() {
  const { isAdmin } = useAuth();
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
        <Button asChild>
          <Link to="/pos">
            <ShoppingCart className="ml-2 h-4 w-4" />
            {AR.dashboard.newRevenue}
          </Link>
        </Button>
        <Button variant="outline" asChild>
          <Link to="/inventory">
            <Plus className="ml-2 h-4 w-4" />
            {AR.dashboard.addProduct}
          </Link>
        </Button>
        <Button variant="outline" asChild>
          <Link to="/customers">
            <Users className="ml-2 h-4 w-4" />
            {AR.dashboard.addCustomer}
          </Link>
        </Button>
        <Button 
          variant="outline" 
          onClick={() => setPaymentDialogOpen(true)}
          disabled={customersWithDebt.length === 0}
        >
          <CreditCard className="ml-2 h-4 w-4" />
          {AR.dashboard.receivePayment}
        </Button>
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
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg">{AR.dashboard.recentTransactions}</CardTitle>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/revenue">{AR.common.all}</Link>
          </Button>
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
                    <TableHead>النوع</TableHead>
                    <TableHead>العميل</TableHead>
                    <TableHead>{AR.common.amount}</TableHead>
                    <TableHead>التاريخ</TableHead>
                    <TableHead>الوقت</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentTransactions.map((transaction) => (
                    <TableRow key={transaction.id} className="table-row-hover">
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {transaction.type === "invoice" ? (
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-100">
                              <ArrowDownLeft className="h-4 w-4 text-green-600" />
                            </div>
                          ) : (
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100">
                              <ArrowUpRight className="h-4 w-4 text-blue-600" />
                            </div>
                          )}
                          <Badge variant={transaction.type === "invoice" ? "default" : "secondary"}>
                            {transaction.type === "invoice" ? "بيع" : "قسط"}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell>
                        {transaction.customer_name || (
                          <span className="text-muted-foreground">نقدي</span>
                        )}
                      </TableCell>
                      <TableCell className="price-display font-semibold text-green-600">
                        + {formatCurrency(transaction.amount)}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatDate(new Date(transaction.created_at))}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatTime(new Date(transaction.created_at))}
                      </TableCell>
                    </TableRow>
                  ))}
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