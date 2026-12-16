import React, { useState } from "react";
import localApi from "@/api/localClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { 
  Users, 
  UserPlus, 
  Check, 
  X, 
  Search,
  Trash2,
  Clock,
  TrendingDown,
  TrendingUp,
  Flame,
  Award
} from "lucide-react";
import { useLanguage } from "../components/LanguageContext";
import { useToast } from "@/components/ui/use-toast";
import { format } from "date-fns";
import { ro } from "date-fns/locale";
import Paywall from "../components/Paywall";

export default function FriendsNew() {
  const { language } = useLanguage();
  const { toast } = useToast();
  const [searchEmail, setSearchEmail] = useState("");
  const [user, setUser] = useState(null);
  const [shareWeightChoices, setShareWeightChoices] = useState({});
  const queryClient = useQueryClient();

  // Get user info
  React.useEffect(() => {
    localApi.auth.me().then(setUser).catch(() => {});
  }, []);

  // Check if FREE user
  if (user && user.subscription_plan === 'free') {
    return (
      <Paywall 
        title={language === 'ro' ? 'Prieteni - Funcționalitate Premium' : 'Friends - Premium Feature'}
        description={language === 'ro' 
          ? 'Conectează-te cu prieteni, partajează rețete și urmărește progresul împreună!' 
          : 'Connect with friends, share recipes and track progress together!'}
        feature="friends"
      />
    );
  }

  // Fetch friends list
  const { data: friends = [], isLoading: loadingFriends } = useQuery({
    queryKey: ['friends'],
    queryFn: () => localApi.friends.list(),
  });

  // Fetch friend requests
  const { data: requests = { received: [], sent: [] }, isLoading: loadingRequests } = useQuery({
    queryKey: ['friendRequests'],
    queryFn: () => localApi.friends.getRequests(),
  });

  // Fetch friends progress (PRIVACY: doar % weight loss, NU kg absolute!)
  const { data: friendsProgress = [], isLoading: loadingProgress } = useQuery({
    queryKey: ['friendsProgress'],
    queryFn: async () => {
      try {
        console.log('Fetching friends progress...');
        console.log('Current friends count:', friends.length);
        console.log('User plan:', user?.subscription_plan);
        const result = await localApi.friends.getProgress();
        console.log('Friends progress result:', result);
        console.log('Progress array length:', result?.length);
        return result || [];
      } catch (error) {
        console.error('Friends progress error:', error);
        return [];
      }
    },
    enabled: !!user && friends.length > 0, // REMOVED subscription_plan check - SHOW pentru toți!
    refetchInterval: 60000, // Refresh la fiecare 60 sec
  });

  // Search users mutation
  const searchMutation = useMutation({
    mutationFn: (email) => localApi.friends.search(email),
  });

  // Send friend request mutation
  const sendRequestMutation = useMutation({
    mutationFn: (friendEmail) => localApi.friends.sendRequest(friendEmail),
    onSuccess: () => {
      queryClient.invalidateQueries(['friendRequests']);
      toast({
        title: language === 'ro' ? "Cerere trimisă!" : "Request sent!",
        description: language === 'ro' ? "Cererea de prietenie a fost trimisă." : "Friend request was sent.",
      });
      setSearchEmail("");
      searchMutation.reset();
    },
    onError: (error) => {
      toast({
        title: language === 'ro' ? "Eroare" : "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Accept request mutation
  const acceptMutation = useMutation({
    mutationFn: ({ requestId, shareWeight }) => localApi.friends.acceptRequest(requestId, { shareWeight }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries(['friendRequests']);
      queryClient.invalidateQueries(['friends']);
      queryClient.invalidateQueries(['friendsProgress']);
      setShareWeightChoices((prev) => {
        if (variables?.requestId) {
          const updated = { ...prev };
          delete updated[variables.requestId];
          return updated;
        }
        return prev;
      });
      toast({
        title: language === 'ro' ? "Cerere acceptată!" : "Request accepted!",
        description: language === 'ro' ? "Acum sunteți prieteni!" : "You are now friends!",
      });
    },
    onError: (error) => {
      toast({
        title: language === 'ro' ? "Eroare" : "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Reject request mutation
  const rejectMutation = useMutation({
    mutationFn: (requestId) => localApi.friends.rejectRequest(requestId),
    onSuccess: () => {
      queryClient.invalidateQueries(['friendRequests']);
      toast({
        title: language === 'ro' ? "Cerere refuzată" : "Request rejected",
      });
    },
  });

  // Remove friend mutation
  const removeMutation = useMutation({
    mutationFn: (friendshipId) => localApi.friends.remove(friendshipId),
    onSuccess: () => {
      queryClient.invalidateQueries(['friends']);
      toast({
        title: language === 'ro' ? "Prieten șters" : "Friend removed",
      });
    },
  });

  const sharePreferenceMutation = useMutation({
    mutationFn: ({ friendshipId, shareWeight }) => localApi.friends.updateShare(friendshipId, shareWeight),
    onSuccess: () => {
      queryClient.invalidateQueries(['friends']);
      queryClient.invalidateQueries(['friendsProgress']);
      toast({
        title: language === 'ro' ? "Setări actualizate" : "Settings updated",
        description: language === 'ro'
          ? 'Preferința ta de partajare a greutății a fost salvată.'
          : 'Your weight sharing preference has been saved.',
      });
    },
    onError: (error) => {
      toast({
        title: language === 'ro' ? "Eroare" : "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSearch = () => {
    if (!searchEmail.trim()) return;
    searchMutation.mutate(searchEmail);
  };

  const avatar = (person, size = 'w-11 h-11') => (
    person.profile_picture ? (
      <img
        src={person.profile_picture}
        alt={person.first_name}
        className={`${size} rounded-full object-cover shrink-0`}
      />
    ) : (
      <div className={`${size} bg-fill rounded-full flex items-center justify-center shrink-0`}>
        <span className="text-label-2 font-semibold">
          {person.first_name?.[0]?.toUpperCase() || 'U'}
        </span>
      </div>
    )
  );

  const personName = (person) =>
    person.first_name && person.last_name ? `${person.first_name} ${person.last_name}` : person.email;

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 min-h-screen max-w-full overflow-x-hidden bg-grouped">
      <div className="max-w-5xl w-full space-y-6">
        {/* Header */}
        <div className="min-w-0">
          <h1 className="text-3xl font-bold text-label break-words">
            {language === 'ro' ? 'Prieteni' : 'Friends'}
          </h1>
          <p className="text-sm text-label-2 mt-1">
            {language === 'ro' 
              ? 'Conectează-te cu prietenii și partajați rețete' 
              : 'Connect with friends and share recipes'}
          </p>
        </div>

        {/* Search Section */}
        <section className="space-y-2">
          <h2 className="ios-section-header">
            {language === 'ro' ? 'Caută Prieteni' : 'Search Friends'}
          </h2>
          <div className="bg-cell rounded-[22px] p-4 space-y-3">
            <div className="flex gap-2 min-w-0">
              <div className="relative flex-1 min-w-0">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-label-3 pointer-events-none" strokeWidth={1.75} aria-hidden="true" />
                <Input
                  type="email"
                  placeholder="email@exemplu.com"
                  value={searchEmail}
                  onChange={(e) => setSearchEmail(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                  className="w-full pl-10"
                  aria-label={language === 'ro' ? 'Caută Prieteni' : 'Search Friends'}
                />
              </div>
              <Button 
                onClick={handleSearch}
                disabled={searchMutation.isPending}
                className="shrink-0"
              >
                {language === 'ro' ? 'Caută' : 'Search'}
              </Button>
            </div>

            {/* Search Results */}
            {searchMutation.data && (
              <div className="ios-list bg-cell-2">
                {searchMutation.data.map((user) => (
                  <div key={user.id} className="min-h-11 px-4 py-3">
                    <div className="flex items-center justify-between gap-3 min-w-0">
                      <div className="flex items-center gap-3 min-w-0">
                        {avatar(user)}
                        <div className="min-w-0">
                          <div className="text-base font-semibold text-label truncate">
                            {personName(user)}
                          </div>
                          <div className="text-footnote text-label-2 truncate">{user.email}</div>
                        </div>
                      </div>
                      
                      {user.status === 'friends' && (
                        <Badge className="bg-tint-soft text-tint-text shrink-0">
                          <Check className="w-3.5 h-3.5 mr-1" strokeWidth={2} aria-hidden="true" />
                          {language === 'ro' ? 'Prieten' : 'Friend'}
                        </Badge>
                      )}
                      
                      {user.status === 'pending_sent' && (
                        <Badge className="bg-fill text-label-2 shrink-0">
                          <Clock className="w-3.5 h-3.5 mr-1" strokeWidth={1.75} aria-hidden="true" />
                          {language === 'ro' ? 'În așteptare' : 'Pending'}
                        </Badge>
                      )}
                      
                      {user.status === 'pending_received' && (
                        <Badge className="bg-fill text-sys-orange shrink-0">
                          {language === 'ro' ? 'Cerere primită' : 'Request received'}
                        </Badge>
                      )}
                      
                      {user.status === 'none' && (
                        <Button
                          size="sm"
                          onClick={() => sendRequestMutation.mutate(user.email)}
                          disabled={sendRequestMutation.isPending}
                          className="shrink-0"
                        >
                          <UserPlus strokeWidth={1.75} />
                          {language === 'ro' ? 'Adaugă' : 'Add'}
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
            
            {searchMutation.isError && (
              <div className="text-center py-3 text-sm text-sys-red">
                {language === 'ro' ? 'Niciun utilizator găsit' : 'No user found'}
              </div>
            )}
          </div>
        </section>

        {/* Friend Requests PRIMITE */}
        {requests.received.length > 0 && (
          <section className="space-y-2">
            <h2 className="ios-section-header">
              {language === 'ro' ? `Cereri Primite (${requests.received.length})` : `Received Requests (${requests.received.length})`}
            </h2>
            <div className="space-y-3">
              {requests.received.map((req) => (
                <div key={req.id} className="bg-cell rounded-[22px] p-4">
                  <div className="flex items-center gap-3 min-w-0">
                    {avatar(req, 'w-12 h-12')}
                    <div className="min-w-0">
                      <div className="text-base font-semibold text-label truncate">
                        {personName(req)}
                      </div>
                      <div className="text-footnote text-label-2">
                        {format(new Date(req.created_at), 'PPp', { locale: ro })}
                      </div>
                    </div>
                  </div>
                <div className="flex items-center gap-3 mt-3 min-h-11">
                  <Checkbox
                    id={`share-weight-${req.id}`}
                    checked={!!shareWeightChoices[req.id]}
                    onCheckedChange={(checked) =>
                      setShareWeightChoices((prev) => ({
                        ...prev,
                        [req.id]: !!checked,
                      }))
                    }
                  />
                  <Label
                    htmlFor={`share-weight-${req.id}`}
                    className="cursor-pointer select-none text-sm font-normal text-label min-w-0"
                  >
                    {language === 'ro'
                      ? 'Permite acestui prieten să vadă greutatea mea'
                      : 'Allow this friend to see my weight'}
                  </Label>
                </div>
                {/* BUTOANE PE RÂND SEPARAT - NU SUPRAPUSE! */}
                  <div className="flex gap-2 mt-3 w-full">
                    <Button
                      onClick={(e) => {
                        e.preventDefault();
                        console.log('ACCEPT friend request:', req.id);
                      acceptMutation.mutate({
                        requestId: req.id,
                        shareWeight: !!shareWeightChoices[req.id],
                      });
                      }}
                      disabled={acceptMutation.isPending}
                      className="flex-1 min-w-0"
                    >
                      <Check strokeWidth={1.75} />
                      <span className="truncate">{language === 'ro' ? 'Acceptă' : 'Accept'}</span>
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={(e) => {
                        e.preventDefault();
                        console.log('REJECT friend request:', req.id);
                        rejectMutation.mutate(req.id);
                      }}
                      disabled={rejectMutation.isPending}
                      className="flex-1 min-w-0 text-sys-red"
                    >
                      <X strokeWidth={1.75} />
                      <span className="truncate">{language === 'ro' ? 'Refuză' : 'Decline'}</span>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Cereri TRIMISE */}
        {requests.sent.length > 0 && (
          <section className="space-y-2">
            <h2 className="ios-section-header">
              {language === 'ro' ? `Cereri Trimise (${requests.sent.length})` : `Sent Requests (${requests.sent.length})`}
            </h2>
            <div className="ios-list">
              {requests.sent.map((req) => (
                <div key={req.id} className="min-h-11 px-4 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {avatar(req, 'w-10 h-10')}
                    <div className="min-w-0 flex-1">
                      <div className="text-base text-label truncate">
                        {personName(req)}
                      </div>
                      <div className="text-footnote text-label-2 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-label-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                        {language === 'ro' ? 'În așteptare...' : 'Pending...'}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Prietenii MEI */}
        <section className="space-y-2">
          <h2 className="ios-section-header">
            {language === 'ro' ? `Prietenii Mei (${friends.length})` : `My Friends (${friends.length})`}
          </h2>
          {friends.length > 0 ? (
            <div className="space-y-3">
              {friends.map((friend) => {
                const isUpdatingShare =
                  sharePreferenceMutation.isPending &&
                  sharePreferenceMutation.variables?.friendshipId === friend.id;
                return (
                  <div key={friend.id} className="ios-list rounded-[22px]">
                    <div className="flex items-start justify-between gap-3 p-4 min-w-0">
                      <div className="flex items-start gap-3 min-w-0">
                        {avatar(friend, 'w-12 h-12')}
                        <div className="min-w-0">
                          <div className="text-base font-semibold text-label truncate">
                            {personName(friend)}
                          </div>
                          <div className="text-sm text-label-2 truncate">{friend.email}</div>
                          <div className="text-footnote text-label-2 mt-1">
                            {language === 'ro' ? 'Prieten din' : 'Friends since'} {format(new Date(friend.created_at), 'dd MMM yyyy', { locale: ro })}
                          </div>
                          <div className="text-footnote text-label-2 mt-0.5 break-words">
                            {friend.share_weight_from_friend
                              ? (language === 'ro'
                                ? 'Acest prieten îți partajează greutatea.'
                                : 'This friend shares their weight with you.')
                              : (language === 'ro'
                                ? 'Acest prieten nu îți partajează greutatea.'
                                : 'This friend does not share their weight with you.')}
                          </div>
                        </div>
                      </div>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            size="icon"
                            variant="ghost"
                            disabled={removeMutation.isPending}
                            className="shrink-0 text-sys-red -mr-2 -mt-2"
                            aria-label={language === 'ro' ? 'Șterge prietenul' : 'Remove friend'}
                          >
                            <Trash2 strokeWidth={1.75} />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>
                              {language === 'ro' ? 'Ștergi acest prieten?' : 'Remove this friend?'}
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                              {personName(friend)}
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>{language === 'ro' ? 'Anulează' : 'Cancel'}</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => removeMutation.mutate(friend.id)}
                              className="bg-destructive text-white"
                            >
                              {language === 'ro' ? 'Șterge' : 'Remove'}
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                    <div className="flex items-center justify-between gap-3 min-h-11 px-4 py-3">
                      <Label
                        htmlFor={`share-toggle-${friend.id}`}
                        className="cursor-pointer text-base font-normal text-label min-w-0"
                      >
                        {language === 'ro'
                          ? 'Partajează greutatea cu acest prieten'
                          : 'Share my weight with this friend'}
                        {isUpdatingShare && (
                          <span className="block text-footnote text-label-2">
                            {language === 'ro' ? 'Se salvează...' : 'Saving...'}
                          </span>
                        )}
                      </Label>
                      <Switch
                        id={`share-toggle-${friend.id}`}
                        checked={!!friend.share_weight_to_friend}
                        onCheckedChange={(checked) =>
                          sharePreferenceMutation.mutate({
                            friendshipId: friend.id,
                            shareWeight: !!checked,
                          })
                        }
                        disabled={isUpdatingShare}
                        className="shrink-0"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-cell rounded-[22px] text-center py-12 px-4">
              <Users className="w-12 h-12 mx-auto mb-3 text-label-3" strokeWidth={1.75} aria-hidden="true" />
              <p className="text-lg font-semibold text-label">
                {language === 'ro' ? 'Încă nu ai prieteni' : 'No friends yet'}
              </p>
              <p className="text-sm text-label-2 mt-1">
                {language === 'ro' ? 'Caută utilizatori și trimite cereri de prietenie!' : 'Search for users and send friend requests!'}
              </p>
            </div>
          )}
        </section>

        {/* FRIEND PROGRESS - Progresul Prietenilor (PRIVACY: doar % weight loss!) */}
        {friends.length > 0 && (
          <section className="space-y-2">
            <h2 className="ios-section-header">
              {language === 'ro' ? 'Progresul Prietenilor' : 'Friends Progress'}
            </h2>
            <div className="space-y-3">
              {loadingProgress ? (
                <div className="bg-cell rounded-[22px] text-center py-8 text-sm text-label-2">
                  {language === 'ro' ? 'Se încarcă progres...' : 'Loading progress...'}
                </div>
              ) : friendsProgress.length > 0 ? (
                friendsProgress.map((friend) => (
                  <div key={friend.id} className="bg-cell rounded-[22px] p-4">
                    <div className="flex items-start justify-between gap-3 min-w-0">
                      <div className="flex items-center gap-3 min-w-0">
                        {avatar(friend, 'w-12 h-12')}
                        <div className="min-w-0">
                          <div className="text-base font-semibold text-label truncate">
                            {personName(friend)}
                          </div>
                          <div className="text-footnote text-label-2 mt-0.5">
                            {language === 'ro' ? 'Progres ultimele 7 zile' : 'Last 7 days progress'}
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2 shrink-0">
                        {friend.weight_loss_percent !== null && friend.weight_loss_percent !== undefined ? (
                          <span className={`inline-flex items-center gap-1 text-lg font-semibold ${friend.weight_loss_percent > 0 ? 'text-tint-text' : 'text-label-2'}`}>
                            {friend.weight_loss_percent > 0 ? <TrendingDown className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" /> : <TrendingUp className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />}
                            {Math.abs(friend.weight_loss_percent).toFixed(1)}%
                          </span>
                        ) : (
                          <Badge className="bg-fill text-label-2">
                            {language === 'ro' ? 'Fără date' : 'No data'}
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="mt-3 text-sm text-label-2">
                      {friend.share_weight_from_friend && Number.isFinite(friend.latest_weight)
                        ? (
                          <span>
                            {language === 'ro'
                              ? 'Greutate actuală: '
                              : 'Current weight: '}
                            <strong className="font-semibold text-label">{Number(friend.latest_weight).toFixed(1)} kg</strong>
                          </span>
                        ) : (
                          <span>
                            {language === 'ro'
                              ? 'Greutatea este confidențială'
                              : 'Weight is private'}
                          </span>
                        )}
                    </div>
                    <div className="mt-3 pt-3 border-t border-separator grid grid-cols-1 min-[360px]:grid-cols-2 gap-2 text-sm">
                      <div className="flex items-center gap-2 text-label-2 min-w-0">
                        <Award className="w-[18px] h-[18px] text-tint shrink-0" strokeWidth={1.75} aria-hidden="true" />
                        <span className="min-w-0 truncate">
                          {language === 'ro' ? 'Mese' : 'Meals'}: <strong className="font-semibold text-label">{friend.meals_completed || 0}</strong>/35
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-label-2 min-w-0">
                        <Flame className="w-[18px] h-[18px] text-tint shrink-0" strokeWidth={1.75} aria-hidden="true" />
                        <span className="min-w-0 truncate">
                          {language === 'ro' ? 'Calorii' : 'Calories'}: <strong className="font-semibold text-label">{friend.calories_burned || 0}</strong>
                        </span>
                      </div>
                    </div>
                    {friend.recent_recipes && friend.recent_recipes.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-separator">
                        <div className="text-footnote text-label-2 mb-2">
                          {language === 'ro' ? 'Rețete recente:' : 'Recent recipes:'}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {friend.recent_recipes.slice(0, 3).map((recipe, idx) => (
                            <Badge key={idx} variant="outline" className="bg-fill border-0 text-label text-footnote font-normal max-w-full truncate">
                              {recipe.name_ro && language === 'ro' ? recipe.name_ro : recipe.name}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="bg-cell rounded-[22px] text-center py-12 px-4">
                  <Flame className="w-12 h-12 mx-auto mb-3 text-label-3" strokeWidth={1.75} aria-hidden="true" />
                  <p className="text-lg font-semibold text-label">
                    {language === 'ro' ? 'Progresul prietenilor va apărea aici' : 'Friends progress will appear here'}
                  </p>
                  <p className="text-sm text-label-2 mt-1">
                    {language === 'ro' ? 'Prietenii tăi încă nu au progres înregistrat.' : 'Your friends don\'t have recorded progress yet.'}
                  </p>
                </div>
              )}
            </div>
            <p className="px-4 text-footnote text-label-2">
              {language === 'ro' 
                ? 'Datele sunt private. Vezi greutatea doar dacă prietenul îți acordă acces.'
                : 'Data is private. You only see weight if your friend grants access.'}
            </p>
          </section>
        )}
      </div>
    </div>
  );
}
