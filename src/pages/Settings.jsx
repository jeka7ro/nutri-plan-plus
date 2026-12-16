import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import localApi from "@/api/localClient";
import { Card } from "@/components/ui/card";
import { Settings as SettingsIcon, ArrowLeft, Loader2, Lightbulb, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "../components/LanguageContext";
import DietaryPreferencesModal from "../components/DietaryPreferencesModal";

export default function Settings() {
  const { language } = useLanguage();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [showModal, setShowModal] = useState(true);

  useEffect(() => {
    localApi.auth.me().then(setUser).catch(() => {});
  }, []);

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center" role="status">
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
    <div className="px-4 sm:px-6 lg:px-8 py-6 min-h-screen max-w-full overflow-x-hidden">
      <div className="max-w-5xl w-full space-y-6">
        {/* Header cu BACK button */}
        <div className="flex items-start gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            className="shrink-0 -ml-3"
            aria-label={language === 'ro' ? 'Înapoi' : 'Back'}
          >
            <ArrowLeft className="!w-6 !h-6" strokeWidth={1.75} />
          </Button>
          <div className="min-w-0 pt-0.5">
            <h1 className="text-3xl font-bold text-label break-words">
              {language === 'ro' ? 'Setări Alimentare' : 'Dietary Settings'}
            </h1>
            <p className="text-sm text-label-2 mt-1">
              {language === 'ro' 
                ? 'Configurează preferințele tale alimentare, alergii și restricții' 
                : 'Configure your dietary preferences, allergies and restrictions'}
            </p>
          </div>
        </div>

        {/* Info Card */}
        <Card className="p-5">
          <div className="flex items-start gap-3">
            <SettingsIcon className="w-6 h-6 text-tint shrink-0" strokeWidth={1.75} />
            <div className="min-w-0">
              <h3 className="text-base font-semibold text-label mb-1">
                {language === 'ro' ? 'De ce sunt importante aceste setări?' : 'Why are these settings important?'}
              </h3>
              <p className="text-sm text-label-2">
                {language === 'ro' 
                  ? 'Preferințele tale alimentare ne ajută să-ți recomandăm rețete potrivite și să filtrăm mâncările care conțin alergeni sau ingrediente pe care vrei să le eviți. Actualizează-le oricând se schimbă nevoile tale.' 
                  : 'Your dietary preferences help us recommend suitable recipes and filter out foods containing allergens or ingredients you want to avoid. Update them whenever your needs change.'}
              </p>
            </div>
          </div>
        </Card>

        {/* Dietary Preferences Modal - cu CLOSE funcțional! */}
        <DietaryPreferencesModal
          isOpen={showModal}
          onClose={() => {
            console.log('Settings: Closing modal, navigating back');
            setShowModal(false);
            setTimeout(() => navigate(-1), 100); // Delay pentru animație smooth
          }}
          user={user}
          onSave={() => {
            console.log('Settings: Preferences saved!');
            localApi.auth.me().then(setUser);
          }}
        />

        {/* Tips */}
        <section>
          <h2 className="ios-section-header flex items-center gap-1.5">
            <Lightbulb className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            <span>{language === 'ro' ? 'Sfaturi' : 'Tips'}</span>
          </h2>
          <ul className="ios-list">
            <li className="flex items-start gap-3 min-h-11 px-4 py-3">
              <Check className="w-5 h-5 text-tint shrink-0 mt-0.5" strokeWidth={2} />
              <span className="min-w-0 text-base text-label">
                {language === 'ro' 
                  ? 'Bifează "Vegetarian" sau "Vegan" pentru a filtra rețetele cu carne/produse animale' 
                  : 'Check "Vegetarian" or "Vegan" to filter out meat/animal product recipes'}
              </span>
            </li>
            <li className="flex items-start gap-3 min-h-11 px-4 py-3">
              <Check className="w-5 h-5 text-tint shrink-0 mt-0.5" strokeWidth={2} />
              <span className="min-w-0 text-base text-label">
                {language === 'ro' 
                  ? 'Adaugă toate alergiile tale pentru siguranța ta' 
                  : 'Add all your allergies for your safety'}
              </span>
            </li>
            <li className="flex items-start gap-3 min-h-11 px-4 py-3">
              <Check className="w-5 h-5 text-tint shrink-0 mt-0.5" strokeWidth={2} />
              <span className="min-w-0 text-base text-label">
                {language === 'ro' 
                  ? 'Lista de mâncăruri preferate ne ajută să-ți sugerăm rețete similare' 
                  : 'Your favorite foods list helps us suggest similar recipes'}
              </span>
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
