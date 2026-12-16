import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import localApi from "@/api/localClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell, Check, X, UserPlus, ChefHat } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useLanguage } from "./LanguageContext";
import { formatDistanceToNow } from "date-fns";
import { ro, enUS } from "date-fns/locale";

export default function NotificationBell() {
  const { language } = useLanguage();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  // Get user subscription plan
  React.useEffect(() => {
    localApi.auth.me()
      .then(userData => {
        console.log('NotificationBell user loaded:', userData);
        console.log('Subscription plan:', userData?.subscription_plan);
        setUser(userData);
      })
      .catch((error) => {
        console.error('NotificationBell user error:', error);
      });
  }, []);

  // ALWAYS SHOW on DESKTOP, hide doar pe MOBIL pentru FREE
  // Lăsăm clopotelul vizibil pentru toată lumea (fix problema "iconița lipsește pe desktop")
  console.log('NotificationBell rendering, user:', user?.email, 'plan:', user?.subscription_plan);

  const { data: unreadCount = { count: 0 } } = useQuery({
    queryKey: ['notificationsUnread'],
    queryFn: async () => {
      try {
        const result = await localApi.notifications.getUnreadCount();
        console.log('Unread count:', result);
        return result;
      } catch (error) {
        console.error('Unread count error:', error);
        return { count: 0 };
      }
    },
    refetchInterval: 30000, // Refresh la fiecare 30 secunde
    enabled: !!user && user.subscription_plan === 'premium',
  });

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      try {
        const result = await localApi.notifications.list();
        console.log('Notifications list:', result);
        return result;
      } catch (error) {
        console.error('Notifications list error:', error);
        return [];
      }
    },
    enabled: isOpen && !!user && user.subscription_plan === 'premium',
  });

  const markAsReadMutation = useMutation({
    mutationFn: (id) => localApi.notifications.markAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['notificationsUnread']);
      queryClient.invalidateQueries(['notifications']);
    },
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: () => localApi.notifications.markAllAsRead(),
    onSuccess: () => {
      queryClient.invalidateQueries(['notificationsUnread']);
      queryClient.invalidateQueries(['notifications']);
    },
  });

  // Friend request mutations - Accept/Decline direct din NotificationBell!
  const acceptRequestMutation = useMutation({
    mutationFn: async ({ requestId, notificationId }) => {
      console.log('ACCEPT request:', { requestId, notificationId });
      await localApi.friends.acceptRequest(requestId);
      await localApi.notifications.markAsRead(notificationId);
    },
    onSuccess: () => {
      console.log('Friend request ACCEPTED! Refreshing...');
      queryClient.invalidateQueries(['friendRequests']);
      queryClient.invalidateQueries(['friends']);
      queryClient.invalidateQueries(['notifications']);
      queryClient.invalidateQueries(['notificationsUnread']);
      setIsOpen(false); // AUTO-CLOSE dropdown după accept!
    },
  });

  const rejectRequestMutation = useMutation({
    mutationFn: async ({ requestId, notificationId }) => {
      console.log('REJECT request:', { requestId, notificationId });
      await localApi.friends.rejectRequest(requestId);
      await localApi.notifications.markAsRead(notificationId);
    },
    onSuccess: () => {
      console.log('Friend request REJECTED! Refreshing...');
      queryClient.invalidateQueries(['friendRequests']);
      queryClient.invalidateQueries(['notifications']);
      queryClient.invalidateQueries(['notificationsUnread']);
      setIsOpen(false); // AUTO-CLOSE dropdown după refuză!
    },
  });

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'friend_request':
        return <UserPlus className="w-5 h-5 text-tint" strokeWidth={1.75} />;
      case 'friend_accepted':
        return <Check className="w-5 h-5 text-sys-green" strokeWidth={1.75} />;
      case 'friend_rejected':
        return <X className="w-5 h-5 text-sys-red" strokeWidth={1.75} />;
      case 'recipe_shared':
        return <ChefHat className="w-5 h-5 text-tint" strokeWidth={1.75} />;
      default:
        return <Bell className="w-5 h-5 text-label-2" strokeWidth={1.75} />;
    }
  };

  const handleNotificationClick = (notification) => {
    if (!notification.is_read) {
      markAsReadMutation.mutate(notification.id);
    }

    // Friend request: du direct la pagina de prieteni ca să poți accepta/refuza
    if (notification.type === 'friend_request') {
      setIsOpen(false);
      navigate('/friends');
      return;
    }

    if (notification.action_url) {
      window.location.href = notification.action_url;
    }
  };

  const handleBellClick = () => {
    console.log('Bell clicked! Opening:', !isOpen, 'Unread:', unreadCount.count, 'User:', user?.email);
    setIsOpen(!isOpen);
  };

  return (
    <>
      {/* BELL BUTTON - MOBIL FRIENDLY! */}
      <button
        className="relative inline-flex items-center justify-center w-11 h-11 rounded-full text-tint hover:bg-fill transition-colors"
        onClick={handleBellClick}
        aria-label={language === 'ro' ? 'Notificări' : 'Notifications'}
      >
        <Bell className="w-[22px] h-[22px]" strokeWidth={1.75} />
        {unreadCount.count > 0 && (
          <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 flex items-center justify-center bg-sys-red text-white text-[11px] font-semibold rounded-full">
            {unreadCount.count > 9 ? '9+' : unreadCount.count}
          </span>
        )}
      </button>

      {/* NOTIFICATIONS DIALOG - MOBIL PERFECT! */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-md p-0 sm:p-0 gap-0 overflow-hidden flex flex-col">
          <DialogHeader className="px-4 pt-5 pb-3 pr-14 text-left">
            <DialogTitle className="flex items-center justify-between gap-2 pr-0 min-w-0">
              <span className="flex items-center gap-2 min-w-0 truncate">
                {language === 'ro' ? 'Notificări' : 'Notifications'}
                {unreadCount.count > 0 && (
                  <Badge className="bg-sys-red text-white shrink-0">{unreadCount.count}</Badge>
                )}
              </span>
              {unreadCount.count > 0 && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => markAllAsReadMutation.mutate()}
                  className="shrink-0 font-normal"
                >
                  {language === 'ro' ? 'Citește toate' : 'Mark all'}
                </Button>
              )}
            </DialogTitle>
          </DialogHeader>

          <div className="overflow-y-auto overscroll-contain max-h-[70dvh] sm:max-h-[60vh] px-4 pb-[max(20px,env(safe-area-inset-bottom))]">
            {notifications.length > 0 ? (
              <div className="ios-list bg-cell-2">
              {notifications.map((notification) => (
                <div 
                  key={notification.id}
                  className={`min-h-11 px-4 py-3 transition-colors cursor-pointer hover:bg-fill ${
                    !notification.is_read ? 'bg-tint-soft' : ''
                  }`}
                  onClick={() => handleNotificationClick(notification)}
                >
                <div className="flex gap-3 w-full">
                  <div className="flex-shrink-0 mt-0.5">
                    {getNotificationIcon(notification.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-label mb-0.5 font-medium break-words">
                      {notification.message}
                    </p>
                    <p className="text-footnote text-label-2">
                      {formatDistanceToNow(new Date(notification.created_at), { 
                        addSuffix: true, 
                        locale: language === 'ro' ? ro : enUS 
                      })}
                    </p>
                    
                    {/* FRIEND REQUEST - Accept/Decline buttons MOBIL OPTIMIZAT */}
                    {notification.type === 'friend_request' && notification.related_recipe_id && (
                      <div className="flex gap-2 mt-3">
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            console.log('ACCEPT clicked!', notification.related_recipe_id);
                            acceptRequestMutation.mutate({ 
                              requestId: notification.related_recipe_id, 
                              notificationId: notification.id 
                            });
                          }}
                          disabled={acceptRequestMutation.isPending || rejectRequestMutation.isPending}
                          className="flex-1 min-w-0 min-h-11 bg-tint-fill text-white font-semibold px-4 rounded-full text-sm disabled:opacity-40 disabled:cursor-not-allowed transition-[transform,opacity] active:scale-[0.97] flex items-center justify-center gap-2"
                        >
                          <Check className="w-[18px] h-[18px] shrink-0" strokeWidth={1.75} />
                          <span className="truncate">{language === 'ro' ? 'Acceptă' : 'Accept'}</span>
                        </button>
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            console.log('REJECT clicked!', notification.related_recipe_id);
                            rejectRequestMutation.mutate({ 
                              requestId: notification.related_recipe_id, 
                              notificationId: notification.id 
                            });
                          }}
                          disabled={acceptRequestMutation.isPending || rejectRequestMutation.isPending}
                          className="flex-1 min-w-0 min-h-11 bg-fill text-sys-red font-semibold px-4 rounded-full text-sm disabled:opacity-40 disabled:cursor-not-allowed transition-[transform,opacity] active:scale-[0.97] hover:bg-fill-2 flex items-center justify-center gap-2"
                        >
                          <X className="w-[18px] h-[18px] shrink-0" strokeWidth={1.75} />
                          <span className="truncate">{language === 'ro' ? 'Refuză' : 'Decline'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                  {!notification.is_read && (
                    <div className="w-2.5 h-2.5 bg-tint rounded-full flex-shrink-0 mt-1.5" aria-hidden="true" />
                  )}
                </div>
                </div>
              ))}
              </div>
            ) : (
              <div className="py-12 text-center">
                <Bell className="w-12 h-12 mx-auto mb-3 text-label-3" strokeWidth={1.75} />
                <p className="text-lg font-semibold text-label">
                  {language === 'ro' ? 'Nicio notificare' : 'No notifications'}
                </p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

