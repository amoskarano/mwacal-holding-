import React, { useEffect, useState } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  ShoppingCart, 
  Receipt, 
  Package,
  Calendar
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { 
  calculateDailySummary, 
  calculateMonthlySummary, 
  formatCurrency, 
  formatNumber,
  getSalesChartData,
  getExpenseChartData
} from '@/hooks/useCalculations';
import { getStock } from '@/services/database';
import type { Stock } from '@/types';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#FF6B6B', '#4ECDC4'];

const Dashboard: React.FC = () => {
  const [todaySummary, setTodaySummary] = useState(calculateDailySummary(new Date().toISOString().split('T')[0]));
  const [monthlySummary, setMonthlySummary] = useState(calculateMonthlySummary(new Date().getFullYear(), new Date().getMonth() + 1));
  const [salesChartData, setSalesChartData] = useState(getSalesChartData(7));
  const [expenseChartData, setExpenseChartData] = useState(getExpenseChartData(new Date().getFullYear(), new Date().getMonth() + 1));
  const [lowStock, setLowStock] = useState<Stock[]>([]);

  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth() + 1;

    setTodaySummary(calculateDailySummary(today));
    setMonthlySummary(calculateMonthlySummary(currentYear, currentMonth));
    setSalesChartData(getSalesChartData(7));
    setExpenseChartData(getExpenseChartData(currentYear, currentMonth));

    // Get low stock items (less than 10 units)
    const stock = getStock().filter(s => s.quantityAvailable < 10);
    setLowStock(stock);
  }, []);

  const MetricCard: React.FC<{
    title: string;
    value: string;
    subtitle?: string;
    icon: React.ElementType;
    trend?: 'up' | 'down' | 'neutral';
    color: string;
  }> = ({ title, value, subtitle, icon: Icon, trend, color }) => (
    <Card className="hover:shadow-lg transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-500">{title}</p>
            <h3 className="text-2xl font-bold text-gray-900 mt-2">{value}</h3>
            {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
          </div>
          <div 
            className="w-12 h-12 rounded-lg flex items-center justify-center"
            style={{ backgroundColor: `${color}20` }}
          >
            <Icon className="w-6 h-6" style={{ color }} />
          </div>
        </div>
        {trend && (
          <div className={`flex items-center gap-1 mt-4 text-sm ${
            trend === 'up' ? 'text-green-600' : trend === 'down' ? 'text-red-600' : 'text-gray-500'
          }`}>
            {trend === 'up' ? <TrendingUp className="w-4 h-4" /> : 
             trend === 'down' ? <TrendingDown className="w-4 h-4" /> : null}
            <span>{trend === 'up' ? 'Increased' : trend === 'down' ? 'Decreased' : 'No change'}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500">Overview of your gas business performance</p>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Today's Sales"
          value={formatCurrency(todaySummary.totalSalesRevenue)}
          subtitle={`${formatNumber(todaySummary.totalUnitsSold)} units sold`}
          icon={ShoppingCart}
          color="#3B82F6"
        />
        <MetricCard
          title="Today's Expenses"
          value={formatCurrency(todaySummary.totalExpenses)}
          subtitle="Operating costs"
          icon={Receipt}
          color="#EF4444"
        />
        <MetricCard
          title="Today's Profit"
          value={formatCurrency(todaySummary.netProfit)}
          subtitle={todaySummary.netProfit >= 0 ? 'Net profit' : 'Net loss'}
          icon={TrendingUp}
          trend={todaySummary.netProfit >= 0 ? 'up' : 'down'}
          color={todaySummary.netProfit >= 0 ? '#10B981' : '#EF4444'}
        />
        <MetricCard
          title="Month to Date"
          value={formatCurrency(monthlySummary.netProfit)}
          subtitle="Cumulative profit"
          icon={Calendar}
          trend={monthlySummary.netProfit >= 0 ? 'up' : 'down'}
          color={monthlySummary.netProfit >= 0 ? '#10B981' : '#EF4444'}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sales Trend Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Sales Trend (Last 7 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={salesChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis 
                    dataKey="date" 
                    tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { weekday: 'short' })}
                    stroke="#6B7280"
                  />
                  <YAxis 
                    tickFormatter={(value) => `KES ${(value / 1000).toFixed(0)}K`}
                    stroke="#6B7280"
                  />
                  <Tooltip 
                    formatter={(value: number) => formatCurrency(value)}
                    labelFormatter={(label) => new Date(label).toLocaleDateString()}
                  />
                  <Bar dataKey="revenue" fill="#3B82F6" name="Revenue" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="profit" fill="#10B981" name="Profit" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Expense Breakdown Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Expense Breakdown (This Month)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expenseChartData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ category, percent }) => `${category}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {expenseChartData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => formatCurrency(value)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Stock Status & Monthly Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Low Stock Alert */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <Package className="w-5 h-5 text-orange-500" />
              Low Stock Alert
            </CardTitle>
          </CardHeader>
          <CardContent>
            {lowStock.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Package className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>All stock levels are healthy</p>
              </div>
            ) : (
              <div className="space-y-3">
                {lowStock.map(item => (
                  <div 
                    key={item.id} 
                    className="flex items-center justify-between p-3 bg-orange-50 rounded-lg border border-orange-100"
                  >
                    <div>
                      <p className="font-medium text-gray-900">{item.brand}</p>
                      <p className="text-sm text-gray-500">{item.size} cylinder</p>
                    </div>
                    <div className="text-right">
                      <p className={`font-bold ${item.quantityAvailable === 0 ? 'text-red-600' : 'text-orange-600'}`}>
                        {item.quantityAvailable}
                      </p>
                      <p className="text-xs text-gray-500">units left</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Monthly Summary */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Monthly Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 bg-blue-50 rounded-lg">
                <p className="text-sm text-gray-500">Total Revenue</p>
                <p className="text-xl font-bold text-blue-600">{formatCurrency(monthlySummary.totalSalesRevenue)}</p>
              </div>
              <div className="p-4 bg-red-50 rounded-lg">
                <p className="text-sm text-gray-500">Total Cost</p>
                <p className="text-xl font-bold text-red-600">{formatCurrency(monthlySummary.totalCostOfGasSold)}</p>
              </div>
              <div className="p-4 bg-orange-50 rounded-lg">
                <p className="text-sm text-gray-500">Total Expenses</p>
                <p className="text-xl font-bold text-orange-600">{formatCurrency(monthlySummary.totalExpenses)}</p>
              </div>
              <div className={`p-4 rounded-lg ${monthlySummary.netProfit >= 0 ? 'bg-green-50' : 'bg-red-50'}`}>
                <p className="text-sm text-gray-500">Net Profit</p>
                <p className={`text-xl font-bold ${monthlySummary.netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {formatCurrency(monthlySummary.netProfit)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
