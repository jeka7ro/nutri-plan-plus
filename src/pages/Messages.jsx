import React, { useState, useEffect } from "react";
import localApi from "@/api/localClient";
import { api as base44 } from "@/api/apiAdapter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MessageCircle, Send } from "lucide-react";
import { useLanguage } from "../components/LanguageContext";
import { format } from "date-fns";
import { ro } from "date-fns/locale";

export default function Messages() {
  const { t, language } = useLanguage();
  const [user, setUser] = useState(null);
  const [selectedFriend, setSelectedFriend] = useState(null);
  const [messageText, setMessageText] = useState("");
  const queryClient = useQueryClient();

  useEffect(() => {
    localApi.auth.me().then(setUser).catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const friendEmail = params.get('friend');
    if (friendEmail) {
      setSelectedFriend(friendEmail);
    }
  }, []);

  const { data: friendships = [] } = useQuery({
    queryKey: ['friendships'],
    queryFn: async () => {
      if (!user) return [];
      const sent = await base44.entities.Friendship.filter({
        sender_email: user.email,
        status: 'accepted'
      });
      const received = await base44.entities.Friendship.filter({
        receiver_email: user.email,
        status: 'accepted'
      });
      return [...sent, ...received];
    },
    enabled: !!user,
  });

  const { data: allUsers = [] } = useQuery({
    queryKey: ['allUsers'],
    queryFn: () => localApi.users.list(),
  });

  const { data: messages = [] } = useQuery({
    queryKey: ['messages', selectedFriend],
    queryFn: async () => {
      if (!user || !selectedFriend) return [];
      const sent = await base44.entities.Message.filter({
        sender_email: user.email,
        receiver_email: selectedFriend
      }, '-created_date');
      const received = await base44.entities.Message.filter({
        sender_email: selectedFriend,
        receiver_email: user.email
      }, '-created_date');
      return [...sent, ...received].sort((a, b) => 
        new Date(a.created_date) - new Date(b.created_date)
      );
    },
    enabled: !!user && !!selectedFriend,
    refetchInterval: 3000,
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (content) => {
      return await base44.entities.Message.create({
        sender_email: user.email,
        receiver_email: selectedFriend,
        content,
        read: false
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['messages']);
      setMessageText("");
    },
  });

  const markAsReadMutation = useMutation({
    mutationFn: async (messageId) => {
      return await base44.entities.Message.update(messageId, { read: true });
    },
  });

  useEffect(() => {
    if (messages.length > 0) {
      messages.forEach(msg => {
        if (msg.receiver_email === user?.email && !msg.read) {
          markAsReadMutation.mutate(msg.id);
        }
      });
    }
  }, [messages, user]);

  const handleSend = (e) => {
    e.preventDefault();
    if (messageText.trim()) {
      sendMessageMutation.mutate(messageText.trim());
    }
  };

  const getFriendEmail = (friendship) => {
    return friendship.sender_email === user?.email 
      ? friendship.receiver_email 
      : friendship.sender_email;
  };

  const getFriendData = (email) => {
    return allUsers.find(u => u.email === email);
  };

  const getUnreadCount = (friendEmail) => {
    return messages.filter(m => 
      m.sender_email === friendEmail && 
      m.receiver_email === user?.email && 
      !m.read
    ).length;
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 min-h-screen bg-grouped">
      <div className="max-w-5xl w-full space-y-6">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold text-label break-words">{t('myMessages')}</h1>
          <p className="text-sm text-label-2 mt-1">{t('chatWithFriends')}</p>
        </div>

        <div className="grid md:grid-cols-3 gap-4 md:gap-6">
          {/* Friends List */}
          <section className="min-w-0">
            <h2 className="ios-section-header flex items-center gap-2">
              <MessageCircle className="w-4 h-4 text-label-2" strokeWidth={1.75} />
              {t('friends')}
            </h2>
            <div className="ios-list">
              {friendships.map((friendship) => {
                const friendEmail = getFriendEmail(friendship);
                const friendData = getFriendData(friendEmail);
                const unreadCount = getUnreadCount(friendEmail);
                const isSelected = selectedFriend === friendEmail;

                return (
                  <button
                    type="button"
                    key={friendship.id}
                    onClick={() => setSelectedFriend(friendEmail)}
                    aria-pressed={isSelected}
                    className={`w-full text-left min-h-11 px-4 py-3 transition-colors ${
                      isSelected ? 'bg-tint-soft' : 'hover:bg-fill'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-fill rounded-full flex items-center justify-center relative shrink-0">
                        <span className="text-label-2 font-semibold text-callout">
                          {friendData?.full_name?.[0]?.toUpperCase() || 'U'}
                        </span>
                        {unreadCount > 0 && (
                          <div className="absolute -top-1 -right-1 min-w-5 h-5 px-1 bg-sys-red rounded-full flex items-center justify-center text-xs text-white font-semibold">
                            {unreadCount}
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-base font-semibold text-label truncate">
                          {friendData?.full_name}
                        </div>
                        <div className="text-footnote text-label-2 truncate">
                          {friendEmail}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Chat Area */}
          <div className="md:col-span-2 min-w-0 bg-cell rounded-[22px] overflow-hidden">
            {selectedFriend ? (
              <>
                <div className="flex items-center gap-3 px-4 py-3 border-b border-separator">
                  <div className="w-11 h-11 bg-fill rounded-full flex items-center justify-center shrink-0">
                    <span className="text-label-2 font-semibold">
                      {getFriendData(selectedFriend)?.full_name?.[0]?.toUpperCase() || 'U'}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <div className="text-base font-semibold text-label truncate">
                      {getFriendData(selectedFriend)?.full_name}
                    </div>
                    <div className="text-footnote text-label-2 truncate">{selectedFriend}</div>
                  </div>
                </div>
                <div>
                  {/* Messages */}
                  <div className="h-96 overflow-y-auto overscroll-contain px-3 py-4 space-y-2">
                    {messages.map((message) => {
                      const isOwn = message.sender_email === user?.email;
                      return (
                        <div
                          key={message.id}
                          className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[75%] min-w-0 px-3.5 py-2 rounded-[18px] ${
                              isOwn
                                ? 'bg-tint-fill text-white rounded-br-[6px]'
                                : 'bg-fill text-label rounded-bl-[6px]'
                            }`}
                          >
                            <div className="text-base break-words whitespace-pre-wrap">{message.content}</div>
                            <div className={`text-xs mt-0.5 ${
                              isOwn ? 'text-white/85 text-right' : 'text-label-2'
                            }`}>
                              {format(new Date(message.created_date), 'HH:mm', { locale: ro })}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Input */}
                  <form onSubmit={handleSend} className="border-t border-separator px-3 py-2">
                    <div className="flex items-center gap-2">
                      <Input
                        value={messageText}
                        onChange={(e) => setMessageText(e.target.value)}
                        placeholder={t('typeMessage')}
                        className="flex-1 min-w-0 rounded-full"
                      />
                      <Button type="submit" size="icon" aria-label={t('send') || 'Send'}>
                        <Send className="w-5 h-5" strokeWidth={1.75} />
                      </Button>
                    </div>
                  </form>
                </div>
              </>
            ) : (
              <div className="h-full flex items-center justify-center py-16 px-4">
                <div className="text-center">
                  <MessageCircle className="w-12 h-12 mx-auto mb-3 text-label-3" strokeWidth={1.75} />
                  <p className="text-lg font-semibold text-label">{t('selectConversation')}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
