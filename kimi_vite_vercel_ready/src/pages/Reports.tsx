import React, { useState, useEffect } from 'react';
import { FileText, Download, Calendar, TrendingUp, TrendingDown, DollarSign, ShoppingCart, Receipt, Package, Tag } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { 
  getSalesByDateRange, 
  getExpensesByDateRange, 
  getPrices,
  getStock
} from '@/services/database';
import { 
  formatCurrency, 
  formatNumber 
} from '@/hooks/useCalculations';

type ReportPeriod = 'daterange' | 'monthly' | 'yearly' | 'stock';

interface ReportSummary {
  totalSalesRevenue: number;
  totalCostOfGasSold: number;
  totalExpenses: number;
  netProfit: number;
  totalUnitsSold: number;
}

const Reports: React.FC = () => {
  const [reportPeriod, setReportPeriod] = useState<ReportPeriod>('daterange');
  
  // Date range
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  
  // Monthly
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYearForMonth, setSelectedYearForMonth] = useState(new Date().getFullYear());
  
  // Yearly
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  
  const [reportData, setReportData] = useState<{
    summary: ReportSummary;
    sales: any[];
    expenses: any[];
    stock?: any[];
    prices?: any[];
  } | null>(null);

  const months = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' }
  ];

  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i);

  useEffect(() => {
    generateReport();
  }, [reportPeriod, startDate, endDate, selectedMonth, selectedYearForMonth, selectedYear]);

  const generateReport = () => {
    let sales: any[] = [];
    let expenses: any[] = [];
    let reportStartDate = '';
    let reportEndDate = '';

    if (reportPeriod === 'daterange') {
      reportStartDate = startDate;
      reportEndDate = endDate;
      sales = getSalesByDateRange(startDate, endDate);
      expenses = getExpensesByDateRange(startDate, endDate);
    } else if (reportPeriod === 'monthly') {
      reportStartDate = `${selectedYearForMonth}-${String(selectedMonth).padStart(2, '0')}-01`;
      const lastDay = new Date(selectedYearForMonth, selectedMonth, 0).getDate();
      reportEndDate = `${selectedYearForMonth}-${String(selectedMonth).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
      sales = getSalesByDateRange(reportStartDate, reportEndDate);
      expenses = getExpensesByDateRange(reportStartDate, reportEndDate);
    } else if (reportPeriod === 'yearly') {
      reportStartDate = `${selectedYear}-01-01`;
      reportEndDate = `${selectedYear}-12-31`;
      sales = getSalesByDateRange(reportStartDate, reportEndDate);
      expenses = getExpensesByDateRange(reportStartDate, reportEndDate);
    } else if (reportPeriod === 'stock') {
      setReportData({
        summary: { totalSalesRevenue: 0, totalCostOfGasSold: 0, totalExpenses: 0, netProfit: 0, totalUnitsSold: 0 },
        sales: [],
        expenses: [],
        stock: getStock(),
        prices: getPrices()
      });
      return;
    }

    const totalSalesRevenue = sales.reduce((sum, s) => sum + s.calculatedRevenue, 0);
    const totalCostOfGasSold = sales.reduce((sum, s) => sum + s.calculatedCost, 0);
    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    const totalUnitsSold = sales.reduce((sum, s) => sum + s.quantitySold, 0);

    setReportData({
      summary: {
        totalSalesRevenue,
        totalCostOfGasSold,
        totalExpenses,
        netProfit: totalSalesRevenue - totalCostOfGasSold - totalExpenses,
        totalUnitsSold
      },
      sales,
      expenses
    });
  };

  const getReportTitle = (): string => {
    switch (reportPeriod) {
      case 'daterange':
        return `Report: ${new Date(startDate).toLocaleDateString()} - ${new Date(endDate).toLocaleDateString()}`;
      case 'monthly':
        return `Monthly Report: ${months.find(m => m.value === selectedMonth)?.label} ${selectedYearForMonth}`;
      case 'yearly':
        return `Yearly Report: ${selectedYear}`;
      case 'stock':
        return 'Stock & Price Report';
      default:
        return 'Report';
    }
  };

  const exportToPDF = () => {
    try {
      if (!reportData) {
        toast.error('No report data to export');
        return;
      }

      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      
      // Header
      doc.setFontSize(20);
      doc.text('MWACAL HOLDING LTD', pageWidth / 2, 20, { align: 'center' });
      doc.setFontSize(14);
      doc.text('Gas Sales & Management Report', pageWidth / 2, 30, { align: 'center' });
      
      // Report Info
      doc.setFontSize(10);
      doc.text(getReportTitle(), pageWidth / 2, 40, { align: 'center' });
      doc.text(`Generated on: ${new Date().toLocaleString()}`, pageWidth / 2, 45, { align: 'center' });

      let yPosition = 55;

      if (reportPeriod !== 'stock') {
        // Summary Section
        doc.setFontSize(12);
        doc.text('Summary', 14, yPosition);
        yPosition += 10;

        const summaryData = [
          ['Total Revenue', formatCurrency(reportData.summary.totalSalesRevenue)],
          ['Total Cost', formatCurrency(reportData.summary.totalCostOfGasSold)],
          ['Total Expenses', formatCurrency(reportData.summary.totalExpenses)],
          ['Net Profit/Loss', formatCurrency(reportData.summary.netProfit)],
          ['Units Sold', formatNumber(reportData.summary.totalUnitsSold)]
        ];

        autoTable(doc, {
          startY: yPosition,
          head: [['Metric', 'Value']],
          body: summaryData,
          theme: 'striped',
          headStyles: { fillColor: [37, 99, 235] }
        });

        yPosition = (doc as any).lastAutoTable.finalY + 15;

        // Sales Details
        if (reportData.sales.length > 0) {
          doc.setFontSize(12);
          doc.text('Sales Details', 14, yPosition);
          yPosition += 10;

          const salesData = reportData.sales.map((sale: any) => [
            new Date(sale.date).toLocaleDateString(),
            sale.brand,
            sale.size,
            sale.saleType,
            sale.quantitySold,
            formatCurrency(sale.sellPrice),
            formatCurrency(sale.calculatedRevenue),
            formatCurrency(sale.calculatedProfit)
          ]);

          autoTable(doc, {
            startY: yPosition,
            head: [['Date', 'Brand', 'Size', 'Type', 'Qty', 'Price', 'Revenue', 'Profit']],
            body: salesData,
            theme: 'striped',
            headStyles: { fillColor: [37, 99, 235] }
          });

          yPosition = (doc as any).lastAutoTable.finalY + 15;
        }

        // Expense Details
        if (reportData.expenses.length > 0) {
          doc.setFontSize(12);
          doc.text('Expense Details', 14, yPosition);
          yPosition += 10;

          const expenseData = reportData.expenses.map((expense: any) => [
            new Date(expense.date).toLocaleDateString(),
            expense.category,
            expense.description || '-',
            formatCurrency(expense.amount)
          ]);

          autoTable(doc, {
            startY: yPosition,
            head: [['Date', 'Category', 'Description', 'Amount']],
            body: expenseData,
            theme: 'striped',
            headStyles: { fillColor: [37, 99, 235] }
          });
        }
      } else {
        // Stock Report
        doc.setFontSize(12);
        doc.text('Current Stock Levels', 14, yPosition);
        yPosition += 10;

        const stockData = reportData.stock?.map((item: any) => [
          item.brand,
          item.size,
          item.quantityAvailable,
          new Date(item.lastUpdated).toLocaleDateString()
        ]) || [];

        autoTable(doc, {
          startY: yPosition,
          head: [['Brand', 'Size', 'Quantity', 'Last Updated']],
          body: stockData,
          theme: 'striped',
          headStyles: { fillColor: [37, 99, 235] }
        });

        yPosition = (doc as any).lastAutoTable.finalY + 15;

        // Price List
        doc.setFontSize(12);
        doc.text('Current Price List', 14, yPosition);
        yPosition += 10;

        const priceData = reportData.prices?.map((price: any) => [
          price.cylinderSize,
          price.saleType,
          formatCurrency(price.buyPrice),
          formatCurrency(price.sellPrice)
        ]) || [];

        autoTable(doc, {
          startY: yPosition,
          head: [['Size', 'Type', 'Buy Price', 'Sell Price']],
          body: priceData,
          theme: 'striped',
          headStyles: { fillColor: [37, 99, 235] }
        });
      }

      // Footer
      const pageCount = doc.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.text(`Page ${i} of ${pageCount}`, pageWidth / 2, doc.internal.pageSize.getHeight() - 10, { align: 'center' });
        doc.text('MWACAL HOLDING LTD - Gas Sales & Management System', pageWidth / 2, doc.internal.pageSize.getHeight() - 5, { align: 'center' });
      }

      const filename = `MWACAL_report_${new Date().toISOString().split('T')[0]}.pdf`;
      doc.save(filename);
      toast.success('PDF report downloaded successfully');
    } catch (error) {
      console.error('PDF Export Error:', error);
      toast.error('Failed to generate PDF. Please try again.');
    }
  };

  const exportToExcel = () => {
    if (!reportData) return;

    const wb = XLSX.utils.book_new();

    if (reportPeriod !== 'stock') {
      // Summary Sheet
      const summaryData = [
        ['Metric', 'Value'],
        ['Total Revenue', reportData.summary.totalSalesRevenue],
        ['Total Cost', reportData.summary.totalCostOfGasSold],
        ['Total Expenses', reportData.summary.totalExpenses],
        ['Net Profit/Loss', reportData.summary.netProfit],
        ['Units Sold', reportData.summary.totalUnitsSold]
      ];
      const summaryWs = XLSX.utils.aoa_to_sheet(summaryData);
      XLSX.utils.book_append_sheet(wb, summaryWs, 'Summary');

      // Sales Sheet
      if (reportData.sales.length > 0) {
        const salesData = [
          ['Date', 'Brand', 'Size', 'Type', 'Quantity', 'Buy Price', 'Sell Price', 'Revenue', 'Profit']
        ];
        reportData.sales.forEach((sale: any) => {
          salesData.push([
            sale.date,
            sale.brand,
            sale.size,
            sale.saleType,
            sale.quantitySold,
            sale.buyPrice,
            sale.sellPrice,
            sale.calculatedRevenue,
            sale.calculatedProfit
          ]);
        });
        const salesWs = XLSX.utils.aoa_to_sheet(salesData);
        XLSX.utils.book_append_sheet(wb, salesWs, 'Sales');
      }

      // Expenses Sheet
      if (reportData.expenses.length > 0) {
        const expenseData = [
          ['Date', 'Category', 'Description', 'Amount']
        ];
        reportData.expenses.forEach((expense: any) => {
          expenseData.push([
            expense.date,
            expense.category,
            expense.description || '',
            expense.amount
          ]);
        });
        const expensesWs = XLSX.utils.aoa_to_sheet(expenseData);
        XLSX.utils.book_append_sheet(wb, expensesWs, 'Expenses');
      }
    } else {
      // Stock Sheet
      const stockData = [
        ['Brand', 'Size', 'Quantity Available', 'Last Updated']
      ];
      reportData.stock?.forEach((item: any) => {
        stockData.push([
          item.brand,
          item.size,
          item.quantityAvailable,
          item.lastUpdated
        ]);
      });
      const stockWs = XLSX.utils.aoa_to_sheet(stockData);
      XLSX.utils.book_append_sheet(wb, stockWs, 'Stock');

      // Prices Sheet
      const priceData = [
        ['Cylinder Size', 'Sale Type', 'Buy Price', 'Sell Price']
      ];
      reportData.prices?.forEach((price: any) => {
        priceData.push([
          price.cylinderSize,
          price.saleType,
          price.buyPrice,
          price.sellPrice
        ]);
      });
      const pricesWs = XLSX.utils.aoa_to_sheet(priceData);
      XLSX.utils.book_append_sheet(wb, pricesWs, 'Prices');
    }

    const filename = `MWACAL_report_${new Date().toISOString().split('T')[0]}.xlsx`;
    XLSX.writeFile(wb, filename);
    toast.success('Excel report downloaded successfully');
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
        <p className="text-gray-500">Generate and export business reports</p>
      </div>

      {/* Report Controls */}
      <Card>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Report Period Selection */}
            <div className="space-y-2">
              <Label>Report Period</Label>
              <Select value={reportPeriod} onValueChange={(v) => setReportPeriod(v as ReportPeriod)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daterange">Date Range</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="yearly">Yearly</SelectItem>
                  <SelectItem value="stock">Stock & Prices</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Date Range Controls */}
            {reportPeriod === 'daterange' && (
              <>
                <div className="space-y-2">
                  <Label>Start Date</Label>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-gray-400" />
                    <Input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>End Date</Label>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-gray-400" />
                    <Input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                    />
                  </div>
                </div>
              </>
            )}

            {/* Monthly Controls */}
            {reportPeriod === 'monthly' && (
              <>
                <div className="space-y-2">
                  <Label>Month</Label>
                  <Select value={selectedMonth.toString()} onValueChange={(v) => setSelectedMonth(parseInt(v))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {months.map(m => (
                        <SelectItem key={m.value} value={m.value.toString()}>{m.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Year</Label>
                  <Select value={selectedYearForMonth.toString()} onValueChange={(v) => setSelectedYearForMonth(parseInt(v))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {years.map(y => (
                        <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

            {/* Yearly Controls */}
            {reportPeriod === 'yearly' && (
              <div className="space-y-2">
                <Label>Year</Label>
                <Select value={selectedYear.toString()} onValueChange={(v) => setSelectedYear(parseInt(v))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {years.map(y => (
                      <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Export Buttons */}
            <div className="flex items-end gap-2">
              <Button onClick={exportToPDF} variant="outline" className="flex-1">
                <FileText className="w-4 h-4 mr-2" />
                PDF
              </Button>
              <Button onClick={exportToExcel} variant="outline" className="flex-1">
                <Download className="w-4 h-4 mr-2" />
                Excel
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Report Preview */}
      {reportData && reportPeriod !== 'stock' && (
        <div className="space-y-6">
          {/* Report Title */}
          <div className="flex items-center gap-2 text-lg font-semibold text-gray-700">
            <FileText className="w-5 h-5" />
            {getReportTitle()}
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <DollarSign className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Total Revenue</p>
                    <p className="text-xl font-bold">{formatCurrency(reportData.summary.totalSalesRevenue)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                    <TrendingDown className="w-5 h-5 text-red-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Total Cost</p>
                    <p className="text-xl font-bold">{formatCurrency(reportData.summary.totalCostOfGasSold)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                    <Receipt className="w-5 h-5 text-orange-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Total Expenses</p>
                    <p className="text-xl font-bold">{formatCurrency(reportData.summary.totalExpenses)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                    reportData.summary.netProfit >= 0 ? 'bg-green-100' : 'bg-red-100'
                  }`}>
                    <TrendingUp className={`w-5 h-5 ${
                      reportData.summary.netProfit >= 0 ? 'text-green-600' : 'text-red-600'
                    }`} />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Net Profit/Loss</p>
                    <p className={`text-xl font-bold ${
                      reportData.summary.netProfit >= 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {formatCurrency(reportData.summary.netProfit)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sales Table */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-semibold flex items-center gap-2">
                <ShoppingCart className="w-5 h-5" />
                Sales Details ({reportData.sales.length} records)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {reportData.sales.length === 0 ? (
                <p className="text-center py-8 text-gray-500">No sales recorded for this period</p>
              ) : (
                <div className="overflow-x-auto max-h-96 overflow-y-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Brand</TableHead>
                        <TableHead>Size</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead className="text-right">Qty</TableHead>
                        <TableHead className="text-right">Revenue</TableHead>
                        <TableHead className="text-right">Profit</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {reportData.sales.map((sale: any) => (
                        <TableRow key={sale.id}>
                          <TableCell>{new Date(sale.date).toLocaleDateString()}</TableCell>
                          <TableCell className="font-medium">{sale.brand}</TableCell>
                          <TableCell>{sale.size}</TableCell>
                          <TableCell>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              sale.saleType === 'Refill' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'
                            }`}>
                              {sale.saleType}
                            </span>
                          </TableCell>
                          <TableCell className="text-right">{sale.quantitySold}</TableCell>
                          <TableCell className="text-right">{formatCurrency(sale.calculatedRevenue)}</TableCell>
                          <TableCell className={`text-right ${sale.calculatedProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {formatCurrency(sale.calculatedProfit)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Expenses Table */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-semibold flex items-center gap-2">
                <Receipt className="w-5 h-5" />
                Expense Details ({reportData.expenses.length} records)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {reportData.expenses.length === 0 ? (
                <p className="text-center py-8 text-gray-500">No expenses recorded for this period</p>
              ) : (
                <div className="overflow-x-auto max-h-96 overflow-y-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {reportData.expenses.map((expense: any) => (
                        <TableRow key={expense.id}>
                          <TableCell>{new Date(expense.date).toLocaleDateString()}</TableCell>
                          <TableCell>
                            <span className="px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                              {expense.category}
                            </span>
                          </TableCell>
                          <TableCell>{expense.description || '-'}</TableCell>
                          <TableCell className="text-right text-red-600">{formatCurrency(expense.amount)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Stock Report Preview */}
      {reportData && reportPeriod === 'stock' && (
        <div className="space-y-6">
          {/* Stock Levels */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-semibold flex items-center gap-2">
                <Package className="w-5 h-5" />
                Current Stock Levels
              </CardTitle>
            </CardHeader>
            <CardContent>
              {reportData.stock && reportData.stock.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Brand</TableHead>
                        <TableHead>Size</TableHead>
                        <TableHead className="text-right">Quantity Available</TableHead>
                        <TableHead>Last Updated</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {reportData.stock.map((item: any) => (
                        <TableRow key={item.id}>
                          <TableCell className="font-medium">{item.brand}</TableCell>
                          <TableCell>{item.size}</TableCell>
                          <TableCell className={`text-right font-bold ${
                            item.quantityAvailable < 10 ? 'text-red-600' : 'text-green-600'
                          }`}>
                            {item.quantityAvailable}
                          </TableCell>
                          <TableCell>{new Date(item.lastUpdated).toLocaleDateString()}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <p className="text-center py-8 text-gray-500">No stock data available</p>
              )}
            </CardContent>
          </Card>

          {/* Price List */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-semibold flex items-center gap-2">
                <Tag className="w-5 h-5" />
                Current Price List
              </CardTitle>
            </CardHeader>
            <CardContent>
              {reportData.prices && reportData.prices.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Cylinder Size</TableHead>
                        <TableHead>Sale Type</TableHead>
                        <TableHead className="text-right">Buy Price</TableHead>
                        <TableHead className="text-right">Sell Price</TableHead>
                        <TableHead className="text-right">Profit Margin</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {reportData.prices.map((price: any) => (
                        <TableRow key={price.id}>
                          <TableCell className="font-medium">{price.cylinderSize}</TableCell>
                          <TableCell>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              price.saleType === 'Refill' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'
                            }`}>
                              {price.saleType}
                            </span>
                          </TableCell>
                          <TableCell className="text-right">{formatCurrency(price.buyPrice)}</TableCell>
                          <TableCell className="text-right">{formatCurrency(price.sellPrice)}</TableCell>
                          <TableCell className={`text-right font-medium ${
                            price.sellPrice > price.buyPrice ? 'text-green-600' : 'text-red-600'
                          }`}>
                            {((price.sellPrice - price.buyPrice) / price.buyPrice * 100).toFixed(1)}%
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <p className="text-center py-8 text-gray-500">No price data available</p>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default Reports;
