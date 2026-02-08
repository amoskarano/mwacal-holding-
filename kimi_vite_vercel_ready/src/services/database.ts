import type { 
  GasProduct, 
  PriceConfig, 
  Stock, 
  SalesEntry, 
  ExpenseEntry, 
  User, 
  AuditLog,
  StockEntry
} from '@/types';

// Database Keys
const DB_KEYS = {
  PRODUCTS: 'mwacal_products',
  PRICES: 'mwacal_prices',
  STOCK: 'mwacal_stock',
  SALES: 'mwacal_sales',
  EXPENSES: 'mwacal_expenses',
  USERS: 'mwacal_users',
  AUDIT_LOGS: 'mwacal_audit_logs',
  STOCK_ENTRIES: 'mwacal_stock_entries',
  CURRENT_USER: 'mwacal_current_user',
  INITIALIZED: 'mwacal_initialized'
};

// Initialize default data
export const initializeDatabase = (): void => {
  if (localStorage.getItem(DB_KEYS.INITIALIZED)) {
    return;
  }

  // Create default admin user
  const defaultAdmin: User = {
    id: 'admin-001',
    username: 'admin',
    password: 'admin123', // In production, this should be hashed
    role: 'admin',
    name: 'Administrator',
    active: true,
    createdAt: new Date().toISOString()
  };

  // Create default user
  const defaultUser: User = {
    id: 'user-001',
    username: 'user',
    password: 'user123',
    role: 'user',
    name: 'Sales Clerk',
    active: true,
    createdAt: new Date().toISOString()
  };

  // Create gas products (2 brands × 3 sizes = 6 products)
  const products: GasProduct[] = [
    { id: 'prod-001', brand: 'Pro Gas', size: '6kg', active: true },
    { id: 'prod-002', brand: 'Pro Gas', size: '13kg', active: true },
    { id: 'prod-003', brand: 'Pro Gas', size: '50kg', active: true },
    { id: 'prod-004', brand: 'Sea Gas', size: '6kg', active: true },
    { id: 'prod-005', brand: 'Sea Gas', size: '13kg', active: true },
    { id: 'prod-006', brand: 'Sea Gas', size: '50kg', active: true },
  ];

  // Create default prices (3 sizes × 2 sale types = 6 price configs)
  const prices: PriceConfig[] = [
    { id: 'price-001', cylinderSize: '6kg', saleType: 'Refill', buyPrice: 3500, sellPrice: 4200, updatedAt: new Date().toISOString() },
    { id: 'price-002', cylinderSize: '6kg', saleType: 'Outright', buyPrice: 28000, sellPrice: 32000, updatedAt: new Date().toISOString() },
    { id: 'price-003', cylinderSize: '13kg', saleType: 'Refill', buyPrice: 7500, sellPrice: 9000, updatedAt: new Date().toISOString() },
    { id: 'price-004', cylinderSize: '13kg', saleType: 'Outright', buyPrice: 55000, sellPrice: 62000, updatedAt: new Date().toISOString() },
    { id: 'price-005', cylinderSize: '50kg', saleType: 'Refill', buyPrice: 28000, sellPrice: 33000, updatedAt: new Date().toISOString() },
    { id: 'price-006', cylinderSize: '50kg', saleType: 'Outright', buyPrice: 180000, sellPrice: 200000, updatedAt: new Date().toISOString() },
  ];

  // Initialize stock with 0 quantity
  const stock: Stock[] = products.map(product => ({
    id: `stock-${product.id}`,
    productId: product.id,
    brand: product.brand,
    size: product.size,
    quantityAvailable: 0,
    lastUpdated: new Date().toISOString()
  }));

  // Save to localStorage
  localStorage.setItem(DB_KEYS.USERS, JSON.stringify([defaultAdmin, defaultUser]));
  localStorage.setItem(DB_KEYS.PRODUCTS, JSON.stringify(products));
  localStorage.setItem(DB_KEYS.PRICES, JSON.stringify(prices));
  localStorage.setItem(DB_KEYS.STOCK, JSON.stringify(stock));
  localStorage.setItem(DB_KEYS.SALES, JSON.stringify([]));
  localStorage.setItem(DB_KEYS.EXPENSES, JSON.stringify([]));
  localStorage.setItem(DB_KEYS.AUDIT_LOGS, JSON.stringify([]));
  localStorage.setItem(DB_KEYS.STOCK_ENTRIES, JSON.stringify([]));
  localStorage.setItem(DB_KEYS.INITIALIZED, 'true');
};

// Generic CRUD operations
const getItems = <T>(key: string): T[] => {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : [];
};

const setItems = <T>(key: string, items: T[]): void => {
  localStorage.setItem(key, JSON.stringify(items));
};

// User Operations
export const getUsers = (): User[] => getItems<User>(DB_KEYS.USERS);

export const getUserByUsername = (username: string): User | undefined => {
  const users = getUsers();
  return users.find(u => u.username === username && u.active);
};

export const getUserById = (id: string): User | undefined => {
  const users = getUsers();
  return users.find(u => u.id === id);
};

export const saveUser = (user: User): void => {
  const users = getUsers();
  const index = users.findIndex(u => u.id === user.id);
  if (index >= 0) {
    users[index] = user;
  } else {
    users.push(user);
  }
  setItems(DB_KEYS.USERS, users);
};

// Current User Session
export const setCurrentUser = (user: User | null): void => {
  if (user) {
    localStorage.setItem(DB_KEYS.CURRENT_USER, JSON.stringify(user));
  } else {
    localStorage.removeItem(DB_KEYS.CURRENT_USER);
  }
};

export const getCurrentUser = (): User | null => {
  const data = localStorage.getItem(DB_KEYS.CURRENT_USER);
  return data ? JSON.parse(data) : null;
};

// Product Operations
export const getProducts = (): GasProduct[] => getItems<GasProduct>(DB_KEYS.PRODUCTS);

export const getActiveProducts = (): GasProduct[] => {
  return getProducts().filter(p => p.active);
};

export const getProductById = (id: string): GasProduct | undefined => {
  return getProducts().find(p => p.id === id);
};

// Price Operations
export const getPrices = (): PriceConfig[] => getItems<PriceConfig>(DB_KEYS.PRICES);

export const getPriceBySizeAndType = (size: string, saleType: string): PriceConfig | undefined => {
  return getPrices().find(p => p.cylinderSize === size && p.saleType === saleType);
};

export const savePrice = (price: PriceConfig): void => {
  const prices = getPrices();
  const index = prices.findIndex(p => p.id === price.id);
  if (index >= 0) {
    prices[index] = price;
  } else {
    prices.push(price);
  }
  setItems(DB_KEYS.PRICES, prices);
};

// Stock Operations
export const getStock = (): Stock[] => getItems<Stock>(DB_KEYS.STOCK);

export const getStockByProductId = (productId: string): Stock | undefined => {
  return getStock().find(s => s.productId === productId);
};

export const updateStock = (stock: Stock): void => {
  const stocks = getStock();
  const index = stocks.findIndex(s => s.id === stock.id);
  if (index >= 0) {
    stocks[index] = stock;
  } else {
    stocks.push(stock);
  }
  setItems(DB_KEYS.STOCK, stocks);
};

// Stock Entry Operations
export const getStockEntries = (): StockEntry[] => getItems<StockEntry>(DB_KEYS.STOCK_ENTRIES);

export const addStockEntry = (entry: StockEntry): void => {
  const entries = getStockEntries();
  entries.push(entry);
  setItems(DB_KEYS.STOCK_ENTRIES, entries);
};

// Sales Operations
export const getSales = (): SalesEntry[] => getItems<SalesEntry>(DB_KEYS.SALES);

export const getSalesByDate = (date: string): SalesEntry[] => {
  return getSales().filter(s => s.date === date);
};

export const getSalesByDateRange = (startDate: string, endDate: string): SalesEntry[] => {
  return getSales().filter(s => s.date >= startDate && s.date <= endDate);
};

export const addSale = (sale: SalesEntry): void => {
  const sales = getSales();
  sales.push(sale);
  setItems(DB_KEYS.SALES, sales);
};

export const updateSale = (sale: SalesEntry): void => {
  const sales = getSales();
  const index = sales.findIndex(s => s.id === sale.id);
  if (index >= 0) {
    sales[index] = sale;
    setItems(DB_KEYS.SALES, sales);
  }
};

export const deleteSale = (saleId: string): void => {
  const sales = getSales().filter(s => s.id !== saleId);
  setItems(DB_KEYS.SALES, sales);
};

// Expense Operations
export const getExpenses = (): ExpenseEntry[] => getItems<ExpenseEntry>(DB_KEYS.EXPENSES);

export const getExpensesByDate = (date: string): ExpenseEntry[] => {
  return getExpenses().filter(e => e.date === date);
};

export const getExpensesByDateRange = (startDate: string, endDate: string): ExpenseEntry[] => {
  return getExpenses().filter(e => e.date >= startDate && e.date <= endDate);
};

export const addExpense = (expense: ExpenseEntry): void => {
  const expenses = getExpenses();
  expenses.push(expense);
  setItems(DB_KEYS.EXPENSES, expenses);
};

export const updateExpense = (expense: ExpenseEntry): void => {
  const expenses = getExpenses();
  const index = expenses.findIndex(e => e.id === expense.id);
  if (index >= 0) {
    expenses[index] = expense;
    setItems(DB_KEYS.EXPENSES, expenses);
  }
};

export const deleteExpense = (expenseId: string): void => {
  const expenses = getExpenses().filter(e => e.id !== expenseId);
  setItems(DB_KEYS.EXPENSES, expenses);
};

// Audit Log Operations
export const getAuditLogs = (): AuditLog[] => getItems<AuditLog>(DB_KEYS.AUDIT_LOGS);

export const addAuditLog = (log: AuditLog): void => {
  const logs = getAuditLogs();
  logs.push(log);
  setItems(DB_KEYS.AUDIT_LOGS, logs);
};

// Clear all data (for testing)
export const clearDatabase = (): void => {
  Object.values(DB_KEYS).forEach(key => {
    localStorage.removeItem(key);
  });
};

// Reset to defaults
export const resetDatabase = (): void => {
  clearDatabase();
  initializeDatabase();
};
