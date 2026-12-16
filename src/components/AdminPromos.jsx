import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle 
} from "@/components/ui/dialog";
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from "@/components/ui/select";
import { 
  Gift, Plus, Edit, Trash2, Copy, CheckCircle, TrendingUp, Users, Award
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";

export default function AdminPromos() {
  const queryClient = useQueryClient();
  const [showAddPromo, setShowAddPromo] = useState(false);
  const [editingPromo, setEditingPromo] = useState(null);
  const [newPromo, setNewPromo] = useState({
    code: '',
    discount_percent: 0,
    discount_amount: 0,
    max_uses: 100,
    expires_at: ''
  });

  // Fetch promo codes
  const { data: promosData } = useQuery({
    queryKey: ['adminPromos'],
    queryFn: async () => {
      const response = await fetch('/api/admin/users?type=promos', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('auth_token')}` }
      });
      
      if (!response.ok) return { promos: [], stats: { total: 0, active: 0, used: 0 } };
      return response.json();
    },
  });

  const promos = promosData?.promos || [];
  const stats = promosData?.stats || { total: 0, active: 0, used: 0 };

  // Create promo mutation
  const createPromoMutation = useMutation({
    mutationFn: async (data) => {
      const response = await fetch('/api/admin/users?type=promos', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: JSON.stringify(data)
      });
      if (!response.ok) throw new Error('Failed to create promo');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['adminPromos']);
      setShowAddPromo(false);
      setNewPromo({ code: '', discount_percent: 0, discount_amount: 0, max_uses: 100, expires_at: '' });
    }
  });

  // Update promo mutation
  const updatePromoMutation = useMutation({
    mutationFn: async ({ promoId, ...data }) => {
      const response = await fetch('/api/admin/users?type=promos', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: JSON.stringify({ promoId, ...data })
      });
      if (!response.ok) throw new Error('Failed to update promo');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['adminPromos']);
      setEditingPromo(null);
    }
  });

  // Delete promo mutation
  const deletePromoMutation = useMutation({
    mutationFn: async (promoId) => {
      const response = await fetch('/api/admin/users?type=promos', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: JSON.stringify({ promoId })
      });
      if (!response.ok) throw new Error('Failed to delete promo');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['adminPromos']);
    }
  });

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    // Simple notification (could be enhanced with a toast)
    alert(`Cod copiat: ${text}`);
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="bg-cell rounded-[22px] p-4 min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-footnote text-label-2 break-words">Total Coduri</p>
              <p className="text-2xl font-bold tabular-nums text-label truncate">{stats.total}</p>
            </div>
            <Gift className="w-[22px] h-[22px] shrink-0 text-tint" strokeWidth={1.75} aria-hidden="true" />
          </div>
        </div>

        <div className="bg-cell rounded-[22px] p-4 min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-footnote text-label-2 break-words">Active</p>
              <p className="text-2xl font-bold tabular-nums text-label truncate">{stats.active}</p>
            </div>
            <CheckCircle className="w-[22px] h-[22px] shrink-0 text-tint" strokeWidth={1.75} aria-hidden="true" />
          </div>
        </div>

        <div className="bg-cell rounded-[22px] p-4 min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-footnote text-label-2 break-words">Utilizări Totale</p>
              <p className="text-2xl font-bold tabular-nums text-label truncate">{stats.used}</p>
            </div>
            <Users className="w-[22px] h-[22px] shrink-0 text-tint" strokeWidth={1.75} aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* Promos Table */}
      <div className="bg-cell rounded-[22px] min-w-0 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
          <h3 className="text-lg font-semibold text-label min-w-0 break-words">Coduri Promoționale</h3>
          <Button 
            size="sm" 
            onClick={() => setShowAddPromo(true)}
          >
            <Plus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            Adaugă Cod
          </Button>
        </div>
        {promos.length === 0 ? (
          <div className="text-center px-4 pb-10 pt-4 flex flex-col items-center gap-2">
            <Gift className="w-12 h-12 text-label-3" strokeWidth={1.75} aria-hidden="true" />
            <p className="text-sm text-label-2 break-words">Nu există coduri promoționale. Adaugă primul cod!</p>
            <Button className="mt-2" onClick={() => setShowAddPromo(true)}>
              <Plus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              Adaugă Cod
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table className="min-w-[760px]">
              <TableHeader className="[&_tr]:border-separator">
                <TableRow className="sticky top-0 bg-cell border-b border-separator hover:bg-cell">
                  <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Cod</TableHead>
                  <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Discount</TableHead>
                  <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Utilizări</TableHead>
                  <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Status</TableHead>
                  <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Expiră</TableHead>
                  <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Acțiuni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {promos.map((promo) => {
                  const isExpired = promo.expires_at && new Date(promo.expires_at) < new Date();
                  const isMaxedOut = promo.used_count >= promo.max_uses;
                  const isActive = !isExpired && !isMaxedOut && promo.is_active;
                  
                  return (
                    <TableRow key={promo.id} className="border-b border-separator hover:bg-transparent">
                      <TableCell className="px-4 py-3 text-sm">
                        <div className="flex items-center gap-1 min-w-0">
                          <span className="font-mono font-semibold text-label truncate min-w-0">{promo.code}</span>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => copyToClipboard(promo.code)}
                            aria-label={`Copiază codul ${promo.code}`}
                          >
                            <Copy className="w-4 h-4" strokeWidth={1.75} />
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-sm">
                        <div className="flex flex-wrap gap-1">
                          {promo.discount_percent > 0 && (
                            <Badge className="border-0 shadow-none bg-tint-soft text-tint-text hover:bg-tint-soft text-xs font-medium tabular-nums">
                              {promo.discount_percent}%
                            </Badge>
                          )}
                          {promo.discount_amount > 0 && (
                            <Badge className="border-0 shadow-none bg-tint-soft text-tint-text hover:bg-tint-soft text-xs font-medium tabular-nums whitespace-nowrap">
                              {promo.discount_amount} RON
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-sm">
                        <div className="flex items-center gap-2">
                          <span className="tabular-nums text-label">{promo.used_count}</span>
                          <span className="tabular-nums text-label-2 whitespace-nowrap">/ {promo.max_uses}</span>
                          <div className="w-20 shrink-0 bg-fill rounded-full h-1.5 ml-2 overflow-hidden">
                            <div 
                              className="bg-tint h-1.5 rounded-full" 
                              style={{ width: `${(promo.used_count / promo.max_uses * 100)}%` }}
                            />
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-sm">
                        <Badge 
                          className={`border-0 shadow-none bg-fill hover:bg-fill text-xs font-medium whitespace-nowrap ${
                            isActive 
                              ? 'text-sys-green' 
                              : isExpired 
                              ? 'text-sys-red'
                              : isMaxedOut
                              ? 'text-sys-orange'
                              : 'text-label-2'
                          }`}
                        >
                          {isActive ? 'Activ' : isExpired ? 'Expirat' : isMaxedOut ? 'Epuizat' : 'Inactiv'}
                        </Badge>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-sm">
                        <p className="text-footnote tabular-nums text-label-2 whitespace-nowrap">
                          {promo.expires_at 
                            ? format(new Date(promo.expires_at), 'dd MMM yyyy')
                            : 'Niciodată'}
                        </p>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-sm">
                        <div className="flex gap-1">
                          <Button 
                            size="icon" 
                            variant="ghost"
                            onClick={() => setEditingPromo(promo)}
                            aria-label={`Editează codul ${promo.code}`}
                          >
                            <Edit className="w-5 h-5" strokeWidth={1.75} />
                          </Button>
                          <Button 
                            size="icon" 
                            variant="ghost"
                            className="text-sys-red"
                            onClick={() => {
                              if (confirm('Ștergi acest cod promoțional?')) {
                                deletePromoMutation.mutate(promo.id);
                              }
                            }}
                            aria-label={`Șterge codul ${promo.code}`}
                          >
                            <Trash2 className="w-5 h-5" strokeWidth={1.75} />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Add Promo Dialog */}
      <Dialog open={showAddPromo} onOpenChange={setShowAddPromo}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Adaugă Cod Promoțional</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Cod *</Label>
              <Input
                value={newPromo.code}
                onChange={(e) => setNewPromo({ ...newPromo, code: e.target.value.toUpperCase() })}
                placeholder="SUMMER2025"
                className="font-mono"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2 min-w-0">
                <Label>Discount Procent (%)</Label>
                <Input
                  type="number"
                  min="0"
                  max="100"
                  value={newPromo.discount_percent}
                  onChange={(e) => setNewPromo({ ...newPromo, discount_percent: parseInt(e.target.value) || 0 })}
                />
              </div>
              <div className="space-y-2 min-w-0">
                <Label>Discount Fix (RON)</Label>
                <Input
                  type="number"
                  min="0"
                  value={newPromo.discount_amount}
                  onChange={(e) => setNewPromo({ ...newPromo, discount_amount: parseInt(e.target.value) || 0 })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2 min-w-0">
                <Label>Utilizări Maxime</Label>
                <Input
                  type="number"
                  min="1"
                  value={newPromo.max_uses}
                  onChange={(e) => setNewPromo({ ...newPromo, max_uses: parseInt(e.target.value) || 100 })}
                />
              </div>
              <div className="space-y-2 min-w-0">
                <Label>Data Expirare</Label>
                <Input
                  type="date"
                  value={newPromo.expires_at}
                  onChange={(e) => setNewPromo({ ...newPromo, expires_at: e.target.value })}
                />
              </div>
            </div>

            <Button
              size="lg"
              onClick={() => createPromoMutation.mutate(newPromo)}
              disabled={!newPromo.code || createPromoMutation.isLoading}
              className="w-full"
            >
              {createPromoMutation.isLoading ? 'Se salvează...' : 'Creează Cod'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Promo Dialog */}
      {editingPromo && (
        <Dialog open={!!editingPromo} onOpenChange={() => setEditingPromo(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="break-words">Editează Cod: {editingPromo.code}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Status</Label>
                <Select 
                  value={editingPromo.is_active ? 'active' : 'inactive'} 
                  onValueChange={(v) => {
                    updatePromoMutation.mutate({ 
                      promoId: editingPromo.id, 
                      is_active: v === 'active' 
                    });
                    setEditingPromo({ ...editingPromo, is_active: v === 'active' });
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Activ</SelectItem>
                    <SelectItem value="inactive">Inactiv</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2 min-w-0">
                  <Label>Utilizări Maxime</Label>
                  <Input
                    type="number"
                    value={editingPromo.max_uses}
                    onChange={(e) => {
                      const max_uses = parseInt(e.target.value) || 100;
                      updatePromoMutation.mutate({ promoId: editingPromo.id, max_uses });
                      setEditingPromo({ ...editingPromo, max_uses });
                    }}
                  />
                </div>
                <div className="space-y-2 min-w-0">
                  <Label>Data Expirare</Label>
                  <Input
                    type="date"
                    value={editingPromo.expires_at ? format(new Date(editingPromo.expires_at), 'yyyy-MM-dd') : ''}
                    onChange={(e) => {
                      const expires_at = e.target.value;
                      updatePromoMutation.mutate({ promoId: editingPromo.id, expires_at });
                      setEditingPromo({ ...editingPromo, expires_at });
                    }}
                  />
                </div>
              </div>

              <div className="bg-cell-2 rounded-[14px] p-4">
                <h4 className="font-semibold text-label mb-2 flex items-center gap-2">
                  <Award className="w-5 h-5 shrink-0 text-tint" strokeWidth={1.75} aria-hidden="true" />
                  <span className="min-w-0 break-words">Statistici Utilizare</span>
                </h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="min-w-0">
                    <p className="text-label-2 break-words">Utilizări:</p>
                    <p className="font-semibold tabular-nums text-label">{editingPromo.used_count} / {editingPromo.max_uses}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-label-2 break-words">Creat la:</p>
                    <p className="font-semibold tabular-nums text-label">
                      {format(new Date(editingPromo.created_at), 'dd MMM yyyy')}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
