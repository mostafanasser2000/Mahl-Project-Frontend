import { Plus, Minus, Trash2, ShoppingCart, Loader2, CreditCard, Banknote, Wallet, Smartphone } from "lucide-react";
import { AR, formatCurrency } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { CartItem } from "@/hooks/useInvoices";
import { Customer, PaymentMethod } from "@/hooks/useCustomers";
import { CustomerCombobox } from "./CustomerCombobox";
import { cn } from "@/lib/utils";

interface CartSectionProps {
  cart: CartItem[];
  customers: Customer[];
  selectedCustomer: string;
  customerName: string;
  onCustomerChange: (value: string) => void;
  onCustomerNameChange: (value: string) => void;
  onUpdateQuantity: (productId: number | string, delta: number) => void;
  onRemoveItem: (productId: number | string) => void;
  onClearCart: () => void;
  onCheckout: () => void;
  isCheckoutPending: boolean;
  downPayment: number;
  onDownPaymentChange: (value: number) => void;
  downPaymentMethod?: PaymentMethod;
  onDownPaymentMethodChange?: (value: PaymentMethod) => void;
  paymentMethod?: PaymentMethod;
  onPaymentMethodChange?: (value: PaymentMethod) => void;
  delayedCash: boolean;
  onDelayedCashChange: (value: boolean) => void;
}

export function CartSection({
  cart,
  customers,
  selectedCustomer,
  customerName,
  onCustomerChange,
  onCustomerNameChange,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onCheckout,
  isCheckoutPending,
  downPayment,
  onDownPaymentChange,
  downPaymentMethod = "cash",
  onDownPaymentMethodChange,
  paymentMethod = "cash",
  onPaymentMethodChange,
  delayedCash,
  onDelayedCashChange,
}: CartSectionProps) {
  const isCredit = selectedCustomer !== "cash" && selectedCustomer !== "";

  const getItemPrice = (item: CartItem) => {
    return isCredit ? item.product.sell_price_credit : item.product.sell_price_cash;
  };

  const subtotal = cart.reduce(
    (sum, item) => sum + getItemPrice(item) * item.quantity,
    0
  );

  const itemsCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const selectedCustomerData = customers.find(c => String(c.id) === selectedCustomer);

  const remainingDebt = Math.max(0, subtotal - downPayment);

  return (
    <Card className="sticky top-6">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <ShoppingCart className="h-5 w-5" />
          {AR.pos.cart}
          {itemsCount > 0 && (
            <Badge variant="secondary" className="mr-auto">
              {itemsCount}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Customer Selection */}
        <CustomerCombobox
          customers={customers}
          value={selectedCustomer}
          onValueChange={(val) => {
            onCustomerChange(val);
            // Reset fields when customer changes
            onDownPaymentChange(0);
            onDelayedCashChange(false);
          }}
          customerName={customerName}
          onCustomerNameChange={onCustomerNameChange}
        />

        <Separator />

        {/* Cart Items */}
        {cart.length === 0 ? (
          <div className="py-8 text-center text-muted-foreground">
            <ShoppingCart className="mx-auto h-10 w-10 opacity-30" />
            <p className="mt-2 text-sm">السلة فارغة</p>
            <p className="text-xs mt-1">ابحث عن منتج لإضافته</p>
          </div>
        ) : (
          <div className="space-y-3 max-h-[220px] overflow-y-auto">
            {cart.map((item) => {
              const price = getItemPrice(item);
              return (
                <div
                  key={item.product.id}
                  className="flex items-center gap-3 rounded-lg border p-3"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate text-sm">
                      {item.product.name}
                    </p>
                    <p className={`text-sm font-semibold ${isCredit ? "text-primary" : "text-success"}`}>
                      {formatCurrency(price * item.quantity)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => onUpdateQuantity(item.product.id, -1)}
                    >
                      <Minus className="h-3 w-3" />
                    </Button>
                    <span className="w-8 text-center text-sm font-medium">
                      {item.quantity}
                    </span>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => onUpdateQuantity(item.product.id, 1)}
                      disabled={item.quantity >= item.product.stock}
                    >
                      <Plus className="h-3 w-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive hover:text-destructive"
                      onClick={() => onRemoveItem(item.product.id)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {cart.length > 0 && (
          <>
            <Separator />

            {/* Credit or Cash specific controls */}
            {isCredit ? (
              <div className="space-y-3">
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="down-payment" className="text-right block text-xs font-semibold text-muted-foreground">
                      المقدم المدفوع (جنيه)
                    </Label>
                    {subtotal > 0 && (
                      <button
                        type="button"
                        onClick={() => onDownPaymentChange(Math.round(subtotal * 0.25))}
                        className="text-[11px] text-primary hover:underline font-medium cursor-pointer"
                      >
                        تطبيق 25% ({formatCurrency(Math.round(subtotal * 0.25))})
                      </button>
                    )}
                  </div>
                  <Input
                    id="down-payment"
                    type="number"
                    min={0}
                    max={subtotal}
                    value={downPayment || ""}
                    onChange={(e) => onDownPaymentChange(Math.min(subtotal, parseFloat(e.target.value) || 0))}
                    className="text-right font-semibold"
                    placeholder="0.00"
                  />
                </div>

                {onDownPaymentMethodChange && (
                  <div className="space-y-1.5">
                    <Label className="text-right block text-xs font-semibold text-muted-foreground">
                      طريقة دفع المقدم
                    </Label>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => onDownPaymentMethodChange("cash")}
                        className={cn(
                          "flex items-center justify-center gap-1 p-1.5 rounded-md border text-xs font-medium transition-all cursor-pointer",
                          downPaymentMethod === "cash"
                            ? "border-primary bg-primary/10 text-primary shadow-xs ring-1 ring-primary font-bold"
                            : "border-input bg-background hover:bg-muted/60 text-muted-foreground",
                        )}
                      >
                        <Banknote className="h-3.5 w-3.5" />
                        <span>كاش</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDownPaymentMethodChange("wallet")}
                        className={cn(
                          "flex items-center justify-center gap-1 p-1.5 rounded-md border text-xs font-medium transition-all cursor-pointer",
                          downPaymentMethod === "wallet"
                            ? "border-primary bg-primary/10 text-primary shadow-xs ring-1 ring-primary font-bold"
                            : "border-input bg-background hover:bg-muted/60 text-muted-foreground",
                        )}
                      >
                        <Wallet className="h-3.5 w-3.5" />
                        <span>محفظة</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDownPaymentMethodChange("instapay")}
                        className={cn(
                          "flex items-center justify-center gap-1 p-1.5 rounded-md border text-xs font-medium transition-all cursor-pointer",
                          downPaymentMethod === "instapay"
                            ? "border-primary bg-primary/10 text-primary shadow-xs ring-1 ring-primary font-bold"
                            : "border-input bg-background hover:bg-muted/60 text-muted-foreground",
                        )}
                      >
                        <Smartphone className="h-3.5 w-3.5" />
                        <span>انستا باى</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-lg border p-3">
                  <div className="space-y-0.5 text-right" dir="rtl">
                    <Label htmlFor="delayed-cash" className="text-sm font-semibold">
                      كاش مؤجل (الدفع لاحقاً)
                    </Label>
                    <p className="text-[10px] text-muted-foreground">
                      خصم البضاعة فوراً، وتأجيل تحصيل المال
                    </p>
                  </div>
                  <Switch
                    id="delayed-cash"
                    checked={delayedCash}
                    onCheckedChange={onDelayedCashChange}
                  />
                </div>

                {!delayedCash && onPaymentMethodChange && (
                  <div className="space-y-1.5">
                    <Label className="text-right block text-xs font-semibold text-muted-foreground">
                      طريقة الدفع
                    </Label>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => onPaymentMethodChange("cash")}
                        className={cn(
                          "flex items-center justify-center gap-1 p-1.5 rounded-md border text-xs font-medium transition-all cursor-pointer",
                          paymentMethod === "cash"
                            ? "border-primary bg-primary/10 text-primary shadow-xs ring-1 ring-primary font-bold"
                            : "border-input bg-background hover:bg-muted/60 text-muted-foreground",
                        )}
                      >
                        <Banknote className="h-3.5 w-3.5" />
                        <span>كاش</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onPaymentMethodChange("wallet")}
                        className={cn(
                          "flex items-center justify-center gap-1 p-1.5 rounded-md border text-xs font-medium transition-all cursor-pointer",
                          paymentMethod === "wallet"
                            ? "border-primary bg-primary/10 text-primary shadow-xs ring-1 ring-primary font-bold"
                            : "border-input bg-background hover:bg-muted/60 text-muted-foreground",
                        )}
                      >
                        <Wallet className="h-3.5 w-3.5" />
                        <span>محفظة</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onPaymentMethodChange("instapay")}
                        className={cn(
                          "flex items-center justify-center gap-1 p-1.5 rounded-md border text-xs font-medium transition-all cursor-pointer",
                          paymentMethod === "instapay"
                            ? "border-primary bg-primary/10 text-primary shadow-xs ring-1 ring-primary font-bold"
                            : "border-input bg-background hover:bg-muted/60 text-muted-foreground",
                        )}
                      >
                        <Smartphone className="h-3.5 w-3.5" />
                        <span>انستا باى</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <Separator />

            {/* Totals */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">{AR.pos.itemsCount}</span>
                <span>{itemsCount}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">نوع البيع</span>
                <Badge variant={isCredit ? "default" : "secondary"}>
                  {isCredit ? "آجل (تقسيط)" : delayedCash ? "كاش مؤجل" : "نقدي"}
                </Badge>
              </div>
              {!isCredit && !delayedCash && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">طريقة الدفع</span>
                  <Badge variant="outline" className="font-medium text-xs">
                    {paymentMethod === "wallet" ? "محفظة" : paymentMethod === "instapay" ? "انستا باى" : "كاش"}
                  </Badge>
                </div>
              )}
              {isCredit && (selectedCustomerData || customerName) && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">العميل</span>
                  <span>{selectedCustomerData?.name || customerName}</span>
                </div>
              )}
              <Separator />
              <div className="flex justify-between text-lg font-bold">
                <span>{AR.pos.grandTotal}</span>
                <span className={isCredit ? "text-primary" : "text-success"}>
                  {formatCurrency(subtotal)}
                </span>
              </div>

              {/* Dynamic 25% Down Payment under Total */}
              {isCredit && (
                <div className="flex justify-between items-center text-sm rounded-lg bg-primary/5 px-2.5 py-1.5 border border-primary/15">
                  <span className="font-semibold text-primary">المقدم (25%)</span>
                  <span className="font-bold text-base text-primary tabular-nums">
                    {formatCurrency(Math.round(subtotal * 0.25))}
                  </span>
                </div>
              )}

              {/* When customer pays an actual down payment */}
              {isCredit && downPayment > 0 && (
                <div className="space-y-1 pt-1 border-t border-dashed">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">
                      المقدم المدفوع ({downPaymentMethod === "wallet" ? "محفظة" : downPaymentMethod === "instapay" ? "انستا باى" : "كاش"})
                    </span>
                    <span className="text-success font-semibold">-{formatCurrency(downPayment)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-semibold">
                    <span className="text-muted-foreground">المتبقي للدين</span>
                    <span className="text-primary tabular-nums">{formatCurrency(remainingDebt)}</span>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </CardContent>

      {cart.length > 0 && (
        <CardFooter className="flex flex-col gap-2">
          <Button
            className="w-full font-bold"
            size="lg"
            onClick={onCheckout}
            disabled={isCheckoutPending}
          >
            {isCheckoutPending ? (
              <Loader2 className="ml-2 h-4 w-4 animate-spin" />
            ) : isCredit ? (
              <CreditCard className="ml-2 h-4 w-4" />
            ) : (
              <Banknote className="ml-2 h-4 w-4" />
            )}
            {isCredit
              ? "تسجيل بيع آجل"
              : delayedCash
              ? "تسجيل كاش مؤجل"
              : "تسجيل بيع نقدي"}
          </Button>
          <Button
            variant="outline"
            className="w-full text-xs"
            onClick={onClearCart}
            disabled={isCheckoutPending}
          >
            {AR.pos.clearCart}
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}
