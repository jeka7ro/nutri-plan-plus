import React, { useState, useMemo, useRef } from "react";
import localApi from "@/api/localClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ChefHat,
  Plus,
  Trash2,
  Edit,
  Users,
  Lock,
  Image as ImageIcon,
  Save,
  X,
  Loader2,
  CheckCircle,
  XCircle,
  HelpCircle,
  Flame
} from "lucide-react";
import { useLanguage } from "../components/LanguageContext";
import { useToast } from "@/components/ui/use-toast";
import { getPhaseInfo } from "@/utils/phaseUtils";

export default function MyRecipes() {
  const { language } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState(null);
  const [user, setUser] = useState(null);
  const [editingRecipe, setEditingRecipe] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    ingredients_text: '', // Ingrediente (unul per linie)
    instructions_text: '', // Instrucțiuni (pași)
    image_url: '',
    meal_type: 'breakfast',
    phase: null,
    is_public_to_friends: false,
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
  });
  const [isSearchingOnline, setIsSearchingOnline] = useState(false);
  const [imagePreview, setImagePreview] = useState('');
  const [imageOptions, setImageOptions] = useState([]);
  const [selectedImage, setSelectedImage] = useState('');
  const fileInputRef = useRef(null);

  const { data: myRecipes = [], isLoading } = useQuery({
    queryKey: ['myRecipes'],
    queryFn: () => localApi.userRecipes.list(),
  });

  // Get user info
  React.useEffect(() => {
    localApi.auth.me().then(setUser).catch(() => {});
  }, []);

  const createMutation = useMutation({
    mutationFn: (data) => localApi.userRecipes.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['myRecipes']);
      queryClient.invalidateQueries(['recipes']); // Invalidate recipes cache pentru DailyPlan
      setShowAddDialog(false);
      resetForm();
      toast({
        title: language === 'ro' ? "Rețetă adăugată!" : "Recipe added!",
        description: language === 'ro' ? "Rețeta ta a fost salvată cu succes." : "Your recipe was saved successfully.",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => localApi.userRecipes.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['myRecipes']);
      queryClient.invalidateQueries(['recipes']); // Invalidate recipes cache pentru DailyPlan
      setEditingRecipe(null);
      setShowAddDialog(false);
      resetForm();
      toast({
        title: language === 'ro' ? "Rețetă actualizată!" : "Recipe updated!",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => localApi.userRecipes.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['myRecipes']);
      toast({
        title: language === 'ro' ? "Rețetă ștearsă!" : "Recipe deleted!",
      });
    },
  });

  const optionalLabel = language === 'ro' ? '(opțional)' : '(optional)';

  const imageLibrary = {
    chicken: [
      'https://images.unsplash.com/photo-1604908176997-12518821c0e2?w=800&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&auto=format&fit=crop',
    ],
    quinoa: [
      'https://images.unsplash.com/photo-1525755662778-989d0524087e?w=800&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1512621776951-aaa3875b4372?w=800&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1604908177225-d33202c48493?w=800&auto=format&fit=crop',
    ],
    pumpkin: [
      'https://images.unsplash.com/photo-1475855581690-80accde3ae2b?w=800&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=800&auto=format&fit=crop',
    ],
    broccoli: [
      'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=800&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=800&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1512621776951-aaa3875b4372?w=800&auto=format&fit=crop',
    ],
    rice: [
      'https://images.unsplash.com/photo-1562059390-a761a084768e?w=800&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=800&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1543353071-10c8ba85a904?w=800&auto=format&fit=crop',
    ],
    default: [
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&auto=format&fit=crop',
    ],
  };

  const keywordConfigs = [
    {
      regex: /pui|chicken|curcan|turkey/i,
      key: 'chicken',
      coreIngredients: {
        ro: ['300g piept pui'],
        en: ['300g chicken breast'],
      },
      optionalIngredients: {
        ro: ['200g broccoli', '1 ardei gras', '1 ceapă', 'Usturoi, ierburi, lămâie'],
        en: ['200g broccoli', '1 bell pepper', '1 onion', 'Garlic, herbs, lemon'],
      },
      instructionCore: {
        ro: 'Gătește pieptul de pui la tigaie/grătar până devine fraged.',
        en: 'Cook the chicken breast in a pan/grill until tender.',
      },
      instructionOptional: {
        ro: 'Adaugă legumele/condimentele opționale după gust.',
        en: 'Add the optional vegetables/seasonings to taste.',
      },
      benefit: {
        ro: 'Proteine de înaltă calitate',
        en: 'High-quality protein',
      },
      image: 'chicken',
    },
    {
      regex: /quinoa/i,
      key: 'quinoa',
      coreIngredients: {
        ro: ['1 cană quinoa, clătită'],
        en: ['1 cup quinoa, rinsed'],
      },
      optionalIngredients: {
        ro: [],
        en: [],
      },
      instructionCore: {
        ro: 'Fierbe quinoa 15 minute în apă cu puțină sare.',
        en: 'Cook quinoa for 15 minutes in lightly salted water.',
      },
      benefit: {
        ro: 'Carbohidrați complecși și fibre',
        en: 'Complex carbs and fiber',
      },
      image: 'quinoa',
    },
    {
      regex: /dovleac|pumpkin/i,
      key: 'pumpkin',
      coreIngredients: {
        ro: ['250g dovleac tăiat cuburi'],
        en: ['250g pumpkin, diced'],
      },
      optionalIngredients: {
        ro: [],
        en: [],
      },
      instructionCore: {
        ro: 'Coace sau gătește dovleacul până devine fraged.',
        en: 'Roast or cook the pumpkin until tender.',
      },
      benefit: {
        ro: 'Vitamina A și antioxidanți',
        en: 'Vitamin A and antioxidants',
      },
      image: 'pumpkin',
    },
    {
      regex: /broccoli/i,
      key: 'broccoli',
      coreIngredients: {
        ro: ['200g broccoli desfăcut buchețele'],
        en: ['200g broccoli florets'],
      },
      optionalIngredients: {
        ro: [],
        en: [],
      },
      instructionCore: {
        ro: 'Blanșează broccoli 3-4 minute sau gătește-l la abur.',
        en: 'Blanch the broccoli for 3-4 minutes or steam it.',
      },
      benefit: {
        ro: 'Vitamine C și K',
        en: 'Vitamins C and K',
      },
      image: 'broccoli',
    },
    {
      regex: /orez|rice/i,
      key: 'rice',
      coreIngredients: {
        ro: ['1 cană orez brun'],
        en: ['1 cup brown rice'],
      },
      optionalIngredients: {
        ro: [],
        en: [],
      },
      instructionCore: {
        ro: 'Fierbe orezul conform instrucțiunilor de pe ambalaj.',
        en: 'Cook rice according to package instructions.',
      },
      benefit: {
        ro: 'Carbohidrați complecși pentru energie',
        en: 'Complex carbs for energy',
      },
      image: 'rice',
    },
  ];

  const buildSmartRecipeFromName = (name) => {
    const lower = name.toLowerCase();
    const matchedConfigs = keywordConfigs.filter((config) => config.regex.test(lower));

    if (matchedConfigs.length === 0) {
      return null;
    }

    const ingredientSet = new Set();
    const instructionSteps = [];
    const optionalInstructionSet = new Set();
    const benefitSet = new Set();
    const imageKeywords = [];

    matchedConfigs.forEach((config) => {
      config.coreIngredients[language].forEach((item) => ingredientSet.add(item));
      if (config.optionalIngredients?.[language]?.length) {
        config.optionalIngredients[language].forEach((item) =>
          ingredientSet.add(`${item} ${optionalLabel}`)
        );
      }
      instructionSteps.push(config.instructionCore[language]);
      if (config.optionalIngredients?.[language]?.length && config.instructionOptional?.[language]) {
        optionalInstructionSet.add(config.instructionOptional[language]);
      }
      benefitSet.add(config.benefit[language]);
      imageKeywords.push(config.image);
    });

    // Step order: preparare componente, fierbere garnitură/quinoa, combinare
    const combinedInstructions = [];
    let stepCounter = 1;
    instructionSteps.forEach((step) => {
      combinedInstructions.push(`${stepCounter}. ${step}`);
      stepCounter += 1;
    });
    optionalInstructionSet.forEach((optionalStep) => {
      combinedInstructions.push(`${stepCounter}. ${optionalStep}`);
      stepCounter += 1;
    });
    combinedInstructions.push(
      `${stepCounter}. ${language === 'ro' ? 'Amestecă toate ingredientele și asezonează după gust.' : 'Combine all ingredients and season to taste.'}`
    );

    const description = Array.from(benefitSet).join(', ');

    const imageUrlsRaw = [];
    imageKeywords.forEach((key) => {
      const pool = imageLibrary[key] || [];
      pool.forEach((url) => imageUrlsRaw.push(url));
    });
    if (imageUrlsRaw.length === 0) {
      imageLibrary.default.forEach((url) => imageUrlsRaw.push(url));
    }
    const uniqueImageUrls = Array.from(new Set(imageUrlsRaw)).slice(0, 4);

    return {
      ingredients: Array.from(ingredientSet),
      instructions: combinedInstructions,
      benefits: description,
      imageUrls: uniqueImageUrls,
    };
  };

  const handleSearchOnline = async () => {
    if (!formData.name.trim()) {
      toast({
        title: language === 'ro' ? 'Introdu numele rețetei' : 'Enter recipe name',
        variant: "destructive",
      });
      return;
    }

    setIsSearchingOnline(true);

    try {
      const recipeName = formData.name.toLowerCase();
      const smartRecipe = buildSmartRecipeFromName(recipeName);

      // Calculează macros bazat pe numele rețetei și meal type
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
      } else if (/terci|porridge|oatmeal|ovăz|oats/i.test(recipeName)) {
        estimatedCalories = 300;
        estimatedProtein = 12;
        estimatedCarbs = 55;
        estimatedFat = 6;
      } else if (/quinoa/i.test(recipeName)) {
        estimatedCalories = 320;
        estimatedProtein = 14;
        estimatedCarbs = 60;
        estimatedFat = 5;
      } else if (/fructe|fruit|berries|mere|apples/i.test(recipeName)) {
        estimatedCalories = 150;
        estimatedProtein = 2;
        estimatedCarbs = 35;
        estimatedFat = 1;
      }

      // Ajustare pe meal type
      if (formData.meal_type === 'snack1' || formData.meal_type === 'snack2') {
        estimatedCalories = Math.round(estimatedCalories * 0.4); // Snack = 40% din masă principală
        estimatedProtein = Math.round(estimatedProtein * 0.4);
        estimatedCarbs = Math.round(estimatedCarbs * 0.4);
        estimatedFat = Math.round(estimatedFat * 0.4);
      }

      if (smartRecipe) {
        setImageOptions(smartRecipe.imageUrls);
        const defaultImage = smartRecipe.imageUrls[0] || '';
        setSelectedImage(defaultImage);
        setFormData((prev) => ({
          ...prev,
          ingredients_text: smartRecipe.ingredients.join('\n'),
          instructions_text: smartRecipe.instructions.join('\n'),
          image_url: defaultImage,
          description: smartRecipe.benefits,
          calories: estimatedCalories,
          protein: estimatedProtein,
          carbs: estimatedCarbs,
          fat: estimatedFat,
        }));
        setImagePreview(defaultImage);
      } else {
        setImageOptions(imageLibrary.default);
        const fallback = imageLibrary.default[0] || '';
        setSelectedImage(fallback);
        setFormData((prev) => ({
          ...prev,
          image_url: fallback,
          calories: estimatedCalories,
          protein: estimatedProtein,
          carbs: estimatedCarbs,
          fat: estimatedFat,
        }));
        setImagePreview(fallback);
        toast({
          title: language === 'ro' ? 'ℹ️ Sugestie limitată' : 'ℹ️ Limited suggestion',
          description: language === 'ro'
            ? 'Nu am recunoscut ingredientele principale. Completează manual.'
            : 'Could not detect main ingredients. Please fill in manually.',
        });
      }

      toast({
        title: language === 'ro' ? 'Rețetă completată!' : 'Recipe completed!',
        description: language === 'ro' 
          ? `Ingrediente, instrucțiuni, imagine și valori nutriționale generate.` 
          : `Ingredients, instructions, image and nutritional values generated.`,
      });

    } catch (error) {
      toast({
        title: language === 'ro' ? 'Eroare' : 'Error',
        description: language === 'ro' ? 'Nu s-a putut căuta online' : 'Could not search online',
        variant: "destructive",
      });
    } finally {
      setIsSearchingOnline(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      ingredients_text: '',
      instructions_text: '',
      image_url: '',
      meal_type: 'breakfast',
      phases: [], // Array pentru multiple faze
      is_public_to_friends: false,
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
    });
    setImagePreview('');
    setImageOptions([]);
    setSelectedImage('');
  };

  const handleEdit = (recipe) => {
    setEditingRecipe(recipe);
    setFormData({
      name: recipe.name,
      description: recipe.description || '',
      ingredients_text: recipe.ingredients_text || '',
      instructions_text: recipe.instructions_text || '',
      image_url: recipe.image_url || '',
      meal_type: recipe.meal_type,
      phases: recipe.phases || (recipe.phase ? [recipe.phase] : []), // Convertește phase vechi la array
      is_public_to_friends: recipe.is_public_to_friends,
      calories: recipe.calories || 0,
      protein: recipe.protein || 0,
      carbs: recipe.carbs || 0,
      fat: recipe.fat || 0,
    });
    setImagePreview(recipe.image_url || '');
    setImageOptions([]);
    setSelectedImage(recipe.image_url || '');
    setShowAddDialog(true);
  };

  const togglePhase = (phaseNumber) => {
    setFormData(prev => ({
      ...prev,
      phases: prev.phases.includes(phaseNumber)
        ? prev.phases.filter(p => p !== phaseNumber)
        : [...prev.phases, phaseNumber]
    }));
  };

  const handleSave = () => {
    if (!formData.name.trim()) {
      toast({
        title: language === 'ro' ? "Eroare" : "Error",
        description: language === 'ro' ? "Numele este obligatoriu" : "Name is required",
        variant: "destructive",
      });
      return;
    }

    const dataToSave = {
      ...formData,
      name_ro: formData.name, // Salvăm numele în ambele limbi
    };

    if (editingRecipe) {
      updateMutation.mutate({ id: editingRecipe.id, data: dataToSave });
    } else {
      createMutation.mutate(dataToSave);
    }
  };

  const mealTypeLabels = {
    breakfast: { ro: 'Mic dejun', en: 'Breakfast' },
    snack1: { ro: 'Gustare 1', en: 'Snack 1' },
    lunch: { ro: 'Prânz', en: 'Lunch' },
    snack2: { ro: 'Gustare 2', en: 'Snack 2' },
    dinner: { ro: 'Cină', en: 'Dinner' },
  };

  const phaseLabels = {
    1: { ro: 'Faza 1 (Destresare)', en: 'Phase 1 (Unwind)' },
    2: { ro: 'Faza 2 (Deblocare)', en: 'Phase 2 (Unlock)' },
    3: { ro: 'Faza 3 (Ardere)', en: 'Phase 3 (Unleash)' },
    null: { ro: 'Toate fazele', en: 'All phases' },
  };

  const phaseAllowedData = useMemo(() => {
    if (!formData.phases || formData.phases.length === 0) return [];
    return formData.phases.map((phase) => {
      const info = getPhaseInfo(phase, language);
      return {
        phase,
        label: phaseLabels[phase]?.[language] || `Phase ${phase}`,
        allowed: (info?.allowedFoods?.yes || []).map((item) => item.toLowerCase()),
        forbidden: (info?.allowedFoods?.no || []).map((item) => item.toLowerCase()),
      };
    });
  }, [formData.phases, language]);

  const ingredientChecks = useMemo(() => {
    const lines = (formData.ingredients_text || '')
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    if (lines.length === 0 || phaseAllowedData.length === 0) {
      return [];
    }

    return lines.map((line) => {
      const normalized = line.toLowerCase();
      const matchedAllowed = [];
      const matchedForbidden = [];

      phaseAllowedData.forEach(({ label, allowed, forbidden }) => {
        if (forbidden.some((item) => normalized.includes(item))) {
          matchedForbidden.push(label);
        } else if (allowed.some((item) => normalized.includes(item))) {
          matchedAllowed.push(label);
        }
      });

      let status = 'unknown';
      let message;
      if (matchedForbidden.length > 0) {
        status = 'forbidden';
        message = language === 'ro'
          ? `Nu este permis în: ${matchedForbidden.join(', ')}`
          : `Not allowed in: ${matchedForbidden.join(', ')}`;
      } else if (matchedAllowed.length > 0) {
        status = 'allowed';
        message = language === 'ro'
          ? `Permis în: ${matchedAllowed.join(', ')}`
          : `Allowed in: ${matchedAllowed.join(', ')}`;
      } else {
        status = 'unknown';
        message = language === 'ro'
          ? 'Ingredient necunoscut pentru fazele selectate'
          : 'Unknown ingredient for selected phases';
      }

      return { line, status, message };
    });
  }, [formData.ingredients_text, phaseAllowedData, language]);

  const handleImageUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 8 * 1024 * 1024) {
      toast({
        title: language === 'ro' ? 'Imagine prea mare' : 'Image too large',
        description: language === 'ro'
          ? 'Limita este de 8MB.'
          : 'Maximum allowed size is 8MB.',
        variant: 'destructive',
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (loadEvent) => {
      const dataUrl = loadEvent.target?.result;
      if (typeof dataUrl === 'string') {
        setFormData((prev) => ({ ...prev, image_url: dataUrl }));
        setImagePreview(dataUrl);
        setSelectedImage(dataUrl);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = () => {
    setFormData((prev) => ({ ...prev, image_url: '' }));
    setImagePreview('');
    setSelectedImage('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const ingredientStatusIcon = (status) => {
    if (status === 'allowed') {
      return <CheckCircle className="w-4 h-4 text-tint shrink-0" strokeWidth={1.75} />;
    }
    if (status === 'forbidden') {
      return <XCircle className="w-4 h-4 text-sys-red shrink-0" strokeWidth={1.75} />;
    }
    return <HelpCircle className="w-4 h-4 text-sys-orange shrink-0" strokeWidth={1.75} />;
  };

  const handleAddClick = () => {
    // Verifică limita FREE
    if (user?.subscription_plan === 'free' && myRecipes.length >= 1) {
      toast({
        title: language === 'ro' ? 'Limită Plan Standard Atinsă' : 'Free Plan Limit Reached',
        description: language === 'ro' 
          ? 'Ai atins limita de 1 rețetă pentru contul FREE. Upgrade la Premium pentru rețete nelimitate!' 
          : 'You reached the limit of 1 recipe for FREE account. Upgrade to Premium for unlimited recipes!',
        variant: 'destructive',
        duration: 5000,
      });
      return;
    }
    resetForm();
    setEditingRecipe(null);
    setShowAddDialog(true);
  };

  const phaseDot = (p) => (p === 1 ? 'bg-sys-orange' : p === 2 ? 'bg-tint' : 'bg-sys-purple');
  const chip = "inline-flex items-center gap-1.5 rounded-full bg-fill px-2 py-0.5 text-xs font-medium text-label";

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 min-h-screen max-w-full overflow-x-hidden">
      <div className="max-w-5xl w-full space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0 flex-1 basis-56">
            <h1 className="text-3xl font-bold text-label flex items-center gap-3 min-w-0">
              <ChefHat className="w-7 h-7 text-tint shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span className="min-w-0 break-words">{language === 'ro' ? 'Rețetele Mele' : 'My Recipes'}</span>
            </h1>
            <p className="text-sm text-label-2 mt-1">
              {language === 'ro' 
                ? 'Creează și gestionează rețetele tale personalizate' 
                : 'Create and manage your custom recipes'}
            </p>
          </div>
          <Button onClick={handleAddClick} className="shrink-0">
            <Plus strokeWidth={2} />
            {language === 'ro' ? 'Adaugă Rețetă' : 'Add Recipe'}
          </Button>
        </div>

        {/* Recipes Grid */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <Loader2 className="w-8 h-8 text-tint animate-spin" strokeWidth={1.75} />
            <p className="text-sm text-label-2">{language === 'ro' ? 'Se încarcă...' : 'Loading...'}</p>
          </div>
        ) : myRecipes.length > 0 ? (
          <div className="grid grid-cols-1 min-[560px]:grid-cols-2 lg:grid-cols-3 gap-4">
            {myRecipes.map((recipe) => (
              <Card 
                key={recipe.id} 
                className="p-3 flex flex-col cursor-pointer transition-opacity active:opacity-90"
                onClick={() => {
                  setSelectedRecipe(recipe);
                  setShowDetailsDialog(true);
                }}
              >
                {recipe.image_url ? (
                  <div className="w-full aspect-[4/3] overflow-hidden rounded-[14px] bg-fill">
                    <img 
                      src={recipe.image_url} 
                      alt={recipe.name}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  </div>
                ) : (
                  <div className="w-full aspect-[4/3] rounded-[14px] bg-fill flex items-center justify-center">
                    <ChefHat className="w-12 h-12 text-label-3" strokeWidth={1.75} aria-hidden="true" />
                  </div>
                )}
                
                <div className="px-1 pt-3 pb-1 space-y-2 min-w-0 flex-1 flex flex-col">
                  <div className="flex flex-wrap gap-1.5">
                    {(recipe.phases && recipe.phases.length > 0) ? (
                      recipe.phases.map(p => (
                        <span key={p} className={chip}>
                          <span className={`w-1.5 h-1.5 rounded-full ${phaseDot(p)}`} aria-hidden="true" />
                          {phaseLabels[p]?.[language]}
                        </span>
                      ))
                    ) : recipe.phase ? (
                      <span className={chip}>
                        <span className={`w-1.5 h-1.5 rounded-full ${phaseDot(recipe.phase)}`} aria-hidden="true" />
                        {phaseLabels[recipe.phase]?.[language]}
                      </span>
                    ) : (
                      <span className={chip}>
                        {phaseLabels[null][language]}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-label line-clamp-2 break-words">
                      {recipe.name_ro || recipe.name}
                    </h3>
                    {recipe.description && (
                      <p className="text-sm text-label-2 line-clamp-2 break-words mt-0.5">
                        {recipe.description}
                      </p>
                    )}
                  </div>

                  <p className="text-footnote text-label-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                    <span>{recipe.calories || 0} kcal · {recipe.protein || 0}g {language === 'ro' ? 'Proteine' : 'Protein'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{mealTypeLabels[recipe.meal_type]?.[language] || recipe.meal_type}</span>
                    <span aria-hidden="true">·</span>
                    {recipe.is_public_to_friends ? (
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-tint" strokeWidth={1.75} aria-hidden="true" />
                        {language === 'ro' ? 'Public' : 'Public'}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5 text-label-3" strokeWidth={1.75} aria-hidden="true" />
                        {language === 'ro' ? 'Privat' : 'Private'}
                      </span>
                    )}
                  </p>

                  <div className="flex gap-2 pt-1 mt-auto" onClick={(e) => e.stopPropagation()}>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleEdit(recipe)}
                      className="flex-1 min-w-0"
                    >
                      <Edit strokeWidth={1.75} />
                      <span className="truncate">{language === 'ro' ? 'Editează' : 'Edit'}</span>
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          size="icon"
                          variant="secondary"
                          disabled={deleteMutation.isPending}
                          className="text-sys-red shrink-0"
                          aria-label={language === 'ro' ? 'Șterge rețeta' : 'Delete recipe'}
                        >
                          <Trash2 strokeWidth={1.75} />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>
                            {language === 'ro' ? 'Ștergi această rețetă?' : 'Delete this recipe?'}
                          </AlertDialogTitle>
                          <AlertDialogDescription className="break-words">
                            {recipe.name_ro || recipe.name}
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>{language === 'ro' ? 'Anulează' : 'Cancel'}</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => deleteMutation.mutate(recipe.id)}
                            className="bg-destructive text-white"
                          >
                            {language === 'ro' ? 'Șterge' : 'Delete'}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="p-10 text-center">
              <ChefHat className="w-12 h-12 mx-auto mb-3 text-label-3" strokeWidth={1.75} aria-hidden="true" />
              <p className="text-lg font-semibold text-label">
                {language === 'ro' ? 'Încă nu ai rețete personalizate' : 'No custom recipes yet'}
              </p>
              <p className="text-sm text-label-2 mt-1">
                {language === 'ro' ? 'Creează prima ta rețetă personalizată!' : 'Create your first custom recipe!'}
              </p>
              <Button onClick={handleAddClick} className="mt-5">
                <Plus strokeWidth={2} />
                {language === 'ro' ? 'Adaugă Rețetă' : 'Add Recipe'}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Add/Edit Dialog - SCROLLABLE! */}
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogContent className="sm:max-w-2xl">
            <DialogHeader className="text-left">
              <DialogTitle className="text-xl font-bold flex items-center gap-2 min-w-0">
                <ChefHat className="w-6 h-6 text-tint shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span className="min-w-0 break-words">
                  {editingRecipe 
                    ? (language === 'ro' ? 'Editează Rețeta' : 'Edit Recipe')
                    : (language === 'ro' ? 'Adaugă Rețetă Nouă' : 'Add New Recipe')}
                </span>
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-5 min-w-0">
              <div className="space-y-2">
                <Label htmlFor="name">{language === 'ro' ? 'Nume' : 'Name'} *</Label>
                <div className="flex gap-2 min-w-0">
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder={language === 'ro' ? 'Ex: Omletă cu legume' : 'Ex: Veggie Omelette'}
                    className="flex-1 min-w-0"
                    autoFocus={false}
                    onFocus={(e) => {
                      // Previne inserarea textului - selectează tot textul dacă există
                      if (e.target.value) {
                        e.target.select();
                      }
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleSearchOnline}
                    disabled={isSearchingOnline || !formData.name.trim()}
                    className="shrink-0 px-4"
                  >
                    {isSearchingOnline ? 'Se caută...' : 'Caută Online'}
                  </Button>
                </div>
                <p className="text-footnote text-label-2">
                  {language === 'ro' 
                    ? 'Caută online pentru imagine automată' 
                    : 'Search online for auto image'}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">{language === 'ro' ? 'Descriere (opțional)' : 'Description (optional)'}</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder={language === 'ro' ? 'Descriere scurtă...' : 'Short description...'}
                  rows={2}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="ingredients">{language === 'ro' ? 'Ingrediente (unul per linie)' : 'Ingredients (one per line)'}</Label>
                <Textarea
                  id="ingredients"
                  value={formData.ingredients_text}
                  onChange={(e) => setFormData({ ...formData, ingredients_text: e.target.value })}
                  placeholder=""
                  rows={5}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="instructions">{language === 'ro' ? 'Instrucțiuni (pași de preparare)' : 'Instructions (preparation steps)'}</Label>
                <Textarea
                  id="instructions"
                  value={formData.instructions_text}
                  onChange={(e) => setFormData({ ...formData, instructions_text: e.target.value })}
                  placeholder=""
                  rows={5}
                />
              </div>

              {formData.ingredients_text.trim().length > 0 && formData.phases.length === 0 && (
                <div className="flex items-start gap-2 rounded-[14px] bg-fill px-3 py-2.5 text-footnote text-label">
                  <HelpCircle className="w-4 h-4 mt-0.5 text-sys-orange shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span className="min-w-0 break-words">
                    {language === 'ro'
                      ? 'Selectează cel puțin o fază pentru a verifica dacă ingredientele sunt permise.'
                      : 'Select at least one phase to validate your ingredients.'}
                  </span>
                </div>
              )}

              {ingredientChecks.length > 0 && (
                <div className="space-y-2">
                  <Label className="text-sm font-semibold">
                    {language === 'ro' ? 'Compatibilitate ingrediente' : 'Ingredient compatibility'}
                  </Label>
                  <div className="rounded-[14px] bg-fill divide-y divide-separator overflow-hidden">
                    {ingredientChecks.map(({ line, status, message }, index) => (
                      <div
                        key={`${line}-${index}`}
                        className="flex items-start gap-2.5 px-3 py-2.5 min-w-0"
                      >
                        <span className="mt-0.5">{ingredientStatusIcon(status)}</span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-label break-words">{line}</p>
                          <p className={`text-footnote break-words ${
                            status === 'allowed'
                              ? 'text-tint-text'
                              : status === 'forbidden'
                              ? 'text-sys-red'
                              : 'text-label-2'
                          }`}>{message}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="image_url">{language === 'ro' ? 'Poză rețetă (opțional)' : 'Recipe image (optional)'}</Label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageUpload}
                />
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()} className="max-w-full">
                      <ImageIcon strokeWidth={1.75} />
                      <span className="truncate">{language === 'ro' ? 'Încarcă din galerie/cameră' : 'Upload from gallery/camera'}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={handleRemoveImage}
                      disabled={!imagePreview}
                      className="text-sys-red max-w-full"
                    >
                      <X strokeWidth={1.75} />
                      <span className="truncate">{language === 'ro' ? 'Șterge imaginea' : 'Remove image'}</span>
                    </Button>
                  </div>
                  <Input
                    id="image_url"
                    value={formData.image_url}
                    onChange={(e) => {
                      const value = e.target.value;
                      setFormData({ ...formData, image_url: value });
                      setImagePreview(value);
                      setSelectedImage(value);
                    }}
                    placeholder="https://..."
                  />
                  {imagePreview && (
                    <div className="w-full max-w-[200px] aspect-[4/3] rounded-[14px] overflow-hidden bg-fill">
                      <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                    </div>
                  )}
                </div>
              </div>

              {imageOptions.length > 0 && (
                <div className="space-y-2">
                  <Label className="text-sm font-semibold">
                    {language === 'ro' ? 'Sugestii de imagini' : 'Suggested images'}
                  </Label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {imageOptions.map((url) => {
                      const isSelected = selectedImage === url;
                      return (
                        <button
                          type="button"
                          key={url}
                          aria-pressed={isSelected}
                          onClick={() => {
                            setSelectedImage(url);
                            setFormData((prev) => ({ ...prev, image_url: url }));
                            setImagePreview(url);
                          }}
                          className={`rounded-[14px] overflow-hidden ring-offset-2 ring-offset-card transition-shadow ${
                            isSelected
                              ? 'ring-[3px] ring-tint'
                              : 'ring-0'
                          }`}
                        >
                          <img src={url} alt="Recipe suggestion" className="w-full h-28 object-cover" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <Label>{language === 'ro' ? 'Tip Masă' : 'Meal Type'} *</Label>
                <Select value={formData.meal_type} onValueChange={(value) => setFormData({ ...formData, meal_type: value })}>
                  <SelectTrigger aria-label={language === 'ro' ? 'Tip Masă' : 'Meal Type'}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="breakfast">{language === 'ro' ? 'Mic dejun' : 'Breakfast'}</SelectItem>
                    <SelectItem value="snack1">{language === 'ro' ? 'Gustare 1' : 'Snack 1'}</SelectItem>
                    <SelectItem value="lunch">{language === 'ro' ? 'Prânz' : 'Lunch'}</SelectItem>
                    <SelectItem value="snack2">{language === 'ro' ? 'Gustare 2' : 'Snack 2'}</SelectItem>
                    <SelectItem value="dinner">{language === 'ro' ? 'Cină' : 'Dinner'}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>{language === 'ro' ? 'Faze compatibile (opțional)' : 'Compatible Phases (optional)'}</Label>
                <div className="bg-fill rounded-[14px] divide-y divide-separator overflow-hidden">
                  <div className="flex items-center gap-3 px-3 min-h-11">
                    <Checkbox
                      id="phase1"
                      checked={formData.phases?.includes(1)}
                      onCheckedChange={() => togglePhase(1)}
                    />
                    <Label htmlFor="phase1" className="cursor-pointer font-normal text-base flex-1 min-w-0 py-2.5 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-sys-orange shrink-0" aria-hidden="true" />
                      <span className="min-w-0 break-words">{language === 'ro' ? 'Faza 1 (Destresare - Carbohidrați + Proteine)' : 'Phase 1 (Unwind)'}</span>
                    </Label>
                  </div>
                  <div className="flex items-center gap-3 px-3 min-h-11">
                    <Checkbox
                      id="phase2"
                      checked={formData.phases?.includes(2)}
                      onCheckedChange={() => togglePhase(2)}
                    />
                    <Label htmlFor="phase2" className="cursor-pointer font-normal text-base flex-1 min-w-0 py-2.5 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-tint shrink-0" aria-hidden="true" />
                      <span className="min-w-0 break-words">{language === 'ro' ? 'Faza 2 (Deblocare - Proteine + Legume)' : 'Phase 2 (Unlock)'}</span>
                    </Label>
                  </div>
                  <div className="flex items-center gap-3 px-3 min-h-11">
                    <Checkbox
                      id="phase3"
                      checked={formData.phases?.includes(3)}
                      onCheckedChange={() => togglePhase(3)}
                    />
                    <Label htmlFor="phase3" className="cursor-pointer font-normal text-base flex-1 min-w-0 py-2.5 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-sys-purple shrink-0" aria-hidden="true" />
                      <span className="min-w-0 break-words">{language === 'ro' ? 'Faza 3 (Ardere - Echilibrat)' : 'Phase 3 (Unleash)'}</span>
                    </Label>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 px-3 min-h-11 bg-fill rounded-[14px]">
                <Label htmlFor="public" className="cursor-pointer flex items-center gap-2 flex-1 min-w-0 py-2.5">
                  <Users className="w-5 h-5 text-tint shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span className="text-base font-normal text-label min-w-0 break-words">
                    {language === 'ro' ? 'Vizibilă prietenilor mei' : 'Visible to my friends'}
                  </span>
                </Label>
                <Switch
                  id="public"
                  checked={formData.is_public_to_friends}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_public_to_friends: checked })}
                />
              </div>

              {/* Valori Nutriționale */}
              <div className="space-y-3">
                <Label className="text-sm font-semibold text-label flex items-center gap-2">
                  <Flame className="w-4 h-4 text-tint" strokeWidth={1.75} aria-hidden="true" />
                  {language === 'ro' ? 'Valori Nutriționale' : 'Nutritional Values'}
                </Label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="space-y-1 min-w-0">
                    <Label htmlFor="calories" className="text-footnote text-label-2 font-normal">
                      {language === 'ro' ? 'Calorii' : 'Calories'}
                    </Label>
                    <Input
                      id="calories"
                      type="number"
                      inputMode="numeric"
                      min="0"
                      value={formData.calories || 0}
                      onChange={(e) => setFormData({ ...formData, calories: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <Label htmlFor="protein" className="text-footnote text-label-2 font-normal">
                      {language === 'ro' ? 'Proteine (g)' : 'Protein (g)'}
                    </Label>
                    <Input
                      id="protein"
                      type="number"
                      inputMode="numeric"
                      min="0"
                      value={formData.protein || 0}
                      onChange={(e) => setFormData({ ...formData, protein: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <Label htmlFor="carbs" className="text-footnote text-label-2 font-normal">
                      {language === 'ro' ? 'Carbohidrați (g)' : 'Carbs (g)'}
                    </Label>
                    <Input
                      id="carbs"
                      type="number"
                      inputMode="numeric"
                      min="0"
                      value={formData.carbs || 0}
                      onChange={(e) => setFormData({ ...formData, carbs: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <Label htmlFor="fat" className="text-footnote text-label-2 font-normal">
                      {language === 'ro' ? 'Grăsimi (g)' : 'Fat (g)'}
                    </Label>
                    <Input
                      id="fat"
                      type="number"
                      inputMode="numeric"
                      min="0"
                      value={formData.fat || 0}
                      onChange={(e) => setFormData({ ...formData, fat: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                </div>
                <p className="text-footnote text-label-2">
                  {language === 'ro' 
                    ? 'Folosește butonul "Caută Online" pentru a completa automat valorile' 
                    : 'Use the "Search Online" button to auto-fill values'}
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <Button
                  variant="secondary"
                  onClick={() => {
                    setShowAddDialog(false);
                    setEditingRecipe(null);
                    resetForm();
                  }}
                  className="flex-1 min-w-0"
                >
                  <span className="truncate">{language === 'ro' ? 'Anulează' : 'Cancel'}</span>
                </Button>
                <Button
                  onClick={handleSave}
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="flex-1 min-w-0"
                >
                  <Save strokeWidth={1.75} />
                  <span className="truncate">
                    {editingRecipe 
                      ? (language === 'ro' ? 'Actualizează' : 'Update')
                      : (language === 'ro' ? 'Creează' : 'Create')}
                  </span>
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Details Dialog - View Only */}
        <Dialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog}>
          <DialogContent className="sm:max-w-2xl">
            <DialogHeader className="text-left">
              <DialogTitle className="text-xl font-bold flex items-center gap-2 min-w-0">
                <ChefHat className="w-6 h-6 text-tint shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span className="min-w-0 break-words">{selectedRecipe?.name_ro || selectedRecipe?.name}</span>
              </DialogTitle>
            </DialogHeader>

            {selectedRecipe && (
              <div className="space-y-5 min-w-0">
                {/* Image */}
                {selectedRecipe.image_url && (
                  <div className="w-full aspect-[16/10] rounded-[14px] overflow-hidden bg-fill">
                    <img 
                      src={selectedRecipe.image_url} 
                      alt={selectedRecipe.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                {/* Badges */}
                <div className="flex flex-wrap gap-1.5">
                  <span className={chip}>
                    {mealTypeLabels[selectedRecipe.meal_type]?.[language] || selectedRecipe.meal_type}
                  </span>
                  {(selectedRecipe.phases && selectedRecipe.phases.length > 0) ? (
                    selectedRecipe.phases.map(p => (
                      <span key={p} className={chip}>
                        <span className={`w-1.5 h-1.5 rounded-full ${phaseDot(p)}`} aria-hidden="true" />
                        {phaseLabels[p]?.[language]}
                      </span>
                    ))
                  ) : selectedRecipe.phase ? (
                    <span className={chip}>
                      <span className={`w-1.5 h-1.5 rounded-full ${phaseDot(selectedRecipe.phase)}`} aria-hidden="true" />
                      {phaseLabels[selectedRecipe.phase]?.[language]}
                    </span>
                  ) : null}
                  {selectedRecipe.is_public_to_friends ? (
                    <span className={chip}>
                      <Users className="w-3 h-3 text-tint" strokeWidth={1.75} aria-hidden="true" />
                      {language === 'ro' ? 'Public' : 'Public'}
                    </span>
                  ) : (
                    <span className={chip}>
                      <Lock className="w-3 h-3 text-label-2" strokeWidth={1.75} aria-hidden="true" />
                      {language === 'ro' ? 'Privat' : 'Private'}
                    </span>
                  )}
                </div>

                {/* Description */}
                {selectedRecipe.description && (
                  <section>
                    <h3 className="text-lg font-semibold text-label mb-1">
                      {language === 'ro' ? 'Descriere' : 'Description'}
                    </h3>
                    <p className="text-base text-label-2 break-words">
                      {selectedRecipe.description}
                    </p>
                  </section>
                )}

                {/* Ingredients */}
                {selectedRecipe.ingredients_text && (
                  <section>
                    <h3 className="text-lg font-semibold text-label mb-2">
                      {language === 'ro' ? 'Ingrediente' : 'Ingredients'}
                    </h3>
                    <ul className="space-y-2">
                      {selectedRecipe.ingredients_text.split('\n').filter(i => i.trim()).map((ingredient, idx) => (
                        <li key={idx} className="flex items-start gap-3 min-w-0">
                          <span className="mt-[9px] w-1.5 h-1.5 rounded-full bg-tint shrink-0" aria-hidden="true" />
                          <span className="text-base text-label break-words min-w-0">{ingredient}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                {/* Instructions */}
                {selectedRecipe.instructions_text && (
                  <section>
                    <h3 className="text-lg font-semibold text-label mb-2">
                      {language === 'ro' ? 'Instrucțiuni' : 'Instructions'}
                    </h3>
                    <div className="space-y-2">
                      {selectedRecipe.instructions_text.split('\n').filter(i => i.trim()).map((instruction, idx) => (
                        <p key={idx} className="text-base text-label break-words">
                          {instruction}
                        </p>
                      ))}
                    </div>
                  </section>
                )}

                {/* Nutritional Values */}
                {(selectedRecipe.calories || selectedRecipe.protein || selectedRecipe.carbs || selectedRecipe.fat) && (
                  <section>
                    <h3 className="text-lg font-semibold text-label mb-2 flex items-center gap-2">
                      <Flame className="w-5 h-5 text-tint" strokeWidth={1.75} aria-hidden="true" />
                      {language === 'ro' ? 'Valori Nutriționale' : 'Nutritional Values'}
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <div className="bg-fill rounded-[14px] px-3 py-2.5 min-w-0">
                        <p className="text-footnote text-label-2 break-words">
                          {language === 'ro' ? 'Calorii' : 'Calories'}
                        </p>
                        <p className="text-lg font-semibold text-label">
                          {selectedRecipe.calories || 0}
                        </p>
                      </div>
                      <div className="bg-fill rounded-[14px] px-3 py-2.5 min-w-0">
                        <p className="text-footnote text-label-2 break-words">
                          {language === 'ro' ? 'Proteine (g)' : 'Protein (g)'}
                        </p>
                        <p className="text-lg font-semibold text-label">
                          {selectedRecipe.protein || 0}
                        </p>
                      </div>
                      <div className="bg-fill rounded-[14px] px-3 py-2.5 min-w-0">
                        <p className="text-footnote text-label-2 break-words">
                          {language === 'ro' ? 'Carbohidrați (g)' : 'Carbs (g)'}
                        </p>
                        <p className="text-lg font-semibold text-label">
                          {selectedRecipe.carbs || 0}
                        </p>
                      </div>
                      <div className="bg-fill rounded-[14px] px-3 py-2.5 min-w-0">
                        <p className="text-footnote text-label-2 break-words">
                          {language === 'ro' ? 'Grăsimi (g)' : 'Fat (g)'}
                        </p>
                        <p className="text-lg font-semibold text-label">
                          {selectedRecipe.fat || 0}
                        </p>
                      </div>
                    </div>
                  </section>
                )}

                {/* Actions */}
                <div className="flex gap-3 pt-4 border-t border-separator">
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setShowDetailsDialog(false);
                      setSelectedRecipe(null);
                    }}
                    className="flex-1 min-w-0"
                  >
                    <span className="truncate">{language === 'ro' ? 'Închide' : 'Close'}</span>
                  </Button>
                  <Button
                    onClick={() => {
                      setShowDetailsDialog(false);
                      handleEdit(selectedRecipe);
                    }}
                    className="flex-1 min-w-0"
                  >
                    <Edit strokeWidth={1.75} />
                    <span className="truncate">{language === 'ro' ? 'Editează' : 'Edit'}</span>
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
