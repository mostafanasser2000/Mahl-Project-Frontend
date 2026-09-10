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
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AR, formatCurrency, formatDate, formatTime } from "@/lib/constants";
import {
  Eye,
  FileText,
  Calendar,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import {
  InvoiceDetailDialog,
  Invoice,
} from "@/components/invoices/InvoiceDetailDialog";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useConfirmDelayedPayment } from "@/hooks/useInvoices";

const ITEMS_PER_PAGE = 10;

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

export default function Invoices() {
  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState<PeriodType>("today");
  const [paymentFilter, setPaymentFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  const { start, end } = getDateRange(period);
  const confirmPayment = useConfirmDelayedPayment();

  // Load all invoices within period (standard hook invalidation will refetch)
  const { data: invoices = [], isLoading } = useQuery({
    queryKey: ["invoices-history", period],
    queryFn: async () => {
      const response = await api.get<Invoice[]>(
        `/invoices?start=${start.toISOString()}&end=${end.toISOString()}`,
      );
      return response;
    },
  });

  // Load all pending delayed cash invoices (no date limit, to make sure all unpaid ones show up)
  const { data: allUnpaidDelayed = [] } = useQuery({
    queryKey: ["invoices-delayed-unpaid"],
    queryFn: async () => {
      // Fetch all invoices, we will filter for pending cash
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
      const searchClean = search.startsWith("#")
        ? search.slice(1).trim()
        : search;
      const matchesSearch =
        customerName.toLowerCase().includes(search.toLowerCase()) ||
        invoiceId.includes(search.toLowerCase()) ||
        invoiceId.includes(searchClean.toLowerCase());

      // Payment type filter
      const matchesPayment =
        paymentFilter === "all" ||
        (paymentFilter === "cash" &&
          !invoice.is_credit &&
          invoice.payment_status === "paid") ||
        (paymentFilter === "delayed" &&
          !invoice.is_credit &&
          invoice.payment_status === "pending") ||
        (paymentFilter === "credit" && invoice.is_credit);

      return matchesSearch && matchesPayment;
    });
  }, [invoices, search, paymentFilter]);

  // Pagination
  const totalPages = Math.ceil(filteredInvoices.length / ITEMS_PER_PAGE);
  const paginatedInvoices = filteredInvoices.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE,
  );

  // Stats calculation
  const stats = useMemo(() => {
    const cashTotal = filteredInvoices
      .filter((i) => !i.is_credit && i.payment_status === "paid")
      .reduce((sum, i) => {
        const returnsSum =
          i.returns?.reduce((s, r) => s + r.total_refund, 0) || 0;
        return sum + Math.max(0, i.total_amount - returnsSum);
      }, 0);
    const creditTotal = filteredInvoices
      .filter((i) => i.is_credit)
      .reduce((sum, i) => {
        const returnsSum =
          i.returns?.reduce((s, r) => s + r.total_refund, 0) || 0;
        return sum + Math.max(0, i.total_amount - returnsSum);
      }, 0);
    const delayedCashTotal = filteredInvoices
      .filter((i) => !i.is_credit && i.payment_status === "pending")
      .reduce((sum, i) => {
        const returnsSum =
          i.returns?.reduce((s, r) => s + r.total_refund, 0) || 0;
        return sum + Math.max(0, i.total_amount - returnsSum);
      }, 0);

    const totalProfit = filteredInvoices.reduce((sum, inv) => {
      const invoiceProfit = inv.invoice_items.reduce((p, item) => {
        const returnedQty =
          inv.returns?.reduce((s, r) => {
            const match = r.items.find(
              (ri) => ri.product_id === item.product_id,
            );
            return s + (match ? match.quantity : 0);
          }, 0) || 0;
        const activeQty = Math.max(0, item.quantity - returnedQty);
        return p + (item.price - item.cost) * activeQty;
      }, 0);
      return sum + invoiceProfit;
    }, 0);

    return {
      count: filteredInvoices.length,
      cashTotal,
      creditTotal,
      delayedCashTotal,
      totalProfit,
    };
  }, [filteredInvoices]);

  return (
    <div className="space-y-6 text-right" dir="rtl">
      <PageHeader
        title="سجل الإيرادات"
        description="عرض وإدارة جميع الإيرادات (بيع نقدي، بيع آجل، كاش مؤجل، وإرجاع المبيعات)"
      />

      {/* Stats Cards */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground text-right">
              عدد الفواتير
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.count}</div>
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
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground text-right">
              مبيعات آجلة (أقساط)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {formatCurrency(stats.creditTotal)}
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="history" className="space-y-6" dir="rtl">
        <TabsList className="justify-start w-full border-b pb-0 bg-transparent rounded-none h-auto">
          <TabsTrigger
            value="history"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-2 font-bold text-sm"
          >
            سجل المبيعات والإيرادات
          </TabsTrigger>
          <TabsTrigger
            value="delayed"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-2 font-bold text-sm flex items-center gap-2"
          >
            <span>الكاش المؤجل المستحق</span>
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
                    <ToggleGroupItem value="today" aria-label="اليوم">
                      اليوم
                    </ToggleGroupItem>
                    <ToggleGroupItem value="week" aria-label="الأسبوع">
                      الأسبوع
                    </ToggleGroupItem>
                    <ToggleGroupItem value="month" aria-label="الشهر">
                      الشهر
                    </ToggleGroupItem>
                    <ToggleGroupItem value="year" aria-label="السنة">
                      السنة
                    </ToggleGroupItem>
                  </ToggleGroup>
                </div>

                <SearchInput
                  value={search}
                  onChange={setSearch}
                  placeholder="بحث باسم العميل أو رقم الفاتورة..."
                  className="w-full sm:w-64"
                />

                <Select value={paymentFilter} onValueChange={setPaymentFilter}>
                  <SelectTrigger className="w-full sm:w-44 text-right">
                    <SelectValue placeholder="نوع الدفع" />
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
                    <p className="mt-2 text-muted-foreground">لا توجد فواتير</p>
                  </div>
                </div>
              ) : (
                <>
                  {/* Mobile Card Layout */}
                  <div className="grid gap-4 sm:hidden">
                    {paginatedInvoices.map((invoice) => {
                      const returnsSum =
                        invoice.returns?.reduce(
                          (s, r) => s + r.total_refund,
                          0,
                        ) || 0;
                      const netTotal = Math.max(
                        0,
                        invoice.total_amount - returnsSum,
                      );

                      return (
                        <Card
                          key={invoice.id}
                          className="cursor-pointer hover:shadow-md transition-shadow"
                          onClick={() => setSelectedInvoice(invoice)}
                        >
                          <CardContent className="p-4 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-sm font-bold text-muted-foreground">
                                #{invoice.id}
                              </span>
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
                            </div>

                            <div className="flex justify-between items-center my-1">
                              <div className="space-y-0.5 text-right">
                                <span className="text-xs text-muted-foreground block">
                                  العميل
                                </span>
                                <span className="font-semibold text-sm">
                                  {invoice.customer?.name ||
                                    invoice.customer_name ||
                                    "عميل نقدي"}
                                </span>
                              </div>
                              <div className="text-left space-y-0.5">
                                <span className="text-xs text-muted-foreground block">
                                  المبلغ
                                </span>
                                <span className="font-bold text-sm">
                                  {netTotal !== invoice.total_amount ? (
                                    <span className="text-primary">
                                      {formatCurrency(netTotal)}
                                    </span>
                                  ) : (
                                    formatCurrency(invoice.total_amount)
                                  )}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center justify-between border-t pt-2 mt-2 text-xs text-muted-foreground">
                              <div>
                                {formatDate(invoice.created_at)} |{" "}
                                {formatTime(invoice.created_at)}
                              </div>
                              <div className="flex items-center gap-2">
                                {invoice.payment_status === "pending" ? (
                                  <span className="text-yellow-600 font-bold flex items-center gap-1">
                                    <AlertCircle className="h-3 w-3" /> غير محصل
                                  </span>
                                ) : (
                                  <span className="text-green-600 font-bold">
                                    مكتمل
                                  </span>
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
                  <div
                    className="hidden sm:block overflow-x-auto rounded-lg border"
                    dir="rtl"
                  >
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-24">رقم الفاتورة</TableHead>
                          <TableHead>التاريخ</TableHead>
                          <TableHead>الوقت</TableHead>
                          <TableHead>العميل</TableHead>
                          <TableHead>نوع الدفع</TableHead>
                          <TableHead>المبلغ</TableHead>
                          <TableHead>الحالة</TableHead>
                          <TableHead className="text-center w-16">
                            عرض
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {paginatedInvoices.map((invoice) => {
                          const returnsSum =
                            invoice.returns?.reduce(
                              (s, r) => s + r.total_refund,
                              0,
                            ) || 0;
                          const netTotal = Math.max(
                            0,
                            invoice.total_amount - returnsSum,
                          );

                          return (
                            <TableRow key={invoice.id}>
                              <TableCell className="font-mono">
                                #{invoice.id}
                              </TableCell>
                              <TableCell>
                                {formatDate(invoice.created_at)}
                              </TableCell>
                              <TableCell>
                                {formatTime(invoice.created_at)}
                              </TableCell>
                              <TableCell>
                                {invoice.customer?.name ||
                                  invoice.customer_name ||
                                  "عميل نقدي"}
                              </TableCell>
                              <TableCell>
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
                                    <AlertCircle className="h-3.5 w-3.5" /> غير
                                    محصل
                                  </span>
                                ) : (
                                  <span className="text-xs text-green-600 font-bold">
                                    مكتمل
                                  </span>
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
                  {totalPages > 1 && (
                    <div className="mt-4 flex justify-center">
                      <Pagination>
                        <PaginationContent>
                          <PaginationItem>
                            <PaginationPrevious
                              onClick={() =>
                                setCurrentPage((p) => Math.max(1, p - 1))
                              }
                              className={
                                currentPage === 1
                                  ? "pointer-events-none opacity-50"
                                  : "cursor-pointer"
                              }
                            />
                          </PaginationItem>
                          {Array.from(
                            { length: totalPages },
                            (_, i) => i + 1,
                          ).map((page) => (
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
                                setCurrentPage((p) =>
                                  Math.min(totalPages, p + 1),
                                )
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
                        invoice.returns?.reduce(
                          (s, r) => s + r.total_refund,
                          0,
                        ) || 0;
                      const netTotal = Math.max(
                        0,
                        invoice.total_amount - returnsSum,
                      );

                      return (
                        <Card
                          key={invoice.id}
                          className="cursor-pointer hover:shadow-md transition-shadow"
                          onClick={() => setSelectedInvoice(invoice)}
                        >
                          <CardContent className="p-4 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-sm font-bold text-muted-foreground">
                                #{invoice.id}
                              </span>
                              <Badge
                                variant="outline"
                                className="border-yellow-500 text-yellow-600"
                              >
                                كاش مؤجل
                              </Badge>
                            </div>

                            <div className="flex justify-between items-center">
                              <div className="space-y-0.5 text-right">
                                <span className="text-xs text-muted-foreground block">
                                  العميل
                                </span>
                                <span className="font-semibold text-sm">
                                  {invoice.customer?.name ||
                                    invoice.customer_name ||
                                    "عميل نقدي"}
                                </span>
                              </div>
                              <div className="text-left space-y-0.5">
                                <span className="text-xs text-muted-foreground block">
                                  المبلغ المستحق
                                </span>
                                <span className="font-bold text-yellow-600 text-sm">
                                  {formatCurrency(netTotal)}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center justify-between border-t pt-2 mt-2 text-xs text-muted-foreground">
                              <div>
                                {formatDate(invoice.created_at)} |{" "}
                                {formatTime(invoice.created_at)}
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
                                  onClick={() =>
                                    confirmPayment.mutate(invoice.id)
                                  }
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
                  <div
                    className="hidden sm:block overflow-x-auto rounded-lg border"
                    dir="rtl"
                  >
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-24">رقم الفاتورة</TableHead>
                          <TableHead>التاريخ والوقت</TableHead>
                          <TableHead>اسم المشتري</TableHead>
                          <TableHead>المبلغ المستحق</TableHead>
                          <TableHead className="text-center w-36">
                            الإجراءات
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {allUnpaidDelayed.map((invoice) => {
                          const returnsSum =
                            invoice.returns?.reduce(
                              (s, r) => s + r.total_refund,
                              0,
                            ) || 0;
                          const netTotal = Math.max(
                            0,
                            invoice.total_amount - returnsSum,
                          );

                          return (
                            <TableRow key={invoice.id}>
                              <TableCell className="font-mono">
                                #{invoice.id}
                              </TableCell>
                              <TableCell>
                                {formatDate(invoice.created_at)} -{" "}
                                {formatTime(invoice.created_at)}
                              </TableCell>
                              <TableCell>
                                {invoice.customer?.name ||
                                  invoice.customer_name ||
                                  "عميل نقدي"}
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
                                  onClick={() =>
                                    confirmPayment.mutate(invoice.id)
                                  }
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
    </div>
  );
}
