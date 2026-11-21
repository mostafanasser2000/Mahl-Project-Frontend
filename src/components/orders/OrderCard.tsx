import { format } from "date-fns";
import { ar } from "date-fns/locale";
import { User, FileText, Calendar, MoreVertical, Pencil, Trash2, Check } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Order } from "@/hooks/useOrders";

interface OrderCardProps {
  order: Order;
  onEdit: (order: Order) => void;
  onDelete: (order: Order) => void;
  onComplete: (order: Order) => void;
  canManage?: boolean;
}

const getStatusBadge = (status: string) => {
  switch (status) {
    case "pending":
      return <Badge variant="secondary">قيد الانتظار</Badge>;
    case "completed":
      return <Badge className="bg-success text-success-foreground">مكتمل</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
};

export function OrderCard({ order, onEdit, onDelete, onComplete, canManage = true }: OrderCardProps) {
  return (
    <Card className="hover:shadow-md transition-shadow" dir="rtl">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary text-sm font-bold">
                <User className="h-4 w-4" />
              </div>
              <span className="font-semibold">{order.customer_name}</span>
              {getStatusBadge(order.status)}
            </div>
            
            <div className="flex items-start gap-2 text-sm text-muted-foreground">
              <FileText className="h-4 w-4 mt-0.5 shrink-0" />
              <ul className="list-disc list-inside space-y-0.5">
                {order.request.split("\n").filter(Boolean).map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>

            {order.notes && (
              <p className="text-xs text-muted-foreground bg-muted/50 p-2 rounded">
                {order.notes}
              </p>
            )}

            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Calendar className="h-3 w-3" />
              {format(new Date(order.created_at), "d MMMM yyyy", { locale: ar })}
            </div>
          </div>

          {canManage && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {order.status !== "completed" && (
                  <DropdownMenuItem onClick={() => onComplete(order)}>
                    <Check className="ml-2 h-4 w-4 text-success" />
                    تم التنفيذ
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={() => onEdit(order)}>
                  <Pencil className="ml-2 h-4 w-4" />
                  تعديل
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => onDelete(order)}
                  className="text-destructive focus:text-destructive"
                >
                  <Trash2 className="ml-2 h-4 w-4" />
                  حذف
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
