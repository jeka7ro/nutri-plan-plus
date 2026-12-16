
import React, { useState, useEffect } from "react";
import localApi from "@/api/localClient";
import { api as base44 } from "@/api/apiAdapter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingDown, Droplets, UtensilsCrossed, Dumbbell, Target, Calendar, Award, Flame } from "lucide-react";
import { format, differenceInDays, subDays, parseISO } from "date-fns";
import { ro, enUS } from "date-fns/locale";
import { useLanguage } from "../components/LanguageContext";
import {
  LineChart, Line, BarChart, Bar, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function Progress() {
  const { t, language } = useLanguage();
  const [user, setUser] = useState(null);
  const [period, setPeriod] = useState('30'); // 7, 14, 30, 90 days

  const { data: weightEntries = [] } = useQuery({
    queryKey: ['weightEntries'],
    queryFn: () => base44.entities.WeightEntry.list('-date'),
  });

  const { data: checkIns = [] } = useQuery({
    queryKey: ['checkIns'],
    queryFn: () => base44.entities.DailyCheckIn.list('-date'),
  });

  useEffect(() => {
    localApi.auth.me().then(setUser).catch(() => {});
  }, []);

  const periodDays = parseInt(period);
  const startDate = subDays(new Date(), periodDays - 1);

  // Filter data by period
  const filteredWeightEntries = weightEntries.filter(entry => {
    const entryDate = parseISO(entry.date);
    return entryDate >= startDate;
  });

  const filteredCheckIns = checkIns.filter(checkIn => {
    const checkInDate = parseISO(checkIn.date);
    return checkInDate >= startDate;
  });

  // Weight Chart Data
  const weightChartData = filteredWeightEntries
    .slice()
    .reverse()
    .map(entry => ({
      date: format(parseISO(entry.date), 'MMM dd', { locale: language === 'ro' ? ro : enUS }),
      weight: entry.weight,
      target: user?.target_weight || 0
    }));

  // Calculate Statistics
  const totalWeightLost = user?.current_weight && filteredWeightEntries[0]?.weight
    ? (parseFloat(user.current_weight) - parseFloat(filteredWeightEntries[0].weight)).toFixed(1)
    : 0;

  const averageWaterIntake = filteredCheckIns.length > 0
    ? (filteredCheckIns.reduce((sum, c) => sum + (c.water_intake || 0), 0) / filteredCheckIns.length).toFixed(1)
    : 0;

  const totalMeals = filteredCheckIns.length * 5; // 5 meals per day
  const completedMeals = filteredCheckIns.reduce((sum, c) => {
    return sum + [
      c.breakfast_completed,
      c.snack1_completed,
      c.lunch_completed,
      c.snack2_completed,
      c.dinner_completed
    ].filter(Boolean).length;
  }, 0);
  const mealAdherence = totalMeals > 0 ? ((completedMeals / totalMeals) * 100).toFixed(0) : 0;

  const exerciseAdherence = filteredCheckIns.length > 0
    ? ((filteredCheckIns.filter(c => c.exercise_completed).length / filteredCheckIns.length) * 100).toFixed(0)
    : 0;

  const waterAdherence = filteredCheckIns.length > 0
    ? ((filteredCheckIns.filter(c => (c.water_intake || 0) >= 8).length / filteredCheckIns.length) * 100).toFixed(0)
    : 0;

  const overallAdherence = filteredCheckIns.length > 0
    ? (
        (parseFloat(mealAdherence) + parseFloat(exerciseAdherence) + parseFloat(waterAdherence)) / 3
      ).toFixed(0)
    : 0;

  // Daily completion chart data
  const dailyCompletionData = Array.from({ length: Math.min(periodDays, 30) }, (_, i) => {
    const date = subDays(new Date(), periodDays - 1 - i);
    const dateStr = format(date, 'yyyy-MM-dd');
    const checkIn = filteredCheckIns.find(c => c.date === dateStr);

    const mealsCompleted = checkIn ? [
      checkIn.breakfast_completed,
      checkIn.snack1_completed,
      checkIn.lunch_completed,
      checkIn.snack2_completed,
      checkIn.dinner_completed
    ].filter(Boolean).length : 0;

    return {
      date: format(date, 'MMM dd', { locale: language === 'ro' ? ro : enUS }),
      meals: mealsCompleted,
      water: checkIn?.water_intake || 0,
      exercise: checkIn?.exercise_completed ? 1 : 0,
      calories: checkIn?.total_calories || 0
    };
  });

  // Weekly averages
  const weeklyData = [];
  for (let i = 0; i < Math.min(Math.floor(periodDays / 7), 12); i++) {
    const weekStart = subDays(new Date(), (i + 1) * 7);
    const weekEnd = subDays(new Date(), i * 7);

    const weekCheckIns = checkIns.filter(c => {
      const date = parseISO(c.date);
      return date >= weekStart && date <= weekEnd;
    });

    if (weekCheckIns.length > 0) {
      const weekMeals = weekCheckIns.reduce((sum, c) => {
        return sum + [
          c.breakfast_completed,
          c.snack1_completed,
          c.lunch_completed,
          c.snack2_completed,
          c.dinner_completed
        ].filter(Boolean).length;
      }, 0);

      weeklyData.unshift({
        week: language === 'ro'
          ? `Săpt ${Math.floor(periodDays / 7) - i}`
          : `Week ${Math.floor(periodDays / 7) - i}`,
        meals: (weekMeals / (weekCheckIns.length * 5) * 100).toFixed(0),
        water: (weekCheckIns.filter(c => (c.water_intake || 0) >= 8).length / weekCheckIns.length * 100).toFixed(0),
        exercise: (weekCheckIns.filter(c => c.exercise_completed).length / weekCheckIns.length * 100).toFixed(0)
      });
    }
  }

  const latestWeight = filteredWeightEntries[0]?.weight ? parseFloat(filteredWeightEntries[0].weight) : (user?.current_weight ? parseFloat(user.current_weight) : 0);
  const weightToGo = latestWeight && user?.target_weight ? (latestWeight - parseFloat(user.target_weight)).toFixed(1) : 0;

  // Chart styling (Apple HIG: label-2 axes, hairline separator grid, single tint)
  const chartTick = { fill: 'var(--label-2)', fontSize: 12 };
  const chartGrid = { stroke: 'var(--separator)', strokeWidth: 0.5, vertical: false };
  const axisProps = { tick: chartTick, axisLine: false, tickLine: false };
  const tooltipStyle = {
    contentStyle: { backgroundColor: 'var(--cell)', border: 'none', borderRadius: '12px', boxShadow: '0 4px 16px rgba(0,0,0,0.12)', color: 'var(--label)', fontSize: '13px' },
    itemStyle: { color: 'var(--label)' },
    labelStyle: { color: 'var(--label-2)' },
  };
  const legendProps = {
    iconSize: 10,
    wrapperStyle: { fontSize: '13px', paddingTop: '8px' },
    formatter: (value) => <span style={{ color: 'var(--label-2)' }}>{value}</span>,
  };
  const chartTitle = "flex items-center gap-2 text-lg font-semibold text-label min-w-0";
  const chartIcon = "w-5 h-5 shrink-0 text-tint";
  const statCard = "min-w-0";
  const statLabel = "flex items-center gap-1.5 text-sm text-label-2 min-w-0";
  const statValue = "flex flex-wrap items-baseline gap-x-1 mt-1 text-3xl font-bold text-label tabular-nums";
  const statUnit = "text-base font-normal text-label-2";
  const statMeta = "text-footnote text-label-2 mt-1 tabular-nums break-words";
  const achRow = "flex items-center gap-3 min-h-11 px-4 py-3";
  const achIconWrap = "w-9 h-9 shrink-0 bg-tint-soft rounded-full flex items-center justify-center";
  const achIcon = "w-5 h-5 text-tint";
  const achTitle = "text-base font-semibold text-label break-words";
  const achText = "text-sm text-label-2 tabular-nums break-words";

  return (
    <div className="min-h-screen max-w-full overflow-x-hidden bg-grouped px-4 sm:px-6 lg:px-8 py-6">
      <div className="max-w-5xl w-full space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-3xl font-bold text-label break-words">
              {language === 'ro' ? 'Progresul Meu' : 'My Progress'}
            </h1>
            <p className="text-base text-label-2 mt-1">
              {language === 'ro'
                ? 'Urmărește evoluția și rezultatele tale'
                : 'Track your evolution and results'}
            </p>
          </div>
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-full sm:w-48 shrink-0" aria-label={language === 'ro' ? 'Perioadă' : 'Period'}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">
                {language === 'ro' ? 'Ultimele 7 zile' : 'Last 7 days'}
              </SelectItem>
              <SelectItem value="14">
                {language === 'ro' ? 'Ultimele 14 zile' : 'Last 14 days'}
              </SelectItem>
              <SelectItem value="30">
                {language === 'ro' ? 'Ultimele 30 zile' : 'Last 30 days'}
              </SelectItem>
              <SelectItem value="90">
                {language === 'ro' ? 'Ultimele 90 zile' : 'Last 90 days'}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Summary Statistics Cards */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Card className={statCard}>
            <CardContent className="p-4 sm:p-5">
              <div className={statLabel}>
                <TrendingDown className="w-4 h-4 shrink-0 text-tint" strokeWidth={1.75} aria-hidden="true" />
                <span className="min-w-0 break-words">{language === 'ro' ? 'Kg pierdute' : 'Weight Lost'}</span>
              </div>
              <div className={statValue}>
                <span>{totalWeightLost}</span>
                <span className={statUnit}>kg</span>
              </div>
              {weightToGo > 0 && (
                <div className={statMeta}>
                  {language === 'ro' ? 'Mai ai' : 'To go'}: {weightToGo} kg
                </div>
              )}
            </CardContent>
          </Card>

          <Card className={statCard}>
            <CardContent className="p-4 sm:p-5">
              <div className={statLabel}>
                <UtensilsCrossed className="w-4 h-4 shrink-0 text-tint" strokeWidth={1.75} aria-hidden="true" />
                <span className="min-w-0 break-words">{language === 'ro' ? 'Aderență mese' : 'Meal Adherence'}</span>
              </div>
              <div className={statValue}>
                <span>{mealAdherence}<span className={statUnit}>%</span></span>
              </div>
              <div className={statMeta}>
                {completedMeals}/{totalMeals} {language === 'ro' ? 'mese' : 'meals'}
              </div>
            </CardContent>
          </Card>

          <Card className={statCard}>
            <CardContent className="p-4 sm:p-5">
              <div className={statLabel}>
                <Droplets className="w-4 h-4 shrink-0 text-tint" strokeWidth={1.75} aria-hidden="true" />
                <span className="min-w-0 break-words">{language === 'ro' ? 'Apă/zi (medie)' : 'Water/day (avg)'}</span>
              </div>
              <div className={statValue}>
                <span>{averageWaterIntake}</span>
                <span className={statUnit}>
                  {language === 'ro' ? 'pahare' : 'glasses'}
                </span>
              </div>
              <div className={statMeta}>
                {language === 'ro' ? 'Aderență' : 'Adherence'}: {waterAdherence}%
              </div>
            </CardContent>
          </Card>

          <Card className={statCard}>
            <CardContent className="p-4 sm:p-5">
              <div className={statLabel}>
                <Award className="w-4 h-4 shrink-0 text-tint" strokeWidth={1.75} aria-hidden="true" />
                <span className="min-w-0 break-words">{language === 'ro' ? 'Aderență totală' : 'Overall Adherence'}</span>
              </div>
              <div className={statValue}>
                <span>{overallAdherence}<span className={statUnit}>%</span></span>
              </div>
              <div className={statMeta}>
                {language === 'ro' ? 'Exerciții' : 'Exercise'}: {exerciseAdherence}%
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Weight Progress Chart */}
        {weightChartData.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className={chartTitle}>
                <TrendingDown className={chartIcon} strokeWidth={1.75} aria-hidden="true" />
                <span className="min-w-0 break-words">{language === 'ro' ? 'Evoluția greutății' : 'Weight Progress'}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="px-2 sm:px-4">
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={weightChartData} margin={{ top: 8, right: 12, left: -4, bottom: 0 }}>
                  <CartesianGrid {...chartGrid} />
                  <XAxis
                    dataKey="date"
                    {...axisProps}
                    tickMargin={8}
                    minTickGap={16}
                  />
                  <YAxis
                    {...axisProps}
                    width={44}
                    domain={user?.target_weight ? [user.target_weight - 5, 'dataMax + 2'] : ['dataMin - 2', 'dataMax + 2']}
                  />
                  <Tooltip {...tooltipStyle} cursor={{ stroke: 'var(--separator)' }} />
                  <Legend {...legendProps} />
                  <Area
                    type="monotone"
                    dataKey="weight"
                    stroke="var(--tint)"
                    strokeWidth={2.5}
                    fill="var(--tint)"
                    fillOpacity={0.12}
                    dot={{ fill: 'var(--tint)', stroke: 'var(--cell)', strokeWidth: 1.5, r: 3 }}
                    activeDot={{ r: 5, fill: 'var(--tint)', stroke: 'var(--cell)' }}
                    name={language === 'ro' ? 'Greutate (kg)' : 'Weight (kg)'}
                  />
                  {user?.target_weight && (
                    <Line
                      type="monotone"
                      dataKey="target"
                      stroke="var(--label-2)"
                      strokeWidth={1.5}
                      strokeDasharray="5 5"
                      dot={false}
                      name={language === 'ro' ? 'Țintă' : 'Target'}
                    />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {/* Daily Activity Charts */}
        <div className="grid gap-6 md:grid-cols-2">
          {/* Meals & Water */}
          <Card>
            <CardHeader>
              <CardTitle className={chartTitle}>
                <UtensilsCrossed className={chartIcon} strokeWidth={1.75} aria-hidden="true" />
                <span className="min-w-0 break-words">{language === 'ro' ? 'Mese și hidratare zilnică' : 'Daily Meals & Hydration'}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="px-2 sm:px-4">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={dailyCompletionData} margin={{ top: 8, right: 16, left: -20, bottom: 0 }}>
                  <CartesianGrid {...chartGrid} />
                  <XAxis
                    dataKey="date"
                    {...axisProps}
                    tickMargin={8}
                    minTickGap={16}
                  />
                  <YAxis
                    {...axisProps}
                    width={44}
                  />
                  <Tooltip {...tooltipStyle} cursor={{ fill: 'var(--fill)' }} />
                  <Legend {...legendProps} />
                  <Bar
                    dataKey="meals"
                    fill="var(--tint)"
                    radius={[4, 4, 0, 0]}
                    name={language === 'ro' ? 'Mese (max 5)' : 'Meals (max 5)'}
                  />
                  <Bar
                    dataKey="water"
                    fill="var(--label-3)"
                    radius={[4, 4, 0, 0]}
                    name={language === 'ro' ? 'Apă (pahare)' : 'Water (glasses)'}
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Calories & Exercise */}
          <Card>
            <CardHeader>
              <CardTitle className={chartTitle}>
                <Flame className={chartIcon} strokeWidth={1.75} aria-hidden="true" />
                <span className="min-w-0 break-words">{language === 'ro' ? 'Calorii și exerciții' : 'Calories & Exercise'}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="px-2 sm:px-4">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={dailyCompletionData} margin={{ top: 8, right: 4, left: -8, bottom: 0 }}>
                  <CartesianGrid {...chartGrid} />
                  <XAxis
                    dataKey="date"
                    {...axisProps}
                    tickMargin={8}
                    minTickGap={16}
                  />
                  <YAxis
                    yAxisId="left"
                    {...axisProps}
                    width={48}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    {...axisProps}
                    width={36}
                    domain={[0, 1]}
                  />
                  <Tooltip {...tooltipStyle} cursor={{ fill: 'var(--fill)' }} />
                  <Legend {...legendProps} />
                  <Bar
                    yAxisId="left"
                    dataKey="calories"
                    fill="var(--tint)"
                    radius={[4, 4, 0, 0]}
                    name={language === 'ro' ? 'Calorii' : 'Calories'}
                  />
                  <Bar
                    yAxisId="right"
                    dataKey="exercise"
                    fill="var(--label-3)"
                    radius={[4, 4, 0, 0]}
                    name={language === 'ro' ? 'Exercițiu (da/nu)' : 'Exercise (yes/no)'}
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Weekly Adherence */}
        {weeklyData.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className={chartTitle}>
                <Calendar className={chartIcon} strokeWidth={1.75} aria-hidden="true" />
                <span className="min-w-0 break-words">{language === 'ro' ? 'Aderență săptămânală (%)' : 'Weekly Adherence (%)'}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="px-2 sm:px-4">
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={weeklyData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid {...chartGrid} />
                  <XAxis
                    dataKey="week"
                    {...axisProps}
                    tickMargin={8}
                  />
                  <YAxis
                    {...axisProps}
                    width={44}
                    domain={[0, 100]}
                  />
                  <Tooltip {...tooltipStyle} cursor={{ stroke: 'var(--separator)' }} />
                  <Legend {...legendProps} />
                  <Line
                    type="monotone"
                    dataKey="meals"
                    stroke="var(--tint)"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: 'var(--tint)', strokeWidth: 0 }}
                    name={language === 'ro' ? 'Mese' : 'Meals'}
                  />
                  <Line
                    type="monotone"
                    dataKey="water"
                    stroke="var(--label-2)"
                    strokeWidth={2}
                    dot={{ r: 3, fill: 'var(--label-2)', strokeWidth: 0 }}
                    name={language === 'ro' ? 'Apă' : 'Water'}
                  />
                  <Line
                    type="monotone"
                    dataKey="exercise"
                    stroke="var(--label-3)"
                    strokeWidth={2}
                    strokeDasharray="5 4"
                    dot={{ r: 3, fill: 'var(--label-3)', strokeWidth: 0 }}
                    name={language === 'ro' ? 'Exerciții' : 'Exercise'}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {/* Achievements Section */}
        <section className="min-w-0">
          <h2 className="ios-section-header">
            {language === 'ro' ? 'Realizări' : 'Achievements'}
          </h2>
          <div className="ios-list empty:hidden">
            {parseFloat(mealAdherence) >= 80 && (
              <div className={achRow}>
                <div className={achIconWrap}>
                  <UtensilsCrossed className={achIcon} strokeWidth={1.75} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className={achTitle}>
                    {language === 'ro' ? 'Mâncare Disciplinată' : 'Meal Master'}
                  </div>
                  <div className={achText}>
                    {mealAdherence}% {language === 'ro' ? 'aderență' : 'adherence'}
                  </div>
                </div>
              </div>
            )}

            {parseFloat(waterAdherence) >= 70 && (
              <div className={achRow}>
                <div className={achIconWrap}>
                  <Droplets className={achIcon} strokeWidth={1.75} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className={achTitle}>
                    {language === 'ro' ? 'Campion Hidratare' : 'Hydration Hero'}
                  </div>
                  <div className={achText}>
                    {waterAdherence}% {language === 'ro' ? 'zile cu 8+ pahare' : 'days with 8+ glasses'}
                  </div>
                </div>
              </div>
            )}

            {parseFloat(exerciseAdherence) >= 60 && (
              <div className={achRow}>
                <div className={achIconWrap}>
                  <Dumbbell className={achIcon} strokeWidth={1.75} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className={achTitle}>
                    {language === 'ro' ? 'Fitness Warrior' : 'Fitness Warrior'}
                  </div>
                  <div className={achText}>
                    {exerciseAdherence}% {language === 'ro' ? 'aderență exerciții' : 'exercise adherence'}
                  </div>
                </div>
              </div>
            )}

            {parseFloat(totalWeightLost) >= 2 && (
              <div className={achRow}>
                <div className={achIconWrap}>
                  <TrendingDown className={achIcon} strokeWidth={1.75} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className={achTitle}>
                    {language === 'ro' ? 'Scădere Notabilă' : 'Significant Loss'}
                  </div>
                  <div className={achText}>
                    {totalWeightLost} kg {language === 'ro' ? 'pierdute' : 'lost'}
                  </div>
                </div>
              </div>
            )}

            {parseFloat(overallAdherence) >= 75 && (
              <div className={achRow}>
                <div className={achIconWrap}>
                  <Award className={achIcon} strokeWidth={1.75} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className={achTitle}>
                    {language === 'ro' ? 'Campion Consistent' : 'Consistency Champion'}
                  </div>
                  <div className={achText}>
                    {overallAdherence}% {language === 'ro' ? 'aderență totală' : 'overall adherence'}
                  </div>
                </div>
              </div>
            )}

            {filteredCheckIns.length >= 7 && (
              <div className={achRow}>
                <div className={achIconWrap}>
                  <Calendar className={achIcon} strokeWidth={1.75} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className={achTitle}>
                    {language === 'ro' ? 'Tracking Dedicat' : 'Dedicated Tracker'}
                  </div>
                  <div className={achText}>
                    {filteredCheckIns.length} {language === 'ro' ? 'zile înregistrate' : 'days logged'}
                  </div>
                </div>
              </div>
            )}
          </div>

          {[mealAdherence, waterAdherence, exerciseAdherence].every(v => parseFloat(v) < 50) && (
            <div className="bg-cell rounded-[22px] text-center px-6 py-10 mt-3">
              <Award className="w-12 h-12 mx-auto mb-3 text-label-3" strokeWidth={1.75} aria-hidden="true" />
              <p className="text-lg font-semibold text-label break-words">
                {language === 'ro'
                  ? 'Continuă să urmărești progresul pentru a debloca realizări!'
                  : 'Keep tracking your progress to unlock achievements!'}
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
