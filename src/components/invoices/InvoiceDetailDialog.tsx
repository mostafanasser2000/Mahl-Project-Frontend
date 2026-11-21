import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Printer, RefreshCw, Undo2, AlertCircle } from "lucide-react";
import {
  formatCurrency,
  formatDate,
  formatTime,
  formatInvoiceNumber,
} from "@/lib/constants";
import { printInvoice } from "@/lib/printInvoice";
import { useCreateReturn } from "@/hooks/useInvoices";
import { cn } from "@/lib/utils";

export interface ReturnItem {
  id: number | string;
  product_id?: number | string | null;
  product_name: string;
  quantity: number;
  price: number;
}

export interface ReturnTransaction {
  id: number | string;
  created_at: string;
  total_refund: number;
  items: ReturnItem[];
}

export interface InvoiceItem {
  id?: number | string;
  quantity: number;
  price: number;
  cost: number;
  product_id?: number | string | null;
  product: { name: string; barcode?: string | null } | null;
}

export interface Invoice {
  id: number | string;
  created_at: string;
  total_amount: number;
  is_credit: boolean;
  customer: { name: string } | null;
  customer_name: string | null;
  down_payment?: number;
  payment_status?: string;
  payment_method?: string | null;
  returns?: ReturnTransaction[];
  invoice_items: InvoiceItem[];
}

import { useAuth } from "@/hooks/useAuth";

interface InvoiceDetailDialogProps {
  invoice: Invoice | null;
  onClose: () => void;
}

export function InvoiceDetailDialog({
  invoice,
  onClose,
}: InvoiceDetailDialogProps) {
  const { hasPermission } = useAuth();
  const canReturn = hasPermission("invoices.return");
  const createReturn = useCreateReturn();
  const [isReturnMode, setIsReturnMode] = useState(false);
  const [returnQuantities, setReturnQuantities] = useState<
    Record<string, number>
  >({});

  // Dynamic live-updating query for the selected invoice
  const { data: fetchedInvoice } = useQuery<Invoice>({
    queryKey: ["invoice-detail", invoice?.id],
    queryFn: async () => {
      if (!invoice?.id) return null as any;
      const res = await api.get<Invoice>(`/invoices/${invoice.id}`);
      return res;
    },
    enabled: !!invoice?.id,
    initialData: invoice && invoice.invoice_items ? invoice : undefined,
  });

  const activeInvoice =
    fetchedInvoice && fetchedInvoice.invoice_items
      ? fetchedInvoice
      : invoice && invoice.invoice_items
        ? invoice
        : null;

  useEffect(() => {
    setIsReturnMode(false);
    setReturnQuantities({});
  }, [invoice]);

  if (!activeInvoice) {
    return (
      <Dialog open={!!invoice} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="max-w-3xl">
          <div className="flex h-40 items-center justify-center" dir="rtl">
            <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
            <span className="mr-3 text-muted-foreground font-medium">
              جاري تحميل تفاصيل الفاتورة...
            </span>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // Helper to get already returned quantity for a product in this invoice
  const getReturnedQty = (productId?: number | string | null) => {
    if (!productId || !activeInvoice.returns) return 0;
    return activeInvoice.returns.reduce((sum, ret) => {
      const match = ret.items.find((ri) => String(ri.product_id) === String(productId));
      return sum + (match ? match.quantity : 0);
    }, 0);
  };

  const totalProfit = activeInvoice.invoice_items.reduce((sum, item) => {
    const returned = getReturnedQty(item.product_id);
    const activeQty = Math.max(0, item.quantity - returned);
    return sum + (item.price - item.cost) * activeQty;
  }, 0);

  const totalItems = activeInvoice.invoice_items.reduce((sum, item) => {
    const returned = getReturnedQty(item.product_id);
    return sum + Math.max(0, item.quantity - returned);
  }, 0);

  const hasReturnableItems = activeInvoice.invoice_items.some((item) => {
    const returned = getReturnedQty(item.product_id);
    return item.quantity - returned > 0;
  });

  const handleReturnSubmit = () => {
    const itemsToReturn = activeInvoice.invoice_items
      .map((item) => {
        const qty = returnQuantities[item.product_id || ""] || 0;
        return {
          product_id: item.product_id,
          product_name: item.product?.name || "منتج محذوف",
          quantity: qty,
          price: item.price,
        };
      })
      .filter((item) => item.quantity > 0);

    if (itemsToReturn.length === 0) return;

    createReturn.mutate(
      {
        invoiceId: activeInvoice.id,
        items: itemsToReturn,
      },
      {
        onSuccess: () => {
          setIsReturnMode(false);
          setReturnQuantities({});
        },
      },
    );
  };

  const netRemainingTotal = Math.max(
    0,
    activeInvoice.total_amount -
      (activeInvoice.returns?.reduce((s, r) => s + r.total_refund, 0) || 0),
  );

  return (
    <Dialog open={!!invoice} onOpenChange={() => onClose()}>
      <DialogContent
        className="max-w-3xl max-h-[90vh] flex flex-col p-0 overflow-hidden text-right"
        dir="rtl"
      >
        <DialogHeader className="flex flex-row items-center justify-between p-6 pb-4 border-b shrink-0 bg-background z-10">
          <DialogTitle className="flex items-center gap-3">
            <span>تفاصيل الفاتورة ({formatInvoiceNumber(activeInvoice.id)})</span>
            <Badge
              variant={activeInvoice.is_credit ? "destructive" : "default"}
            >
              {activeInvoice.is_credit
                ? "آجل"
                : activeInvoice.payment_status === "pending"
                  ? "كاش مؤجل"
                  : "نقدي"}
            </Badge>
            {!activeInvoice.is_credit &&
              activeInvoice.payment_status !== "pending" && (
                <Badge
                  variant="outline"
                  className={cn(
                    "text-xs font-normal",
                    activeInvoice.payment_method === "wallet"
                      ? "border-purple-200 bg-purple-50 text-purple-700 dark:border-purple-800 dark:bg-purple-950/30 dark:text-purple-300"
                      : activeInvoice.payment_method === "instapay"
                        ? "border-pink-200 bg-pink-50 text-pink-700 dark:border-pink-800 dark:bg-pink-950/30 dark:text-pink-300"
                        : "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300",
                  )}
                >
                  {activeInvoice.payment_method === "wallet"
                    ? "محفظة"
                    : activeInvoice.payment_method === "instapay"
                      ? "انستا باى"
                      : "كاش"}
                </Badge>
              )}
            {activeInvoice.payment_status === "pending" && (
              <Badge variant="outline" className="text-warning border-warning">
                غير مدفوع
              </Badge>
            )}
          </DialogTitle>
          <div className="flex gap-2 mr-auto" dir="ltr">
            <Button
              variant="outline"
              size="sm"
              className="gap-1 text-xs"
              onClick={() => printInvoice(activeInvoice)}
            >
              <Printer className="h-4 w-4" />
              طباعة / PDF
            </Button>
            {canReturn && hasReturnableItems && !isReturnMode && (
              <Button
                variant="destructive"
                size="sm"
                className="gap-1 text-xs bg-red-600 hover:bg-red-700"
                onClick={() => setIsReturnMode(true)}
              >
                <Undo2 className="h-4 w-4" />
                مرتجع بضاعة
              </Button>
            )}
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* Invoice Info */}
          <div className="grid grid-cols-2 gap-4 rounded-lg bg-muted/50 p-4">
            <div>
              <p className="text-sm text-muted-foreground">رقم الفاتورة</p>
              <p className="font-mono font-semibold text-primary">{formatInvoiceNumber(activeInvoice.id)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">التاريخ والوقت</p>
              <p className="font-semibold">
                {formatDate(activeInvoice.created_at)} -{" "}
                {formatTime(activeInvoice.created_at)}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">العميل</p>
              <p className="font-semibold">
                {activeInvoice.customer?.name ||
                  activeInvoice.customer_name ||
                  "عميل نقدي"}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">
                عدد المنتجات المتبقية
              </p>
              <p className="font-semibold">{totalItems} قطعة</p>
            </div>
            {activeInvoice.is_credit && (
              <>
                <div>
                  <p className="text-sm text-muted-foreground">
                    المقدم المدفوع
                  </p>
                  <p className="font-semibold text-success">
                    {formatCurrency(activeInvoice.down_payment || 0)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">الدين المتبقي</p>
                  <p className="font-semibold text-destructive">
                    {formatCurrency(
                      Math.max(
                        0,
                        activeInvoice.total_amount -
                          (activeInvoice.down_payment || 0),
                      ),
                    )}
                  </p>
                </div>
              </>
            )}
          </div>

          {/* Previous Returns display */}
          {activeInvoice.returns && activeInvoice.returns.length > 0 && (
            <div className="space-y-2 rounded-lg border border-red-200 bg-red-50/50 p-4 dark:border-red-900/30 dark:bg-red-950/10">
              <h5 className="font-bold text-red-600 dark:text-red-400 text-sm flex items-center gap-1.5">
                <RefreshCw className="h-4 w-4 animate-spin-slow" /> عمليات
                المرتجع السابقة:
              </h5>
              <div className="space-y-2 text-xs">
                {activeInvoice.returns.map((ret) => (
                  <div
                    key={ret.id}
                    className="flex justify-between items-center border-b border-red-100 dark:border-red-900/20 pb-2 last:border-0 last:pb-0"
                  >
                    <div>
                      <span className="font-semibold text-muted-foreground ml-2">
                        التاريخ: {formatDate(ret.created_at)}
                      </span>
                      <span className="text-foreground">
                        {ret.items
                          .map((ri) => `${ri.product_name} (${ri.quantity}x)`)
                          .join("، ")}
                      </span>
                    </div>
                    <span className="font-bold text-red-600 dark:text-red-400">
                      -{formatCurrency(ret.total_refund)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Separator />

          {/* Items Table */}
          <div>
            <h4 className="mb-3 font-semibold">
              {isReturnMode ? "تحديد كميات المرتجع" : "المنتجات"}
            </h4>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">المنتج</TableHead>
                  <TableHead className="text-right">الباركود</TableHead>
                  <TableHead className="text-center">الكمية المباعة</TableHead>
                  <TableHead className="text-center">المرتجع سابقاً</TableHead>
                  <TableHead className="text-right">السعر</TableHead>
                  {isReturnMode ? (
                    <TableHead className="text-center w-40">
                      كمية المرتجع
                    </TableHead>
                  ) : (
                    <>
                      <TableHead className="text-right">الإجمالي</TableHead>
                      <TableHead className="text-right">الربح</TableHead>
                    </>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {activeInvoice.invoice_items.map((item, index) => {
                  const returnedQty = getReturnedQty(item.product_id);
                  const maxReturn = item.quantity - returnedQty;
                  const itemTotal =
                    item.price * Math.max(0, item.quantity - returnedQty);
                  const itemProfit =
                    (item.price - item.cost) *
                    Math.max(0, item.quantity - returnedQty);
                  const prodId = item.product_id || "";

                  return (
                    <TableRow key={index}>
                      <TableCell className="font-medium">
                        {item.product?.name || "منتج محذوف"}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {item.product?.barcode || "-"}
                      </TableCell>
                      <TableCell className="text-center">
                        {item.quantity}
                      </TableCell>
                      <TableCell className="text-center text-red-500 font-semibold">
                        {returnedQty}
                      </TableCell>
                      <TableCell>{formatCurrency(item.price)}</TableCell>
                      {isReturnMode ? (
                        <TableCell className="text-center">
                          <div className="flex items-center gap-1.5 justify-center">
                            <Input
                              type="number"
                              min={0}
                              max={maxReturn}
                              value={returnQuantities[prodId] ?? 0}
                              onChange={(e) => {
                                const val = Math.min(
                                  maxReturn,
                                  Math.max(0, parseInt(e.target.value) || 0),
                                );
                                setReturnQuantities((prev) => ({
                                  ...prev,
                                  [prodId]: val,
                                }));
                              }}
                              className="w-16 text-center h-8 font-semibold"
                              disabled={maxReturn <= 0}
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-8 px-2 text-xs font-bold"
                              disabled={maxReturn <= 0}
                              onClick={() => {
                                setReturnQuantities((prev) => ({
                                  ...prev,
                                  [prodId]: maxReturn,
                                }));
                              }}
                            >
                              إرجاع الكل
                            </Button>
                          </div>
                        </TableCell>
                      ) : (
                        <>
                          <TableCell>{formatCurrency(itemTotal)}</TableCell>
                          <TableCell className="text-green-600">
                            {formatCurrency(itemProfit)}
                          </TableCell>
                        </>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <Separator />

          {/* Totals */}
          <div className="space-y-2 rounded-lg bg-muted/50 p-4">
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                إجمالي الفاتورة الأصلي
              </span>
              <span className="text-base font-semibold">
                {formatCurrency(activeInvoice.total_amount)}
              </span>
            </div>
            {activeInvoice.down_payment && activeInvoice.down_payment > 0 ? (
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  الدفعة المقدمة المدفوعة
                </span>
                <span className="text-base font-semibold text-green-600">
                  {formatCurrency(activeInvoice.down_payment)}
                </span>
              </div>
            ) : null}
            {activeInvoice.returns && activeInvoice.returns.length > 0 && (
              <div className="flex justify-between border-b pb-2 border-dashed">
                <span className="text-red-600 font-medium">
                  إجمالي المرتجعات
                </span>
                <span className="text-base font-bold text-red-600">
                  -
                  {formatCurrency(
                    activeInvoice.returns.reduce(
                      (s, r) => s + r.total_refund,
                      0,
                    ),
                  )}
                </span>
              </div>
            )}
            <div className="flex justify-between pt-1">
              <span className="font-bold">صافي إجمالي المبيعات المتبقية</span>
              <span className="text-lg font-extrabold text-primary">
                {formatCurrency(netRemainingTotal)}
              </span>
            </div>
            {!isReturnMode && (
              <div className="flex justify-between pt-1 border-t border-muted-foreground/10 text-xs">
                <span className="text-muted-foreground">
                  صافي الأرباح المقدرة
                </span>
                <span className="font-bold text-green-600">
                  {formatCurrency(totalProfit)}
                </span>
              </div>
            )}
          </div>

          {/* Return Mode Actions */}
          {isReturnMode && (
            <div className="flex gap-2 justify-end pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setIsReturnMode(false);
                  setReturnQuantities({});
                }}
                disabled={createReturn.isPending}
              >
                إلغاء
              </Button>
              <Button
                variant="destructive"
                size="sm"
                className="bg-red-600 hover:bg-red-700"
                onClick={handleReturnSubmit}
                disabled={
                  createReturn.isPending ||
                  !Object.values(returnQuantities).some((v) => v > 0)
                }
              >
                {createReturn.isPending
                  ? "جاري الإرجاع..."
                  : "تأكيد وإتمام المرتجع"}
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
