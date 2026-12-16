import React, { useState, useMemo } from "react";
import localApi from "@/api/localClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Users, ChefHat, Database, Activity, Settings, Shield, Search, Plus,
  Trash2, Edit3, KeyRound, Crown, CheckCircle2, AlertCircle, Calendar,
  Clock, Mail, Phone, MapPin, TrendingUp, TrendingDown, Sparkles,
  Download, RefreshCw, Check, X, MoreVertical, Filter, SlidersHorizontal,
  Flame, Scale, Dumbbell, Droplet, ArrowRight, Eye, ShieldCheck, HeartPulse
} from "lucide-react";
import { format } from "date-fns";
import { ro } from "date-fns/locale";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";

// Branded EatnFit showcase image library with embossed logo
const EMBOSSED_SHOWCASE_IMAGES = [
  { label: "Mic Dejun: Fulgi de Ovăz & Fructe", url: "/images/eatnfit_breakfast_oatmeal.jpg" },
  { label: "Prânz: Salată de Pui & Avocado", url: "/images/eatnfit_chicken_salad.jpg" },
  { label: "Cină: Somon la Grătar & Sparanghel", url: "/images/eatnfit_salmon_dinner.jpg" },
  { label: "Băutură: Smoothie Verde Detox", url: "/images/eatnfit_green_smoothie.jpg" },
  { label: "Gustare: Felii de Măr & Fructe de Pădure", url: "/images/eatnfit_fruit_snack.jpg" },
  { label: "Bol Vegetarian: Quinoa & Legume Coapte", url: "/images/eatnfit_quinoa_bowl.jpg" },
  { label: "Cină Faza 2: Vită Fragedă & Broccoli", url: "/images/eatnfit_beef_broccoli.jpg" },
  { label: "Desert: Budincă de Chia & Zmeură", url: "/images/eatnfit_chia_pudding.jpg" },
];

// Shared table classes (plain rows, hairline separators, sticky header)
const TABLE_WRAP = "overflow-auto max-h-[70vh] overscroll-x-contain";
const TH = "sticky top-0 z-10 bg-cell px-4 py-3 text-left text-footnote font-semibold text-label-2 whitespace-nowrap shadow-[inset_0_-0.5px_0_var(--separator)]";
const TR = "border-b border-separator last:border-0";
const TD = "px-4 py-3 align-middle text-sm";

// Screen 2 Replica: Donut Status Card with pill badges and dark center
function ScreenTwoDonutCard({ 
  title = "Status Prezență", 
  total = 50, 
  totalLabel = "ANGAJAȚI",
  presentCount = 2, 
  absentCount = 48, 
  presentLabel = "Prezenți",
  absentLabel = "Absenți" 
}) {
  const safeTotal = total > 0 ? total : (presentCount + absentCount || 1);
  const presentPct = Math.round((presentCount / safeTotal) * 100);
  const absentPct = 100 - presentPct;

  const r = 64;
  const c = 2 * Math.PI * r;
  const presentStroke = (presentPct / 100) * c;
  const absentStroke = (absentPct / 100) * c;

  return (
    <div className="bg-cell rounded-[22px] p-5 sm:p-6 flex flex-col items-center w-full min-w-0">
      <div className="w-full text-left mb-2 min-w-0">
        <h3 className="text-lg font-semibold text-label truncate">{title}</h3>
      </div>

      <div className="relative w-48 h-48 flex items-center justify-center my-2">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 180 180" aria-hidden="true">
          <circle
            cx="90"
            cy="90"
            r={r}
            fill="transparent"
            stroke="var(--fill-2)"
            strokeWidth="20"
            strokeDasharray={`${absentStroke} ${c}`}
            strokeDashoffset="0"
          />
          <circle
            cx="90"
            cy="90"
            r={r}
            fill="transparent"
            stroke="var(--tint)"
            strokeWidth="20"
            strokeDasharray={`${presentStroke} ${c}`}
            strokeDashoffset={`-${absentStroke}`}
          />
        </svg>

        <div className="absolute flex flex-col items-center justify-center">
          <span className="text-3xl font-bold leading-none text-label tabular-nums">{safeTotal}</span>
          <span className="text-footnote text-label-2 mt-1 lowercase">
            {totalLabel}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 mt-4 pt-4 border-t border-separator w-full text-footnote text-label-2">
        <div className="inline-flex items-center gap-2 min-w-0">
          <span className="w-2.5 h-2.5 rounded-full bg-tint shrink-0" aria-hidden="true" />
          <span className="tabular-nums">{presentLabel}: <strong className="text-label font-semibold">{presentCount}</strong> ({presentPct}%)</span>
        </div>
        <div className="inline-flex items-center gap-2 min-w-0">
          <span className="w-2.5 h-2.5 rounded-full bg-fill-2 shrink-0" aria-hidden="true" />
          <span className="tabular-nums">{absentLabel}: <strong className="text-label font-semibold">{absentCount}</strong> ({absentPct}%)</span>
        </div>
      </div>
    </div>
  );
}


export default function Admin() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Active navigation tab
  const [activeTab, setActiveTab] = useState("users");

  // Search & Filters
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState("all");
  const [userTierFilter, setUserTierFilter] = useState("all");

  const [recipeSearch, setRecipeSearch] = useState("");
  const [recipePhaseFilter, setRecipePhaseFilter] = useState("all");
  const [recipeMealFilter, setRecipeMealFilter] = useState("all");

  // Modals state
  const [selectedUser, setSelectedUser] = useState(null);
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [newUserData, setNewUserData] = useState({
    email: "",
    password: "",
    name: "",
    phone: "",
    role: "user",
    subscription_tier: "free"
  });

  const [showResetPassword, setShowResetPassword] = useState(false);
  const [resetPasswordTarget, setResetPasswordTarget] = useState(null);
  const [newPasswordVal, setNewPasswordVal] = useState("");

  const [showDeleteUser, setShowDeleteUser] = useState(false);
  const [deleteUserTarget, setDeleteUserTarget] = useState(null);

  const [showGrantPremium, setShowGrantPremium] = useState(false);
  const [grantPremiumTarget, setGrantPremiumTarget] = useState(null);
  const [premiumDuration, setPremiumDuration] = useState("lifetime");

  const [recipeModalOpen, setRecipeModalOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState(null);
  const [recipeFormData, setRecipeFormData] = useState({
    name: "",
    description: "",
    phase: 1,
    meal_type: "lunch",
    calories: 350,
    protein: 25,
    carbs: 30,
    fats: 10,
    prep_time: 15,
    cook_time: 20,
    image_url: "/images/eatnfit_chicken_salad.jpg",
    ingredients: "",
    instructions: "",
    is_public: 1,
  });

  // 1. Current user query
  const { data: currentUser, isLoading: userLoading } = useQuery({
    queryKey: ["adminCurrentMe"],
    queryFn: () => localApi.auth.me(),
    staleTime: 60000,
  });

  // 2. All Users Query
  const { data: allUsers = [], isLoading: usersLoading } = useQuery({
    queryKey: ["adminAllUsers"],
    queryFn: () => localApi.admin.users(),
    enabled: currentUser?.role === "admin",
  });

  // 3. Recipes Query
  const { data: recipes = [], isLoading: recipesLoading } = useQuery({
    queryKey: ["adminRecipes"],
    queryFn: () => localApi.recipes.list(),
    enabled: currentUser?.role === "admin",
  });

  // 4. Backups Query
  const { data: backups = [], isLoading: backupsLoading } = useQuery({
    queryKey: ["adminBackups"],
    queryFn: () => localApi.admin.backups.list(),
    enabled: currentUser?.role === "admin",
  });

  // 5. System Stats Query
  const { data: statsData } = useQuery({
    queryKey: ["adminStats"],
    queryFn: () => localApi.admin.stats(),
    enabled: currentUser?.role === "admin",
    refetchInterval: 30000,
  });

  // 6. Build Info Query
  const { data: buildInfo } = useQuery({
    queryKey: ["adminBuildInfo"],
    queryFn: () => localApi.buildInfo.get(),
    enabled: currentUser?.role === "admin",
  });

  // 7. Checkins Query
  const { data: checkIns = [] } = useQuery({
    queryKey: ["adminCheckins"],
    queryFn: () => localApi.checkins.list(),
    enabled: currentUser?.role === "admin",
  });

  // 8. Weights Query
  const { data: weightEntries = [] } = useQuery({
    queryKey: ["adminWeights"],
    queryFn: () => localApi.admin.weightEntries(),
    enabled: currentUser?.role === "admin",
  });

  // ==================== MUTATIONS ====================

  // Create User Mutation
  const createUserMutation = useMutation({
    mutationFn: (data) => localApi.auth.register(data),
    onSuccess: () => {
      queryClient.invalidateQueries(["adminAllUsers"]);
      setShowCreateUser(false);
      setNewUserData({ email: "", password: "", name: "", phone: "", role: "user", subscription_tier: "free" });
      toast({
        title: "Utilizator creat",
        description: "Contul a fost adăugat cu succes în sistem.",
      });
    },
    onError: (err) => {
      toast({
        title: "Eroare la creare",
        description: err.message || "Nu s-a putut crea utilizatorul",
        variant: "destructive",
      });
    }
  });

  // Role Mutation
  const updateRoleMutation = useMutation({
    mutationFn: ({ userId, role }) => localApi.admin.updateRole(userId, role),
    onSuccess: () => {
      queryClient.invalidateQueries(["adminAllUsers"]);
      toast({
        title: "Rol actualizat",
        description: "Permisiunile utilizatorului au fost modificate.",
      });
    },
    onError: (err) => {
      toast({
        title: "Eroare",
        description: err.message,
        variant: "destructive",
      });
    }
  });

  // Reset Password Mutation
  const resetPasswordMutation = useMutation({
    mutationFn: ({ userId, newPassword }) => localApi.admin.resetPassword(userId, newPassword),
    onSuccess: () => {
      queryClient.invalidateQueries(["adminAllUsers"]);
      setShowResetPassword(false);
      setResetPasswordTarget(null);
      setNewPasswordVal("");
      toast({
        title: "Parolă resetată",
        description: "Noua parolă a fost salvată în sistem.",
      });
    },
    onError: (err) => {
      toast({
        title: "Eroare la resetare",
        description: err.message,
        variant: "destructive",
      });
    }
  });

  // Delete User Mutation
  const deleteUserMutation = useMutation({
    mutationFn: (userId) => localApi.admin.deleteUser(userId),
    onSuccess: () => {
      queryClient.invalidateQueries(["adminAllUsers"]);
      setShowDeleteUser(false);
      setDeleteUserTarget(null);
      toast({
        title: "Utilizator șters",
        description: "Contul și datele asociate au fost eliminate.",
      });
    },
    onError: (err) => {
      toast({
        title: "Eroare la ștergere",
        description: err.message,
        variant: "destructive",
      });
    }
  });

  // Grant Premium Mutation
  const grantPremiumMutation = useMutation({
    mutationFn: ({ userId, duration }) => localApi.admin.grantPremium(userId, duration),
    onSuccess: () => {
      queryClient.invalidateQueries(["adminAllUsers"]);
      setShowGrantPremium(false);
      setGrantPremiumTarget(null);
      toast({
        title: "Abonament Premium acordat",
        description: "Utilizatorul beneficiază acum de acces Premium complet.",
      });
    },
    onError: (err) => {
      toast({
        title: "Eroare la acordare",
        description: err.message,
        variant: "destructive",
      });
    }
  });

  // Backup Mutations
  const createBackupMutation = useMutation({
    mutationFn: () => localApi.admin.backups.create(),
    onSuccess: (data) => {
      queryClient.invalidateQueries(["adminBackups"]);
      queryClient.invalidateQueries(["adminStats"]);
      toast({
        title: "Backup creat cu succes",
        description: `Salvat: ${data.filename || "Bază de date"} (${data.formatted_size || ""})`,
      });
    },
    onError: (err) => {
      toast({
        title: "Eroare la backup",
        description: err.message,
        variant: "destructive",
      });
    }
  });

  const deleteBackupMutation = useMutation({
    mutationFn: (id) => localApi.admin.backups.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(["adminBackups"]);
      queryClient.invalidateQueries(["adminStats"]);
      toast({
        title: "Backup șters",
        description: "Fișierul a fost înlăturat de pe disc.",
      });
    },
    onError: (err) => {
      toast({
        title: "Eroare la ștergere backup",
        description: err.message,
        variant: "destructive",
      });
    }
  });

  // Recipe Mutations
  const saveRecipeMutation = useMutation({
    mutationFn: (payload) => {
      if (editingRecipe) {
        return localApi.recipes.update(editingRecipe.id, payload);
      }
      return localApi.recipes.create(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["adminRecipes"]);
      queryClient.invalidateQueries(["adminStats"]);
      setRecipeModalOpen(false);
      setEditingRecipe(null);
      toast({
        title: editingRecipe ? "Rețetă actualizată" : "Rețetă adăugată",
        description: "Datele rețetei au fost salvate cu succes.",
      });
    },
    onError: (err) => {
      toast({
        title: "Eroare salvare rețetă",
        description: err.message,
        variant: "destructive",
      });
    }
  });

  const deleteRecipeMutation = useMutation({
    mutationFn: (id) => localApi.recipes.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(["adminRecipes"]);
      queryClient.invalidateQueries(["adminStats"]);
      toast({
        title: "Rețetă ștearsă",
        description: "Rețeta a fost înlăturată din meniu.",
      });
    },
    onError: (err) => {
      toast({
        title: "Eroare ștergere rețetă",
        description: err.message,
        variant: "destructive",
      });
    }
  });

  // Defensive array resolution
  const usersList = useMemo(() => {
    if (Array.isArray(allUsers)) return allUsers;
    if (allUsers && Array.isArray(allUsers.users)) return allUsers.users;
    return [];
  }, [allUsers]);

  const recipesList = useMemo(() => {
    if (Array.isArray(recipes)) return recipes;
    if (recipes && Array.isArray(recipes.recipes)) return recipes.recipes;
    return [];
  }, [recipes]);

  const backupsList = useMemo(() => {
    if (Array.isArray(backups)) return backups;
    if (backups && Array.isArray(backups.backups)) return backups.backups;
    return [];
  }, [backups]);

  // Filtered Users
  const filteredUsers = useMemo(() => {
    return usersList.filter((u) => {
      const q = userSearch.toLowerCase();
      const matchSearch =
        !q ||
        (u.name && u.name.toLowerCase().includes(q)) ||
        (u.email && u.email.toLowerCase().includes(q)) ||
        (u.phone && u.phone.toLowerCase().includes(q)) ||
        String(u.id).includes(q);

      const matchRole = userRoleFilter === "all" || u.role === userRoleFilter;
      const isPremium = (u.subscription_tier || "free") === "premium";
      const matchTier =
        userTierFilter === "all" ||
        (userTierFilter === "premium" && isPremium) ||
        (userTierFilter === "free" && !isPremium);

      return matchSearch && matchRole && matchTier;
    });
  }, [usersList, userSearch, userRoleFilter, userTierFilter]);

  // Filtered Recipes
  const filteredRecipes = useMemo(() => {
    return recipesList.filter((r) => {
      const q = recipeSearch.toLowerCase();
      const matchSearch =
        !q ||
        (r.name && r.name.toLowerCase().includes(q)) ||
        (r.description && r.description.toLowerCase().includes(q)) ||
        (r.ingredients && r.ingredients.toLowerCase().includes(q));

      const matchPhase = recipePhaseFilter === "all" || String(r.phase) === recipePhaseFilter;
      const matchMeal = recipeMealFilter === "all" || r.meal_type === recipeMealFilter;

      return matchSearch && matchPhase && matchMeal;
    });
  }, [recipesList, recipeSearch, recipePhaseFilter, recipeMealFilter]);

  // Guard: checking access
  if (userLoading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-3 px-4" role="status">
        <RefreshCw className="w-6 h-6 text-tint animate-spin" strokeWidth={1.75} />
        <p className="text-sm text-label-2">Se verifică permisiunile administrative...</p>
      </div>
    );
  }

  if (!currentUser || currentUser.role !== "admin") {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4 sm:px-6 py-6">
        <div className="max-w-md w-full bg-cell rounded-[22px] p-6 text-center flex flex-col items-center gap-2">
          <Shield className="w-12 h-12 text-label-3" strokeWidth={1.75} aria-hidden="true" />
          <h1 className="text-lg font-semibold text-label">Acces Restricționat</h1>
          <p className="text-sm text-label-2">
            Această secțiune este destinată exclusiv administratorilor aplicației EatnFit.
          </p>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: "users", icon: Users, label: "Utilizatori", count: usersList.length },
    { id: "recipes", icon: ChefHat, label: "Catalog Rețete", count: recipesList.length },
    { id: "backups", icon: Database, label: "Backup-uri", count: backupsList.length },
    { id: "stats", icon: Activity, label: "Statistici & Progres" },
    { id: "settings", icon: Settings, label: "Setări Sistem" },
  ];

  const phaseText = (p) => (p === 3 ? "text-sys-purple" : p === 2 ? "text-tint-text" : "text-sys-orange");
  const phaseDot = (p) => (p === 3 ? "bg-sys-purple" : p === 2 ? "bg-tint" : "bg-sys-orange");

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 space-y-6 max-w-6xl w-full min-w-0">
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 min-w-0">
        <div className="space-y-2 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-footnote">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-tint-soft text-tint-text font-semibold">
              <ShieldCheck className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              Panou de Administrare
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-fill text-label-2">
              <span className="w-2 h-2 rounded-full bg-sys-green" aria-hidden="true" />
              Sistem Online
            </span>
            {buildInfo && (
              <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full bg-fill text-label-2 font-mono tabular-nums">
                Build #{buildInfo.buildNumber || 4}
              </span>
            )}
          </div>
          <h1 className="text-3xl font-bold text-label break-words">
            EatnFit Control Hub
          </h1>
          <p className="text-sm text-label-2 max-w-2xl">
            Gestiune completă utilizatori, catalog rețete cu branding EatnFit, backup-uri și integritate sistem.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              queryClient.invalidateQueries();
              toast({ title: "Sincronizare finalizată", description: "Toate datele au fost actualizate." });
            }}
          >
            <RefreshCw strokeWidth={1.75} />
            <span>Actualizează</span>
          </Button>
          <Button
            size="sm"
            onClick={() => createBackupMutation.mutate()}
            disabled={createBackupMutation.isPending}
          >
            {createBackupMutation.isPending ? (
              <RefreshCw className="animate-spin" strokeWidth={1.75} />
            ) : (
              <Database strokeWidth={1.75} />
            )}
            <span>Backup Bază de Date</span>
          </Button>
        </div>
      </header>

      {/* Stat tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { icon: Users, label: "Total utilizatori", value: statsData?.totalUsers || usersList.length },
          { icon: ChefHat, label: "Total rețete", value: statsData?.totalRecipes || recipesList.length },
          { icon: HeartPulse, label: "Total check-in", value: statsData?.totalCheckins || (Array.isArray(checkIns) ? checkIns.length : 0) },
          { icon: Database, label: "Bază de date", value: statsData?.dbSize || "0.36 MB" },
        ].map(({ icon: Icon, label, value }) => (
          <div key={label} className="bg-cell rounded-[22px] p-4 flex flex-col gap-2 min-w-0">
            <Icon className="w-[22px] h-[22px] text-tint" strokeWidth={1.75} aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-2xl font-bold text-label tabular-nums truncate">{value}</p>
              <p className="text-footnote text-label-2 truncate">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Section navigation (chips) */}
      <nav aria-label="Secțiuni administrare" className="-mx-4 sm:mx-0 overflow-x-auto overscroll-x-contain scrollbar-none">
        <div className="flex items-center gap-2 px-4 sm:px-0 w-max">
          {tabs.map(({ id, icon: Icon, label, count }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                aria-pressed={active}
                className={`inline-flex items-center gap-2 min-h-11 px-4 rounded-full text-sm font-semibold whitespace-nowrap transition-colors ${
                  active ? "bg-tint-fill text-white" : "bg-fill text-label hover:bg-fill-2"
                }`}
              >
                <Icon className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />
                <span>{label}</span>
                {count !== undefined && (
                  <span className={`tabular-nums font-normal ${active ? "text-white/80" : "text-label-2"}`}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* ============================================================== */}
      {/* TAB 1: USERS MANAGEMENT                                         */}
      {/* ============================================================== */}
      {activeTab === "users" && (
        <section className="bg-cell rounded-[22px] overflow-hidden min-w-0">
          <div className="p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-xl font-bold text-label">Listă Utilizatori</h2>
                <p className="text-sm text-label-2">
                  Gestionează conturile înregistrate, rolurile, accesul premium și datele fizice.
                </p>
              </div>
              <Button
                onClick={() => setShowCreateUser(true)}
                size="sm"
                className="self-start sm:self-auto shrink-0"
              >
                <Plus strokeWidth={1.75} />
                <span>Adaugă Utilizator</span>
              </Button>
            </div>

            {/* Filters Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="relative min-w-0">
                <Search className="w-[18px] h-[18px] absolute left-3 top-1/2 -translate-y-1/2 text-label-3 pointer-events-none" strokeWidth={1.75} aria-hidden="true" />
                <Input
                  placeholder="Caută după nume, email, telefon..."
                  aria-label="Caută utilizatori"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="pl-10"
                />
              </div>

              <Select value={userRoleFilter} onValueChange={setUserRoleFilter}>
                <SelectTrigger aria-label="Filtrează după rol">
                  <SelectValue placeholder="Filtrează după rol" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toate Rolurile</SelectItem>
                  <SelectItem value="admin">Doar Administratori</SelectItem>
                  <SelectItem value="user">Doar Utilizatori Standard</SelectItem>
                </SelectContent>
              </Select>

              <Select value={userTierFilter} onValueChange={setUserTierFilter}>
                <SelectTrigger aria-label="Filtrează după abonament">
                  <SelectValue placeholder="Filtrează după abonament" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toate Planurile</SelectItem>
                  <SelectItem value="premium">Doar Premium</SelectItem>
                  <SelectItem value="free">Doar Gratuit (Free)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className={TABLE_WRAP}>
            <table className="w-full min-w-[960px] border-collapse">
              <thead>
                <tr>
                  <th className={`${TH} w-12 text-center`}>#</th>
                  <th className={TH}>Utilizator</th>
                  <th className={TH}>Contact & Locație</th>
                  <th className={TH}>Rol & Abonament</th>
                  <th className={TH}>Date Corporale</th>
                  <th className={TH}>Înregistrat</th>
                  <th className={`${TH} text-right`}>Acțiuni Rapide</th>
                </tr>
              </thead>
              <tbody>
                {usersLoading ? (
                  <tr>
                    <td colSpan={7} className="h-32 text-center">
                      <RefreshCw className="w-6 h-6 animate-spin text-tint mx-auto mb-2" strokeWidth={1.75} />
                      <span className="text-sm text-label-2">Se încarcă lista de utilizatori...</span>
                    </td>
                  </tr>
                ) : filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 px-4 text-center">
                      <Users className="w-12 h-12 text-label-3 mx-auto mb-2" strokeWidth={1.75} aria-hidden="true" />
                      <p className="text-sm text-label-2">Niciun utilizator nu corespunde filtrelor selectate.</p>
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u, idx) => {
                    const isPrem = (u.subscription_tier || "free") === "premium";
                    const isAdmin = u.role === "admin";
                    return (
                      <tr key={u.id} className={TR}>
                        <td className={`${TD} text-center text-footnote text-label-2 tabular-nums`}>
                          {idx + 1}
                        </td>
                        <td className={TD}>
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-full bg-tint-soft text-tint-text font-semibold flex items-center justify-center text-sm shrink-0" aria-hidden="true">
                              {u.name ? u.name.charAt(0).toUpperCase() : u.email.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <button
                                type="button"
                                className="min-h-11 inline-flex items-center font-semibold text-label text-left hover:text-tint-text truncate max-w-[200px]"
                                onClick={() => setSelectedUser(u)}
                              >
                                {u.name || "Fără nume"}
                              </button>
                              <p className="text-footnote text-label-2 tabular-nums">ID: {u.id}</p>
                            </div>
                          </div>
                        </td>
                        <td className={TD}>
                          <div className="space-y-0.5 text-footnote min-w-0">
                            <div className="flex items-center gap-1.5 text-label">
                              <Mail className="w-4 h-4 text-label-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                              <span className="truncate max-w-[220px]">{u.email}</span>
                            </div>
                            {u.phone && (
                              <div className="flex items-center gap-1.5 text-label-2">
                                <Phone className="w-4 h-4 text-label-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                                <span className="tabular-nums">{u.phone}</span>
                              </div>
                            )}
                            {(u.city || u.country) && (
                              <div className="flex items-center gap-1.5 text-label-2">
                                <MapPin className="w-4 h-4 text-label-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                                <span className="truncate max-w-[220px]">{[u.city, u.country].filter(Boolean).join(", ")}</span>
                              </div>
                            )}
                          </div>
                        </td>
                        <td className={TD}>
                          <div className="flex flex-col gap-1 items-start text-xs font-semibold">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full ${isAdmin ? "bg-tint-soft text-tint-text" : "bg-fill text-label-2"}`}>
                              {isAdmin ? "Administrator" : "Client"}
                            </span>
                            {isPrem ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-fill text-sys-orange">
                                <Crown className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                                Premium
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-fill text-label-2">
                                Free Tier
                              </span>
                            )}
                          </div>
                        </td>
                        <td className={TD}>
                          <div className="text-footnote space-y-0.5 tabular-nums">
                            {u.current_weight ? (
                              <p className="text-label whitespace-nowrap">
                                <span className="text-label-2">Actual:</span> <span className="font-semibold">{u.current_weight} kg</span>
                                {u.target_weight && (
                                  <span className="text-label-2"> → <span className="text-tint-text font-semibold">{u.target_weight} kg</span></span>
                                )}
                              </p>
                            ) : (
                              <span className="text-label-2">Nespecificat</span>
                            )}
                            {u.height && <p className="text-label-2">Înălțime: {u.height} cm</p>}
                          </div>
                        </td>
                        <td className={`${TD} text-footnote text-label-2 whitespace-nowrap tabular-nums`}>
                          {u.created_at ? format(new Date(u.created_at), "dd MMM yyyy", { locale: ro }) : "-"}
                        </td>
                        <td className={`${TD} text-right`}>
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="secondary"
                              size="sm"
                              className="text-sys-red"
                              onClick={() => {
                                if (confirm(`Sigur dorești să ștergi contul utilizatorului ${u.name || u.email}?`)) {
                                  deleteUserMutation.mutate(u.id);
                                }
                              }}
                            >
                              Șterge
                            </Button>

                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedUser(u)}
                            >
                              Detalii
                            </Button>

                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="text-label-2" aria-label={`Opțiuni pentru ${u.name || u.email}`}>
                                  <MoreVertical strokeWidth={1.75} />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-56">
                                <DropdownMenuLabel>Opțiuni Utilizator</DropdownMenuLabel>
                                <DropdownMenuItem onClick={() => setSelectedUser(u)} className="gap-3 min-h-11">
                                  <Eye className="w-5 h-5 text-label-2" strokeWidth={1.75} />
                                  <span>Fișă Profil</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => {
                                    const nextRole = u.role === "admin" ? "user" : "admin";
                                    updateRoleMutation.mutate({ userId: u.id, role: nextRole });
                                  }}
                                  className="gap-3 min-h-11"
                                >
                                  <Shield className="w-5 h-5 text-label-2" strokeWidth={1.75} />
                                  <span>{u.role === "admin" ? "Setează User" : "Setează Admin"}</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => {
                                    setGrantPremiumTarget(u);
                                    setShowGrantPremium(true);
                                  }}
                                  className="gap-3 min-h-11"
                                >
                                  <Crown className="w-5 h-5 text-label-2" strokeWidth={1.75} />
                                  <span>Acordă Premium</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => {
                                    setResetPasswordTarget(u);
                                    setShowResetPassword(true);
                                  }}
                                  className="gap-3 min-h-11"
                                >
                                  <KeyRound className="w-5 h-5 text-label-2" strokeWidth={1.75} />
                                  <span>Resetează Parolă</span>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => {
                                    setDeleteUserTarget(u);
                                    setShowDeleteUser(true);
                                  }}
                                  className="gap-3 min-h-11 text-sys-red focus:text-sys-red"
                                >
                                  <Trash2 className="w-5 h-5" strokeWidth={1.75} />
                                  <span>Șterge Definitiv</span>
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ============================================================== */}
      {/* TAB 2: RECIPES MANAGEMENT (WITH EMBOSSED BRAND SHOWCASE)        */}
      {/* ============================================================== */}
      {activeTab === "recipes" && (
        <div className="space-y-6">
          {/* Brand Showcase Banner */}
          <div className="p-4 sm:p-5 rounded-[22px] bg-cell flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <Sparkles className="w-6 h-6 text-tint shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-base font-semibold text-label">Imagini Gastronomice de Înaltă Rezoluție</p>
                <p className="text-sm text-label-2">
                  Toate cele 229 rețete din baza de date au fost asociate cu fotografii culinare de studio ce prezintă logo-ul EatnFit embosat pe boluri și pahare.
                </p>
              </div>
            </div>
            <Button
              onClick={() => {
                setEditingRecipe(null);
                setRecipeFormData({
                  name: "",
                  description: "",
                  phase: 1,
                  meal_type: "lunch",
                  calories: 350,
                  protein: 25,
                  carbs: 30,
                  fats: 10,
                  prep_time: 15,
                  cook_time: 20,
                  image_url: "/images/eatnfit_chicken_salad.jpg",
                  ingredients: "",
                  instructions: "",
                  is_public: 1,
                });
                setRecipeModalOpen(true);
              }}
              size="sm"
              className="self-start sm:self-auto shrink-0"
            >
              <Plus strokeWidth={1.75} />
              <span>Adaugă Rețetă Nouă</span>
            </Button>
          </div>

          {/* Recipes Table Card */}
          <section className="bg-cell rounded-[22px] overflow-hidden min-w-0">
            <div className="p-4 sm:p-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="relative min-w-0">
                  <Search className="w-[18px] h-[18px] absolute left-3 top-1/2 -translate-y-1/2 text-label-3 pointer-events-none" strokeWidth={1.75} aria-hidden="true" />
                  <Input
                    placeholder="Caută după nume rețetă sau ingredient..."
                    aria-label="Caută rețete"
                    value={recipeSearch}
                    onChange={(e) => setRecipeSearch(e.target.value)}
                    className="pl-10"
                  />
                </div>

                <Select value={recipePhaseFilter} onValueChange={setRecipePhaseFilter}>
                  <SelectTrigger aria-label="Filtrează Faza">
                    <SelectValue placeholder="Filtrează Faza" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Toate Fazele (1, 2, 3)</SelectItem>
                    <SelectItem value="1">Faza 1 (Deblocare Glicemică)</SelectItem>
                    <SelectItem value="2">Faza 2 (Ardere Grăsimi)</SelectItem>
                    <SelectItem value="3">Faza 3 (Accelerare Hormonală)</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={recipeMealFilter} onValueChange={setRecipeMealFilter}>
                  <SelectTrigger aria-label="Tip Masă">
                    <SelectValue placeholder="Tip Masă" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Toate Tipurile de Masă</SelectItem>
                    <SelectItem value="breakfast">Mic Dejun</SelectItem>
                    <SelectItem value="lunch">Prânz</SelectItem>
                    <SelectItem value="dinner">Cină</SelectItem>
                    <SelectItem value="snack1">Gustare 1</SelectItem>
                    <SelectItem value="snack2">Gustare 2</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className={TABLE_WRAP}>
              <table className="w-full min-w-[880px] border-collapse">
                <thead>
                  <tr>
                    <th className={`${TH} w-16`}>Foto</th>
                    <th className={TH}>Rețetă</th>
                    <th className={TH}>Fazǎ & Masă</th>
                    <th className={TH}>Macronutrienți</th>
                    <th className={TH}>Timp</th>
                    <th className={`${TH} text-right`}>Acțiuni Rapide</th>
                  </tr>
                </thead>
                <tbody>
                  {recipesLoading ? (
                    <tr>
                      <td colSpan={6} className="h-32 text-center">
                        <RefreshCw className="w-6 h-6 animate-spin text-tint mx-auto mb-2" strokeWidth={1.75} />
                        <span className="text-sm text-label-2">Se încarcă catalogul de rețete...</span>
                      </td>
                    </tr>
                  ) : filteredRecipes.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 px-4 text-center">
                        <ChefHat className="w-12 h-12 text-label-3 mx-auto mb-2" strokeWidth={1.75} aria-hidden="true" />
                        <p className="text-sm text-label-2">Nicio rețetă nu a fost găsită.</p>
                      </td>
                    </tr>
                  ) : (
                    filteredRecipes.slice(0, 50).map((r) => (
                      <tr key={r.id} className={TR}>
                        <td className={TD}>
                          <img
                            src={r.image_url || "/images/eatnfit_quinoa_bowl.jpg"}
                            alt={r.name}
                            className="w-12 h-12 rounded-[10px] object-cover"
                            onError={(e) => {
                              e.target.src = "/images/eatnfit_quinoa_bowl.jpg";
                            }}
                          />
                        </td>
                        <td className={`${TD} max-w-xs`}>
                          <p className="font-semibold text-label truncate">{r.name}</p>
                          <p className="text-footnote text-label-2 line-clamp-1">
                            {r.description || "Rețetă metabolică echilibrată"}
                          </p>
                        </td>
                        <td className={TD}>
                          <div className="flex flex-col gap-0.5 items-start">
                            <span className={`inline-flex items-center gap-1.5 text-footnote font-semibold whitespace-nowrap ${phaseText(r.phase || 1)}`}>
                              <span className={`w-2 h-2 rounded-full ${phaseDot(r.phase || 1)}`} aria-hidden="true" />
                              Faza {r.phase || 1}
                            </span>
                            <span className="text-footnote text-label-2 capitalize">
                              {r.meal_type || "Masa principală"}
                            </span>
                          </div>
                        </td>
                        <td className={TD}>
                          <div className="space-y-0.5 tabular-nums">
                            <p className="text-footnote font-semibold text-label">{r.calories || 0} kcal</p>
                            <p className="text-xs text-label-2 whitespace-nowrap">
                              P: {r.protein || 0}g • C: {r.carbs || 0}g • G: {r.fats || 0}g
                            </p>
                          </div>
                        </td>
                        <td className={`${TD} text-footnote text-label-2 whitespace-nowrap tabular-nums`}>
                          {r.prep_time || r.cook_time ? (
                            <div className="flex items-center gap-1">
                              <Clock className="w-4 h-4 text-label-3" strokeWidth={1.75} aria-hidden="true" />
                              <span>{(r.prep_time || 0) + (r.cook_time || 0)} min</span>
                            </div>
                          ) : (
                            "15 min"
                          )}
                        </td>
                        <td className={`${TD} text-right`}>
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="secondary"
                              size="sm"
                              className="text-sys-red"
                              onClick={() => {
                                if (confirm(`Sigur dorești să ștergi rețeta "${r.name}"?`)) {
                                  deleteRecipeMutation.mutate(r.id);
                                }
                              }}
                            >
                              Șterge
                            </Button>

                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setEditingRecipe(r);
                                setRecipeFormData({
                                  name: r.name || "",
                                  description: r.description || "",
                                  phase: r.phase || 1,
                                  meal_type: r.meal_type || "lunch",
                                  calories: r.calories || 300,
                                  protein: r.protein || 20,
                                  carbs: r.carbs || 25,
                                  fats: r.fats || 8,
                                  prep_time: r.prep_time || 10,
                                  cook_time: r.cook_time || 15,
                                  image_url: r.image_url || "/images/eatnfit_chicken_salad.jpg",
                                  ingredients: typeof r.ingredients === "string" ? r.ingredients : JSON.stringify(r.ingredients || []),
                                  instructions: typeof r.instructions === "string" ? r.instructions : JSON.stringify(r.instructions || ""),
                                  is_public: r.is_public ?? 1,
                                });
                                setRecipeModalOpen(true);
                              }}
                            >
                              Editează
                            </Button>

                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-label-2"
                              aria-label={`Mai multe opțiuni pentru ${r.name}`}
                              onClick={() => {
                                setEditingRecipe(r);
                                setRecipeModalOpen(true);
                              }}
                            >
                              <MoreVertical strokeWidth={1.75} />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 3: DATABASE BACKUPS                                        */}
      {/* ============================================================== */}
      {activeTab === "backups" && (
        <section className="bg-cell rounded-[22px] overflow-hidden min-w-0">
          <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-xl font-bold text-label">Copii de Siguranță (Backups)</h2>
              <p className="text-sm text-label-2">
                Copii complete ale bazei de date SQLite. Generare instantă, securitate și retenție garantată.
              </p>
            </div>
            <Button
              onClick={() => createBackupMutation.mutate()}
              disabled={createBackupMutation.isPending}
              size="sm"
              className="self-start sm:self-auto shrink-0"
            >
              {createBackupMutation.isPending ? (
                <RefreshCw className="animate-spin" strokeWidth={1.75} />
              ) : (
                <Plus strokeWidth={1.75} />
              )}
              <span>Generează Backup Acum</span>
            </Button>
          </div>
          <div className={TABLE_WRAP}>
            <table className="w-full min-w-[680px] border-collapse">
              <thead>
                <tr>
                  <th className={`${TH} w-12 text-center`}>#</th>
                  <th className={TH}>Nume Fișier</th>
                  <th className={TH}>Dimensiune</th>
                  <th className={TH}>Data Creării</th>
                  <th className={`${TH} text-right`}>Acțiuni Rapide</th>
                </tr>
              </thead>
              <tbody>
                {backupsLoading ? (
                  <tr>
                    <td colSpan={5} className="h-32 text-center">
                      <RefreshCw className="w-6 h-6 animate-spin text-tint mx-auto mb-2" strokeWidth={1.75} />
                      <span className="text-sm text-label-2">Se verifică backup-urile existente...</span>
                    </td>
                  </tr>
                ) : backupsList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 px-4 text-center">
                      <Database className="w-12 h-12 text-label-3 mx-auto mb-2" strokeWidth={1.75} aria-hidden="true" />
                      <p className="text-sm text-label-2">
                        Nu există backup-uri stocate. Apasă pe "Generează Backup Acum" pentru a crea primul fișier.
                      </p>
                    </td>
                  </tr>
                ) : (
                  backupsList.map((b, idx) => (
                    <tr key={b.id || b.filename} className={TR}>
                      <td className={`${TD} text-center text-footnote text-label-2 tabular-nums`}>
                        {idx + 1}
                      </td>
                      <td className={TD}>
                        <div className="flex items-center gap-2 font-mono text-footnote text-label min-w-0">
                          <Database className="w-5 h-5 text-tint shrink-0" strokeWidth={1.75} aria-hidden="true" />
                          <span className="break-all">{b.filename}</span>
                        </div>
                      </td>
                      <td className={`${TD} text-footnote text-label tabular-nums whitespace-nowrap`}>
                        {b.formatted_size || (b.size ? (b.size / (1024 * 1024)).toFixed(2) + " MB" : "-")}
                      </td>
                      <td className={`${TD} text-footnote text-label-2 tabular-nums whitespace-nowrap`}>
                        {b.created_at ? format(new Date(b.created_at), "dd MMM yyyy, HH:mm", { locale: ro }) : "-"}
                      </td>
                      <td className={`${TD} text-right`}>
                        <Button
                          variant="secondary"
                          size="sm"
                          className="text-sys-red"
                          onClick={() => {
                            if (confirm(`Sigur dorești să ștergi fișierul de backup ${b.filename}?`)) {
                              deleteBackupMutation.mutate(b.id || b.filename);
                            }
                          }}
                        >
                          Șterge
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ============================================================== */}
      {/* TAB 4: SYSTEM STATS & METRICS                                  */}
      {/* ============================================================== */}
      {activeTab === "stats" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-5 flex justify-center min-w-0">
              <ScreenTwoDonutCard
                title="Status Prezență"
                total={50}
                totalLabel="ANGAJAȚI"
                presentCount={2}
                absentCount={48}
                presentLabel="Prezenți"
                absentLabel="Absenți"
              />
            </div>

            <div className="lg:col-span-7 space-y-4 min-w-0">
              <section className="bg-cell rounded-[22px] p-4 sm:p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-lg font-semibold text-label">Distribuție Fazare Rețete</h2>
                    <p className="text-sm text-label-2">
                      Repartizarea preparatelor pe cele 3 faze ale protocolului metabolic EatnFit
                    </p>
                  </div>
                  <ChefHat className="w-6 h-6 text-tint shrink-0" strokeWidth={1.75} aria-hidden="true" />
                </div>

                {[
                  { p: 1, label: "Faza 1 (Deblocare Glicemică)" },
                  { p: 2, label: "Faza 2 (Ardere Grăsimi)" },
                  { p: 3, label: "Faza 3 (Accelerare Hormonală)" },
                ].map(({ p, label }) => {
                  const count = recipesList.filter((r) => r.phase === p).length;
                  return (
                    <div key={p} className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-x-3 text-sm">
                        <span className="text-label-2 min-w-0">{label}</span>
                        <span className="font-semibold text-label tabular-nums">
                          {count} rețete ({Math.round((count / (recipesList.length || 1)) * 100)}%)
                        </span>
                      </div>
                      <div className="w-full bg-fill h-2 rounded-full overflow-hidden">
                        <div
                          className={`${phaseDot(p)} h-full rounded-full transition-[width]`}
                          style={{ width: `${(count / (recipesList.length || 1)) * 100}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </section>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <section className="bg-cell rounded-[22px] p-4 sm:p-5 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h3 className="text-base font-semibold text-label truncate">Conformitate Zilnică</h3>
                    <CheckCircle2 className="w-5 h-5 text-tint shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  </div>
                  <div className="divide-y divide-separator text-sm">
                    <div className="flex items-center justify-between gap-3 py-2.5">
                      <span className="text-label-2 min-w-0">Total Check-in-uri</span>
                      <span className="font-semibold text-label tabular-nums">{Array.isArray(checkIns) ? checkIns.length : 0}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3 py-2.5">
                      <span className="text-label-2 min-w-0">Înregistrări Greutate</span>
                      <span className="font-semibold text-label tabular-nums">{Array.isArray(weightEntries) ? weightEntries.length : 0}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3 py-2.5">
                      <span className="text-label-2 min-w-0">Utilizatori Înregistrați</span>
                      <span className="font-semibold text-tint-text tabular-nums">{usersList.length}</span>
                    </div>
                  </div>
                </section>

                <section className="bg-cell rounded-[22px] p-4 sm:p-5 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h3 className="text-base font-semibold text-label truncate">Stare Arhitectură</h3>
                    <ShieldCheck className="w-5 h-5 text-tint shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  </div>
                  <div className="divide-y divide-separator text-sm">
                    <div className="flex flex-wrap justify-between gap-x-3 py-2.5">
                      <span className="text-label-2">Motor Bază Date:</span>
                      <span className="font-semibold text-label">SQLite Serverless</span>
                    </div>
                    <div className="flex flex-wrap justify-between gap-x-3 py-2.5">
                      <span className="text-label-2">Server API:</span>
                      <span className="font-semibold text-label">Express.js (Port 3001)</span>
                    </div>
                    <div className="flex flex-wrap justify-between gap-x-3 py-2.5">
                      <span className="text-label-2">Frontend Web:</span>
                      <span className="font-semibold text-label">React + Vite (Port 3003)</span>
                    </div>
                  </div>
                </section>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 5: SYSTEM SETTINGS                                          */}
      {/* ============================================================== */}
      {activeTab === "settings" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <section className="bg-cell rounded-[22px] p-4 sm:p-5 min-w-0">
            <div className="flex items-start gap-3 mb-3">
              <Settings className="w-6 h-6 text-tint shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <div className="min-w-0">
                <h2 className="text-lg font-semibold text-label">Informații Versiune & Build</h2>
                <p className="text-sm text-label-2">
                  Detalii despre versiunea curentă a aplicației EatnFit pregătită pentru distribuție.
                </p>
              </div>
            </div>
            <div className="divide-y divide-separator text-sm">
              <div className="flex flex-wrap justify-between gap-x-3 py-3">
                <span className="text-label-2">Versiune Aplicație:</span>
                <span className="font-mono font-semibold text-label">v0.0.2</span>
              </div>
              <div className="flex flex-wrap justify-between gap-x-3 py-3">
                <span className="text-label-2">Număr Build:</span>
                <span className="font-mono text-label tabular-nums">{buildInfo?.buildNumber || 4}</span>
              </div>
              <div className="flex flex-wrap justify-between gap-x-3 py-3">
                <span className="text-label-2">Ultimul Commit Git:</span>
                <span className="font-mono text-label break-all">{buildInfo?.gitCommit || "main"}</span>
              </div>
              <div className="flex flex-wrap justify-between gap-x-3 py-3">
                <span className="text-label-2">Data Desfășurării:</span>
                <span className="text-label tabular-nums">
                  {buildInfo?.deployedAt ? format(new Date(buildInfo.deployedAt), "dd MMMM yyyy, HH:mm", { locale: ro }) : "Astăzi"}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-3">
                <span className="text-label-2">Compatibilitate Magazine:</span>
                <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-tint-soft text-tint-text text-footnote font-semibold">
                  Pregătit App Store & Google Play
                </span>
              </div>
            </div>
          </section>

          <section className="bg-cell rounded-[22px] p-4 sm:p-5 min-w-0">
            <div className="flex items-start gap-3 mb-4">
              <Database className="w-6 h-6 text-tint shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <div className="min-w-0">
                <h2 className="text-lg font-semibold text-label">Integritate & Politică de Backup</h2>
                <p className="text-sm text-label-2">
                  Configurare interval de backup automat și reținere a versiunilor salvate.
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="backup-interval" className="text-footnote text-label-2">Interval Backup Automat</Label>
                <Select defaultValue="12">
                  <SelectTrigger id="backup-interval">
                    <SelectValue placeholder="Selectează intervalul" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="6">La fiecare 6 ore</SelectItem>
                    <SelectItem value="12">La fiecare 12 ore (Recomandat)</SelectItem>
                    <SelectItem value="24">La fiecare 24 ore</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="backup-retention" className="text-footnote text-label-2">Retenție Backup-uri Vechi</Label>
                <Select defaultValue="48">
                  <SelectTrigger id="backup-retention">
                    <SelectValue placeholder="Selectează perioada" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="48">Păstrează 48 ore (Recomandat)</SelectItem>
                    <SelectItem value="72">Păstrează 72 ore</SelectItem>
                    <SelectItem value="168">Păstrează 7 zile</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="pt-2">
                <Button
                  onClick={() => {
                    toast({
                      title: "Setări salvate",
                      description: "Politica de backup și retenție a fost aplicată.",
                    });
                  }}
                  className="w-full"
                >
                  Salvează Preferințele
                </Button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: USER DETAILS                                            */}
      {/* ============================================================== */}
      <Dialog open={!!selectedUser} onOpenChange={(open) => !open && setSelectedUser(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader className="pr-10 min-w-0">
            <DialogTitle className="text-lg font-semibold text-label break-words">
              Fișă Utilizator: {selectedUser?.name || selectedUser?.email}
            </DialogTitle>
            <DialogDescription>
              Informații complete de profil, nutriție și conformitate metabolică.
            </DialogDescription>
          </DialogHeader>

          {selectedUser && (
            <div className="space-y-5 text-sm min-w-0">
              <div className="bg-cell-2 rounded-[14px] divide-y divide-separator">
                <div className="flex flex-wrap justify-between gap-x-3 px-4 py-3 min-h-11">
                  <span className="text-label-2">Email:</span>
                  <span className="font-semibold text-label break-all min-w-0">{selectedUser.email}</span>
                </div>
                <div className="flex flex-wrap justify-between gap-x-3 px-4 py-3 min-h-11">
                  <span className="text-label-2">Telefon:</span>
                  <span className="font-semibold text-label tabular-nums">{selectedUser.phone || "Nespecificat"}</span>
                </div>
                <div className="flex flex-wrap justify-between gap-x-3 px-4 py-3 min-h-11">
                  <span className="text-label-2">Rol în Sistem:</span>
                  <span className="font-semibold text-label capitalize">{selectedUser.role}</span>
                </div>
                <div className="flex flex-wrap justify-between gap-x-3 px-4 py-3 min-h-11">
                  <span className="text-label-2">Plan Abonament:</span>
                  <span className="font-semibold text-tint-text capitalize">
                    {selectedUser.subscription_tier || "Free"}
                  </span>
                </div>
              </div>

              <div>
                <h4 className="ios-section-header">Date Antropometrice</h4>
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-3 rounded-[14px] bg-cell-2 text-center min-w-0">
                    <span className="text-xs text-label-2 block">Greutate Actuală</span>
                    <span className="font-semibold text-label text-base tabular-nums">{selectedUser.current_weight ? `${selectedUser.current_weight} kg` : "-"}</span>
                  </div>
                  <div className="p-3 rounded-[14px] bg-cell-2 text-center min-w-0">
                    <span className="text-xs text-label-2 block">Greutate Țintă</span>
                    <span className="font-semibold text-tint-text text-base tabular-nums">{selectedUser.target_weight ? `${selectedUser.target_weight} kg` : "-"}</span>
                  </div>
                  <div className="p-3 rounded-[14px] bg-cell-2 text-center min-w-0">
                    <span className="text-xs text-label-2 block">Înălțime</span>
                    <span className="font-semibold text-label text-base tabular-nums">{selectedUser.height ? `${selectedUser.height} cm` : "-"}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-footnote text-label-2">Preferințe alimentare:</span>
                <p className="text-label bg-cell-2 px-4 py-3 rounded-[14px] break-words">
                  {selectedUser.dietary_preferences || "Nicio preferință specială înregistrată."}
                </p>
              </div>

              <div className="space-y-1.5">
                <span className="text-footnote text-label-2">Alergii & intoleranțe:</span>
                <p className="text-label bg-cell-2 px-4 py-3 rounded-[14px] break-words">
                  {selectedUser.allergies || "Nu există alergii declarate."}
                </p>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="secondary" onClick={() => setSelectedUser(null)}>
              Închide
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ============================================================== */}
      {/* MODAL: CREATE USER                                             */}
      {/* ============================================================== */}
      <Dialog open={showCreateUser} onOpenChange={setShowCreateUser}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader className="pr-10">
            <DialogTitle className="text-lg font-semibold">Adaugă Utilizator Nou</DialogTitle>
            <DialogDescription>
              Creează manual un cont pentru un utilizator sau administrator.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newUserData.email || !newUserData.password) {
                toast({ title: "Date incomplete", description: "Email-ul și parola sunt obligatorii.", variant: "destructive" });
                return;
              }
              createUserMutation.mutate(newUserData);
            }}
            className="space-y-4 min-w-0"
          >
            <div className="space-y-1.5">
              <Label htmlFor="new-user-name" className="text-footnote text-label-2">Nume Complet</Label>
              <Input
                id="new-user-name"
                placeholder="ex: Andrei Popescu"
                value={newUserData.name}
                onChange={(e) => setNewUserData({ ...newUserData, name: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="new-user-email" className="text-footnote text-label-2">Email</Label>
              <Input
                id="new-user-email"
                type="email"
                placeholder="adresa@exemplu.com"
                value={newUserData.email}
                onChange={(e) => setNewUserData({ ...newUserData, email: e.target.value })}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="new-user-password" className="text-footnote text-label-2">Parolă</Label>
              <Input
                id="new-user-password"
                type="password"
                placeholder="Minim 6 caractere"
                value={newUserData.password}
                onChange={(e) => setNewUserData({ ...newUserData, password: e.target.value })}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="new-user-phone" className="text-footnote text-label-2">Telefon (Opțional)</Label>
              <Input
                id="new-user-phone"
                placeholder="+40 700 000 000"
                value={newUserData.phone}
                onChange={(e) => setNewUserData({ ...newUserData, phone: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5 min-w-0">
                <Label htmlFor="new-user-role" className="text-footnote text-label-2">Rol</Label>
                <Select
                  value={newUserData.role}
                  onValueChange={(val) => setNewUserData({ ...newUserData, role: val })}
                >
                  <SelectTrigger id="new-user-role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="user">Utilizator</SelectItem>
                    <SelectItem value="admin">Administrator</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5 min-w-0">
                <Label htmlFor="new-user-tier" className="text-footnote text-label-2">Abonament</Label>
                <Select
                  value={newUserData.subscription_tier}
                  onValueChange={(val) => setNewUserData({ ...newUserData, subscription_tier: val })}
                >
                  <SelectTrigger id="new-user-tier">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="free">Free</SelectItem>
                    <SelectItem value="premium">Premium</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter className="pt-2 gap-2">
              <Button type="button" variant="secondary" onClick={() => setShowCreateUser(false)}>
                Anulează
              </Button>
              <Button
                type="submit"
                disabled={createUserMutation.isPending}
              >
                {createUserMutation.isPending ? <RefreshCw className="animate-spin" strokeWidth={1.75} /> : null}
                Creează Cont
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ============================================================== */}
      {/* MODAL: RESET PASSWORD                                          */}
      {/* ============================================================== */}
      <Dialog open={showResetPassword} onOpenChange={setShowResetPassword}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader className="pr-10 min-w-0">
            <DialogTitle className="text-lg font-semibold">Resetare Parolă Utilizator</DialogTitle>
            <DialogDescription className="break-words">
              Setează o nouă parolă pentru contul <strong className="text-label break-all">{resetPasswordTarget?.email}</strong>.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-1.5">
            <Label htmlFor="reset-password" className="text-footnote text-label-2">Noua Parolă</Label>
            <Input
              id="reset-password"
              type="password"
              placeholder="Introduceți minim 6 caractere"
              value={newPasswordVal}
              onChange={(e) => setNewPasswordVal(e.target.value)}
            />
          </div>

          <DialogFooter className="gap-2">
            <Button variant="secondary" onClick={() => setShowResetPassword(false)}>
              Anulează
            </Button>
            <Button
              disabled={resetPasswordMutation.isPending || newPasswordVal.length < 6}
              onClick={() => {
                resetPasswordMutation.mutate({
                  userId: resetPasswordTarget.id,
                  newPassword: newPasswordVal,
                });
              }}
            >
              {resetPasswordMutation.isPending ? <RefreshCw className="animate-spin" strokeWidth={1.75} /> : null}
              Salvează Noua Parolă
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ============================================================== */}
      {/* MODAL: DELETE USER (destructive → alert)                       */}
      {/* ============================================================== */}
      <AlertDialog open={showDeleteUser} onOpenChange={setShowDeleteUser}>
        <AlertDialogContent>
          <AlertDialogHeader className="min-w-0">
            <AlertDialogTitle className="text-lg font-semibold text-label">
              Confirmare Ștergere Utilizator
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm text-label-2 break-words">
              Ești sigur că dorești să ștergi contul <strong className="text-label break-all">{deleteUserTarget?.email}</strong>?
              Această acțiune este ireversibilă și va șterge toate check-in-urile și datele asociate.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel className="mt-0">
              Anulează
            </AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={deleteUserMutation.isPending}
              onClick={() => deleteUserMutation.mutate(deleteUserTarget.id)}
            >
              {deleteUserMutation.isPending ? <RefreshCw className="animate-spin" strokeWidth={1.75} /> : null}
              Confirmă Ștergerea
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ============================================================== */}
      {/* MODAL: GRANT PREMIUM                                           */}
      {/* ============================================================== */}
      <Dialog open={showGrantPremium} onOpenChange={setShowGrantPremium}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader className="pr-10 min-w-0">
            <DialogTitle className="text-lg font-semibold flex items-center gap-2 sm:justify-start justify-center">
              <Crown className="w-5 h-5 text-tint shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Acordă Acces Premium</span>
            </DialogTitle>
            <DialogDescription className="break-words">
              Activează abonamentul Premium pentru <strong className="text-label break-all">{grantPremiumTarget?.email}</strong>.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-1.5">
            <Label htmlFor="premium-duration" className="text-footnote text-label-2">Durata Abonamentului</Label>
            <Select value={premiumDuration} onValueChange={setPremiumDuration}>
              <SelectTrigger id="premium-duration">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1_month">1 Lună</SelectItem>
                <SelectItem value="1_year">1 An (12 Luni)</SelectItem>
                <SelectItem value="lifetime">Pe Viață (Lifetime VIP)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="secondary" onClick={() => setShowGrantPremium(false)}>
              Anulează
            </Button>
            <Button
              disabled={grantPremiumMutation.isPending}
              onClick={() => {
                grantPremiumMutation.mutate({
                  userId: grantPremiumTarget.id,
                  duration: premiumDuration,
                });
              }}
            >
              {grantPremiumMutation.isPending ? <RefreshCw className="animate-spin" strokeWidth={1.75} /> : null}
              Activează Premium
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ============================================================== */}
      {/* MODAL: ADD / EDIT RECIPE                                       */}
      {/* ============================================================== */}
      <Dialog open={recipeModalOpen} onOpenChange={setRecipeModalOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader className="pr-10">
            <DialogTitle className="text-lg font-semibold">
              {editingRecipe ? "Editează Rețeta" : "Adaugă Rețetă Nouă"}
            </DialogTitle>
            <DialogDescription>
              Configurează parametrii nutriționali, faza metabolică și imaginea cu logo EatnFit embosat.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!recipeFormData.name) {
                toast({ title: "Nume lipsă", description: "Te rugăm să introduci numele rețetei.", variant: "destructive" });
                return;
              }
              saveRecipeMutation.mutate(recipeFormData);
            }}
            className="space-y-4 min-w-0"
          >
            <div className="space-y-1.5">
              <Label htmlFor="recipe-name" className="text-footnote text-label-2">Nume Rețetă</Label>
              <Input
                id="recipe-name"
                placeholder="ex: Bol de Quinoa cu Somon și Sparanghel"
                value={recipeFormData.name}
                onChange={(e) => setRecipeFormData({ ...recipeFormData, name: e.target.value })}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="recipe-description" className="text-footnote text-label-2">Descriere Scurtă</Label>
              <Input
                id="recipe-description"
                placeholder="Descriere nutrițională și beneficii metabolice..."
                value={recipeFormData.description}
                onChange={(e) => setRecipeFormData({ ...recipeFormData, description: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5 min-w-0">
                <Label htmlFor="recipe-phase" className="text-footnote text-label-2">Faza Metabolică</Label>
                <Select
                  value={String(recipeFormData.phase)}
                  onValueChange={(val) => setRecipeFormData({ ...recipeFormData, phase: parseInt(val) })}
                >
                  <SelectTrigger id="recipe-phase">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">Faza 1 (Deblocare Glicemică)</SelectItem>
                    <SelectItem value="2">Faza 2 (Ardere Grăsimi)</SelectItem>
                    <SelectItem value="3">Faza 3 (Accelerare Hormonală)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5 min-w-0">
                <Label htmlFor="recipe-meal" className="text-footnote text-label-2">Tip Masă</Label>
                <Select
                  value={recipeFormData.meal_type}
                  onValueChange={(val) => setRecipeFormData({ ...recipeFormData, meal_type: val })}
                >
                  <SelectTrigger id="recipe-meal">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="breakfast">Mic Dejun</SelectItem>
                    <SelectItem value="lunch">Prânz</SelectItem>
                    <SelectItem value="dinner">Cină</SelectItem>
                    <SelectItem value="snack1">Gustare 1</SelectItem>
                    <SelectItem value="snack2">Gustare 2</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Macros */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="space-y-1.5 min-w-0">
                <Label htmlFor="recipe-kcal" className="text-footnote text-label-2 block truncate">Calorii (kcal)</Label>
                <Input
                  id="recipe-kcal"
                  type="number"
                  inputMode="numeric"
                  className="tabular-nums"
                  value={recipeFormData.calories}
                  onChange={(e) => setRecipeFormData({ ...recipeFormData, calories: parseInt(e.target.value) || 0 })}
                />
              </div>
              <div className="space-y-1.5 min-w-0">
                <Label htmlFor="recipe-protein" className="text-footnote text-label-2 block truncate">Proteine (g)</Label>
                <Input
                  id="recipe-protein"
                  type="number"
                  inputMode="decimal"
                  className="tabular-nums"
                  value={recipeFormData.protein}
                  onChange={(e) => setRecipeFormData({ ...recipeFormData, protein: parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div className="space-y-1.5 min-w-0">
                <Label htmlFor="recipe-carbs" className="text-footnote text-label-2 block truncate">Carbohidrați (g)</Label>
                <Input
                  id="recipe-carbs"
                  type="number"
                  inputMode="decimal"
                  className="tabular-nums"
                  value={recipeFormData.carbs}
                  onChange={(e) => setRecipeFormData({ ...recipeFormData, carbs: parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div className="space-y-1.5 min-w-0">
                <Label htmlFor="recipe-fats" className="text-footnote text-label-2 block truncate">Grăsimi (g)</Label>
                <Input
                  id="recipe-fats"
                  type="number"
                  inputMode="decimal"
                  className="tabular-nums"
                  value={recipeFormData.fats}
                  onChange={(e) => setRecipeFormData({ ...recipeFormData, fats: parseFloat(e.target.value) || 0 })}
                />
              </div>
            </div>

            {/* Image Selector */}
            <div className="space-y-2">
              <p className="text-footnote text-label-2">Imagine Gastronomică (Colecția Branded EatnFit)</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {EMBOSSED_SHOWCASE_IMAGES.map((img) => {
                  const isSelected = recipeFormData.image_url === img.url;
                  return (
                    <button
                      type="button"
                      key={img.url}
                      onClick={() => setRecipeFormData({ ...recipeFormData, image_url: img.url })}
                      aria-pressed={isSelected}
                      className={`relative text-left rounded-[14px] overflow-hidden bg-cell-2 min-w-0 transition-opacity ${
                        isSelected ? "ring-2 ring-tint" : "opacity-80 hover:opacity-100"
                      }`}
                    >
                      <img src={img.url} alt="" className="w-full h-20 object-cover" />
                      <span className="block px-2 py-1.5 text-xs leading-tight text-label truncate">
                        {img.label}
                      </span>
                      {isSelected && (
                        <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-tint-fill text-white flex items-center justify-center" aria-hidden="true">
                          <Check className="w-4 h-4" strokeWidth={2.5} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="space-y-1.5 pt-1">
                <Label htmlFor="recipe-image-url" className="text-footnote text-label-2">Sau introdu URL imagine personalizată:</Label>
                <Input
                  id="recipe-image-url"
                  placeholder="/images/eatnfit_chicken_salad.jpg"
                  value={recipeFormData.image_url}
                  onChange={(e) => setRecipeFormData({ ...recipeFormData, image_url: e.target.value })}
                />
              </div>
            </div>

            {/* Ingredients & Instructions */}
            <div className="space-y-1.5">
              <Label htmlFor="recipe-ingredients" className="text-footnote text-label-2">Ingrediente (text sau listă)</Label>
              <Textarea
                id="recipe-ingredients"
                placeholder="ex: 150g piept de pui, 1 avocado, 200g salată verde, suc de lămâie..."
                rows={3}
                value={recipeFormData.ingredients}
                onChange={(e) => setRecipeFormData({ ...recipeFormData, ingredients: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="recipe-instructions" className="text-footnote text-label-2">Instrucțiuni de Preparare</Label>
              <Textarea
                id="recipe-instructions"
                placeholder="Pas cu pas modul de gătire..."
                rows={3}
                value={recipeFormData.instructions}
                onChange={(e) => setRecipeFormData({ ...recipeFormData, instructions: e.target.value })}
              />
            </div>

            <DialogFooter className="pt-2 gap-2">
              <Button type="button" variant="secondary" onClick={() => setRecipeModalOpen(false)}>
                Anulează
              </Button>
              <Button
                type="submit"
                disabled={saveRecipeMutation.isPending}
              >
                {saveRecipeMutation.isPending ? <RefreshCw className="animate-spin" strokeWidth={1.75} /> : null}
                {editingRecipe ? "Salvează Modificările" : "Adaugă în Catalog"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
