import React, { useState, useEffect } from 'react';
import { Save, Tag, Edit2, DollarSign } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { getPrices, savePrice, addAuditLog } from '@/services/database';
import { useAuth } from '@/hooks/useAuth';
import { formatCurrency } from '@/hooks/useCalculations';
import type { PriceConfig } from '@/types';

const PriceConfigPage: React.FC = () => {
  const { user } = useAuth();
  const [prices, setPrices] = useState<PriceConfig[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<{ buyPrice: string; sellPrice: string }>({ buyPrice: '', sellPrice: '' });

  useEffect(() => {
    loadPrices();
  }, []);

  const loadPrices = () => {
    setPrices(getPrices());
  };

  const handleEdit = (price: PriceConfig) => {
    setEditingId(price.id);
    setEditValues({
      buyPrice: price.buyPrice.toString(),
      sellPrice: price.sellPrice.toString()
    });
  };

  const handleSave = (price: PriceConfig) => {
    const buyPrice = parseFloat(editValues.buyPrice);
    const sellPrice = parseFloat(editValues.sellPrice);

    if (isNaN(buyPrice) || isNaN(sellPrice) || buyPrice <= 0 || sellPrice <= 0) {
      toast.error('Please enter valid prices');
      return;
    }

    if (sellPrice <= buyPrice) {
      toast.warning('Selling price should be higher than buying price');
    }

    const updatedPrice: PriceConfig = {
      ...price,
      buyPrice,
      sellPrice,
      updatedAt: new Date().toISOString()
    };

    savePrice(updatedPrice);

    // Add audit log
    addAuditLog({
      id: `log-${Date.now()}`,
      action: 'UPDATE',
      entityType: 'price',
      entityId: price.id,
      userId: user?.id || '',
      username: user?.username || '',
      timestamp: new Date().toISOString(),
      details: `Updated price for ${price.cylinderSize} ${price.saleType}: Buy ${formatCurrency(buyPrice)}, Sell ${formatCurrency(sellPrice)}`
    });

    toast.success('Price updated successfully');
    setEditingId(null);
    loadPrices();
  };

  const handleCancel = () => {
    setEditingId(null);
    setEditValues({ buyPrice: '', sellPrice: '' });
  };

  const getProfitMargin = (buyPrice: number, sellPrice: number): string => {
    const margin = ((sellPrice - buyPrice) / buyPrice) * 100;
    return `${margin.toFixed(1)}%`;
  };

  const groupedPrices = {
    '6kg': prices.filter(p => p.cylinderSize === '6kg'),
    '13kg': prices.filter(p => p.cylinderSize === '13kg'),
    '50kg': prices.filter(p => p.cylinderSize === '50kg')
  };

  const PriceTable: React.FC<{ sizePrices: PriceConfig[]; size: string }> = ({ sizePrices, size }) => (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <Tag className="w-5 h-5 text-blue-600" />
          {size} Cylinder Prices
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sale Type</TableHead>
                <TableHead className="text-right">Buy Price (UGX)</TableHead>
                <TableHead className="text-right">Sell Price (UGX)</TableHead>
                <TableHead className="text-right">Profit Margin</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sizePrices.map((price) => (
                <TableRow key={price.id}>
                  <TableCell className="font-medium">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      price.saleType === 'Refill' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'
                    }`}>
                      {price.saleType}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    {editingId === price.id ? (
                      <Input
                        type="number"
                        value={editValues.buyPrice}
                        onChange={(e) => setEditValues({ ...editValues, buyPrice: e.target.value })}
                        className="w-32 ml-auto"
                        min={0}
                        step="100"
                      />
                    ) : (
                      formatCurrency(price.buyPrice)
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {editingId === price.id ? (
                      <Input
                        type="number"
                        value={editValues.sellPrice}
                        onChange={(e) => setEditValues({ ...editValues, sellPrice: e.target.value })}
                        className="w-32 ml-auto"
                        min={0}
                        step="100"
                      />
                    ) : (
                      formatCurrency(price.sellPrice)
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <span className={`font-medium ${
                      price.sellPrice > price.buyPrice ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {getProfitMargin(price.buyPrice, price.sellPrice)}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    {editingId === price.id ? (
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleSave(price)}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          <Save className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={handleCancel}
                        >
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleEdit(price)}
                        className="text-blue-600 hover:text-blue-700"
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Price Configuration</h1>
        <p className="text-gray-500">Manage buying and selling prices for gas cylinders</p>
      </div>

      {/* Info Card */}
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <DollarSign className="w-5 h-5 text-blue-600 mt-0.5" />
            <div>
              <p className="font-medium text-blue-900">Price Configuration Note</p>
              <p className="text-sm text-blue-700 mt-1">
                Prices are configured per cylinder size and sale type. Both Pro Gas and Sea Gas brands 
                share the same prices. Changes to prices will affect future sales calculations.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Price Tables */}
      <div className="space-y-4">
        <PriceTable sizePrices={groupedPrices['6kg']} size="6kg" />
        <PriceTable sizePrices={groupedPrices['13kg']} size="13kg" />
        <PriceTable sizePrices={groupedPrices['50kg']} size="50kg" />
      </div>
    </div>
  );
};

export default PriceConfigPage;
