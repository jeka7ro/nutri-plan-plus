import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import localApi from '@/api/localClient';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  CreditCard, Settings, Activity, TrendingUp, AlertCircle, CheckCircle,
  Eye, Edit, Trash2, Plus, RefreshCw, DollarSign, Euro, Banknote,
  Globe, Shield, Zap, Clock, BarChart3
} from "lucide-react";

const AdminPayments = () => {
  const [activeProcessor, setActiveProcessor] = useState(null);
  const [showAddProcessor, setShowAddProcessor] = useState(false);
  const [newProcessorData, setNewProcessorData] = useState({
    name: '',
    processor_type: '',
    region: '',
    api_key: '',
    secret_key: '',
    webhook_url: '',
    commission_rate: 0,
    currency: 'RON',
    supported_methods: [],
    test_mode: true
  });
  
  const queryClient = useQueryClient();

  // Fetch payment processors from API
  const { data: paymentProcessors = [], isLoading: processorsLoading } = useQuery({
    queryKey: ['paymentProcessors'],
    queryFn: () => localApi.admin.paymentProcessors.list(),
    retry: false,
  });

  // Fetch transactions from API
  const { data: transactions = [], isLoading: transactionsLoading } = useQuery({
    queryKey: ['paymentTransactions'],
    queryFn: () => localApi.admin.paymentTransactions.list({ limit: 50 }),
    retry: false,
  });

  // Create processor mutation
  const createProcessorMutation = useMutation({
    mutationFn: (processorData) => localApi.admin.paymentProcessors.create(processorData),
    onSuccess: () => {
      queryClient.invalidateQueries(['paymentProcessors']);
      setShowAddProcessor(false);
      setNewProcessorData({
        name: '',
        processor_type: '',
        region: '',
        api_key: '',
        secret_key: '',
        webhook_url: '',
        commission_rate: 0,
        currency: 'RON',
        supported_methods: [],
        test_mode: true
      });
    },
  });

  // Mock data pentru procesatori de plăți (fallback)
  const mockProcessors = [
    {
      id: 'viva_ro',
      name: 'VIVA Wallet',
      region: 'Romania',
      status: 'active',
      apiKey: 'viva_****_****',
      secretKey: '****',
      webhookUrl: 'https://eatnfit.app/webhooks/viva',
      commission: 1.9,
      currency: 'RON',
      methods: ['card', 'transfer', 'wallet'],
      monthlyVolume: 15420.50,
      monthlyTransactions: 89,
      lastTransaction: '2024-11-12T14:30:00Z',
      testMode: false,
      logo: 'RO'
    }
  ];

  // Mock transactions data
  const mockTransactions = [
    {
      id: 'tx_001',
      processor: 'viva_ro',
      amount: 29.99,
      currency: 'RON',
      status: 'completed',
      customer: 'maria.popescu@email.com',
      date: '2024-11-12T14:30:00Z',
      method: 'card',
      fee: 0.57
    },
    {
      id: 'tx_002',
      processor: 'revolut_eu',
      amount: 19.99,
      currency: 'EUR',
      status: 'completed',
      customer: 'john.doe@email.com',
      date: '2024-11-12T12:15:00Z',
      method: 'revolut_pay',
      fee: 0.24
    },
    {
      id: 'tx_003',
      processor: 'stripe_global',
      amount: 39.99,
      currency: 'USD',
      status: 'pending',
      customer: 'sarah.wilson@email.com',
      date: '2024-11-12T13:45:00Z',
      method: 'apple_pay',
      fee: 1.16
    }
  ];

  useEffect(() => {
    setTransactions(mockTransactions);
  }, []);

  const getStatusBadge = (status) => {
    const variants = {
      active: { color: 'text-sys-green', icon: CheckCircle },
      inactive: { color: 'text-label-2', icon: AlertCircle },
      error: { color: 'text-sys-red', icon: AlertCircle }
    };
    
    const variant = variants[status] || variants.inactive;
    const Icon = variant.icon;
    
    return (
      <Badge className={`border-0 shadow-none bg-fill hover:bg-fill text-xs font-medium ${variant.color}`}>
        <Icon className="w-3 h-3 mr-1" strokeWidth={1.75} aria-hidden="true" />
        {status === 'active' ? 'Activ' : status === 'inactive' ? 'Inactiv' : 'Eroare'}
      </Badge>
    );
  };

  const getRegionFlag = (region) => {
    const flags = {
      'România': 'RO',
      'Europa': 'EU',
      'Global': 'Global',
      'SUA': 'US'
    };
    return flags[region] || '';
  };

  const formatCurrency = (amount, currency) => {
    return new Intl.NumberFormat('ro-RO', {
      style: 'currency',
      currency: currency || 'RON'
    }).format(amount);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('ro-RO');
  };

  const totalStats = {
    totalVolume: paymentProcessors.reduce((sum, p) => sum + p.monthlyVolume, 0),
    totalTransactions: paymentProcessors.reduce((sum, p) => sum + p.monthlyTransactions, 0),
    activeProcessors: paymentProcessors.filter(p => p.status === 'active').length,
    avgCommission: paymentProcessors.reduce((sum, p) => sum + p.commission, 0) / paymentProcessors.length
  };

  return (
    <div className="space-y-6">
      {/* Header cu statistici generale */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-cell rounded-[22px] p-4 min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-footnote text-label-2 break-words">Volum Total Luna</p>
              <p className="text-2xl font-bold tabular-nums text-label truncate">
                {formatCurrency(totalStats.totalVolume, 'RON')}
              </p>
            </div>
            <DollarSign className="w-[22px] h-[22px] shrink-0 text-tint" strokeWidth={1.75} aria-hidden="true" />
          </div>
        </div>

        <div className="bg-cell rounded-[22px] p-4 min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-footnote text-label-2 break-words">Tranzacții Luna</p>
              <p className="text-2xl font-bold tabular-nums text-label truncate">
                {totalStats.totalTransactions}
              </p>
            </div>
            <BarChart3 className="w-[22px] h-[22px] shrink-0 text-tint" strokeWidth={1.75} aria-hidden="true" />
          </div>
        </div>

        <div className="bg-cell rounded-[22px] p-4 min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-footnote text-label-2 break-words">Procesatori Activi</p>
              <p className="text-2xl font-bold tabular-nums text-label truncate">
                {totalStats.activeProcessors}/{paymentProcessors.length}
              </p>
            </div>
            <CheckCircle className="w-[22px] h-[22px] shrink-0 text-tint" strokeWidth={1.75} aria-hidden="true" />
          </div>
        </div>

        <div className="bg-cell rounded-[22px] p-4 min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-footnote text-label-2 break-words">Comision Mediu</p>
              <p className="text-2xl font-bold tabular-nums text-label truncate">
                {totalStats.avgCommission.toFixed(1)}%
              </p>
            </div>
            <TrendingUp className="w-[22px] h-[22px] shrink-0 text-tint" strokeWidth={1.75} aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* Tab-uri principale */}
      <Tabs defaultValue="processors" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="processors" className="min-w-0">
            <CreditCard className="w-4 h-4 mr-1.5 shrink-0 hidden sm:inline" strokeWidth={1.75} aria-hidden="true" />
            <span className="truncate">Procesatori</span>
          </TabsTrigger>
          <TabsTrigger value="transactions" className="min-w-0">
            <Activity className="w-4 h-4 mr-1.5 shrink-0 hidden sm:inline" strokeWidth={1.75} aria-hidden="true" />
            <span className="truncate">Tranzacții</span>
          </TabsTrigger>
          <TabsTrigger value="analytics" className="min-w-0">
            <BarChart3 className="w-4 h-4 mr-1.5 shrink-0 hidden sm:inline" strokeWidth={1.75} aria-hidden="true" />
            <span className="truncate">Analiză</span>
          </TabsTrigger>
        </TabsList>

        {/* Tab Procesatori */}
        <TabsContent value="processors" className="space-y-4">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <h3 className="text-lg font-semibold text-label min-w-0 break-words">Procesatori de Plăți</h3>
            <Dialog open={showAddProcessor} onOpenChange={setShowAddProcessor}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  Adaugă Procesator
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Adaugă Procesator de Plăți</DialogTitle>
                </DialogHeader>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4">
                  <div className="space-y-2 min-w-0">
                    <Label>Nume Procesator</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Selectează procesator" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="viva">VIVA Wallet</SelectItem>
                        <SelectItem value="revolut">Revolut Business</SelectItem>
                        <SelectItem value="stripe">Stripe</SelectItem>
                        <SelectItem value="paypal">PayPal</SelectItem>
                        <SelectItem value="square">Square</SelectItem>
                        <SelectItem value="euplatesc">EuPlătesc</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2 min-w-0">
                    <Label>Regiune</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Selectează regiunea" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="romania">România (RO)</SelectItem>
                        <SelectItem value="europa">Europa (EU)</SelectItem>
                        <SelectItem value="sua">Statele Unite (US)</SelectItem>
                        <SelectItem value="global">Internațional (Global)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2 min-w-0">
                    <Label>API Key</Label>
                    <Input placeholder="Introdu API Key" />
                  </div>
                  <div className="space-y-2 min-w-0">
                    <Label>Secret Key</Label>
                    <Input type="password" placeholder="Introdu Secret Key" />
                  </div>
                  <div className="space-y-2 min-w-0">
                    <Label>Webhook URL</Label>
                    <Input placeholder="https://eatnfit.app/webhooks/..." />
                  </div>
                  <div className="space-y-2 min-w-0">
                    <Label>Comision (%)</Label>
                    <Input type="number" step="0.1" placeholder="2.9" />
                  </div>
                  <div className="flex items-center justify-between gap-3 min-h-11 sm:col-span-2">
                    <Label htmlFor="test-mode" className="min-w-0 break-words">Mod Test (Sandbox)</Label>
                    <Switch id="test-mode" />
                  </div>
                </div>
                <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                  <Button variant="secondary" onClick={() => setShowAddProcessor(false)}>
                    Anulează
                  </Button>
                  <Button>
                    Salvează Procesator
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid gap-4">
            {paymentProcessors.map((processor) => (
              <div key={processor.id} className="bg-cell rounded-[22px] p-4 sm:p-5 min-w-0">
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 shrink-0 rounded-full bg-fill flex items-center justify-center text-footnote font-semibold text-label-2">{processor.logo}</div>
                    <div className="min-w-0">
                      <h4 className="font-semibold text-lg text-label truncate">{processor.name}</h4>
                      <p className="text-sm text-label-2 truncate">
                        {getRegionFlag(processor.region)} {processor.region}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {getStatusBadge(processor.status)}
                    <Button variant="secondary" size="icon" aria-label="Setări procesator">
                      <Settings className="w-5 h-5" strokeWidth={1.75} />
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                  <div className="min-w-0">
                    <p className="text-footnote text-label-2 break-words">Volum Luna</p>
                    <p className="font-semibold tabular-nums text-label truncate">{formatCurrency(processor.monthlyVolume, processor.currency)}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-footnote text-label-2 break-words">Tranzacții</p>
                    <p className="font-semibold tabular-nums text-label truncate">{processor.monthlyTransactions}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-footnote text-label-2 break-words">Comision</p>
                    <p className="font-semibold tabular-nums text-label truncate">{processor.commission}%</p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-footnote text-label-2 break-words">Ultima Tranzacție</p>
                    <p className="font-semibold text-footnote tabular-nums text-label break-words">
                      {processor.lastTransaction ? formatDate(processor.lastTransaction) : 'N/A'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 mb-4">
                  {processor.methods.map((method) => (
                    <Badge key={method} className="border-0 shadow-none bg-fill text-label-2 text-xs font-medium hover:bg-fill">
                      {method}
                    </Badge>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className="text-label-2 font-mono text-footnote truncate min-w-0">
                      API: {processor.apiKey}
                    </span>
                    {processor.testMode && (
                      <Badge className="border-0 shadow-none bg-fill text-sys-orange text-xs font-medium hover:bg-fill">
                        <Zap className="w-3 h-3 mr-1" strokeWidth={1.75} aria-hidden="true" />
                        Test Mode
                      </Badge>
                    )}
                  </div>
                  <Button variant="outline" size="sm">
                    <Eye className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                    Detalii
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        {/* Tab Tranzacții */}
        <TabsContent value="transactions" className="space-y-4">
          <div className="bg-cell rounded-[22px] min-w-0 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
              <h3 className="text-lg font-semibold text-label min-w-0 break-words">Tranzacții Recente</h3>
              <Button variant="outline" size="sm">
                <RefreshCw className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                Actualizează
              </Button>
            </div>
            <div className="overflow-x-auto">
              <Table className="min-w-[880px]">
                <TableHeader className="[&_tr]:border-separator">
                  <TableRow className="sticky top-0 bg-cell border-b border-separator hover:bg-cell">
                    <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">ID Tranzacție</TableHead>
                    <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Procesator</TableHead>
                    <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Client</TableHead>
                    <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Sumă</TableHead>
                    <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Metodă</TableHead>
                    <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Status</TableHead>
                    <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Data</TableHead>
                    <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Acțiuni</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map((tx) => (
                    <TableRow key={tx.id} className="border-b border-separator hover:bg-transparent">
                      <TableCell className="px-4 py-3 font-mono text-sm text-label">{tx.id}</TableCell>
                      <TableCell className="px-4 py-3 text-sm text-label">
                        {paymentProcessors.find(p => p.id === tx.processor)?.name}
                      </TableCell>
                      <TableCell className="px-4 py-3 text-sm text-label break-words">{tx.customer}</TableCell>
                      <TableCell className="px-4 py-3 text-sm font-semibold tabular-nums text-label whitespace-nowrap">
                        {formatCurrency(tx.amount, tx.currency)}
                      </TableCell>
                      <TableCell className="px-4 py-3 text-sm">
                        <Badge className="border-0 shadow-none bg-fill text-label-2 text-xs font-medium hover:bg-fill">{tx.method}</Badge>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-sm">
                        <Badge className={`border-0 shadow-none bg-fill hover:bg-fill text-xs font-medium ${
                          tx.status === 'completed' ? 'text-sys-green' :
                          tx.status === 'pending' ? 'text-sys-orange' :
                          'text-sys-red'
                        }`}>
                          {tx.status === 'completed' ? 'Completată' :
                           tx.status === 'pending' ? 'În așteptare' : 'Eșuată'}
                        </Badge>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-sm tabular-nums text-label-2 whitespace-nowrap">{formatDate(tx.date)}</TableCell>
                      <TableCell className="px-4 py-3 text-sm">
                        <Button variant="secondary" size="icon" aria-label={`Vezi tranzacția ${tx.id}`}>
                          <Eye className="w-5 h-5" strokeWidth={1.75} />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </TabsContent>

        {/* Tab Analiză */}
        <TabsContent value="analytics" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-cell rounded-[22px] p-4 sm:p-5 min-w-0">
              <h3 className="text-lg font-semibold text-label mb-4 break-words">Performanță pe Procesatori</h3>
              <div className="space-y-4">
                {paymentProcessors.map((processor) => (
                  <div key={processor.id} className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 shrink-0 rounded-full bg-fill flex items-center justify-center text-xs font-semibold text-label-2">{processor.logo}</span>
                      <span className="font-medium text-label truncate">{processor.name}</span>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-semibold tabular-nums text-label">{formatCurrency(processor.monthlyVolume, processor.currency)}</p>
                      <p className="text-footnote tabular-nums text-label-2">
                        {processor.monthlyTransactions} tranzacții
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-cell rounded-[22px] p-4 sm:p-5 min-w-0">
              <h3 className="text-lg font-semibold text-label mb-4 break-words">Comparație Comisioane</h3>
              <div className="space-y-4">
                {paymentProcessors
                  .sort((a, b) => a.commission - b.commission)
                  .map((processor) => (
                  <div key={processor.id} className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 shrink-0 rounded-full bg-fill flex items-center justify-center text-xs font-semibold text-label-2">{processor.logo}</span>
                      <span className="font-medium text-label truncate">{processor.name}</span>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-semibold text-lg tabular-nums text-label">{processor.commission}%</p>
                      <p className="text-footnote tabular-nums text-label-2">
                        ~{formatCurrency(processor.monthlyVolume * processor.commission / 100, processor.currency)} taxe
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminPayments;
