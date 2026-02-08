// Gas Brand Types
export type GasBrand = 'Pro Gas' | 'Sea Gas';

// Cylinder Size Types
export type CylinderSize = '6kg' | '13kg' | '50kg';

// Sale Type
export type SaleType = 'Refill' | 'Outright';

// User Role
export type UserRole = 'admin' | 'user';

// Expense Category
export type ExpenseCategory = 
  | 'Lunch' 
  | 'Fuel' 
  | 'Salary' 
  | 'Casual Labour' 
  | 'Rent' 
  | 'Vehicle Repair' 
  | 'Miscellaneous';

// Gas Product
export interface GasProduct {
  id: string;
  brand: GasBrand;
  size: CylinderSize;
  active: boolean;
}

// Price Configuration
export interface PriceConfig {
  id: string;
  cylinderSize: CylinderSize;
  saleType: SaleType;
  buyPrice: number;
  sellPrice: number;
  updatedAt: string;
}

// Stock
export interface Stock {
  id: string;
  productId: string;
  brand: GasBrand;
  size: CylinderSize;
  quantityAvailable: number;
  lastUpdated: string;
}

// Sales Entry
export interface SalesEntry {
  id: string;
  date: string;
  productId: string;
  brand: GasBrand;
  size: CylinderSize;
  saleType: SaleType;
  quantitySold: number;
  buyPrice: number;
  sellPrice: number;
  calculatedRevenue: number;
  calculatedCost: number;
  calculatedProfit: number;
  createdBy: string;
  createdAt: string;
}

// Expense Entry
export interface ExpenseEntry {
  id: string;
  date: string;
  category: ExpenseCategory;
  amount: number;
  description: string;
  createdBy: string;
  createdAt: string;
}

// User
export interface User {
  id: string;
  username: string;
  password: string; // Hashed
  role: UserRole;
  name: string;
  active: boolean;
  createdAt: string;
}

// Audit Log
export interface AuditLog {
  id: string;
  action: string;
  entityType: 'sales' | 'expense' | 'stock' | 'price' | 'user';
  entityId: string;
  userId: string;
  username: string;
  timestamp: string;
  details: string;
}

// Daily Summary
export interface DailySummary {
  date: string;
  totalSalesRevenue: number;
  totalCostOfGasSold: number;
  totalExpenses: number;
  netProfit: number;
  totalUnitsSold: number;
}

// Monthly Summary
export interface MonthlySummary {
  year: number;
  month: number;
  totalSalesRevenue: number;
  totalCostOfGasSold: number;
  totalExpenses: number;
  netProfit: number;
  totalUnitsSold: number;
  expenseBreakdown: Record<ExpenseCategory, number>;
}

// Dashboard Metrics
export interface DashboardMetrics {
  todaySales: {
    units: number;
    value: number;
  };
  todayExpenses: number;
  todayProfit: number;
  monthToDateProfit: number;
  lowStockItems: Stock[];
  recentSales: SalesEntry[];
  recentExpenses: ExpenseEntry[];
}

// Stock Entry (for stock management)
export interface StockEntry {
  id: string;
  date: string;
  productId: string;
  brand: GasBrand;
  size: CylinderSize;
  quantityAdded: number;
  previousStock: number;
  newStock: number;
  notes: string;
  createdBy: string;
  createdAt: string;
}
