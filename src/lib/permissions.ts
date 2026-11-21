export type PermissionKey =
  | "dashboard.view"
  | "pos.view"
  | "invoices.view"
  | "invoices.return"
  | "customers.view"
  | "customers.manage"
  | "customers.payment"
  | "revenue.view"
  | "inventory.view"
  | "inventory.manage"
  | "expenses.view"
  | "expenses.manage"
  | "orders.view"
  | "orders.manage"
  | "reports.view"
  | "system.health"
  | "users.manage"
  | "settings.manage";

export interface PermissionItem {
  key: PermissionKey;
  label: string;
  description: string;
}

export interface PermissionGroup {
  id: string;
  label: string;
  description: string;
  permissions: PermissionItem[];
}

export const PERMISSION_GROUPS: PermissionGroup[] = [
  {
    id: "dashboard",
    label: "لوحة التحكم",
    description: "إحصائيات المبيعات، الإيرادات والديون العامة",
    permissions: [
      {
        key: "dashboard.view",
        label: "عرض لوحة التحكم",
        description: "رؤية الإحصائيات والملخصات المالية وأحدث المعاملات",
      },
    ],
  },
  {
    id: "pos",
    label: "نقطة البيع (الكاشير)",
    description: "شاشة المبيعات السريعة وإنشاء فواتير نقدية وآجلة",
    permissions: [
      {
        key: "pos.view",
        label: "الوصول لنقطة البيع وإصدار الفواتير",
        description: "إضافة منتجات للسلة، إتمام عمليات البيع وطباعة الفواتير",
      },
    ],
  },
  {
    id: "invoices",
    label: "الفواتير والمبيعات",
    description: "سجل الفواتير وتفاصيلها وعمليات المرتجعات",
    permissions: [
      {
        key: "invoices.view",
        label: "عرض سجل وتفاصيل الفواتير",
        description: "استعراض الفواتير السابقة وطباعتها وفحص بنودها",
      },
      {
        key: "invoices.return",
        label: "إرجاع الفواتير ورد المبالغ",
        description: "استرجاع منتجات من فواتير مباعة وإعادة المبالغ للعميل",
      },
    ],
  },
  {
    id: "customers",
    label: "العملاء والحسابات",
    description: "إدارة بيانات العملاء، الديون، والتحصيل",
    permissions: [
      {
        key: "customers.view",
        label: "عرض قائمة العملاء وكشف الحساب",
        description: "البحث في العملاء واستعراض تفاصيل الديون والعمليات",
      },
      {
        key: "customers.manage",
        label: "إضافة وتعديل بيانات العملاء",
        description: "إنشاء عميل جديد، تعديل الاسم والهاتف وحدود الدين",
      },
      {
        key: "customers.payment",
        label: "تسجيل الدفعات وتحصيل الديون",
        description: "إيداع دفعات سداد الأقساط والديون النقدية والإلكترونية",
      },
    ],
  },
  {
    id: "revenue",
    label: "الإيرادات والمقبوضات",
    description: "سجل التدفقات المالية والمقبوضات اليومية والشهرية",
    permissions: [
      {
        key: "revenue.view",
        label: "عرض سجل الإيرادات",
        description: "متابعة المقبوضات النقدية والدفعات الإلكترونية",
      },
    ],
  },
  {
    id: "inventory",
    label: "المخزن والمنتجات",
    description: "إدارة المخزون، الأسعار، الباركود والتصنيفات",
    permissions: [
      {
        key: "inventory.view",
        label: "عرض المخزون وقائمة المنتجات",
        description: "استعراض المنتجات والكميات المتاحة وأسعار البيع",
      },
      {
        key: "inventory.manage",
        label: "إدارة المنتجات والتصنيفات",
        description: "إضافة منتج، تعديل الأسعار، تعديل المخزون، وإدارة الفئات",
      },
    ],
  },
  {
    id: "expenses",
    label: "المصروفات والمشتريات",
    description: "تسجيل المصروفات التشغيلية وفواتير توريد البضائع",
    permissions: [
      {
        key: "expenses.view",
        label: "عرض سجل المصروفات والمشتريات",
        description: "استعراض المصروفات وفواتير المشتريات من الموردين",
      },
      {
        key: "expenses.manage",
        label: "تسجيل مصروفات وفواتير توريد جديدة",
        description: "إضافة مصروف جديد وتوريد بضائع جديدة للمخزن",
      },
    ],
  },
  {
    id: "orders",
    label: "طلبات العملاء",
    description: "تسجيل الطلبات الخارجية ومتابعة حالتها",
    permissions: [
      {
        key: "orders.view",
        label: "عرض قائمة الطلبات",
        description: "استعراض طلبات العملاء وحالتها الحالية",
      },
      {
        key: "orders.manage",
        label: "إضافة وتحديث حالة الطلبات",
        description: "تسجيل طلب جديد وتغيير حالة الطلب (قيد التنفيذ / مكتمل)",
      },
    ],
  },
  {
    id: "reports",
    label: "التقارير المالية",
    description: "التقارير التحليلية، الأرباح، وأداء المبيعات",
    permissions: [
      {
        key: "reports.view",
        label: "عرض التقارير والأرباح",
        description: "الاطلاع على تقارير الأرباح والخسائر والمنتجات الأكثر مبيعاً",
      },
    ],
  },
  {
    id: "system",
    label: "النظام والإدارة",
    description: "الصلاحيات الإدارية المتقدمة",
    permissions: [
      {
        key: "system.health",
        label: "صحة النظام والمزامنة السحابية",
        description: "مراقبة النسخ الاحتياطية ومزامنة البيانات السحابية",
      },
      {
        key: "users.manage",
        label: "إدارة المستخدمين والصلاحيات",
        description: "إضافة وتعديل حسابات الموظفين وتعيين الصلاحيات",
      },
      {
        key: "settings.manage",
        label: "الإعدادات العامة وخطط التقسيط",
        description: "تعديل إعدادات النظام وتخصيص خطط التقسيط والفوائد",
      },
    ],
  },
];

export const ALL_PERMISSIONS: PermissionKey[] = PERMISSION_GROUPS.flatMap((g) =>
  g.permissions.map((p) => p.key)
);

export interface RolePreset {
  id: string;
  name: string;
  description: string;
  permissions: PermissionKey[];
}

export const ROLE_PRESETS: RolePreset[] = [
  {
    id: "cashier",
    name: "كاشير ومبيعات",
    description: "البيع المباشر، الفواتير، استعراض العملاء وتسجيل الدفعات",
    permissions: [
      "pos.view",
      "invoices.view",
      "customers.view",
      "customers.payment",
    ],
  },
  {
    id: "storekeeper",
    name: "أمين مخزن ومشتريات",
    description: "إدارة المنتجات والمخزون، وتوريد المشتريات والمصروفات",
    permissions: [
      "inventory.view",
      "inventory.manage",
      "expenses.view",
      "expenses.manage",
    ],
  },
  {
    id: "accountant",
    name: "محاسب مالي",
    description: "لوحة التحكم، الفواتير، الإيرادات، المصروفات والتقارير",
    permissions: [
      "dashboard.view",
      "invoices.view",
      "customers.view",
      "customers.payment",
      "revenue.view",
      "expenses.view",
      "reports.view",
    ],
  },
  {
    id: "customer_service",
    name: "خدمة عملاء وطلبات",
    description: "إدارة العملاء واستقبال الطلبات الخاصة ومتابعتها",
    permissions: [
      "customers.view",
      "customers.manage",
      "orders.view",
      "orders.manage",
    ],
  },
  {
    id: "admin",
    name: "كامل الصلاحيات (مدير)",
    description: "وصول كامل لجميع صفحات وإجراءات النظام",
    permissions: [...ALL_PERMISSIONS],
  },
];
