import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit2, Save, X, Receipt, Calendar } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { getExpensesByDate, addExpense, updateExpense, deleteExpense, addAuditLog } from '@/services/database';
import { useAuth } from '@/hooks/useAuth';
import { formatCurrency, calculateDailySummary } from '@/hooks/useCalculations';
import type { ExpenseEntry, ExpenseCategory } from '@/types';

const expenseCategories: ExpenseCategory[] = [
  'Lunch',
  'Fuel',
  'Salary',
  'Casual Labour',
  'Rent',
  'Vehicle Repair',
  'Miscellaneous'
];

const ExpensesPage: React.FC = () => {
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [expenses, setExpenses] = useState<ExpenseEntry[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseEntry | null>(null);
  const [todaySummary, setTodaySummary] = useState(calculateDailySummary(selectedDate));

  // Form state
  const [formData, setFormData] = useState({
    category: '',
    amount: '',
    description: ''
  });

  useEffect(() => {
    loadExpenses();
  }, [selectedDate]);

  const loadExpenses = () => {
    const expensesData = getExpensesByDate(selectedDate);
    setExpenses(expensesData);
    setTodaySummary(calculateDailySummary(selectedDate));
  };

  const handleAddExpense = () => {
    setEditingExpense(null);
    setFormData({ category: '', amount: '', description: '' });
    setIsDialogOpen(true);
  };

  const handleEditExpense = (expense: ExpenseEntry) => {
    setEditingExpense(expense);
    setFormData({
      category: expense.category,
      amount: expense.amount.toString(),
      description: expense.description
    });
    setIsDialogOpen(true);
  };

  const handleDeleteExpense = (expenseId: string) => {
    if (window.confirm('Are you sure you want to delete this expense?')) {
      deleteExpense(expenseId);
      
      // Add audit log
      addAuditLog({
        id: `log-${Date.now()}`,
        action: 'DELETE',
        entityType: 'expense',
        entityId: expenseId,
        userId: user?.id || '',
        username: user?.username || '',
        timestamp: new Date().toISOString(),
        details: `Deleted expense entry`
      });

      toast.success('Expense deleted successfully');
      loadExpenses();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.category || !formData.amount) {
      toast.error('Please fill in all required fields');
      return;
    }

    const amount = parseFloat(formData.amount);
    if (isNaN(amount) || amount <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (editingExpense) {
      // Update expense
      const updatedExpense: ExpenseEntry = {
        ...editingExpense,
        category: formData.category as ExpenseCategory,
        amount,
        description: formData.description
      };

      updateExpense(updatedExpense);

      // Add audit log
      addAuditLog({
        id: `log-${Date.now()}`,
        action: 'UPDATE',
        entityType: 'expense',
        entityId: updatedExpense.id,
        userId: user?.id || '',
        username: user?.username || '',
        timestamp: new Date().toISOString(),
        details: `Updated expense: ${formData.category} - ${formatCurrency(amount)}`
      });

      toast.success('Expense updated successfully');
    } else {
      // Create new expense
      const newExpense: ExpenseEntry = {
        id: `exp-${Date.now()}`,
        date: selectedDate,
        category: formData.category as ExpenseCategory,
        amount,
        description: formData.description,
        createdBy: user?.username || '',
        createdAt: new Date().toISOString()
      };

      addExpense(newExpense);

      // Add audit log
      addAuditLog({
        id: `log-${Date.now()}`,
        action: 'CREATE',
        entityType: 'expense',
        entityId: newExpense.id,
        userId: user?.id || '',
        username: user?.username || '',
        timestamp: new Date().toISOString(),
        details: `Created expense: ${formData.category} - ${formatCurrency(amount)}`
      });

      toast.success('Expense recorded successfully');
    }

    setIsDialogOpen(false);
    loadExpenses();
  };

  const getCategoryColor = (category: string): string => {
    const colors: Record<string, string> = {
      'Lunch': 'bg-yellow-100 text-yellow-700',
      'Fuel': 'bg-orange-100 text-orange-700',
      'Salary': 'bg-green-100 text-green-700',
      'Casual Labour': 'bg-blue-100 text-blue-700',
      'Rent': 'bg-purple-100 text-purple-700',
      'Vehicle Repair': 'bg-red-100 text-red-700',
      'Miscellaneous': 'bg-gray-100 text-gray-700'
    };
    return colors[category] || 'bg-gray-100 text-gray-700';
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Daily Expenses</h1>
          <p className="text-gray-500">Record operating expenses for the selected date</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-gray-400" />
            <Input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-auto"
            />
          </div>
          <Button onClick={handleAddExpense} className="bg-blue-600 hover:bg-blue-700">
            <Plus className="w-4 h-4 mr-2" />
            Add Expense
          </Button>
        </div>
      </div>

      {/* Summary Card */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Expenses for {new Date(selectedDate).toLocaleDateString()}</p>
              <p className="text-3xl font-bold text-red-600">{formatCurrency(todaySummary.totalExpenses)}</p>
            </div>
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
              <Receipt className="w-8 h-8 text-red-600" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Expenses Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <Receipt className="w-5 h-5" />
            Expenses for {new Date(selectedDate).toLocaleDateString()}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {expenses.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Receipt className="w-16 h-16 mx-auto mb-4 text-gray-300" />
              <p className="text-lg font-medium">No expenses recorded</p>
              <p className="text-sm">Click "Add Expense" to record a new expense</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Category</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {expenses.map((expense) => (
                    <TableRow key={expense.id}>
                      <TableCell>
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${getCategoryColor(expense.category)}`}>
                          {expense.category}
                        </span>
                      </TableCell>
                      <TableCell className="max-w-xs truncate">{expense.description || '-'}</TableCell>
                      <TableCell className="text-right font-medium text-red-600">
                        {formatCurrency(expense.amount)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEditExpense(expense)}
                            className="h-8 w-8 text-blue-600 hover:text-blue-700"
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteExpense(expense.id)}
                            className="h-8 w-8 text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="w-4 h-4" />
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

      {/* Add/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingExpense ? 'Edit Expense' : 'Add New Expense'}</DialogTitle>
            <DialogDescription>
              Enter the expense details below
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Category *</Label>
              <Select
                value={formData.category}
                onValueChange={(value) => setFormData({ ...formData, category: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {expenseCategories.map(category => (
                    <SelectItem key={category} value={category}>{category}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Amount (UGX) *</Label>
              <Input
                type="number"
                min={0}
                step="100"
                placeholder="Enter amount"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label>Description (Optional)</Label>
              <Textarea
                placeholder="Enter description or notes"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
              />
            </div>

            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                <X className="w-4 h-4 mr-2" />
                Cancel
              </Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                <Save className="w-4 h-4 mr-2" />
                {editingExpense ? 'Update' : 'Save'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ExpensesPage;
