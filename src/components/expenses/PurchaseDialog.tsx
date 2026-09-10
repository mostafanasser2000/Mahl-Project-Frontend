import { useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCreatePurchase } from "@/hooks/useExpenses";
import { useProducts } from "@/hooks/useProducts";
import { formatCurrency } from "@/lib/constants";

interface PurchaseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface PurchaseItem {
  id: string;
  product_id?: number | string;
  product_name: string;
  quantity: number;
  unit_price: number;
}

export function PurchaseDialog({ open, onOpenChange }: PurchaseDialogProps) {
  const [title, setTitle] = useState("فاتورة شراء");
  const [supplierName, setSupplierName] = useState("");
  const [items, setItems] = useState<PurchaseItem[]>([
    { id: "1", product_id: "", product_name: "", quantity: 1, unit_price: 0 },
  ]);

  const createPurchase = useCreatePurchase();
  const { data: products } = useProducts();

  const totalAmount = items.reduce(
    (sum, item) => sum + item.quantity * item.unit_price,
    0
  );

  const addItem = () => {
    setItems([
      ...items,
      {
        id: Date.now().toString(),
        product_id: "",
        product_name: "",
        quantity: 1,
        unit_price: 0,
      },
    ]);
  };

  const removeItem = (id: string) => {
    if (items.length > 1) {
      setItems(items.filter((item) => item.id !== id));
    }
  };

  const updateItem = (id: string, updates: Partial<PurchaseItem>) => {
    setItems(
      items.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
  };

  const handleProductSelect = (itemId: string, productId: string) => {
    const product = products?.find((p) => String(p.id) === productId);
    if (product) {
      updateItem(itemId, {
        product_id: product.id,
        product_name: product.name,
        unit_price: product.buy_price,
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validItems = items.filter(
      (item) => item.product_name && item.quantity > 0 && item.unit_price >= 0
    );

    if (validItems.length === 0) return;

    await createPurchase.mutateAsync({
      title,
      supplier_name: supplierName || undefined,
      items: validItems.map((item) => ({
        product_id: item.product_id || undefined,
        product_name: item.product_name,
        quantity: item.quantity,
        unit_price: item.unit_price,
      })),
    });

    // Reset form
    setTitle("فاتورة شراء");
    setSupplierName("");
    setItems([
      { id: "1", product_id: "", product_name: "", quantity: 1, unit_price: 0 },
    ]);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>فاتورة شراء منتجات</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="title">عنوان الفاتورة</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="فاتورة شراء"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="supplier">اسم المورد</Label>
              <Input
                id="supplier"
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                placeholder="اختياري"
              />
            </div>
          </div>

          {/* Items */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>المنتجات</Label>
              <Button type="button" variant="outline" size="sm" onClick={addItem}>
                <Plus className="ml-1 h-4 w-4" />
                إضافة منتج
              </Button>
            </div>

            <div className="space-y-2">
              {items.map((item, index) => (
                <div
                  key={item.id}
                  className="grid grid-cols-12 gap-2 items-end rounded-lg border p-3"
                >
                  <div className="col-span-4 space-y-1">
                    {index === 0 && (
                      <Label className="text-xs">المنتج</Label>
                    )}
                    <Select
                      value={item.product_id ? String(item.product_id) : ""}
                      onValueChange={(v) => handleProductSelect(item.id, v)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="اختر منتج أو أضف جديد" />
                      </SelectTrigger>
                      <SelectContent>
                        {products?.map((product) => (
                          <SelectItem key={product.id} value={String(product.id)}>
                            {product.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {!item.product_id && (
                      <Input
                        value={item.product_name}
                        onChange={(e) =>
                          updateItem(item.id, { product_name: e.target.value })
                        }
                        placeholder="أو اكتب اسم المنتج"
                        className="mt-1"
                      />
                    )}
                  </div>

                  <div className="col-span-2 space-y-1">
                    {index === 0 && (
                      <Label className="text-xs">الكمية</Label>
                    )}
                    <Input
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={(e) =>
                        updateItem(item.id, {
                          quantity: parseInt(e.target.value) || 1,
                        })
                      }
                    />
                  </div>

                  <div className="col-span-3 space-y-1">
                    {index === 0 && (
                      <Label className="text-xs">سعر الوحدة</Label>
                    )}
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.unit_price}
                      onChange={(e) =>
                        updateItem(item.id, {
                          unit_price: parseFloat(e.target.value) || 0,
                        })
                      }
                    />
                  </div>

                  <div className="col-span-2 text-left">
                    {index === 0 && (
                      <Label className="text-xs block mb-1">الإجمالي</Label>
                    )}
                    <span className="font-medium">
                      {formatCurrency(item.quantity * item.unit_price)}
                    </span>
                  </div>

                  <div className="col-span-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeItem(item.id)}
                      disabled={items.length === 1}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Total */}
          <div className="flex items-center justify-between rounded-lg bg-muted p-4">
            <span className="text-lg font-medium">الإجمالي الكلي:</span>
            <span className="text-2xl font-bold text-primary">
              {formatCurrency(totalAmount)}
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              إلغاء
            </Button>
            <Button type="submit" disabled={createPurchase.isPending}>
              {createPurchase.isPending && (
                <Loader2 className="ml-2 h-4 w-4 animate-spin" />
              )}
              حفظ الفاتورة
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
