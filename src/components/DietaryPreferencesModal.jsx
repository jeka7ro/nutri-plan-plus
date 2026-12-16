
import React, { useState } from 'react';
import localApi from "@/api/localClient";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Leaf, AlertTriangle, X, Heart, Check } from "lucide-react";
import { useLanguage } from "./LanguageContext";

export default function DietaryPreferencesModal({ isOpen, onClose, user, onSave }) {
  const { language } = useLanguage();
  const { toast } = useToast();
  const [isVegetarian, setIsVegetarian] = useState(user?.is_vegetarian || false);
  const [isVegan, setIsVegan] = useState(user?.is_vegan || false);
  const [allergies, setAllergies] = useState(user?.allergies || []);
  const [favoriteFoods, setFavoriteFoods] = useState(user?.favorite_foods || []);
  const [newAllergy, setNewAllergy] = useState("");
  const [newFavorite, setNewFavorite] = useState("");

  const commonAllergies = {
    en: [
      "Dairy", "Eggs", "Fish", "Shellfish", "Tree nuts", 
      "Peanuts", "Wheat/Gluten", "Soy"
    ],
    ro: [
      "Lactate", "Ouă", "Pește", "Fructe de mare", "Nuci", 
      "Alune", "Grâu/Gluten", "Soia"
    ]
  };

  const popularFoods = {
    en: [
      "Chicken", "Salmon", "Tuna", "Turkey", "Eggs",
      "Avocado", "Quinoa", "Brown Rice", "Broccoli", "Spinach",
      "Sweet Potato", "Berries", "Nuts", "Olive Oil", "Greek Yogurt"
    ],
    ro: [
      "Pui", "Somon", "Ton", "Curcan", "Ouă",
      "Avocado", "Quinoa", "Orez brun", "Broccoli", "Spanac",
      "Cartof dulce", "Fructe de pădure", "Nuci", "Ulei de măsline", "Iaurt grecesc"
    ]
  };

  const handleAddAllergy = () => {
    if (newAllergy.trim() && !allergies.includes(newAllergy.trim())) {
      setAllergies([...allergies, newAllergy.trim()]);
      setNewAllergy("");
    }
  };

  const handleRemoveAllergy = (allergy) => {
    setAllergies(allergies.filter(a => a !== allergy));
  };

  const handleQuickAddAllergy = (allergy) => {
    if (!allergies.includes(allergy)) {
      setAllergies([...allergies, allergy]);
    }
  };

  const handleAddFavorite = () => {
    if (newFavorite.trim() && !favoriteFoods.includes(newFavorite.trim())) {
      setFavoriteFoods([...favoriteFoods, newFavorite.trim()]);
      setNewFavorite("");
    }
  };

  const handleRemoveFavorite = (food) => {
    setFavoriteFoods(favoriteFoods.filter(f => f !== food));
  };

  const handleQuickAddFavorite = (food) => {
    if (!favoriteFoods.includes(food)) {
      setFavoriteFoods([...favoriteFoods, food]);
    }
  };

  const handleSave = async () => {
    try {
      console.log('SALVEZ Dietary Preferences:', {
        is_vegetarian: isVegetarian,
        is_vegan: isVegan,
        allergies,
        favorite_foods: favoriteFoods
      });
      
      // Convertim array-uri la string pentru PostgreSQL TEXT fields
      const dietary_preferences = [];
      if (isVegetarian) dietary_preferences.push('vegetarian');
      if (isVegan) dietary_preferences.push('vegan');
      
      await localApi.auth.updateProfile({
        is_vegetarian: isVegetarian,
        is_vegan: isVegan,
        dietary_preferences: dietary_preferences.join(','),
        allergies: allergies.join(','),
        favorite_foods: favoriteFoods.join(',')
      });
      
      console.log('Dietary Preferences SALVATE!');
      
      toast({
        title: language === 'ro' ? "Preferințe salvate!" : "Preferences saved!",
        description: language === 'ro' ? "Preferințele tale au fost actualizate cu succes." : "Your preferences have been updated successfully.",
        duration: 3000,
      });
      
      onSave();
      onClose();
    } catch (error) {
      console.error('Eroare salvare preferințe:', error);
      toast({
        title: language === 'ro' ? "Eroare" : "Error",
        description: error.message || (language === 'ro' ? "Nu s-au putut salva preferințele." : "Could not save preferences."),
        variant: "destructive",
        duration: 4000,
      });
    }
  };

  const chipCls = (selected) =>
    `inline-flex items-center min-h-11 rounded-full px-4 text-sm transition-colors ${
      selected ? 'bg-tint-fill text-white' : 'bg-fill text-label hover:bg-fill-2'
    }`;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold flex items-center justify-center sm:justify-start gap-2 px-10 sm:pl-0">
            <Leaf className="w-6 h-6 text-tint shrink-0" strokeWidth={1.75} />
            <span className="min-w-0 break-words">{language === 'ro' ? 'Preferințe Alimentare' : 'Dietary Preferences'}</span>
          </DialogTitle>
          <DialogDescription className="text-sm text-label-2">
            {language === 'ro' 
              ? 'Personalizează meniurile în funcție de preferințele tale.'
              : 'Customize your meal plans based on your preferences.'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-2 min-w-0">
          {/* IMPORTANT WARNING */}
          <div className="bg-fill rounded-[14px] p-4 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-sys-red shrink-0 mt-0.5" strokeWidth={1.75} />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-sys-red mb-1">
                {language === 'ro' ? 'Filtrare strictă activă' : 'WARNING - Strict filtering!'}
              </p>
              <p className="text-sm text-label-2">
                {language === 'ro' 
                  ? 'Dacă activezi Vegetarian sau Vegan, vei vedea DOAR rețete fără carne/pește. Aplicația va exclude COMPLET orice rețetă cu produse animale nepermise!'
                  : 'If you enable Vegetarian or Vegan, you will see ONLY recipes without meat/fish. The app will COMPLETELY exclude any recipe with prohibited animal products!'}
              </p>
            </div>
          </div>

          {/* Dietary Type */}
          <section>
            <h3 className="ios-section-header">
              {language === 'ro' ? 'Tipul de dietă' : 'Diet Type'}
            </h3>
            <div className="ios-list bg-fill">
              <div className="flex items-center gap-3 px-4 py-3 min-h-11">
                <Checkbox 
                  id="vegetarian" 
                  aria-label="Vegetarian"
                  checked={isVegetarian}
                  onCheckedChange={(checked) => {
                    setIsVegetarian(checked);
                    if (!checked) setIsVegan(false);
                  }}
                />
                <Label htmlFor="vegetarian" className="flex-1 min-w-0 cursor-pointer">
                  <span className="block text-base font-semibold text-label">
                    {language === 'ro' ? 'Vegetarian' : 'Vegetarian'}
                  </span>
                  <span className="block text-sm font-normal text-label-2">
                    {language === 'ro' 
                      ? 'Fără carne, pește sau pasăre'
                      : 'No meat, fish, or poultry'}
                  </span>
                  <span className="text-footnote font-semibold text-tint-text mt-1 flex items-center gap-1">
                    <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                    <span className="min-w-0">
                      {language === 'ro' 
                        ? 'Filtrează 100% produse cu carne'
                        : 'Filters 100% meat products'}
                    </span>
                  </span>
                </Label>
              </div>

              <div className="flex items-center gap-3 px-4 py-3 min-h-11">
                <Checkbox 
                  id="vegan" 
                  aria-label="Vegan"
                  checked={isVegan}
                  onCheckedChange={(checked) => {
                    setIsVegan(checked);
                    if (checked) setIsVegetarian(true);
                  }}
                />
                <Label htmlFor="vegan" className="flex-1 min-w-0 cursor-pointer">
                  <span className="block text-base font-semibold text-label">
                    {language === 'ro' ? 'Vegan' : 'Vegan'}
                  </span>
                  <span className="block text-sm font-normal text-label-2">
                    {language === 'ro' 
                      ? 'Fără produse de origine animală'
                      : 'No animal products'}
                  </span>
                  <span className="text-footnote font-semibold text-tint-text mt-1 flex items-center gap-1">
                    <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                    <span className="min-w-0">
                      {language === 'ro' 
                        ? 'Filtrează 100% carne, ouă, lactate, miere'
                        : 'Filters 100% meat, eggs, dairy, honey'}
                    </span>
                  </span>
                </Label>
              </div>
            </div>
          </section>

          {/* Allergies */}
          <section className="space-y-3">
            <h3 className="text-lg font-semibold text-label flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-sys-orange shrink-0" strokeWidth={1.75} />
              <span className="min-w-0">{language === 'ro' ? 'Alergii și intoleranțe' : 'Allergies & Intolerances'}</span>
            </h3>

            {/* Quick Add Common Allergies */}
            <div>
              <p className="text-sm text-label-2 mb-2">
                {language === 'ro' ? 'Alergii comune:' : 'Common allergies:'}
              </p>
              <div className="flex flex-wrap gap-2">
                {commonAllergies[language].map((allergy) => (
                  <button
                    type="button"
                    key={allergy}
                    aria-pressed={allergies.includes(allergy)}
                    className={chipCls(allergies.includes(allergy))}
                    onClick={() => handleQuickAddAllergy(allergy)}
                  >
                    {allergy}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Allergy Input */}
            <div className="flex gap-2">
              <Input
                placeholder={language === 'ro' ? 'Adaugă altă alergie...' : 'Add another allergy...'}
                value={newAllergy}
                onChange={(e) => setNewAllergy(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAddAllergy()}
                aria-label={language === 'ro' ? 'Adaugă altă alergie' : 'Add another allergy'}
                className="flex-1"
              />
              <Button onClick={handleAddAllergy} variant="outline" className="shrink-0">
                {language === 'ro' ? 'Adaugă' : 'Add'}
              </Button>
            </div>

            {/* Selected Allergies */}
            {allergies.length > 0 && (
              <div>
                <p className="text-sm text-label-2 mb-2">
                  {language === 'ro' ? 'Alergiile tale:' : 'Your allergies:'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {allergies.map((allergy) => (
                    <span
                      key={allergy}
                      className="inline-flex items-center min-h-11 max-w-full rounded-full bg-tint-soft text-tint-text text-sm font-semibold pl-4"
                    >
                      <span className="min-w-0 break-words">{allergy}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveAllergy(allergy)}
                        className="w-11 h-11 shrink-0 flex items-center justify-center rounded-full"
                        aria-label={`${language === 'ro' ? 'Elimină' : 'Remove'} ${allergy}`}
                      >
                        <X className="w-4 h-4" strokeWidth={2} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Favorite Foods */}
          <section className="space-y-3 border-t border-separator pt-6">
            <h3 className="text-lg font-semibold text-label flex items-center gap-2">
              <Heart className="w-5 h-5 text-tint shrink-0" strokeWidth={1.75} />
              <span className="min-w-0">{language === 'ro' ? 'Alimente favorite' : 'Favorite Foods'}</span>
            </h3>
            <p className="text-sm text-label-2">
              {language === 'ro' 
                ? 'Alege alimentele pe care le preferi și vom prioritiza rețetele care le conțin.'
                : 'Choose foods you prefer and we will prioritize recipes containing them.'}
            </p>

            {/* Quick Add Popular Foods */}
            <div>
              <p className="text-sm text-label-2 mb-2">
                {language === 'ro' ? 'Alimente populare:' : 'Popular foods:'}
              </p>
              <div className="flex flex-wrap gap-2">
                {popularFoods[language].map((food) => (
                  <button
                    type="button"
                    key={food}
                    aria-pressed={favoriteFoods.includes(food)}
                    className={chipCls(favoriteFoods.includes(food))}
                    onClick={() => handleQuickAddFavorite(food)}
                  >
                    {food}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Favorite Input */}
            <div className="flex gap-2">
              <Input
                placeholder={language === 'ro' ? 'Adaugă alt aliment favorit...' : 'Add another favorite food...'}
                value={newFavorite}
                onChange={(e) => setNewFavorite(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAddFavorite()}
                aria-label={language === 'ro' ? 'Adaugă alt aliment favorit' : 'Add another favorite food'}
                className="flex-1"
              />
              <Button onClick={handleAddFavorite} variant="outline" className="shrink-0">
                {language === 'ro' ? 'Adaugă' : 'Add'}
              </Button>
            </div>

            {/* Selected Favorites */}
            {favoriteFoods.length > 0 && (
              <div>
                <p className="text-sm text-label-2 mb-2">
                  {language === 'ro' ? 'Alimentele tale favorite:' : 'Your favorite foods:'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {favoriteFoods.map((food) => (
                    <span
                      key={food}
                      className="inline-flex items-center min-h-11 max-w-full rounded-full bg-tint-soft text-tint-text text-sm font-semibold pl-4"
                    >
                      <span className="min-w-0 break-words">{food}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveFavorite(food)}
                        className="w-11 h-11 shrink-0 flex items-center justify-center rounded-full"
                        aria-label={`${language === 'ro' ? 'Elimină' : 'Remove'} ${food}`}
                      >
                        <X className="w-4 h-4" strokeWidth={2} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Info Box */}
          <p className="text-footnote text-label-2">
            {language === 'ro' 
              ? 'Aceste preferințe vor fi folosite pentru a filtra și prioritiza meniurile potrivite pentru tine. Le poți schimba oricând.'
              : 'These preferences will be used to filter and prioritize meal plans suitable for you. You can change them anytime.'}
          </p>
        </div>

        <div className="flex flex-col-reverse sm:flex-row gap-3">
          <Button variant="secondary" onClick={onClose} className="sm:flex-1">
            {language === 'ro' ? 'Anulează' : 'Cancel'}
          </Button>
          <Button onClick={handleSave} className="sm:flex-1">
            {language === 'ro' ? 'Salvează preferințele' : 'Save Preferences'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
