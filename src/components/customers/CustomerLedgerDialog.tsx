import { Plus, CreditCard, Receipt, ArrowUpRight, ArrowDownRight, Pencil, Trash2 } from "lucide-react";
import { AR, formatCurrency, formatDate } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Customer, CustomerTransaction } from "@/hooks/useCustomers";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

interface CustomerLedgerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer: Customer | null;
  transactions: CustomerTransaction[];
  isLoading?: boolean;
  onAddPayment: () => void;
  onEditCustomer: () => void;
  onDeleteCustomer: () => void;
}

export function CustomerLedgerDialog({
  open,
  onOpenChange,
  customer,
  transactions,
  isLoading,
  onAddPayment,
  onEditCustomer,
  onDeleteCustomer,
}: CustomerLedgerDialogProps) {
  if (!customer) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary font-bold">
                {customer.name.charAt(0)}
              </div>
              <div>
                <p>{customer.name}</p>
                <p className="text-sm font-normal text-muted-foreground">
                  {AR.customers.ledger}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                onClick={onEditCustomer}
              >
                <Pencil className="h-4 w-4" />
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>حذف العميل</AlertDialogTitle>
                    <AlertDialogDescription>
                      هل أنت متأكد من حذف العميل "{customer.name}"؟ سيتم حذف جميع معاملاته أيضاً.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>إلغاء</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={onDeleteCustomer}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      حذف
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-hidden flex flex-col">
          {/* Current Debt Summary */}
          <Card className="mb-4 border-debt/20 bg-debt/5">
            <CardContent className="flex items-center justify-between p-4">
              <div className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-debt" />
                <span className="font-medium">{AR.customers.currentDebt}</span>
              </div>
              <span className="text-xl font-bold text-debt">
                {formatCurrency(customer.total_debt)}
              </span>
            </CardContent>
          </Card>

          {/* Add Payment Button */}
          <Button className="mb-4 w-full" onClick={onAddPayment}>
            <Plus className="ml-2 h-4 w-4" />
            {AR.customers.addPayment}
          </Button>

          {/* Transactions List */}
          <div className="flex-1 overflow-y-auto">
            <h4 className="mb-3 text-sm font-medium text-muted-foreground">
              {AR.customers.paymentHistory}
            </h4>

            {isLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : transactions.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground">
                <Receipt className="mx-auto h-10 w-10 opacity-30" />
                <p className="mt-2 text-sm">لا توجد معاملات</p>
              </div>
            ) : (
              <div className="space-y-2">
                {transactions.map((tx) => (
                  <TransactionItem key={tx.id} transaction={tx} />
                ))}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function TransactionItem({ transaction }: { transaction: CustomerTransaction }) {
  const isPurchase = transaction.type === "purchase_on_credit";

  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-lg border p-3 transition-colors",
        isPurchase ? "border-debt/20 bg-debt/5" : "border-success/20 bg-success/5"
      )}
    >
      <div
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-full",
          isPurchase ? "bg-debt/10 text-debt" : "bg-success/10 text-success"
        )}
      >
        {isPurchase ? (
          <ArrowUpRight className="h-4 w-4" />
        ) : (
          <ArrowDownRight className="h-4 w-4" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium">
          {isPurchase
            ? AR.customers.transactionType.purchase
            : AR.customers.transactionType.payment}
        </p>
        {transaction.note && (
          <p className="text-xs text-muted-foreground truncate">
            {transaction.note}
          </p>
        )}
        <p className="text-xs text-muted-foreground mt-0.5">
          {formatDate(transaction.created_at)}
        </p>
      </div>

      <span
        className={cn("font-bold", isPurchase ? "text-debt" : "text-success")}
      >
        {isPurchase ? "+" : "-"}
        {formatCurrency(transaction.amount)}
      </span>
    </div>
  );
}
