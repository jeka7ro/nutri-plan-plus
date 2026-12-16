
import React, { useState, useEffect } from "react";
import localApi from "@/api/localClient";
import { api as base44 } from "@/api/apiAdapter"; // Pentru compatibilitate
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Scale, TrendingDown, TrendingUp, Target, Calendar, Trash2, Minus, Plus, ArrowUp, ArrowDown } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { format } from "date-fns";
import { ro } from "date-fns/locale";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function WeightTracking() {
  const [user, setUser] = useState(null);
  const [weight, setWeight] = useState("");
  const [mood, setMood] = useState("normal");
  const [notes, setNotes] = useState("");
  const [flashColor, setFlashColor] = useState(null); // 'red', 'green', null pentru animație subtilă
  const queryClient = useQueryClient();
  const { toast } = useToast();

  useEffect(() => {
    localApi.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: weightEntries = [] } = useQuery({
    queryKey: ['weightEntries'],
    queryFn: () => localApi.weight.list(),
  });

  // PRE-POPULEAZĂ greutatea cu ultima valoare salvată
  // PRIORITATE: weightEntries > user.current_weight
  useEffect(() => {
    if (weightEntries.length > 0) {
      // Folosește întotdeauna ultima greutate din istoric dacă există
      const lastWeight = weightEntries[0].weight;
      setWeight(parseFloat(lastWeight).toFixed(1));
      console.log('Pre-populat greutate din istoric:', lastWeight);
    } else if (user?.current_weight) {
      // Fallback la current_weight doar dacă nu există înregistrări
      setWeight(parseFloat(user.current_weight).toFixed(1));
      console.log('Pre-populat greutate din profil:', user.current_weight);
    }
  }, [weightEntries, user]);

  const addWeightMutation = useMutation({
    mutationFn: async (data) => {
      const result = await localApi.weight.add({
        weight: data.weight,
        date: data.date,
        notes: data.notes,
        mood: data.mood,
      });
      // Actualizează current_weight în profil pentru consistență
      if (user) {
        await localApi.auth.updateProfile({ current_weight: data.weight });
      }
      return result;
    },
    onSuccess: (savedEntry) => {
      queryClient.invalidateQueries(['weightEntries']);
      queryClient.invalidateQueries(['user']); // Reîncarcă user pentru current_weight actualizat
      if (savedEntry?.weight !== undefined && savedEntry?.weight !== null) {
        setWeight(parseFloat(savedEntry.weight).toFixed(1));
      }
      setNotes("");
      setMood("normal");
      toast({
        title: "Greutate salvată!",
        description: "Înregistrarea ta a fost adăugată cu succes.",
        duration: 3000,
      });
    },
  });

  const deleteWeightMutation = useMutation({
    mutationFn: async (id) => {
      await localApi.weight.delete(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['weightEntries']);
      toast({
        title: "Înregistrare ștearsă!",
        description: "Greutatea a fost ștearsă din istoric.",
        duration: 3000,
      });
    },
    onError: (error) => {
      toast({
        title: "Eroare",
        description: error.message || "Nu s-a putut șterge înregistrarea.",
        variant: "destructive",
        duration: 4000,
      });
    },
  });

  const handleDecrement = () => {
    const newWeight = Math.max(0, (parseFloat(weight) || 0) - 0.1).toFixed(1); // 0.1 increment!
    setWeight(newWeight);
    setFlashColor('green'); // VERDE = scade = BUN
    setTimeout(() => setFlashColor(null), 800);
    console.log('MINUS: Greutate scade cu 0.1 kg');
  };

  const handleIncrement = () => {
    const newWeight = ((parseFloat(weight) || 0) + 0.1).toFixed(1); // 0.1 increment!
    setWeight(newWeight);
    setFlashColor('red'); // ROȘU = crește = RĂU
    setTimeout(() => setFlashColor(null), 800);
    console.log('PLUS: Greutate crește cu 0.1 kg');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!weight) {
      toast({
        title: "Completează greutatea",
        description: "Te rog introdu greutatea înainte de a salva.",
        variant: "destructive",
        duration: 3000,
      });
      return;
    }

    // FIX: Convertește virgula în punct pentru parseFloat!
    const weightValue = parseFloat(String(weight).replace(',', '.'));
    
    console.log('Saving weight:', weight, '→', weightValue);
    
    if (isNaN(weightValue) || weightValue <= 0) {
      toast({
        title: "Greutate invalidă",
        description: "Te rog introdu o greutate validă.",
        variant: "destructive",
        duration: 3000,
      });
      return;
    }

    addWeightMutation.mutate({
      weight: weightValue,
      date: format(new Date(), 'yyyy-MM-dd'),
      mood,
      notes
    });
  };

  const chartData = weightEntries
    .slice()
    .reverse()
    .slice(-14)
    .map(entry => ({
      date: format(new Date(entry.date), 'dd MMM', { locale: ro }),
      weight: entry.weight
    }));

  const latestWeight = weightEntries[0];
  const previousWeight = weightEntries[1];
  const weightChange = latestWeight && previousWeight 
    ? (parseFloat(latestWeight.weight) - parseFloat(previousWeight.weight)).toFixed(1)
    : 0;

  const totalWeightLost = user?.current_weight && latestWeight?.weight
    ? (parseFloat(user.current_weight) - parseFloat(latestWeight.weight)).toFixed(1)
    : 0;

  const remainingWeight = latestWeight?.weight && user?.target_weight
    ? (parseFloat(latestWeight.weight) - parseFloat(user.target_weight)).toFixed(1)
    : 0;

  const moodEmojis = {
    excelent: "Excelent",
    bine: "Bine",
    normal: "Normal",
    obosit: "Obosit",
    slab: "Scăzut"
  };

  const chartTick = { fill: 'var(--label-2)', fontSize: 12 };
  const tooltipStyle = {
    contentStyle: { backgroundColor: 'var(--cell)', border: 'none', borderRadius: '12px', boxShadow: '0 4px 16px rgba(0,0,0,0.12)', color: 'var(--label)', fontSize: '13px' },
    itemStyle: { color: 'var(--label)' },
    labelStyle: { color: 'var(--label-2)' },
  };

  return (
    <div className="min-h-screen max-w-full overflow-x-hidden bg-grouped px-4 sm:px-6 lg:px-8 py-6">
      <div className="max-w-5xl w-full space-y-6">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold text-label break-words">Monitorizare Greutate</h1>
          <p className="text-base text-label-2 mt-1">Urmărește-ți progresul zilnic</p>
        </div>

        {/* 3 Carduri de Aceeași Dimensiune */}
        <div className="grid gap-3 sm:grid-cols-3">
          {/* Card 1: Greutate Curentă */}
          <Card className="min-w-0">
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-sm text-label-2 min-w-0 truncate">Greutate curentă</span>
                <Scale className="w-5 h-5 shrink-0 text-tint" strokeWidth={1.75} aria-hidden="true" />
              </div>
              <div className="text-3xl font-bold text-label tabular-nums">
                {latestWeight?.weight ? parseFloat(latestWeight.weight).toFixed(1) : (user?.current_weight ? parseFloat(user.current_weight).toFixed(1) : '-')}<span className="text-base font-normal text-label-2"> kg</span>
              </div>
              {weightChange !== 0 && (
                <div className={`flex items-start gap-1 mt-2 text-footnote tabular-nums min-w-0 ${
                  weightChange < 0 ? 'text-sys-green' : 'text-sys-red'
                }`}>
                  {weightChange < 0 ? <TrendingDown className="w-4 h-4 shrink-0 mt-px" strokeWidth={1.75} aria-hidden="true" /> : <TrendingUp className="w-4 h-4 shrink-0 mt-px" strokeWidth={1.75} aria-hidden="true" />}
                  <span className="min-w-0 break-words">{Math.abs(weightChange)} kg față de ultima înregistrare</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Card 2: Total Pierdut + Până la Țintă COMBINAT */}
          <Card className="min-w-0">
            <CardContent className="p-4 sm:p-5">
              <div className="divide-y divide-separator">
                {/* Total Pierdut */}
                <div className="flex items-baseline justify-between gap-2 pb-2">
                  <span className="text-sm text-label-2 min-w-0 truncate">Total pierdut</span>
                  <span className="text-2xl font-bold text-label tabular-nums whitespace-nowrap">{totalWeightLost}<span className="text-base font-normal text-label-2"> kg</span></span>
                </div>
                {/* Până la Țintă */}
                <div className="flex items-baseline justify-between gap-2 pt-2">
                  <span className="text-sm text-label-2 min-w-0 truncate">Până la țintă</span>
                  <span className="text-2xl font-bold text-label tabular-nums whitespace-nowrap">{remainingWeight > 0 ? remainingWeight : '0'}<span className="text-base font-normal text-label-2"> kg</span></span>
                </div>
              </div>
              <div className="text-footnote text-label-2 mt-2 tabular-nums">
                Țintă: {user?.target_weight ? parseFloat(user.target_weight).toFixed(1) : '-'} kg
              </div>
            </CardContent>
          </Card>

          {/* Card 3: IMC */}
          {(() => {
            const height = user?.height ? parseFloat(user.height) / 100 : null;
            const currentWeight = latestWeight?.weight ? parseFloat(latestWeight.weight) : (user?.current_weight ? parseFloat(user.current_weight) : null);
            const bmi = height && currentWeight ? (currentWeight / (height * height)) : null;
            
            let bmiCategory = '';
            let bmiColor = '';
            
            if (bmi) {
              if (bmi < 18.5) {
                bmiCategory = 'Subponderal';
                bmiColor = 'text-sys-orange';
              } else if (bmi >= 18.5 && bmi < 25) {
                bmiCategory = 'Normal';
                bmiColor = 'text-sys-green';
              } else if (bmi >= 25 && bmi < 30) {
                bmiCategory = 'Supraponderal';
                bmiColor = 'text-sys-orange';
              } else {
                bmiCategory = 'Obezitate';
                bmiColor = 'text-sys-red';
              }
            }
            
            return bmi ? (
              <Card className="min-w-0">
                <CardContent className="p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-sm text-label-2">IMC</span>
                    <Target className="w-5 h-5 shrink-0 text-tint" strokeWidth={1.75} aria-hidden="true" />
                  </div>
                  <div className="text-3xl font-bold text-label tabular-nums">
                    {bmi.toFixed(1)}
                  </div>
                  <div className={`text-sm font-semibold ${bmiColor} mt-1`}>
                    {bmiCategory}
                  </div>
                  <div className="text-footnote text-label-2 mt-1 tabular-nums">
                    {height && `${(height * 100).toFixed(0)} cm`}
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="min-w-0">
                <CardContent className="p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-sm text-label-2">IMC</span>
                    <Target className="w-5 h-5 shrink-0 text-label-3" strokeWidth={1.75} aria-hidden="true" />
                  </div>
                  <div className="text-3xl font-bold text-label">
                    -
                  </div>
                  <div className="text-footnote text-label-2 mt-1 break-words">
                    Completează înălțimea în profil
                  </div>
                </CardContent>
              </Card>
            );
          })()}
        </div>

        {/* Smart Weight Widget - iOS Style */}
        <Card className="overflow-hidden">
          <CardContent className="p-4 sm:p-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Header: Date + Prediction */}
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-label-2 text-footnote mb-1">
                    <Calendar className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    <span className="min-w-0 truncate">{format(new Date(), 'EEEE, d MMMM yyyy', { locale: ro })}</span>
                  </div>
                  <h2 className="text-xl font-bold text-label break-words">
                    Înregistrare greutate
                  </h2>
                </div>
                <div className="flex items-center gap-1.5 px-3 py-1.5 bg-tint-soft rounded-full shrink-0">
                  <Scale className="w-4 h-4 text-tint" strokeWidth={1.75} aria-hidden="true" />
                  <span className="text-sm font-semibold text-tint-text tabular-nums">
                    {latestWeight ? parseFloat(latestWeight.weight).toFixed(1) : user?.current_weight || '-'} kg
                  </span>
                </div>
              </div>

              {/* GREUTATEA IDEALĂ (bazată pe înălțime, vârstă, sex) */}
              {(() => {
                // Calculăm greutatea ideală bazată pe BMI sănătos (20-25)
                const height = user?.height ? parseFloat(user.height) / 100 : null; // cm -> m
                const age = user?.birth_date ? new Date().getFullYear() - new Date(user.birth_date).getFullYear() : null;
                const gender = user?.gender || 'other';
                
                if (!height || height < 1.2 || height > 2.5) {
                  return (
                    <div className="p-4 bg-tint-soft rounded-[14px]">
                      <div className="flex items-center gap-2 mb-1">
                        <Target className="w-5 h-5 shrink-0 text-tint" strokeWidth={1.75} aria-hidden="true" />
                        <span className="text-base font-semibold text-label">Greutatea ta ideală</span>
                      </div>
                      <p className="text-sm text-label-2 break-words">
                        Completează înălțimea în profil pentru a vedea greutatea ta ideală!
                      </p>
                    </div>
                  );
                }
                
                // BMI sănătos: 20-25 (ajustat ușor pentru vârstă/sex)
                let minBMI = 20;
                let maxBMI = 25;
                
                // Ajustări pentru vârstă (opțional)
                if (age && age > 50) {
                  minBMI = 21; // Peste 50 ani, BMI ușor mai mare e OK
                  maxBMI = 26;
                }
                
                const idealWeightMin = (minBMI * height * height).toFixed(1);
                const idealWeightMax = (maxBMI * height * height).toFixed(1);
                const currentWeight = latestWeight?.weight ? parseFloat(latestWeight.weight) : (user?.current_weight ? parseFloat(user.current_weight) : 0);
                const currentBMI = currentWeight / (height * height);
                
                let message = '';
                let emoji = '';
                
                if (currentBMI < minBMI) {
                  emoji = '⬆️';
                  message = `Ești sub greutatea ideală. Ar fi sănătos să ajungi în range-ul ${idealWeightMin}-${idealWeightMax} kg.`;
                } else if (currentBMI > maxBMI) {
                  emoji = '⬇️';
                  message = `Ai depășit greutatea ideală. Obiectivul tău de ${user?.target_weight || idealWeightMin} kg e excelent!`;
                } else {
                  emoji = '';
                  message = `Felicitări! Ești în range-ul sănătos (IMC ${currentBMI.toFixed(1)}). Menține-te!`;
                }

                const DirectionIcon = emoji === '⬆️' ? ArrowUp : emoji === '⬇️' ? ArrowDown : null;

                return (
                  <div className="p-4 bg-tint-soft rounded-[14px] space-y-2">
                    <div className="flex items-center gap-2">
                      <Target className="w-5 h-5 shrink-0 text-tint" strokeWidth={1.75} aria-hidden="true" />
                      <span className="text-base font-semibold text-label">Greutatea ta ideală</span>
                    </div>
                    <p className="flex items-start gap-1.5 text-sm text-label break-words">
                      {DirectionIcon && <DirectionIcon className="w-4 h-4 shrink-0 mt-0.5 text-tint" strokeWidth={1.75} aria-hidden="true" />}
                      <span className="min-w-0">{message}</span>
                    </p>
                    <div className="text-footnote text-label-2 bg-cell px-3 py-2 rounded-[10px] tabular-nums break-words">
                      Interval recomandat (IMC 20-25): <strong className="font-semibold text-label">{idealWeightMin}-{idealWeightMax} kg</strong>
                      {age && ` • Vârstă: ${age} ani`}
                      {height && ` • Înălțime: ${(height * 100).toFixed(0)} cm`}
                    </div>
                  </div>
                );
              })()}

              {/* Weight Input - Centered & Prominent */}
              <div className="space-y-3">
                <Label htmlFor="weight" className="text-center block text-base font-semibold text-label">
                  Greutatea de astăzi
                </Label>
                  
                {/* Mobile & Desktop: iOS-style increment/decrement */}
                <div className="flex items-center justify-center gap-3 sm:gap-5">
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    aria-label="Scade greutatea cu 0,1 kg"
                    className="h-12 w-12 sm:h-14 sm:w-14 shrink-0 text-tint-text [&_svg]:size-6"
                    onClick={handleDecrement}
                  >
                    <Minus strokeWidth={1.75} aria-hidden="true" />
                  </Button>
                      
                  <div className="text-center min-w-0 text-4xl sm:text-5xl">
                    <Input
                      id="weight"
                      name="weight"
                      type="number"
                      step="0.1"
                      value={weight}
                      onChange={(e) => setWeight(e.target.value)}
                      placeholder="75.5"
                      className={`text-center !text-4xl sm:!text-5xl font-bold tabular-nums h-20 w-32 sm:w-44 px-2 bg-fill border-0 rounded-[14px] transition-[box-shadow,color] duration-300 ${
                        flashColor === 'red' 
                          ? 'ring-2 ring-sys-red text-sys-red' 
                          : flashColor === 'green'
                          ? 'ring-2 ring-sys-green text-sys-green'
                          : 'text-label'
                      }`}
                    />
                    <p className="text-sm text-label-2 mt-2">kilogramе</p>
                  </div>
                      
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    aria-label="Crește greutatea cu 0,1 kg"
                    className="h-12 w-12 sm:h-14 sm:w-14 shrink-0 text-tint-text [&_svg]:size-6"
                    onClick={handleIncrement}
                  >
                    <Plus strokeWidth={1.75} aria-hidden="true" />
                  </Button>
                </div>
              </div>

              {/* Notes - Compact */}
              <div className="space-y-2">
                <Label htmlFor="notes" className="text-sm text-label-2">Notițe (opțional)</Label>
                <Textarea
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Observații despre zi, mâncare, exerciții..."
                  rows={2}
                />
              </div>
              <Button 
                type="submit" 
                size="lg"
                className="w-full"
                disabled={addWeightMutation.isPending}
              >
                <Scale strokeWidth={1.75} aria-hidden="true" />
                {addWeightMutation.isPending ? 'Se salvează...' : 'Salvează înregistrarea'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Chart */}
        {chartData.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-label">Evoluția ultimele 14 zile</CardTitle>
            </CardHeader>
            <CardContent className="px-2 sm:px-4">
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={chartData} margin={{ top: 8, right: 12, left: -4, bottom: 0 }}>
                  <CartesianGrid stroke="var(--separator)" strokeWidth={0.5} vertical={false} />
                  <XAxis dataKey="date" tick={chartTick} axisLine={false} tickLine={false} tickMargin={8} minTickGap={16} />
                  <YAxis tick={chartTick} axisLine={false} tickLine={false} width={44} domain={['dataMin - 2', 'dataMax + 2']} />
                  <Tooltip {...tooltipStyle} cursor={{ stroke: 'var(--separator)' }} />
                  <Line type="monotone" dataKey="weight" stroke="var(--tint)" strokeWidth={2.5} dot={{ fill: 'var(--tint)', stroke: 'var(--cell)', strokeWidth: 1.5, r: 3.5 }} activeDot={{ r: 5, fill: 'var(--tint)', stroke: 'var(--cell)' }} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {/* History */}
        <section className="min-w-0">
          <h2 className="ios-section-header">Istoric înregistrări</h2>
          {weightEntries.length > 0 ? (
            <div className="ios-list">
              {weightEntries.map((entry) => (
                <div 
                  key={entry.id}
                  className="flex items-center gap-3 min-h-11 pl-4 pr-2 py-3"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                      <span className="text-base font-semibold text-label tabular-nums">{entry.weight} kg</span>
                      {moodEmojis[entry.mood] && (
                        <span className="text-footnote text-label-2 bg-fill rounded-full px-2 py-0.5">{moodEmojis[entry.mood]}</span>
                      )}
                    </div>
                    <div className="text-footnote text-label-2 flex items-center gap-1 mt-0.5 tabular-nums">
                      <Calendar className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                      {format(new Date(entry.date), "d MMMM yyyy", { locale: ro })}
                    </div>
                    {entry.notes && (
                      <div className="text-sm text-label-2 mt-1 break-words">{entry.notes}</div>
                    )}
                  </div>
                  
                  {/* BUTON DELETE */}
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Șterge înregistrarea"
                    className="shrink-0 text-sys-red"
                    onClick={() => {
                      if (window.confirm('Sigur vrei să ștergi această înregistrare?')) {
                        deleteWeightMutation.mutate(entry.id);
                      }
                    }}
                    disabled={deleteWeightMutation.isPending}
                  >
                    <Trash2 strokeWidth={1.75} aria-hidden="true" />
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-cell rounded-[22px] text-center px-6 py-10">
              <Scale className="w-12 h-12 mx-auto mb-3 text-label-3" strokeWidth={1.75} aria-hidden="true" />
              <p className="text-lg font-semibold text-label">Încă nu ai înregistrări.</p>
              <p className="text-sm text-label-2 mt-1">Adaugă prima ta înregistrare de greutate!</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
