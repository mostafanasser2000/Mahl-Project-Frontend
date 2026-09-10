import { api, getImageUrl } from "@/lib/api";
import { Package, Tag, Barcode, DollarSign, Box } from "lucide-react";
import { AR, formatCurrency, formatDate } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Product } from "@/hooks/useProducts";

interface ProductDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
  isAdmin?: boolean;
  onEdit: () => void;
}

export function ProductDetailDialog({
  open,
  onOpenChange,
  product,
  isAdmin = false,
  onEdit,
}: ProductDetailDialogProps) {
  if (!product) return null;

  const profitCash = product.sell_price_cash - product.buy_price;
  const profitCredit = product.sell_price_credit - product.buy_price;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            تفاصيل المنتج
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Product Image */}
          {product.image_url && (
            <div className="flex justify-center">
              <img
                src={getImageUrl(product.image_url)}
                alt={product.name}
                className="max-h-48 rounded-lg object-contain border"
              />
            </div>
          )}

          {/* Product Name */}
          <div className="text-center">
            <h3 className="text-xl font-bold">{product.name}</h3>
            {product.category && (
              <Badge variant="outline" className="mt-2">
                <Tag className="h-3 w-3 ml-1" />
                {product.category.name}
              </Badge>
            )}
          </div>

          <Separator />

          {/* Details Grid */}
          <div className="grid gap-3">
            {/* Barcode / Product Code */}
            {(product.barcode || product.sku) && (
              <div className="flex items-center justify-between rounded-lg bg-primary/5 border border-primary/20 p-3">
                <div className="flex items-center gap-2 text-primary font-medium">
                  <Barcode className="h-4 w-4" />
                  <span>الباركود / رمز المنتج</span>
                </div>
                <span className="font-mono font-bold text-primary">
                  {product.barcode || product.sku}
                </span>
              </div>
            )}

            {/* Buy Price (Admin only) */}
            {isAdmin && (
              <div className="flex items-center justify-between rounded-lg bg-muted/50 p-3">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <DollarSign className="h-4 w-4" />
                  <span>{AR.inventory.buyPrice}</span>
                </div>
                <span className="font-bold">
                  {formatCurrency(product.buy_price)}
                </span>
              </div>
            )}

            {/* Sell Price Cash */}
            <div className="flex items-center justify-between rounded-lg bg-success/10 p-3">
              <div className="flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-success" />
                <span>سعر البيع (كاش)</span>
              </div>
              <div className="text-left">
                <span className="font-bold text-success">
                  {formatCurrency(product.sell_price_cash)}
                </span>
                {isAdmin && (
                  <p className="text-xs text-muted-foreground">
                    ربح: {formatCurrency(profitCash)}
                  </p>
                )}
              </div>
            </div>

            {/* Sell Price Credit */}
            <div className="flex items-center justify-between rounded-lg bg-primary/10 p-3">
              <div className="flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-primary" />
                <span>سعر البيع (آجل)</span>
              </div>
              <div className="text-left">
                <span className="font-bold text-primary">
                  {formatCurrency(product.sell_price_credit)}
                </span>
                {isAdmin && (
                  <p className="text-xs text-muted-foreground">
                    ربح: {formatCurrency(profitCredit)}
                  </p>
                )}
              </div>
            </div>

            {/* Stock */}
            <div className="flex items-center justify-between rounded-lg bg-muted/50 p-3">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Box className="h-4 w-4" />
                <span>{AR.inventory.stock}</span>
              </div>
              <Badge
                variant={
                  product.stock === 0
                    ? "destructive"
                    : product.stock <= 5
                      ? "secondary"
                      : "default"
                }
                className={
                  product.stock > 5
                    ? "bg-success/10 text-success border-success/20"
                    : product.stock > 0
                      ? "bg-warning/10 text-warning border-warning/20"
                      : ""
                }
              >
                {product.stock === 0
                  ? AR.inventory.outOfStock
                  : `${product.stock} ${AR.inventory.inStock}`}
              </Badge>
            </div>
          </div>

          {/* Timestamps */}
          <div className="text-xs text-muted-foreground text-center space-y-1">
            <p>تاريخ الإضافة: {formatDate(product.created_at)}</p>
            <p>آخر تحديث: {formatDate(product.updated_at)}</p>
          </div>

          {/* Actions */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => onOpenChange(false)}
            >
              {AR.common.close}
            </Button>
            <Button className="flex-1" onClick={onEdit}>
              {AR.common.edit}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
