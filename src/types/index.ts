// Types for the shop management system

export type UserRole = "ADMIN" | "WORKER";

export interface User {
  id: string;
  username: string;
  role: UserRole;
}

export interface Category {
  id: string;
  name: string;
}

export interface Product {
  id: string;
  name: string;
  barcode?: string;
  buyPrice: number;
  sellPrice: number;
  stock: number;
  categoryId: string;
  category?: Category;
  isActive: boolean;
}

export interface Customer {
  id: string;
  name: string;
  phone?: string;
  totalDebt: number;
  monthlyInstallment?: number;
  createdAt: string;
}

export interface InvoiceItem {
  id: string;
  productId: string;
  product?: Product;
  quantity: number;
  price: number;
  cost: number;
}

export interface Invoice {
  updatedAt: string;
  id: string;
  createdAt: string;
  totalAmount: number;
  userId: string;
  user?: User;
  customerId?: string;
  customer?: Customer;
  items: InvoiceItem[];
}

export type TransactionType = "PURCHASE_ON_CREDIT" | "PAYMENT_INSTALLMENT";

export interface CustomerTransaction {
  id: string;
  createdAt: string;
  customerId: string;
  amount: number;
  type: TransactionType;
  note?: string;
  referenceId?: string;
}

export interface Expense {
  id: string;
  date: string;
  title: string;
  amount: number;
  userId: string;
}

// Cart types for POS
export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Cart {
  items: CartItem[];
  customerId?: string;
  discount: number;
}

// Stats types
export interface DailyStats {
  totalSales: number;
  totalExpenses: number;
  netProfit: number;
  totalDebt: number;
  invoicesCount: number;
}
