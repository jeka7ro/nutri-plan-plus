import React, { useState, useEffect, useMemo } from "react";
import localApi from "@/api/localClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { 
  Calendar as CalendarIcon, 
  CheckCircle2, 
  Shuffle,
  Save,
  X,
  Loader2,
  Edit3,
  Trash2,
  Check,
  RotateCcw,
  Square,
  Play,
  AlertTriangle,
  CalendarDays,
  RefreshCw,
  Clock
} from "lucide-react";
import { format, addDays, differenceInDays } from "date-fns";
import { ro } from "date-fns/locale";
import { useLanguage } from "../components/LanguageContext";
import { getCurrentPhase, isRecipeValidForPhase } from "../utils/phaseUtils";

export default function Calendar() {
  const { t, language } = useLanguage();
  const [user, setUser] = useState(null);
  const [selectedDay, setSelectedDay] = useState(null);
  const [editingCheckIn, setEditingCheckIn] = useState(null);
  const [showQuickActionDialog, setShowQuickActionDialog] = useState(false);
  const [pendingDay, setPendingDay] = useState(null);
  const queryClient = useQueryClient();

  // Program lifecycle modal states
  const [showRestartModal, setShowRestartModal] = useState(false);
  const [showAbandonModal, setShowAbandonModal] = useState(false);
  const [restartStartDate, setRestartStartDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [clearCheckinsOnRestart, setClearCheckinsOnRestart] = useState(true);
  const [clearCheckinsOnAbandon, setClearCheckinsOnAbandon] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState(false);

  useEffect(() => {
    localApi.auth.me().then(setUser).catch(() => {});
  }, []);

  // Program lifecycle status
  const hasActiveProgram = !!user?.start_date && user?.program_status !== 'abandoned';
  const startDateObj = useMemo(() => {
    return user?.start_date ? new Date(user.start_date) : null;
  }, [user?.start_date]);

  const todayObj = useMemo(() => {
    const t = new Date();
    t.setHours(0, 0, 0, 0);
    return t;
  }, []);

  const daysPassed = useMemo(() => {
    if (!startDateObj) return 0;
    const s = new Date(startDateObj);
    s.setHours(0, 0, 0, 0);
    return differenceInDays(todayObj, s) + 1;
  }, [startDateObj, todayObj]);

  const isProgramExpired = hasActiveProgram && daysPassed > 28;
  const isProgramActive = hasActiveProgram && daysPassed >= 1 && daysPassed <= 28;
  const isProgramAbandoned = user?.program_status === 'abandoned' || !user?.start_date;

  // Fetch toate check-ins pentru user
  const { data: allCheckIns = [] } = useQuery({
    queryKey: ['allCheckIns'],
    queryFn: () => localApi.checkins.list(),
    enabled: !!user,
  });

  // Fetch recipes pentru generare aleatorie
  const { data: recipes = [] } = useQuery({
    queryKey: ['recipes'],
    queryFn: () => localApi.recipes.list(),
  });

  const updateCheckInMutation = useMutation({
    mutationFn: async (data) => {
      console.log('CALENDAR - Salvare date:', data);
      const result = await localApi.checkins.upsert(data);
      console.log('CALENDAR - Salvat cu succes:', result);
      return result;
    },
    onSuccess: (newData) => {
      queryClient.invalidateQueries(['allCheckIns']);
      queryClient.setQueryData(['checkIn', newData.date], newData);
      setEditingCheckIn(null);
      setSelectedDay(null);
    },
  });

  // Program restart action
  const handleRestartProgram = async () => {
    setIsActionLoading(true);
    try {
      const res = await localApi.program.restart(restartStartDate, clearCheckinsOnRestart);
      setUser(res.user);
      queryClient.invalidateQueries(['allCheckIns']);
      setShowRestartModal(false);
    } catch (err) {
      console.error('Error restarting program:', err);
      alert(language === 'ro' ? 'Eroare la reînceperea programului: ' + err.message : 'Error restarting program: ' + err.message);
    } finally {
      setIsActionLoading(false);
    }
  };

  // Program abandon action
  const handleAbandonProgram = async () => {
    setIsActionLoading(true);
    try {
      const res = await localApi.program.abandon(clearCheckinsOnAbandon);
      setUser(res.user);
      queryClient.invalidateQueries(['allCheckIns']);
      setShowAbandonModal(false);
    } catch (err) {
      console.error('Error abandoning program:', err);
      alert(language === 'ro' ? 'Eroare la abandonarea programului: ' + err.message : 'Error abandoning program: ' + err.message);
    } finally {
      setIsActionLoading(false);
    }
  };

  const getDateForDay = (dayNumber) => {
    if (!user?.start_date) {
      // Preview using today as Day 1
      return addDays(new Date(), dayNumber - 1);
    }
    const startDate = new Date(user.start_date);
    return addDays(startDate, dayNumber - 1);
  };

  const getDayStatus = (dayNumber) => {
    if (!hasActiveProgram) return 'future';
    
    const dayDate = getDateForDay(dayNumber);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    dayDate.setHours(0, 0, 0, 0);
    
    if (dayDate > today) return 'future';
    
    const dateStr = format(dayDate, 'yyyy-MM-dd');
    const checkIn = allCheckIns.find(c => c.date?.startsWith(dateStr));
    
    if (!checkIn) return dayDate < today ? 'incomplete' : 'today';
    
    const allMealsComplete = 
      checkIn.breakfast_completed &&
      checkIn.snack1_completed &&
      checkIn.lunch_completed &&
      checkIn.snack2_completed &&
      checkIn.dinner_completed;
    
    return allMealsComplete ? 'complete' : 'incomplete';
  };

  const days = Array.from({ length: 28 }, (_, i) => {
    const dayNumber = i + 1;
    const phase = getCurrentPhase(dayNumber);
    const status = getDayStatus(dayNumber);
    const date = getDateForDay(dayNumber);
    
    return { dayNumber, phase, status, date };
  });

  const handleDayClick = (day) => {
    const dateStr = format(day.date, 'yyyy-MM-dd');
    const today = format(new Date(), 'yyyy-MM-dd');
    const isPastDay = dateStr < today;
    
    // Dacă e zi trecută, arată Quick Actions dialog
    if (isPastDay) {
      setPendingDay(day);
      setShowQuickActionDialog(true);
      return;
    }
    
    // Altfel, deschide dialogul normal de editare
    const existingCheckIn = allCheckIns.find(c => c.date?.startsWith(dateStr));
    
    setSelectedDay(day);
    setEditingCheckIn(existingCheckIn || {
      date: dateStr,
      day_number: day.dayNumber,
      phase: day.phase,
      breakfast_completed: false,
      snack1_completed: false,
      lunch_completed: false,
      snack2_completed: false,
      dinner_completed: false,
      breakfast_option: null,
      snack1_option: null,
      lunch_option: null,
      snack2_option: null,
      dinner_option: null,
    });
  };

  // QUICK ACTION: Marchează zi completă (toate mesele + exercițiu)
  const handleMarkDayComplete = async () => {
    if (!pendingDay) return;
    
    const dateStr = format(pendingDay.date, 'yyyy-MM-dd');
    const completeCheckIn = {
      date: dateStr,
      day_number: pendingDay.dayNumber,
      phase: pendingDay.phase,
      breakfast_completed: true,
      snack1_completed: true,
      lunch_completed: true,
      snack2_completed: true,
      dinner_completed: true,
      exercise_completed: true,
      breakfast_option: 'Completat manual',
      snack1_option: 'Completat manual',
      lunch_option: 'Completat manual',
      snack2_option: 'Completat manual',
      dinner_option: 'Completat manual',
      exercise_type: 'walking',
      exercise_duration: 30,
      exercise_calories_burned: 150,
      water_intake: 8,
      total_calories: 0,
      notes: language === 'ro' ? 'Zi marcată manual ca completă' : 'Day manually marked as complete',
    };
    
    try {
      await updateCheckInMutation.mutateAsync(completeCheckIn);
      setShowQuickActionDialog(false);
      setPendingDay(null);
    } catch (error) {
      console.error('Eroare la marcarea zilei complete:', error);
      alert(language === 'ro' ? 'Eroare la salvare' : 'Error saving');
    }
  };

  // QUICK ACTION: Șterge toate datele zilei
  const handleClearDay = async () => {
    if (!pendingDay) return;
    
    const dateStr = format(pendingDay.date, 'yyyy-MM-dd');
    const emptyCheckIn = {
      date: dateStr,
      day_number: pendingDay.dayNumber,
      phase: pendingDay.phase,
      breakfast_completed: false,
      snack1_completed: false,
      lunch_completed: false,
      snack2_completed: false,
      dinner_completed: false,
      exercise_completed: false,
      breakfast_option: null,
      snack1_option: null,
      lunch_option: null,
      snack2_option: null,
      dinner_option: null,
      breakfast_image: null,
      snack1_image: null,
      lunch_image: null,
      snack2_image: null,
      dinner_image: null,
      breakfast_calories: 0,
      snack1_calories: 0,
      lunch_calories: 0,
      snack2_calories: 0,
      dinner_calories: 0,
      exercise_type: null,
      exercise_duration: 0,
      exercise_calories_burned: 0,
      water_intake: 0,
      total_calories: 0,
      notes: '',
    };
    
    try {
      await updateCheckInMutation.mutateAsync(emptyCheckIn);
      setShowQuickActionDialog(false);
      setPendingDay(null);
    } catch (error) {
      console.error('Eroare la ștergerea datelor:', error);
      alert(language === 'ro' ? 'Eroare la salvare' : 'Error saving');
    }
  };

  // Helper: Deschide dialogul normal de editare (dacă user alege "Editare manuală")
  const handleOpenEditDialog = () => {
    if (!pendingDay) return;
    
    const dateStr = format(pendingDay.date, 'yyyy-MM-dd');
    const existingCheckIn = allCheckIns.find(c => c.date?.startsWith(dateStr));
    
    setSelectedDay(pendingDay);
    setEditingCheckIn(existingCheckIn || {
      date: dateStr,
      day_number: pendingDay.dayNumber,
      phase: pendingDay.phase,
      breakfast_completed: false,
      snack1_completed: false,
      lunch_completed: false,
      snack2_completed: false,
      dinner_completed: false,
      breakfast_option: null,
      snack1_option: null,
      lunch_option: null,
      snack2_option: null,
      dinner_option: null,
    });
    
    setShowQuickActionDialog(false);
    setPendingDay(null);
  };

  const handleMealToggle = (mealKey) => {
    setEditingCheckIn(prev => ({
      ...prev,
      [mealKey]: !prev[mealKey]
    }));
  };

  const handleRandomMeal = (mealType, mealKey) => {
    const phase = selectedDay.phase;
    const availableRecipes = recipes.filter(r => 
      r.meal_type === mealType && isRecipeValidForPhase(r, phase)
    );
    
    if (availableRecipes.length === 0) return;
    
    const randomRecipe = availableRecipes[Math.floor(Math.random() * availableRecipes.length)];
    const optionName = language === 'ro' 
      ? (randomRecipe.name_ro || randomRecipe.name) 
      : (randomRecipe.name_en || randomRecipe.name);
    
    setEditingCheckIn(prev => ({
      ...prev,
      [mealKey]: optionName,
      [`${mealType}_image`]: randomRecipe.image_url,
      [`${mealType}_calories`]: randomRecipe.calories,
    }));
  };

  const handleSave = () => {
    if (!editingCheckIn) return;
    
    console.log('Salvare calendar pentru:', editingCheckIn.date);
    updateCheckInMutation.mutate({
      ...editingCheckIn,
      date: format(selectedDay.date, 'yyyy-MM-dd'),
      day_number: selectedDay.dayNumber,
      phase: selectedDay.phase,
    });
  };

  // Presentational styles for the day number circle (iOS Calendar style)
  const statusColors = {
    complete: 'bg-tint-soft text-tint-text font-semibold',
    incomplete: 'text-sys-red',
    today: 'bg-tint-fill text-white font-semibold',
    future: 'text-label',
  };

  const phaseDotColors = {
    1: 'bg-sys-orange',
    2: 'bg-tint',
    3: 'bg-sys-purple',
  };

  const statusLabels = {
    complete: language === 'ro' ? 'Complet (toate mesele)' : 'Complete (all meals)',
    incomplete: language === 'ro' ? 'Necomplet (zi trecută)' : 'Incomplete (past day)',
    today: '',
    future: language === 'ro' ? 'Zi viitoare' : 'Future day',
  };

  const meals = [
    { key: 'breakfast_completed', optionKey: 'breakfast_option', type: 'breakfast', label: language === 'ro' ? 'Mic dejun' : 'Breakfast' },
    { key: 'snack1_completed', optionKey: 'snack1_option', type: 'snack1', label: language === 'ro' ? 'Gustare 1' : 'Snack 1' },
    { key: 'lunch_completed', optionKey: 'lunch_option', type: 'lunch', label: language === 'ro' ? 'Prânz' : 'Lunch' },
    { key: 'snack2_completed', optionKey: 'snack2_option', type: 'snack2', label: language === 'ro' ? 'Gustare 2' : 'Snack 2' },
    { key: 'dinner_completed', optionKey: 'dinner_option', type: 'dinner', label: language === 'ro' ? 'Cină' : 'Dinner' },
  ];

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

  const todayStr = format(new Date(), 'yyyy-MM-dd');

  return (
    <div className="min-h-screen bg-grouped max-w-full overflow-x-hidden">
      <div className="max-w-5xl w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Header with Program Lifecycle Actions */}
        <header className="space-y-4 min-w-0">
          <div className="min-w-0">
            <h1 className="text-3xl font-bold text-label break-words">
              {language === 'ro' ? 'Calendar Program (28 Zile)' : 'Program Calendar (28 Days)'}
            </h1>
            <p className="text-sm text-label-2 mt-1">
              {language === 'ro'
                ? 'Selectează o zi pentru a marca mesele ca fiind completate'
                : 'Select a day to mark meals as completed'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              onClick={() => {
                setRestartStartDate(format(new Date(), 'yyyy-MM-dd'));
                setShowRestartModal(true);
              }}
              className="max-w-full"
            >
              <RotateCcw strokeWidth={1.75} />
              <span className="truncate">{language === 'ro' ? 'Ciclu Nou (28 Zile)' : 'New Cycle (28 Days)'}</span>
            </Button>
            {hasActiveProgram && (
              <Button
                variant="secondary"
                onClick={() => setShowAbandonModal(true)}
                className="max-w-full text-sys-red"
              >
                <Square strokeWidth={1.75} />
                <span className="truncate">{language === 'ro' ? 'Abandonează Programul' : 'Abandon Program'}</span>
              </Button>
            )}
          </div>
        </header>

        {/* Program Lifecycle Banner */}
        {isProgramExpired && (
          <Card className="p-4 sm:p-5 min-w-0">
            <div className="space-y-3">
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center gap-2 text-sys-orange font-semibold text-sm min-w-0">
                  <AlertTriangle className="w-5 h-5 shrink-0" strokeWidth={1.75} />
                  <span className="min-w-0 break-words">{language === 'ro' ? 'Program Neterminat / Expirat' : 'Unfinished / Expired Program'}</span>
                </div>
                {startDateObj && (
                  <div className="text-footnote text-label-2 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 shrink-0 text-label-3" strokeWidth={1.75} />
                    <span className="min-w-0">{format(startDateObj, 'd MMM yyyy', { locale: ro })} — {format(addDays(startDateObj, 27), 'd MMM yyyy', { locale: ro })}</span>
                  </div>
                )}
                <p className="text-sm text-label break-words">
                  {language === 'ro'
                    ? 'Programul anterior a depășit cele 28 de zile și a rămas neterminat. Poți încheia/abandona ciclul vechi sau poți începe unul nou de azi.'
                    : 'The previous 28-day program expired and remained unfinished. You can abandon the old cycle or start a fresh one today.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  onClick={() => {
                    setRestartStartDate(format(new Date(), 'yyyy-MM-dd'));
                    setShowRestartModal(true);
                  }}
                >
                  <RotateCcw strokeWidth={1.75} />
                  {language === 'ro' ? 'Începe de Azi' : 'Start Today'}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setShowAbandonModal(true)}
                  className="text-sys-red"
                >
                  <Square strokeWidth={1.75} />
                  {language === 'ro' ? 'Abandonează' : 'Abandon'}
                </Button>
              </div>
            </div>
          </Card>
        )}

        {isProgramAbandoned && (
          <Card className="p-4 sm:p-5 min-w-0">
            <div className="space-y-3">
              <div className="space-y-1.5 min-w-0">
                <div className="text-sm font-semibold text-label-2">
                  {language === 'ro' ? 'Fără Program Activ' : 'No Active Program'}
                </div>
                <p className="text-sm text-label break-words">
                  {language === 'ro'
                    ? 'Programul anterior a fost oprit/abandonat. Când ești pregătit, pornește un nou ciclu de 28 de zile.'
                    : 'The previous program was stopped/abandoned. When ready, start a new 28-day cycle.'}
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => {
                  setRestartStartDate(format(new Date(), 'yyyy-MM-dd'));
                  setShowRestartModal(true);
                }}
                className="max-w-full"
              >
                <Play strokeWidth={1.75} />
                <span className="truncate">{language === 'ro' ? 'Începe ciclu nou (28 Zile)' : 'Start 28-Day Cycle'}</span>
              </Button>
            </div>
          </Card>
        )}

        {isProgramActive && (
          <Card className="p-4 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
                <span className="text-base font-semibold text-tint-text">
                  {language === 'ro' ? `Ziua ${daysPassed} din 28` : `Day ${daysPassed} of 28`}
                </span>
                {startDateObj && (
                  <span className="text-footnote text-label-2">
                    {format(startDateObj, 'd MMM yyyy', { locale: ro })} — {format(addDays(startDateObj, 27), 'd MMM yyyy', { locale: ro })}
                  </span>
                )}
              </div>
              <span className="text-footnote text-label-2">
                {language === 'ro' ? 'Program în derulare activă' : 'Active program in progress'}
              </span>
            </div>
          </Card>
        )}

        {/* Calendar Grid */}
        <section className="space-y-2 min-w-0">
          <Card className="p-1.5 sm:p-3 min-w-0">
            <div className="grid grid-cols-4 min-[360px]:grid-cols-7 gap-y-1">
              {days.map((day) => {
                const isSelected = selectedDay?.dayNumber === day.dayNumber;
                const isToday = format(day.date, 'yyyy-MM-dd') === todayStr;
                const circleClass = isToday ? statusColors.today : statusColors[day.status];

                return (
                  <button
                    type="button"
                    key={day.dayNumber}
                    onClick={() => handleDayClick(day)}
                    aria-current={isToday ? 'date' : undefined}
                    aria-label={`${language === 'ro' ? 'Ziua' : 'Day'} ${day.dayNumber}, ${format(day.date, 'd MMMM yyyy', { locale: ro })}${statusLabels[day.status] ? `, ${statusLabels[day.status]}` : ''}`}
                    className="flex flex-col items-center justify-start gap-0.5 min-w-0 min-h-[64px] py-1.5 rounded-[12px] transition-colors hover:bg-fill active:bg-fill-2"
                  >
                    <span className="text-xs text-label-2 truncate max-w-full">
                      {format(day.date, 'd MMM', { locale: ro })}
                    </span>
                    <span
                      className={`w-9 h-9 rounded-full flex items-center justify-center text-base ${circleClass} ${
                        isSelected ? 'ring-2 ring-tint ring-offset-2 ring-offset-card' : ''
                      }`}
                    >
                      {day.dayNumber}
                    </span>
                    <span className={`w-1.5 h-1.5 rounded-full ${phaseDotColors[day.phase] || 'bg-label-3'}`} aria-hidden="true" />
                    {isSelected && (
                      <span className="sr-only">{language === 'ro' ? 'SELECTAT' : 'SELECTED'}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Legend */}
          <div className="flex flex-wrap gap-x-4 gap-y-2 px-1 text-footnote text-label-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-4 h-4 rounded-full bg-tint-soft ring-1 ring-tint shrink-0" aria-hidden="true" />
              <span>{language === 'ro' ? 'Complet (toate mesele)' : 'Complete (all meals)'}</span>
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-4 h-4 rounded-full ring-1 ring-sys-red shrink-0" aria-hidden="true" />
              <span>{language === 'ro' ? 'Necomplet (zi trecută)' : 'Incomplete (past day)'}</span>
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-4 h-4 rounded-full ring-1 ring-separator shrink-0" aria-hidden="true" />
              <span>{language === 'ro' ? 'Zi viitoare' : 'Future day'}</span>
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-4 h-4 rounded-full ring-2 ring-tint ring-offset-1 ring-offset-grouped shrink-0" aria-hidden="true" />
              <span>{language === 'ro' ? 'Ziua Selectată' : 'Selected day'}</span>
            </div>
            {[1, 2, 3].map((p) => (
              <div key={p} className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full shrink-0 ${phaseDotColors[p]}`} aria-hidden="true" />
                <span>{language === 'ro' ? 'Faza' : 'Phase'} {p}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Quick Actions Dialog (pentru zile trecute) */}
        <Dialog open={showQuickActionDialog} onOpenChange={setShowQuickActionDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-left">
                <CalendarIcon className="w-5 h-5 text-tint shrink-0" strokeWidth={1.75} />
                <span className="min-w-0 break-words">
                  {language === 'ro' ? 'Zi Trecută' : 'Past Day'} - {pendingDay && format(pendingDay.date, 'd MMMM yyyy', { locale: ro })}
                </span>
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-3">
              <p className="text-sm text-label-2">
                {language === 'ro'
                  ? 'Alege o acțiune rapidă sau editează manual:'
                  : 'Choose a quick action or edit manually:'}
              </p>

              {/* Marchează Zi Completă */}
              <Button
                onClick={handleMarkDayComplete}
                size="lg"
                className="w-full h-auto py-3 justify-start whitespace-normal"
                disabled={updateCheckInMutation.isPending}
              >
                <CheckCircle2 strokeWidth={1.75} />
                <span className="text-left min-w-0">
                  <span className="block font-semibold">
                    {language === 'ro' ? 'Marchează Completă' : 'Mark Complete'}
                  </span>
                  <span className="block text-footnote font-normal opacity-90">
                    {language === 'ro' ? 'Toate mesele + exercițiu bifate' : 'All meals + exercise checked'}
                  </span>
                </span>
              </Button>

              {/* Șterge Tot */}
              <Button
                onClick={handleClearDay}
                variant="secondary"
                size="lg"
                className="w-full h-auto py-3 justify-start whitespace-normal text-sys-red"
                disabled={updateCheckInMutation.isPending}
              >
                <Trash2 strokeWidth={1.75} />
                <span className="text-left min-w-0">
                  <span className="block font-semibold">
                    {language === 'ro' ? 'Șterge Tot' : 'Clear All'}
                  </span>
                  <span className="block text-footnote font-normal">
                    {language === 'ro' ? 'Resetează ziua completă' : 'Reset entire day'}
                  </span>
                </span>
              </Button>

              {/* Editare Manuală */}
              <Button
                onClick={handleOpenEditDialog}
                variant="outline"
                size="lg"
                className="w-full"
              >
                <Edit3 strokeWidth={1.75} />
                <span>{language === 'ro' ? 'Editare Manuală' : 'Manual Edit'}</span>
              </Button>

              {/* Cancel */}
              <Button
                onClick={() => {
                  setShowQuickActionDialog(false);
                  setPendingDay(null);
                }}
                variant="ghost"
                className="w-full"
              >
                {language === 'ro' ? 'Anulează' : 'Cancel'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Edit Dialog */}
        <Dialog open={selectedDay !== null} onOpenChange={() => setSelectedDay(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-start gap-2 text-left">
                <CalendarIcon className="w-5 h-5 text-tint shrink-0 mt-0.5" strokeWidth={1.75} />
                <span className="min-w-0 break-words">
                  {language === 'ro' ? 'Ziua' : 'Day'} {selectedDay?.dayNumber} - {selectedDay && format(selectedDay.date, 'EEEE, d MMMM yyyy', { locale: ro })}
                </span>
              </DialogTitle>
              <div className="text-sm text-label-2 flex items-center gap-2 text-left">
                <span className={`w-2 h-2 rounded-full shrink-0 ${phaseDotColors[selectedDay?.phase] || 'bg-label-3'}`} aria-hidden="true" />
                <span>
                  Faza {selectedDay?.phase} •
                  {selectedDay?.phase === 1 && (language === 'ro' ? ' Destresare' : ' Unwind')}
                  {selectedDay?.phase === 2 && (language === 'ro' ? ' Deblocare' : ' Unlock')}
                  {selectedDay?.phase === 3 && (language === 'ro' ? ' Ardere' : ' Unleash')}
                </span>
              </div>
            </DialogHeader>

            {editingCheckIn && (
              <div className="space-y-4 min-w-0">
                {/* Meals List */}
                <div className="rounded-[14px] bg-cell-2 overflow-hidden divide-y divide-separator">
                  {meals.map((meal) => {
                    const isCompleted = editingCheckIn[meal.key];
                    const selectedOption = editingCheckIn[meal.optionKey];

                    return (
                      <div key={meal.key} className="flex items-center gap-2 pl-1 pr-3 py-2 min-h-11">
                        <button
                          type="button"
                          onClick={() => handleMealToggle(meal.key)}
                          aria-pressed={!!isCompleted}
                          aria-label={meal.label}
                          className="w-11 h-11 shrink-0 flex items-center justify-center rounded-full"
                        >
                          <span
                            className={`w-[26px] h-[26px] rounded-full flex items-center justify-center transition-colors ${
                              isCompleted
                                ? 'bg-tint-fill text-white'
                                : 'border-[1.5px] border-label-3'
                            }`}
                          >
                            {isCompleted && <Check className="w-4 h-4" strokeWidth={2.5} />}
                          </span>
                        </button>

                        <div className="flex-1 min-w-0">
                          <div className="text-base font-semibold text-label truncate">
                            {meal.label}
                          </div>
                          {selectedOption && (
                            <div className="text-footnote text-tint-text flex items-start gap-1 min-w-0">
                              <Check className="w-3.5 h-3.5 shrink-0 mt-0.5" strokeWidth={2} />
                              <span className="min-w-0 break-words">{selectedOption}</span>
                            </div>
                          )}
                          {!selectedOption && (
                            <div className="text-footnote text-label-2">
                              {language === 'ro' ? 'Nicio opțiune selectată' : 'No option selected'}
                            </div>
                          )}
                        </div>

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRandomMeal(meal.type, meal.optionKey)}
                          className="shrink-0 px-3 min-[400px]:px-4"
                          aria-label={language === 'ro' ? 'Aleatoriu' : 'Random'}
                        >
                          <Shuffle strokeWidth={1.75} />
                          <span className="hidden min-[400px]:inline">{language === 'ro' ? 'Aleatoriu' : 'Random'}</span>
                        </Button>
                      </div>
                    );
                  })}
                </div>

                {/* Save/Cancel Buttons */}
                <div className="flex gap-3">
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setSelectedDay(null);
                      setEditingCheckIn(null);
                    }}
                    className="flex-1 min-w-0"
                  >
                    <X strokeWidth={1.75} />
                    <span className="truncate">{language === 'ro' ? 'Anulează' : 'Cancel'}</span>
                  </Button>
                  <Button
                    onClick={handleSave}
                    disabled={updateCheckInMutation.isPending}
                    className="flex-1 min-w-0"
                  >
                    <Save strokeWidth={1.75} />
                    <span className="truncate">
                      {updateCheckInMutation.isPending
                        ? (language === 'ro' ? 'Se salvează...' : 'Saving...')
                        : (language === 'ro' ? 'Salvează' : 'Save')}
                    </span>
                  </Button>
                </div>

                {/* Info */}
                <div className="text-footnote text-label-2 text-center flex items-center justify-center gap-1.5">
                  <Save className="w-4 h-4 text-label-3 shrink-0" strokeWidth={1.75} />
                  <span className="min-w-0">
                    {language === 'ro'
                      ? 'Modificările se salvează automat în baza de date locală'
                      : 'Changes are automatically saved to database'}
                  </span>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* MODAL: START / RESTART PROGRAM (28 ZILE) */}
        <Dialog open={showRestartModal} onOpenChange={setShowRestartModal}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-lg font-semibold text-left">
                <RotateCcw className="w-5 h-5 text-tint shrink-0" strokeWidth={1.75} />
                <span className="min-w-0 break-words">{language === 'ro' ? 'Începe un ciclu nou (28 Zile)' : 'Start a New 28-Day Cycle'}</span>
              </DialogTitle>
              <DialogDescription className="text-left">
                {language === 'ro'
                  ? 'Setează data de început pentru noul tău program de 28 de zile (Fast Metabolism Diet).'
                  : 'Set the starting date for your new 28-day program (Fast Metabolism Diet).'}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="restart-date" className="text-sm font-semibold text-label">
                  {language === 'ro' ? 'Data de început (Ziua 1)' : 'Start Date (Day 1)'}
                </Label>
                <Input
                  id="restart-date"
                  type="date"
                  value={restartStartDate}
                  onChange={(e) => setRestartStartDate(e.target.value)}
                />
                <p className="text-footnote text-label-2">
                  {language === 'ro' ? 'Implicit este selectată data de azi.' : 'Today is selected by default.'}
                </p>
              </div>

              <div className="p-4 rounded-[14px] bg-cell-2 flex items-center gap-3">
                <label htmlFor="clear-checkins-restart" className="flex-1 min-w-0 text-footnote text-label-2 cursor-pointer">
                  <span className="text-base font-semibold text-label block">
                    {language === 'ro' ? 'Start curat (recomandat)' : 'Clean start (recommended)'}
                  </span>
                  {language === 'ro'
                    ? 'Șterge bifele și mesele din ciclul anterior pentru a începe cu un calendar proaspăt.'
                    : 'Clear meal check-ins from the previous cycle to start with a fresh calendar.'}
                </label>
                <Switch
                  id="clear-checkins-restart"
                  checked={clearCheckinsOnRestart}
                  onCheckedChange={(checked) => setClearCheckinsOnRestart(checked)}
                />
              </div>
            </div>

            <div className="flex gap-3">
              <Button
                variant="secondary"
                onClick={() => setShowRestartModal(false)}
                disabled={isActionLoading}
                className="flex-1 min-w-0"
              >
                {language === 'ro' ? 'Anulează' : 'Cancel'}
              </Button>
              <Button
                onClick={handleRestartProgram}
                disabled={isActionLoading || !restartStartDate}
                className="flex-1 min-w-0"
              >
                {isActionLoading ? (
                  <>
                    <RefreshCw className="animate-spin" strokeWidth={1.75} />
                    <span className="truncate">{language === 'ro' ? 'Se pornește...' : 'Starting...'}</span>
                  </>
                ) : (
                  <>
                    <Check strokeWidth={1.75} />
                    <span className="truncate">{language === 'ro' ? 'Pornește Ciclul' : 'Start Cycle'}</span>
                  </>
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* MODAL: ABANDON PROGRAM */}
        <Dialog open={showAbandonModal} onOpenChange={setShowAbandonModal}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-lg font-semibold text-sys-red text-left">
                <Square className="w-5 h-5 shrink-0" strokeWidth={1.75} />
                <span className="min-w-0 break-words">{language === 'ro' ? 'Abandonează / Încheie Programul' : 'Abandon / End Program'}</span>
              </DialogTitle>
              <DialogDescription className="text-left">
                {language === 'ro'
                  ? 'Programul tău curent va fi oprit așa cum a rămas (neterminat). Nu vei mai avea un ciclu activ.'
                  : 'Your current program will be stopped as it was left (unfinished). You will no longer have an active cycle.'}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="p-4 rounded-[14px] bg-cell-2 space-y-1.5 text-sm text-label">
                <div className="font-semibold">
                  {language === 'ro' ? 'Ce se va întâmpla:' : 'What will happen:'}
                </div>
                <ul className="list-disc pl-5 space-y-1 text-sm text-label-2">
                  <li>{language === 'ro' ? 'Ciclul vechi este arhivat ca abandonat/încheiat.' : 'The old cycle is archived as abandoned/ended.'}</li>
                  <li>{language === 'ro' ? 'Zilele trecute nu vor mai fi marcate cu erori roșii.' : 'Past days will no longer show red incomplete errors.'}</li>
                  <li>{language === 'ro' ? 'Poți începe oricând un ciclu nou de la Ziua 1.' : 'You can start a new cycle from Day 1 at any time.'}</li>
                </ul>
              </div>

              <div className="p-4 rounded-[14px] bg-cell-2 flex items-center gap-3">
                <label htmlFor="clear-checkins-abandon" className="flex-1 min-w-0 text-footnote text-label-2 cursor-pointer">
                  <span className="text-base font-semibold text-label block">
                    {language === 'ro' ? 'Curăță istoricul meselor din acest program' : 'Clear meal history from this program'}
                  </span>
                  {language === 'ro'
                    ? 'Opțional: elimină bifele de mese asociate acestui ciclu abandonat.'
                    : 'Optional: clear meal check-ins associated with this abandoned cycle.'}
                </label>
                <Switch
                  id="clear-checkins-abandon"
                  checked={clearCheckinsOnAbandon}
                  onCheckedChange={(checked) => setClearCheckinsOnAbandon(checked)}
                />
              </div>
            </div>

            <div className="flex gap-3">
              <Button
                variant="secondary"
                onClick={() => setShowAbandonModal(false)}
                disabled={isActionLoading}
                className="flex-1 min-w-0"
              >
                {language === 'ro' ? 'Anulează' : 'Cancel'}
              </Button>
              <Button
                variant="destructive"
                onClick={handleAbandonProgram}
                disabled={isActionLoading}
                className="flex-1 min-w-0"
              >
                {isActionLoading ? (
                  <>
                    <RefreshCw className="animate-spin" strokeWidth={1.75} />
                    <span className="truncate">{language === 'ro' ? 'Se procesează...' : 'Processing...'}</span>
                  </>
                ) : (
                  <>
                    <Square strokeWidth={1.75} />
                    <span className="truncate">{language === 'ro' ? 'Confirmă Abandonarea' : 'Confirm Abandon'}</span>
                  </>
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Info */}
        <p className="text-footnote text-label-2 text-center px-4">
          {language === 'ro'
            ? 'Calendarul afișează progresul pe întregul ciclu de 28 de zile. Click pe o zi pentru a o edita.'
            : 'Calendar displays progress for the entire 28-day cycle. Click on a day to edit it.'}
        </p>
      </div>
    </div>
  );
}
