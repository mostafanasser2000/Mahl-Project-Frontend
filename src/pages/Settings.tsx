import { useState } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Pencil, Trash2, Settings as SettingsIcon, AlertCircle } from "lucide-react";
import { formatCurrency } from "@/lib/constants";
import {
  useInstallmentConfigs,
  useCreateInstallmentConfig,
  useUpdateInstallmentConfig,
  useDeleteInstallmentConfig,
  InstallmentPlanConfig,
} from "@/hooks/useInstallmentConfigs";

export default function Settings() {
  const { data: configs = [], isLoading } = useInstallmentConfigs();
  const createConfig = useCreateInstallmentConfig();
  const updateConfig = useUpdateInstallmentConfig();
  const deleteConfig = useDeleteInstallmentConfig();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedConfig, setSelectedConfig] = useState<InstallmentPlanConfig | null>(null);

  // Form states
  const [name, setName] = useState("");
  const [months, setMonths] = useState(3);
  const [minAmount, setMinAmount] = useState(0);
  const [maxAmount, setMaxAmount] = useState(1000);

  const openAddDialog = () => {
    setSelectedConfig(null);
    setName("");
    setMonths(3);
    setMinAmount(0);
    setMaxAmount(1000);
    setDialogOpen(true);
  };

  const openEditDialog = (config: InstallmentPlanConfig) => {
    setSelectedConfig(config);
    setName(config.name);
    setMonths(config.months);
    setMinAmount(config.min_amount);
    setMaxAmount(config.max_amount);
    setDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || months <= 0 || minAmount < 0 || maxAmount <= minAmount) return;

    const payload = {
      name,
      months,
      min_amount: minAmount,
      max_amount: maxAmount,
    };

    if (selectedConfig) {
      updateConfig.mutate(
        { id: selectedConfig.id, data: payload },
        {
          onSuccess: () => setDialogOpen(false),
        }
      );
    } else {
      createConfig.mutate(payload, {
        onSuccess: () => setDialogOpen(false),
      });
    }
  };

  const handleDelete = (id: number | string) => {
    if (confirm("هل أنت متأكد من حذف خطة التقسيط هذه؟")) {
      deleteConfig.mutate(id);
    }
  };

  return (
    <div className="space-y-6 text-right" dir="rtl">
      <PageHeader
        title="الإعدادات العامة"
        description="تخصيص وتهيئة معايير النظام وخطط الدفع والتقسيط"
      />

      <div className="grid gap-6">
        {/* Installment Config Card */}
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
            <div className="space-y-1">
              <CardTitle className="text-xl font-bold flex items-center gap-2">
                <SettingsIcon className="h-5 w-5 text-primary" />
                خطط التقسيط التلقائي للعملاء
              </CardTitle>
              <CardDescription>
                تحديد المدى المالي لكل خطة تقسيط ليقوم النظام بحساب وتطبيق خطة التقسيط المناسبة تلقائياً بناءً على إجمالي دين العميل.
              </CardDescription>
            </div>
            <Button onClick={openAddDialog} className="gap-1.5 font-bold self-start sm:self-auto">
              <Plus className="h-4 w-4" />
              إضافة خطة تقسيط
            </Button>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex h-32 items-center justify-center">
                <p className="text-muted-foreground">جاري تحميل إعدادات خطط التقسيط...</p>
              </div>
            ) : configs.length === 0 ? (
              <div className="flex h-32 items-center justify-center border border-dashed rounded-lg">
                <div className="text-center space-y-1 text-muted-foreground">
                  <AlertCircle className="h-8 w-8 mx-auto opacity-40" />
                  <p>لا توجد خطط تقسيط معرفة حالياً</p>
                  <p className="text-xs">اضغط على إضافة خطة تقسيط لتبدأ التهيئة</p>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">اسم الخطة</TableHead>
                      <TableHead className="text-center">المدة بالأشهر</TableHead>
                      <TableHead className="text-right">الحد الأدنى للدين</TableHead>
                      <TableHead className="text-right">الحد الأقصى للدين</TableHead>
                      <TableHead className="text-center w-28">الإجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {configs.map((config) => (
                      <TableRow key={config.id}>
                        <TableCell className="font-semibold text-foreground">{config.name}</TableCell>
                        <TableCell className="text-center font-bold text-primary">{config.months} أشهر</TableCell>
                        <TableCell className="tabular-nums font-semibold">{formatCurrency(config.min_amount)}</TableCell>
                        <TableCell className="tabular-nums font-semibold">{formatCurrency(config.max_amount)}</TableCell>
                        <TableCell className="text-center flex justify-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditDialog(config)}
                          >
                            <Pencil className="h-4 w-4 text-muted-foreground" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(config.id)}
                            disabled={deleteConfig.isPending}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="text-right" dir="rtl">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle className="text-lg font-bold">
                {selectedConfig ? "تعديل خطة التقسيط" : "إضافة خطة تقسيط جديدة"}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-1">
                <Label htmlFor="plan-name">اسم خطة التقسيط</Label>
                <Input
                  id="plan-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="مثال: خطة تقسيط 6 أشهر"
                  required
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="plan-months">المدة بالأشهر</Label>
                <Input
                  id="plan-months"
                  type="number"
                  min={1}
                  value={months}
                  onChange={(e) => setMonths(Math.max(1, parseInt(e.target.value) || 0))}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label htmlFor="plan-min">الحد الأدنى للدين (جنيه)</Label>
                  <Input
                    id="plan-min"
                    type="number"
                    min={0}
                    value={minAmount}
                    onChange={(e) => setMinAmount(Math.max(0, parseFloat(e.target.value) || 0))}
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="plan-max">الحد الأقصى للدين (جنيه)</Label>
                  <Input
                    id="plan-max"
                    type="number"
                    min={0}
                    value={maxAmount}
                    onChange={(e) => setMaxAmount(Math.max(0, parseFloat(e.target.value) || 0))}
                    required
                  />
                </div>
              </div>
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                إلغاء
              </Button>
              <Button
                type="submit"
                disabled={createConfig.isPending || updateConfig.isPending}
              >
                {selectedConfig ? "حفظ التغييرات" : "إضافة الخطة"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
