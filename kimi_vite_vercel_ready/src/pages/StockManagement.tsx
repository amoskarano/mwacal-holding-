import React, { useState, useEffect } from 'react';
import { Plus, Package, History, TrendingUp, Search, Edit2, Save, X } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { 
  getStock, 
  getProducts, 
  getStockEntries,
  updateStock, 
  addStockEntry,
  addAuditLog 
} from '@/services/database';
import { useAuth } from '@/hooks/useAuth';
import { formatNumber } from '@/hooks/useCalculations';
import type { Stock, GasProduct, StockEntry } from '@/types';

const StockManagement: React.FC = () => {
  const { user, isAdmin } = useAuth();
  const [stock, setStock] = useState<Stock[]>([]);
  const [products, setProducts] = useState<GasProduct[]>([]);
  const [stockEntries, setStockEntries] = useState<StockEntry[]>([]);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingStock, setEditingStock] = useState<Stock | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('current');

  // Form state for adding stock
  const [formData, setFormData] = useState({
    brand: '',
    size: '',
    quantity: '',
    notes: ''
  });

  // Form state for editing stock
  const [editFormData, setEditFormData] = useState({
    newQuantity: '',
    notes: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    setStock(getStock());
    setProducts(getProducts().filter(p => p.active));
    setStockEntries(getStockEntries().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
  };

  const handleAddStock = () => {
    if (!isAdmin) {
      toast.error('Only administrators can add stock');
      return;
    }
    setFormData({ brand: '', size: '', quantity: '', notes: '' });
    setIsAddDialogOpen(true);
  };

  const handleEditStock = (item: Stock) => {
    if (!isAdmin) {
      toast.error('Only administrators can edit stock');
      return;
    }
    setEditingStock(item);
    setEditFormData({
      newQuantity: item.quantityAvailable.toString(),
      notes: ''
    });
    setIsEditDialogOpen(true);
  };

  const handleSubmitAdd = (e: React.FormEvent) => {
    e.preventDefault();

    if (!isAdmin) {
      toast.error('Only administrators can add stock');
      return;
    }

    if (!formData.brand || !formData.size || !formData.quantity) {
      toast.error('Please fill in all required fields');
      return;
    }

    const quantity = parseInt(formData.quantity);
    if (isNaN(quantity) || quantity <= 0) {
      toast.error('Please enter a valid quantity');
      return;
    }

    // Find product
    const product = products.find(p => p.brand === formData.brand && p.size === formData.size);
    if (!product) {
      toast.error('Product not found');
      return;
    }

    // Get current stock
    const currentStock = getStock().find(s => s.productId === product.id);
    const previousStock = currentStock?.quantityAvailable || 0;
    const newStockQuantity = previousStock + quantity;

    // Update stock
    const updatedStock: Stock = {
      id: currentStock?.id || `stock-${product.id}`,
      productId: product.id,
      brand: formData.brand as 'Pro Gas' | 'Sea Gas',
      size: formData.size as '6kg' | '13kg' | '50kg',
      quantityAvailable: newStockQuantity,
      lastUpdated: new Date().toISOString()
    };

    updateStock(updatedStock);

    // Add stock entry
    const stockEntry: StockEntry = {
      id: `entry-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      productId: product.id,
      brand: formData.brand as 'Pro Gas' | 'Sea Gas',
      size: formData.size as '6kg' | '13kg' | '50kg',
      quantityAdded: quantity,
      previousStock,
      newStock: newStockQuantity,
      notes: formData.notes,
      createdBy: user?.username || '',
      createdAt: new Date().toISOString()
    };

    addStockEntry(stockEntry);

    // Add audit log
    addAuditLog({
      id: `log-${Date.now()}`,
      action: 'STOCK_ADD',
      entityType: 'stock',
      entityId: product.id,
      userId: user?.id || '',
      username: user?.username || '',
      timestamp: new Date().toISOString(),
      details: `Added ${quantity} units to ${formData.brand} ${formData.size}`
    });

    toast.success(`Successfully added ${quantity} units to stock`);
    setIsAddDialogOpen(false);
    loadData();
  };

  const handleSubmitEdit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!isAdmin) {
      toast.error('Only administrators can edit stock');
      return;
    }

    if (!editingStock) return;

    const newQuantity = parseInt(editFormData.newQuantity);
    if (isNaN(newQuantity) || newQuantity < 0) {
      toast.error('Please enter a valid quantity');
      return;
    }

    const previousStock = editingStock.quantityAvailable;
    const quantityDifference = newQuantity - previousStock;

    // Update stock
    const updatedStock: Stock = {
      ...editingStock,
      quantityAvailable: newQuantity,
      lastUpdated: new Date().toISOString()
    };

    updateStock(updatedStock);

    // Add stock entry for audit trail
    const stockEntry: StockEntry = {
      id: `entry-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      productId: editingStock.productId,
      brand: editingStock.brand,
      size: editingStock.size,
      quantityAdded: quantityDifference,
      previousStock,
      newStock: newQuantity,
      notes: editFormData.notes || `Stock adjusted by admin from ${previousStock} to ${newQuantity}`,
      createdBy: user?.username || '',
      createdAt: new Date().toISOString()
    };

    addStockEntry(stockEntry);

    // Add audit log
    addAuditLog({
      id: `log-${Date.now()}`,
      action: 'STOCK_EDIT',
      entityType: 'stock',
      entityId: editingStock.productId,
      userId: user?.id || '',
      username: user?.username || '',
      timestamp: new Date().toISOString(),
      details: `Edited stock for ${editingStock.brand} ${editingStock.size}: changed from ${previousStock} to ${newQuantity}`
    });

    toast.success(`Stock updated successfully from ${previousStock} to ${newQuantity}`);
    setIsEditDialogOpen(false);
    setEditingStock(null);
    loadData();
  };

  const getStockStatus = (quantity: number): { label: string; color: string } => {
    if (quantity === 0) return { label: 'Out of Stock', color: 'bg-red-100 text-red-700' };
    if (quantity < 5) return { label: 'Critical', color: 'bg-red-100 text-red-700' };
    if (quantity < 10) return { label: 'Low', color: 'bg-orange-100 text-orange-700' };
    return { label: 'Good', color: 'bg-green-100 text-green-700' };
  };

  const filteredStock = stock.filter(item => {
    const searchLower = searchTerm.toLowerCase();
    return (
      item.brand.toLowerCase().includes(searchLower) ||
      item.size.toLowerCase().includes(searchLower)
    );
  });

  const brands = ['Pro Gas', 'Sea Gas'];
  const sizes = ['6kg', '13kg', '50kg'];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Stock Management</h1>
          <p className="text-gray-500">
            {isAdmin ? 'Manage gas cylinder inventory' : 'View gas cylinder inventory (Admin only can modify stock)'}
          </p>
        </div>
        {isAdmin && (
          <Button onClick={handleAddStock} className="bg-blue-600 hover:bg-blue-700">
            <Plus className="w-4 h-4 mr-2" />
            Add Stock
          </Button>
        )}
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-2 max-w-md">
          <TabsTrigger value="current">
            <Package className="w-4 h-4 mr-2" />
            Current Stock
          </TabsTrigger>
          <TabsTrigger value="history">
            <History className="w-4 h-4 mr-2" />
            Stock History
          </TabsTrigger>
        </TabsList>

        {/* Current Stock Tab */}
        <TabsContent value="current" className="space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <Input
              placeholder="Search by brand or size..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Stock Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredStock.map((item) => {
              const status = getStockStatus(item.quantityAvailable);
              return (
                <Card key={item.id} className="hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-lg font-semibold text-gray-900">{item.brand}</p>
                        <p className="text-gray-500">{item.size} Cylinder</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${status.color}`}>
                          {status.label}
                        </span>
                        {isAdmin && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEditStock(item)}
                            className="h-8 w-8 text-blue-600 hover:text-blue-700"
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                    
                    <div className="mt-4">
                      <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-bold text-gray-900">
                          {formatNumber(item.quantityAvailable)}
                        </span>
                        <span className="text-gray-500">units</span>
                      </div>
                    </div>

                    <div className="mt-4 pt-4 border-t border-gray-100">
                      <div className="flex items-center gap-2 text-sm text-gray-500">
                        <History className="w-4 h-4" />
                        Last updated: {new Date(item.lastUpdated).toLocaleDateString()}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {filteredStock.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              <Package className="w-16 h-16 mx-auto mb-4 text-gray-300" />
              <p className="text-lg font-medium">No stock found</p>
              <p className="text-sm">Try adjusting your search or add new stock</p>
            </div>
          )}
        </TabsContent>

        {/* Stock History Tab */}
        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-semibold">Stock Entry History</CardTitle>
            </CardHeader>
            <CardContent>
              {stockEntries.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <History className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                  <p className="text-lg font-medium">No stock entries yet</p>
                  <p className="text-sm">Stock entries will appear here when you add or edit stock</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Brand</TableHead>
                        <TableHead>Size</TableHead>
                        <TableHead className="text-right">Change</TableHead>
                        <TableHead className="text-right">Previous</TableHead>
                        <TableHead className="text-right">New Stock</TableHead>
                        <TableHead>Notes</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {stockEntries.map((entry) => (
                        <TableRow key={entry.id}>
                          <TableCell>{new Date(entry.date).toLocaleDateString()}</TableCell>
                          <TableCell className="font-medium">{entry.brand}</TableCell>
                          <TableCell>{entry.size}</TableCell>
                          <TableCell className="text-right">
                            <span className={`flex items-center justify-end gap-1 ${
                              entry.quantityAdded >= 0 ? 'text-green-600' : 'text-red-600'
                            }`}>
                              <TrendingUp className="w-4 h-4" />
                              {entry.quantityAdded >= 0 ? '+' : ''}{formatNumber(entry.quantityAdded)}
                            </span>
                          </TableCell>
                          <TableCell className="text-right text-gray-500">
                            {formatNumber(entry.previousStock)}
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            {formatNumber(entry.newStock)}
                          </TableCell>
                          <TableCell className="max-w-xs truncate text-gray-500">
                            {entry.notes || '-'}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Add Stock Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Stock</DialogTitle>
            <DialogDescription>
              Add new stock to inventory
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitAdd} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Brand *</Label>
                <Select
                  value={formData.brand}
                  onValueChange={(value) => setFormData({ ...formData, brand: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select brand" />
                  </SelectTrigger>
                  <SelectContent>
                    {brands.map(brand => (
                      <SelectItem key={brand} value={brand}>{brand}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Size *</Label>
                <Select
                  value={formData.size}
                  onValueChange={(value) => setFormData({ ...formData, size: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select size" />
                  </SelectTrigger>
                  <SelectContent>
                    {sizes.map(size => (
                      <SelectItem key={size} value={size}>{size}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Quantity to Add *</Label>
              <Input
                type="number"
                min={1}
                placeholder="Enter quantity"
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label>Notes (Optional)</Label>
              <Textarea
                placeholder="Enter any notes about this stock entry"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={3}
              />
            </div>

            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                <Plus className="w-4 h-4 mr-2" />
                Add Stock
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Stock Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Stock</DialogTitle>
            <DialogDescription>
              {editingStock && `Update stock quantity for ${editingStock.brand} ${editingStock.size}`}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitEdit} className="space-y-4">
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-500">Current Stock</p>
              <p className="text-2xl font-bold text-gray-900">
                {editingStock?.quantityAvailable || 0} units
              </p>
            </div>

            <div className="space-y-2">
              <Label>New Stock Quantity *</Label>
              <Input
                type="number"
                min={0}
                placeholder="Enter new stock quantity"
                value={editFormData.newQuantity}
                onChange={(e) => setEditFormData({ ...editFormData, newQuantity: e.target.value })}
              />
              <p className="text-xs text-gray-500">
                Enter the exact stock count. This will replace the current value.
              </p>
            </div>

            <div className="space-y-2">
              <Label>Reason/Notes (Optional)</Label>
              <Textarea
                placeholder="Enter reason for stock adjustment"
                value={editFormData.notes}
                onChange={(e) => setEditFormData({ ...editFormData, notes: e.target.value })}
                rows={3}
              />
            </div>

            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                <X className="w-4 h-4 mr-2" />
                Cancel
              </Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                <Save className="w-4 h-4 mr-2" />
                Update Stock
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default StockManagement;
