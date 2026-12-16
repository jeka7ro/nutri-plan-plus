import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search, Plus, X, Calculator } from "lucide-react";
import { useLanguage } from "@/components/LanguageContext";
import { useQuery } from "@tanstack/react-query";

export default function FoodIngredientPicker({ onIngredientsChange }) {
  const { language } = useLanguage();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIngredients, setSelectedIngredients] = useState([]);
  const [quantities, setQuantities] = useState({}); // { ingredientId: grams }

  // Search ingredients
  const { data: searchResults = [] } = useQuery({
    queryKey: ['foodSearch', searchQuery],
    queryFn: async () => {
      if (!searchQuery || searchQuery.length < 2) return [];
      const response = await fetch(`/api/recipes?food=search&q=${encodeURIComponent(searchQuery)}`);
      if (!response.ok) return [];
      return response.json();
    },
    enabled: searchQuery.length >= 2,
  });

  const addIngredient = (ingredient) => {
    if (selectedIngredients.find(i => i.id === ingredient.id)) return;
    
    setSelectedIngredients([...selectedIngredients, ingredient]);
    setQuantities({ ...quantities, [ingredient.id]: 100 }); // Default 100g
    setSearchQuery("");
  };

  const removeIngredient = (ingredientId) => {
    setSelectedIngredients(selectedIngredients.filter(i => i.id !== ingredientId));
    const newQuantities = { ...quantities };
    delete newQuantities[ingredientId];
    setQuantities(newQuantities);
  };

  const updateQuantity = (ingredientId, grams) => {
    const qty = parseInt(grams) || 0;
    setQuantities({ ...quantities, [ingredientId]: qty });
  };

  // Calculate totals
  const totals = selectedIngredients.reduce((acc, ingredient) => {
    const qty = quantities[ingredient.id] || 0;
    const factor = qty / 100; // Macros sunt per 100g
    
    return {
      calories: acc.calories + (parseFloat(ingredient.calories_per_100g) || 0) * factor,
      protein: acc.protein + (parseFloat(ingredient.protein_per_100g) || 0) * factor,
      carbs: acc.carbs + (parseFloat(ingredient.carbs_per_100g) || 0) * factor,
      fat: acc.fat + (parseFloat(ingredient.fat_per_100g) || 0) * factor,
    };
  }, { calories: 0, protein: 0, carbs: 0, fat: 0 });

  // Notify parent component
  React.useEffect(() => {
    if (onIngredientsChange) {
      onIngredientsChange({ ingredients: selectedIngredients, quantities, totals });
    }
  }, [selectedIngredients, quantities]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg font-semibold text-label">
          <Calculator className="w-5 h-5 text-tint" strokeWidth={1.75} aria-hidden="true" />
          {language === 'ro' ? 'Food Database' : 'Food Database'}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-label-3 pointer-events-none" strokeWidth={1.75} aria-hidden="true" />
          <Input
            placeholder={language === 'ro' ? 'Caută ingredient (ex: pui, orez, broccoli)...' : 'Search ingredient (ex: chicken, rice, broccoli)...'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
            aria-label={language === 'ro' ? 'Caută ingredient' : 'Search ingredient'}
          />
        </div>

        {/* Search Results */}
        {searchQuery.length >= 2 && searchResults.length > 0 && (
          <div className="ios-list bg-cell-2 max-h-48 overflow-y-auto overscroll-contain">
            {searchResults.map((ingredient) => (
              <div 
                key={ingredient.id}
                className="flex items-center justify-between gap-3 min-h-11 px-4 py-3 hover:bg-fill cursor-pointer transition-colors"
                onClick={() => addIngredient(ingredient)}
              >
                <div className="min-w-0">
                  <p className="text-base text-label truncate">
                    {language === 'ro' ? ingredient.name_ro : ingredient.name_en}
                  </p>
                  <p className="text-footnote text-label-2">
                    {ingredient.calories_per_100g} kcal / 100g
                  </p>
                </div>
                <Plus className="w-5 h-5 text-tint shrink-0" strokeWidth={1.75} aria-hidden="true" />
              </div>
            ))}
          </div>
        )}

        {/* Selected Ingredients */}
        {selectedIngredients.length > 0 && (
          <div className="space-y-2">
            <p className="ios-section-header">
              {language === 'ro' ? 'Ingrediente selectate:' : 'Selected ingredients:'}
            </p>
            {selectedIngredients.map((ingredient) => (
              <div key={ingredient.id} className="flex items-center gap-2 min-h-11 px-3 py-2 bg-cell-2 rounded-[14px]">
                <div className="flex-1 min-w-0">
                  <p className="text-base text-label truncate">
                    {language === 'ro' ? ingredient.name_ro : ingredient.name_en}
                  </p>
                  <p className="text-footnote text-label-2 truncate">
                    {ingredient.category}
                  </p>
                </div>
                <Input
                  type="number"
                  min="0"
                  value={quantities[ingredient.id] || 0}
                  onChange={(e) => updateQuantity(ingredient.id, e.target.value)}
                  className="w-20 shrink-0 text-center"
                  aria-label={language === 'ro' ? 'Cantitate (g)' : 'Quantity (g)'}
                  placeholder="0"
                />
                <span className="text-sm text-label-2 shrink-0">g</span>
                <Button 
                  size="icon" 
                  variant="ghost"
                  onClick={() => removeIngredient(ingredient.id)}
                  className="shrink-0 text-sys-red hover:bg-fill"
                  aria-label={language === 'ro' ? 'Elimină' : 'Remove'}
                >
                  <X strokeWidth={1.75} />
                </Button>
              </div>
            ))}
          </div>
        )}

        {/* Totals Calculator */}
        {selectedIngredients.length > 0 && (
          <div className="p-4 bg-cell-2 rounded-[14px]">
            <p className="text-base font-semibold text-label mb-3 flex items-center gap-2">
              <Calculator className="w-5 h-5 text-tint" strokeWidth={1.75} aria-hidden="true" />
              {language === 'ro' ? 'Total Nutrițional:' : 'Nutritional Total:'}
            </p>
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2">
              <div className="flex items-center justify-between gap-2 min-w-0 px-3 py-2 bg-fill rounded-[10px]">
                <span className="text-sm text-label-2 min-w-0 truncate">
                  {language === 'ro' ? 'Calorii:' : 'Calories:'}
                </span>
                <Badge className="bg-transparent text-label font-semibold px-0 shrink-0">{totals.calories.toFixed(0)} kcal</Badge>
              </div>
              <div className="flex items-center justify-between gap-2 min-w-0 px-3 py-2 bg-fill rounded-[10px]">
                <span className="text-sm text-label-2 min-w-0 truncate">
                  {language === 'ro' ? 'Proteine:' : 'Protein:'}
                </span>
                <Badge className="bg-transparent text-label font-semibold px-0 shrink-0">{totals.protein.toFixed(1)}g</Badge>
              </div>
              <div className="flex items-center justify-between gap-2 min-w-0 px-3 py-2 bg-fill rounded-[10px]">
                <span className="text-sm text-label-2 min-w-0 truncate">
                  {language === 'ro' ? 'Carbohidrați:' : 'Carbs:'}
                </span>
                <Badge className="bg-transparent text-label font-semibold px-0 shrink-0">{totals.carbs.toFixed(1)}g</Badge>
              </div>
              <div className="flex items-center justify-between gap-2 min-w-0 px-3 py-2 bg-fill rounded-[10px]">
                <span className="text-sm text-label-2 min-w-0 truncate">
                  {language === 'ro' ? 'Grăsimi:' : 'Fats:'}
                </span>
                <Badge className="bg-transparent text-label font-semibold px-0 shrink-0">{totals.fat.toFixed(1)}g</Badge>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

