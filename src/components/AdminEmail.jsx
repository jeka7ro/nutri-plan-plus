import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { 
  Tabs, TabsContent, TabsList, TabsTrigger 
} from "@/components/ui/tabs";
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from "@/components/ui/select";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle 
} from "@/components/ui/dialog";
import { 
  Mail, Plus, Send, Eye, TrendingUp, Users, Calendar, Edit, Trash2, Clock
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";

export default function AdminEmail() {
  const queryClient = useQueryClient();
  const [activeSubTab, setActiveSubTab] = useState('templates');
  const [showNewTemplate, setShowNewTemplate] = useState(false);
  const [showNewCampaign, setShowNewCampaign] = useState(false);
  const [previewTemplate, setPreviewTemplate] = useState(null);
  
  const [newTemplate, setNewTemplate] = useState({
    name: '',
    subject: '',
    body_html: '',
    category: 'marketing'
  });

  const [newCampaign, setNewCampaign] = useState({
    name: '',
    template_id: null,
    target_audience: 'all',
    scheduled_at: ''
  });

  // Fetch templates
  const { data: templatesData } = useQuery({
    queryKey: ['emailTemplates'],
    queryFn: async () => {
      const response = await fetch('/api/admin/users?type=email&action=templates', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('auth_token')}` }
      });
      if (!response.ok) return { templates: [] };
      return response.json();
    },
  });

  // Fetch campaigns
  const { data: campaignsData } = useQuery({
    queryKey: ['emailCampaigns'],
    queryFn: async () => {
      const response = await fetch('/api/admin/users?type=email&action=campaigns', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('auth_token')}` }
      });
      if (!response.ok) return { campaigns: [] };
      return response.json();
    },
  });

  // Fetch analytics
  const { data: analyticsData } = useQuery({
    queryKey: ['emailAnalytics'],
    queryFn: async () => {
      const response = await fetch('/api/admin/users?type=email&action=analytics', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('auth_token')}` }
      });
      if (!response.ok) return { stats: { sent: 0, opened: 0, clicked: 0, openRate: 0, clickRate: 0 }, history: [] };
      return response.json();
    },
  });

  const templates = templatesData?.templates || [];
  const campaigns = campaignsData?.campaigns || [];
  const analytics = analyticsData?.stats || { sent: 0, opened: 0, clicked: 0, openRate: 0, clickRate: 0 };
  const history = analyticsData?.history || [];

  // Create template mutation
  const createTemplateMutation = useMutation({
    mutationFn: async (data) => {
      const response = await fetch('/api/admin/users?type=email&action=templates', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: JSON.stringify(data)
      });
      if (!response.ok) throw new Error('Failed to create template');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['emailTemplates']);
      setShowNewTemplate(false);
      setNewTemplate({ name: '', subject: '', body_html: '', category: 'marketing' });
    }
  });

  // Create campaign mutation
  const createCampaignMutation = useMutation({
    mutationFn: async (data) => {
      const response = await fetch('/api/admin/users?type=email&action=campaigns', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: JSON.stringify(data)
      });
      if (!response.ok) throw new Error('Failed to create campaign');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['emailCampaigns']);
      setShowNewCampaign(false);
      setNewCampaign({ name: '', template_id: null, target_audience: 'all', scheduled_at: '' });
    }
  });

  // Simple HTML Editor Toolbar
  const insertTag = (tag) => {
    const textarea = document.getElementById('template-body');
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const before = text.substring(0, start);
    const selected = text.substring(start, end);
    const after = text.substring(end);
    
    let newText = '';
    if (tag === 'bold') newText = `${before}<strong>${selected}</strong>${after}`;
    else if (tag === 'link') newText = `${before}<a href="URL">${selected}</a>${after}`;
    else if (tag === 'button') newText = `${before}<a href="URL" style="background:#10b981;color:#fff;padding:12px 24px;text-decoration:none;border-radius:8px;display:inline-block;">${selected || 'Click Here'}</a>${after}`;
    
    setNewTemplate({ ...newTemplate, body_html: newText });
  };

  return (
    <div className="space-y-6">
      {/* Analytics Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-cell rounded-[22px] p-4 min-w-0 flex flex-col gap-2">
          <Send className="w-6 h-6 text-tint" strokeWidth={1.75} aria-hidden="true" />
          <p className="text-footnote text-label-2 break-words">Trimise</p>
          <p className="text-2xl font-bold tabular-nums text-label truncate">{analytics.sent}</p>
        </div>

        <div className="bg-cell rounded-[22px] p-4 min-w-0 flex flex-col gap-2">
          <Eye className="w-6 h-6 text-tint" strokeWidth={1.75} aria-hidden="true" />
          <p className="text-footnote text-label-2 break-words">Deschise</p>
          <p className="text-2xl font-bold tabular-nums text-label truncate">{analytics.opened}</p>
        </div>

        <div className="bg-cell rounded-[22px] p-4 min-w-0 flex flex-col gap-2">
          <TrendingUp className="w-6 h-6 text-tint" strokeWidth={1.75} aria-hidden="true" />
          <p className="text-footnote text-label-2 break-words">Clicks</p>
          <p className="text-2xl font-bold tabular-nums text-label truncate">{analytics.clicked}</p>
        </div>

        <div className="bg-cell rounded-[22px] p-4 min-w-0 flex flex-col gap-2">
          <Mail className="w-6 h-6 text-tint" strokeWidth={1.75} aria-hidden="true" />
          <p className="text-footnote text-label-2 break-words">Open Rate</p>
          <p className="text-2xl font-bold tabular-nums text-label truncate">{analytics.openRate}%</p>
        </div>

        <div className="bg-cell rounded-[22px] p-4 min-w-0 flex flex-col gap-2">
          <Users className="w-6 h-6 text-tint" strokeWidth={1.75} aria-hidden="true" />
          <p className="text-footnote text-label-2 break-words">Click Rate</p>
          <p className="text-2xl font-bold tabular-nums text-label truncate">{analytics.clickRate}%</p>
        </div>
      </div>

      {/* Sub-tabs: Templates, Campaigns, Analytics */}
      <Tabs value={activeSubTab} onValueChange={setActiveSubTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="templates" className="min-w-0 truncate">Templates</TabsTrigger>
          <TabsTrigger value="campaigns" className="min-w-0 truncate">Campanii</TabsTrigger>
          <TabsTrigger value="analytics" className="min-w-0 truncate">Analytics</TabsTrigger>
        </TabsList>

        {/* TEMPLATES TAB */}
        <TabsContent value="templates" className="mt-6">
          <Card className="border-0 shadow-none bg-cell rounded-[22px]">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <CardTitle className="text-xl font-bold text-label min-w-0 break-words">Email Templates</CardTitle>
                <Button 
                  size="sm" 
                  onClick={() => setShowNewTemplate(true)}
                >
                  <Plus strokeWidth={1.75} aria-hidden="true" />
                  Nou Template
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {templates.length === 0 ? (
                <div className="flex flex-col items-center text-center py-10 gap-2">
                  <Mail className="w-12 h-12 text-label-3" strokeWidth={1.75} aria-hidden="true" />
                  <p className="text-lg font-semibold text-label break-words">Nu există template-uri. Creează primul template!</p>
                  <Button size="sm" className="mt-2" onClick={() => setShowNewTemplate(true)}>
                    <Plus strokeWidth={1.75} aria-hidden="true" />
                    Nou Template
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {templates.map((template) => (
                    <Card key={template.id} className="border-0 shadow-none bg-cell-2 rounded-[14px]">
                      <CardHeader>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <h3 className="text-base font-semibold text-label break-words">{template.name}</h3>
                            <p className="text-footnote text-label-2 mt-1 break-words">{template.subject}</p>
                          </div>
                          <Badge className="bg-fill text-label-2 border-0 shadow-none shrink-0">{template.category}</Badge>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="flex gap-2">
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => setPreviewTemplate(template)}
                          >
                            <Eye strokeWidth={1.75} aria-hidden="true" />
                            Preview
                          </Button>
                          <Button size="icon" variant="ghost" className="min-h-11 min-w-11" aria-label="Editează template">
                            <Edit strokeWidth={1.75} aria-hidden="true" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* CAMPAIGNS TAB */}
        <TabsContent value="campaigns" className="mt-6">
          <Card className="border-0 shadow-none bg-cell rounded-[22px]">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <CardTitle className="text-xl font-bold text-label min-w-0 break-words">Email Campanii</CardTitle>
                <Button 
                  size="sm" 
                  onClick={() => setShowNewCampaign(true)}
                  disabled={templates.length === 0}
                >
                  <Plus strokeWidth={1.75} aria-hidden="true" />
                  Campanie Nouă
                </Button>
              </div>
            </CardHeader>
            <CardContent className={campaigns.length === 0 ? undefined : "p-0 pb-2 sm:p-0 sm:pb-2"}>
              {campaigns.length === 0 ? (
                <div className="flex flex-col items-center text-center py-10 gap-2">
                  <Send className="w-12 h-12 text-label-3" strokeWidth={1.75} aria-hidden="true" />
                  <p className="text-lg font-semibold text-label break-words">Nu există campanii. Creează prima campanie!</p>
                  {templates.length === 0 && (
                    <p className="text-sm text-sys-orange break-words">Creează mai întâi un template</p>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                <Table className="min-w-[720px]">
                  <TableHeader>
                    <TableRow className="sticky top-0 bg-cell border-b border-separator hover:bg-transparent">
                      <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Campanie</TableHead>
                      <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Template</TableHead>
                      <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Audiență</TableHead>
                      <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Status</TableHead>
                      <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Programat</TableHead>
                      <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Stats</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {campaigns.map((campaign) => (
                      <TableRow key={campaign.id} className="border-b border-separator hover:bg-transparent">
                        <TableCell className="px-4 py-3 text-sm max-w-[220px]">
                          <p className="font-semibold text-label truncate">{campaign.name}</p>
                        </TableCell>
                        <TableCell className="px-4 py-3 text-sm max-w-[200px]">
                          <p className="text-sm text-label truncate">{campaign.template_name}</p>
                        </TableCell>
                        <TableCell className="px-4 py-3 text-sm">
                          <Badge className="bg-fill text-label-2 border-0 shadow-none whitespace-nowrap">
                            {campaign.target_audience === 'all' ? 'Toți userii' : 
                             campaign.target_audience === 'premium' ? 'Premium' : 
                             campaign.target_audience === 'free' ? 'Free' : 'Custom'}
                          </Badge>
                        </TableCell>
                        <TableCell className="px-4 py-3 text-sm">
                          <Badge 
                            className={`border-0 shadow-none whitespace-nowrap ${
                              campaign.status === 'sent' ? 'bg-fill text-sys-green' :
                              campaign.status === 'scheduled' ? 'bg-fill text-sys-orange' :
                              campaign.status === 'draft' ? 'bg-fill text-label-2' : 'bg-fill text-sys-red'
                            }`}
                          >
                            {campaign.status === 'sent' ? 'Trimis' :
                             campaign.status === 'scheduled' ? 'Programat' :
                             campaign.status === 'draft' ? 'Draft' : 'Eșuat'}
                          </Badge>
                        </TableCell>
                        <TableCell className="px-4 py-3 text-sm">
                          <p className="text-footnote text-label-2 flex items-center gap-1 tabular-nums whitespace-nowrap">
                            <Clock className="w-4 h-4 shrink-0 text-label-3" strokeWidth={1.75} aria-hidden="true" />
                            {campaign.scheduled_at 
                              ? format(new Date(campaign.scheduled_at), 'dd MMM yyyy, HH:mm')
                              : '-'}
                          </p>
                        </TableCell>
                        <TableCell className="px-4 py-3 text-sm">
                          {campaign.sent_count > 0 ? (
                            <div className="text-footnote text-label tabular-nums whitespace-nowrap">
                              <p>Trimise: {campaign.sent_count}</p>
                              <p>Open: {campaign.open_count}</p>
                            </div>
                          ) : (
                            <span className="text-label-2">-</span>
                          )}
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

        {/* ANALYTICS TAB */}
        <TabsContent value="analytics" className="mt-6">
          <Card className="border-0 shadow-none bg-cell rounded-[22px]">
            <CardHeader>
              <CardTitle className="text-xl font-bold text-label min-w-0 break-words">Email Analytics History</CardTitle>
            </CardHeader>
            <CardContent className={history.length === 0 ? undefined : "p-0 pb-2 sm:p-0 sm:pb-2"}>
              {history.length === 0 ? (
                <div className="flex flex-col items-center text-center py-10 gap-2">
                  <TrendingUp className="w-12 h-12 text-label-3" strokeWidth={1.75} aria-hidden="true" />
                  <p className="text-lg font-semibold text-label break-words">Nu există istoric. Trimite prima campanie!</p>
                  <Button size="sm" className="mt-2" onClick={() => setActiveSubTab('campaigns')}>
                    Campanii
                  </Button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                <Table className="min-w-[720px]">
                  <TableHeader>
                    <TableRow className="sticky top-0 bg-cell border-b border-separator hover:bg-transparent">
                      <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Campanie</TableHead>
                      <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Trimis</TableHead>
                      <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Deschis</TableHead>
                      <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Clicks</TableHead>
                      <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Open Rate</TableHead>
                      <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Click Rate</TableHead>
                      <TableHead className="h-auto px-4 py-3 text-footnote font-semibold text-label-2">Data</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {history.map((entry, idx) => (
                      <TableRow key={idx} className="border-b border-separator hover:bg-transparent">
                        <TableCell className="px-4 py-3 text-sm max-w-[220px]">
                          <p className="font-semibold text-label truncate">{entry.campaign_name}</p>
                        </TableCell>
                        <TableCell className="px-4 py-3 text-sm tabular-nums text-label">{entry.sent}</TableCell>
                        <TableCell className="px-4 py-3 text-sm tabular-nums text-label">{entry.opened}</TableCell>
                        <TableCell className="px-4 py-3 text-sm tabular-nums text-label">{entry.clicked}</TableCell>
                        <TableCell className="px-4 py-3 text-sm">
                          <Badge className="bg-fill text-label border-0 shadow-none tabular-nums">
                            {((entry.opened / entry.sent) * 100).toFixed(1)}%
                          </Badge>
                        </TableCell>
                        <TableCell className="px-4 py-3 text-sm">
                          <Badge className="bg-tint-soft text-tint-text border-0 shadow-none tabular-nums">
                            {((entry.clicked / entry.sent) * 100).toFixed(1)}%
                          </Badge>
                        </TableCell>
                        <TableCell className="px-4 py-3 text-sm">
                          <p className="text-footnote text-label-2 tabular-nums whitespace-nowrap">
                            {format(new Date(entry.sent_at), 'dd MMM yyyy')}
                          </p>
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

      {/* New Template Dialog */}
      <Dialog open={showNewTemplate} onOpenChange={setShowNewTemplate}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Creează Template Email</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2 min-w-0">
                <Label>Nume Template *</Label>
                <Input
                  value={newTemplate.name}
                  onChange={(e) => setNewTemplate({ ...newTemplate, name: e.target.value })}
                  placeholder="Welcome Email"
                  required
                />
              </div>
              <div className="space-y-2 min-w-0">
                <Label>Categorie</Label>
                <Select value={newTemplate.category} onValueChange={(v) => setNewTemplate({ ...newTemplate, category: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="marketing">Marketing</SelectItem>
                    <SelectItem value="transactional">Transactional</SelectItem>
                    <SelectItem value="notification">Notification</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Subject *</Label>
              <Input
                value={newTemplate.subject}
                onChange={(e) => setNewTemplate({ ...newTemplate, subject: e.target.value })}
                placeholder="Bine ai venit la EatnFit!"
                required
              />
            </div>

            <div className="space-y-2">
              <Label>HTML Body *</Label>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" onClick={() => insertTag('bold')} aria-label="Bold">
                  <strong>B</strong>
                </Button>
                <Button size="sm" variant="secondary" onClick={() => insertTag('link')}>
                  Link
                </Button>
                <Button size="sm" variant="secondary" onClick={() => insertTag('button')}>
                  Button
                </Button>
              </div>
              <Textarea
                id="template-body"
                value={newTemplate.body_html}
                onChange={(e) => setNewTemplate({ ...newTemplate, body_html: e.target.value })}
                placeholder="<h1>Salut {{first_name}}!</h1><p>Bine ai venit la EatnFit...</p>"
                rows={12}
                className="font-mono"
                required
              />
              <p className="text-footnote text-label-2 break-words">
                Variabile disponibile: {'{'}{'{'} first_name {'}'}{'}'}, {'{'}{'{'} last_name {'}'}{'}'}, {'{'}{'{'} email {'}'}{'}'}
              </p>
            </div>

            <Button
              onClick={() => createTemplateMutation.mutate(newTemplate)}
              disabled={!newTemplate.name || !newTemplate.subject || !newTemplate.body_html || createTemplateMutation.isLoading}
              className="w-full"
            >
              {createTemplateMutation.isLoading ? 'Se salvează...' : 'Creează Template'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* New Campaign Dialog */}
      <Dialog open={showNewCampaign} onOpenChange={setShowNewCampaign}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Creează Campanie Email</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Nume Campanie *</Label>
              <Input
                value={newCampaign.name}
                onChange={(e) => setNewCampaign({ ...newCampaign, name: e.target.value })}
                placeholder="Welcome Campaign - Noiembrie 2025"
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Template *</Label>
              <Select value={newCampaign.template_id} onValueChange={(v) => setNewCampaign({ ...newCampaign, template_id: parseInt(v) })}>
                <SelectTrigger>
                  <SelectValue placeholder="Selectează template" />
                </SelectTrigger>
                <SelectContent>
                  {templates.map(t => (
                    <SelectItem key={t.id} value={t.id.toString()}>{t.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Audiență</Label>
              <Select value={newCampaign.target_audience} onValueChange={(v) => setNewCampaign({ ...newCampaign, target_audience: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toți userii</SelectItem>
                  <SelectItem value="premium">Doar Premium</SelectItem>
                  <SelectItem value="free">Doar Free</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Programează (opțional)</Label>
              <Input
                type="datetime-local"
                value={newCampaign.scheduled_at}
                onChange={(e) => setNewCampaign({ ...newCampaign, scheduled_at: e.target.value })}
              />
              <p className="text-footnote text-label-2 break-words">Lasă gol pentru trimitere imediată</p>
            </div>

            <Button
              onClick={() => createCampaignMutation.mutate(newCampaign)}
              disabled={!newCampaign.name || !newCampaign.template_id || createCampaignMutation.isLoading}
              className="w-full"
            >
              {createCampaignMutation.isLoading ? 'Se creează...' : 'Creează Campanie'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Preview Template Dialog */}
      {previewTemplate && (
        <Dialog open={!!previewTemplate} onOpenChange={() => setPreviewTemplate(null)}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle className="min-w-0 break-words">Previzualizare: {previewTemplate.name}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 min-w-0">
              <div className="space-y-2">
                <Label>Subject</Label>
                <p className="text-base text-label font-semibold break-words">{previewTemplate.subject}</p>
              </div>
              <div className="space-y-2 min-w-0">
                <Label>Body (HTML)</Label>
                <div 
                  className="bg-white text-black p-4 sm:p-6 rounded-[14px] overflow-x-auto break-words" 
                  dangerouslySetInnerHTML={{ __html: previewTemplate.body_html }}
                />
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

