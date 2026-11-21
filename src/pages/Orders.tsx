import { useState } from "react";
import { Plus, ClipboardList } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { SearchInput } from "@/components/shared/SearchInput";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { OrderCard } from "@/components/orders/OrderCard";
import { OrderDialog } from "@/components/orders/OrderDialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  useOrders,
  useCreateOrder,
  useUpdateOrder,
  useDeleteOrder,
  Order,
} from "@/hooks/useOrders";

import { useAuth } from "@/hooks/useAuth";

export default function Orders() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission("orders.manage");
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [orderToDelete, setOrderToDelete] = useState<Order | null>(null);

  const { data: orders = [], isLoading } = useOrders();
  const createOrder = useCreateOrder();
  const updateOrder = useUpdateOrder();
  const deleteOrder = useDeleteOrder();

  const filteredOrders = orders.filter(
    (order) =>
      order.customer_name.toLowerCase().includes(search.toLowerCase()) ||
      order.request.toLowerCase().includes(search.toLowerCase())
  );

  const pendingOrders = filteredOrders.filter((o) => o.status === "pending");
  const completedOrders = filteredOrders.filter((o) => o.status === "completed");

  const handleCreate = (data: { customer_name: string; request: string; notes?: string }) => {
    createOrder.mutate(data, {
      onSuccess: () => setDialogOpen(false),
    });
  };

  const handleUpdate = (data: { customer_name: string; request: string; notes?: string }) => {
    if (!editingOrder) return;
    updateOrder.mutate(
      { id: editingOrder.id, data },
      {
        onSuccess: () => {
          setEditingOrder(null);
          setDialogOpen(false);
        },
      }
    );
  };

  const handleComplete = (order: Order) => {
    updateOrder.mutate({ id: order.id, data: { status: "completed" } });
  };

  const handleDelete = () => {
    if (!orderToDelete) return;
    deleteOrder.mutate(orderToDelete.id, {
      onSuccess: () => {
        setOrderToDelete(null);
        setDeleteDialogOpen(false);
      },
    });
  };

  const openAddDialog = () => {
    setEditingOrder(null);
    setDialogOpen(true);
  };

  const openEditDialog = (order: Order) => {
    setEditingOrder(order);
    setDialogOpen(true);
  };

  const openDeleteDialog = (order: Order) => {
    setOrderToDelete(order);
    setDeleteDialogOpen(true);
  };

  const renderOrdersList = (ordersList: Order[]) => {
    if (isLoading) {
      return (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      );
    }

    if (ordersList.length === 0) {
      return (
        <EmptyState
          icon={ClipboardList}
          title="لا توجد طلبات"
          description={search ? "لا توجد نتائج للبحث" : "أضف طلبات جديدة لتظهر هنا"}
        />
      );
    }

    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ordersList.map((order) => (
          <OrderCard
            key={order.id}
            order={order}
            onEdit={openEditDialog}
            onDelete={openDeleteDialog}
            onComplete={handleComplete}
            canManage={canManage}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="الطلبات"
        description="إدارة طلبات العملاء"
        actions={
          canManage ? (
            <Button onClick={openAddDialog}>
              <Plus className="ml-2 h-4 w-4" />
              إضافة طلب
            </Button>
          ) : undefined
        }
      />

      <Tabs defaultValue="pending" className="w-full" dir="rtl">
        <TabsList className="mb-4 justify-start">
          <TabsTrigger value="pending">
            قيد الانتظار ({pendingOrders.length})
          </TabsTrigger>
          <TabsTrigger value="completed">
            مكتمل ({completedOrders.length})
          </TabsTrigger>
          <TabsTrigger value="all">الكل ({filteredOrders.length})</TabsTrigger>
        </TabsList>

        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="ابحث بالاسم أو المطلوب..."
          className="max-w-sm mb-4"
        />

        <TabsContent value="pending" className="space-y-4">
          {renderOrdersList(pendingOrders)}
        </TabsContent>

        <TabsContent value="completed" className="space-y-4">
          {renderOrdersList(completedOrders)}
        </TabsContent>

        <TabsContent value="all" className="space-y-4">
          {renderOrdersList(filteredOrders)}
        </TabsContent>
      </Tabs>

      <OrderDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        order={editingOrder}
        onSave={editingOrder ? handleUpdate : handleCreate}
        isLoading={createOrder.isPending || updateOrder.isPending}
      />

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>هل أنت متأكد؟</AlertDialogTitle>
            <AlertDialogDescription>
              سيتم حذف الطلب الخاص بـ "{orderToDelete?.customer_name}" نهائياً.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
