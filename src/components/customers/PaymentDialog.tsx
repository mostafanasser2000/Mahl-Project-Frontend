import { useState } from "react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Customer, useAddPayment } from "@/hooks/useCustomers";
import { Loader2 } from "lucide-react";

interface PaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer?: Customer | null;
  customers?: Customer[];
  onSave?: (amount: number, note?: string) => void;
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
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(
    initialCustomer?.id ? String(initialCustomer.id) : ""
  );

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
      onSave(numAmount, note.trim() || undefined);
    } else {
      await addPayment.mutateAsync({
        customerId: customer.id,
        amount: numAmount,
        note: note.trim() || undefined,
      });
      onOpenChange(false);
    }
    
    setAmount("");
    setNote("");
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

        {/* Customer Selector (if multiple customers provided) */}
        {customers && customers.length > 0 && (
          <div className="space-y-2">
            <Label>اختر العميل</Label>
            <Select
              value={selectedCustomerId}
              onValueChange={setSelectedCustomerId}
            >
              <SelectTrigger>
                <SelectValue placeholder="اختر عميل لدفع القسط" />
              </SelectTrigger>
              <SelectContent>
                {customers.map((c) => (
                  <SelectItem key={c.id} value={String(c.id)}>
                    <div className="flex items-center justify-between w-full gap-4">
                      <span>{c.name}</span>
                      <span className="text-debt text-sm">
                        {formatCurrency(c.total_debt)}
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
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
