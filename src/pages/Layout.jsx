

import React from "react";
import { Link, useLocation, Outlet, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Home, Calendar, TrendingDown, BookOpen, User, LogOut, Users, MessageCircle, HelpCircle, Shield, Settings, ChefHat, Utensils, CalendarDays, Weight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import localApi from "@/api/localClient";
import { LanguageProvider, useLanguage } from "../components/LanguageContext";
import { ThemeProvider, useTheme } from "../components/ThemeContext";
import LanguageSelector from "../components/LanguageSelector";
import ThemeSelector from "../components/ThemeSelector";
import AIFoodAssistant from "../components/AIFoodAssistant";
import NotificationBell from "../components/NotificationBell";
import { differenceInDays } from "date-fns";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";

// Component intern care folosește useSidebar - TREBUIE să fie sub SidebarProvider
function SidebarNav({ user, t, language, theme, handleLogout }) {
  const { setOpenMobile } = useSidebar();
  const location = useLocation();

  const handleNavClick = () => {
    // Închide sidebar-ul pe mobile după click
    setOpenMobile(false);
  };

  const items = [
    { page: "DailyPlan", icon: Utensils, label: t('dailyPlan') },
    { page: "Calendar", icon: CalendarDays, label: language === 'ro' ? 'Calendar 28 zile' : 'Calendar 28 days' },
    { page: "Dashboard", icon: Home, label: t('dashboard') },
    { page: "WeightTracking", icon: Weight, label: t('weightTracking') },
    { page: "Recipes", icon: BookOpen, label: t('recipes') },
    { page: "MyRecipes", icon: ChefHat, label: language === 'ro' ? 'Rețetele Mele' : 'My Recipes' },
    { page: "Friends", icon: Users, label: language === 'ro' ? 'Prieteni' : 'Friends' },
    { page: "Profile", icon: User, label: t('profile') },
    { page: "Settings", icon: Settings, label: language === 'ro' ? 'Setări Alimentare' : 'Dietary Settings' },
    ...(user?.role === 'admin' ? [{ page: "Admin", icon: Shield, label: t('admin') }] : []),
    { page: "Support", icon: HelpCircle, label: t('support') },
  ];

  return (
    <Sidebar className="border-r border-separator">
      <div className="h-14 flex items-center px-4 flex-shrink-0 pt-[env(safe-area-inset-top)] box-content">
        <Link to={createPageUrl("DailyPlan")} className="flex items-center min-h-11" aria-label="EatnFit">
          <img
            src={theme === 'dark' ? '/logodark.png' : '/logolight.png'}
            alt="EatnFit"
            className="h-7 w-auto object-contain"
          />
        </Link>
      </div>

      <SidebarContent className="px-2 py-2">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu className="gap-0.5">
              {items.map(({ page, icon: Icon, label }) => (
                <SidebarMenuItem key={page}>
                  <SidebarMenuButton asChild isActive={location.pathname === createPageUrl(page)}>
                    <Link
                      to={createPageUrl(page)}
                      onClick={handleNavClick}
                      aria-current={location.pathname === createPageUrl(page) ? 'page' : undefined}
                    >
                      <Icon className="w-[22px] h-[22px] text-tint" strokeWidth={1.75} />
                      <span>{label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-separator p-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        {user && (
          <div className="flex items-center gap-3 px-1 mb-2 min-w-0">
            {user.profile_picture ? (
              <img
                src={user.profile_picture}
                alt={user.first_name || 'User'}
                className="w-10 h-10 rounded-full object-cover"
              />
            ) : (
              <div className="w-10 h-10 bg-fill-2 rounded-full flex items-center justify-center" aria-hidden="true">
                <span className="text-label font-semibold text-sm">
                  {user.first_name?.[0]?.toUpperCase() || user.last_name?.[0]?.toUpperCase() || 'U'}
                </span>
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <p className="font-semibold text-label text-sm truncate">
                  {user.first_name && user.last_name ? `${user.first_name} ${user.last_name}` : (user.name || 'User')}
                </p>
                <Badge className="bg-fill text-label-2 hover:bg-fill text-[11px] px-1.5 py-0 font-semibold shrink-0">
                  {user.subscription_plan === 'free' ? 'FREE' : 'PRO'}
                </Badge>
              </div>
              <p className="text-footnote text-label-2 truncate">{user.email}</p>
            </div>
          </div>
        )}
        <div className="flex items-center justify-between gap-3 px-1 min-h-11">
          <span className="text-sm text-label-2">{language === 'ro' ? 'Aspect' : 'Appearance'}</span>
          <ThemeSelector />
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 min-h-11 text-base text-sys-red hover:bg-fill rounded-[10px] transition-colors"
        >
          <LogOut className="w-5 h-5" strokeWidth={1.75} />
          <span>{t('logout')}</span>
        </button>
      </SidebarFooter>
    </Sidebar>
  );
}

function LayoutContent() {
  const { t, language } = useLanguage();
  const { theme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = React.useState(null);

  React.useEffect(() => {
    // Verificăm dacă user-ul e autentificat
    localApi.auth.me()
      .then(userData => {
        setUser(userData);
        console.log('User autentificat:', userData.email);
      })
      .catch(error => {
        console.log('User NEAUTENTIFICAT - redirectare la login');
        setUser(null);
        // Redirectare la pagina de login
        navigate('/');
      });
  }, [navigate]);

  const hasActiveProgram = !!user?.start_date && user?.program_status !== 'abandoned';
  
  const getProgramDaysPassed = () => {
    if (!hasActiveProgram) return 0;
    const startDate = new Date(user.start_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return differenceInDays(today, startDate) + 1;
  };

  const programDaysPassed = getProgramDaysPassed();
  const isProgramExpired = hasActiveProgram && programDaysPassed > 28;
  const currentDay = Math.min(Math.max(programDaysPassed, 1), 28);

  const baseNavigationItems = [
    {
      title: t('home'),
      url: createPageUrl("Dashboard"),
      icon: Home,
    },
    {
      title: t('dailyPlan'),
      url: createPageUrl("DailyPlan"),
      icon: Calendar,
    },
    {
      title: t('progress'),
      url: createPageUrl("Progress"),
      icon: TrendingDown,
    },
    {
      title: t('weight'),
      url: createPageUrl("WeightTracking"),
      icon: TrendingDown,
    },
    {
      title: t('recipes'),
      url: createPageUrl("Recipes"),
      icon: BookOpen,
    },
    {
      title: language === 'ro' ? 'Recomandări' : 'Recommendations',
      url: createPageUrl("Recommendations"),
      icon: BookOpen,
    },
    {
      title: t('friends'),
      url: createPageUrl("Friends"),
      icon: Users,
    },
    {
      title: t('messages'),
      url: createPageUrl("Messages"),
      icon: MessageCircle,
    },
    {
      title: t('support'),
      url: createPageUrl("Support"),
      icon: HelpCircle,
    },
    {
      title: t('profile'),
      url: createPageUrl("Profile"),
      icon: User,
    },
  ];

  const navigationItems = user?.role === 'admin'
    ? [
        ...baseNavigationItems,
        {
          title: t('admin'),
          url: createPageUrl("Admin"),
          icon: Shield,
        }
      ]
    : baseNavigationItems;

  const handleLogout = () => {
    console.log('LOGOUT - Șterg toate datele...');
    
    // Logout folosind API-ul local
    localApi.auth.logout();
    
    // Șterge TOATE credențialele salvate
    localStorage.removeItem('remembered_email');
    localStorage.removeItem('remembered_password');
    localStorage.removeItem('remember_me');
    localStorage.removeItem('auth_token');
    localStorage.removeItem('current_user');
    localStorage.clear(); // Pentru siguranță, șterge tot!
    
    console.log('Date șterse! Redirectare la login...');
    
    // Redirectare FORȚATĂ cu page reload complet
    window.location.href = '/';
  };

  const tabs = [
    { page: "DailyPlan", icon: Utensils, label: language === 'ro' ? 'Plan' : 'Today' },
    { page: "Calendar", icon: CalendarDays, label: language === 'ro' ? '28 zile' : '28 days' },
    { page: "Recipes", icon: BookOpen, label: language === 'ro' ? 'Rețete' : 'Recipes' },
    { page: "WeightTracking", icon: Weight, label: language === 'ro' ? 'Greutate' : 'Weight' },
    user?.role === 'admin'
      ? { page: "Admin", icon: Shield, label: 'Admin' }
      : { page: "Profile", icon: User, label: language === 'ro' ? 'Profil' : 'Profile' },
  ];

  const programStatus = user?.program_status === 'abandoned'
    ? (language === 'ro' ? 'Fără program activ' : 'No active program')
    : isProgramExpired
      ? (language === 'ro' ? 'Program încheiat' : 'Program ended')
      : null;

  const dayProgress = hasActiveProgram && !programStatus && (
    <div className="flex flex-col items-center gap-1 w-full max-w-[160px] min-w-0" aria-label={`${language === 'ro' ? 'Ziua' : 'Day'} ${currentDay} / 28`}>
      <span className="text-footnote font-semibold text-label leading-none">
        {language === 'ro' ? 'Ziua' : 'Day'} {currentDay} <span className="text-label-2 font-normal">/ 28</span>
      </span>
      <div className="h-1 w-full bg-fill-2 rounded-full overflow-hidden" role="progressbar" aria-valuemin={1} aria-valuemax={28} aria-valuenow={currentDay}>
        <div className="h-full rounded-full bg-tint transition-[width] duration-500" style={{ width: `${(currentDay / 28) * 100}%` }} />
      </div>
    </div>
  );

  const statusPill = programStatus && (
    <span className="text-footnote font-medium px-2.5 py-1 rounded-full bg-fill text-label-2 truncate min-w-0">
      {programStatus}
    </span>
  );

  return (
    <SidebarProvider>
      <style>{`
        .dark .recharts-cartesian-grid line { stroke: rgba(255, 255, 255, 0.08); }
        .dark .recharts-text { fill: #98989f; }
      `}</style>

      <div className="min-h-screen flex w-full max-w-full overflow-x-hidden bg-grouped">
        <SidebarNav
          user={user}
          t={t}
          language={language}
          theme={theme}
          handleLogout={handleLogout}
        />

        <main className="flex-1 flex flex-col relative max-w-full min-w-0 overflow-x-hidden">
          {/* NAV BAR (chrome: translucent material only here and in the tab bar) */}
          <header className="ios-chrome sticky top-0 z-30 border-b border-separator/60 pt-[env(safe-area-inset-top)]">
            <div className="h-[52px] px-2 md:px-6 lg:px-8 grid grid-cols-[auto_1fr_auto] items-center gap-2">
              <div className="flex items-center gap-1 min-w-0">
                <SidebarTrigger
                  className="md:hidden w-11 h-11 rounded-full text-tint-text hover:bg-fill flex items-center justify-center [&_svg]:size-[22px]"
                  aria-label={language === 'ro' ? 'Meniu' : 'Menu'}
                />
                {user && (
                  <Link
                    to={createPageUrl("Profile")}
                    className="flex items-center gap-2 min-h-11 min-w-11 rounded-full min-w-0"
                    aria-label={t('profile')}
                  >
                    {user.profile_picture ? (
                      <img
                        src={user.profile_picture}
                        alt=""
                        className="w-8 h-8 rounded-full object-cover"
                      />
                    ) : (
                      <span className="w-8 h-8 bg-fill-2 rounded-full flex items-center justify-center text-label font-semibold text-footnote" aria-hidden="true">
                        {user.first_name?.[0]?.toUpperCase() || user.full_name?.[0]?.toUpperCase() || 'U'}
                      </span>
                    )}
                    <span className="hidden md:block font-semibold text-label text-base truncate">
                      {user.first_name && user.last_name ? `${user.first_name} ${user.last_name}` : user.full_name || user.email}
                    </span>
                  </Link>
                )}
              </div>

              <div className="flex justify-center min-w-0">
                {statusPill || dayProgress}
              </div>

              <div className="flex items-center justify-end">
                <NotificationBell />
              </div>
            </div>
          </header>

          {/* CONTENT – leaves room for the tab bar and the home indicator */}
          <div className="flex-1 overflow-auto max-w-full min-w-0 pb-[calc(76px+env(safe-area-inset-bottom))] md:pb-8">
            <Outlet />
          </div>

          {/* TAB BAR (mobile) – HIG: 5 tabs, navigation only, distinct icons, 11pt labels */}
          <nav
            className="md:hidden fixed bottom-0 inset-x-0 z-40 ios-chrome border-t border-separator/60 pb-[env(safe-area-inset-bottom)]"
            aria-label={language === 'ro' ? 'Navigare principală' : 'Main navigation'}
          >
            <ul className="flex items-stretch justify-around h-[52px] px-1">
              {tabs.map(({ page, icon: Icon, label }) => {
                const active = location.pathname === createPageUrl(page);
                return (
                  <li key={page} className="flex-1 min-w-0">
                    <Link
                      to={createPageUrl(page)}
                      aria-current={active ? 'page' : undefined}
                      className={`h-full min-h-11 flex flex-col items-center justify-center gap-0.5 ${active ? 'text-tint-text' : 'text-label-2'}`}
                    >
                      <Icon className="w-6 h-6" strokeWidth={active ? 2.25 : 1.75} aria-hidden="true" />
                      <span className={`text-[11px] leading-[13px] truncate max-w-full px-0.5 ${active ? 'font-semibold' : 'font-medium'}`}>
                        {label}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <AIFoodAssistant />
        </main>
      </div>
    </SidebarProvider>
  );
}

export default function Layout() {
  return <LayoutContent />;
}

