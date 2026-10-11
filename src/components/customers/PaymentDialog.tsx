import { useState, useEffect } from "react";
import { AR, formatCurrency } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { CustomerSearchSelect } from "@/components/customers/CustomerSearchSelect";
import { Customer, useAddPayment, PaymentMethod } from "@/hooks/useCustomers";
import { Loader2, Banknote, Wallet, Smartphone } from "lucide-react";
import { cn } from "@/lib/utils";

interface PaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer?: Customer | null;
  customers?: Customer[];
  onSave?: (amount: number, note?: string, paymentMethod?: PaymentMethod | string) => void;
  isLoading?: boolean;
}

export function PaymentDialog({
  open,
  onOpenChange,
  customer: initialCustomer,
  customers,
  onSave,
  isLoading: externalLoading,
}: PaymentDialogProps) {
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(
    initialCustomer?.id ? String(initialCustomer.id) : ""
  );

  // Sync selection and reset inputs when dialog opens
  useEffect(() => {
    if (open) {
      setAmount("");
      setNote("");
      setPaymentMethod("cash");
      if (initialCustomer?.id) {
        setSelectedCustomerId(String(initialCustomer.id));
      } else if (customers && customers.length > 0) {
        setSelectedCustomerId(String(customers[0].id));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const addPayment = useAddPayment();

  // Get the selected customer
  const customer = customers
    ? customers.find((c) => String(c.id) === selectedCustomerId)
    : initialCustomer;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0 || !customer) return;

    if (onSave) {
      onSave(numAmount, note.trim() || undefined, paymentMethod);
    } else {
      await addPayment.mutateAsync({
        customerId: customer.id,
        amount: numAmount,
        note: note.trim() || undefined,
        paymentMethod,
      });
      onOpenChange(false);
    }
    
    setAmount("");
    setNote("");
    setPaymentMethod("cash");
  };

  const maxPayment = customer?.total_debt || 0;
  const numAmount = parseFloat(amount) || 0;
  const isOverpaying = numAmount > maxPayment && maxPayment > 0;
  const isLoading = externalLoading || addPayment.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{AR.customers.addPayment}</DialogTitle>
        </DialogHeader>

        {/* Searchable Customer Selector (if multiple customers provided) */}
        {customers && customers.length > 0 && (
          <div className="space-y-2">
            <Label>اختر العميل</Label>
            <CustomerSearchSelect
              customers={customers}
              value={selectedCustomerId}
              onValueChange={setSelectedCustomerId}
              placeholder="ابحث بالاسم أو رقم الهاتف أو رقم العميل..."
            />
          </div>
        )}

        {customer && (
          <div className="rounded-lg bg-muted p-3 text-sm">
            <p className="font-medium">{customer.name}</p>
            <p className="text-muted-foreground mt-1">
              {AR.customers.currentDebt}:{" "}
              <span className="font-bold text-debt">
                {formatCurrency(customer.total_debt)}
              </span>
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="amount">مبلغ الدفعة *</Label>
            <Input
              id="amount"
              type="number"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              dir="ltr"
              required
              autoFocus
            />
            {isOverpaying && (
              <p className="text-xs text-warning">
                المبلغ أكبر من الدين الحالي
              </p>
            )}
          </div>

          {/* Payment Method */}
          <div className="space-y-2">
            <Label>طريقة الدفع *</Label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setPaymentMethod("cash")}
                className={cn(
                  "flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-lg border text-sm font-medium transition-all cursor-pointer",
                  paymentMethod === "cash"
                    ? "border-primary bg-primary/10 text-primary shadow-xs ring-1 ring-primary"
                    : "border-input bg-background hover:bg-muted/60 text-muted-foreground",
                )}
              >
                <Banknote className="h-4 w-4" />
                <span>كاش</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod("wallet")}
                className={cn(
                  "flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-lg border text-sm font-medium transition-all cursor-pointer",
                  paymentMethod === "wallet"
                    ? "border-primary bg-primary/10 text-primary shadow-xs ring-1 ring-primary"
                    : "border-input bg-background hover:bg-muted/60 text-muted-foreground",
                )}
              >
                <Wallet className="h-4 w-4" />
                <span>محفظة</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod("instapay")}
                className={cn(
                  "flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-lg border text-sm font-medium transition-all cursor-pointer",
                  paymentMethod === "instapay"
                    ? "border-primary bg-primary/10 text-primary shadow-xs ring-1 ring-primary"
                    : "border-input bg-background hover:bg-muted/60 text-muted-foreground",
                )}
              >
                <Smartphone className="h-4 w-4" />
                <span>انستا باى</span>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="note">ملاحظات</Label>
            <Textarea
              id="note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="مثال: دفعة أسبوعية"
              rows={2}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              إلغاء
            </Button>
            <Button
              type="submit"
              disabled={isLoading || !amount || numAmount <= 0 || !customer}
            >
              {isLoading && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
              تسجيل الدفعة
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
