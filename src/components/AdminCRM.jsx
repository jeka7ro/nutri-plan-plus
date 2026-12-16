import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle 
} from "@/components/ui/dialog";
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { 
  Users, TrendingUp, CheckCircle, Activity, Plus, Search, Filter, X, Edit, Trash2,
  Mail, Phone, Calendar, MessageSquare, Award
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";

export default function AdminCRM() {
  const queryClient = useQueryClient();
  const [selectedLead, setSelectedLead] = useState(null);
  const [showAddLead, setShowAddLead] = useState(false);
  const [filters, setFilters] = useState({ stage: 'all', source: 'all', search: '' });
  const [newLead, setNewLead] = useState({
    email: '',
    first_name: '',
    last_name: '',
    phone: '',
    source: 'manual',
    notes: ''
  });

  // Fetch leads
  const { data: crmData } = useQuery({
    queryKey: ['crmLeads', filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters.stage && filters.stage !== 'all') params.append('stage', filters.stage);
      if (filters.source && filters.source !== 'all') params.append('source', filters.source);
      if (filters.search) params.append('search', filters.search);
      
      const response = await fetch(`/api/admin/users?type=crm&${params}`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('auth_token')}` }
      });
      
      if (!response.ok) return { leads: [], stats: [] };
      return response.json();
    },
  });

  const leads = crmData?.leads || [];
  const stats = crmData?.stats || [];

  // Pipeline stats
  const pipelineStats = {
    total: leads.length,
    qualified: stats.find(s => s.stage === 'qualified')?.count || 0,
    converted: stats.find(s => s.stage === 'converted')?.count || 0,
    conversionRate: leads.length > 0 ? ((stats.find(s => s.stage === 'converted')?.count || 0) / leads.length * 100).toFixed(1) : 0
  };

  // Create lead mutation
  const createLeadMutation = useMutation({
    mutationFn: async (data) => {
      const response = await fetch('/api/admin/users?type=crm', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: JSON.stringify(data)
      });
      if (!response.ok) throw new Error('Failed to create lead');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['crmLeads']);
      setShowAddLead(false);
      setNewLead({ email: '', first_name: '', last_name: '', phone: '', source: 'manual', notes: '' });
    }
  });

  // Update lead mutation
  const updateLeadMutation = useMutation({
    mutationFn: async ({ leadId, ...data }) => {
      const response = await fetch('/api/admin/users?type=crm', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: JSON.stringify({ leadId, ...data })
      });
      if (!response.ok) throw new Error('Failed to update lead');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['crmLeads']);
    }
  });

  const stageColors = {
    new: 'bg-tint-soft text-tint-text',
    contacted: 'bg-fill text-sys-orange',
    qualified: 'bg-fill text-sys-purple',
    converted: 'bg-fill text-sys-green',
    lost: 'bg-fill text-label-2'
  };

  const stageLabels = {
    new: 'Nou',
    contacted: 'Contactat',
    qualified: 'Calificat',
    converted: 'Convertit',
    lost: 'Pierdut'
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-cell rounded-[22px] p-4 min-w-0 flex flex-col gap-2">
          <Users className="w-6 h-6 text-tint" strokeWidth={1.75} aria-hidden="true" />
          <p className="text-footnote text-label-2 break-words">Total Leads</p>
          <p className="text-2xl font-bold tabular-nums text-label truncate">{pipelineStats.total}</p>
        </div>

        <div className="bg-cell rounded-[22px] p-4 min-w-0 flex flex-col gap-2">
          <TrendingUp className="w-6 h-6 text-tint" strokeWidth={1.75} aria-hidden="true" />
          <p className="text-footnote text-label-2 break-words">Calificați</p>
          <p className="text-2xl font-bold tabular-nums text-label truncate">{pipelineStats.qualified}</p>
        </div>

        <div className="bg-cell rounded-[22px] p-4 min-w-0 flex flex-col gap-2">
          <CheckCircle className="w-6 h-6 text-tint" strokeWidth={1.75} aria-hidden="true" />
          <p className="text-footnote text-label-2 break-words">Convertiți</p>
          <p className="text-2xl font-bold tabular-nums text-label truncate">{pipelineStats.converted}</p>
        </div>

        <div className="bg-cell rounded-[22px] p-4 min-w-0 flex flex-col gap-2">
          <Activity className="w-6 h-6 text-tint" strokeWidth={1.75} aria-hidden="true" />
          <p className="text-footnote text-label-2 break-words">Conversion Rate</p>
          <p className="text-2xl font-bold tabular-nums text-label truncate">{pipelineStats.conversionRate}%</p>
        </div>
      </div>

      {/* Leads Table */}
      <Card className="border-0 shadow-none bg-cell rounded-[22px]">
        <CardHeader className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="text-xl font-bold text-label min-w-0 break-words">CRM Leads</CardTitle>
            <Button 
              size="sm" 
              onClick={() => setShowAddLead(true)}
            >
              <Plus strokeWidth={1.75} aria-hidden="true" />
              Add Lead
            </Button>
          </div>

          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-label-3 pointer-events-none" strokeWidth={1.75} aria-hidden="true" />
              <Input
                placeholder="Caută email, nume..."
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                className="pl-10"
                aria-label="Caută email, nume"
              />
            </div>
            <Select value={filters.stage} onValueChange={(v) => setFilters({ ...filters, stage: v })}>
              <SelectTrigger className="w-full sm:w-40" aria-label="Stage">
                <SelectValue placeholder="Toate stages" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toate</SelectItem>
                <SelectItem value="new">Nou</SelectItem>
                <SelectItem value="contacted">Contactat</SelectItem>
                <SelectItem value="qualified">Calificat</SelectItem>
                <SelectItem value="converted">Convertit</SelectItem>
                <SelectItem value="lost">Pierdut</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filters.source} onValueChange={(v) => setFilters({ ...filters, source: v })}>
              <SelectTrigger className="w-full sm:w-40" aria-label="Source">
                <SelectValue placeholder="Toate surse" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toate</SelectItem>
                <SelectItem value="website">Website</SelectItem>
                <SelectItem value="facebook">Facebook</SelectItem>
                <SelectItem value="google">Google</SelectItem>
                <SelectItem value="referral">Referral</SelectItem>
                <SelectItem value="manual">Manual</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className={leads.length === 0 ? undefined : "p-0 pb-2 sm:p-0 sm:pb-2"}>
          {leads.length === 0 ? (
            <div className="flex flex-col items-center text-center py-10 gap-2">
              <Users className="w-12 h-12 text-label-3" strokeWidth={1.75} aria-hidden="true" />
              <p className="text-lg font-semibold text-label break-words">Nu există leads încă. Adaugă primul lead!</p>
              <Button size="sm" className="mt-2" onClick={() => setShowAddLead(true)}>
                <Plus strokeWidth={1.75} aria-hidden="true" />
                Add Lead
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table className="min-w-[760px]">
                <TableHeader>
                  <TableRow className="sticky top-0 bg-cell border-b border-separator hover:bg-transparent">
                    <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Lead</TableHead>
                    <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Contact</TableHead>
                    <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Stage</TableHead>
                    <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Score</TableHead>
                    <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Source</TableHead>
                    <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Data</TableHead>
                    <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Acțiuni</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {leads.map((lead) => (
                    <TableRow key={lead.id} className="border-b border-separator hover:bg-transparent">
                      <TableCell className="px-4 py-3 text-sm cursor-pointer max-w-[240px]" onClick={() => setSelectedLead(lead)}>
                        <div className="min-w-0">
                          <p className="font-semibold text-label truncate">
                            {lead.first_name} {lead.last_name}
                          </p>
                          <p className="text-footnote text-label-2 truncate">{lead.email}</p>
                        </div>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-sm">
                        <p className="text-sm text-label tabular-nums whitespace-nowrap">{lead.phone || '-'}</p>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-sm">
                        <Badge className={`${stageColors[lead.stage]} border-0 shadow-none whitespace-nowrap`}>
                          {stageLabels[lead.stage]}
                        </Badge>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-sm">
                        <div className="flex items-center gap-2">
                          <div className="w-16 bg-fill rounded-full h-2 overflow-hidden">
                            <div 
                              className="bg-tint h-2 rounded-full" 
                              style={{ width: `${lead.score}%` }}
                            />
                          </div>
                          <span className="text-footnote text-label-2 tabular-nums">{lead.score}</span>
                        </div>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-sm">
                        <Badge className="bg-fill text-label-2 border-0 shadow-none">{lead.source}</Badge>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-sm">
                        <p className="text-footnote text-label-2 tabular-nums whitespace-nowrap">
                          {format(new Date(lead.created_at), 'dd MMM yyyy')}
                        </p>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-sm">
                        <div className="flex gap-2">
                          <Button 
                            size="icon" 
                            variant="ghost"
                            className="min-h-11 min-w-11"
                            onClick={() => setSelectedLead(lead)}
                            aria-label="Editează lead"
                          >
                            <Edit strokeWidth={1.75} aria-hidden="true" />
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

      {/* Add Lead Dialog */}
      <Dialog open={showAddLead} onOpenChange={setShowAddLead}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Adaugă Lead Nou</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2 min-w-0">
                <Label>Prenume</Label>
                <Input
                  value={newLead.first_name}
                  onChange={(e) => setNewLead({ ...newLead, first_name: e.target.value })}
                  placeholder="Ion"
                />
              </div>
              <div className="space-y-2 min-w-0">
                <Label>Nume</Label>
                <Input
                  value={newLead.last_name}
                  onChange={(e) => setNewLead({ ...newLead, last_name: e.target.value })}
                  placeholder="Popescu"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Email *</Label>
              <Input
                type="email"
                value={newLead.email}
                onChange={(e) => setNewLead({ ...newLead, email: e.target.value })}
                placeholder="email@exemplu.ro"
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Telefon</Label>
              <Input
                value={newLead.phone}
                onChange={(e) => setNewLead({ ...newLead, phone: e.target.value })}
                placeholder="+40 712 345 678"
              />
            </div>
            <div className="space-y-2">
              <Label>Sursă</Label>
              <Select value={newLead.source} onValueChange={(v) => setNewLead({ ...newLead, source: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="website">Website</SelectItem>
                  <SelectItem value="facebook">Facebook</SelectItem>
                  <SelectItem value="google">Google</SelectItem>
                  <SelectItem value="referral">Referral</SelectItem>
                  <SelectItem value="manual">Manual</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Note</Label>
              <Textarea
                value={newLead.notes}
                onChange={(e) => setNewLead({ ...newLead, notes: e.target.value })}
                placeholder="Note despre lead..."
                rows={3}
              />
            </div>
            <Button
              onClick={() => createLeadMutation.mutate(newLead)}
              disabled={!newLead.email || createLeadMutation.isLoading}
              className="w-full"
            >
              {createLeadMutation.isLoading ? 'Se salvează...' : 'Adaugă Lead'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Lead Details Dialog */}
      {selectedLead && (
        <Dialog open={!!selectedLead} onOpenChange={() => setSelectedLead(null)}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="min-w-0 break-words">
                {selectedLead.first_name} {selectedLead.last_name}
              </DialogTitle>
            </DialogHeader>
            
            <Tabs defaultValue="details" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="details">Detalii</TabsTrigger>
                <TabsTrigger value="activities">Activități</TabsTrigger>
                <TabsTrigger value="conversion">Conversie</TabsTrigger>
              </TabsList>

              <TabsContent value="details" className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2 min-w-0">
                    <Label>Stage</Label>
                    <Select 
                      value={selectedLead.stage} 
                      onValueChange={(v) => {
                        updateLeadMutation.mutate({ leadId: selectedLead.id, stage: v });
                        setSelectedLead({ ...selectedLead, stage: v });
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="new">Nou</SelectItem>
                        <SelectItem value="contacted">Contactat</SelectItem>
                        <SelectItem value="qualified">Calificat</SelectItem>
                        <SelectItem value="converted">Convertit</SelectItem>
                        <SelectItem value="lost">Pierdut</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2 min-w-0">
                    <Label>Lead Score (0-100)</Label>
                    <Input
                      type="number"
                      min="0"
                      max="100"
                      value={selectedLead.score}
                      onChange={(e) => {
                        const score = parseInt(e.target.value) || 0;
                        updateLeadMutation.mutate({ leadId: selectedLead.id, score });
                        setSelectedLead({ ...selectedLead, score });
                      }}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Email</Label>
                  <div className="flex items-center gap-2 text-base text-label min-w-0">
                    <Mail className="w-5 h-5 shrink-0 text-tint" strokeWidth={1.75} aria-hidden="true" />
                    <span className="min-w-0 break-all">{selectedLead.email}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Telefon</Label>
                  <div className="flex items-center gap-2 text-base text-label min-w-0">
                    <Phone className="w-5 h-5 shrink-0 text-tint" strokeWidth={1.75} aria-hidden="true" />
                    <span className="min-w-0 break-words tabular-nums">{selectedLead.phone || '-'}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Sursă</Label>
                  <div>
                    <Badge className="bg-fill text-label-2 border-0 shadow-none">{selectedLead.source}</Badge>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Note</Label>
                  <Textarea
                    value={selectedLead.notes || ''}
                    onChange={(e) => {
                      updateLeadMutation.mutate({ leadId: selectedLead.id, notes: e.target.value });
                      setSelectedLead({ ...selectedLead, notes: e.target.value });
                    }}
                    rows={4}
                  />
                </div>
              </TabsContent>

              <TabsContent value="activities">
                <div className="flex flex-col items-center text-center py-8 gap-2">
                  <MessageSquare className="w-12 h-12 text-label-3" strokeWidth={1.75} aria-hidden="true" />
                  <p className="text-lg font-semibold text-label break-words">Activități CRM - În dezvoltare...</p>
                  <p className="text-sm text-label-2 break-words">Email-uri trimise, apeluri, note, etc.</p>
                </div>
              </TabsContent>

              <TabsContent value="conversion">
                <div className="space-y-4">
                  <Card className="border-0 shadow-none bg-cell-2 rounded-[22px]">
                    <CardContent className="p-4 sm:p-5">
                      <h3 className="text-lg font-semibold text-label mb-2 break-words">Conversie în Utilizator</h3>
                      <p className="text-sm text-label-2 mb-4 break-words">
                        Transformă acest lead într-un utilizator activ al platformei
                      </p>
                      <Button className="w-full">
                        <Award strokeWidth={1.75} aria-hidden="true" />
                        Convertește în User
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </Tabs>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

