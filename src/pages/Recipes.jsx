import React, { useState } from "react";
import api from "@/api/apiAdapter";
const base44 = api;
const localApi = api;
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ChefHat, Clock, Users, Flame, Search, Leaf, Wheat, Zap, Heart, UtensilsCrossed, Star, Loader2 } from "lucide-react";
import { useLanguage } from "../components/LanguageContext";
import { getPhaseInfo } from "../utils/phaseUtils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

export default function Recipes() {
  const { t, language } = useLanguage();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPhase, setSelectedPhase] = useState("1");
  const [filterCategory, setFilterCategory] = useState("all");
  const [selectedRecipe, setSelectedRecipe] = useState(null);

  // LOAD REAL RECIPES FROM DATABASE
  const { data: allRecipes = [], isLoading } = useQuery({
    queryKey: ['recipes'],
    queryFn: async () => {
      const recipes = await localApi.recipes.list();
      return recipes;
    },
    retry: false,
  });

  // Use centralized phase info
  const phaseInfo = {
    1: {
      ...getPhaseInfo(1, language),
      color: "bg-sys-orange",
      bgColor: "bg-fill",
      textColor: "text-sys-orange"
    },
    2: {
      ...getPhaseInfo(2, language),
      color: "bg-tint",
      bgColor: "bg-fill",
      textColor: "text-tint-text"
    },
    3: {
      ...getPhaseInfo(3, language),
      color: "bg-sys-purple",
      bgColor: "bg-fill",
      textColor: "text-sys-purple"
    }
  };

  const categories = [
    { value: "all", label: language === 'ro' ? "Toate" : "All" },
    { value: "vegetarian", label: language === 'ro' ? "Vegetarian" : "Vegetarian", icon: Leaf },
    { value: "vegan", label: language === 'ro' ? "Vegan" : "Vegan", icon: Leaf },
    { value: "gluten-free", label: language === 'ro' ? "Fără gluten" : "Gluten-free", icon: Wheat },
    { value: "slow-cooker", label: "Slow Cooker", icon: Clock },
    { value: "quick", label: language === 'ro' ? "Rapid" : "Quick", icon: Zap },
  ];

  const filterRecipes = (phaseRecipes) => {
    return phaseRecipes.filter(recipe => {
      const recipeName = language === 'ro' ? recipe.name_ro : recipe.name;
      const matchesSearch = recipeName.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = filterCategory === "all" || recipe.tags?.includes(filterCategory);
      return matchesSearch && matchesCategory;
    });
  };

  const phase = phaseInfo[selectedPhase] || phaseInfo[1];
  
  // Filter recipes by selected phase
  const phaseRecipes = allRecipes.filter(r => r.phase === parseInt(selectedPhase));
  const filteredRecipes = filterRecipes(phaseRecipes);

  if (isLoading) {
    return (
      <div className="px-4 sm:px-6 py-6 min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 mx-auto mb-3 text-tint animate-spin" strokeWidth={1.75} />
          <p className="text-sm text-label-2">
            {language === 'ro' ? 'Se încarcă rețetele...' : 'Loading recipes...'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 min-h-screen">
      <div className="max-w-5xl w-full space-y-6">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold text-label break-words">
            {language === 'ro' ? 'Biblioteca de Rețete' : 'Recipe Library'}
          </h1>
          <p className="text-sm text-label-2 mt-1">
            {language === 'ro' ? 'Rețete delicioase pentru fiecare fază' : 'Delicious recipes for each phase'}
          </p>
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 min-w-0 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-label-2 w-5 h-5 pointer-events-none" strokeWidth={1.75} aria-hidden="true" />
            <Input
              type="search"
              aria-label={language === 'ro' ? "Caută rețete..." : "Search recipes..."}
              placeholder={language === 'ro' ? "Caută rețete..." : "Search recipes..."}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 min-h-11 bg-fill rounded-[10px]"
            />
          </div>
          <Select value={filterCategory} onValueChange={setFilterCategory}>
            <SelectTrigger className="w-full sm:w-48" aria-label={language === 'ro' ? 'Categorie' : 'Category'}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {categories.map((cat) => (
                <SelectItem key={cat.value} value={cat.value}>
                  {cat.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Tabs value={selectedPhase} onValueChange={setSelectedPhase} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="1" className="min-w-0">
              {language === 'ro' ? 'Faza 1' : 'Phase 1'}
            </TabsTrigger>
            <TabsTrigger value="2" className="min-w-0">
              {language === 'ro' ? 'Faza 2' : 'Phase 2'}
            </TabsTrigger>
            <TabsTrigger value="3" className="min-w-0">
              {language === 'ro' ? 'Faza 3' : 'Phase 3'}
            </TabsTrigger>
          </TabsList>

          <TabsContent value={selectedPhase} className="space-y-6 mt-6">
            {/* Phase Info Banner */}
            <Card>
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-start gap-3 min-w-0">
                  <span className={`mt-2 w-2.5 h-2.5 rounded-full shrink-0 ${phase.color}`} aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <h2 className={`text-lg font-semibold break-words ${phase?.textColor || ''}`}>
                      {phase?.name && typeof phase.name === 'object' 
                        ? (phase.name[language] || phase.name.en || '') 
                        : (phase?.name || '')}
                    </h2>
                    <p className="text-sm text-label-2 mt-0.5 break-words">
                      {phase?.description && typeof phase.description === 'object' 
                        ? (phase.description[language] || phase.description.en || '') 
                        : (phase?.description || '')}
                    </p>
                    <p className="text-footnote text-label-2 mt-2">
                      {filteredRecipes.length} {language === 'ro' ? 'rețete' : 'recipes'}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Recipes Grid */}
            <div className="grid grid-cols-1 min-[560px]:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredRecipes.map((recipe) => {
                const cardPhase = phaseInfo[recipe.phase] || phase;
                return (
                <button
                  type="button"
                  key={recipe.id} 
                  className="text-left bg-cell rounded-[22px] p-3 min-w-0 flex flex-col cursor-pointer transition-opacity active:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tint"
                  onClick={() => {
                    // PostgreSQL returnează JSONB deja ca array
                    const parsedRecipe = {
                      ...recipe,
                      ingredients_ro: recipe.ingredients_ro || [],
                      ingredients_en: recipe.ingredients_en || [],
                      instructions_ro: typeof recipe.instructions_ro === 'string' 
                        ? recipe.instructions_ro.split('.').filter(s => s.trim()).map(s => s + '.') 
                        : (recipe.instructions_ro || []),
                      instructions_en: typeof recipe.instructions_en === 'string' 
                        ? recipe.instructions_en.split('.').filter(s => s.trim()).map(s => s + '.')
                        : (recipe.instructions_en || []),
                    };
                    setSelectedRecipe(parsedRecipe);
                  }}
                >
                  {/* Recipe Image - FROM DATABASE */}
                  <div className="relative w-full aspect-[4/3] overflow-hidden rounded-[14px] bg-fill">
                    <img 
                      src={recipe.image_url} 
                      alt={language === 'ro' ? recipe.name_ro : recipe.name_en}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  </div>

                  <div className="px-1 pt-3 pb-1 space-y-1.5 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-fill px-2 py-0.5 text-xs font-medium text-label">
                        <span className={`w-1.5 h-1.5 rounded-full ${cardPhase.color}`} aria-hidden="true" />
                        {language === 'ro' ? `Faza ${recipe.phase}` : `Phase ${recipe.phase}`}
                      </span>
                      {Boolean(recipe.is_vegetarian) && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-fill px-2 py-0.5 text-xs font-medium text-label-2">
                          <Leaf className="w-3 h-3 text-tint" strokeWidth={1.75} aria-hidden="true" />
                          {language === 'ro' ? 'Vegetarian' : 'Vegetarian'}
                        </span>
                      )}
                      {Boolean(recipe.is_vegan) && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-fill px-2 py-0.5 text-xs font-medium text-label-2">
                          <Leaf className="w-3 h-3 text-tint" strokeWidth={1.75} aria-hidden="true" />
                          {language === 'ro' ? 'Vegan' : 'Vegan'}
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-semibold text-label line-clamp-2 break-words">
                      {language === 'ro' ? recipe.name_ro : recipe.name_en}
                    </h3>
                    <p className="text-footnote text-label-2 break-words">
                      {recipe.calories} kcal · {recipe.protein ?? 0}g {language === 'ro' ? 'Proteine' : 'Protein'}
                    </p>
                    <p className="text-footnote text-label-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                      <span>{recipe.carbs ?? 0}g {language === 'ro' ? 'Carbohidrați' : 'Carbs'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{recipe.fats ?? recipe.fat ?? 0}g {language === 'ro' ? 'Grăsimi' : 'Fat'}</span>
                      {recipe.cooking_time && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-label-3" strokeWidth={1.75} aria-hidden="true" />
                          {recipe.cooking_time}
                        </span>
                      )}
                      {recipe.servings && (
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-label-3" strokeWidth={1.75} aria-hidden="true" />
                          {recipe.servings}
                        </span>
                      )}
                    </p>
                  </div>
                </button>
                );
              })}
            </div>

            {filteredRecipes.length === 0 && (
              <Card>
                <CardContent className="p-10 text-center">
                  <ChefHat className="w-12 h-12 mx-auto mb-3 text-label-3" strokeWidth={1.75} />
                  <p className="text-lg font-semibold text-label">
                    {language === 'ro' ? 'Nu s-au găsit rețete' : 'No recipes found'}
                  </p>
                  <p className="text-sm text-label-2 mt-1">
                    {language === 'ro' ? 'Încearcă să modifici filtrele sau căutarea' : 'Try adjusting your filters or search'}
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Recipe Detail Modal */}
      <Dialog open={!!selectedRecipe} onOpenChange={() => setSelectedRecipe(null)}>
        <DialogContent 
          className="sm:max-w-2xl"
          aria-describedby={undefined}
        >
          {selectedRecipe && (
            <div className="space-y-5 min-w-0">
              {/* Recipe Image in Modal - FROM DATABASE */}
              <div className="w-full aspect-[16/10] overflow-hidden rounded-[14px] bg-fill">
                <img 
                  src={selectedRecipe.image_url} 
                  alt={language === 'ro' ? selectedRecipe.name_ro : selectedRecipe.name}
                  className="w-full h-full object-cover"
                />
              </div>

              <DialogTitle className="text-2xl font-bold text-label break-words pr-0">
                {language === 'ro' ? selectedRecipe.name_ro : selectedRecipe.name}
              </DialogTitle>

              {/* Stats */}
              <div className="flex gap-2 flex-wrap">
                {selectedRecipe.cooking_time && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-fill px-3 py-1.5 text-footnote font-medium text-label">
                    <Clock className="w-4 h-4 text-label-2" strokeWidth={1.75} aria-hidden="true" />
                    {selectedRecipe.cooking_time}
                  </span>
                )}
                {selectedRecipe.servings && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-fill px-3 py-1.5 text-footnote font-medium text-label">
                    <Users className="w-4 h-4 text-label-2" strokeWidth={1.75} aria-hidden="true" />
                    {selectedRecipe.servings} {language === 'ro' ? 'porții' : 'servings'}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 rounded-full bg-fill px-3 py-1.5 text-footnote font-medium text-label">
                  <Flame className="w-4 h-4 text-label-2" strokeWidth={1.75} aria-hidden="true" />
                  {selectedRecipe.calories} {language === 'ro' ? 'calorii' : 'calories'}
                </span>
              </div>

              {/* Nutrition */}
              <section>
                <h3 className="text-lg font-semibold mb-2 text-label">
                  {language === 'ro' ? 'Informații Nutriționale' : 'Nutrition Facts'}
                </h3>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-fill rounded-[14px] px-2 py-3 min-w-0">
                    <div className="text-xl font-semibold text-label">{selectedRecipe.protein}g</div>
                    <div className="text-footnote text-label-2 break-words">
                      {language === 'ro' ? 'Proteine' : 'Protein'}
                    </div>
                  </div>
                  <div className="bg-fill rounded-[14px] px-2 py-3 min-w-0">
                    <div className="text-xl font-semibold text-label">{selectedRecipe.carbs}g</div>
                    <div className="text-footnote text-label-2 break-words">
                      {language === 'ro' ? 'Carbohidrați' : 'Carbs'}
                    </div>
                  </div>
                  <div className="bg-fill rounded-[14px] px-2 py-3 min-w-0">
                    <div className="text-xl font-semibold text-label">{selectedRecipe.fat}g</div>
                    <div className="text-footnote text-label-2 break-words">
                      {language === 'ro' ? 'Grăsimi' : 'Fat'}
                    </div>
                  </div>
                </div>
              </section>

              {/* Ingredients */}
              {(() => {
                const currentIngredients = (language === 'ro' ? selectedRecipe.ingredients_ro : selectedRecipe.ingredients_en) || selectedRecipe.ingredients_ro || selectedRecipe.ingredients_en || [];
                const safeList = Array.isArray(currentIngredients) ? currentIngredients : (typeof currentIngredients === 'string' && currentIngredients.startsWith('[') ? JSON.parse(currentIngredients) : [currentIngredients]).filter(Boolean);
                if (!safeList || safeList.length === 0) return null;
                return (
                  <section>
                    <h3 className="font-semibold text-lg mb-2 flex items-center gap-2 text-label">
                      <UtensilsCrossed className="w-5 h-5 text-tint" strokeWidth={1.75} aria-hidden="true" />
                      {language === 'ro' ? 'Ingrediente' : 'Ingredients'}
                    </h3>
                    <ul className="space-y-2">
                      {safeList.map((ingredient, i) => (
                        <li key={i} className="flex items-start gap-3 min-w-0">
                          <span className="mt-[9px] w-1.5 h-1.5 rounded-full bg-tint shrink-0" aria-hidden="true" />
                          <span className="text-base text-label break-words min-w-0">{ingredient}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })()}

              {/* Instructions */}
              {(() => {
                const currentInstructions = (language === 'ro' ? selectedRecipe.instructions_ro : selectedRecipe.instructions_en) || selectedRecipe.instructions_ro || selectedRecipe.instructions_en || [];
                const safeList = Array.isArray(currentInstructions) ? currentInstructions : (typeof currentInstructions === 'string' && currentInstructions.startsWith('[') ? JSON.parse(currentInstructions) : [currentInstructions]).filter(Boolean);
                if (!safeList || safeList.length === 0) return null;
                return (
                  <section>
                    <h3 className="font-semibold text-lg mb-2 flex items-center gap-2 text-label">
                      <Star className="w-5 h-5 text-tint" strokeWidth={1.75} aria-hidden="true" />
                      {language === 'ro' ? 'Mod de preparare' : 'Instructions'}
                    </h3>
                    <ol className="space-y-3">
                      {safeList.map((step, i) => (
                        <li key={i} className="flex items-start gap-3 min-w-0">
                          <span className={`flex-shrink-0 w-7 h-7 rounded-full ${phaseInfo[selectedPhase].bgColor} ${phaseInfo[selectedPhase].textColor} flex items-center justify-center text-footnote font-semibold`}>
                            {i + 1}
                          </span>
                          <span className="text-base text-label pt-0.5 break-words min-w-0">{step}</span>
                        </li>
                      ))}
                    </ol>
                  </section>
                );
              })()}

              {/* Benefits */}
              {selectedRecipe.benefits_en && (
                <section className="bg-tint-soft rounded-[14px] p-4">
                  <h3 className="font-semibold text-tint-text mb-1 flex items-center gap-2">
                    <Heart className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
                    {language === 'ro' ? 'Beneficii' : 'Benefits'}
                  </h3>
                  <p className="text-sm text-label break-words">
                    {language === 'ro' ? selectedRecipe.benefits_ro : selectedRecipe.benefits_en}
                  </p>
                </section>
              )}

              <Button 
                size="lg"
                className="w-full"
                onClick={() => setSelectedRecipe(null)}
              >
                {language === 'ro' ? 'Închide' : 'Close'}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
