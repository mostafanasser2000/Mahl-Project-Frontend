import { useState, useEffect, useRef } from "react";
import { Upload, X } from "lucide-react";
import { AR } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import {
  Product,
  Category,
  CreateProductData,
  useUploadProductImage,
} from "@/hooks/useProducts";

interface ProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product?: Product | null;
  categories: Category[];
  onSave: (data: CreateProductData) => void;
  isLoading?: boolean;
}

export function ProductDialog({
  open,
  onOpenChange,
  product,
  categories,
  onSave,
  isLoading,
}: ProductDialogProps) {
  const [name, setName] = useState("");
  const [barcode, setBarcode] = useState("");
  const [buyPrice, setBuyPrice] = useState("");
  const [sellPriceCash, setSellPriceCash] = useState("");
  const [sellPriceCredit, setSellPriceCredit] = useState("");
  const [stock, setStock] = useState("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [imageUrl, setImageUrl] = useState<string>("");
  const [imagePreview, setImagePreview] = useState<string>("");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadImage = useUploadProductImage();

  useEffect(() => {
    if (product) {
      setName(product.name);
      setBarcode(product.barcode || product.sku || "");
      setBuyPrice(product.buy_price.toString());
      setSellPriceCash(product.sell_price_cash.toString());
      setSellPriceCredit(product.sell_price_credit.toString());
      setStock(product.stock.toString());
      setCategoryId(product.category_id ? String(product.category_id) : "");
      setImageUrl(product.image_url || "");
      setImagePreview(product.image_url || "");
    } else {
      resetForm();
    }
  }, [product, open]);

  const resetForm = () => {
    setName("");
    setBarcode("");
    setBuyPrice("");
    setSellPriceCash("");
    setSellPriceCredit("");
    setStock("");
    setCategoryId("");
    setImageUrl("");
    setImagePreview("");
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setImagePreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);

    // Upload
    try {
      const url = await uploadImage.mutateAsync(file);
      setImageUrl(url);
    } catch {
      setImagePreview("");
    }
  };

  const removeImage = () => {
    setImageUrl("");
    setImagePreview("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    onSave({
      name: name.trim(),
      barcode: barcode.trim() || undefined,
      sku: barcode.trim() || undefined,
      buy_price: parseFloat(buyPrice) || 0,
      sell_price_cash: parseFloat(sellPriceCash) || 0,
      sell_price_credit: parseFloat(sellPriceCredit) || 0,
      stock: parseInt(stock) || 0,
      category_id: categoryId ? parseInt(categoryId, 10) : undefined,
      image_url: imageUrl || undefined,
    });
  };

  const isEdit = !!product;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "تعديل المنتج" : AR.inventory.addProduct}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Image Upload */}
          <div className="space-y-2">
            <Label>صورة المنتج (اختياري)</Label>
            <div className="flex items-center gap-4">
              {imagePreview ? (
                <div className="relative">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="h-20 w-20 rounded-lg object-cover border"
                  />
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="absolute -top-2 -right-2 h-6 w-6"
                    onClick={removeImage}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  className="h-20 w-20 flex-col gap-1"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadImage.isPending}
                >
                  <Upload className="h-5 w-5" />
                  <span className="text-xs">رفع</span>
                </Button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="hidden"
              />
            </div>
          </div>

          {/* Name */}
          <div className="space-y-2">
            <Label htmlFor="name">{AR.inventory.productName} *</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="أدخل اسم المنتج"
              required
              autoFocus
            />
          </div>

          {/* Barcode */}
          <div className="space-y-2">
            <Label htmlFor="barcode">الباركود / رمز المنتج</Label>
            <Input
              id="barcode"
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              placeholder="اتركه فارغاً للتوليد التلقائي: 1001، 1002..."
              dir="ltr"
              className="font-mono text-left"
            />
          </div>

          {/* Category */}
          <div className="space-y-2">
            <Label>{AR.inventory.category}</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger>
                <SelectValue placeholder="اختر الفئة" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={String(category.id)}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Prices */}
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-2">
              <Label htmlFor="buyPrice">{AR.inventory.buyPrice}</Label>
              <Input
                id="buyPrice"
                type="number"
                min="0"
                step="0.01"
                value={buyPrice}
                onChange={(e) => setBuyPrice(e.target.value)}
                placeholder="0"
                dir="ltr"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sellPriceCash">سعر البيع (كاش)</Label>
              <Input
                id="sellPriceCash"
                type="number"
                min="0"
                step="0.01"
                value={sellPriceCash}
                onChange={(e) => setSellPriceCash(e.target.value)}
                placeholder="0"
                dir="ltr"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sellPriceCredit">سعر البيع (آجل)</Label>
              <Input
                id="sellPriceCredit"
                type="number"
                min="0"
                step="0.01"
                value={sellPriceCredit}
                onChange={(e) => setSellPriceCredit(e.target.value)}
                placeholder="0"
                dir="ltr"
              />
            </div>
          </div>

          {/* Stock */}
          <div className="space-y-2">
            <Label htmlFor="stock">{AR.inventory.stock}</Label>
            <Input
              id="stock"
              type="number"
              min="0"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              placeholder="0"
              dir="ltr"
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
              disabled={isLoading || uploadImage.isPending || !name.trim()}
            >
              {isLoading ? "جاري الحفظ..." : isEdit ? "تحديث" : "إضافة"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
