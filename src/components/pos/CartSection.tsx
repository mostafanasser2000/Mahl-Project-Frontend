import { Plus, Minus, Trash2, ShoppingCart, Loader2, CreditCard, Banknote } from "lucide-react";
import { AR, formatCurrency } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { CartItem } from "@/hooks/useInvoices";
import { Customer } from "@/hooks/useCustomers";
import { CustomerCombobox } from "./CustomerCombobox";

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
                  <Label htmlFor="down-payment" className="text-right block text-xs font-semibold text-muted-foreground">
                    المقدم المدفوع (جنيه)
                  </Label>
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
              </div>
            ) : (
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
              {isCredit && (selectedCustomerData || customerName) && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">العميل</span>
                  <span>{selectedCustomerData?.name || customerName}</span>
                </div>
              )}
              {isCredit && downPayment > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">المقدم المدفوع</span>
                  <span className="text-success font-semibold">-{formatCurrency(downPayment)}</span>
                </div>
              )}
              <Separator />
              <div className="flex justify-between text-lg font-bold">
                <span>{isCredit ? "المتبقي للدين" : AR.pos.grandTotal}</span>
                <span className={isCredit ? "text-primary" : "text-success"}>
                  {formatCurrency(isCredit ? remainingDebt : subtotal)}
                </span>
              </div>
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
