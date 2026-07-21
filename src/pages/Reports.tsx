import { useState } from "react";
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Calendar,
  Download,
  FileText,
} from "lucide-react";
import { AR, formatCurrency } from "@/lib/constants";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useReportStats,
  useTopProducts,
  useTopDebtors,
  PeriodType,
} from "@/hooks/useReports";
import { DateRangePicker } from "@/components/shared/DateRangePicker";

export default function Reports() {
  const [period, setPeriod] = useState<PeriodType>("year");
  const [customRange, setCustomRange] = useState<{ from?: Date; to?: Date }>({});

  // Use custom range if selected, otherwise use period
  const effectivePeriod = customRange.from && customRange.to ? "custom" : period;
  const dateRange = customRange.from && customRange.to ? customRange : undefined;

  const { data: stats, isLoading: statsLoading } = useReportStats(effectivePeriod, dateRange as { from: Date; to: Date } | undefined);
  const { data: topProducts, isLoading: productsLoading } = useTopProducts(effectivePeriod, dateRange as { from: Date; to: Date } | undefined);
  const { data: topDebtors, isLoading: debtorsLoading } = useTopDebtors();

  const isLoading = statsLoading || productsLoading || debtorsLoading;

  const handlePeriodChange = (newPeriod: PeriodType) => {
    setPeriod(newPeriod);
    if (newPeriod !== "custom") {
      setCustomRange({});
    }
  };

  const handleDateRangeChange = (range: { from?: Date; to?: Date }) => {
    setCustomRange(range);
    if (range.from && range.to) {
      setPeriod("custom");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={AR.reports.title}
        actions={
          <div className="flex items-center gap-2">
            <Select value={period} onValueChange={(v) => handlePeriodChange(v as PeriodType)}>
              <SelectTrigger className="w-40">
                <Calendar className="ml-2 h-4 w-4" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="today">اليوم</SelectItem>
                <SelectItem value="week">هذا الأسبوع</SelectItem>
                <SelectItem value="month">هذا الشهر</SelectItem>
                <SelectItem value="year">هذه السنة</SelectItem>
                {customRange.from && <SelectItem value="custom">فترة محددة</SelectItem>}
              </SelectContent>
            </Select>
            <Button variant="outline" disabled>
              <Download className="ml-2 h-4 w-4" />
              {AR.reports.exportPdf}
            </Button>
          </div>
        }
      />

      {/* Date Range Picker */}
      <div className="flex items-center gap-4">
        <DateRangePicker
          from={customRange.from}
          to={customRange.to}
          onChange={handleDateRangeChange}
        />
      </div>

      {/* Summary Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statsLoading ? (
          <>
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-32" />
            ))}
          </>
        ) : (
          <>
            <StatCard
              title="إجمالي المبيعات"
              value={formatCurrency(stats?.totalSales || 0)}
              icon={TrendingUp}
              variant="success"
              subtitle={`${stats?.invoicesCount || 0} فاتورة`}
            />
            <StatCard
              title="إجمالي المصروفات"
              value={formatCurrency(stats?.totalExpenses || 0)}
              icon={TrendingDown}
              variant="warning"
            />
            <StatCard
              title="صافي الربح"
              value={formatCurrency(stats?.netProfit || 0)}
              icon={DollarSign}
              variant="primary"
            />
            <StatCard
              title="الديون المتراكمة"
              value={formatCurrency(stats?.totalDebt || 0)}
              icon={FileText}
              variant="danger"
            />
          </>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Sales Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-primary" />
              تفاصيل المبيعات
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {statsLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-20" />
                <Skeleton className="h-20" />
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between rounded-lg bg-success/5 p-4">
                  <div>
                    <p className="text-sm text-muted-foreground">المبيعات النقدية</p>
                    <p className="text-xl font-bold text-success">
                      {formatCurrency(stats?.cashSales || 0)}
                    </p>
                  </div>
                  <div className="text-2xl font-bold text-success/20">
                    {stats?.totalSales
                      ? Math.round((stats.cashSales / stats.totalSales) * 100)
                      : 0}
                    %
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-lg bg-debt/5 p-4">
                  <div>
                    <p className="text-sm text-muted-foreground">المبيعات الآجلة</p>
                    <p className="text-xl font-bold text-debt">
                      {formatCurrency(stats?.creditSales || 0)}
                    </p>
                  </div>
                  <div className="text-2xl font-bold text-debt/20">
                    {stats?.totalSales
                      ? Math.round((stats.creditSales / stats.totalSales) * 100)
                      : 0}
                    %
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Profit Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-primary" />
              تفاصيل الأرباح
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {statsLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-12" />
                <Skeleton className="h-12" />
                <Skeleton className="h-12" />
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between py-3 border-b">
                  <span className="text-muted-foreground">إجمالي الربح</span>
                  <span className="font-semibold">
                    {formatCurrency(stats?.grossProfit || 0)}
                  </span>
                </div>
                <div className="flex items-center justify-between py-3 border-b">
                  <span className="text-muted-foreground">المصروفات</span>
                  <span className="font-semibold text-debt">
                    - {formatCurrency(stats?.totalExpenses || 0)}
                  </span>
                </div>
                <div className="flex items-center justify-between py-3">
                  <span className="font-medium">صافي الربح</span>
                  <span className="text-xl font-bold text-success">
                    {formatCurrency(stats?.netProfit || 0)}
                  </span>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Top Products & Customers */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>أكثر المنتجات مبيعاً</CardTitle>
          </CardHeader>
          <CardContent>
            {productsLoading ? (
              <div className="space-y-3">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Skeleton key={i} className="h-16" />
                ))}
              </div>
            ) : topProducts && topProducts.length > 0 ? (
              <div className="space-y-3">
                {topProducts.map((item, index) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-lg bg-muted/50 p-3"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                        {index + 1}
                      </span>
                      <div>
                        <p className="font-medium text-sm">{item.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.totalQuantity} وحدة
                        </p>
                      </div>
                    </div>
                    <span className="font-semibold">
                      {formatCurrency(item.totalAmount)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-8">
                لا توجد مبيعات في هذه الفترة
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>أكبر المدينين</CardTitle>
          </CardHeader>
          <CardContent>
            {debtorsLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-14" />
                ))}
              </div>
            ) : topDebtors && topDebtors.length > 0 ? (
              <div className="space-y-3">
                {topDebtors.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-lg bg-debt/5 p-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-debt/10 font-bold text-debt">
                        {item.name.charAt(0)}
                      </div>
                      <span className="font-medium">{item.name}</span>
                    </div>
                    <span className="font-bold text-debt">
                      {formatCurrency(item.totalDebt)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-8">
                لا يوجد عملاء مدينين
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
