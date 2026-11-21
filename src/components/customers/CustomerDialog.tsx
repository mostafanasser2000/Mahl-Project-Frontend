import { useState, useEffect } from "react";
import { AR, formatCurrency } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Customer, CreateCustomerData } from "@/hooks/useCustomers";

interface CustomerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer?: Customer | null;
  onSave: (data: CreateCustomerData & { total_debt?: number }) => void;
  isLoading?: boolean;
}

export function CustomerDialog({
  open,
  onOpenChange,
  customer,
  onSave,
  isLoading,
}: CustomerDialogProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [totalDebt, setTotalDebt] = useState<string>("0");
  const [monthlyInstallment, setMonthlyInstallment] = useState<string>("0");
  const [ledgerType, setLedgerType] = useState<string>("الجديد");
  const [ledgerPage, setLedgerPage] = useState<string>("");

  useEffect(() => {
    if (customer) {
      setName(customer.name);
      setPhone(customer.phone || "");
      setTotalDebt(customer.total_debt.toString());
      setMonthlyInstallment(customer.monthly_installment?.toString() || "0");
      setLedgerType(customer.ledger_type || "الجديد");
      setLedgerPage(customer.ledger_page || "");
    } else {
      setName("");
      setPhone("");
      setTotalDebt("0");
      setMonthlyInstallment("0");
      setLedgerType("الجديد");
      setLedgerPage("");
    }
  }, [customer, open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    onSave({
      name: name.trim(),
      phone: phone.trim() || undefined,
      total_debt: parseFloat(totalDebt) || 0,
      monthly_installment: parseFloat(monthlyInstallment) || 0,
      ledger_type: ledgerType || "الجديد",
      ledger_page: ledgerPage.trim() || undefined,
    });
  };

  const isEdit = !!customer;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "تعديل بيانات العميل" : AR.customers.addCustomer}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">اسم العميل *</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="أدخل اسم العميل"
              required
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">رقم الهاتف</Label>
            <Input
              id="phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="05xxxxxxxx"
              dir="ltr"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="ledgerType">نوع الدفتر</Label>
              <Select value={ledgerType} onValueChange={setLedgerType}>
                <SelectTrigger id="ledgerType">
                  <SelectValue placeholder="اختر نوع الدفتر" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="الجديد">الجديد (الافتراضي)</SelectItem>
                  <SelectItem value="القديم">القديم</SelectItem>
                  <SelectItem value="الكبير">الكبير</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="ledgerPage">رقم الصفحة بالدفتر</Label>
              <Input
                id="ledgerPage"
                value={ledgerPage}
                onChange={(e) => setLedgerPage(e.target.value)}
                placeholder="مثلاً: 45"
                dir="auto"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="totalDebt">الدين الحالي</Label>
            <Input
              id="totalDebt"
              type="number"
              min="0"
              step="0.01"
              value={totalDebt}
              onChange={(e) => setTotalDebt(e.target.value)}
              placeholder="0"
              dir="ltr"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="monthlyInstallment">
              القسط الشهري المحدد (جنيه)
            </Label>
            <Input
              id="monthlyInstallment"
              type="number"
              min="0"
              step="0.01"
              value={monthlyInstallment}
              onChange={(e) => setMonthlyInstallment(e.target.value)}
              placeholder="0"
              dir="ltr"
            />
          </div>

          <DialogFooter className="gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              إلغاء
            </Button>
            <Button type="submit" disabled={isLoading || !name.trim()}>
              {isLoading ? "جاري الحفظ..." : isEdit ? "تحديث" : "إضافة"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
