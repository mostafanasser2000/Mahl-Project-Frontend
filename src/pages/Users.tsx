import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { AR } from "@/lib/constants";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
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
  UserPlus,
  Users,
  Loader2,
  Shield,
  User,
  Pencil,
  Trash2,
  Sparkles,
  CheckCheck,
  RotateCcw,
  Info,
  Key,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import {
  PermissionKey,
  PERMISSION_GROUPS,
  ROLE_PRESETS,
  ALL_PERMISSIONS,
} from "@/lib/permissions";

interface UserProfile {
  id: string | number;
  user_id: string | number;
  username: string;
  full_name: string | null;
  created_at: string;
  role?: "admin" | "worker";
  permissions?: PermissionKey[];
  is_active: boolean;
}

interface PermissionSelectorProps {
  selectedPermissions: PermissionKey[];
  onChange: (permissions: PermissionKey[]) => void;
  isAdmin: boolean;
}

function PermissionSelector({
  selectedPermissions,
  onChange,
  isAdmin,
}: PermissionSelectorProps) {
  if (isAdmin) {
    return (
      <div className="rounded-lg border border-primary/20 bg-primary/5 p-4 text-center">
        <Shield className="mx-auto h-8 w-8 text-primary mb-2" />
        <h4 className="font-semibold text-primary">حساب مسؤول النظام (المدير)</h4>
        <p className="text-xs text-muted-foreground mt-1">
          حساب المدير يمتلك تلقائياً جميع الصلاحيات في النظام بما فيها صحة النظام، الإعدادات، وإدارة المستخدمين.
        </p>
      </div>
    );
  }

  const togglePermission = (key: PermissionKey) => {
    if (selectedPermissions.includes(key)) {
      onChange(selectedPermissions.filter((k) => k !== key));
    } else {
      onChange([...selectedPermissions, key]);
    }
  };

  const toggleGroup = (keys: PermissionKey[]) => {
    const allSelected = keys.every((k) => selectedPermissions.includes(k));
    if (allSelected) {
      onChange(selectedPermissions.filter((k) => !keys.includes(k)));
    } else {
      const combined = Array.from(new Set([...selectedPermissions, ...keys]));
      onChange(combined);
    }
  };

  const applyPreset = (presetPerms: PermissionKey[]) => {
    onChange([...presetPerms]);
    toast.success("تم تطبيق قالب الصلاحيات");
  };

  return (
    <div className="space-y-4">
      {/* Quick Presets */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
          <Sparkles className="h-3.5 w-3.5 text-amber-500" />
          <span>قوالب صلاحيات جاهزة وسريعة:</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {ROLE_PRESETS.filter((p) => p.id !== "admin").map((preset) => (
            <Button
              key={preset.id}
              type="button"
              variant="outline"
              size="sm"
              className="text-xs h-8 gap-1.5"
              onClick={() => applyPreset(preset.permissions)}
            >
              <span>{preset.name}</span>
            </Button>
          ))}
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="text-xs h-8 gap-1 text-primary"
            onClick={() => onChange([...ALL_PERMISSIONS])}
          >
            <CheckCheck className="h-3.5 w-3.5" />
            تحديد الكل
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-xs h-8 gap-1 text-muted-foreground hover:text-destructive"
            onClick={() => onChange([])}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            تفريغ
          </Button>
        </div>
      </div>

      {/* Permission Groups List */}
      <ScrollArea className="h-72 rounded-md border p-3">
        <div className="space-y-4 pr-1">
          {PERMISSION_GROUPS.map((group) => {
            const groupKeys = group.permissions.map((p) => p.key);
            const isAllGroupSelected = groupKeys.every((k) =>
              selectedPermissions.includes(k)
            );
            const isSomeGroupSelected =
              !isAllGroupSelected &&
              groupKeys.some((k) => selectedPermissions.includes(k));

            return (
              <div
                key={group.id}
                className="rounded-lg border bg-card/60 p-3 shadow-sm transition-all hover:bg-card"
              >
                {/* Group Header */}
                <div className="flex items-center justify-between border-b pb-2 mb-2">
                  <div>
                    <h5 className="font-semibold text-sm">{group.label}</h5>
                    <p className="text-xs text-muted-foreground">
                      {group.description}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs px-2"
                    onClick={() => toggleGroup(groupKeys)}
                  >
                    {isAllGroupSelected ? "إلغاء تحديد الكل" : "تحديد الكل"}
                  </Button>
                </div>

                {/* Group Items */}
                <div className="grid gap-2 sm:grid-cols-2 pt-1">
                  {group.permissions.map((perm) => {
                    const isChecked = selectedPermissions.includes(perm.key);
                    return (
                      <div
                        key={perm.key}
                        onClick={() => togglePermission(perm.key)}
                        className={`flex items-start gap-2.5 rounded-md p-2 cursor-pointer transition-colors border ${
                          isChecked
                            ? "bg-primary/5 border-primary/30"
                            : "hover:bg-muted/50 border-transparent"
                        }`}
                      >
                        <Checkbox
                          id={`perm-${perm.key}`}
                          checked={isChecked}
                          onCheckedChange={() => togglePermission(perm.key)}
                          className="mt-0.5"
                        />
                        <div className="space-y-0.5 leading-none">
                          <label
                            htmlFor={`perm-${perm.key}`}
                            className="text-xs font-medium cursor-pointer"
                          >
                            {perm.label}
                          </label>
                          <p className="text-[11px] text-muted-foreground line-clamp-1">
                            {perm.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </ScrollArea>
      <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
        <span>الصلاحيات المحددة:</span>
        <Badge variant="secondary" className="font-mono">
          {selectedPermissions.length} من {ALL_PERMISSIONS.length}
        </Badge>
      </div>
    </div>
  );
}

export default function UsersPage() {
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [userToDelete, setUserToDelete] = useState<UserProfile | null>(null);

  const [editForm, setEditForm] = useState({
    fullName: "",
    password: "",
    role: "worker" as "admin" | "worker",
    is_active: true,
    permissions: [] as PermissionKey[],
  });

  const [newUser, setNewUser] = useState({
    username: "",
    password: "",
    fullName: "",
    role: "worker" as "admin" | "worker",
    permissions: [] as PermissionKey[],
  });

  const { data: users = [], isLoading } = useQuery({
    queryKey: ["users"],
    queryFn: () => api.get<UserProfile[]>("/users"),
  });

  const updateUserMutation = useMutation({
    mutationFn: ({ id, data }: { id: string | number; data: typeof editForm }) =>
      api.put(`/users/${id}`, data),
    onSuccess: () => {
      toast.success("تم تحديث بيانات المستخدم وصلاحياته بنجاح");
      queryClient.invalidateQueries({ queryKey: ["users"] });
      setEditingUser(null);
    },
    onError: (error: Error) => {
      toast.error(error.message || "فشل في تحديث البيانات");
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: (id: string | number) => api.delete(`/users/${id}`),
    onSuccess: () => {
      toast.success("تم حذف المستخدم بنجاح");
      queryClient.invalidateQueries({ queryKey: ["users"] });
      setUserToDelete(null);
    },
    onError: (error: Error) => {
      toast.error(error.message || "فشل في حذف المستخدم");
    },
  });

  const createUserMutation = useMutation({
    mutationFn: (userData: typeof newUser) => api.post("/users", userData),
    onSuccess: () => {
      toast.success("تم إنشاء المستخدم وتعيين صلاحياته بنجاح");
      queryClient.invalidateQueries({ queryKey: ["users"] });
      setIsDialogOpen(false);
      setNewUser({
        username: "",
        password: "",
        fullName: "",
        role: "worker",
        permissions: [],
      });
    },
    onError: (error: Error) => {
      toast.error(error.message || "فشل في إنشاء المستخدم");
    },
  });

  const openEdit = (user: UserProfile) => {
    setEditingUser(user);
    setEditForm({
      fullName: user.full_name || "",
      password: "",
      role: user.role === "admin" ? "admin" : "worker",
      is_active: user.is_active,
      permissions: user.permissions || [],
    });
  };

  const handleUpdateUser = () => {
    if (!editingUser) return;
    updateUserMutation.mutate({ id: editingUser.id, data: editForm });
  };

  const handleCreateUser = () => {
    if (!newUser.username.trim()) {
      toast.error("اسم المستخدم مطلوب");
      return;
    }
    if (newUser.username.trim().length < 3) {
      toast.error("اسم المستخدم يجب أن يكون 3 أحرف على الأقل");
      return;
    }
    if (!newUser.password.trim()) {
      toast.error("كلمة المرور مطلوبة");
      return;
    }
    if (newUser.password.length < 6) {
      toast.error("كلمة المرور يجب أن تكون 6 أحرف على الأقل");
      return;
    }
    createUserMutation.mutate(newUser);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="إدارة المستخدمين والصلاحيات"
        description="إضافة وتعديل حسابات الموظفين وتخصيص صلاحيات الوصول لكل مستخدم"
        actions={
          <Button onClick={() => setIsDialogOpen(true)}>
            <UserPlus className="ml-2 h-4 w-4" />
            إضافة مستخدم جديد
          </Button>
        }
      />

      <Card>
        {isLoading ? (
          <div className="flex items-center justify-center h-48">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : users.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
            <Users className="h-12 w-12 mb-4" />
            <p>لا يوجد مستخدمين</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">اسم المستخدم</TableHead>
                  <TableHead className="text-right">الاسم الكامل</TableHead>
                  <TableHead className="text-right">الدور</TableHead>
                  <TableHead className="text-right">الصلاحيات الممنوحة</TableHead>
                  <TableHead className="text-right">الحالة</TableHead>
                  <TableHead className="text-right">تاريخ الإنشاء</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => {
                  const perms = user.permissions || [];
                  const isAdmin = user.role === "admin";

                  return (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">{user.username}</TableCell>
                      <TableCell>{user.full_name || "-"}</TableCell>
                      <TableCell>
                        <Badge
                          variant={isAdmin ? "default" : "secondary"}
                          className="gap-1"
                        >
                          {isAdmin ? (
                            <Shield className="h-3 w-3" />
                          ) : (
                            <User className="h-3 w-3" />
                          )}
                          {isAdmin ? AR.auth.adminRole : AR.auth.workerRole}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {isAdmin ? (
                          <Badge variant="outline" className="gap-1 border-primary/50 text-primary">
                            <Shield className="h-3 w-3" />
                            كامل الصلاحيات
                          </Badge>
                        ) : perms.length === 0 ? (
                          <Badge variant="outline" className="text-muted-foreground">
                            لا توجد صلاحيات
                          </Badge>
                        ) : (
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 text-xs gap-1.5"
                              >
                                <Key className="h-3 w-3 text-primary" />
                                {perms.length} صلاحيات
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-80 p-3 text-right" align="start">
                              <h5 className="font-semibold text-xs border-b pb-2 mb-2">
                                الصلاحيات الممنوحة لـ {user.username}:
                              </h5>
                              <div className="flex flex-wrap gap-1 max-h-48 overflow-y-auto">
                                {perms.map((p) => {
                                  const match = PERMISSION_GROUPS.flatMap(
                                    (g) => g.permissions
                                  ).find((item) => item.key === p);
                                  return (
                                    <Badge
                                      key={p}
                                      variant="secondary"
                                      className="text-[11px]"
                                    >
                                      {match?.label || p}
                                    </Badge>
                                  );
                                })}
                              </div>
                            </PopoverContent>
                          </Popover>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={user.is_active ? "default" : "outline"}>
                          {user.is_active ? "نشط" : "معطل"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {new Date(user.created_at).toLocaleDateString("ar-SA")}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEdit(user)}
                            title="تعديل المستخدم والصلاحيات"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          {!isAdmin &&
                            String(user.id) !== String(currentUser?.id) && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                onClick={() => setUserToDelete(user)}
                                title="حذف المستخدم"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>

      {/* Edit User Dialog */}
      <Dialog open={!!editingUser} onOpenChange={(open) => !open && setEditingUser(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Pencil className="h-5 w-5" />
              تعديل المستخدم والصلاحيات: {editingUser?.username}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="edit-fullname">الاسم الكامل</Label>
                <Input
                  id="edit-fullname"
                  value={editForm.fullName}
                  onChange={(e) =>
                    setEditForm({ ...editForm, fullName: e.target.value })
                  }
                  placeholder="أدخل الاسم الكامل"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-role">الدور الوظيفي</Label>
                <Select
                  value={editForm.role}
                  onValueChange={(val: "admin" | "worker") =>
                    setEditForm({ ...editForm, role: val })
                  }
                >
                  <SelectTrigger id="edit-role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="worker">
                      <span className="flex items-center gap-2">
                        <User className="h-4 w-4" />
                        {AR.auth.workerRole}
                      </span>
                    </SelectItem>
                    <SelectItem value="admin">
                      <span className="flex items-center gap-2">
                        <Shield className="h-4 w-4" />
                        {AR.auth.adminRole}
                      </span>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="edit-password">كلمة المرور الجديدة</Label>
                <Input
                  id="edit-password"
                  type="password"
                  value={editForm.password}
                  onChange={(e) =>
                    setEditForm({ ...editForm, password: e.target.value })
                  }
                  placeholder="اتركه فارغاً للإبقاء على الحالية"
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border p-3 mt-6">
                <Label htmlFor="edit-active" className="cursor-pointer text-xs font-medium">
                  حالة الحساب (نشط)
                </Label>
                <Switch
                  id="edit-active"
                  dir="ltr"
                  checked={editForm.is_active}
                  onCheckedChange={(checked) =>
                    setEditForm({ ...editForm, is_active: checked })
                  }
                />
              </div>
            </div>

            {/* Permission Selector */}
            <div className="pt-2 border-t">
              <Label className="text-sm font-semibold mb-2 block">
                تخصيص صلاحيات الوصول والإجراءات
              </Label>
              <PermissionSelector
                selectedPermissions={editForm.permissions}
                onChange={(perms) =>
                  setEditForm({ ...editForm, permissions: perms })
                }
                isAdmin={editForm.role === "admin"}
              />
            </div>
          </div>

          <DialogFooter className="gap-2 pt-2 border-t">
            <Button
              variant="outline"
              onClick={() => setEditingUser(null)}
              disabled={updateUserMutation.isPending}
            >
              {AR.common.cancel}
            </Button>
            <Button
              onClick={handleUpdateUser}
              disabled={updateUserMutation.isPending}
            >
              {updateUserMutation.isPending ? (
                <>
                  <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                  جاري الحفظ...
                </>
              ) : (
                "حفظ التغييرات"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add User Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5" />
              إضافة مستخدم وتعيين الصلاحيات
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="new-username">اسم المستخدم *</Label>
                <Input
                  id="new-username"
                  value={newUser.username}
                  onChange={(e) =>
                    setNewUser({ ...newUser, username: e.target.value })
                  }
                  placeholder="أدخل اسم المستخدم"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="new-fullname">الاسم الكامل</Label>
                <Input
                  id="new-fullname"
                  value={newUser.fullName}
                  onChange={(e) =>
                    setNewUser({ ...newUser, fullName: e.target.value })
                  }
                  placeholder="أدخل الاسم الكامل"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="new-password">كلمة المرور *</Label>
                <Input
                  id="new-password"
                  type="password"
                  value={newUser.password}
                  onChange={(e) =>
                    setNewUser({ ...newUser, password: e.target.value })
                  }
                  placeholder="6 أحرف على الأقل"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="new-role">الدور الوظيفي</Label>
                <Select
                  value={newUser.role}
                  onValueChange={(value: "admin" | "worker") =>
                    setNewUser({ ...newUser, role: value })
                  }
                >
                  <SelectTrigger id="new-role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="worker">
                      <span className="flex items-center gap-2">
                        <User className="h-4 w-4" />
                        {AR.auth.workerRole}
                      </span>
                    </SelectItem>
                    <SelectItem value="admin">
                      <span className="flex items-center gap-2">
                        <Shield className="h-4 w-4" />
                        {AR.auth.adminRole}
                      </span>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Permission Selector */}
            <div className="pt-2 border-t">
              <Label className="text-sm font-semibold mb-2 block">
                تحديد الصلاحيات والصفحات المسموح بها للمستخدم
              </Label>
              <PermissionSelector
                selectedPermissions={newUser.permissions}
                onChange={(perms) =>
                  setNewUser({ ...newUser, permissions: perms })
                }
                isAdmin={newUser.role === "admin"}
              />
            </div>
          </div>

          <DialogFooter className="gap-2 pt-2 border-t">
            <Button
              variant="outline"
              onClick={() => setIsDialogOpen(false)}
              disabled={createUserMutation.isPending}
            >
              {AR.common.cancel}
            </Button>
            <Button
              onClick={handleCreateUser}
              disabled={createUserMutation.isPending}
            >
              {createUserMutation.isPending ? (
                <>
                  <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                  جاري الإنشاء...
                </>
              ) : (
                "إنشاء المستخدم"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete User Confirmation Dialog */}
      <AlertDialog
        open={!!userToDelete}
        onOpenChange={(open) => !open && setUserToDelete(null)}
      >
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <Trash2 className="h-5 w-5" />
              تأكيد حذف المستخدم
            </AlertDialogTitle>
            <AlertDialogDescription className="text-base text-muted-foreground pt-2">
              هل أنت متأكد من رغبتك في حذف حساب المستخدم{" "}
              <strong className="text-foreground font-bold">
                "{userToDelete?.username}"
              </strong>
              {userToDelete?.full_name ? ` (${userToDelete.full_name})` : ""}؟
              <br />
              <span className="text-xs text-destructive/80 mt-2 block">
                ملاحظة: سيتم حذف هذا الحساب نهائياً، مع الحفاظ على أي فواتير أو معاملات مسجلة ونقل إسنادها للمدير تلقائياً.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel disabled={deleteUserMutation.isPending}>
              {AR.common.cancel}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => userToDelete && deleteUserMutation.mutate(userToDelete.id)}
              disabled={deleteUserMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteUserMutation.isPending ? (
                <>
                  <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                  جاري الحذف...
                </>
              ) : (
                "تأكيد الحذف"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
