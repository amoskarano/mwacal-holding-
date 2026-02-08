import { useMemo } from 'react';
import type { 
  DailySummary, 
  MonthlySummary,
  ExpenseCategory 
} from '@/types';
import { getSalesByDateRange, getExpensesByDateRange } from '@/services/database';

// Calculate daily summary
export const calculateDailySummary = (date: string): DailySummary => {
  const sales = getSalesByDateRange(date, date);
  const expenses = getExpensesByDateRange(date, date);

  const totalSalesRevenue = sales.reduce((sum, s) => sum + s.calculatedRevenue, 0);
  const totalCostOfGasSold = sales.reduce((sum, s) => sum + s.calculatedCost, 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const totalUnitsSold = sales.reduce((sum, s) => sum + s.quantitySold, 0);

  return {
    date,
    totalSalesRevenue,
    totalCostOfGasSold,
    totalExpenses,
    netProfit: totalSalesRevenue - totalCostOfGasSold - totalExpenses,
    totalUnitsSold
  };
};

// Calculate monthly summary
export const calculateMonthlySummary = (year: number, month: number): MonthlySummary => {
  const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const endDate = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;

  const sales = getSalesByDateRange(startDate, endDate);
  const expenses = getExpensesByDateRange(startDate, endDate);

  const totalSalesRevenue = sales.reduce((sum, s) => sum + s.calculatedRevenue, 0);
  const totalCostOfGasSold = sales.reduce((sum, s) => sum + s.calculatedCost, 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const totalUnitsSold = sales.reduce((sum, s) => sum + s.quantitySold, 0);

  // Expense breakdown
  const expenseBreakdown: Record<ExpenseCategory, number> = {
    'Lunch': 0,
    'Fuel': 0,
    'Salary': 0,
    'Casual Labour': 0,
    'Rent': 0,
    'Vehicle Repair': 0,
    'Miscellaneous': 0
  };

  expenses.forEach(expense => {
    expenseBreakdown[expense.category] += expense.amount;
  });

  return {
    year,
    month,
    totalSalesRevenue,
    totalCostOfGasSold,
    totalExpenses,
    netProfit: totalSalesRevenue - totalCostOfGasSold - totalExpenses,
    totalUnitsSold,
    expenseBreakdown
  };
};

// Get sales data for chart
export const getSalesChartData = (days: number = 7) => {
  const data = [];
  const today = new Date();
  
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    const summary = calculateDailySummary(dateStr);
    
    data.push({
      date: dateStr,
      revenue: summary.totalSalesRevenue,
      profit: summary.netProfit,
      units: summary.totalUnitsSold
    });
  }
  
  return data;
};

// Get expense breakdown for chart
export const getExpenseChartData = (year: number, month: number) => {
  const summary = calculateMonthlySummary(year, month);
  
  return Object.entries(summary.expenseBreakdown)
    .filter(([_, value]) => value > 0)
    .map(([category, value]) => ({
      category,
      value
    }));
};

// Format currency (Kenyan Shillings)
export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount);
};

// Format number
export const formatNumber = (num: number): string => {
  return new Intl.NumberFormat('en-KE').format(num);
};

// Hook for dashboard metrics
export const useDashboardMetrics = () => {
  const today = new Date().toISOString().split('T')[0];
  const currentDate = new Date();
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth() + 1;

  return useMemo(() => {
    const todaySummary = calculateDailySummary(today);
    const monthlySummary = calculateMonthlySummary(year, month);

    return {
      todaySales: {
        units: todaySummary.totalUnitsSold,
        value: todaySummary.totalSalesRevenue
      },
      todayExpenses: todaySummary.totalExpenses,
      todayProfit: todaySummary.netProfit,
      monthToDateProfit: monthlySummary.netProfit
    };
  }, [today, year, month]);
};
