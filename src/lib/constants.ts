// Arabic UI Labels Dictionary
export const AR = {
  // Navigation
  nav: {
    dashboard: "لوحة التحكم",
    inventory: "المخزون",
    pos: "نقطة البيع",
    customers: "العملاء",
    reports: "التقارير",
    settings: "الإعدادات",
    logout: "تسجيل الخروج",
  },

  // Common
  common: {
    add: "إضافة",
    edit: "تعديل",
    delete: "حذف",
    save: "حفظ",
    cancel: "إلغاء",
    search: "بحث",
    filter: "تصفية",
    all: "الكل",
    currency: "ج.م",
    noData: "لا توجد بيانات",
    loading: "جاري التحميل...",
    confirm: "تأكيد",
    close: "إغلاق",
    actions: "الإجراءات",
    date: "التاريخ",
    amount: "المبلغ",
    total: "الإجمالي",
    details: "التفاصيل",
  },

  // Dashboard
  dashboard: {
    title: "لوحة التحكم",
    welcomeBack: "مرحباً بك",
    todaySales: "مبيعات اليوم",
    todayExpenses: "مصروفات اليوم",
    netProfit: "صافي الربح",
    totalDebt: "إجمالي الديون",
    recentTransactions: "آخر المعاملات",
    lowStock: "منتجات قاربت على النفاد",
    quickActions: "إجراءات سريعة",
    newRevenue: "إيراد جديد",
    addProduct: "إضافة منتج",
    addCustomer: "إضافة عميل",
    receivePayment: "استلام دفعة",
  },

  // Inventory
  inventory: {
    title: "إدارة المخزون",
    addProduct: "إضافة منتج جديد",
    productName: "اسم المنتج",
    barcode: "الباركود",
    category: "الفئة",
    buyPrice: "سعر الشراء",
    sellPrice: "سعر البيع",
    sellPriceCash: "سعر كاش",
    sellPriceCredit: "سعر آجل",
    stock: "الكمية",
    lowStockAlert: "تنبيه نقص المخزون",
    outOfStock: "نفذ من المخزون",
    inStock: "متوفر",
    profit: "الربح",
    productImage: "صورة المنتج",
  },

  // POS
  pos: {
    title: "نقطة البيع",
    cart: "سلة المشتريات",
    addToCart: "أضف للسلة",
    removeFromCart: "إزالة",
    subtotal: "المجموع الفرعي",
    discount: "الخصم",
    grandTotal: "الإجمالي النهائي",
    checkout: "إتمام البيع",
    selectCustomer: "اختر العميل",
    cashSale: "بيع نقدي",
    creditSale: "بيع بالدين",
    paymentMethod: "طريقة الدفع",
    cash: "نقداً",
    credit: "آجل",
    printReceipt: "طباعة الفاتورة",
    clearCart: "إفراغ السلة",
    quantity: "الكمية",
    itemsCount: "عدد المنتجات",
  },

  // Customers
  customers: {
    title: "إدارة العملاء",
    addCustomer: "إضافة عميل جديد",
    customerName: "اسم العميل",
    customerNumber: "رقم العميل",
    phone: "رقم الهاتف",
    currentDebt: "الدين الحالي",
    totalPurchases: "إجمالي المشتريات",
    lastTransaction: "آخر معاملة",
    ledger: "دفتر الحساب",
    addPayment: "إضافة دفعة",
    paymentHistory: "سجل العمليات",
    purchaseHistory: "سجل المشتريات",
    transactionType: {
      purchase: "شراء بالآجل",
      payment: "دفعة",
    },
    noDebt: "لا يوجد دين",
  },

  // Reports (Admin only)
  reports: {
    title: "التقارير",
    dailyReport: "التقرير اليومي",
    monthlyReport: "التقرير الشهري",
    salesReport: "تقرير المبيعات",
    profitReport: "تقرير الأرباح",
    expensesReport: "تقرير المصروفات",
    exportPdf: "تصدير PDF",
    exportExcel: "تصدير Excel",
    dateRange: "الفترة الزمنية",
    from: "من",
    to: "إلى",
  },

  // Auth
  auth: {
    login: "تسجيل الدخول",
    username: "اسم المستخدم",
    password: "كلمة المرور",
    loginButton: "دخول",
    invalidCredentials: "بيانات الدخول غير صحيحة",
    adminRole: "مدير",
    workerRole: "موظف",
    users: "المستخدمين",
    addUser: "إضافة مستخدم",
  },

  // Messages
  messages: {
    success: "تمت العملية بنجاح",
    error: "حدث خطأ",
    confirmDelete: "هل أنت متأكد من الحذف؟",
    productAdded: "تم إضافة المنتج",
    productUpdated: "تم تحديث المنتج",
    customerAdded: "تم إضافة العميل",
    paymentReceived: "تم استلام الدفعة",
    invoiceCreated: "تم إنشاء الفاتورة",
    insufficientStock: "الكمية غير كافية في المخزون",
  },
} as const;

// Format currency
export const formatCurrency = (amount: number): string => {
  return `${amount.toLocaleString("ar-SA")} ${AR.common.currency}`;
};

// Format date in Arabic
export const formatDate = (date: Date | string): string => {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("ar-SA", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

// Format time in Arabic
export const formatTime = (date: Date | string): string => {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleTimeString("ar-SA", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

// Format invoice reference code (e.g. INV-0070)
export const formatInvoiceNumber = (
  id: number | string | undefined | null,
): string => {
  if (id === undefined || id === null || id === "") return "";
  const numericId = String(id).replace(/[^0-9]/g, "");
  return `INV-${numericId.padStart(4, "0")}`;
};

// Format receipt / revenue payment reference code (e.g. REC-0030)
export const formatReceiptNumber = (
  id: number | string | undefined | null,
): string => {
  if (id === undefined || id === null || id === "") return "";
  const numericId = String(id).replace(/[^0-9]/g, "");
  return `REC-${numericId.padStart(4, "0")}`;
};
