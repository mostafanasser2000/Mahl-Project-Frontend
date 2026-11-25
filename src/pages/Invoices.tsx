import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/shared/PageHeader";
import { SearchInput } from "@/components/shared/SearchInput";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { TablePagination } from "@/components/shared/TablePagination";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AR,
  formatCurrency,
  formatDate,
  formatTime,
  formatInvoiceNumber,
} from "@/lib/constants";
import {
  Eye,
  FileText,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Banknote,
  Wallet,
  Smartphone,
  Download,
} from "lucide-react";
import {
  InvoiceDetailDialog,
  Invoice,
} from "@/components/invoices/InvoiceDetailDialog";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useConfirmDelayedPayment } from "@/hooks/useInvoices";
import { PaymentMethod } from "@/hooks/useCustomers";
import { exportToCsv } from "@/lib/exportCsv";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type PeriodType = "today" | "week" | "month" | "year";

function getDateRange(period: PeriodType): { start: Date; end: Date } {
  const now = new Date();
  const end = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    23,
    59,
    59,
    999,
  );
  let start: Date;

  switch (period) {
    case "today":
      start = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        0,
        0,
        0,
        0,
      );
      break;
    case "week":
      const dayOfWeek = now.getDay();
      const diffToSaturday = dayOfWeek === 6 ? 0 : dayOfWeek + 1;
      start = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - diffToSaturday,
        0,
        0,
        0,
        0,
      );
      break;
    case "month":
      start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      break;
    case "year":
      start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
      break;
    default:
      start = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        0,
        0,
        0,
        0,
      );
  }

  return { start, end };
}

function getPaymentMethodLabel(method?: string | null) {
  if (method === "wallet") return "محفظة";
  if (method === "instapay") return "انستا باى";
  return "كاش";
}

function getPaymentMethodBadgeClass(method?: string | null) {
  if (method === "wallet")
    return "border-purple-200 bg-purple-50 text-purple-700 dark:border-purple-800 dark:bg-purple-950/30 dark:text-purple-300";
  if (method === "instapay")
    return "border-pink-200 bg-pink-50 text-pink-700 dark:border-pink-800 dark:bg-pink-950/30 dark:text-pink-300";
  return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300";
}

export default function Invoices() {
  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState<PeriodType>("today");
  const [paymentFilter, setPaymentFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [confirmingDelayedInvoice, setConfirmingDelayedInvoice] = useState<Invoice | null>(null);
  const [delayedPaymentMethod, setDelayedPaymentMethod] = useState<PaymentMethod>("cash");

  const { start, end } = getDateRange(period);
  const confirmPayment = useConfirmDelayedPayment();

  // Load all invoices within period
  const { data: invoices = [], isLoading } = useQuery({
    queryKey: ["invoices-history", period],
    queryFn: async () => {
      const response = await api.get<Invoice[]>(
        `/invoices?start=${start.toISOString()}&end=${end.toISOString()}`,
      );
      return response;
    },
  });

  // Load all pending delayed cash invoices
  const { data: allUnpaidDelayed = [] } = useQuery({
    queryKey: ["invoices-delayed-unpaid"],
    queryFn: async () => {
      const response = await api.get<Invoice[]>(
        "/invoices?start=2000-01-01T00:00:00.000Z",
      );
      return response.filter(
        (inv) => !inv.is_credit && inv.payment_status === "pending",
      );
    },
  });

  // Filter invoices for main list
  const filteredInvoices = useMemo(() => {
    return invoices.filter((invoice) => {
      // Search filter
      const customerName =
        invoice.customer?.name || invoice.customer_name || "";
      const invoiceId = String(invoice.id);
      const formattedInvId = formatInvoiceNumber(invoice.id);
      const searchClean = search.startsWith("#")
        ? search.slice(1).trim()
        : search;
      const matchesSearch =
        customerName.toLowerCase().includes(search.toLowerCase()) ||
        invoiceId.includes(search.toLowerCase()) ||
        invoiceId.includes(searchClean.toLowerCase()) ||
        formattedInvId.toLowerCase().includes(search.toLowerCase());

      if (!matchesSearch) return false;

      // Payment filter
      if (paymentFilter === "all") return true;
      if (paymentFilter === "cash") {
        return !invoice.is_credit && invoice.payment_status?.startsWith("paid");
      }
      if (paymentFilter === "delayed") {
        return !invoice.is_credit && invoice.payment_status === "pending";
      }
      if (paymentFilter === "credit") {
        return invoice.is_credit;
      }

      return true;
    });
  }, [invoices, search, paymentFilter]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredInvoices.length / pageSize));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const paginatedInvoices = filteredInvoices.slice(
    (safeCurrentPage - 1) * pageSize,
    safeCurrentPage * pageSize,
  );

  // Stats calculation
  const stats = useMemo(() => {
    let cashTotal = 0;
    let creditTotal = 0;
    let delayedCashTotal = 0;
    let grossTotal = 0;

    for (const inv of invoices) {
      const returnsSum =
        inv.returns?.reduce((s, r) => s + r.total_refund, 0) || 0;
      const netTotal = Math.max(0, inv.total_amount - returnsSum);
      grossTotal += netTotal;

      if (inv.is_credit) {
        creditTotal += netTotal;
      } else if (inv.payment_status === "pending") {
        delayedCashTotal += netTotal;
      } else {
        cashTotal += netTotal;
      }
    }

    return {
      count: invoices.length,
      cashTotal,
      creditTotal,
      delayedCashTotal,
      grossTotal,
    };
  }, [invoices]);

  const handleExportCsv = () => {
    if (filteredInvoices.length === 0) {
      toast.error("لا توجد فواتير لتصديرها");
      return;
    }

    const headers = [
      "رقم الفاتورة",
      "التاريخ",
      "الوقت",
      "العميل",
      "نوع البيع",
      "طريقة الدفع",
      "إجمالي الفاتورة",
      "المقدم المدفوع",
      "المرتجعات",
      "الصافي",
      "حالة الدفع",
    ];

    const rows = filteredInvoices.map((inv) => {
      const returnsSum =
        inv.returns?.reduce((s, r) => s + r.total_refund, 0) || 0;
      const netTotal = Math.max(0, inv.total_amount - returnsSum);

      const saleType = inv.is_credit
        ? "آجل (تقسيط)"
        : inv.payment_status === "pending"
        ? "كاش مؤجل"
        : "نقدي";

      const paymentMethodStr =
        !inv.is_credit && inv.payment_status !== "pending"
          ? getPaymentMethodLabel(inv.payment_method)
          : "-";

      const statusStr =
        inv.payment_status === "pending" ? "غير محصل" : "مسدد";

      return [
        formatInvoiceNumber(inv.id),
        formatDate(inv.created_at),
        formatTime(inv.created_at),
        inv.customer?.name || inv.customer_name || "عميل نقدي",
        saleType,
        paymentMethodStr,
        inv.total_amount,
        inv.down_payment || 0,
        returnsSum,
        netTotal,
        statusStr,
      ];
    });

    const todayStr = new Date().toISOString().slice(0, 10);
    exportToCsv(`الفواتير_${period}_${todayStr}`, headers, rows);
    toast.success(`تم تصدير ${filteredInvoices.length} فاتورة بنجاح`);
  };

  return (
    <div className="space-y-6 text-right" dir="rtl">
      <PageHeader
        title="سجل الفواتير"
        description="عرض وإدارة فواتير المبيعات (نقدية، كاش مؤجل، وبيعات آجلة بالتقسيط)"
        actions={
          <Button
            variant="outline"
            onClick={handleExportCsv}
            disabled={isLoading || filteredInvoices.length === 0}
          >
            <Download className="ml-2 h-4 w-4" />
            تصدير CSV
          </Button>
        }
      />

      {/* Stats Cards */}
      <div className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground text-right">
              عدد الفواتير
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.count}</div>
            <p className="text-xs text-muted-foreground mt-1">إجمالي الفواتير الصادرة</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground text-right">
              مبيعات نقدية (مسددة)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {formatCurrency(stats.cashTotal)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">كاش مستلم فوراً</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground text-right">
              مبيعات نقدية (مؤجلة)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">
              {formatCurrency(stats.delayedCashTotal)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">مستحقة التحصيل</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground text-right">
              مبيعات آجلة (تقسيط)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {formatCurrency(stats.creditTotal)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">على حساب العملاء</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground text-right">
              إجمالي مبيعات البضائع
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">
              {formatCurrency(stats.grossTotal)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">صافي قيمة البضاعة</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="history" className="space-y-6" dir="rtl">
        <TabsList className="justify-start w-full border-b pb-0 bg-transparent rounded-none h-auto">
          <TabsTrigger
            value="history"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-2 font-bold text-sm"
          >
            سجل الفواتير
          </TabsTrigger>
          <TabsTrigger
            value="delayed"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-2 font-bold text-sm flex items-center gap-2"
          >
            <span>المبيعات النقدية المؤجلة المستحقة</span>
            {allUnpaidDelayed.length > 0 && (
              <Badge
                variant="destructive"
                className="h-5 min-w-5 px-1.5 flex items-center justify-center rounded-full text-[10px] font-bold"
              >
                {allUnpaidDelayed.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="history" className="space-y-6">
          {/* Filters */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-wrap items-center gap-4">
                {/* Period Filter */}
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <ToggleGroup
                    type="single"
                    value={period}
                    onValueChange={(value) => {
                      if (value) {
                        setPeriod(value as PeriodType);
                        setCurrentPage(1);
                      }
                    }}
                    className="justify-start"
                  >
                    <ToggleGroupItem value="today" aria-label="اليوم">اليوم</ToggleGroupItem>
                    <ToggleGroupItem value="week" aria-label="الأسبوع">الأسبوع</ToggleGroupItem>
                    <ToggleGroupItem value="month" aria-label="الشهر">الشهر</ToggleGroupItem>
                    <ToggleGroupItem value="year" aria-label="السنة">السنة</ToggleGroupItem>
                  </ToggleGroup>
                </div>

                <SearchInput
                  value={search}
                  onChange={setSearch}
                  placeholder="بحث باسم العميل أو رقم الفاتورة..."
                  className="w-full sm:w-64"
                />

                <Select value={paymentFilter} onValueChange={setPaymentFilter}>
                  <SelectTrigger className="w-full sm:w-48 text-right">
                    <SelectValue placeholder="نوع الفاتورة" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل الفواتير</SelectItem>
                    <SelectItem value="cash">نقدي (مسدد)</SelectItem>
                    <SelectItem value="delayed">كاش مؤجل (معلق)</SelectItem>
                    <SelectItem value="credit">آجل (تقسيط)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Invoices Table */}
          <Card>
            <CardContent className="pt-6">
              {isLoading ? (
                <div className="flex h-32 items-center justify-center">
                  <p className="text-muted-foreground">{AR.common.loading}</p>
                </div>
              ) : paginatedInvoices.length === 0 ? (
                <div className="flex h-32 items-center justify-center">
                  <div className="text-center">
                    <FileText className="mx-auto h-12 w-12 text-muted-foreground/50" />
                    <p className="mt-2 text-muted-foreground">لا توجد فواتير مسجلة في هذه الفترة</p>
                  </div>
                </div>
              ) : (
                <>
                  {/* Mobile Card Layout */}
                  <div className="grid gap-4 sm:hidden">
                    {paginatedInvoices.map((invoice) => {
                      const returnsSum =
                        invoice.returns?.reduce((s, r) => s + r.total_refund, 0) || 0;
                      const netTotal = Math.max(0, invoice.total_amount - returnsSum);

                      return (
                        <Card
                          key={invoice.id}
                          className="cursor-pointer hover:shadow-md transition-shadow"
                          onClick={() => setSelectedInvoice(invoice)}
                        >
                          <CardContent className="p-4 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-primary/10 text-primary">
                                {formatInvoiceNumber(invoice.id)}
                              </span>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <Badge
                                  variant={
                                    invoice.is_credit
                                      ? "destructive"
                                      : invoice.payment_status === "pending"
                                        ? "outline"
                                        : "default"
                                  }
                                  className={
                                    invoice.payment_status === "pending"
                                      ? "border-yellow-500 text-yellow-600"
                                      : ""
                                  }
                                >
                                  {invoice.is_credit
                                    ? "آجل"
                                    : invoice.payment_status === "pending"
                                      ? "كاش مؤجل"
                                      : "نقدي"}
                                </Badge>
                                {!invoice.is_credit && invoice.payment_status !== "pending" && (
                                  <Badge
                                    variant="outline"
                                    className={cn(
                                      "text-xs font-normal",
                                      getPaymentMethodBadgeClass(invoice.payment_method),
                                    )}
                                  >
                                    {getPaymentMethodLabel(invoice.payment_method)}
                                  </Badge>
                                )}
                              </div>
                            </div>

                            <div className="flex justify-between items-center my-1">
                              <div className="space-y-0.5 text-right">
                                <span className="text-xs text-muted-foreground block">العميل</span>
                                <span className="font-semibold text-sm">
                                  {invoice.customer?.name || invoice.customer_name || "عميل نقدي"}
                                </span>
                              </div>
                              <div className="text-left space-y-0.5">
                                <span className="text-xs text-muted-foreground block">إجمالي الفاتورة</span>
                                <span className="font-bold text-sm">
                                  {netTotal !== invoice.total_amount ? (
                                    <span className="text-primary">{formatCurrency(netTotal)}</span>
                                  ) : (
                                    formatCurrency(invoice.total_amount)
                                  )}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center justify-between border-t pt-2 mt-2 text-xs text-muted-foreground">
                              <div>
                                {formatDate(invoice.created_at)} | {formatTime(invoice.created_at)}
                              </div>
                              <div className="flex items-center gap-2">
                                {invoice.payment_status === "pending" ? (
                                  <span className="text-yellow-600 font-bold flex items-center gap-1">
                                    <AlertCircle className="h-3 w-3" /> غير محصل
                                  </span>
                                ) : (
                                  <span className="text-green-600 font-bold">مكتمل</span>
                                )}
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedInvoice(invoice);
                                  }}
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>

                  {/* Desktop Table Layout */}
                  <div className="hidden sm:block overflow-x-auto rounded-lg border" dir="rtl">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-24">رقم الفاتورة</TableHead>
                          <TableHead>التاريخ</TableHead>
                          <TableHead>الوقت</TableHead>
                          <TableHead>العميل</TableHead>
                          <TableHead>نوع البيع</TableHead>
                          <TableHead>المبلغ</TableHead>
                          <TableHead>الحالة</TableHead>
                          <TableHead className="text-center w-16">عرض</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {paginatedInvoices.map((invoice) => {
                          const returnsSum =
                            invoice.returns?.reduce((s, r) => s + r.total_refund, 0) || 0;
                          const netTotal = Math.max(0, invoice.total_amount - returnsSum);

                          return (
                            <TableRow key={invoice.id}>
                              <TableCell className="font-mono font-semibold text-xs text-primary">
                                {formatInvoiceNumber(invoice.id)}
                              </TableCell>
                              <TableCell>{formatDate(invoice.created_at)}</TableCell>
                              <TableCell>{formatTime(invoice.created_at)}</TableCell>
                              <TableCell>
                                {invoice.customer?.name || invoice.customer_name || "عميل نقدي"}
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <Badge
                                    variant={
                                      invoice.is_credit
                                        ? "destructive"
                                        : invoice.payment_status === "pending"
                                          ? "outline"
                                          : "default"
                                    }
                                    className={
                                      invoice.payment_status === "pending"
                                        ? "border-yellow-500 text-yellow-600"
                                        : ""
                                    }
                                  >
                                    {invoice.is_credit
                                      ? "آجل"
                                      : invoice.payment_status === "pending"
                                        ? "كاش مؤجل"
                                        : "نقدي"}
                                  </Badge>
                                  {!invoice.is_credit && invoice.payment_status !== "pending" && (
                                    <Badge
                                      variant="outline"
                                      className={cn(
                                        "text-xs font-normal",
                                        getPaymentMethodBadgeClass(invoice.payment_method),
                                      )}
                                    >
                                      {getPaymentMethodLabel(invoice.payment_method)}
                                    </Badge>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell className="font-semibold">
                                {netTotal !== invoice.total_amount ? (
                                  <div className="space-y-0.5">
                                    <div className="text-xs text-muted-foreground line-through">
                                      {formatCurrency(invoice.total_amount)}
                                    </div>
                                    <div className="text-primary font-bold">
                                      {formatCurrency(netTotal)}
                                    </div>
                                  </div>
                                ) : (
                                  formatCurrency(invoice.total_amount)
                                )}
                              </TableCell>
                              <TableCell>
                                {invoice.payment_status === "pending" ? (
                                  <span className="text-xs text-yellow-600 font-bold flex items-center gap-1">
                                    <AlertCircle className="h-3.5 w-3.5" /> غير محصل
                                  </span>
                                ) : (
                                  <span className="text-xs text-green-600 font-bold">مكتمل</span>
                                )}
                              </TableCell>
                              <TableCell className="text-center">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => setSelectedInvoice(invoice)}
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>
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
                    totalItems={filteredInvoices.length}
                    onPageChange={setCurrentPage}
                    onPageSizeChange={(newSize) => {
                      setPageSize(newSize);
                      setCurrentPage(1);
                    }}
                    itemLabel="فاتورة"
                  />
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="delayed">
          {/* Delayed Cash list */}
          <Card>
            <CardContent className="pt-6">
              {allUnpaidDelayed.length === 0 ? (
                <div className="flex h-32 items-center justify-center">
                  <div className="text-center">
                    <CheckCircle2 className="mx-auto h-12 w-12 text-green-500/50" />
                    <p className="mt-2 text-muted-foreground">
                      لا توجد فواتير كاش مؤجل مستحقة التحصيل حالياً
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  {/* Mobile Card Layout */}
                  <div className="grid gap-4 sm:hidden">
                    {allUnpaidDelayed.map((invoice) => {
                      const returnsSum =
                        invoice.returns?.reduce((s, r) => s + r.total_refund, 0) || 0;
                      const netTotal = Math.max(0, invoice.total_amount - returnsSum);

                      return (
                        <Card
                          key={invoice.id}
                          className="cursor-pointer hover:shadow-md transition-shadow"
                          onClick={() => setSelectedInvoice(invoice)}
                        >
                          <CardContent className="p-4 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-yellow-100 text-yellow-800 dark:bg-yellow-950/40 dark:text-yellow-300">
                                {formatInvoiceNumber(invoice.id)}
                              </span>
                              <Badge variant="outline" className="border-yellow-500 text-yellow-600">
                                كاش مؤجل
                              </Badge>
                            </div>

                            <div className="flex justify-between items-center">
                              <div className="space-y-0.5 text-right">
                                <span className="text-xs text-muted-foreground block">العميل</span>
                                <span className="font-semibold text-sm">
                                  {invoice.customer?.name || invoice.customer_name || "عميل نقدي"}
                                </span>
                              </div>
                              <div className="text-left space-y-0.5">
                                <span className="text-xs text-muted-foreground block">المبلغ المستحق</span>
                                <span className="font-bold text-yellow-600 text-sm">
                                  {formatCurrency(netTotal)}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center justify-between border-t pt-2 mt-2 text-xs text-muted-foreground">
                              <div>
                                {formatDate(invoice.created_at)} | {formatTime(invoice.created_at)}
                              </div>
                              <div
                                className="flex items-center gap-1"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8"
                                  onClick={() => setSelectedInvoice(invoice)}
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="text-green-600 border-green-200 hover:bg-green-50 dark:hover:bg-green-950/20 font-bold h-8"
                                  onClick={() => {
                                    setConfirmingDelayedInvoice(invoice);
                                    setDelayedPaymentMethod("cash");
                                  }}
                                  disabled={confirmPayment.isPending}
                                >
                                  تأكيد التحصيل
                                </Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>

                  {/* Desktop Table Layout */}
                  <div className="hidden sm:block overflow-x-auto rounded-lg border" dir="rtl">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-24">رقم الفاتورة</TableHead>
                          <TableHead>التاريخ والوقت</TableHead>
                          <TableHead>اسم المشتري</TableHead>
                          <TableHead>المبلغ المستحق</TableHead>
                          <TableHead className="text-center w-36">الإجراءات</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {allUnpaidDelayed.map((invoice) => {
                          const returnsSum =
                            invoice.returns?.reduce((s, r) => s + r.total_refund, 0) || 0;
                          const netTotal = Math.max(0, invoice.total_amount - returnsSum);

                          return (
                            <TableRow key={invoice.id}>
                              <TableCell className="font-mono font-semibold text-xs text-yellow-700 dark:text-yellow-400">
                                {formatInvoiceNumber(invoice.id)}
                              </TableCell>
                              <TableCell>
                                {formatDate(invoice.created_at)} - {formatTime(invoice.created_at)}
                              </TableCell>
                              <TableCell>
                                {invoice.customer?.name || invoice.customer_name || "عميل نقدي"}
                              </TableCell>
                              <TableCell className="font-bold text-yellow-600">
                                {netTotal !== invoice.total_amount ? (
                                  <div className="space-y-0.5 text-right">
                                    <div className="text-xs text-muted-foreground/60 line-through font-normal">
                                      {formatCurrency(invoice.total_amount)}
                                    </div>
                                    <div className="text-yellow-600 font-bold">
                                      {formatCurrency(netTotal)}
                                    </div>
                                  </div>
                                ) : (
                                  formatCurrency(invoice.total_amount)
                                )}
                              </TableCell>
                              <TableCell className="text-center flex justify-center gap-2">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => setSelectedInvoice(invoice)}
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="text-green-600 border-green-200 hover:bg-green-50 dark:hover:bg-green-950/20 font-bold"
                                  onClick={() => {
                                    setConfirmingDelayedInvoice(invoice);
                                    setDelayedPaymentMethod("cash");
                                  }}
                                  disabled={confirmPayment.isPending}
                                >
                                  <CheckCircle2 className="h-4 w-4 ml-1.5 inline-block text-green-600" />
                                  تأكيد التحصيل
                                </Button>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Invoice Detail Dialog */}
      <InvoiceDetailDialog
        invoice={selectedInvoice}
        onClose={() => setSelectedInvoice(null)}
      />

      {/* Delayed Cash Collection Modal with Payment Method */}
      <Dialog
        open={!!confirmingDelayedInvoice}
        onOpenChange={(open) => !open && setConfirmingDelayedInvoice(null)}
      >
        <DialogContent className="max-w-md p-6 text-right" dir="rtl">
          <DialogHeader className="text-right">
            <DialogTitle className="flex items-center gap-2 text-lg">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              <span>تأكيد تحصيل كاش مؤجل</span>
            </DialogTitle>
          </DialogHeader>

          {confirmingDelayedInvoice && (
            <div className="space-y-4 py-2">
              <div className="rounded-lg bg-muted/40 p-3.5 space-y-2 text-sm border">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">رقم الفاتورة:</span>
                  <span className="font-mono font-bold text-primary">
                    {formatInvoiceNumber(confirmingDelayedInvoice.id)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">اسم المشتري:</span>
                  <span className="font-semibold">
                    {confirmingDelayedInvoice.customer?.name ||
                      confirmingDelayedInvoice.customer_name ||
                      "عميل نقدي"}
                  </span>
                </div>
                <div className="flex justify-between border-t pt-2">
                  <span className="font-bold">المبلغ المستحق:</span>
                  <span className="font-bold text-base text-yellow-600">
                    {formatCurrency(
                      Math.max(
                        0,
                        confirmingDelayedInvoice.total_amount -
                          (confirmingDelayedInvoice.returns?.reduce(
                            (s, r) => s + r.total_refund,
                            0,
                          ) || 0),
                      ),
                    )}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-semibold text-muted-foreground block text-right">
                  اختر طريقة استلام المبلغ:
                </Label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setDelayedPaymentMethod("cash")}
                    className={cn(
                      "flex items-center justify-center gap-1.5 p-2.5 rounded-lg border text-sm font-medium transition-all cursor-pointer",
                      delayedPaymentMethod === "cash"
                        ? "border-primary bg-primary/10 text-primary shadow-xs ring-1 ring-primary font-bold"
                        : "border-input bg-background hover:bg-muted/60 text-muted-foreground",
                    )}
                  >
                    <Banknote className="h-4 w-4" />
                    <span>كاش</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDelayedPaymentMethod("wallet")}
                    className={cn(
                      "flex items-center justify-center gap-1.5 p-2.5 rounded-lg border text-sm font-medium transition-all cursor-pointer",
                      delayedPaymentMethod === "wallet"
                        ? "border-primary bg-primary/10 text-primary shadow-xs ring-1 ring-primary font-bold"
                        : "border-input bg-background hover:bg-muted/60 text-muted-foreground",
                    )}
                  >
                    <Wallet className="h-4 w-4" />
                    <span>محفظة</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDelayedPaymentMethod("instapay")}
                    className={cn(
                      "flex items-center justify-center gap-1.5 p-2.5 rounded-lg border text-sm font-medium transition-all cursor-pointer",
                      delayedPaymentMethod === "instapay"
                        ? "border-primary bg-primary/10 text-primary shadow-xs ring-1 ring-primary font-bold"
                        : "border-input bg-background hover:bg-muted/60 text-muted-foreground",
                    )}
                  >
                    <Smartphone className="h-4 w-4" />
                    <span>انستا باى</span>
                  </button>
                </div>
              </div>

              <DialogFooter className="flex-row gap-2 pt-2 sm:gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setConfirmingDelayedInvoice(null)}
                  disabled={confirmPayment.isPending}
                >
                  إلغاء
                </Button>
                <Button
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white font-bold"
                  disabled={confirmPayment.isPending}
                  onClick={() => {
                    if (!confirmingDelayedInvoice) return;
                    confirmPayment.mutate(
                      {
                        invoiceId: confirmingDelayedInvoice.id,
                        paymentMethod: delayedPaymentMethod,
                      },
                      {
                        onSuccess: () => {
                          setConfirmingDelayedInvoice(null);
                        },
                      },
                    );
                  }}
                >
                  {confirmPayment.isPending
                    ? "جاري التحصيل..."
                    : "تأكيد التحصيل"}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
