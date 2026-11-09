import { useState } from "react";
import { Clock, AlertTriangle, MessageCircle, Phone } from "lucide-react";
import { AR, formatCurrency, formatDate } from "@/lib/constants";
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
  const { data: overdueCustomers = [], isLoading } = useOverdueCustomers(
    parseInt(daysFilter),
  );

  const customersWithPhone = overdueCustomers.filter((c) => c.phone);
  const selectedCustomers =
    selectedIds.size > 0
      ? customersWithPhone.filter((c) => selectedIds.has(c.id))
      : customersWithPhone;

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(customersWithPhone.map((c) => c.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleSelectOne = (id: number, checked: boolean) => {
    const newSet = new Set(selectedIds);
    if (checked) {
      newSet.add(id);
    } else {
      newSet.delete(id);
    }
    setSelectedIds(newSet);
  };

  const handleBulkReminder = () => {
    if (selectedCustomers.length === 0) {
      toast.error("لا يوجد عملاء محددين لديهم أرقام هاتف");
      return;
    }

    // Open WhatsApp for each customer with a small delay
    selectedCustomers.forEach((customer, index) => {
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

    toast.success(`جاري فتح ${selectedCustomers.length} محادثة واتساب`);
    setSelectedIds(new Set());
  };

  const getSeverityBadge = (daysOverdue: number) => {
    if (daysOverdue >= 90) {
      return <Badge variant="destructive">متأخر جداً</Badge>;
    } else if (daysOverdue >= 60) {
      return (
        <Badge className="bg-warning text-warning-foreground hover:bg-warning/90">
          متأخر
        </Badge>
      );
    } else {
      return <Badge variant="secondary">تأخر بسيط</Badge>;
    }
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
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-warning/20">
            <AlertTriangle className="h-5 w-5 text-warning" />
          </div>
          <div>
            <CardTitle className="text-lg">العملاء المتأخرين</CardTitle>
            <p className="text-sm text-muted-foreground">
              {overdueCustomers.length} عميل • إجمالي الديون:{" "}
              <span className="font-semibold text-debt">
                {formatCurrency(totalOverdueDebt)}
              </span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-2 border-success text-success hover:bg-success/10"
            onClick={handleBulkReminder}
            disabled={customersWithPhone.length === 0}
          >
            <MessageCircle className="h-4 w-4" />
            {selectedIds.size > 0
              ? `إرسال تذكير (${selectedIds.size})`
              : "إرسال تذكير للكل"}
          </Button>
          <Select value={daysFilter} onValueChange={setDaysFilter}>
            <SelectTrigger className="w-40">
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
          <div className="overflow-x-auto" dir="rtl">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <Checkbox
                      checked={
                        selectedIds.size === customersWithPhone.length &&
                        customersWithPhone.length > 0
                      }
                      onCheckedChange={handleSelectAll}
                      disabled={customersWithPhone.length === 0}
                    />
                  </TableHead>
                  <TableHead>رقم العميل</TableHead>
                  <TableHead>العميل</TableHead>
                  <TableHead>رقم الهاتف</TableHead>
                  <TableHead>المبلغ المستحق</TableHead>
                  <TableHead>القسط الشهري</TableHead>
                  <TableHead>تاريخ آخر دفعة</TableHead>
                  <TableHead>الحالة</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {overdueCustomers.map((customer) => (
                  <TableRow
                    key={customer.id}
                    className="cursor-pointer hover:bg-warning/10"
                  >
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        checked={selectedIds.has(customer.id)}
                        onCheckedChange={(checked) =>
                          handleSelectOne(customer.id, !!checked)
                        }
                        disabled={!customer.phone}
                      />
                    </TableCell>
                    <TableCell
                      onClick={() => onCustomerClick(customer)}
                      className="font-mono font-semibold text-primary"
                    >
                      {customer.id}
                    </TableCell>
                    <TableCell onClick={() => onCustomerClick(customer)}>
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary text-sm font-bold">
                          {customer.name.charAt(0)}
                        </div>
                        <span className="font-medium">{customer.name}</span>
                      </div>
                    </TableCell>
                    <TableCell onClick={() => onCustomerClick(customer)}>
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
                    <TableCell onClick={() => onCustomerClick(customer)}>
                      <span className="font-bold text-debt">
                        {formatCurrency(customer.total_debt)}
                      </span>
                    </TableCell>
                    <TableCell onClick={() => onCustomerClick(customer)}>
                      {customer.total_debt > 0 &&
                      customer.monthly_installment > 0 ? (
                        <span className="font-semibold text-primary">
                          {formatCurrency(customer.monthly_installment)} / شهر
                        </span>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell onClick={() => onCustomerClick(customer)}>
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
                    <TableCell onClick={() => onCustomerClick(customer)}>
                      {getSeverityBadge(customer.days_overdue)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
