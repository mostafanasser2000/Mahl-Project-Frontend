import { useState } from "react";
import { Clock, AlertTriangle, MessageCircle, Phone, ExternalLink } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/constants";
import { cn } from "@/lib/utils";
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
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TablePagination } from "@/components/shared/TablePagination";
import {
  useOverdueCustomers,
  OverdueCustomer,
} from "@/hooks/useOverdueCustomers";
import { toast } from "sonner";

interface OverdueCustomersSectionProps {
  onCustomerClick: (customer: OverdueCustomer) => void;
}

export function OverdueCustomersSection({
  onCustomerClick,
}: OverdueCustomersSectionProps) {
  const [daysFilter, setDaysFilter] = useState<string>("30");
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const { data: overdueCustomers = [], isLoading } = useOverdueCustomers(
    parseInt(daysFilter),
  );

  // Pagination calculations
  const totalPages = Math.max(1, Math.ceil(overdueCustomers.length / pageSize));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const paginatedOverdueCustomers = overdueCustomers.slice(
    (safeCurrentPage - 1) * pageSize,
    safeCurrentPage * pageSize,
  );

  const isAllSelected =
    overdueCustomers.length > 0 &&
    selectedIds.size === overdueCustomers.length;
  const isSomeSelected =
    selectedIds.size > 0 && selectedIds.size < overdueCustomers.length;

  const handleSelectAll = (checked: boolean | "indeterminate") => {
    if (checked === true) {
      setSelectedIds(new Set(overdueCustomers.map((c) => c.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleToggleRow = (id: number) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedIds(newSet);
  };

  const handleBulkReminder = () => {
    const selectedCustomers =
      selectedIds.size > 0
        ? overdueCustomers.filter((c) => selectedIds.has(c.id))
        : overdueCustomers;

    const customersToSend = selectedCustomers.filter((c) => !!c.phone);

    if (customersToSend.length === 0) {
      toast.error("لا يوجد عملاء محددين لديهم أرقام هواتف مسجلة");
      return;
    }

    if (selectedCustomers.length > customersToSend.length) {
      toast.info(
        `تم استبعاد ${selectedCustomers.length - customersToSend.length} عميل لعدم وجود رقم هاتف مسجل`,
      );
    }

    // Open WhatsApp for each customer with a small delay
    customersToSend.forEach((customer, index) => {
      setTimeout(() => {
        const phone = customer.phone!.startsWith("0")
          ? `20${customer.phone!.slice(1)}`
          : customer.phone;

        const message = encodeURIComponent(
          `مرحباً ${customer.name}،\n\nنود تذكيركم بأن لديكم مبلغ مستحق قدره ${formatCurrency(customer.total_debt)}.\n\nنرجو التواصل معنا لتسوية الحساب.\n\nشكراً لكم.`,
        );

        window.open(`https://wa.me/${phone}?text=${message}`, "_blank");
      }, index * 500); // 500ms delay between each
    });

    toast.success(`جاري فتح ${customersToSend.length} محادثة واتساب`);
    setSelectedIds(new Set());
  };

  const totalOverdueDebt = overdueCustomers.reduce(
    (sum, c) => sum + c.total_debt,
    0,
  );

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-warning/30 bg-warning/5">
      <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4">
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-warning/20">
            <AlertTriangle className="h-5 w-5 text-warning" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <CardTitle className="text-lg">العملاء المتأخرين</CardTitle>
              {selectedIds.size > 0 && (
                <Badge variant="outline" className="border-primary text-primary gap-1">
                  تم تحديد: {selectedIds.size}
                  <button
                    type="button"
                    onClick={() => setSelectedIds(new Set())}
                    className="mr-1 text-xs hover:text-destructive font-bold"
                    title="إلغاء التحديد"
                  >
                    ✕
                  </button>
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              {overdueCustomers.length} عميل • إجمالي الديون:{" "}
              <span className="font-semibold text-debt">
                {formatCurrency(totalOverdueDebt)}
              </span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            className="gap-2 border-success text-success hover:bg-success/10"
            onClick={handleBulkReminder}
            disabled={overdueCustomers.length === 0}
          >
            <MessageCircle className="h-4 w-4" />
            {selectedIds.size > 0
              ? `إرسال تذكير (${selectedIds.size})`
              : "إرسال تذكير للكل"}
          </Button>
          <Select
            value={daysFilter}
            onValueChange={(val) => {
              setDaysFilter(val);
              setCurrentPage(1);
            }}
          >
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="30">أكثر من 30 يوم</SelectItem>
              <SelectItem value="60">أكثر من 60 يوم</SelectItem>
              <SelectItem value="90">أكثر من 90 يوم</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        {overdueCustomers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <Clock className="h-10 w-10 text-muted-foreground opacity-40" />
            <p className="mt-2 text-sm text-muted-foreground">
              لا يوجد عملاء متأخرين عن السداد
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="overflow-x-auto rounded-lg border bg-background" dir="rtl">
              <Table>
                <TableHeader>
                  <TableRow>
                    {/* Merged Checkbox and Customer ID column */}
                    <TableHead className="w-28">
                      <div className="flex items-center gap-2">
                        <Checkbox
                          checked={isAllSelected ? true : isSomeSelected ? "indeterminate" : false}
                          onCheckedChange={handleSelectAll}
                          aria-label="تحديد الكل"
                        />
                        <span>رقم العميل</span>
                      </div>
                    </TableHead>
                    <TableHead>العميل</TableHead>
                    <TableHead>رقم الهاتف</TableHead>
                    <TableHead>المبلغ المستحق</TableHead>
                    <TableHead>القسط الشهري</TableHead>
                    <TableHead>تاريخ آخر دفعة</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedOverdueCustomers.map((customer) => {
                    const isSelected = selectedIds.has(customer.id);
                    return (
                      <TableRow
                        key={customer.id}
                        className={cn(
                          "cursor-pointer transition-colors",
                          isSelected
                            ? "bg-primary/10 hover:bg-primary/15"
                            : "hover:bg-muted/50",
                        )}
                        onClick={() => handleToggleRow(customer.id)}
                      >
                        {/* Merged Checkbox and Customer ID Cell */}
                        <TableCell onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center gap-2.5">
                            <Checkbox
                              checked={isSelected}
                              onCheckedChange={() => handleToggleRow(customer.id)}
                              aria-label={`تحديد العميل ${customer.id}`}
                            />
                            <span className="font-mono font-semibold text-primary">
                              {customer.id}
                            </span>
                          </div>
                        </TableCell>

                        {/* Customer Name with click to open details */}
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary text-sm font-bold flex-shrink-0">
                              {customer.name.charAt(0)}
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onCustomerClick(customer);
                              }}
                              className="font-medium text-foreground hover:text-primary hover:underline text-right transition-colors inline-flex items-center gap-1.5"
                              title="عرض تفاصيل العميل"
                            >
                              <span>{customer.name}</span>
                              <ExternalLink className="h-3 w-3 text-muted-foreground opacity-60" />
                            </button>
                          </div>
                        </TableCell>

                        {/* Phone */}
                        <TableCell>
                          {customer.phone ? (
                            <span
                              dir="ltr"
                              className="inline-flex items-center gap-1 text-sm"
                            >
                              <Phone className="h-3 w-3" />
                              {customer.phone}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>

                        {/* Total Debt */}
                        <TableCell>
                          <span className="font-bold text-debt">
                            {formatCurrency(customer.total_debt)}
                          </span>
                        </TableCell>

                        {/* Monthly Installment */}
                        <TableCell>
                          {customer.total_debt > 0 &&
                          customer.monthly_installment > 0 ? (
                            <span className="font-semibold text-primary">
                              {formatCurrency(customer.monthly_installment)} / شهر
                            </span>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>

                        {/* Last Payment Date */}
                        <TableCell>
                          {customer.last_payment_date ? (
                            <span className="font-medium text-foreground">
                              {formatDate(customer.last_payment_date)}
                            </span>
                          ) : (
                            <span className="text-muted-foreground text-sm">
                              لا توجد دفعات سابقة
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Pagination for Overdue Customers */}
            <TablePagination
              currentPage={safeCurrentPage}
              totalPages={totalPages}
              pageSize={pageSize}
              totalItems={overdueCustomers.length}
              onPageChange={setCurrentPage}
              onPageSizeChange={(newSize) => {
                setPageSize(newSize);
                setCurrentPage(1);
              }}
              itemLabel="عميل متأخر"
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
