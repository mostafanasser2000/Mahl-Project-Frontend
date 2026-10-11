import { useState, useMemo } from "react";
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
import { TablePagination } from "@/components/shared/TablePagination";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  AR,
  formatCurrency,
  formatDate,
  formatTime,
  formatInvoiceNumber,
  formatReceiptNumber,
} from "@/lib/constants";
import {
  DollarSign,
  Calendar,
  Banknote,
  Wallet,
  Smartphone,
  Eye,
  FileText,
  ArrowUpRight,
  Receipt,
  Layers,
} from "lucide-react";
import { useRevenue, RevenueItem, PeriodType } from "@/hooks/useRevenue";
import { cn } from "@/lib/utils";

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

export default function Revenue() {
  const [period, setPeriod] = useState<PeriodType>("today");
  const [search, setSearch] = useState("");
  const [methodFilter, setMethodFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedItem, setSelectedItem] = useState<RevenueItem | null>(null);

  const { data, isLoading } = useRevenue(period);
  const items = data?.items || [];
  const summary = data?.summary || {
    total_collected: 0,
    by_method: { cash: 0, wallet: 0, instapay: 0 },
    by_category: { cash_sale: 0, installment: 0, down_payment: 0 },
    total_count: 0,
  };

  // Filter items
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      // Search filter
      const searchClean = search.startsWith("#") ? search.slice(1).trim() : search;
      const invoiceCode = formatInvoiceNumber(item.raw_id);
      const receiptCode = formatReceiptNumber(item.raw_id);
      const itemCode = item.source === "invoice" ? invoiceCode : receiptCode;
      const customerName = String(item.customer_name || "");
      const note = String(item.note || "");
      const refId = String(item.reference_id || "");

      const matchesSearch =
        customerName.toLowerCase().includes(search.toLowerCase()) ||
        String(item.raw_id).includes(search.toLowerCase()) ||
        String(item.raw_id).includes(searchClean.toLowerCase()) ||
        itemCode.toLowerCase().includes(search.toLowerCase()) ||
        refId.toLowerCase().includes(searchClean.toLowerCase()) ||
        note.toLowerCase().includes(search.toLowerCase());

      if (!matchesSearch) return false;

      // Method filter
      if (methodFilter !== "all" && item.payment_method !== methodFilter) {
        return false;
      }

      // Category filter
      if (categoryFilter !== "all" && item.category !== categoryFilter) {
        return false;
      }

      return true;
    });
  }, [items, search, methodFilter, categoryFilter]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const paginatedItems = filteredItems.slice(
    (safeCurrentPage - 1) * pageSize,
    safeCurrentPage * pageSize,
  );

  const cashCollected = summary.by_method?.cash ?? 0;
  const walletCollected = summary.by_method?.wallet ?? 0;
  const instapayCollected = summary.by_method?.instapay ?? 0;
  const installmentCollected = summary.by_category?.installment ?? 0;
  const downPaymentCollected = summary.by_category?.down_payment ?? 0;

  return (
    <div className="space-y-6 text-right" dir="rtl">
      <PageHeader
        title="سجل الإيرادات والمقبوضات"
        description="سجل المبالغ النقدية والمقبوضات الفعلية من العملاء (سداد أقساط، مبيعات نقدية، دفعات مقدمة، وتحصيل كاش مؤجل)"
      />

      {/* Stats Cards */}
      <div className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
        <Card className="border-emerald-200/60 bg-emerald-50/20 dark:bg-emerald-950/10">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground text-right flex items-center justify-between">
              <span>إجمالي المقبوضات</span>
              <DollarSign className="h-4 w-4 text-emerald-600" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">
              {formatCurrency(summary.total_collected ?? 0)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {summary.total_count ?? 0} عملية تحصيل
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground text-right flex items-center justify-between">
              <span>محصل كاش</span>
              <Banknote className="h-4 w-4 text-emerald-600" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(cashCollected)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">نقداً بالدرج</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground text-right flex items-center justify-between">
              <span>محافظ إلكترونية</span>
              <Wallet className="h-4 w-4 text-purple-600" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">
              {formatCurrency(walletCollected)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">فودافون / محافظ</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground text-right flex items-center justify-between">
              <span>انستا باي</span>
              <Smartphone className="h-4 w-4 text-pink-600" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pink-600">
              {formatCurrency(instapayCollected)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">تحويل بنكي لحظي</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground text-right flex items-center justify-between">
              <span>أقساط محصلة</span>
              <ArrowUpRight className="h-4 w-4 text-blue-600" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {formatCurrency(installmentCollected + downPaymentCollected)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              أقساط ({formatCurrency(installmentCollected)}) + مقدم ({formatCurrency(downPaymentCollected)})
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Controls */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap items-center gap-3">
            {/* Period Selector */}
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <ToggleGroup
                type="single"
                value={period}
                onValueChange={(val) => {
                  if (val) {
                    setPeriod(val as PeriodType);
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

            {/* Search Input */}
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="بحث بالعميل أو رقم الإيصال أو الملاحظات..."
              className="w-full sm:w-64"
            />

            {/* Method Filter */}
            <Select value={methodFilter} onValueChange={(v) => { setMethodFilter(v); setCurrentPage(1); }}>
              <SelectTrigger className="w-full sm:w-40 text-right">
                <SelectValue placeholder="طريقة الدفع" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل طرق الدفع</SelectItem>
                <SelectItem value="cash">كاش (نقداً)</SelectItem>
                <SelectItem value="wallet">محفظة إلكترونية</SelectItem>
                <SelectItem value="instapay">انستا باي</SelectItem>
              </SelectContent>
            </Select>

            {/* Category Filter */}
            <Select value={categoryFilter} onValueChange={(v) => { setCategoryFilter(v); setCurrentPage(1); }}>
              <SelectTrigger className="w-full sm:w-44 text-right">
                <SelectValue placeholder="نوع الإيراد" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل الإيرادات</SelectItem>
                <SelectItem value="cash_sale">مبيعات نقدية</SelectItem>
                <SelectItem value="installment">سداد أقساط</SelectItem>
                <SelectItem value="down_payment">دفعات مقدمة</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Revenue Items Table & Cards */}
      <Card>
        <CardContent className="pt-6">
          {isLoading ? (
            <div className="flex h-32 items-center justify-center">
              <p className="text-muted-foreground">{AR.common.loading}</p>
            </div>
          ) : paginatedItems.length === 0 ? (
            <div className="flex h-32 items-center justify-center">
              <div className="text-center">
                <Receipt className="mx-auto h-12 w-12 text-muted-foreground/50" />
                <p className="mt-2 text-muted-foreground">
                  لا توجد مقبوضات مسجلة في هذه الفترة
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Mobile Card Layout */}
              <div className="grid gap-3 sm:hidden">
                {paginatedItems.map((item) => (
                  <Card
                    key={item.id}
                    className="cursor-pointer hover:shadow-md transition-shadow"
                    onClick={() => setSelectedItem(item)}
                  >
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-muted/80 text-foreground">
                          {item.source === "invoice" ? formatInvoiceNumber(item.raw_id) : formatReceiptNumber(item.raw_id)}
                        </span>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <Badge
                            variant={item.category === "cash_sale" ? "default" : "secondary"}
                            className={
                              item.category === "installment"
                                ? "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 font-medium"
                                : item.category === "down_payment"
                                  ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 font-medium"
                                  : ""
                            }
                          >
                            {item.category_label}
                          </Badge>
                          <Badge
                            variant="outline"
                            className={cn("text-xs font-normal", getPaymentMethodBadgeClass(item.payment_method))}
                          >
                            {getPaymentMethodLabel(item.payment_method)}
                          </Badge>
                        </div>
                      </div>

                      <div className="flex justify-between items-center my-1">
                        <div className="space-y-0.5 text-right">
                          <span className="text-xs text-muted-foreground block">العميل</span>
                          <span className="font-semibold text-sm">{item.customer_name}</span>
                        </div>
                        <div className="text-left space-y-0.5">
                          <span className="text-xs text-muted-foreground block">المبلغ المحصل</span>
                          <span className="font-bold text-base text-emerald-600">
                            +{formatCurrency(item.amount)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-t pt-2 mt-2 text-xs text-muted-foreground">
                        <div>
                          {formatDate(item.created_at)} | {formatTime(item.created_at)}
                        </div>
                        <div className="flex items-center gap-2">
                          {item.user_name && <span>بواسطة: {item.user_name}</span>}
                          <Button variant="ghost" size="icon" className="h-7 w-7">
                            <Eye className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Desktop Table Layout */}
              <div className="hidden sm:block overflow-x-auto rounded-lg border" dir="rtl">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-28">كود المعاملة</TableHead>
                      <TableHead>التاريخ</TableHead>
                      <TableHead>الوقت</TableHead>
                      <TableHead>العميل</TableHead>
                      <TableHead>بيان الإيراد</TableHead>
                      <TableHead>طريقة الدفع</TableHead>
                      <TableHead>المبلغ المحصل</TableHead>
                      <TableHead>المسجل بواسطة</TableHead>
                      <TableHead className="text-center w-16">عرض</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedItems.map((item) => (
                      <TableRow key={item.id} className="hover:bg-muted/40">
                        <TableCell className="font-mono font-semibold text-xs">
                          {item.source === "invoice" ? (
                            <span className="text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                              {formatInvoiceNumber(item.raw_id)}
                            </span>
                          ) : (
                            <span className="text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-800">
                              {formatReceiptNumber(item.raw_id)}
                            </span>
                          )}
                        </TableCell>
                        <TableCell>{formatDate(item.created_at)}</TableCell>
                        <TableCell>{formatTime(item.created_at)}</TableCell>
                        <TableCell className="font-medium">{item.customer_name}</TableCell>
                        <TableCell>
                          <Badge
                            variant={item.category === "cash_sale" ? "default" : "secondary"}
                            className={
                              item.category === "installment"
                                ? "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 font-medium"
                                : item.category === "down_payment"
                                  ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 font-medium"
                                  : ""
                            }
                          >
                            {item.category_label}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={cn("text-xs font-normal", getPaymentMethodBadgeClass(item.payment_method))}
                          >
                            {getPaymentMethodLabel(item.payment_method)}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-bold text-emerald-600">
                          +{formatCurrency(item.amount)}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {item.user_name || "—"}
                        </TableCell>
                        <TableCell className="text-center">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setSelectedItem(item)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              <TablePagination
                currentPage={safeCurrentPage}
                totalPages={totalPages}
                pageSize={pageSize}
                totalItems={filteredItems.length}
                onPageChange={setCurrentPage}
                onPageSizeChange={(newSize) => {
                  setPageSize(newSize);
                  setCurrentPage(1);
                }}
                itemLabel="حركة تحصيل"
              />
            </>
          )}
        </CardContent>
      </Card>

      {/* Item Detail Dialog */}
      <Dialog open={!!selectedItem} onOpenChange={() => setSelectedItem(null)}>
        <DialogContent className="max-w-md p-6 text-right" dir="rtl">
          <DialogHeader className="text-right">
            <DialogTitle className="flex items-center gap-2 text-lg">
              <Receipt className="h-5 w-5 text-emerald-600" />
              <span>تفاصيل حركة الإيراد والتحصيل</span>
            </DialogTitle>
          </DialogHeader>

          {selectedItem && (
            <div className="space-y-4 py-2">
              <div className="rounded-lg bg-muted/40 p-4 space-y-2.5 text-sm border">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">كود المعاملة:</span>
                  <span className="font-mono font-bold text-primary">
                    {selectedItem.source === "invoice"
                      ? formatInvoiceNumber(selectedItem.raw_id)
                      : formatReceiptNumber(selectedItem.raw_id)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">اسم العميل:</span>
                  <span className="font-semibold">{selectedItem.customer_name}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">بيان الإيراد:</span>
                  <Badge variant="secondary" className="font-semibold">
                    {selectedItem.category_label}
                  </Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">طريقة الدفع:</span>
                  <Badge
                    variant="outline"
                    className={cn("font-medium", getPaymentMethodBadgeClass(selectedItem.payment_method))}
                  >
                    {getPaymentMethodLabel(selectedItem.payment_method)}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">التاريخ والوقت:</span>
                  <span>{formatDate(selectedItem.created_at)} - {formatTime(selectedItem.created_at)}</span>
                </div>
                {selectedItem.user_name && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">تم التسجيل بواسطة:</span>
                    <span>{selectedItem.user_name}</span>
                  </div>
                )}
                {selectedItem.note && (
                  <div className="flex justify-between border-t pt-2">
                    <span className="text-muted-foreground">ملاحظات / بيان:</span>
                    <span>{selectedItem.note}</span>
                  </div>
                )}
                <div className="flex justify-between border-t pt-2 text-base font-bold">
                  <span>المبلغ المحصل:</span>
                  <span className="text-emerald-600">
                    +{formatCurrency(selectedItem.amount)}
                  </span>
                </div>
              </div>

              <DialogFooter>
                <Button className="w-full" onClick={() => setSelectedItem(null)}>
                  إغلاق
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
