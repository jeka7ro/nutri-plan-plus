import React, { useState, useEffect, useMemo, useCallback } from "react";
import localApi from "@/api/localClient";
import { api as base44 } from "@/api/apiAdapter"; // Pentru compatibilitate cu cod vechi
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Coffee, Apple, UtensilsCrossed, Cookie, Moon,
  Droplets, Dumbbell, ChevronLeft, ChevronRight,
  CheckCircle2, Circle, Settings, Leaf, Info, Star, Heart, Flame, ChefHat, Target, Activity, Pencil, X, Check
} from "lucide-react";
import { format, differenceInDays, addDays } from "date-fns";
import { ro, enUS } from "date-fns/locale";
import { Progress } from "@/components/ui/progress";
import { useLanguage } from "../components/LanguageContext";
import DietaryPreferencesModal from "../components/DietaryPreferencesModal";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import FoodIngredientPicker from "@/components/FoodIngredientPicker";
import { getPhaseInfo, getCurrentPhase, isRecipeValidForPhase } from "../utils/phaseUtils";


// Use centralized phase info from utils
const getPhaseInfoWithColors = (phase, language) => {
  const baseInfo = getPhaseInfo(phase, language);
  const colorMap = {
    1: { color: "bg-sys-orange", bgColor: "bg-fill", textColor: "text-sys-orange" },
    2: { color: "bg-tint", bgColor: "bg-fill", textColor: "text-tint-text" },
    3: { color: "bg-sys-purple", bgColor: "bg-fill", textColor: "text-sys-purple" }
  };
  
  // Extract localized strings from baseInfo
  const localizedName = baseInfo?.name && typeof baseInfo.name === 'object' 
    ? (baseInfo.name[language] || baseInfo.name.en || '') 
    : (baseInfo?.name || '');
  
  const localizedDescription = baseInfo?.description && typeof baseInfo.description === 'object'
    ? (baseInfo.description[language] || baseInfo.description.en || '')
    : (baseInfo?.description || '');
  
  return { 
    ...baseInfo, 
    ...colorMap[phase],
    name: localizedName,
    description: localizedDescription
  };
};

export default function DailyPlan() {
  const { t, language } = useLanguage();
  const [user, setUser] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [notes, setNotes] = useState("");
  const [showPreferencesModal, setShowPreferencesModal] = useState(false);
  const [selectedMealDetail, setSelectedMealDetail] = useState(null);
  const [exerciseType, setExerciseType] = useState("walking");
  const [exerciseDuration, setExerciseDuration] = useState(30);
  const [editingMeal, setEditingMeal] = useState(null); // Track which meal is being edited
  const [expandedMeals, setExpandedMeals] = useState({}); // Track which meals show all options
  const [exercises, setExercises] = useState([]); // Array de exerciții: [{type, duration, calories}, ...]
  const [activeRecipeTab, setActiveRecipeTab] = useState({}); // Track active tab for each meal: { breakfast: 'standard', lunch: 'mine', ... }
  const [showAddRecipeDialog, setShowAddRecipeDialog] = useState(false);
  const [newRecipeForMealType, setNewRecipeForMealType] = useState(null);
  const [newRecipeData, setNewRecipeData] = useState({
    name: '',
    description: '',
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    phases: [],
  });
  const [recipeIngredients, setRecipeIngredients] = useState([]); // Array de {id, name, quantity, calories, protein, carbs, fat}
  const [isSearchingOnline, setIsSearchingOnline] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    localApi.auth.me().then(userData => {
      setUser(userData);
      if (userData && userData.is_vegetarian === undefined && userData.allergies === undefined) {
        setShowPreferencesModal(true);
      }
    }).catch(() => {});
  }, []);

  const { data: checkIn } = useQuery({
    queryKey: ['checkIn', format(selectedDate, 'yyyy-MM-dd')],
    queryFn: async () => {
      const targetDate = format(selectedDate, 'yyyy-MM-dd');

      // Folosim list() (endpoint stabil) și filtrăm pe front-end pe baza datei,
      // normalizând atât data din DB cât și targetDate la yyyy-MM-dd
      const allCheckIns = await localApi.checkins.list();

      const normalizeDate = (value) => {
        if (!value) return null;
        try {
          // Dacă e deja string yyyy-MM-dd, îl returnăm direct
          if (typeof value === 'string' && value.length === 10 && value.includes('-')) {
            return value;
          }
          const d = new Date(value);
          if (Number.isNaN(d.getTime())) return null;
          return format(d, 'yyyy-MM-dd');
        } catch {
          return null;
        }
      };

      const result = Array.isArray(allCheckIns)
        ? allCheckIns.find((c) => normalizeDate(c.date) === targetDate) || null
        : null;

      // Return empty object if no check-in exists to avoid undefined errors
      return result || {
        breakfast_completed: false,
        snack1_completed: false,
        lunch_completed: false,
        snack2_completed: false,
        dinner_completed: false,
        exercise_completed: false,
        water_intake: 0,
        date: targetDate,
      };
    },
  });

  const { data: checkIns = [] } = useQuery({
    queryKey: ['allCheckIns'],
    queryFn: async () => {
      if (!user?.email || !user?.start_date) return [];
      // FIXAT: folosește localApi.checkins.list() pentru PostgreSQL
      return await localApi.checkins.list();
    },
    enabled: !!user?.email && !!user?.start_date,
    staleTime: 0, // NU cache - sincronizare instant cu Dashboard
    refetchOnMount: 'always', // Refetch mereu când componenta se montează
  });

  const { data: recipes = [] } = useQuery({
    queryKey: ['recipes'],
    queryFn: () => localApi.recipes.list(),
    staleTime: 0, // No cache - always fetch fresh data to show updated images
    refetchOnMount: 'always',
  });

  const { data: myRecipes = [] } = useQuery({
    queryKey: ['myRecipes'],
    queryFn: () => localApi.userRecipes.list(),
    enabled: !!user,
  });

  const { data: friendsRecipes = [] } = useQuery({
    queryKey: ['friendsRecipes'],
    queryFn: () => localApi.userRecipes.friendsRecipes(),
    enabled: !!user,
  });

  // CREATE NEW RECIPE mutation
  const createRecipeMutation = useMutation({
    mutationFn: async (recipeData) => {
      return await localApi.userRecipes.create(recipeData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['myRecipes']);
      setShowAddRecipeDialog(false);
      setNewRecipeData({ name: '', description: '', calories: 0, protein: 0, carbs: 0, fat: 0, phases: [] });
      setNewRecipeForMealType(null);
      toast({ title: language === 'ro' ? 'Rețetă salvată' : 'Recipe added', description: language === 'ro' ? 'Rețeta a fost adăugată în catalog.' : 'Recipe has been added.' });
    },
    onError: (error) => {
      toast({
        title: language === 'ro' ? 'Eroare' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  });

  const handleOpenAddRecipeDialog = (mealType) => {
    const currentPhase = getCurrentPhase(getCurrentDay());
    setNewRecipeForMealType(mealType);
    setNewRecipeData({
      name: '',
      description: '',
      meal_type: mealType,
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      phases: [currentPhase], // Pre-select current phase
    });
    setRecipeIngredients([]); // Reset ingredients
    setShowAddRecipeDialog(true);
  };

  const handleAddIngredient = (ingredient) => {
    setRecipeIngredients(prev => [...prev, ingredient]);
    
    // Auto-calculate macros din toate ingredientele
    const totalCalories = recipeIngredients.reduce((sum, ing) => sum + ing.calories, 0) + ingredient.calories;
    const totalProtein = recipeIngredients.reduce((sum, ing) => sum + ing.protein, 0) + ingredient.protein;
    const totalCarbs = recipeIngredients.reduce((sum, ing) => sum + ing.carbs, 0) + ingredient.carbs;
    const totalFat = recipeIngredients.reduce((sum, ing) => sum + ing.fat, 0) + ingredient.fat;
    
    setNewRecipeData(prev => ({
      ...prev,
      calories: Math.round(totalCalories),
      protein: Math.round(totalProtein),
      carbs: Math.round(totalCarbs),
      fat: Math.round(totalFat),
    }));
  };

  const handleRemoveIngredient = (index) => {
    const removed = recipeIngredients[index];
    const updatedIngredients = recipeIngredients.filter((_, i) => i !== index);
    setRecipeIngredients(updatedIngredients);
    
    // Recalculează macros fără ingredient-ul șters
    const totalCalories = updatedIngredients.reduce((sum, ing) => sum + ing.calories, 0);
    const totalProtein = updatedIngredients.reduce((sum, ing) => sum + ing.protein, 0);
    const totalCarbs = updatedIngredients.reduce((sum, ing) => sum + ing.carbs, 0);
    const totalFat = updatedIngredients.reduce((sum, ing) => sum + ing.fat, 0);
    
    setNewRecipeData(prev => ({
      ...prev,
      calories: Math.round(totalCalories),
      protein: Math.round(totalProtein),
      carbs: Math.round(totalCarbs),
      fat: Math.round(totalFat),
    }));
  };

  // CAUTĂ ONLINE nutriție + imagine
  const handleSearchOnline = async () => {
    if (!newRecipeData.name.trim()) {
      toast({ title: language === 'ro' ? 'Atenție' : 'Warning', description: language === 'ro' ? 'Introdu mai întâi numele rețetei!' : 'Enter recipe name first!', variant: 'destructive' });
      return;
    }

    setIsSearchingOnline(true);

    try {
      // 1. Căutare imagine pe Unsplash
      const unsplashQuery = newRecipeData.name.toLowerCase();
      const unsplashUrl = `https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&q=${encodeURIComponent(unsplashQuery)}`;
      
      // 2. Estimare macros bazată pe meal type și keywords
      const recipeName = newRecipeData.name.toLowerCase();
      let estimatedCalories = 300;
      let estimatedProtein = 20;
      let estimatedCarbs = 30;
      let estimatedFat = 10;

      // Estimări inteligente bazate pe keywords
      if (/salată|salad|vegetarian/i.test(recipeName)) {
        estimatedCalories = 250;
        estimatedProtein = 15;
        estimatedCarbs = 20;
        estimatedFat = 12;
      } else if (/pui|chicken|curcan|turkey/i.test(recipeName)) {
        estimatedCalories = 350;
        estimatedProtein = 35;
        estimatedCarbs = 25;
        estimatedFat = 12;
      } else if (/pește|fish|somon|salmon|ton|tuna/i.test(recipeName)) {
        estimatedCalories = 320;
        estimatedProtein = 30;
        estimatedCarbs = 15;
        estimatedFat = 15;
      } else if (/smoothie|shake/i.test(recipeName)) {
        estimatedCalories = 280;
        estimatedProtein = 25;
        estimatedCarbs = 45;
        estimatedFat = 2;
      } else if (/omletă|omleta|omelette|ouă|oua|eggs/i.test(recipeName)) {
        estimatedCalories = 220;
        estimatedProtein = 18;
        estimatedCarbs = 8;
        estimatedFat = 14;
      } else if (/avocado|nuci|nuts|seeds/i.test(recipeName)) {
        estimatedCalories = 380;
        estimatedProtein = 10;
        estimatedCarbs = 20;
        estimatedFat = 28;
      }

      // Ajustare pe meal type
      if (newRecipeForMealType === 'snack1' || newRecipeForMealType === 'snack2') {
        estimatedCalories = Math.round(estimatedCalories * 0.4); // Snack = 40% din masă principală
        estimatedProtein = Math.round(estimatedProtein * 0.4);
        estimatedCarbs = Math.round(estimatedCarbs * 0.4);
        estimatedFat = Math.round(estimatedFat * 0.4);
      }

      setNewRecipeData(prev => ({
        ...prev,
        calories: estimatedCalories,
        protein: estimatedProtein,
        carbs: estimatedCarbs,
        fat: estimatedFat,
        image_url: unsplashUrl,
      }));

      alert(language === 'ro' 
        ? 'Date estimate completate! Verifică și ajustează dacă e nevoie.' 
        : 'Estimated data filled! Verify and adjust if needed.');

    } catch (error) {
      console.error('Error searching online:', error);
      toast({ title: language === 'ro' ? 'Eroare căutare' : 'Search error', description: language === 'ro' ? 'Nu s-au putut prelua datele online.' : 'Could not fetch online data.', variant: 'destructive' });
    } finally {
      setIsSearchingOnline(false);
    }
  };

  const handleSaveNewRecipe = () => {
    if (!newRecipeData.name.trim()) {
      toast({ title: language === 'ro' ? 'Atenție' : 'Warning', description: language === 'ro' ? 'Numele rețetei este obligatoriu!' : 'Recipe name is required!', variant: 'destructive' });
      return;
    }
    if (newRecipeData.phases.length === 0) {
      toast({ title: language === 'ro' ? 'Atenție' : 'Warning', description: language === 'ro' ? 'Selectează cel puțin o fază!' : 'Select at least one phase!', variant: 'destructive' });
      return;
    }
    
    // Include ingredients în description automat
    const ingredientsText = recipeIngredients.map(ing => `${ing.name} - ${ing.quantity}${ing.unit}`).join(', ');
    const finalDescription = ingredientsText 
      ? `${ingredientsText}\n\n${newRecipeData.description}`
      : newRecipeData.description;
    
    createRecipeMutation.mutate({
      ...newRecipeData,
      description: finalDescription,
    });
  };

  const togglePhaseForNewRecipe = (phase) => {
    setNewRecipeData(prev => ({
      ...prev,
      phases: prev.phases.includes(phase)
        ? prev.phases.filter(p => p !== phase)
        : [...prev.phases, phase]
    }));
  };

  useEffect(() => {
    if (checkIn) {
      // Încarcă exercițiile din checkIn
      if (checkIn.exercises && Array.isArray(checkIn.exercises)) {
        setExercises(checkIn.exercises);
      } else if (checkIn.exercise_type) {
        // Backward compatibility - convertește exercițiul vechi în array
        setExercises([{
          type: checkIn.exercise_type,
          duration: checkIn.exercise_duration || 30,
          calories: checkIn.exercise_calories_burned || 0
        }]);
      } else {
        setExercises([]);
      }
      
      if (checkIn.exercise_type) setExerciseType(checkIn.exercise_type);
      if (checkIn.exercise_duration) setExerciseDuration(checkIn.exercise_duration);
      setNotes(checkIn.notes || ""); // Prevent null value
    } else {
      setNotes("");
      setExercises([]);
    }
  }, [checkIn]);

  const updateCheckInMutation = useMutation({
    mutationFn: async (data) => {
      // FIXAT: folosește localApi.checkins.upsert() pentru PostgreSQL
      console.log('TRIMIT REQUEST LA BACKEND:', data);
      try {
        const result = await localApi.checkins.upsert(data);
        console.log('BACKEND RĂSPUNS SUCCESS:', result);
        return result;
      } catch (error) {
        console.error('BACKEND RĂSPUNS ERROR:', error);
        throw error;
      }
    },
    onSuccess: (newData) => {
      // Update the specific checkIn cache IMEDIAT
      queryClient.setQueryData(['checkIn', format(selectedDate, 'yyyy-MM-dd')], newData);

      // Actualizează și lista globală de check-ins (dashboard/Admin)
      queryClient.setQueryData(['allCheckIns'], (old = []) => {
        const dateKey = newData?.date ? format(new Date(newData.date), 'yyyy-MM-dd') : format(selectedDate, 'yyyy-MM-dd');
        const filtered = old.filter((item) => {
          const itemDate = item?.date ? format(new Date(item.date), 'yyyy-MM-dd') : null;
          return itemDate !== dateKey;
        });
        return [newData, ...filtered];
      });

      // Invalidează explicit cache-ul pentru a forța refresh pe Dashboard
      queryClient.invalidateQueries(['allCheckIns']);
      
      console.log('CACHE ACTUALIZAT ȘI INVALIDAT:', newData);
    },
    onError: (error) => {
      console.error('MUTATION ERROR:', error);
      toast({
        title: language === 'ro' ? "Eroare" : "Error",
        description: error.message || (language === 'ro' ? "Nu s-a putut salva modificarea" : "Could not save changes"),
        variant: "destructive",
        duration: 5000,
      });
    }
  });

  const getCurrentDay = useCallback(() => {
    if (!user?.start_date) return 1;
    const startDate = new Date(user.start_date);
    const daysPassed = differenceInDays(selectedDate, startDate) + 1;
    return Math.min(Math.max(daysPassed, 1), 28);
  }, [user?.start_date, selectedDate]);

  // Using centralized getCurrentPhase from utils

  // MEMOIZE expensive filtering operations
  const filterMealOptions = useCallback((options) => {
    if (!user) return options;

    // Parse dietary_preferences from string
    const isVegetarian = user.dietary_preferences?.includes('vegetarian') || false;
    const isVegan = user.dietary_preferences?.includes('vegan') || false;
    
    // Parse allergies from string to array
    const userAllergies = user.allergies ? user.allergies.split(',').map(a => a.trim()) : [];

    return options.filter(option => {
      // PERMISIV: Dacă rețeta NU are carne/pește explicit, e OK pentru vegetarieni
      if (isVegetarian && option.is_vegetarian === false) {
        // DOAR dacă explicit marcat ca NON-vegetarian
        return false;
      }
      
      // PERMISIV: Dacă rețeta NU are produse animale explicit, e OK pentru vegani
      if (isVegan && option.is_vegan === false) {
        // DOAR dacă explicit marcat ca NON-vegan
        return false;
      }
      
      // ALLERGEN CHECK
      if (userAllergies.length > 0) {
        const hasAllergen = option.allergens?.some(allergen =>
          userAllergies.includes(allergen)
        );
        if (hasAllergen) {
          return false;
        }
      }
      
      // Recipe passes all filters
      return true;
    });
  }, [user]);

  const scoreMealOption = useCallback((option) => {
    if (!user?.favorite_foods || user.favorite_foods.length === 0) return 0;

    let score = 0;
    user.favorite_foods.forEach(favorite => {
      const favLower = favorite.toLowerCase();
      const optionKeywords = option.keywords?.map(k => k.toLowerCase()) || [];
      const optionNameEn = option.name.toLowerCase();
      const optionNameRo = option.name_ro.toLowerCase();

      if (optionKeywords.some(keyword => keyword.includes(favLower) || favLower.includes(keyword))) {
        score += 2;
      } else if (optionNameEn.includes(favLower) || optionNameRo.includes(favLower)) {
        score += 1;
      }
    });
    return score;
  }, [user?.favorite_foods]);

  const sortMealOptionsByFavorites = useCallback((options) => {
    return [...options].sort((a, b) => scoreMealOption(b) - scoreMealOption(a));
  }, [scoreMealOption]);

  const calculateCaloriesBurned = useCallback((type, duration) => {
    const caloriesPerMinute = {
      walking: 3.5,
      running: 9,
      circuit: 8,
      body_pump: 7,
      basic_workout: 6
    };
    return Math.round((caloriesPerMinute[type] || 6) * duration);
  }, []);

  const currentDay = getCurrentDay();
  const currentPhase = getCurrentPhase(currentDay);
  const phase = getPhaseInfoWithColors(currentPhase, language);

  // Define meals FIRST (used in callbacks)
  const meals = useMemo(() => [
    { key: 'breakfast_completed', icon: Coffee, label: t('breakfast'), mealType: 'breakfast' },
    { key: 'snack1_completed', icon: Apple, label: t('snack1'), mealType: 'snack1' },
    { key: 'lunch_completed', icon: UtensilsCrossed, label: t('lunch'), mealType: 'lunch' },
    { key: 'snack2_completed', icon: Cookie, label: t('snack2'), mealType: 'snack2' },
    { key: 'dinner_completed', icon: Moon, label: t('dinner'), mealType: 'dinner' },
  ], [t]);

  const getOptionDisplayName = useCallback((option) => {
    if (!option) return '';
    if (language === 'ro') {
      if (option.name_ro && option.name_ro.trim()) return option.name_ro;
      if (option.name && option.name.trim()) return option.name;
      if (option.name_en && option.name_en.trim()) return option.name_en;
      if (option.title && option.title.trim()) return option.title;
      if (option.alt_name && option.alt_name.trim()) return option.alt_name;
    } else {
      if (option.name_en && option.name_en.trim()) return option.name_en;
      if (option.name && option.name.trim()) return option.name;
      if (option.name_ro && option.name_ro.trim()) return option.name_ro;
      if (option.title && option.title.trim()) return option.title;
      if (option.alt_name && option.alt_name.trim()) return option.alt_name;
    }
    return option.display_name || option.id || (language === 'ro' ? 'Rețetă' : 'Recipe');
  }, [language]);

  const resolveRecipeByName = useCallback((name) => {
    if (!name) return null;
    const pools = [recipes, myRecipes, friendsRecipes].filter(Boolean);
    for (const collection of pools) {
      const found = collection.find((recipe) => getOptionDisplayName(recipe) === name);
      if (found) {
        return found;
      }
    }
    return null;
  }, [recipes, myRecipes, friendsRecipes, getOptionDisplayName]);

  // OPTIMIZED: Batch all updates together - selectarea unei opțiuni = marcarea ca FINALIZAT
  const handleMealSelection = useCallback((mealType, option) => {
    console.log('CLICK SELECȚIE MASĂ!', { mealType, optionName: option.name_ro });
    
    const mealTypeMap = {
      'breakfast': { key: 'breakfast_option', imageKey: 'breakfast_image', caloriesKey: 'breakfast_calories', quantityKey: 'breakfast_quantity', completedKey: 'breakfast_completed' },
      'snack1': { key: 'snack1_option', imageKey: 'snack1_image', caloriesKey: 'snack1_calories', quantityKey: 'snack1_quantity', completedKey: 'snack1_completed' },
      'lunch': { key: 'lunch_option', imageKey: 'lunch_image', caloriesKey: 'lunch_calories', quantityKey: 'lunch_quantity', completedKey: 'lunch_completed' },
      'snack2': { key: 'snack2_option', imageKey: 'snack2_image', caloriesKey: 'snack2_calories', quantityKey: 'snack2_quantity', completedKey: 'snack2_completed' },
      'dinner': { key: 'dinner_option', imageKey: 'dinner_image', caloriesKey: 'dinner_calories', quantityKey: 'dinner_quantity', completedKey: 'dinner_completed' }
    };

    const mapping = mealTypeMap[mealType];
    if (!mapping) {
      console.error('Mapping NU GĂSIT pentru:', mealType);
      return;
    }

    const optionName = getOptionDisplayName(option);
    const quantity = checkIn?.[mapping.quantityKey] || 1;

    const updatedFields = {
      [mapping.key]: optionName,
      [mapping.imageKey]: option.image_url,
      [mapping.caloriesKey]: option.calories * quantity,
      [mapping.quantityKey]: quantity,
      [mapping.completedKey]: true, // AUTO-FINALIZEAZĂ când selectezi rețetă!
    };

    const tempCheckIn = { ...(checkIn || {}), ...updatedFields };

    const totalCalories = meals.reduce((sum, m) => {
      const currentMealMapping = mealTypeMap[m.mealType];
      const mealCalKey = currentMealMapping ? currentMealMapping.caloriesKey : null;
      return sum + (tempCheckIn[mealCalKey] || 0);
    }, 0);

    const dataToSend = {
      ...tempCheckIn,
      date: format(selectedDate, 'yyyy-MM-dd'),
      day_number: getCurrentDay(),
      phase: currentPhase,
      total_calories: totalCalories
    };
    
    console.log('TRIMIT LA BACKEND:', dataToSend);
    updateCheckInMutation.mutate(dataToSend);
  }, [checkIn, updateCheckInMutation, meals, selectedDate, currentPhase, getOptionDisplayName]);

  // DESELECT meal - șterge selecția și permite alegerea altei opțiuni
  const handleMealDeselect = useCallback((mealType) => {
    const mealTypeMap = {
      'breakfast': { key: 'breakfast_option', imageKey: 'breakfast_image', caloriesKey: 'breakfast_calories', quantityKey: 'breakfast_quantity', completedKey: 'breakfast_completed' },
      'snack1': { key: 'snack1_option', imageKey: 'snack1_image', caloriesKey: 'snack1_calories', quantityKey: 'snack1_quantity', completedKey: 'snack1_completed' },
      'lunch': { key: 'lunch_option', imageKey: 'lunch_image', caloriesKey: 'lunch_calories', quantityKey: 'lunch_quantity', completedKey: 'lunch_completed' },
      'snack2': { key: 'snack2_option', imageKey: 'snack2_image', caloriesKey: 'snack2_calories', quantityKey: 'snack2_quantity', completedKey: 'snack2_completed' },
      'dinner': { key: 'dinner_option', imageKey: 'dinner_image', caloriesKey: 'dinner_calories', quantityKey: 'dinner_quantity', completedKey: 'dinner_completed' }
    };

    const mapping = mealTypeMap[mealType];
    if (!mapping) return;

    // Șterge toate datele asociate cu masa și marchează ca "necompletat"
    const updatedFields = {
      [mapping.key]: null,
      [mapping.imageKey]: null,
      [mapping.caloriesKey]: 0,
      [mapping.quantityKey]: 1,
      [mapping.completedKey]: false,
    };

    const tempCheckIn = { ...(checkIn || {}), ...updatedFields };

    const totalCalories = meals.reduce((sum, m) => {
      const currentMealMapping = mealTypeMap[m.mealType];
      const mealCalKey = currentMealMapping ? currentMealMapping.caloriesKey : null;
      return sum + (tempCheckIn[mealCalKey] || 0);
    }, 0);

    updateCheckInMutation.mutate({
      ...tempCheckIn,
      date: format(selectedDate, 'yyyy-MM-dd'),
      day_number: getCurrentDay(),
      phase: currentPhase,
      total_calories: totalCalories
    });
  }, [checkIn, updateCheckInMutation, meals, selectedDate, currentPhase]);

  const handleQuantityChange = useCallback((mealType, increment) => {
    const mealTypeMap = {
      'breakfast': { optionKey: 'breakfast_option', caloriesKey: 'breakfast_calories', quantityKey: 'breakfast_quantity' },
      'snack1': { optionKey: 'snack1_option', caloriesKey: 'snack1_calories', quantityKey: 'snack1_quantity' },
      'lunch': { optionKey: 'lunch_option', caloriesKey: 'lunch_calories', quantityKey: 'lunch_quantity' },
      'snack2': { optionKey: 'snack2_option', caloriesKey: 'snack2_calories', quantityKey: 'snack2_quantity' },
      'dinner': { optionKey: 'dinner_option', caloriesKey: 'dinner_calories', quantityKey: 'dinner_quantity' }
    };

    const mapping = mealTypeMap[mealType];
    if (!mapping) return;

    const currentQuantity = checkIn?.[mapping.quantityKey] || 1;
    const newQuantity = Math.max(0.5, Math.min(5, currentQuantity + increment));

    if (newQuantity === currentQuantity && increment !== 0) return;

    const selectedOptionName = checkIn?.[mapping.optionKey];
    const baseRecipe = resolveRecipeByName(selectedOptionName);

    const baseCalories = baseRecipe?.calories || 0;
    const newCalories = baseCalories * newQuantity;

    const updatedFields = {
      [mapping.caloriesKey]: newCalories,
      [mapping.quantityKey]: newQuantity,
    };

    const tempCheckIn = { ...(checkIn || {}), ...updatedFields };

    const totalCalories = meals.reduce((sum, m) => {
      const currentMealMapping = mealTypeMap[m.mealType];
      const mealCalKey = currentMealMapping ? currentMealMapping.caloriesKey : null;
      return sum + (tempCheckIn[mealCalKey] || 0);
    }, 0);

    updateCheckInMutation.mutate({
      ...tempCheckIn,
      date: format(selectedDate, 'yyyy-MM-dd'),
      day_number: getCurrentDay(),
      phase: currentPhase,
      total_calories: totalCalories
    });
  }, [checkIn, resolveRecipeByName, updateCheckInMutation, meals, selectedDate, currentPhase]);

  const handleWaterUpdate = useCallback((increment) => {
    const current = checkIn?.water_intake || 0;
    const newValue = Math.max(0, Math.min(12, current + increment));
    
    const dataToSend = {
      ...(checkIn || {}),
      date: format(selectedDate, 'yyyy-MM-dd'),
      day_number: getCurrentDay(),
      phase: currentPhase,
      water_intake: newValue
    };
    
    console.log('CLICK APĂ!', { current, newValue, dataToSend });
    updateCheckInMutation.mutate(dataToSend);
  }, [checkIn, updateCheckInMutation, selectedDate, currentPhase]);

  const handleExerciseUpdate = useCallback(() => {
    const caloriesBurned = calculateCaloriesBurned(exerciseType, exerciseDuration);
    
    // Adaugă noul exercițiu la array
    const newExercise = {
      type: exerciseType,
      duration: exerciseDuration,
      calories: caloriesBurned
    };
    
    const updatedExercises = [...exercises, newExercise];
    const totalCaloriesBurned = updatedExercises.reduce((sum, ex) => sum + ex.calories, 0);
    const totalDuration = updatedExercises.reduce((sum, ex) => sum + ex.duration, 0);
    
    const dataToSend = {
      ...(checkIn || {}),
      date: format(selectedDate, 'yyyy-MM-dd'),
      day_number: getCurrentDay(),
      phase: currentPhase,
      exercise_completed: true,
      exercises: updatedExercises, // Array de exerciții
      exercise_type: newExercise.type, // Păstrăm pentru backward compatibility
      exercise_duration: totalDuration, // Total minute
      exercise_calories_burned: totalCaloriesBurned // Total calorii
    };
    
    console.log('ADAUG EXERCIȚIU!', { newExercise, updatedExercises, totalCaloriesBurned, dataToSend });
    updateCheckInMutation.mutate(dataToSend);
    
    // Reset form pentru următorul exercițiu
    setExerciseType("walking");
    setExerciseDuration(30);
  }, [checkIn, exerciseType, exerciseDuration, exercises, calculateCaloriesBurned, updateCheckInMutation, selectedDate, currentPhase, getCurrentDay]);

  const completedMeals = useMemo(() => {
    if (!checkIn) return 0;
    
    // Numără CORECT câte mese sunt completate
    const count = [
      checkIn.breakfast_completed,
      checkIn.snack1_completed,
      checkIn.lunch_completed,
      checkIn.snack2_completed,
      checkIn.dinner_completed
    ].filter(Boolean).length;
    
    console.log('MESE COMPLETATE:', {
      breakfast: checkIn.breakfast_completed,
      snack1: checkIn.snack1_completed,
      lunch: checkIn.lunch_completed,
      snack2: checkIn.snack2_completed,
      dinner: checkIn.dinner_completed,
      total: count
    });
    
    return count;
  }, [checkIn]);

  const calculateTDEE = useCallback(() => {
    if (!user?.current_weight || !user?.height || !user?.age || !user?.gender) return 2000;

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
  }, [user]);

  const caloriesConsumed = checkIn?.total_calories || 0;
  const caloriesBurned = checkIn?.exercise_calories_burned || 0;
  const netCalories = caloriesConsumed - caloriesBurned;
  const tdee = calculateTDEE();
  const caloriesRemaining = tdee - netCalories;

  // MEMOIZE exercise types to avoid recreating on every render
  const exerciseTypes = useMemo(() => ({
    walking: { name: { en: "Walking", ro: "Mers" }, calsPerMin: 3.5 },
    running: { name: { en: "Running", ro: "Alergat" }, calsPerMin: 9 },
    circuit: { name: { en: "Circuit Training", ro: "Antrenament pe Circuit" }, calsPerMin: 8 },
    body_pump: { name: { en: "Body Pump", ro: "Body Pump" }, calsPerMin: 7 },
    basic_workout: { name: { en: "Basic Workout", ro: "Antrenament de Bază" }, calsPerMin: 6 }
  }), []);

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 min-h-screen max-w-full overflow-x-hidden bg-grouped">
      <div className="max-w-5xl w-full space-y-6">
        {/* Header with Date Navigation */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-3xl font-bold text-label break-words">{language === 'ro' ? 'Planul Zilei' : 'Daily Plan'}</h1>
            <p className="text-sm text-label-2 mt-1 capitalize">
              {format(selectedDate, "EEEE, d MMMM yyyy", { locale: language === 'ro' ? ro : enUS })}
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <Button
              variant="secondary"
              size="icon"
              onClick={() => setShowPreferencesModal(true)}
              title={language === 'ro' ? 'Preferințe alimentare' : 'Dietary preferences'}
              aria-label={language === 'ro' ? 'Preferințe alimentare' : 'Dietary preferences'}
            >
              <Settings className="text-label-2" strokeWidth={1.75} />
            </Button>
            <Button
              variant="secondary"
              size="icon"
              onClick={() => setSelectedDate(addDays(selectedDate, -1))}
              disabled={user?.start_date && differenceInDays(selectedDate, new Date(user.start_date)) <= 0}
              aria-label={language === 'ro' ? 'Ziua anterioară' : 'Previous day'}
            >
              <ChevronLeft className="text-tint" strokeWidth={1.75} />
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSelectedDate(new Date())}
            >
              {t('today')}
            </Button>
            <Button
              variant="secondary"
              size="icon"
              onClick={() => setSelectedDate(addDays(selectedDate, 1))}
              disabled={differenceInDays(selectedDate, new Date()) >= 0}
              aria-label={language === 'ro' ? 'Ziua următoare' : 'Next day'}
            >
              <ChevronRight className="text-tint" strokeWidth={1.75} />
            </Button>
          </div>
        </div>

        {/* Dietary Preferences Badge */}
        {(user?.is_vegetarian || user?.is_vegan || (user?.allergies && user.allergies.length > 0) || (user?.favorite_foods && user.favorite_foods.length > 0)) && (
          <div className="bg-cell rounded-[14px] px-4 py-3">
            <div className="flex items-center gap-2 flex-wrap min-w-0">
              <Leaf className="w-5 h-5 text-tint shrink-0" strokeWidth={1.75} />
              <span className="text-sm font-semibold text-label">
                {language === 'ro' ? 'Filtre active:' : 'Active filters:'}
              </span>
              {user.is_vegan && (
                <Badge className="border-0 bg-tint-soft text-tint-text text-footnote font-medium">
                  {language === 'ro' ? 'Vegan' : 'Vegan'}
                </Badge>
              )}
              {user.is_vegetarian && !user.is_vegan && (
                <Badge className="border-0 bg-tint-soft text-tint-text text-footnote font-medium">
                  {language === 'ro' ? 'Vegetarian' : 'Vegetarian'}
                </Badge>
              )}
              {user.allergies && user.allergies.map(allergy => (
                <Badge key={allergy} className="border-0 bg-fill text-label text-footnote font-medium">
                  {language === 'ro' ? 'Fără' : 'No'} {allergy}
                </Badge>
              ))}
              {user.favorite_foods && user.favorite_foods.length > 0 && (
                <Badge className="border-0 bg-fill text-label text-footnote font-medium">
                  <Heart className="w-3 h-3 mr-1 text-tint" strokeWidth={1.75} />
                  {user.favorite_foods.length} {language === 'ro' ? 'favorite' : 'favorites'}
                </Badge>
              )}
            </div>
          </div>
        )}

        {/* Phase Info */}
        <section className="bg-cell rounded-[22px] p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="min-w-0">
              <h2 className={`text-xl font-bold break-words ${phase?.textColor || ''}`}>
                {phase?.name || ''}
              </h2>
              <p className="text-sm text-label-2 mt-1">{language === 'ro' ? 'Ziua' : 'Day'} {currentDay} {language === 'ro' ? 'din' : 'of'} 28</p>
            </div>
            <div className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-fill px-2.5 py-1">
              <span className={`w-2 h-2 rounded-full ${phase.color}`} aria-hidden="true" />
              <span className={`text-footnote font-semibold ${phase.textColor}`}>{currentPhase}</span>
            </div>
          </div>
          <Progress 
            value={(currentDay / 28) * 100} 
            className="h-1.5 mb-2"
            indicatorClassName={phase.color}
          />
          <div className="text-footnote text-label-2 mb-4 text-right">
            {language === 'ro' ? 'Ziua ' : 'Day '} {currentDay}/28
          </div>
          <div className="space-y-2">
            {phase.guidelines[language].map((guideline, i) => (
              <div key={i} className="flex items-start gap-2 min-w-0">
                <CheckCircle2 className={`w-5 h-5 ${phase.textColor} flex-shrink-0`} strokeWidth={1.75} />
                <span className="text-sm text-label min-w-0 break-words">{guideline}</span>
              </div>
            ))}
          </div>

          {/* Alimente Permise / Interzise - 2 COLOANE */}
          <div className="mt-4 pt-4 border-t border-separator">
            <div className="grid md:grid-cols-2 gap-6">
              {/* Coloana 1: CE POȚI MÂNCA */}
              <div className="min-w-0">
                <h3 className="font-semibold text-sm text-label mb-2">
                  {language === 'ro' ? 'ALIMENTE PERMISE:' : 'ALLOWED FOODS:'}
                </h3>
                <div className="space-y-1">
                  {phase.allowedFoods[language].yes.map((food, i) => (
                    <div key={i} className="flex items-start gap-2 min-w-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-tint mt-2 shrink-0" aria-hidden="true" />
                      <span className="text-sm text-label-2 min-w-0 break-words">{food}</span>
                    </div>
                  ))}
                </div>
              </div>
              
              {/* Coloana 2: CE TREBUIE EVITAT */}
              <div className="min-w-0">
                <h3 className="font-semibold text-sm text-label mb-2">
                  {language === 'ro' ? 'ALIMENTE DE EVITAT:' : 'FOODS TO AVOID:'}
                </h3>
                <div className="space-y-1">
                  {phase.allowedFoods[language].no.map((food, i) => (
                    <div key={i} className="flex items-start gap-2 min-w-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-sys-red mt-2 shrink-0" aria-hidden="true" />
                      <span className="text-sm text-label-2 min-w-0 break-words">{food}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Today's meals – inset grouped list (signature) */}
        <section>
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="ios-section-header min-w-0 truncate">{language === 'ro' ? 'Mese completate' : 'Meals completed'}</h2>
            <span className="px-4 pb-1.5 text-footnote text-label-2 tabular-nums shrink-0">{completedMeals}/5</span>
          </div>
          <div className="ios-list">
            {meals.map((meal) => {
              const MealIcon = meal.icon;
              const isCompleted = checkIn?.[meal.key];
              const optionName = checkIn?.[`${meal.mealType}_option`];
              const mealCalories = checkIn?.[`${meal.mealType}_calories`] || 0;
              return (
                <a
                  key={meal.key}
                  href={`#meal-${meal.mealType}`}
                  className="flex items-center gap-3 min-h-11 px-4 py-3 active:bg-fill"
                >
                  <MealIcon className={`w-6 h-6 shrink-0 ${isCompleted ? 'text-tint' : 'text-label-2'}`} strokeWidth={1.75} />
                  <div className="flex-1 min-w-0">
                    <div className="text-footnote text-label-2 truncate">{meal.label}</div>
                    <div className={`text-base truncate ${optionName ? 'text-label' : 'text-label-2'}`}>
                      {optionName || (language === 'ro' ? 'Alege o opțiune' : 'Choose an option')}
                    </div>
                  </div>
                  <span className="text-base text-label-2 tabular-nums shrink-0">
                    {optionName ? `${Math.round(mealCalories)} kcal` : ''}
                  </span>
                  {isCompleted
                    ? <CheckCircle2 className="w-5 h-5 text-tint shrink-0" strokeWidth={1.75} />
                    : <Circle className="w-5 h-5 text-label-3 shrink-0" strokeWidth={1.75} />}
                </a>
              );
            })}
          </div>
        </section>

        {/* 4 CARDURI BILANȚ CALORIC - PE 1 RÂND */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {/* Card 1: Calorii Nete */}
          <div className="bg-cell rounded-[22px] p-4 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-2">
              <Flame className="w-6 h-6 text-tint shrink-0" strokeWidth={1.75} />
              <div className="text-footnote font-semibold px-2 py-0.5 rounded-full bg-fill text-label-2 tabular-nums truncate">
                {caloriesRemaining > 0 ? `+${caloriesRemaining}` : Math.abs(caloriesRemaining)}
              </div>
            </div>
            <div className="space-y-1">
              <div className="text-2xl font-bold text-label tabular-nums">{netCalories}</div>
              <div className="text-footnote text-label-2 break-words">
                {language === 'ro' ? 'Calorii nete' : 'Net calories'}
              </div>
              <div className="space-y-0.5 pt-1">
                <div className="flex items-center justify-between gap-2 text-footnote">
                  <span className="text-label-2 truncate">{language === 'ro' ? 'Consumate' : 'Consumed'}</span>
                  <span className="font-semibold text-label tabular-nums">{caloriesConsumed}</span>
                </div>
                <div className="flex items-center justify-between gap-2 text-footnote">
                  <span className="text-label-2 truncate">{language === 'ro' ? 'Arse' : 'Burned'}</span>
                  <span className="font-semibold text-label tabular-nums">{caloriesBurned}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Mese Completate */}
          <div className="bg-cell rounded-[22px] p-4 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-2">
              <UtensilsCrossed className="w-6 h-6 text-tint shrink-0" strokeWidth={1.75} />
              <div className="text-footnote font-semibold px-2 py-0.5 rounded-full bg-fill text-label-2 tabular-nums">
                {Math.round((completedMeals / 5) * 100)}%
              </div>
            </div>
            <div className="space-y-1">
              <div className="text-2xl font-bold text-label tabular-nums">{completedMeals}/5</div>
              <div className="text-footnote text-label-2 break-words">
                {language === 'ro' ? 'Mese completate' : 'Meals completed'}
              </div>
              <div className="flex gap-1 pt-2">
                {[...Array(5)].map((_, i) => (
                  <div
                    key={i}
                    className={`flex-1 h-1.5 rounded-full transition-colors ${
                      i < completedMeals ? 'bg-tint' : 'bg-fill-2'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Card 3: Pahare Apă */}
          <div className="bg-cell rounded-[22px] p-4 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-2">
              <Droplets className="w-6 h-6 text-tint shrink-0" strokeWidth={1.75} />
              <div className="text-footnote font-semibold px-2 py-0.5 rounded-full bg-fill text-label-2 tabular-nums">
                {checkIn?.water_intake || 0}/8
              </div>
            </div>
            <div className="space-y-1">
              <div className="text-2xl font-bold text-label tabular-nums">
                {checkIn?.water_intake || 0}
              </div>
              <div className="text-footnote text-label-2 break-words">
                {language === 'ro' ? 'Pahare de apă' : 'Glasses of water'}
              </div>
              <div className="grid grid-cols-8 gap-1 pt-2">
                {[...Array(8)].map((_, i) => (
                  <div
                    key={i}
                    className={`h-1.5 rounded-full transition-colors ${
                      i < (checkIn?.water_intake || 0) ? 'bg-tint' : 'bg-fill-2'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Card 4: Exerciții */}
          <div className="bg-cell rounded-[22px] p-4 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-2">
              <Dumbbell className="w-6 h-6 text-tint shrink-0" strokeWidth={1.75} />
              <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
                checkIn?.exercise_completed ? 'bg-tint-soft text-tint' : 'bg-fill text-label-3'
              }`}>
                {checkIn?.exercise_completed
                  ? <Check className="w-3.5 h-3.5" strokeWidth={2} />
                  : <Circle className="w-3.5 h-3.5" strokeWidth={1.75} />}
              </div>
            </div>
            <div className="space-y-1">
              {checkIn?.exercise_completed ? (
                <>
                  <div className="text-2xl font-bold text-label tabular-nums">
                    {checkIn.exercise_duration || 0}
                  </div>
                  <div className="text-footnote text-label-2 break-words">
                    {language === 'ro' ? 'Minute active' : 'Active minutes'}
                  </div>
                  <div className="text-footnote font-semibold text-label tabular-nums pt-1">
                    {checkIn.exercise_calories_burned || 0} kcal
                  </div>
                </>
              ) : (
                <>
                  <div className="text-2xl font-bold text-label-2">--</div>
                  <div className="text-footnote text-label-2 break-words">
                    {language === 'ro' ? 'Niciun exercițiu' : 'No exercise yet'}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Calorie Tracker - DETAILED */}
        <section>
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="ios-section-header min-w-0 truncate">
              {language === 'ro' ? 'Bilanț Caloric' : 'Calorie Balance'}
            </h2>
            <span className="px-4 pb-1.5 text-footnote text-label-2 shrink-0">
              {format(selectedDate, 'dd MMM yyyy', { locale: language === 'ro' ? ro : enUS })}
            </span>
          </div>
            {(() => {
              // Calculate TDEE (Total Daily Energy Expenditure)
              const calculateTDEE = () => {
                if (!user?.current_weight || !user?.height || !user?.age || !user?.gender) return 2000;
                
                // BMR calculation using Mifflin-St Jeor Equation
                let bmr;
                if (user.gender === 'male' || user.gender === 'm') {
                  bmr = 10 * user.current_weight + 6.25 * user.height - 5 * user.age + 5;
                } else {
                  bmr = 10 * user.current_weight + 6.25 * user.height - 5 * user.age - 161;
                }
                
                // Activity level multipliers
                const activityMultipliers = {
                  sedentary: 1.2,
                  light: 1.375,
                  moderate: 1.55,
                  active: 1.725,
                  very_active: 1.9
                };
                
                const multiplier = activityMultipliers[user.activity_level] || 1.55;
                return Math.round(bmr * multiplier);
              };
              
              const tdee = calculateTDEE();
              
              // Calculate consumed calories from all meals
              const consumed = (
                (checkIn?.breakfast_calories || 0) +
                (checkIn?.snack1_calories || 0) +
                (checkIn?.lunch_calories || 0) +
                (checkIn?.snack2_calories || 0) +
                (checkIn?.dinner_calories || 0)
              );
              
              // Calculate burned calories from exercise
              const burned = checkIn?.exercise_calories_burned || 0;
              
              // Net balance
              const balance = consumed - burned;
              const remaining = tdee - balance;
              
              return (
                <div className="space-y-3">
                  {/* Calorie rows */}
                  <div className="ios-list">
                    {/* Recommended */}
                    <div className="flex items-center gap-3 min-h-11 px-4 py-3">
                      <Target className="w-5 h-5 text-label-2 shrink-0" strokeWidth={1.75} />
                      <span className="flex-1 min-w-0 text-base text-label truncate">
                        {language === 'ro' ? 'Recomandate' : 'Recommended'}
                      </span>
                      <span className="text-base text-label tabular-nums shrink-0">{tdee} <span className="text-footnote text-label-2">cal/zi</span></span>
                    </div>
                    
                    {/* Consumed */}
                    <div className="flex items-center gap-3 min-h-11 px-4 py-3">
                      <UtensilsCrossed className="w-5 h-5 text-label-2 shrink-0" strokeWidth={1.75} />
                      <span className="flex-1 min-w-0 text-base text-label truncate">
                        {language === 'ro' ? 'Consumate' : 'Consumed'}
                      </span>
                      <span className="text-base text-label tabular-nums shrink-0">{consumed} <span className="text-footnote text-label-2">cal</span></span>
                    </div>
                    
                    {/* Burned */}
                    <div className="flex items-center gap-3 min-h-11 px-4 py-3">
                      <Dumbbell className="w-5 h-5 text-label-2 shrink-0" strokeWidth={1.75} />
                      <span className="flex-1 min-w-0 text-base text-label truncate">
                        {language === 'ro' ? 'Arse' : 'Burned'}
                      </span>
                      <span className="text-base text-label tabular-nums shrink-0">{burned} <span className="text-footnote text-label-2">cal</span></span>
                    </div>
                    
                    {/* Balance */}
                    <div className="flex items-center gap-3 min-h-11 px-4 py-3">
                      <Activity className={`w-5 h-5 shrink-0 ${remaining > 0 ? 'text-tint' : 'text-sys-red'}`} strokeWidth={1.75} />
                      <span className="flex-1 min-w-0 text-base font-semibold text-label truncate">
                        {language === 'ro' ? 'Balanță' : 'Balance'}
                      </span>
                      <span className={`text-base font-semibold tabular-nums shrink-0 ${remaining > 0 ? 'text-tint-text' : 'text-sys-red'}`}>
                        {remaining > 0 ? '+' : ''}{remaining} <span className="text-footnote font-normal text-label-2">{language === 'ro' ? 'rămase' : 'remaining'}</span>
                      </span>
                    </div>
                  </div>
                  
                  {/* Formula */}
                  <div className="px-4 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 text-footnote text-label-2 tabular-nums">
                    <span className="font-semibold text-label">{tdee}</span>
                    <span>-</span>
                    <span className="font-semibold text-label">{consumed}</span>
                    <span>+</span>
                    <span className="font-semibold text-label">{burned}</span>
                    <span>=</span>
                    <span className={`font-semibold ${remaining > 0 ? 'text-tint-text' : 'text-sys-red'}`}>
                      {remaining} cal {language === 'ro' ? 'rămase' : 'left'}
                    </span>
                  </div>

                  {/* Breakdown detaliat - dacă sunt calorii consumate */}
                  {consumed > 0 && (
                    <div className="pt-3">
                      <h3 className="ios-section-header">
                        {language === 'ro' ? 'Distribuție calorii consumate:' : 'Consumed calories breakdown:'}
                      </h3>
                      <div className="ios-list">
                        {checkIn?.breakfast_calories > 0 && (
                          <div className="flex justify-between gap-3 min-h-11 items-center px-4 py-2 text-base">
                            <span className="text-label min-w-0 truncate">{language === 'ro' ? 'Mic dejun' : 'Breakfast'}:</span>
                            <span className="text-label-2 tabular-nums shrink-0">{checkIn.breakfast_calories} cal</span>
                          </div>
                        )}
                        {checkIn?.snack1_calories > 0 && (
                          <div className="flex justify-between gap-3 min-h-11 items-center px-4 py-2 text-base">
                            <span className="text-label min-w-0 truncate">{language === 'ro' ? 'Gustare 1' : 'Snack 1'}:</span>
                            <span className="text-label-2 tabular-nums shrink-0">{checkIn.snack1_calories} cal</span>
                          </div>
                        )}
                        {checkIn?.lunch_calories > 0 && (
                          <div className="flex justify-between gap-3 min-h-11 items-center px-4 py-2 text-base">
                            <span className="text-label min-w-0 truncate">{language === 'ro' ? 'Prânz' : 'Lunch'}:</span>
                            <span className="text-label-2 tabular-nums shrink-0">{checkIn.lunch_calories} cal</span>
                          </div>
                        )}
                        {checkIn?.snack2_calories > 0 && (
                          <div className="flex justify-between gap-3 min-h-11 items-center px-4 py-2 text-base">
                            <span className="text-label min-w-0 truncate">{language === 'ro' ? 'Gustare 2' : 'Snack 2'}:</span>
                            <span className="text-label-2 tabular-nums shrink-0">{checkIn.snack2_calories} cal</span>
                          </div>
                        )}
                        {checkIn?.dinner_calories > 0 && (
                          <div className="flex justify-between gap-3 min-h-11 items-center px-4 py-2 text-base">
                            <span className="text-label min-w-0 truncate">{language === 'ro' ? 'Cină' : 'Dinner'}:</span>
                            <span className="text-label-2 tabular-nums shrink-0">{checkIn.dinner_calories} cal</span>
                          </div>
                        )}
                        <div className="flex justify-between gap-3 min-h-11 items-center px-4 py-2 text-base font-semibold text-label">
                          <span>TOTAL:</span>
                          <span className="tabular-nums">{consumed} cal</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
        </section>

        {/* Meals with Database Options */}
        <div className="space-y-4">
          {meals.map((meal) => {
            const MealIcon = meal.icon;
            const isCompleted = checkIn?.[meal.key];
            
            // Filtrează rețete pe fază ȘI tip de masă cu validare strictă Fast Metabolism Diet
            const standardRecipes = recipes.filter(r => r.meal_type === meal.mealType && isRecipeValidForPhase(r, currentPhase));
            
            const myFilteredRecipes = myRecipes.filter(r => r.meal_type === meal.mealType && isRecipeValidForPhase(r, currentPhase));
            
            const friendsFilteredRecipes = friendsRecipes.filter(r => r.meal_type === meal.mealType && isRecipeValidForPhase(r, currentPhase));
            
            const filteredStandard = filterMealOptions(standardRecipes);
            const standardOptions = sortMealOptionsByFavorites(filteredStandard);
            
            // Determină ce tab e activ pentru această masă
            const currentTab = activeRecipeTab[meal.mealType] || 'standard';
            
            // Selectează opțiunile bazate pe tab-ul activ
            const options = currentTab === 'standard' ? standardOptions : 
                           currentTab === 'mine' ? myFilteredRecipes : 
                           friendsFilteredRecipes;

            const mealTypeMap = {
              'breakfast': { optionKey: 'breakfast_option', imageKey: 'breakfast_image', quantityKey: 'breakfast_quantity', caloriesKey: 'breakfast_calories' },
              'snack1': { optionKey: 'snack1_option', imageKey: 'snack1_image', quantityKey: 'snack1_quantity', caloriesKey: 'snack1_calories' },
              'lunch': { optionKey: 'lunch_option', imageKey: 'lunch_image', quantityKey: 'lunch_quantity', caloriesKey: 'lunch_calories' },
              'snack2': { optionKey: 'snack2_option', imageKey: 'snack2_image', quantityKey: 'snack2_quantity', caloriesKey: 'snack2_calories' },
              'dinner': { optionKey: 'dinner_option', imageKey: 'dinner_image', quantityKey: 'dinner_quantity', caloriesKey: 'dinner_calories' }
            };

            const selectedOptionName = checkIn?.[mealTypeMap[meal.mealType].optionKey];
            const selectedOptionImage = checkIn?.[mealTypeMap[meal.mealType].imageKey];
            const selectedQuantity = checkIn?.[mealTypeMap[meal.mealType].quantityKey] || 1;
            const selectedCalories = checkIn?.[mealTypeMap[meal.mealType].caloriesKey] || 0;

            return (
              <section
                key={meal.key}
                id={`meal-${meal.mealType}`}
                className="bg-cell rounded-[22px] p-4 sm:p-5 scroll-mt-20 min-w-0"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className={`w-10 h-10 rounded-[10px] flex items-center justify-center flex-shrink-0 ${
                    isCompleted ? 'bg-tint-soft' : 'bg-fill'
                  }`}>
                    <MealIcon className={`w-6 h-6 ${isCompleted ? 'text-tint' : 'text-label-2'}`} strokeWidth={1.75} />
                  </div>
                  <div className="flex-1 min-w-0 flex items-center gap-2">
                    <h3 className="text-lg font-semibold text-label truncate">{meal.label}</h3>
                    {isCompleted && <CheckCircle2 className="w-5 h-5 text-tint shrink-0" strokeWidth={1.75} />}
                  </div>
                  {/* Butonul de "finalizare" manuală nu mai este necesar:
                      - selectarea unei opțiuni marchează automat masa ca finalizată
                      - utilizatorul poate deselecta cu X și alege altceva */}
                </div>

                {selectedOptionName ? (
                  /* REȚETA SELECTATĂ - VIZIBILĂ */
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-4 pl-3 pr-1 py-1.5 bg-fill rounded-[14px]">
                    {selectedOptionImage && (
                      <img 
                        src={selectedOptionImage} 
                        alt={selectedOptionName}
                        className="w-10 h-10 rounded-[8px] object-cover shrink-0"
                        onError={(e) => e.target.style.display = 'none'}
                      />
                    )}
                    <div className="flex-1 min-w-[7rem]">
                      <p className="text-base font-semibold text-label truncate">
                        {selectedOptionName}
                      </p>
                      <p className="text-footnote text-label-2 tabular-nums">
                        {selectedQuantity}x · {Math.round(selectedCalories)} cal
                      </p>
                    </div>
                    {/* Dacă masa E completată ȘI NU e în modul edit → arată Edit icon */}
                    {isCompleted && editingMeal !== meal.mealType ? (
                      <div className="flex items-center ml-auto">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={language === 'ro' ? 'Șterge selecția' : 'Remove selection'}
                          onClick={(e) => { 
                            e.stopPropagation(); 
                            handleMealDeselect(meal.mealType);
                          }}
                        >
                          <X className="text-sys-red" strokeWidth={1.75} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={language === 'ro' ? 'Editează porția' : 'Edit portion'}
                          onClick={(e) => { 
                            e.stopPropagation(); 
                            setEditingMeal(meal.mealType);
                          }}
                        >
                          <Pencil className="text-tint" strokeWidth={1.75} />
                        </Button>
                      </div>
                    ) : (
                      /* Dacă masa NU e completată SAU e în modul edit → arată butoane +/- și X */
                      <div className="flex items-center ml-auto">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={language === 'ro' ? 'Șterge selecția' : 'Remove selection'}
                          onClick={(e) => { 
                            e.stopPropagation(); 
                            handleMealDeselect(meal.mealType);
                          }}
                        >
                          <X className="text-sys-red" strokeWidth={1.75} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-lg font-semibold"
                          aria-label={language === 'ro' ? 'Micșorează porția' : 'Decrease portion'}
                          onClick={(e) => { 
                            e.stopPropagation(); 
                            handleQuantityChange(meal.mealType, -0.5); 
                          }}
                          disabled={selectedQuantity <= 0.5}
                        >
                          -
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-lg font-semibold"
                          aria-label={language === 'ro' ? 'Mărește porția' : 'Increase portion'}
                          onClick={(e) => { 
                            e.stopPropagation(); 
                            handleQuantityChange(meal.mealType, 0.5); 
                          }}
                          disabled={selectedQuantity >= 5}
                        >
                          +
                        </Button>
                        {/* Dacă e în modul edit, arată buton Done */}
                        {editingMeal === meal.mealType && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="font-semibold"
                            onClick={(e) => { 
                              e.stopPropagation(); 
                              setEditingMeal(null);
                            }}
                          >
                            {language === 'ro' ? 'Gata' : 'Done'}
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-label-2 mb-4">
                    {language === 'ro' ? 'Alege o opțiune' : 'Choose an option'}
                  </p>
                )}

                {/* Meal Options Grid - FROM DATABASE */}
                <div className="space-y-3">
                  {/* 3 TAB-URI + BUTON ADAUGĂ */}
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant={currentTab === 'standard' ? 'default' : 'secondary'}
                      aria-pressed={currentTab === 'standard'}
                      onClick={() => setActiveRecipeTab({ ...activeRecipeTab, [meal.mealType]: 'standard' })}
                      className="tabular-nums"
                    >
                      {language === 'ro' ? 'Standard' : 'Standard'} ({standardOptions.length})
                    </Button>
                    <Button
                      size="sm"
                      variant={currentTab === 'mine' ? 'default' : 'secondary'}
                      aria-pressed={currentTab === 'mine'}
                      onClick={() => {
                        if (user?.subscription_plan === 'free') {
                          toast({ title: 'EatnFit Premium', description: language === 'ro' ? 'Rețetele personalizate sunt disponibile în abonamentul Premium.' : 'Custom recipes available in Premium.' });
                          return;
                        }
                        setActiveRecipeTab({ ...activeRecipeTab, [meal.mealType]: 'mine' });
                      }}
                      className="tabular-nums"
                      disabled={user?.subscription_plan === 'free'}
                    >
                      {language === 'ro' ? 'Ale Mele' : 'Mine'} ({myFilteredRecipes.length})
                      {user?.subscription_plan === 'free' && ' (PRO)'}
                    </Button>
                    <Button
                      size="sm"
                      variant={currentTab === 'friends' ? 'default' : 'secondary'}
                      aria-pressed={currentTab === 'friends'}
                      onClick={() => {
                        if (user?.subscription_plan === 'free') {
                          toast({ title: 'EatnFit Premium', description: language === 'ro' ? 'Rețetele prietenilor sunt disponibile în abonamentul Premium.' : 'Friends recipes available in Premium.' });
                          return;
                        }
                        setActiveRecipeTab({ ...activeRecipeTab, [meal.mealType]: 'friends' });
                      }}
                      className="tabular-nums"
                      disabled={user?.subscription_plan === 'free'}
                    >
                      {language === 'ro' ? 'Prieteni' : 'Friends'} ({friendsFilteredRecipes.length})
                      {user?.subscription_plan === 'free' && ' (PRO)'}
                    </Button>
                    {/* BUTON ADAUGĂ REȚETĂ DIRECT */}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleOpenAddRecipeDialog(meal.mealType)}
                      className="ml-auto"
                    >
                      {language === 'ro' ? 'Adaugă' : 'Add'}
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {(expandedMeals[meal.mealType] ? options : options.slice(0, 3)).map((option, index) => {
                    const favoriteScore = scoreMealOption(option);
                    // FIXAT: Compară AMBELE nume pentru a evita false positive
                    const currentName = getOptionDisplayName(option);
                    const isSelected = selectedOptionName === currentName;
                    
                    // FREE: vezi doar prima opțiune, restul blur
                    const isBlurred = user?.subscription_plan === 'free' && index > 0;

                    return (
                      <div
                        key={option.id || index}
                        className={`rounded-[14px] overflow-hidden cursor-pointer relative bg-cell-2 min-w-0 transition-shadow ${
                          isSelected ? 'ring-2 ring-tint' : ''
                        }`}
                        onClick={() => {
                          if (isBlurred) {
                            toast({ title: 'EatnFit Premium', description: language === 'ro' ? 'Deblochează toate opțiunile avansate cu Premium.' : 'Unlock all options with Premium.' });
                            return;
                          }
                          handleMealSelection(meal.mealType, option);
                        }}
                      >
                        {isBlurred && (
                          <div className="absolute inset-0 z-20 bg-cell opacity-90 flex items-center justify-center">
                            <div className="bg-tint-fill text-white rounded-full px-3 py-1 text-footnote font-semibold">
                              PREMIUM
                            </div>
                          </div>
                        )}
                        {favoriteScore > 0 && (
                          <div className="absolute top-2 right-2 z-10">
                            <div className="bg-cell text-tint-text rounded-full px-2 py-0.5 text-footnote font-semibold flex items-center gap-1">
                              <Star className="w-3 h-3" fill="currentColor" strokeWidth={1.75} />
                              {language === 'ro' ? 'Favorit' : 'Favorite'}
                            </div>
                          </div>
                        )}
                        {isSelected && (
                          <div className="absolute top-2 left-2 z-10">
                            <div className="bg-tint-fill text-white rounded-full p-1">
                              <Check className="w-4 h-4" strokeWidth={2} />
                            </div>
                          </div>
                        )}
                        {/* IMAGE WITH PROPER ERROR HANDLING AND FALLBACK */}
                        {option.image_url ? (
                          <img
                            src={option.image_url}
                            alt={currentName}
                            className="w-full h-32 object-cover"
                            onError={(e) => {
                              e.target.src = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&h=300&fit=crop';
                            }}
                          />
                        ) : (
                          <div className="w-full h-32 bg-fill flex items-center justify-center">
                            <ChefHat className="w-12 h-12 text-label-3" strokeWidth={1.75} />
                          </div>
                        )}
                        <div className="p-3">
                          <p className="font-semibold text-base text-label line-clamp-2 break-words mb-1">
                            {currentName}
                          </p>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-footnote text-label-2 tabular-nums mb-2">
                            <span className="font-semibold text-label">{option.calories} cal</span>
                            <span aria-hidden="true">·</span>
                            <span>P: {option.protein ?? 0}g</span>
                            <span>C: {option.carbs ?? 0}g</span>
                            <span>F: {option.fats ?? option.fat ?? 0}g</span>
                          </div>
                          <div className="flex gap-1 flex-wrap">
                            {Boolean(option.is_vegetarian) && (
                              <Badge className="border-0 bg-fill text-label-2 text-xs font-medium">
                                <Leaf className="w-3 h-3 mr-1 text-tint" strokeWidth={1.75} />
                                {language === 'ro' ? 'Veg' : 'Veg'}
                              </Badge>
                            )}
                            {Boolean(option.is_vegan) && (
                              <Badge className="border-0 bg-fill text-label-2 text-xs font-medium">
                                <Leaf className="w-3 h-3 mr-1 text-tint" strokeWidth={1.75} />
                                {language === 'ro' ? 'Vegan' : 'Vegan'}
                              </Badge>
                            )}
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="w-full mt-1"
                            onClick={(e) => {
                              e.stopPropagation();
                              // PostgreSQL returnează deja JSONB ca array - nu mai parsăm
                              const parsedOption = {
                                ...option,
                                // Ingredients sunt deja array din PostgreSQL
                                ingredients_ro: option.ingredients_ro || [],
                                ingredients_en: option.ingredients_en || [],
                                // Instructions - împarte pe propoziții
                                instructions_ro: typeof option.instructions_ro === 'string' 
                                  ? option.instructions_ro.split('.').filter(s => s.trim()).map(s => s + '.') 
                                  : (option.instructions_ro || []),
                                instructions_en: typeof option.instructions_en === 'string' 
                                  ? option.instructions_en.split('.').filter(s => s.trim()).map(s => s + '.')
                                  : (option.instructions_en || []),
                              };
                              setSelectedMealDetail(parsedOption);
                            }}
                          >
                            <Info strokeWidth={1.75} />
                            {language === 'ro' ? 'Detalii' : 'Details'}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                  </div>
                  
                  {/* Buton "Vezi mai multe" dacă sunt mai mult de 3 opțiuni */}
                  {options.length > 3 && (
                    <Button
                      variant="secondary"
                      className="w-full whitespace-normal"
                      onClick={() => setExpandedMeals(prev => ({
                        ...prev,
                        [meal.mealType]: !prev[meal.mealType]
                      }))}
                    >
                      {expandedMeals[meal.mealType] 
                        ? (language === 'ro' ? 'Mai puține opțiuni' : 'Show less')
                        : (language === 'ro' ? `Vezi mai multe (${options.length - 3} rămase)` : `Show more (${options.length - 3} more)`)}
                    </Button>
                  )}
                </div>

                {options.length === 0 && (
                  <div className="flex flex-col items-center text-center py-6 gap-2">
                    <ChefHat className="w-12 h-12 text-label-3" strokeWidth={1.75} />
                    <p className="text-sm text-label-2 max-w-sm">
                      {language === 'ro'
                        ? 'Nu există opțiuni disponibile pentru preferințele tale. Te rugăm să ajustezi filtrele.'
                        : 'No options available for your preferences. Please adjust your filters.'}
                    </p>
                  </div>
                )}
              </section>
            );
          })}
        </div>

        {/* Water Tracking */}
        <section className="bg-cell rounded-[22px] p-4 sm:p-5">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-label mb-3">
            <Droplets className="w-6 h-6 text-tint shrink-0" strokeWidth={1.75} />
            <span className="min-w-0 truncate">{language === 'ro' ? 'Hidratare' : 'Hydration'}</span>
          </h2>
          <div className="flex items-center justify-between gap-3 mb-3">
            <span className="text-base text-label-2 min-w-0 truncate">{language === 'ro' ? 'Pahare de apă' : 'Water glasses'}</span>
            <span className="text-2xl font-bold text-label tabular-nums shrink-0">
              {checkIn?.water_intake || 0}/8
            </span>
          </div>
          <div className="flex gap-1.5 mb-4" aria-hidden="true">
            {[...Array(8)].map((_, i) => (
              <div
                key={i}
                className={`flex-1 h-2 rounded-full transition-colors ${
                  i < (checkIn?.water_intake || 0) ? 'bg-tint' : 'bg-fill-2'
                }`}
              />
            ))}
          </div>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="icon"
              className="text-lg font-semibold"
              aria-label={language === 'ro' ? 'Scade un pahar' : 'Remove a glass'}
              onClick={() => handleWaterUpdate(-1)}
              disabled={!checkIn?.water_intake}
            >
              -
            </Button>
            <Button
              className="flex-1 whitespace-normal"
              onClick={() => handleWaterUpdate(1)}
            >
              {language === 'ro' ? 'Adaugă un pahar' : 'Add a glass'}
            </Button>
          </div>
        </section>

        {/* Exercise - Enhanced with types and duration */}
        <section className="bg-cell rounded-[22px] p-4 sm:p-5 space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-label">
            <Dumbbell className="w-6 h-6 text-tint shrink-0" strokeWidth={1.75} />
            <span className="min-w-0 truncate">{language === 'ro' ? 'Exercițiu fizic' : 'Exercise'}</span>
          </h2>
            {checkIn?.exercise_completed && exercises.length > 0 ? (
              <div className="ios-list bg-cell-2">
                {/* LISTĂ EXERCIȚII ADĂUGATE */}
                {exercises.map((exercise, index) => (
                  <div key={index} className="flex items-center gap-3 min-h-11 pl-4 pr-1 py-2">
                    <Dumbbell className="w-5 h-5 text-tint shrink-0" strokeWidth={1.75} />
                    <div className="flex-1 min-w-0">
                      <div className="text-base text-label truncate">
                          {exerciseTypes[exercise.type]?.name[language] || exerciseTypes.walking.name[language]}
                      </div>
                      <div className="text-footnote text-label-2 tabular-nums break-words">
                          {exercise.duration} {language === 'ro' ? 'minute' : 'minutes'} • {exercise.calories} {language === 'ro' ? 'calorii arse' : 'calories burned'}
                      </div>
                    </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={language === 'ro' ? 'Șterge exercițiul' : 'Remove exercise'}
                      onClick={() => {
                        const updatedExercises = exercises.filter((_, i) => i !== index);
                        const totalCaloriesBurned = updatedExercises.reduce((sum, ex) => sum + ex.calories, 0);
                        const totalDuration = updatedExercises.reduce((sum, ex) => sum + ex.duration, 0);
                        updateCheckInMutation.mutate({ 
                          ...checkIn, 
                          exercises: updatedExercises,
                          exercise_completed: updatedExercises.length > 0, 
                          exercise_calories_burned: totalCaloriesBurned,
                          exercise_duration: totalDuration,
                          exercise_type: updatedExercises[0]?.type || null
                        });
                      }}
                  >
                      <X className="text-sys-red" strokeWidth={1.75} />
                  </Button>
                </div>
                ))}
                
                {/* TOTAL */}
                <div className="flex items-center justify-between gap-3 min-h-11 px-4 py-2">
                  <span className="text-base font-semibold text-label">
                    {language === 'ro' ? 'TOTAL' : 'TOTAL'}:
                  </span>
                  <span className="text-base font-semibold text-label tabular-nums">
                    {checkIn.exercise_duration || 0} {language === 'ro' ? 'min' : 'min'} • {checkIn.exercise_calories_burned || 0} kcal
                  </span>
                </div>
              </div>
            ) : null}
            
            {/* FORMULAR ADĂUGARE EXERCIȚIU (mereu vizibil) */}
            {(
              <div className="space-y-4">
                <div>
                  <Label className="text-sm text-label-2 mb-2 block">
                    {language === 'ro' ? 'Tip exercițiu' : 'Exercise type'}
                  </Label>
                  <Select value={exerciseType} onValueChange={setExerciseType}>
                    <SelectTrigger aria-label={language === 'ro' ? 'Tip exercițiu' : 'Exercise type'}>
                      <SelectValue placeholder={language === 'ro' ? 'Selectează tipul' : 'Select a type'} />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(exerciseTypes).map(([key, value]) => (
                        <SelectItem key={key} value={key}>
                          {value.name[language]} ({value.calsPerMin} {language === 'ro' ? 'cal/min' : 'cal/min'})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <Label htmlFor="exercise-duration" className="text-sm text-label-2 min-w-0">
                      {language === 'ro' ? 'Durată (minute)' : 'Duration (minutes)'}
                    </Label>
                    <span className="text-sm font-semibold text-label tabular-nums shrink-0">
                      {exerciseDuration} min
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      className="tabular-nums shrink-0"
                      onClick={() => setExerciseDuration(Math.max(5, exerciseDuration - 5))}
                    >
                      -5
                    </Button>
                    <Input
                      id="exercise-duration"
                      type="number"
                      value={exerciseDuration}
                      onChange={(e) => setExerciseDuration(Math.max(5, Math.min(120, parseInt(e.target.value) || 30)))}
                      className="text-center tabular-nums min-w-0"
                      min="5"
                      max="120"
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      className="tabular-nums shrink-0"
                      onClick={() => setExerciseDuration(Math.min(120, exerciseDuration + 5))}
                    >
                      +5
                    </Button>
                  </div>
                  <div className="mt-2 text-center text-footnote">
                    <span className="text-label-2">
                      {language === 'ro' ? 'Estimare' : 'Estimated'}:
                    </span>
                    <span className="font-semibold text-label tabular-nums ml-1">
                      ~{calculateCaloriesBurned(exerciseType, exerciseDuration)} {language === 'ro' ? 'calorii arse' : 'calories burned'}
                    </span>
                  </div>
                </div>

                <Button
                  className="w-full whitespace-normal"
                  onClick={handleExerciseUpdate}
                >
                  <Flame strokeWidth={1.75} />
                  {exercises.length > 0 
                    ? (language === 'ro' ? 'Adaugă alt exercițiu' : 'Add another exercise')
                    : (language === 'ro' ? 'Adaugă exercițiu' : 'Add exercise')
                  }
                </Button>
              </div>
            )}
        </section>

        {/* Notes */}
        <section className="bg-cell rounded-[22px] p-4 sm:p-5">
          <h2 className="text-lg font-semibold text-label mb-3">
            <label htmlFor="daily-notes">{language === 'ro' ? 'Notițe zilnice' : 'Daily notes'}</label>
          </h2>
            <Textarea
              id="daily-notes"
              placeholder={language === 'ro' ? "Cum te simți astăzi? Notează orice observații..." : "How do you feel today? Note any observations..."}
              value={checkIn?.notes || notes} // Use checkIn.notes if available, otherwise local state
              onChange={(e) => {
                setNotes(e.target.value); // Update local state for immediate feedback
                // Debounce or update immediately depending on desired UX
                updateCheckInMutation.mutate({ ...checkIn, notes: e.target.value });
              }}
              rows={4}
            />
        </section>

        {/* Calendar with 28 Days */}
        {user?.start_date && ( // Only render if user.start_date is available
          <section className="bg-cell rounded-[22px] p-4 sm:p-5">
            <h2 className="text-lg font-semibold text-label mb-3 break-words">
              {language === 'ro' ? 'Calendar Program (28 Zile)' : 'Program Calendar (28 Days)'}
            </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 mb-4">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-3 h-3 rounded-full bg-tint shrink-0" aria-hidden="true" />
                  <span className="text-footnote text-label-2 min-w-0">
                    {language === 'ro' ? 'Complet (toate mesele și exercițiul)' : 'Complete (all meals & exercise)'}
                  </span>
                </div>
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-3 h-3 rounded-full bg-sys-red shrink-0" aria-hidden="true" />
                  <span className="text-footnote text-label-2 min-w-0">
                    {language === 'ro' ? 'Necomplet (zi trecută)' : 'Incomplete (past day)'}
                  </span>
                </div>
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-3 h-3 rounded-full bg-fill-2 shrink-0" aria-hidden="true" />
                  <span className="text-footnote text-label-2 min-w-0">
                    {language === 'ro' ? 'Zi viitoare' : 'Future day'}
                  </span>
                </div>
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-3 h-3 rounded-full ring-2 ring-tint shrink-0" aria-hidden="true" />
                  <span className="text-footnote text-label-2 min-w-0">
                    {language === 'ro' ? 'Ziua Selectată' : 'Selected Day'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                {Array.from({ length: 28 }, (_, i) => {
                  const dayNumber = i + 1;
                  const startDateObj = new Date(user.start_date);
                  const dayDate = addDays(startDateObj, i);
                  const dateStr = format(dayDate, 'yyyy-MM-dd');
                  const dayCheckIn = checkIns.find(c => format(new Date(c.date), 'yyyy-MM-dd') === dateStr);
                  
                  // Use selectedDate for current (highlighted) day in calendar
                  const isSelectedDay = format(dayDate, 'yyyy-MM-dd') === format(selectedDate, 'yyyy-MM-dd');
                  const isActualToday = format(dayDate, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');
                  const isPast = differenceInDays(dayDate, new Date()) < 0; // Check relative to today
                  const isFuture = differenceInDays(dayDate, new Date()) > 0; // Check relative to today
                  
                  const mealKeys = ['breakfast_completed', 'snack1_completed', 'lunch_completed', 'snack2_completed', 'dinner_completed'];
                  // COMPLETE = TOATE cele 5 mese finalizate (exercițiul e opțional)
                  const mealsCompleted = dayCheckIn && mealKeys.every(key => dayCheckIn[key]);
                  const isComplete = mealsCompleted;
                  
                  const isIncomplete = isPast && dayCheckIn && !isComplete;

                  return (
                    <button
                      key={dayNumber}
                      onClick={() => {
                        if (!isFuture) {
                          setSelectedDate(dayDate);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }
                      }}
                      disabled={isFuture}
                      aria-pressed={isSelectedDay}
                      className={`
                        min-h-[72px] min-w-0 rounded-[12px] transition-colors flex flex-col items-center justify-center px-1 py-2
                        ${isSelectedDay
                          ? 'bg-cell ring-2 ring-tint ring-inset' 
                          : isComplete 
                            ? 'bg-tint-soft' 
                            : isFuture
                              ? 'bg-fill opacity-50'
                              : 'bg-fill'
                        }
                        ${!isFuture ? 'cursor-pointer active:opacity-70' : 'cursor-not-allowed'}
                      `}
                    >
                      <div className={`text-xs truncate max-w-full ${
                        isIncomplete ? 'text-sys-red' : 'text-label-2'
                      }`}>
                        {format(dayDate, 'd MMM', { locale: language === 'ro' ? ro : enUS })}
                      </div>
                      <div className={`text-lg font-bold tabular-nums leading-tight ${
                        isSelectedDay ? 'text-tint-text' :
                        isComplete ? 'text-tint-text' :
                        isIncomplete ? 'text-sys-red' :
                        'text-label'
                      }`}>
                        {dayNumber}
                      </div>
                      {isSelectedDay && (
                        <div className="text-caption-2 font-semibold text-tint-text truncate max-w-full">
                          {language === 'ro' ? 'SELECTAT' : 'SELECTED'}
                        </div>
                      )}
                      {isActualToday && !isSelectedDay && ( // Only show TODAY if it's not the selected day
                          <div className="text-caption-2 font-semibold text-label-2 truncate max-w-full">
                            {language === 'ro' ? 'AZI' : 'TODAY'}
                          </div>
                      )}
                      {isComplete && !isSelectedDay && (
                        <CheckCircle2 className="w-4 h-4 text-tint mt-0.5" strokeWidth={1.75} />
                      )}
                      {isIncomplete && (
                        <div className="text-caption-2 font-semibold text-sys-red">!</div>
                      )}
                    </button>
                  );
                })}
              </div>

              <p className="text-footnote text-label-2 mt-4 text-center">
                {language === 'ro' 
                  ? 'Calendarul afișează progresul pe întregul ciclu de 28 de zile. Click pe o zi pentru a o vizualiza.'
                  : 'The calendar shows progress across the entire 28-day cycle. Click on a day to view it.'}
              </p>
          </section>
        )}
      </div>

      {/* Dietary Preferences Modal */}
      <DietaryPreferencesModal
        isOpen={showPreferencesModal}
        onClose={() => setShowPreferencesModal(false)}
        user={user}
        onSave={() => {
          base44.auth.me().then(setUser);
        }}
      />

      {/* Meal Detail Modal */}
      <Dialog open={!!selectedMealDetail} onOpenChange={() => setSelectedMealDetail(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          {selectedMealDetail && (
            <>
              <DialogHeader>
                <DialogTitle className="text-xl font-bold text-label break-words">
                  {language === 'ro' ? selectedMealDetail.name_ro : selectedMealDetail.name_en}
                </DialogTitle>
                <DialogDescription className="text-sm text-label-2">
                  {language === 'ro' ? 'Detalii complete rețetă și valori nutriționale' : 'Complete recipe details and nutritional values'}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-5 min-w-0">
                <img
                  src={selectedMealDetail.image_url}
                  alt={language === 'ro' ? selectedMealDetail.name_ro : selectedMealDetail.name_en}
                  className="w-full h-48 sm:h-64 object-cover rounded-[14px]"
                />

                {/* Macros */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                  <div className="bg-fill rounded-[14px] p-3 min-w-0">
                    <div className="text-xl font-bold text-label tabular-nums">{selectedMealDetail.calories}</div>
                    <div className="text-footnote text-label-2 truncate">{language === 'ro' ? 'Calorii' : 'Calories'}</div>
                  </div>
                  <div className="bg-fill rounded-[14px] p-3 min-w-0">
                    <div className="text-xl font-bold text-label tabular-nums">{selectedMealDetail.protein}g</div>
                    <div className="text-footnote text-label-2 truncate">{language === 'ro' ? 'Proteine' : 'Protein'}</div>
                  </div>
                  <div className="bg-fill rounded-[14px] p-3 min-w-0">
                    <div className="text-xl font-bold text-label tabular-nums">{selectedMealDetail.carbs}g</div>
                    <div className="text-footnote text-label-2 truncate">{language === 'ro' ? 'Carbohidrați' : 'Carbs'}</div>
                  </div>
                  <div className="bg-fill rounded-[14px] p-3 min-w-0">
                    <div className="text-xl font-bold text-label tabular-nums">{selectedMealDetail.fats ?? selectedMealDetail.fat ?? 0}g</div>
                    <div className="text-footnote text-label-2 truncate">{language === 'ro' ? 'Grăsimi' : 'Fat'}</div>
                  </div>
                </div>

                {/* Ingredients */}
                <div>
                  <h3 className="font-semibold text-lg mb-2 flex items-center gap-2 text-label">
                    <UtensilsCrossed className="w-5 h-5 text-tint shrink-0" strokeWidth={1.75} />
                    {language === 'ro' ? 'Ingrediente & Gramaje' : 'Ingredients & Portions'}
                  </h3>
                  <ul className="space-y-1.5">
                    {selectedMealDetail[language === 'ro' ? 'ingredients_ro' : 'ingredients_en']?.map((ingredient, i) => (
                      <li key={i} className="flex items-start gap-2 text-base min-w-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-tint mt-2.5 shrink-0" aria-hidden="true" />
                        <span className="text-label min-w-0 break-words">{ingredient}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Instructions */}
                <div>
                  <h3 className="font-semibold text-lg mb-2 flex items-center gap-2 text-label">
                    <Star className="w-5 h-5 text-tint shrink-0" strokeWidth={1.75} />
                    {language === 'ro' ? 'Instrucțiuni' : 'Instructions'}
                  </h3>
                  <ol className="space-y-2">
                    {selectedMealDetail[language === 'ro' ? 'instructions_ro' : 'instructions_en']?.map((instruction, i) => (
                      <li key={i} className="flex items-start gap-3 text-base min-w-0">
                        <span className="flex-shrink-0 w-6 h-6 bg-tint-soft rounded-full flex items-center justify-center text-tint-text font-semibold text-footnote tabular-nums">
                          {i + 1}
                        </span>
                        <span className="text-label min-w-0 break-words">{instruction}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Benefits */}
                <div className="bg-fill rounded-[14px] p-4">
                  <h3 className="font-semibold text-base text-label mb-1 flex items-center gap-2">
                    <Heart className="w-5 h-5 text-tint shrink-0" strokeWidth={1.75} />
                    {language === 'ro' ? 'Beneficii' : 'Benefits'}
                  </h3>
                  <p className="text-sm text-label-2 break-words">
                    {selectedMealDetail[language === 'ro' ? 'benefits_ro' : 'benefits_en']}
                  </p>
                </div>

                {/* Tags */}
                <div className="flex gap-2 flex-wrap">
                  {Boolean(selectedMealDetail.is_vegetarian) && (
                    <Badge className="border-0 bg-tint-soft text-tint-text text-footnote font-medium">
                      <Leaf className="w-3 h-3 mr-1" strokeWidth={1.75} />
                      {language === 'ro' ? 'Vegetarian' : 'Vegetarian'}
                    </Badge>
                  )}
                  {Boolean(selectedMealDetail.is_vegan) && (
                    <Badge className="border-0 bg-tint-soft text-tint-text text-footnote font-medium">
                      <Leaf className="w-3 h-3 mr-1" strokeWidth={1.75} />
                      {language === 'ro' ? 'Vegan' : 'Vegan'}
                    </Badge>
                  )}
                  {selectedMealDetail.allergens && selectedMealDetail.allergens.length === 0 && (
                    <Badge className="border-0 bg-fill text-label text-footnote font-medium">
                      {language === 'ro' ? 'Fără alergeni comuni' : 'No common allergens'}
                    </Badge>
                  )}
                </div>

                <Button
                  className="w-full"
                  onClick={() => setSelectedMealDetail(null)}
                >
                  {language === 'ro' ? 'Închide' : 'Close'}
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* ADD NEW RECIPE DIALOG - DIRECT DIN DAILY PLAN */}
      <Dialog open={showAddRecipeDialog} onOpenChange={setShowAddRecipeDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-label">
              {language === 'ro' ? 'Adaugă Rețetă Nouă' : 'Add New Recipe'}
            </DialogTitle>
            <DialogDescription className="text-sm text-label-2">
              {language === 'ro' 
                ? `Pentru: ${newRecipeForMealType === 'breakfast' ? 'Mic Dejun' : newRecipeForMealType === 'lunch' ? 'Prânz' : newRecipeForMealType === 'dinner' ? 'Cină' : newRecipeForMealType === 'snack1' ? 'Gustare Dimineață' : 'Gustare După-Amiază'}`
                : `For: ${newRecipeForMealType}`}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 min-w-0">
            {/* Nume + Buton Caută Online */}
            <div>
              <Label htmlFor="new-recipe-name" className="text-sm text-label-2 mb-2 block">{language === 'ro' ? 'Nume Rețetă *' : 'Recipe Name *'}</Label>
              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  id="new-recipe-name"
                  value={newRecipeData.name}
                  onChange={(e) => setNewRecipeData({ ...newRecipeData, name: e.target.value })}
                  placeholder={language === 'ro' ? 'Ex: Salată cu pui' : 'Ex: Chicken Salad'}
                  className="flex-1 min-w-0"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleSearchOnline}
                  disabled={isSearchingOnline || !newRecipeData.name.trim()}
                  className="shrink-0"
                >
                  {isSearchingOnline ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      {language === 'ro' ? 'Caut...' : 'Searching...'}
                    </>
                  ) : (
                    <>
                      {language === 'ro' ? 'Caută Online' : 'Search Online'}
                    </>
                  )}
                </Button>
              </div>
              <p className="text-footnote text-label-2 mt-1.5">
                {language === 'ro' 
                  ? 'Scrie numele și apasă "Caută Online" pentru macros + imagine automate' 
                  : 'Type name and click "Search Online" for auto macros + image'}
              </p>
            </div>

            {/* FOOD INGREDIENT PICKER - 200 ALIMENTE ROMÂNEȘTI */}
            <div className="rounded-[14px] p-4 bg-fill min-w-0">
              <h3 className="text-base font-semibold mb-3 text-label">
                {language === 'ro' ? 'Adaugă Ingrediente (200+ alimente)' : 'Add Ingredients (200+ foods)'}
              </h3>
              <FoodIngredientPicker onAddIngredient={handleAddIngredient} />
              
              {/* Lista ingrediente adăugate */}
              {recipeIngredients.length > 0 && (
                <div className="mt-4">
                  <p className="text-sm font-semibold text-label mb-2">
                    {language === 'ro' ? 'Ingrediente adăugate:' : 'Added ingredients:'}
                  </p>
                  <div className="ios-list">
                    {recipeIngredients.map((ing, idx) => (
                      <div key={idx} className="flex items-center justify-between gap-2 min-h-11 pl-4 pr-1 py-1">
                        <span className="text-sm text-label min-w-0 break-words tabular-nums">
                          {ing.name} - {ing.quantity}{ing.unit} ({ing.calories} kcal)
                        </span>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={language === 'ro' ? 'Șterge ingredientul' : 'Remove ingredient'}
                          onClick={() => handleRemoveIngredient(idx)}
                        >
                          <X className="text-sys-red" strokeWidth={1.75} />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Macronutrienți - AUTO-CALCULATE */}
            <div>
              <Label className="text-sm text-label-2 block">{language === 'ro' ? 'Macronutrienți (Auto-calculate din ingrediente)' : 'Macros (Auto-calculated from ingredients)'}</Label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
                <div className="bg-fill rounded-[14px] p-3 text-center min-w-0">
                  <div className="text-xl font-bold text-label tabular-nums">{newRecipeData.calories}</div>
                  <div className="text-footnote text-label-2 truncate">Calorii</div>
                </div>
                <div className="bg-fill rounded-[14px] p-3 text-center min-w-0">
                  <div className="text-xl font-bold text-label tabular-nums">{newRecipeData.protein}g</div>
                  <div className="text-footnote text-label-2 truncate">Proteine</div>
                </div>
                <div className="bg-fill rounded-[14px] p-3 text-center min-w-0">
                  <div className="text-xl font-bold text-label tabular-nums">{newRecipeData.carbs}g</div>
                  <div className="text-footnote text-label-2 truncate">Carbohidrați</div>
                </div>
                <div className="bg-fill rounded-[14px] p-3 text-center min-w-0">
                  <div className="text-xl font-bold text-label tabular-nums">{newRecipeData.fat}g</div>
                  <div className="text-footnote text-label-2 truncate">Grăsimi</div>
                </div>
              </div>
            </div>

            {/* Instrucțiuni (pași preparare) */}
            <div>
              <Label htmlFor="new-recipe-instructions" className="text-sm text-label-2 mb-2 block">{language === 'ro' ? 'Instrucțiuni de preparare' : 'Preparation Instructions'}</Label>
              <Textarea
                id="new-recipe-instructions"
                value={newRecipeData.description}
                onChange={(e) => setNewRecipeData({ ...newRecipeData, description: e.target.value })}
                placeholder={language === 'ro' ? '1. Fierbe apa și orezul\n2. Gătește puiul la tigaie\n3. Amestecă și servește' : '1. Boil water and rice\n2. Cook chicken in pan\n3. Mix and serve'}
                rows={4}
              />
            </div>

            {/* Faze compatibile */}
            <div>
              <Label className="text-sm text-label-2 block">{language === 'ro' ? 'Faze compatibile *' : 'Compatible Phases *'}</Label>
              <div className="flex flex-wrap gap-x-5 gap-y-1 mt-1">
                <div className="flex items-center gap-2 min-h-11">
                  <Checkbox
                    id="phase1"
                    checked={newRecipeData.phases.includes(1)}
                    onCheckedChange={() => togglePhaseForNewRecipe(1)}
                  />
                  <label htmlFor="phase1" className="flex items-center gap-1.5 text-base text-label cursor-pointer min-h-11">
                    <span className="w-2 h-2 rounded-full bg-sys-orange" aria-hidden="true" />
                    {language === 'ro' ? 'Faza 1' : 'Phase 1'}
                  </label>
                </div>
                <div className="flex items-center gap-2 min-h-11">
                  <Checkbox
                    id="phase2"
                    checked={newRecipeData.phases.includes(2)}
                    onCheckedChange={() => togglePhaseForNewRecipe(2)}
                  />
                  <label htmlFor="phase2" className="flex items-center gap-1.5 text-base text-label cursor-pointer min-h-11">
                    <span className="w-2 h-2 rounded-full bg-tint" aria-hidden="true" />
                    {language === 'ro' ? 'Faza 2' : 'Phase 2'}
                  </label>
                </div>
                <div className="flex items-center gap-2 min-h-11">
                  <Checkbox
                    id="phase3"
                    checked={newRecipeData.phases.includes(3)}
                    onCheckedChange={() => togglePhaseForNewRecipe(3)}
                  />
                  <label htmlFor="phase3" className="flex items-center gap-1.5 text-base text-label cursor-pointer min-h-11">
                    <span className="w-2 h-2 rounded-full bg-sys-purple" aria-hidden="true" />
                    {language === 'ro' ? 'Faza 3' : 'Phase 3'}
                  </label>
                </div>
              </div>
            </div>

            {/* Save Button */}
            <div className="flex gap-3 pt-2">
              <Button
                variant="secondary"
                onClick={() => {
                  setShowAddRecipeDialog(false);
                  setNewRecipeData({ name: '', description: '', calories: 0, protein: 0, carbs: 0, fat: 0, phases: [] });
                  setNewRecipeForMealType(null);
                }}
                className="flex-1"
              >
                {language === 'ro' ? 'Anulează' : 'Cancel'}
              </Button>
              <Button
                onClick={handleSaveNewRecipe}
                disabled={createRecipeMutation.isPending}
                className="flex-1"
              >
                {createRecipeMutation.isPending 
                  ? (language === 'ro' ? 'Se salvează...' : 'Saving...') 
                  : (language === 'ro' ? 'Salvează' : 'Save')}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
