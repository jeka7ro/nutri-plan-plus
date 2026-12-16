import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from "@/components/ui/select";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { 
  TrendingUp, DollarSign, Calendar, Download, Eye, BarChart3
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { format, subDays } from "date-fns";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function AdminSales() {
  const [period, setPeriod] = useState('30');

  // Fetch sales data
  const { data: salesData } = useQuery({
    queryKey: ['adminSales', period],
    queryFn: async () => {
      const response = await fetch(`/api/admin/users?type=sales&period=${period}`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('auth_token')}` }
      });
      
      if (!response.ok) return { stats: {}, dailyRevenue: [], transactions: [] };
      return response.json();
    },
  });

  const stats = salesData?.stats || { total_revenue: 0, total_transactions: 0, avg_transaction: 0 };
  const dailyRevenue = salesData?.dailyRevenue || [];
  const transactions = salesData?.transactions || [];

  // Export to Excel (simple CSV format for now)
  const exportToExcel = () => {
    const headers = ['ID', 'Utilizator', 'Email', 'Plan', 'Sumă (RON)', 'Data', 'Status'];
    const rows = transactions.map(t => [
      t.id,
      `${t.first_name} ${t.last_name}`,
      t.email,
      t.plan,
      t.amount,
      format(new Date(t.transaction_date), 'dd/MM/yyyy'),
      t.status
    ]);

    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `sales_export_${format(new Date(), 'yyyy-MM-dd')}.csv`;
    link.click();
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-label min-w-0 break-words">Sales Dashboard</h2>
        <div className="flex flex-wrap gap-3 min-w-0">
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-44" aria-label="Perioadă">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Ultimele 7 zile</SelectItem>
              <SelectItem value="30">Ultimele 30 zile</SelectItem>
              <SelectItem value="90">Ultimele 90 zile</SelectItem>
              <SelectItem value="365">Ultimul an</SelectItem>
            </SelectContent>
          </Select>
          <Button 
            variant="outline" 
            size="sm"
            onClick={exportToExcel}
            disabled={transactions.length === 0}
          >
            <Download className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            Export Excel
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="bg-cell rounded-[22px] p-4 min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-footnote text-label-2 break-words">Venit Total</p>
              <p className="text-2xl font-bold tabular-nums text-label truncate">{stats.total_revenue?.toFixed(0)} RON</p>
              <p className="text-xs text-label-2 mt-1 break-words">↑ Ultimele {period} zile</p>
            </div>
            <DollarSign className="w-[22px] h-[22px] shrink-0 text-tint" strokeWidth={1.75} aria-hidden="true" />
          </div>
        </div>

        <div className="bg-cell rounded-[22px] p-4 min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-footnote text-label-2 break-words">Tranzacții</p>
              <p className="text-2xl font-bold tabular-nums text-label truncate">{stats.total_transactions || 0}</p>
              <p className="text-xs text-label-2 mt-1 break-words">Total comenzi</p>
            </div>
            <TrendingUp className="w-[22px] h-[22px] shrink-0 text-tint" strokeWidth={1.75} aria-hidden="true" />
          </div>
        </div>

        <div className="bg-cell rounded-[22px] p-4 min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-footnote text-label-2 break-words">Medie / Tranzacție</p>
              <p className="text-2xl font-bold tabular-nums text-label truncate">{stats.avg_transaction?.toFixed(0)} RON</p>
              <p className="text-xs text-label-2 mt-1 break-words">Valoare medie</p>
            </div>
            <Calendar className="w-[22px] h-[22px] shrink-0 text-tint" strokeWidth={1.75} aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* Revenue Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Line Chart - Daily Revenue */}
        <div className="bg-cell rounded-[22px] p-4 sm:p-5 min-w-0">
          <h3 className="text-lg font-semibold text-label mb-4 break-words">Venit Zilnic</h3>
          {dailyRevenue.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={dailyRevenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--separator)" vertical={false} />
                <XAxis 
                  dataKey="date" 
                  stroke="var(--label-2)"
                  fontSize={12}
                  tickLine={false}
                  axisLine={{ stroke: 'var(--separator)' }}
                  tickFormatter={(date) => format(new Date(date), 'dd MMM')}
                />
                <YAxis 
                  stroke="var(--label-2)"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value) => `${value} RON`}
                />
                <Tooltip
                  contentStyle={{ 
                    backgroundColor: 'var(--cell)', 
                    border: '1px solid var(--separator)',
                    borderRadius: '14px',
                    color: 'var(--label)'
                  }}
                  labelStyle={{ color: 'var(--label-2)' }}
                  labelFormatter={(date) => format(new Date(date), 'dd MMMM yyyy')}
                  formatter={(value) => [`${value} RON`, 'Venit']}
                />
                <Line 
                  type="monotone" 
                  dataKey="revenue" 
                  stroke="var(--tint)" 
                  strokeWidth={2.5}
                  dot={{ fill: 'var(--tint)', r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex flex-col items-center justify-center gap-2 text-center px-4">
              <TrendingUp className="w-12 h-12 text-label-3" strokeWidth={1.75} aria-hidden="true" />
              <p className="text-sm text-label-2 break-words">Nu există date pentru această perioadă</p>
            </div>
          )}
        </div>

        {/* Bar Chart - Transactions per Day */}
        <div className="bg-cell rounded-[22px] p-4 sm:p-5 min-w-0">
          <h3 className="text-lg font-semibold text-label mb-4 break-words">Tranzacții Zilnice</h3>
          {dailyRevenue.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={dailyRevenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--separator)" vertical={false} />
                <XAxis 
                  dataKey="date" 
                  stroke="var(--label-2)"
                  fontSize={12}
                  tickLine={false}
                  axisLine={{ stroke: 'var(--separator)' }}
                  tickFormatter={(date) => format(new Date(date), 'dd MMM')}
                />
                <YAxis 
                  stroke="var(--label-2)"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'var(--fill)' }}
                  contentStyle={{ 
                    backgroundColor: 'var(--cell)', 
                    border: '1px solid var(--separator)',
                    borderRadius: '14px',
                    color: 'var(--label)'
                  }}
                  labelStyle={{ color: 'var(--label-2)' }}
                  labelFormatter={(date) => format(new Date(date), 'dd MMMM yyyy')}
                  formatter={(value) => [`${value}`, 'Tranzacții']}
                />
                <Bar 
                  dataKey="count" 
                  fill="var(--tint)"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex flex-col items-center justify-center gap-2 text-center px-4">
              <BarChart3 className="w-12 h-12 text-label-3" strokeWidth={1.75} aria-hidden="true" />
              <p className="text-sm text-label-2 break-words">Nu există date pentru această perioadă</p>
            </div>
          )}
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-cell rounded-[22px] min-w-0 overflow-hidden">
        <h3 className="text-lg font-semibold text-label p-4 sm:p-5 break-words">Istoric Tranzacții</h3>
        {transactions.length === 0 ? (
          <div className="text-center px-4 pb-10 pt-4 flex flex-col items-center gap-2">
            <DollarSign className="w-12 h-12 text-label-3" strokeWidth={1.75} aria-hidden="true" />
            <p className="text-sm text-label-2 break-words">Nu există tranzacții pentru această perioadă.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table className="min-w-[760px]">
              <TableHeader className="[&_tr]:border-separator">
                <TableRow className="sticky top-0 bg-cell border-b border-separator hover:bg-cell">
                  <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">ID</TableHead>
                  <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Utilizator</TableHead>
                  <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Plan</TableHead>
                  <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Sumă</TableHead>
                  <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Data</TableHead>
                  <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((transaction) => (
                  <TableRow key={transaction.id} className="border-b border-separator hover:bg-transparent">
                    <TableCell className="px-4 py-3 text-sm">
                      <span className="text-footnote tabular-nums text-label-2">#{transaction.id}</span>
                    </TableCell>
                    <TableCell className="px-4 py-3 text-sm">
                      <div className="min-w-0">
                        <p className="font-semibold text-label break-words">
                          {transaction.first_name} {transaction.last_name}
                        </p>
                        <p className="text-footnote text-label-2 break-all">{transaction.email}</p>
                      </div>
                    </TableCell>
                    <TableCell className="px-4 py-3 text-sm">
                      <Badge className="border-0 shadow-none bg-tint-soft text-tint-text hover:bg-tint-soft text-xs font-medium whitespace-nowrap">
                        {transaction.plan === 'premium_monthly' ? 'Premium Lunar' : 'Premium Prima Lună'}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-4 py-3 text-sm">
                      <span className="font-semibold tabular-nums text-label whitespace-nowrap">{transaction.amount} RON</span>
                    </TableCell>
                    <TableCell className="px-4 py-3 text-sm">
                      <span className="text-sm tabular-nums text-label-2 whitespace-nowrap">
                        {format(new Date(transaction.transaction_date), 'dd MMM yyyy, HH:mm')}
                      </span>
                    </TableCell>
                    <TableCell className="px-4 py-3 text-sm">
                      <Badge 
                        className={`border-0 shadow-none bg-fill hover:bg-fill text-xs font-medium whitespace-nowrap ${
                          transaction.status === 'completed' 
                            ? 'text-sys-green' 
                            : transaction.status === 'pending'
                            ? 'text-sys-orange'
                            : 'text-sys-red'
                        }`}
                      >
                        {transaction.status === 'completed' ? 'Finalizat' : 
                         transaction.status === 'pending' ? 'În așteptare' : 
                         'Eșuat'}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}
