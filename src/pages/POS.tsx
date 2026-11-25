import { useState, useMemo, useEffect } from "react";
import { Loader2, Banknote, CreditCard, User, Package, Tag, Hash } from "lucide-react";
import { AR, formatCurrency } from "@/lib/constants";
import { PageHeader } from "@/components/shared/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useProducts, useCategories, Product, Category } from "@/hooks/useProducts";
import { useCustomers, PaymentMethod } from "@/hooks/useCustomers";
import { useCreateInvoice, CartItem } from "@/hooks/useInvoices";
import { useAuth } from "@/hooks/useAuth";
import { ProductSearch } from "@/components/pos/ProductSearch";
import { CartSection } from "@/components/pos/CartSection";
import { cn } from "@/lib/utils";

export default function POS() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [activeTab, setActiveTab] = useState<"products" | "cart">("products");
  const [selectedCustomer, setSelectedCustomer] = useState<string>("cash");
  const [customerName, setCustomerName] = useState<string>("");
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [downPayment, setDownPayment] = useState<number>(0);
  const [downPaymentMethod, setDownPaymentMethod] = useState<PaymentMethod>("cash");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [delayedCash, setDelayedCash] = useState<boolean>(false);

  const { user } = useAuth();
  const { data: products = [], isLoading: productsLoading } = useProducts();
  const { data: customers = [] } = useCustomers();
  const { data: categories = [] } = useCategories();
  const createInvoice = useCreateInvoice();

  // credit mode: any non-cash selection
  const isCredit = selectedCustomer !== "cash" && selectedCustomer !== "";
  // registered customer selected (not the free-text manual option)
  const isRegisteredCustomer = isCredit && selectedCustomer !== "credit-manual";

  // Cart quantities map for quick lookup
  const cartQuantities = useMemo(() => {
    const map: Record<string, number> = {};
    cart.forEach(item => {
      map[item.product.id] = item.quantity;
    });
    return map;
  }, [cart]);

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateQuantity = (productId: number | string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (String(item.product.id) !== String(productId)) return item;
          const newQty = item.quantity + delta;
          if (newQty <= 0) return item;
          if (newQty > item.product.stock) return item;
          return { ...item, quantity: newQty };
        })
        .filter((item) => item.quantity > 0)
      );
  };

  const removeFromCart = (productId: number | string) => {
    setCart((prev) => prev.filter((item) => String(item.product.id) !== String(productId)));
  };

  const clearCart = () => {
    setCart([]);
    setSelectedCustomer("cash");
    setCustomerName("");
    setDownPayment(0);
    setDownPaymentMethod("cash");
    setPaymentMethod("cash");
    setDelayedCash(false);
  };

  // Calculate total based on sale type
  const getItemPrice = (item: CartItem) => {
    return isCredit ? item.product.sell_price_credit : item.product.sell_price_cash;
  };

  const subtotal = cart.reduce(
    (sum, item) => sum + getItemPrice(item) * item.quantity,
    0
  );

  const itemsCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const selectedCustomerData = customers.find(c => String(c.id) === selectedCustomer);
  // Resolved display name: registered customer name OR manually typed name (works for both cash and credit)
  const resolvedCustomerName = selectedCustomerData?.name || customerName || undefined;

  const remainingDebt = Math.max(0, subtotal - downPayment);

  const handleCheckout = () => {
    if (!user) return;
    
    createInvoice.mutate(
      {
        items: cart,
        isCredit,
        customerId: isRegisteredCustomer ? selectedCustomer : undefined,
        customerName: resolvedCustomerName,
        userId: user.id,
        downPayment: isCredit ? downPayment : 0,
        paymentMethod: isCredit ? downPaymentMethod : paymentMethod,
        paymentStatus: isCredit ? "paid" : (delayedCash ? "pending" : `paid:${paymentMethod}`),
      },
      {
        onSuccess: () => {
          clearCart();
          setConfirmDialogOpen(false);
        },
      }
    );
  };

  if (productsLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title={AR.pos.title} />
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-[200px] w-full" />
          </div>
          <Skeleton className="h-[400px]" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title={AR.pos.title} />

      {/* Mobile view selector (Tabs) */}
      <div className="flex border-b lg:hidden mb-4">
        <button
          className={cn(
            "flex-1 py-3 text-center font-bold border-b-2 text-sm transition-colors",
            activeTab === "products"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
          onClick={() => setActiveTab("products")}
        >
          المنتجات
        </button>
        <button
          className={cn(
            "flex-1 py-3 text-center font-bold border-b-2 text-sm transition-colors flex justify-center items-center gap-2",
            activeTab === "cart"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
          onClick={() => setActiveTab("cart")}
        >
          <span>السلة</span>
          {itemsCount > 0 && (
            <span className="rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">
              {itemsCount}
            </span>
          )}
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Products Search Section */}
        <div className={cn("lg:col-span-2 space-y-4", activeTab !== "products" && "hidden lg:block")}>
          <ProductSearch
            products={products}
            categories={categories}
            onSelect={addToCart}
            isCredit={isCredit}
            cartQuantities={cartQuantities}
          />

          {/* Cart Items Preview (for larger screens) */}
          {cart.length > 0 && (
            <div className="hidden lg:block rounded-lg border bg-muted/30 p-4">
              <p className="text-sm font-medium mb-2">
                المنتجات في السلة ({cart.length} صنف)
              </p>
              <div className="flex flex-wrap gap-2">
                {cart.map((item) => (
                  <span
                    key={item.product.id}
                    className="inline-flex items-center gap-1 rounded-md bg-background px-2 py-1 text-sm border"
                  >
                    {item.product.name}
                    <span className="text-muted-foreground">×{item.quantity}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Cart Section */}
        <div className={cn("lg:col-span-1", activeTab !== "cart" && "hidden lg:block")}>
          <CartSection
            cart={cart}
            customers={customers}
            selectedCustomer={selectedCustomer}
            customerName={customerName}
            onCustomerChange={(val) => {
              setSelectedCustomer(val);
              setCustomerName("");
            }}
            onCustomerNameChange={setCustomerName}
            onUpdateQuantity={updateQuantity}
            onRemoveItem={removeFromCart}
            onClearCart={clearCart}
            onCheckout={() => setConfirmDialogOpen(true)}
            isCheckoutPending={createInvoice.isPending}
            downPayment={downPayment}
            onDownPaymentChange={setDownPayment}
            downPaymentMethod={downPaymentMethod}
            onDownPaymentMethodChange={setDownPaymentMethod}
            paymentMethod={paymentMethod}
            onPaymentMethodChange={setPaymentMethod}
            delayedCash={delayedCash}
            onDelayedCashChange={setDelayedCash}
          />
        </div>
      </div>

      {/* Confirmation / Invoice Preview Dialog */}
      <Dialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
        <DialogContent className="max-w-lg p-0 gap-0 overflow-hidden text-right" dir="rtl">
          {/* Header */}
          <DialogHeader className="px-5 pt-5 pb-3 border-b text-right">
            <DialogTitle className="flex items-center gap-2 text-base">
              <span>معاينة الفاتورة</span>
              <Badge variant={isCredit ? "destructive" : "default"} className="text-xs">
                {isCredit ? "آجل" : delayedCash ? "كاش مؤجل" : "نقدي"}
              </Badge>
            </DialogTitle>
          </DialogHeader>

          {/* Info strip */}
          <div className="grid grid-cols-2 gap-3 px-5 py-3 bg-muted/40 border-b">
            <div className="flex items-start gap-2">
              <User className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">العميل</p>
                <p className="text-sm font-semibold">
                  {resolvedCustomerName || (
                    <span className="text-muted-foreground font-normal">عميل نقدي</span>
                  )}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              {isCredit ? (
                <CreditCard className="h-4 w-4 mt-0.5 text-primary shrink-0" />
              ) : (
                <Banknote className="h-4 w-4 mt-0.5 text-green-600 shrink-0" />
              )}
              <div>
                <p className="text-xs text-muted-foreground">نوع البيع</p>
                <p className="text-sm font-semibold">
                  {isCredit ? "بيع آجل" : delayedCash ? "كاش مؤجل" : "بيع نقدي"}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Package className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">عدد الأصناف</p>
                <p className="text-sm font-semibold">{cart.length} صنف</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Hash className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">إجمالي القطع</p>
                <p className="text-sm font-semibold">{itemsCount} قطعة</p>
              </div>
            </div>
          </div>

          {/* Payment Method Selector in Preview */}
          {!isCredit && !delayedCash && (
            <div className="flex items-center justify-between px-5 py-2.5 bg-muted/20 border-b">
              <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                <Banknote className="h-4 w-4 text-primary" />
                طريقة الدفع:
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("cash")}
                  className={cn(
                    "px-3 py-1 rounded text-xs font-medium border cursor-pointer transition-all",
                    paymentMethod === "cash"
                      ? "bg-primary text-primary-foreground border-primary font-bold shadow-xs"
                      : "bg-background text-muted-foreground border-input hover:bg-muted"
                  )}
                >
                  كاش
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("wallet")}
                  className={cn(
                    "px-3 py-1 rounded text-xs font-medium border cursor-pointer transition-all",
                    paymentMethod === "wallet"
                      ? "bg-primary text-primary-foreground border-primary font-bold shadow-xs"
                      : "bg-background text-muted-foreground border-input hover:bg-muted"
                  )}
                >
                  محفظة
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("instapay")}
                  className={cn(
                    "px-3 py-1 rounded text-xs font-medium border cursor-pointer transition-all",
                    paymentMethod === "instapay"
                      ? "bg-primary text-primary-foreground border-primary font-bold shadow-xs"
                      : "bg-background text-muted-foreground border-input hover:bg-muted"
                  )}
                >
                  انستا باى
                </button>
              </div>
            </div>
          )}

          {isCredit && downPayment > 0 && (
            <div className="flex items-center justify-between px-5 py-2.5 bg-muted/20 border-b">
              <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                <Banknote className="h-4 w-4 text-primary" />
                طريقة دفع المقدم:
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setDownPaymentMethod("cash")}
                  className={cn(
                    "px-3 py-1 rounded text-xs font-medium border cursor-pointer transition-all",
                    downPaymentMethod === "cash"
                      ? "bg-primary text-primary-foreground border-primary font-bold shadow-xs"
                      : "bg-background text-muted-foreground border-input hover:bg-muted"
                  )}
                >
                  كاش
                </button>
                <button
                  type="button"
                  onClick={() => setDownPaymentMethod("wallet")}
                  className={cn(
                    "px-3 py-1 rounded text-xs font-medium border cursor-pointer transition-all",
                    downPaymentMethod === "wallet"
                      ? "bg-primary text-primary-foreground border-primary font-bold shadow-xs"
                      : "bg-background text-muted-foreground border-input hover:bg-muted"
                  )}
                >
                  محفظة
                </button>
                <button
                  type="button"
                  onClick={() => setDownPaymentMethod("instapay")}
                  className={cn(
                    "px-3 py-1 rounded text-xs font-medium border cursor-pointer transition-all",
                    downPaymentMethod === "instapay"
                      ? "bg-primary text-primary-foreground border-primary font-bold shadow-xs"
                      : "bg-background text-muted-foreground border-input hover:bg-muted"
                  )}
                >
                  انستا باى
                </button>
              </div>
            </div>
          )}

          {/* Items table */}
          <ScrollArea className="max-h-[38vh]">
            <div className="px-5 py-3">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2 flex items-center gap-1">
                <Tag className="h-3 w-3" /> المنتجات
              </p>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-xs text-muted-foreground">
                    <th className="text-right pb-2 font-medium">المنتج</th>
                    <th className="text-center pb-2 font-medium w-14">كمية</th>
                    <th className="text-right pb-2 font-medium w-24">السعر</th>
                    <th className="text-right pb-2 font-medium w-24">الإجمالي</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {cart.map((item) => {
                    const price = getItemPrice(item);
                    const lineTotal = price * item.quantity;
                    return (
                      <tr key={item.product.id}>
                        <td className="py-2 pr-0 font-medium">{item.product.name}</td>
                        <td className="py-2 text-center text-muted-foreground">{item.quantity}</td>
                        <td className="py-2 text-right tabular-nums">{formatCurrency(price)}</td>
                        <td className="py-2 text-right tabular-nums font-semibold">{formatCurrency(lineTotal)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </ScrollArea>

          <Separator />

          {/* Grand total */}
          <div className="px-5 py-3 space-y-2 border-t">
            {!isCredit && !delayedCash && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">طريقة الدفع</span>
                <Badge variant="outline" className="font-semibold text-xs">
                  {paymentMethod === "wallet" ? "محفظة" : paymentMethod === "instapay" ? "انستا باى" : "كاش"}
                </Badge>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-muted-foreground">
                إجمالي الفاتورة
              </span>
              <span className={`text-xl font-bold ${
                isCredit ? "text-primary" : "text-green-600"
              }`}>
                {formatCurrency(subtotal)}
              </span>
            </div>
            {isCredit && (
              <div className="flex items-center justify-between text-sm rounded-lg bg-primary/5 px-3 py-2 border border-primary/15">
                <span className="font-semibold text-primary">المقدم (25%)</span>
                <span className="font-bold text-base text-primary tabular-nums">
                  {formatCurrency(Math.round(subtotal * 0.25))}
                </span>
              </div>
            )}
            {isCredit && downPayment > 0 && (
              <div className="space-y-1.5 pt-1 border-t border-dashed">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    المقدم المدفوع ({downPaymentMethod === "wallet" ? "محفظة" : downPaymentMethod === "instapay" ? "انستا باى" : "كاش"})
                  </span>
                  <span className="text-success font-semibold">-{formatCurrency(downPayment)}</span>
                </div>
                <div className="flex items-center justify-between text-sm font-semibold">
                  <span className="text-muted-foreground">المتبقي للدين</span>
                  <span className="text-primary tabular-nums">
                    {formatCurrency(Math.max(0, subtotal - downPayment))}
                  </span>
                </div>
              </div>
            )}
          </div>

          <Separator />

          {/* Footer actions */}
          <DialogFooter className="px-5 py-3 flex-row gap-2 sm:gap-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => setConfirmDialogOpen(false)}
              disabled={createInvoice.isPending}
            >
              إلغاء
            </Button>
            <Button
              className="flex-1"
              onClick={handleCheckout}
              disabled={createInvoice.isPending}
            >
              {createInvoice.isPending ? (
                <>
                  <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                  جاري التسجيل...
                </>
              ) : (
                <>
                  {isCredit ? (
                    <CreditCard className="ml-2 h-4 w-4" />
                  ) : (
                    <Banknote className="ml-2 h-4 w-4" />
                  )}
                  تأكيد البيع
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
