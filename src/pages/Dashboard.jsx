
import React, { useState, useEffect } from "react";
import api from "@/api/apiAdapter";
const localApi = api; // Compatibilitate
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  Apple,
  Flame,
  Droplets,
  TrendingUp,
  Award,
  Calendar,
  ChevronRight,
  Target,
  Activity,
  Heart,
  UtensilsCrossed,
  Dumbbell,
  Loader2,
  Sparkles,
  Check
} from "lucide-react";
import { format, differenceInDays, subDays } from "date-fns";
import { ro, enUS } from "date-fns/locale";
import { Progress } from "@/components/ui/progress";
import { useLanguage } from "../components/LanguageContext";
import { getPhaseInfo, getCurrentPhase } from "../utils/phaseUtils";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function Dashboard() {
  const { t, language } = useLanguage();
  const [user, setUser] = useState(null);
  const navigate = useNavigate();
  const [expandedChart, setExpandedChart] = useState(null); // 'calories' | 'meals' | 'balance' | null

  const { data: weightEntries = [] } = useQuery({
    queryKey: ['weightEntries'],
    queryFn: () => localApi.weight.list(),
  });

  const { data: checkIns = [] } = useQuery({
    queryKey: ['allCheckIns'],
    queryFn: () => localApi.checkins.list(),
    staleTime: 0, // NU cache - refresh imediat după orice modificare
    refetchOnMount: 'always', // Refetch mereu când componenta se montează
    refetchOnWindowFocus: true, // Refetch când window-ul devine focus
  });

  useEffect(() => {
    localApi.auth.me().then(userData => {
      setUser(userData);
      // Adminii nu sunt redirecționați la onboarding niciodată
      if (userData.role === 'admin') {
        return;
      }
      if ((!userData.start_date && userData.program_status !== 'abandoned') || !userData.current_weight || !userData.target_weight) {
        navigate(createPageUrl("Onboarding"));
      }
    }).catch(() => {});
  }, [navigate]);

  const calculateTDEE = () => {
    if (!user?.current_weight || !user?.height || !user?.age || !user?.gender) return 0;

    let bmr;
    if (user.gender === 'male') {
      bmr = 10 * user.current_weight + 6.25 * user.height - 5 * user.age + 5;
    } else {
      bmr = 10 * user.current_weight + 6.25 * user.height - 5 * user.age - 161;
    }

    const activityMultipliers = {
      sedentary: 1.2,
      light: 1.375,
      moderate: 1.55,
      active: 1.725,
      very_active: 1.9
    };

    const multiplier = activityMultipliers[user.activity_level || 'moderate'];
    return Math.round(bmr * multiplier);
  };

  const getCurrentDay = () => {
    if (!user?.start_date) return 1;
    const startDate = new Date(user.start_date);
    const today = new Date();
    const daysPassed = differenceInDays(today, startDate) + 1;
    return Math.min(Math.max(daysPassed, 1), 28);
  };

  // Using centralized getCurrentPhase from utils

  const currentDay = getCurrentDay();
  const currentPhase = getCurrentPhase(currentDay);
  const latestWeight = weightEntries[0];
  const weightLost = user?.current_weight && latestWeight?.weight 
    ? (parseFloat(user.current_weight) - parseFloat(latestWeight.weight)).toFixed(1)
    : 0;

  // FIXAT: Comparație de date cu conversie la timezone local
  const today = new Date();
  const todayDateStr = format(today, 'yyyy-MM-dd');
  
  const todayCheckIn = checkIns.find(c => {
    if (!c.date) return false;
    
    // PostgreSQL returnează date ca ISO string în UTC (ex: "2025-11-04T22:00:00.000Z")
    // Convertim la timezone local pentru comparație corectă
    const checkInDate = new Date(c.date);
    const checkInDateStr = format(checkInDate, 'yyyy-MM-dd');
    
    console.log('DASHBOARD DATE COMPARE:', {
      today: todayDateStr,
      checkInDate: c.date,
      checkInLocal: checkInDateStr,
      match: checkInDateStr === todayDateStr
    });
    
    return checkInDateStr === todayDateStr;
  });

  const checkIn = todayCheckIn;
  
  console.log('DASHBOARD DATA:', {
    totalCheckIns: checkIns.length,
    todayCheckIn: todayCheckIn ? 'FOUND' : 'NOT FOUND',
    todayDate: todayDateStr,
    checkInData: todayCheckIn
  });

  // DEBUG: Log data pentru a vedea de ce arată zero
  console.log('DASHBOARD DEBUG:', {
    totalCheckIns: checkIns.length,
    todayDate: todayDateStr,
    todayCheckIn: todayCheckIn,
    checkInsFirst3: checkIns.slice(0, 3).map(c => ({
      date_raw: c.date,
      date_substring: c.date?.substring(0, 10),
      total_calories: c.total_calories
    })),
  });

  const completedMeals = todayCheckIn 
    ? [
        todayCheckIn.breakfast_completed,
        todayCheckIn.snack1_completed,
        todayCheckIn.lunch_completed,
        todayCheckIn.snack2_completed,
        todayCheckIn.dinner_completed
      ].filter(Boolean).length
    : 0;
  
  console.log('MESE COMPLETATE DASHBOARD:', {
    breakfast: todayCheckIn?.breakfast_completed,
    snack1: todayCheckIn?.snack1_completed,
    lunch: todayCheckIn?.lunch_completed,
    snack2: todayCheckIn?.snack2_completed,
    dinner: todayCheckIn?.dinner_completed,
    total: completedMeals
  });

  const caloriesConsumed = todayCheckIn?.total_calories || 0;
  const caloriesBurned = todayCheckIn?.exercise_calories_burned || 0;
  
  console.log('CALORII DASHBOARD:', {
    total_calories: todayCheckIn?.total_calories,
    exercise_calories_burned: todayCheckIn?.exercise_calories_burned,
    water_glasses: todayCheckIn?.water_glasses,
    caloriesConsumed,
    caloriesBurned
  });
  const netCalories = caloriesConsumed - caloriesBurned;
  const tdee = calculateTDEE();
  const caloriesRemaining = tdee - netCalories;

  const buildPhaseInfo = (phaseNumber, overrides) => {
    const info = getPhaseInfo(phaseNumber, language);

    const localizedName =
      (info?.name && typeof info.name === 'object' && info.name[language]) || info?.name || '';

    const localizedDescription =
      (info?.description && typeof info.description === 'object' && info.description[language]) ||
      info?.description ||
      '';

    const localizedGuidelines = Array.isArray(info?.guidelines?.[language])
      ? info.guidelines[language]
      : Array.isArray(info?.guidelines)
        ? info.guidelines
        : [];

    const allowedFoods = info?.allowedFoods || {};
    const allowedForLanguage =
      (allowedFoods && typeof allowedFoods[language] === 'object' && allowedFoods[language]) || allowedFoods || {};

    return {
      ...info,
      ...overrides,
      name: localizedName,
      description: localizedDescription,
      guidelines: localizedGuidelines,
      allowedFoods: {
        yes: Array.isArray(allowedForLanguage?.yes) ? allowedForLanguage.yes : [],
        no: Array.isArray(allowedForLanguage?.no) ? allowedForLanguage.no : []
      }
    };
  };

  // Use centralized phase info with localized strings
  const phaseInfo = {
    1: buildPhaseInfo(1, {
      color: "bg-sys-orange",
      bgColor: "bg-fill",
      textColor: "text-sys-orange"
    }),
    2: buildPhaseInfo(2, {
      color: "bg-tint",
      bgColor: "bg-fill",
      textColor: "text-tint-text"
    }),
    3: buildPhaseInfo(3, {
      color: "bg-sys-purple",
      bgColor: "bg-fill",
      textColor: "text-sys-purple"
    })
  };

  const phase = phaseInfo[currentPhase] || phaseInfo[1];
  const getPhaseDisplay = (phaseNumber) => phaseInfo[phaseNumber] || phaseInfo[1];

  const last7Days = Array.from({length: 7}, (_, i) => {
    const date = subDays(new Date(), 6 - i);
    const dateStr = format(date, 'yyyy-MM-dd');
    
    // FIXAT: Comparație consistentă de date (convert PostgreSQL ISO la yyyy-MM-dd)
    const checkIn = checkIns.find(c => {
      if (!c.date) return false;
      const checkInDateStr = format(new Date(c.date), 'yyyy-MM-dd');
      return checkInDateStr === dateStr;
    });
    
    return {
      date: format(date, 'MMM dd', { locale: language === 'ro' ? ro : enUS }),
      calories: checkIn?.total_calories || 0,
      caloriesBurned: checkIn?.exercise_calories_burned || 0,
      water: checkIn?.water_intake || 0,
      meals: [
        checkIn?.breakfast_completed,
        checkIn?.snack1_completed,
        checkIn?.lunch_completed,
        checkIn?.snack2_completed,
        checkIn?.dinner_completed
      ].filter(Boolean).length
    };
  });

  const weightChartData = weightEntries
    .slice(0, 14)
    .reverse()
    .map(entry => ({
      date: format(new Date(entry.date), 'MMM dd', { locale: language === 'ro' ? ro : enUS }),
      weight: entry.weight
    }));

  const chartTick = { fontSize: 12, fill: 'var(--label-2)' };
  const chartTooltipStyle = {
    backgroundColor: 'var(--cell)',
    border: 'none',
    borderRadius: '12px',
    boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
    fontSize: '13px',
    color: 'var(--label)'
  };

  if (!user) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-grouped px-4">
        <div className="text-center" role="status" aria-live="polite">
          <Loader2 className="w-8 h-8 text-tint animate-spin mx-auto mb-4" strokeWidth={1.75} />
          <h1 className="text-lg font-semibold text-label mb-1">
            Se încarcă...
          </h1>
          <p className="text-sm text-label-2">
            Verificăm datele tale...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-grouped max-w-full overflow-x-hidden">
      <div className="max-w-5xl w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* HEADER */}
        <header className="flex items-center gap-4 min-w-0">
          {user?.profile_picture ? (
            <img
              src={user.profile_picture}
              alt={user.full_name || 'User'}
              className="w-14 h-14 rounded-full object-cover shrink-0"
            />
          ) : (
            <div className="w-14 h-14 bg-tint-soft rounded-full flex items-center justify-center shrink-0" aria-hidden="true">
              <span className="text-xl font-semibold text-tint-text">
                {user?.full_name?.[0]?.toUpperCase() || 'U'}
              </span>
            </div>
          )}
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold text-label break-words">
              {t('welcomeBack')}, {user?.first_name || user?.full_name?.split(' ')[0] || user?.name || 'User'}
            </h1>
            <p className="text-sm text-label-2">
              {t('dayOfProgram')} {currentDay} {t('of28Days')}
            </p>
          </div>
        </header>

        {/* PROGRESS + KG LOST */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-cell rounded-[22px] p-4 min-w-0">
            <div className="text-footnote text-label-2 truncate">{t('progress')}</div>
            <div className="text-2xl font-bold text-label mt-0.5">{Math.round((currentDay / 28) * 100)}%</div>
            <Progress value={(currentDay / 28) * 100} className="mt-3" aria-label={t('progress')} />
          </div>
          <div className="bg-cell rounded-[22px] p-4 min-w-0">
            <div className="text-footnote text-label-2 truncate">{t('kgLost')}</div>
            <div className="text-2xl font-bold text-label mt-0.5 truncate">{weightLost} {t('kg')}</div>
          </div>
        </div>

        {/* TODAY STATS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Calories */}
          <Card className="p-4 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="metric-icon-bubble">
                <Flame className="w-5 h-5" strokeWidth={1.75} />
              </div>
              <div className="text-footnote font-semibold px-2.5 py-1 rounded-full bg-fill text-label-2 truncate min-w-0">
                {caloriesRemaining > 0 ? `+${caloriesRemaining}` : Math.abs(caloriesRemaining)}
              </div>
            </div>
            <div className="text-2xl font-bold text-label">{netCalories}</div>
            <div className="text-sm text-label-2">
              {language === 'ro' ? 'Calorii nete' : 'Net calories'}
            </div>
            <div className="mt-3 space-y-1.5 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-label-2 truncate min-w-0">{language === 'ro' ? 'Consumate' : 'Consumed'}</span>
                <span className="font-semibold text-label">{caloriesConsumed}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-label-2 truncate min-w-0">{language === 'ro' ? 'Arse' : 'Burned'}</span>
                <span className="font-semibold text-label">{caloriesBurned}</span>
              </div>
              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-separator">
                <span className="text-label-2 truncate min-w-0">{language === 'ro' ? 'Țintă' : 'Target'}</span>
                <span className="font-semibold text-label">{tdee}</span>
              </div>
            </div>
            <div className="text-footnote text-label-2 mt-3">
              {caloriesRemaining > 0
                ? (language === 'ro' ? `${caloriesRemaining} cal mai rămân` : `${caloriesRemaining} cal to go`)
                : (language === 'ro' ? `${Math.abs(caloriesRemaining)} cal peste limită` : `${Math.abs(caloriesRemaining)} cal over`)
              }
            </div>
          </Card>

          {/* Meals */}
          <Card className="p-4 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="metric-icon-bubble">
                <UtensilsCrossed className="w-5 h-5" strokeWidth={1.75} />
              </div>
              <div className="text-footnote font-semibold px-2.5 py-1 rounded-full bg-fill text-label-2">
                {Math.round((completedMeals / 5) * 100)}%
              </div>
            </div>
            <div className="text-2xl font-bold text-label">{completedMeals}/5</div>
            <div className="text-sm text-label-2">
              {language === 'ro' ? 'Mese completate' : 'Meals completed'}
            </div>
            <div className="flex gap-1.5 mt-3" aria-hidden="true">
              {[...Array(5)].map((_, i) => (
                <div
                  key={i}
                  className={`flex-1 h-1.5 rounded-full transition-colors duration-300 ${
                    i < completedMeals ? 'bg-tint' : 'bg-fill-2'
                  }`}
                />
              ))}
            </div>
            <div className="text-footnote text-label-2 mt-3 break-words">
              {language === 'ro' ? 'Următoarea masă: ' : 'Next meal: '}
              <span className="font-semibold text-label">
                {!checkIn?.breakfast_completed ? t('breakfast') :
                 !checkIn?.snack1_completed ? t('snack1') :
                 !checkIn?.lunch_completed ? t('lunch') :
                 !checkIn?.snack2_completed ? t('snack2') :
                 !checkIn?.dinner_completed ? t('dinner') :
                 (language === 'ro' ? 'Toate completate!' : 'All done!')}
              </span>
            </div>
          </Card>

          {/* Water */}
          <Card className="p-4 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="metric-icon-bubble">
                <Droplets className="w-5 h-5" strokeWidth={1.75} />
              </div>
              <div className="text-footnote font-semibold px-2.5 py-1 rounded-full bg-fill text-label-2">
                {todayCheckIn?.water_intake || 0}/8
              </div>
            </div>
            <div className="text-2xl font-bold text-label">
              {todayCheckIn?.water_intake || 0}
            </div>
            <div className="text-sm text-label-2">
              {language === 'ro' ? 'Pahare de apă' : 'Glasses of water'}
            </div>
            <div className="grid grid-cols-8 gap-1 mt-3" aria-hidden="true">
              {[...Array(8)].map((_, i) => (
                <div
                  key={i}
                  className={`h-5 rounded-[6px] transition-colors duration-300 ${
                    i < (todayCheckIn?.water_intake || 0) ? 'bg-tint' : 'bg-fill-2'
                  }`}
                />
              ))}
            </div>
            <div className="text-footnote text-label-2 mt-3 flex items-center gap-1">
              {(todayCheckIn?.water_intake || 0) >= 8 ? (
                <span className="flex items-center gap-1 text-tint-text font-semibold">
                  <Sparkles className="w-4 h-4" strokeWidth={1.75} />
                  {language === 'ro' ? 'Obiectiv atins!' : 'Goal reached!'}
                </span>
              ) : (
                <span>{`${8 - (todayCheckIn?.water_intake || 0)} ${language === 'ro' ? 'mai rămân' : 'more to go'}`}</span>
              )}
            </div>
          </Card>

          {/* Exercise */}
          <Card className="p-4 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="metric-icon-bubble">
                <Dumbbell className="w-5 h-5" strokeWidth={1.75} />
              </div>
              <div className={`w-7 h-7 rounded-full flex items-center justify-center ${
                checkIn?.exercise_completed ? 'bg-tint-soft text-tint' : 'bg-fill text-label-3'
              }`}>
                {checkIn?.exercise_completed ? <Check className="w-4 h-4" strokeWidth={2} /> : <span className="w-2.5 h-2.5 rounded-full border-[1.5px] border-current" />}
              </div>
            </div>
            {checkIn?.exercise_completed ? (
              <>
                <div className="text-2xl font-bold text-label">
                  {checkIn.exercise_duration || 0}
                </div>
                <div className="text-sm text-label-2">
                  {language === 'ro' ? 'Minute active' : 'Active minutes'}
                </div>
                <div className="flex items-stretch gap-2 mt-3">
                  <div className="flex-1 min-w-0 bg-fill rounded-[10px] px-3 py-2">
                    <div className="text-xs text-label-2">{language === 'ro' ? 'Tip' : 'Type'}</div>
                    <div className="text-sm font-semibold text-label capitalize truncate">
                      {checkIn.exercise_type?.replace('_', ' ') || 'workout'}
                    </div>
                  </div>
                  <div className="bg-fill rounded-[10px] px-3 py-2 flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-tint" strokeWidth={1.75} />
                    <div>
                      <div className="text-xs text-label-2">kcal</div>
                      <div className="text-sm font-semibold text-label">
                        {checkIn.exercise_calories_burned || 0}
                      </div>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="text-2xl font-bold text-label-2">--</div>
                <div className="text-sm text-label-2">
                  {language === 'ro' ? 'Niciun exercițiu' : 'No exercise yet'}
                </div>
                <div className="mt-3 px-3 py-2.5 bg-fill rounded-[10px]">
                  <div className="text-footnote text-center text-label-2">
                    {language === 'ro' ? 'Înregistrează-ți exercițiul' : 'Log your workout'}
                  </div>
                </div>
              </>
            )}
          </Card>
        </div>

        {/* CURRENT PHASE */}
        <Card className="p-4 sm:p-5 min-w-0">
          <div className="flex items-start gap-3">
            <span className={`mt-2 w-2.5 h-2.5 rounded-full shrink-0 ${phase.color}`} aria-hidden="true" />
            <div className="min-w-0">
              <div className={`text-lg font-semibold break-words ${phase.textColor}`}>
                {typeof phase.name === 'object' ? (phase.name[language] || phase.name.en) : phase.name}
              </div>
              <div className="text-sm text-label-2 break-words">
                {typeof phase.description === 'object' ? (phase.description[language] || phase.description.en) : phase.description}
              </div>
            </div>
          </div>
          <div className="space-y-4 mt-4">
            {todayCheckIn && (
              <div className="flex items-center gap-2 text-sm text-label-2">
                <Award className="w-5 h-5 text-tint shrink-0" strokeWidth={1.75} />
                <span className="min-w-0">{t('waterConsumed')}: {todayCheckIn.water_intake}/8 {t('glasses')}</span>
              </div>
            )}
            <Button asChild className="w-full">
              <Link to={createPageUrl("DailyPlan")}>
                <span className="truncate">{t('viewDailyPlan')}</span> <ChevronRight className="w-4 h-4" strokeWidth={1.75} />
              </Link>
            </Button>
          </div>
        </Card>

        {weightChartData.length > 0 && (
          <Card className="min-w-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg font-semibold text-label">
                <TrendingUp className="w-5 h-5 text-tint shrink-0" strokeWidth={1.75} />
                <span className="min-w-0">{language === 'ro' ? 'Evoluția greutății' : 'Weight Evolution'}</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={weightChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--separator)" vertical={false} />
                  <XAxis dataKey="date" tick={chartTick} stroke="var(--separator)" />
                  <YAxis tick={chartTick} stroke="var(--separator)" width={36} domain={['dataMin - 2', 'dataMax + 2']} />
                  <Tooltip contentStyle={chartTooltipStyle} />
                  <Line
                    type="monotone"
                    dataKey="weight"
                    stroke="var(--tint)"
                    strokeWidth={2.5}
                    dot={{ fill: 'var(--tint)', r: 3 }}
                    name={language === 'ro' ? 'Greutate (kg)' : 'Weight (kg)'}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {/* 7-DAY CHARTS */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <Card
            role="button"
            tabIndex={0}
            className="cursor-pointer min-w-0 transition-opacity active:opacity-80"
            onClick={() => setExpandedChart('meals')}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setExpandedChart('meals'); } }}
          >
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base text-label">
                <UtensilsCrossed className="w-5 h-5 text-tint shrink-0" strokeWidth={1.75} />
                <span className="min-w-0 flex-1">{language === 'ro' ? 'Mese completate (7 zile)' : 'Meals Completed (7 days)'}</span>
                <ChevronRight className="w-5 h-5 text-label-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={last7Days}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--separator)" vertical={false} />
                  <XAxis dataKey="date" tick={chartTick} stroke="var(--separator)" />
                  <YAxis tick={chartTick} stroke="var(--separator)" width={28} domain={[0, 5]} />
                  <Tooltip contentStyle={chartTooltipStyle} cursor={{ fill: 'var(--fill)' }} />
                  <Bar
                    dataKey="meals"
                    fill="var(--tint)"
                    radius={[6, 6, 0, 0]}
                    name={language === 'ro' ? 'Mese (max 5)' : 'Meals (max 5)'}
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card
            role="button"
            tabIndex={0}
            className="cursor-pointer min-w-0 transition-opacity active:opacity-80"
            onClick={() => setExpandedChart('balance')}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setExpandedChart('balance'); } }}
          >
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base text-label">
                <Activity className="w-5 h-5 text-tint shrink-0" strokeWidth={1.75} />
                <span className="min-w-0 flex-1">{language === 'ro' ? 'Calorii consumate vs arse' : 'Calories In vs Out'}</span>
                <ChevronRight className="w-5 h-5 text-label-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={last7Days}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--separator)" vertical={false} />
                  <XAxis dataKey="date" tick={chartTick} stroke="var(--separator)" />
                  <YAxis tick={chartTick} stroke="var(--separator)" width={36} />
                  <Tooltip contentStyle={chartTooltipStyle} cursor={{ fill: 'var(--fill)' }} />
                  <Bar
                    dataKey="calories"
                    fill="var(--tint)"
                    radius={[6, 6, 0, 0]}
                    name={language === 'ro' ? 'Consumate' : 'Consumed'}
                  />
                  <Bar
                    dataKey="caloriesBurned"
                    fill="var(--label-3)"
                    radius={[6, 6, 0, 0]}
                    name={language === 'ro' ? 'Arse' : 'Burned'}
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* MODAL PENTRU GRAFIC EXPANDAT */}
        <Dialog open={expandedChart !== null} onOpenChange={() => setExpandedChart(null)}>
          <DialogContent className="max-w-4xl">
            <DialogHeader>
              <DialogTitle>
                {expandedChart === 'meals' && (language === 'ro' ? 'Mese completate (7 zile)' : 'Meals Completed (7 days)')}
                {expandedChart === 'balance' && (language === 'ro' ? 'Calorii consumate vs arse' : 'Calories In vs Out')}
              </DialogTitle>
            </DialogHeader>
            <div className="mt-4 min-w-0">
              {expandedChart === 'meals' && (
                <ResponsiveContainer width="100%" height={320}>
                  <BarChart data={last7Days}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--separator)" vertical={false} />
                    <XAxis dataKey="date" tick={chartTick} stroke="var(--separator)" />
                    <YAxis tick={chartTick} stroke="var(--separator)" width={28} domain={[0, 5]} />
                    <Tooltip contentStyle={chartTooltipStyle} cursor={{ fill: 'var(--fill)' }} />
                    <Bar
                      dataKey="meals"
                      fill="var(--tint)"
                      radius={[6, 6, 0, 0]}
                      name={language === 'ro' ? 'Mese (max 5)' : 'Meals (max 5)'}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
              {expandedChart === 'balance' && (
                <ResponsiveContainer width="100%" height={320}>
                  <BarChart data={last7Days}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--separator)" vertical={false} />
                    <XAxis dataKey="date" tick={chartTick} stroke="var(--separator)" />
                    <YAxis tick={chartTick} stroke="var(--separator)" width={36} />
                    <Tooltip contentStyle={chartTooltipStyle} cursor={{ fill: 'var(--fill)' }} />
                    <Bar
                      dataKey="calories"
                      fill="var(--tint)"
                      radius={[6, 6, 0, 0]}
                      name={language === 'ro' ? 'Consumate' : 'Consumed'}
                    />
                    <Bar
                      dataKey="caloriesBurned"
                      fill="var(--label-3)"
                      radius={[6, 6, 0, 0]}
                      name={language === 'ro' ? 'Arse' : 'Burned'}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </DialogContent>
        </Dialog>

        {/* WEEKLY GOALS */}
        <section className="min-w-0">
          <h2 className="text-xl font-bold text-label mb-2 flex items-center gap-2">
            <Target className="w-5 h-5 text-tint shrink-0" strokeWidth={1.75} />
            <span className="min-w-0">{t('weeklyGoals')}</span>
          </h2>
          <div className="ios-list">
            <div className="flex items-center gap-3 min-h-11 px-4 py-3">
              <Award className="w-5 h-5 text-tint shrink-0" strokeWidth={1.75} />
              <span className="text-base text-label min-w-0 break-words">{t('completeAllMeals')}</span>
            </div>
            <div className="flex items-center gap-3 min-h-11 px-4 py-3">
              <Award className="w-5 h-5 text-tint shrink-0" strokeWidth={1.75} />
              <span className="text-base text-label min-w-0 break-words">{t('drink8Glasses')}</span>
            </div>
            <div className="flex items-center gap-3 min-h-11 px-4 py-3">
              <Award className="w-5 h-5 text-tint shrink-0" strokeWidth={1.75} />
              <span className="text-base text-label min-w-0 break-words">{t('recordWeightDaily')}</span>
            </div>
            <div className="flex items-center gap-3 min-h-11 px-4 py-3">
              <Calendar className="w-5 h-5 text-label-3 shrink-0" strokeWidth={1.75} />
              <span className="text-base text-label min-w-0 break-words">{t('doExercises')}</span>
            </div>
          </div>
        </section>

        {/* RECENT ACTIVITY */}
        <section className="min-w-0">
          <h2 className="text-xl font-bold text-label mb-2">{t('recentActivity')}</h2>
          {checkIns.length > 0 ? (
            <div className="ios-list">
              {checkIns.slice(0, 5).map((checkIn) => (
                <div key={checkIn.id} className="flex items-center justify-between gap-3 min-h-11 px-4 py-3">
                  <div className="min-w-0">
                    <div className="text-base font-medium text-label truncate">
                      {language === 'ro' ? 'Ziua' : 'Day'} {checkIn.day_number} - {getPhaseDisplay(checkIn.phase).name}
                    </div>
                    <div className="text-footnote text-label-2">
                      {format(new Date(checkIn.date), "d MMMM yyyy", { locale: language === 'ro' ? ro : enUS })}
                      {checkIn.total_calories > 0 && (
                        <> · {checkIn.total_calories} {language === 'ro' ? 'calorii' : 'calories'}</>
                      )}
                    </div>
                  </div>
                  <div className={`flex items-center gap-1.5 shrink-0 text-footnote font-semibold ${getPhaseDisplay(checkIn.phase).textColor}`}>
                    <span className={`w-2 h-2 rounded-full ${getPhaseDisplay(checkIn.phase).color}`} aria-hidden="true" />
                    {language === 'ro' ? 'Faza' : 'Phase'} {checkIn.phase}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-cell rounded-[22px] text-center px-4 py-8">
              <Calendar className="w-12 h-12 mx-auto mb-3 text-label-3" strokeWidth={1.5} />
              <p className="text-lg font-semibold text-label mb-4">{language === 'ro' ? 'Începe programul tău astăzi!' : 'Start your program today!'}</p>
              <Button asChild>
                <Link to={createPageUrl("DailyPlan")}>{t('viewDailyPlan')}</Link>
              </Button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
