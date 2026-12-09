import { useState, useRef } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Activity,
  Cloud,
  CloudOff,
  Database,
  RefreshCw,
  ShieldCheck,
  Download,
  Upload,
  ArrowUpDown,
  History,
  GitBranch,
  CheckCircle2,
  AlertTriangle,
  HardDrive,
  Clock,
  Terminal,
  RotateCcw,
  FolderOpen,
} from "lucide-react";
import { toast } from "sonner";
import {
  useSystemHealth,
  useSyncDatabase,
  useCreateBackup,
  useRestoreBackup,
  downloadBackupFile,
  useBackups,
  useCheckUpdates,
  useApplyUpdates,
} from "@/hooks/useSystemHealth";

export default function SystemHealth() {
  const { data: health, isLoading: healthLoading, refetch: refetchHealth } = useSystemHealth();
  const { data: backups = [], isLoading: backupsLoading } = useBackups();
  const {
    data: updateStatus,
    isLoading: updatesLoading,
    isFetching: updatesFetching,
    refetch: refetchUpdates,
  } = useCheckUpdates();

  const hasUpdates = Boolean(
    updateStatus &&
      (updateStatus.updateAvailable ||
        updateStatus.backend.behind > 0 ||
        updateStatus.frontend.behind > 0)
  );

  const syncMutation = useSyncDatabase();
  const backupMutation = useCreateBackup();
  const restoreMutation = useRestoreBackup();
  const updateMutation = useApplyUpdates();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedDirection, setSelectedDirection] = useState<"push" | "pull" | "two-way">("push");
  const [updateLogs, setUpdateLogs] = useState<string[]>([]);

  const handleSync = async () => {
    if (selectedDirection === "pull") {
      const ok = window.confirm(
        "تنبيه: قاعدة البيانات المحلية (SQLite) هي المصدر الأساسي. استعادة البيانات من نيون ستقوم باستبدال/تحديث البيانات المحلية بالنسخة السحابية. هل تريد المتابعة؟"
      );
      if (!ok) return;
    } else if (selectedDirection === "two-way") {
      const ok = window.confirm(
        "تنبيه: المزامنة الثنائية ستقوم بدمج البيانات من السحابة إلى الجهاز المحلي ثم الرفع. هل تريد المتابعة؟"
      );
      if (!ok) return;
    }
    await syncMutation.mutateAsync(selectedDirection);
  };

  const handleCreateBackup = async () => {
    await backupMutation.mutateAsync();
  };

  const handleRestoreFromFilename = async (filename: string) => {
    const ok = window.confirm(
      `هل أنت متأكد من استعادة قاعدة البيانات من النسخة:\n${filename}؟\nسيتم أخذ نسخة أمان تلقائية للوضع الحالي قبل الاستعادة.`
    );
    if (!ok) return;
    await restoreMutation.mutateAsync({ filename });
  };

  const handleRestoreFromFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const ok = window.confirm(
      `هل أنت متأكد من استعادة قاعدة البيانات من الملف:\n${file.name}؟\nسيتم أخذ نسخة أمان تلقائية للوضع الحالي قبل الاستعادة.`
    );
    if (!ok) return;
    await restoreMutation.mutateAsync({ file });
  };

  const handleDownloadBackup = async (filename: string) => {
    try {
      await downloadBackupFile(filename);
      toast.success("بدأ تحميل ملف النسخة الاحتياطية");
    } catch (err: any) {
      toast.error(err.message || "فشل تحميل الملف");
    }
  };

  const handleApplyUpdate = async () => {
    try {
      const res = await updateMutation.mutateAsync();
      if (res && res.logs) {
        setUpdateLogs(res.logs);
      }
    } catch (err: any) {
      setUpdateLogs([`[خطأ] ${err.message || "فشلت عملية التحديث"}`]);
    }
  };

  const tableLabels: Record<string, string> = {
    customers: "العملاء",
    products: "المنتجات والمخزون",
    invoices: "فواتير المبيعات",
    invoice_items: "بنود الفواتير",
    customer_transactions: "المعاملات المالية والأقساط",
    expenses: "المصروفات وفواتير الشراء",
    orders: "طلبات الحجز المسبق",
    installment_plan_configs: "خطط التقسيط المعرفة",
    users: "المستخدمين والموظفين",
    categories: "أقسام وتصنيفات المنتجات",
  };

  return (
    <div className="space-y-6 text-right" dir="rtl">
      <PageHeader
        title="صحة النظام ومزامنة البيانات"
        description="مراقبة الاتصال السحابي، المزامنة مع نيون، إدارة النسخ الاحتياطية، وتحديثات التطبيق"
      />

      {/* Top Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Cloud Connection */}
        <Card className="border-border/60 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium">الاتصال بالسحاب (Neon)</CardTitle>
            {health?.online ? (
              <Cloud className="h-5 w-5 text-emerald-500 animate-pulse" />
            ) : (
              <CloudOff className="h-5 w-5 text-muted-foreground" />
            )}
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold flex items-center gap-2">
              {healthLoading ? (
                "جاري الفحص..."
              ) : health?.online ? (
                <>
                  <span className="text-emerald-600 dark:text-emerald-400">متصل بالإنترنت</span>
                  {health.latencyMs && (
                    <Badge variant="outline" className="text-xs text-muted-foreground">
                      {health.latencyMs} ms
                    </Badge>
                  )}
                </>
              ) : (
                <span className="text-amber-600 dark:text-amber-400">يعمل محلياً (أوفلاين)</span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {health?.online
                ? "قاعدة بيانات PostgreSQL السحابية جاهزة للمزامنة"
                : "تطبيقك يعمل محلياً بالكامل دون انقطاع"}
            </p>
          </CardContent>
        </Card>

        {/* Local Database */}
        <Card className="border-border/60 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium">قاعدة البيانات المحلية</CardTitle>
            <Database className="h-5 w-5 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold text-foreground">
              {health?.localDb.sizeFormatted || "جاري التحميل..."}
            </div>
            <div className="flex items-center gap-1.5 mt-1">
              <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-600 text-xs font-semibold">
                SQLite نشطة وسليمة
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Last Sync */}
        <Card className="border-border/60 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium">آخر مزامنة سحابية</CardTitle>
            <Clock className="h-5 w-5 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-base font-bold text-foreground">
              {health?.lastSync?.timestamp
                ? new Date(health.lastSync.timestamp).toLocaleString("ar-EG", {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "لم تتم بعد"}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {health?.lastSync ? (
                <span className="text-emerald-600">✓ مكتملة بنجاح ({health.lastSync.direction})</span>
              ) : (
                "اضغط على مزامنة الآن للمزامنة"
              )}
            </p>
          </CardContent>
        </Card>

        {/* App Version / Update Status */}
        <Card className="border-border/60 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium">تحديثات التطبيق</CardTitle>
            <GitBranch className="h-5 w-5 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-base font-bold">
              {updatesLoading || updatesFetching ? (
                "جاري الفحص..."
              ) : hasUpdates ? (
                <span className="text-blue-600 font-bold flex items-center gap-1">
                  <RefreshCw className="h-4 w-4 animate-spin text-blue-500" />
                  تحديث متاح للتحميل
                </span>
              ) : (
                <span className="text-emerald-600">✓ أحدث إصدار مثبت</span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {updateStatus?.backend.currentCommit
                ? `Commit #${updateStatus.backend.currentCommit}`
                : "جاهز للفحص"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs Section */}
      <Tabs defaultValue="sync" className="space-y-4">
        <TabsList className="bg-muted/70 p-1">
          <TabsTrigger value="sync" className="gap-2 font-bold">
            <ArrowUpDown className="h-4 w-4" />
            مزامنة البيانات
          </TabsTrigger>
          <TabsTrigger value="backups" className="gap-2 font-bold">
            <ShieldCheck className="h-4 w-4" />
            النسخ الاحتياطي المحلي
          </TabsTrigger>
          <TabsTrigger value="updates" className="gap-2 font-bold">
            <RefreshCw className="h-4 w-4" />
            تحديثات التطبيق
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: SYNC */}
        <TabsContent value="sync" className="space-y-6">
          {/* Action Trigger Card */}
          <Card className="border-primary/20 bg-gradient-to-r from-background to-primary/5 shadow-sm">
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <CardTitle className="text-xl font-bold flex items-center gap-2">
                    <ArrowUpDown className="h-6 w-6 text-primary" />
                    مزامنة البيانات مع السحابة (Neon PostgreSQL)
                  </CardTitle>
                  <CardDescription className="mt-1">
                    تتيح لك المزامنة الحفاظ على بياناتك آمنة في السحاب ودمج المبيعات والعملاء دون أي تعارض أو فقدان.
                  </CardDescription>
                </div>

                <Button
                  size="lg"
                  onClick={handleSync}
                  disabled={syncMutation.isPending || !health?.online}
                  className="gap-2 font-bold text-base shadow-md shrink-0"
                >
                  <RefreshCw className={`h-5 w-5 ${syncMutation.isPending ? "animate-spin" : ""}`} />
                  {syncMutation.isPending ? "جاري المزامنة..." : "مزامنة البيانات الآن"}
                </Button>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Direction selector */}
              <div className="flex flex-wrap gap-2 pt-1">
                <Button
                  type="button"
                  variant={selectedDirection === "push" ? "default" : "outline"}
                  onClick={() => setSelectedDirection("push")}
                  className="gap-2 font-semibold"
                >
                  <Upload className="h-4 w-4" />
                  رفع إلى السحاب (نسخ احتياطي في نيون - الأساسي)
                </Button>
                <Button
                  type="button"
                  variant={selectedDirection === "pull" ? "destructive" : "outline"}
                  onClick={() => setSelectedDirection("pull")}
                  className="gap-2 font-semibold"
                >
                  <Download className="h-4 w-4" />
                  استعادة من السحاب (تنزيل من نيون للجهاز)
                </Button>
              </div>

              {/* Safety notice */}
              <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 p-3 flex items-start gap-3">
                <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="text-xs text-emerald-800 dark:text-emerald-300 space-y-1">
                  <div>
                    <span className="font-bold">قاعدة البيانات المحلية (SQLite) هي المصدر الأساسي:</span> الرفع إلى نيون يتم يدوياً بواسطة المدير كنسخة احتياطية سحابية آمنة.
                  </div>
                  {health?.backupDir && (
                    <div className="text-[11px] opacity-90">
                      يتم حفظ لقطة أمان محلية تلقائياً قبل أي مزامنة في: <code className="bg-emerald-500/20 px-1 rounded" dir="ltr">{health.backupDir}</code>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Record Comparison Grid */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg font-bold">مقارنة أعداد السجلات بين الجهاز والسحابة</CardTitle>
                <CardDescription>
                  مقارنة حية لعدد السجلات في قاعدة البيانات المحلية (SQLite) مقابل قاعدة بيانات نيون (Neon)
                </CardDescription>
              </div>
              <Button variant="ghost" size="sm" onClick={() => refetchHealth()} className="gap-1 text-xs">
                <RefreshCw className="h-3.5 w-3.5" />
                تحديث الأرقام
              </Button>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">نوع البيانات</TableHead>
                      <TableHead className="text-center font-bold">في الجهاز المحلي (SQLite)</TableHead>
                      <TableHead className="text-center font-bold">في السحابة (Neon)</TableHead>
                      <TableHead className="text-center">الحالة</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {Object.keys(tableLabels).map((key) => {
                      const localCount = health?.localStats?.[key] || 0;
                      const cloudCount = health?.cloudStats?.[key] || 0;
                      const isSynced = localCount === cloudCount && localCount > 0;

                      return (
                        <TableRow key={key}>
                          <TableCell className="font-semibold text-foreground">
                            {tableLabels[key] || key}
                          </TableCell>
                          <TableCell className="text-center font-mono font-bold text-base">
                            {localCount}
                          </TableCell>
                          <TableCell className="text-center font-mono font-bold text-base">
                            {health?.online ? cloudCount : "—"}
                          </TableCell>
                          <TableCell className="text-center">
                            {health?.online ? (
                              isSynced ? (
                                <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/30 gap-1">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  متطابق
                                </Badge>
                              ) : (
                                <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 border-amber-500/30 gap-1">
                                  <ArrowUpDown className="h-3.5 w-3.5" />
                                  بانتظار المزامنة
                                </Badge>
                              )
                            ) : (
                              <Badge variant="outline" className="text-muted-foreground">
                                غير متصل
                              </Badge>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: LOCAL BACKUPS */}
        <TabsContent value="backups" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <CardTitle className="text-lg font-bold flex items-center gap-2">
                  <HardDrive className="h-5 w-5 text-primary" />
                  النسخ الاحتياطية المحلية
                </CardTitle>
                <CardDescription className="flex flex-wrap items-center gap-1.5">
                  <FolderOpen className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span>مسار الحفظ السهل على الجهاز:</span>
                  <code className="bg-muted px-1.5 py-0.5 rounded text-foreground font-mono text-xs" dir="ltr">
                    {health?.backupDir || "~/Documents/LedgerBook-Backups"}
                  </code>
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".db"
                  className="hidden"
                  onChange={handleRestoreFromFile}
                />
                <Button
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={restoreMutation.isPending}
                  className="gap-2 font-semibold"
                >
                  <Upload className="h-4 w-4" />
                  {restoreMutation.isPending ? "جاري الاستعادة..." : "استعادة من ملف (.db)"}
                </Button>
                <Button
                  onClick={handleCreateBackup}
                  disabled={backupMutation.isPending}
                  className="gap-2 font-bold"
                >
                  <ShieldCheck className="h-4 w-4" />
                  {backupMutation.isPending ? "جاري الحفظ..." : "إنشاء نسخة احتياطية فورية"}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {backupsLoading ? (
                <div className="py-8 text-center text-muted-foreground">جاري تحميل قائمة النسخ...</div>
              ) : backups.length === 0 ? (
                <div className="py-8 text-center text-muted-foreground">
                  لا توجد نسخ احتياطية سابقة بعد. اضغط على الزر أعلاه لإنشاء أول لقطة.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-right">اسم ملف النسخة</TableHead>
                        <TableHead className="text-center">الحجم</TableHead>
                        <TableHead className="text-center">تاريخ الإنشاء</TableHead>
                        <TableHead className="text-center">الحالة</TableHead>
                        <TableHead className="text-center">إجراءات</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {backups.map((b) => (
                        <TableRow key={b.filename}>
                          <TableCell className="font-mono text-sm text-foreground">{b.filename}</TableCell>
                          <TableCell className="text-center font-semibold">{b.sizeFormatted}</TableCell>
                          <TableCell className="text-center text-muted-foreground">
                            {new Date(b.createdAt).toLocaleString("ar-EG")}
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge variant="outline" className="text-emerald-600 bg-emerald-500/10">
                              سليمة ومحفوظة
                            </Badge>
                          </TableCell>
                          <TableCell className="text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDownloadBackup(b.filename)}
                                className="gap-1 h-8 text-xs"
                                title="تنزيل نسخة على الجهاز"
                              >
                                <Download className="h-3.5 w-3.5" />
                                تنزيل
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleRestoreFromFilename(b.filename)}
                                disabled={restoreMutation.isPending}
                                className="gap-1 h-8 text-xs text-amber-600 hover:text-amber-700 hover:bg-amber-500/10"
                                title="استعادة قاعدة البيانات من هذه النسخة"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                استعادة
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: APP UPDATES */}
        <TabsContent value="updates" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <CardTitle className="text-lg font-bold flex items-center gap-2">
                  <GitBranch className="h-5 w-5 text-primary" />
                  تحديث المشروع من GitHub
                </CardTitle>
                <CardDescription>
                  سحب آخر التحديثات البرمجية لكل من الواجهة الأمامية والخادم الخلفي بنقرة زر واحدة
                </CardDescription>
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => refetchUpdates()}
                  disabled={updatesLoading || updatesFetching}
                  className="gap-1.5"
                >
                  <RefreshCw className={`h-4 w-4 ${updatesLoading || updatesFetching ? "animate-spin" : ""}`} />
                  فحص التحديثات
                </Button>
                <Button
                  onClick={handleApplyUpdate}
                  disabled={
                    updateMutation.isPending ||
                    updatesLoading ||
                    updatesFetching ||
                    !health?.online ||
                    !hasUpdates
                  }
                  className="gap-2 font-bold"
                >
                  <Download className="h-4 w-4" />
                  {updateMutation.isPending ? "جاري التحديث..." : "تحديث التطبيق الآن"}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg border bg-card space-y-2">
                  <h4 className="font-bold text-sm text-foreground">الخادم الخلفي (Backend)</h4>
                  <p className="text-xs text-muted-foreground">
                    الإصدار الحالي: <span className="font-mono font-bold">{updateStatus?.backend.currentCommit || "—"}</span>
                  </p>
                  <p className="text-xs">
                    الحالة:{" "}
                    {(updateStatus?.backend.behind || 0) > 0 ? (
                      <span className="text-blue-600 font-bold">
                        متأخر بـ {updateStatus?.backend.behind} تحديثات عن السحاب
                      </span>
                    ) : (
                      <span className="text-emerald-600 font-bold">محدث بالكامل</span>
                    )}
                  </p>
                </div>

                <div className="p-4 rounded-lg border bg-card space-y-2">
                  <h4 className="font-bold text-sm text-foreground">الواجهة الأمامية (Frontend)</h4>
                  <p className="text-xs text-muted-foreground">
                    الإصدار الحالي: <span className="font-mono font-bold">{updateStatus?.frontend.currentCommit || "—"}</span>
                  </p>
                  <p className="text-xs">
                    الحالة:{" "}
                    {(updateStatus?.frontend.behind || 0) > 0 ? (
                      <span className="text-blue-600 font-bold">
                        متأخر بـ {updateStatus?.frontend.behind} تحديثات عن السحاب
                      </span>
                    ) : (
                      <span className="text-emerald-600 font-bold">محدث بالكامل</span>
                    )}
                  </p>
                </div>
              </div>

              {/* Output Log Console */}
              {updateLogs.length > 0 && (
                <div className="mt-4 p-4 rounded-lg bg-zinc-950 text-zinc-100 font-mono text-xs space-y-1 overflow-x-auto shadow-inner">
                  <div className="flex items-center gap-2 text-zinc-400 pb-2 border-b border-zinc-800">
                    <Terminal className="h-4 w-4 text-emerald-400" />
                    <span>سجل عملية التحديث:</span>
                  </div>
                  {updateLogs.map((log, idx) => (
                    <div key={idx} className="whitespace-pre-wrap leading-relaxed">
                      {log}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
