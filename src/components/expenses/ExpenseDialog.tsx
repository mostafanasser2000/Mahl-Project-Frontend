import { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useCreateExpense, useUpdateExpense, Expense } from "@/hooks/useExpenses";

interface ExpenseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  expense?: Expense | null;
}

const SUGGESTED_TITLES = [
  "فاتورة كهرباء",
  "فاتورة مياه",
  "فاتورة إنترنت",
  "إيجار المحل",
  "رواتب الموظفين",
  "صيانة ونظافة",
  "مستلزمات مكتبية",
  "مصاريف شحن ونقل",
  "شحن رصيد / اتصالات",
  "مشتريات ضيافة (شاي وقهوة)",
];

export function ExpenseDialog({ open, onOpenChange, expense }: ExpenseDialogProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");

  const createExpense = useCreateExpense();
  const updateExpense = useUpdateExpense();

  const isEdit = !!expense;

  useEffect(() => {
    if (expense) {
      setTitle(expense.title);
      setDescription(expense.description || "");
      setAmount(expense.amount.toString());
    } else {
      setTitle("");
      setDescription("");
      setAmount("");
    }
  }, [expense, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title || !amount) return;

    if (isEdit && expense) {
      await updateExpense.mutateAsync({
        id: expense.id,
        data: {
          title,
          description: description || undefined,
          amount: parseFloat(amount),
        },
      });
    } else {
      await createExpense.mutateAsync({
        title,
        description: description || undefined,
        amount: parseFloat(amount),
        type: "other",
      });
    }

    // Reset form
    setTitle("");
    setDescription("");
    setAmount("");
    onOpenChange(false);
  };

  const isPending = createExpense.isPending || updateExpense.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-right">
            {isEdit ? "تعديل المصروف" : "إضافة مصروف عادي"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title" className="text-right block">عنوان المصروف *</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: فاتورة الكهرباء"
              required
              className="text-right"
            />
            
            {/* Quick suggestions */}
            <div className="space-y-1">
              <span className="text-[11px] text-muted-foreground block text-right">اختيار سريع:</span>
              <div className="flex flex-wrap gap-1.5 justify-start">
                {SUGGESTED_TITLES.map((sug) => (
                  <Badge
                    key={sug}
                    variant={title === sug ? "default" : "secondary"}
                    className="cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors py-1 px-2 text-xs font-normal"
                    onClick={() => setTitle(sug)}
                  >
                    {sug}
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="amount" className="text-right block">المبلغ (ج.م) *</Label>
            <Input
              id="amount"
              type="number"
              min="0"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              required
              className="text-right"
              dir="ltr"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description" className="text-right block">ملاحظات</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="أي تفاصيل إضافية..."
              rows={3}
              className="text-right"
            />
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              إلغاء
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && (
                <Loader2 className="ml-2 h-4 w-4 animate-spin" />
              )}
              {isEdit ? "حفظ التعديلات" : "إضافة المصروف"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
