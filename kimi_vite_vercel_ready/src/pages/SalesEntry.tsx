import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit2, Save, X, ShoppingCart, Calendar } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { getProducts, getPriceBySizeAndType, getSalesByDate, addSale, updateSale, deleteSale, getStockByProductId, updateStock, addAuditLog } from '@/services/database';
import { useAuth } from '@/hooks/useAuth';
import { formatCurrency, formatNumber, calculateDailySummary } from '@/hooks/useCalculations';
import type { GasProduct, SalesEntry } from '@/types';

const SalesEntryPage: React.FC = () => {
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [products, setProducts] = useState<GasProduct[]>([]);
  const [sales, setSales] = useState<SalesEntry[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingSale, setEditingSale] = useState<SalesEntry | null>(null);
  const [todaySummary, setTodaySummary] = useState(calculateDailySummary(selectedDate));

  // Form state
  const [formData, setFormData] = useState({
    brand: '',
    size: '',
    saleType: '',
    quantity: 1
  });

  useEffect(() => {
    setProducts(getProducts().filter(p => p.active));
    loadSales();
  }, [selectedDate]);

  const loadSales = () => {
    const salesData = getSalesByDate(selectedDate);
    setSales(salesData);
    setTodaySummary(calculateDailySummary(selectedDate));
  };

  const handleAddSale = () => {
    setEditingSale(null);
    setFormData({ brand: '', size: '', saleType: '', quantity: 1 });
    setIsDialogOpen(true);
  };

  const handleEditSale = (sale: SalesEntry) => {
    setEditingSale(sale);
    setFormData({
      brand: sale.brand,
      size: sale.size,
      saleType: sale.saleType,
      quantity: sale.quantitySold
    });
    setIsDialogOpen(true);
  };

  const handleDeleteSale = (saleId: string) => {
    if (window.confirm('Are you sure you want to delete this sale?')) {
      const sale = sales.find(s => s.id === saleId);
      if (sale) {
        // Restore stock
        const stock = getStockByProductId(sale.productId);
        if (stock) {
          stock.quantityAvailable += sale.quantitySold;
          stock.lastUpdated = new Date().toISOString();
          updateStock(stock);
        }
      }

      deleteSale(saleId);
      
      // Add audit log
      addAuditLog({
        id: `log-${Date.now()}`,
        action: 'DELETE',
        entityType: 'sales',
        entityId: saleId,
        userId: user?.id || '',
        username: user?.username || '',
        timestamp: new Date().toISOString(),
        details: `Deleted sale entry`
      });

      toast.success('Sale deleted successfully');
      loadSales();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.brand || !formData.size || !formData.saleType) {
      toast.error('Please fill in all fields');
      return;
    }

    // Find product
    const product = products.find(p => p.brand === formData.brand && p.size === formData.size);
    if (!product) {
      toast.error('Product not found');
      return;
    }

    // Get price
    const price = getPriceBySizeAndType(formData.size, formData.saleType);
    if (!price) {
      toast.error('Price not configured for this product');
      return;
    }

    // Check stock
    const stock = getStockByProductId(product.id);
    if (!stock || stock.quantityAvailable < formData.quantity) {
      toast.error(`Insufficient stock. Available: ${stock?.quantityAvailable || 0}`);
      return;
    }

    const quantity = formData.quantity;
    const revenue = price.sellPrice * quantity;
    const cost = price.buyPrice * quantity;
    const profit = revenue - cost;

    if (editingSale) {
      // Restore old stock first
      const oldStock = getStockByProductId(editingSale.productId);
      if (oldStock) {
        oldStock.quantityAvailable += editingSale.quantitySold;
        updateStock(oldStock);
      }

      // Update sale
      const updatedSale: SalesEntry = {
        ...editingSale,
        productId: product.id,
        brand: formData.brand as 'Pro Gas' | 'Sea Gas',
        size: formData.size as '6kg' | '13kg' | '50kg',
        saleType: formData.saleType as 'Refill' | 'Outright',
        quantitySold: quantity,
        buyPrice: price.buyPrice,
        sellPrice: price.sellPrice,
        calculatedRevenue: revenue,
        calculatedCost: cost,
        calculatedProfit: profit
      };

      updateSale(updatedSale);

      // Add audit log
      addAuditLog({
        id: `log-${Date.now()}`,
        action: 'UPDATE',
        entityType: 'sales',
        entityId: updatedSale.id,
        userId: user?.id || '',
        username: user?.username || '',
        timestamp: new Date().toISOString(),
        details: `Updated sale: ${quantity} x ${formData.brand} ${formData.size} ${formData.saleType}`
      });

      toast.success('Sale updated successfully');
    } else {
      // Create new sale
      const newSale: SalesEntry = {
        id: `sale-${Date.now()}`,
        date: selectedDate,
        productId: product.id,
        brand: formData.brand as 'Pro Gas' | 'Sea Gas',
        size: formData.size as '6kg' | '13kg' | '50kg',
        saleType: formData.saleType as 'Refill' | 'Outright',
        quantitySold: quantity,
        buyPrice: price.buyPrice,
        sellPrice: price.sellPrice,
        calculatedRevenue: revenue,
        calculatedCost: cost,
        calculatedProfit: profit,
        createdBy: user?.username || '',
        createdAt: new Date().toISOString()
      };

      addSale(newSale);

      // Add audit log
      addAuditLog({
        id: `log-${Date.now()}`,
        action: 'CREATE',
        entityType: 'sales',
        entityId: newSale.id,
        userId: user?.id || '',
        username: user?.username || '',
        timestamp: new Date().toISOString(),
        details: `Created sale: ${quantity} x ${formData.brand} ${formData.size} ${formData.saleType}`
      });

      toast.success('Sale recorded successfully');
    }

    // Update stock
    stock.quantityAvailable -= quantity;
    stock.lastUpdated = new Date().toISOString();
    updateStock(stock);

    setIsDialogOpen(false);
    loadSales();
  };

  const brands = ['Pro Gas', 'Sea Gas'];
  const sizes = ['6kg', '13kg', '50kg'];
  const saleTypes = ['Refill', 'Outright'];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Daily Sales Entry</h1>
          <p className="text-gray-500">Record gas sales for the selected date</p>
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
          <Button onClick={handleAddSale} className="bg-blue-600 hover:bg-blue-700">
            <Plus className="w-4 h-4 mr-2" />
            Add Sale
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-gray-500">Total Revenue</p>
            <p className="text-2xl font-bold text-blue-600">{formatCurrency(todaySummary.totalSalesRevenue)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-gray-500">Total Cost</p>
            <p className="text-2xl font-bold text-red-600">{formatCurrency(todaySummary.totalCostOfGasSold)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-gray-500">Gross Profit</p>
            <p className={`text-2xl font-bold ${todaySummary.totalSalesRevenue - todaySummary.totalCostOfGasSold >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {formatCurrency(todaySummary.totalSalesRevenue - todaySummary.totalCostOfGasSold)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Sales Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <ShoppingCart className="w-5 h-5" />
            Sales for {new Date(selectedDate).toLocaleDateString()}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {sales.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <ShoppingCart className="w-16 h-16 mx-auto mb-4 text-gray-300" />
              <p className="text-lg font-medium">No sales recorded</p>
              <p className="text-sm">Click "Add Sale" to record a new sale</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Brand</TableHead>
                    <TableHead>Size</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Buy Price</TableHead>
                    <TableHead className="text-right">Sell Price</TableHead>
                    <TableHead className="text-right">Revenue</TableHead>
                    <TableHead className="text-right">Profit</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sales.map((sale) => (
                    <TableRow key={sale.id}>
                      <TableCell className="font-medium">{sale.brand}</TableCell>
                      <TableCell>{sale.size}</TableCell>
                      <TableCell>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          sale.saleType === 'Refill' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'
                        }`}>
                          {sale.saleType}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">{formatNumber(sale.quantitySold)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(sale.buyPrice)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(sale.sellPrice)}</TableCell>
                      <TableCell className="text-right font-medium">{formatCurrency(sale.calculatedRevenue)}</TableCell>
                      <TableCell className={`text-right font-medium ${sale.calculatedProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {formatCurrency(sale.calculatedProfit)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEditSale(sale)}
                            className="h-8 w-8 text-blue-600 hover:text-blue-700"
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteSale(sale.id)}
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
            <DialogTitle>{editingSale ? 'Edit Sale' : 'Add New Sale'}</DialogTitle>
            <DialogDescription>
              Enter the sale details below
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Brand</Label>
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
                <Label>Size</Label>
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

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Sale Type</Label>
                <Select
                  value={formData.saleType}
                  onValueChange={(value) => setFormData({ ...formData, saleType: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    {saleTypes.map(type => (
                      <SelectItem key={type} value={type}>{type}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Quantity</Label>
                <Input
                  type="number"
                  min={1}
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) || 1 })}
                />
              </div>
            </div>

            {formData.size && formData.saleType && (
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-500">Price Preview</p>
                <div className="flex justify-between mt-1">
                  <span>Buy: {formatCurrency(getPriceBySizeAndType(formData.size, formData.saleType)?.buyPrice || 0)}</span>
                  <span>Sell: {formatCurrency(getPriceBySizeAndType(formData.size, formData.saleType)?.sellPrice || 0)}</span>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                <X className="w-4 h-4 mr-2" />
                Cancel
              </Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                <Save className="w-4 h-4 mr-2" />
                {editingSale ? 'Update' : 'Save'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SalesEntryPage;
