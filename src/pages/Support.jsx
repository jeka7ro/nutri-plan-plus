import React, { useState, useEffect } from "react";
import localApi from "@/api/localClient";
import { api as base44 } from "@/api/apiAdapter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { HelpCircle, Send, CheckCircle, Clock, MessageSquare } from "lucide-react";
import { useLanguage } from "../components/LanguageContext";
import { format } from "date-fns";
import { ro } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";

export default function Support() {
  const { t, language } = useLanguage();
  const [user, setUser] = useState(null);
  const [messageType, setMessageType] = useState("question");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    localApi.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: myRequests = [] } = useQuery({
    queryKey: ['adminChats'],
    queryFn: async () => {
      if (!user) return [];
      // TODO: Implement admin chat functionality
      return [];
    },
    enabled: false, // Disabled until implemented
  });

  const submitRequestMutation = useMutation({
    mutationFn: async (data) => {
      // TODO: Implement admin chat functionality
      console.log('Admin chat not implemented yet:', data);
      return { success: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['adminChats']);
      setMessage("");
      setMessageType("question");
      alert('Support request functionality not implemented yet');
    },
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;

    setIsSubmitting(true);
    
    try {
      // Use AI to generate a helpful response
      const aiResponse = await base44.integrations.Core.InvokeLLM({
        prompt: `You are a helpful nutrition and diet assistant for the Fast Metabolism Diet program. 
        A user has sent the following ${messageType}: "${message}"
        
        Please provide a helpful, supportive, and informative response. If they're asking about:
        - Menu recommendations: Suggest phase-appropriate foods
        - Recipe help: Provide simple cooking tips
        - Portion questions: Give general guidance on serving sizes
        - General questions: Answer based on the Fast Metabolism Diet principles
        
        Keep the response concise (2-3 paragraphs max) and encouraging.
        ${language === 'ro' ? 'Respond in Romanian.' : 'Respond in English.'}`,
      });

      await submitRequestMutation.mutateAsync({
        user_email: user.email,
        message: message.trim(),
        message_type: messageType,
        admin_response: aiResponse,
        status: 'responded'
      });
    } catch (error) {
      console.error('Error submitting request:', error);
    }
    
    setIsSubmitting(false);
  };

  const messageTypes = [
    { value: 'question', label: t('question') },
    { value: 'help', label: t('helpRequest') },
    { value: 'advice', label: t('advice') },
    { value: 'menu_recommendation', label: t('menuRecommendation') },
    { value: 'recipe_help', label: t('recipeHelp') },
    { value: 'portion_question', label: t('portionQuestion') },
  ];

  const statusColors = {
    pending: { bg: 'bg-fill', text: 'text-sys-orange', icon: Clock },
    responded: { bg: 'bg-tint-soft', text: 'text-tint-text', icon: CheckCircle },
    closed: { bg: 'bg-fill', text: 'text-label-2', icon: CheckCircle },
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 min-h-screen">
      <div className="max-w-5xl w-full space-y-6">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold text-label break-words">{t('helpSupport')}</h1>
          <p className="text-sm text-label-2 mt-1">{t('contactAdmin')}</p>
        </div>

        {/* Submit New Request */}
        <section>
          <h2 className="ios-section-header flex items-center gap-1.5">
            <HelpCircle className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            <span>{t('contactAdmin')}</span>
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Card className="p-4 space-y-4">
              <div className="space-y-2">
                <label htmlFor="support-topic" className="block text-sm text-label-2">
                  {t('selectTopicType')}
                </label>
                <Select value={messageType} onValueChange={setMessageType}>
                  <SelectTrigger id="support-topic">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {messageTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label htmlFor="support-message" className="block text-sm text-label-2">
                  {t('describeIssue')}
                </label>
                <Textarea
                  id="support-message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={language === 'ro' 
                    ? "Descrie în detaliu întrebarea sau problema ta..." 
                    : "Describe your question or issue in detail..."}
                  rows={6}
                  required
                />
              </div>
            </Card>

            <Button 
              type="submit" 
              size="lg"
              className="w-full"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Clock className="animate-spin" strokeWidth={1.75} />
                  {t('loading')}
                </>
              ) : (
                <>
                  <Send strokeWidth={1.75} />
                  {t('submitRequest')}
                </>
              )}
            </Button>
          </form>
        </section>

        {/* My Requests */}
        <section>
          <h2 className="ios-section-header flex items-center gap-1.5">
            <MessageSquare className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            <span>{t('myRequests')}</span>
          </h2>
          {myRequests.length > 0 ? (
            <div className="space-y-3">
              {myRequests.map((request) => {
                const StatusIcon = statusColors[request.status].icon;
                const statusLabel = t(request.status);
                
                return (
                  <Card key={request.id} className="p-4 space-y-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <Badge className={`border-transparent ${statusColors[request.status].bg} ${statusColors[request.status].text}`}>
                          <StatusIcon className="w-3 h-3 mr-1" />
                          {statusLabel}
                        </Badge>
                        <Badge variant="outline" className="border-transparent bg-fill text-label-2">
                          {messageTypes.find(t => t.value === request.message_type)?.label}
                        </Badge>
                      </div>
                      <div className="text-footnote text-label-2">
                        {format(new Date(request.created_date), "d MMMM yyyy, HH:mm", { 
                          locale: language === 'ro' ? ro : undefined 
                        })}
                      </div>
                    </div>
                    
                    <div className="bg-fill p-3 rounded-[10px]">
                      <div className="text-footnote text-label-2 mb-1">
                        {language === 'ro' ? 'Mesajul tău:' : 'Your message:'}
                      </div>
                      <div className="text-base text-label break-words">{request.message}</div>
                    </div>

                    {request.admin_response && (
                      <div className="bg-tint-soft p-3 rounded-[10px]">
                        <div className="text-footnote font-semibold text-tint-text mb-1 flex items-center gap-1.5">
                          <CheckCircle className="w-4 h-4" strokeWidth={1.75} />
                          {t('adminResponse')}
                        </div>
                        <div className="text-base text-label whitespace-pre-wrap break-words">
                          {request.admin_response}
                        </div>
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          ) : (
            <Card className="text-center py-10 px-4">
              <HelpCircle className="w-12 h-12 mx-auto mb-3 text-label-3" strokeWidth={1.5} />
              <p className="text-sm text-label-2">{language === 'ro' ? 'Nu ai trimis încă cereri' : 'No requests sent yet'}</p>
            </Card>
          )}
        </section>
      </div>
    </div>
  );
}