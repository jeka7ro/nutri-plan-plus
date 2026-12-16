import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Info, Flame, Droplet, Ban, ChevronDown, ChevronUp } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export default function DietSummary({ language = 'ro' }) {
  const [showAllowedCarbs, setShowAllowedCarbs] = useState(false);
  const [showForbidden, setShowForbidden] = useState(false);
  const content = {
    ro: {
      title: "Bine ai venit în Dieta Fast Metabolism!",
      subtitle: "Programul este împărțit pe 3 etape care se repetă săptămânal:",
      phases: [
        {
          title: "Prima Etapă (2 zile)",
          color: "bg-sys-orange",
          meals: [
            "Dimineață: Terci de ovăz pe apă cu fruct",
            "Gustare: Fruct",
            "Prânz: Carne + Carbohidrați + Legume + Fruct",
            "Gustare: Fruct",
            "Cină: Carne + Carbohidrați + Legume"
          ],
          note: "Recomandare: Gătește totul pe apă, fără ulei adăugat."
        },
        {
          title: "A Doua Etapă (2 zile)",
          color: "bg-tint",
          meals: [
            "Toate mesele: Carne + Legume"
          ],
          note: "Restricție: Fără carbohidrați și uleiuri."
        },
        {
          title: "A Treia Etapă (3 zile)",
          color: "bg-sys-purple",
          meals: [
            "Toate mesele: Carne + Carbohidrați + Legume + Grăsimi sănătoase și fructe"
          ],
          note: "Permise: avocado, humus, nuci, uleiuri, unt de arahide, cocos"
        }
      ],
      allowedCarbs: {
        title: "Carbohidrați Permisi",
        items: ["Orez sălbatic/brun", "Paste din linte/năut", "Pâine doar din secară", "Linte", "Fasole", "Hrișcă", "Quinoa", "Cartof dulce", "Mazărea", "Mei"]
      },
      forbidden: {
        title: "Produse INTERZISE pe toată perioada",
        items: ["Grâu", "Lactate", "Soia", "Porumb", "Cartof (normal)", "Banane", "Struguri", "Zaharuri", "Sucuri", "Alcool", "Cafea"]
      }
    },
    en: {
      title: "Welcome to the Fast Metabolism Diet!",
      subtitle: "The program is divided into 3 phases that repeat weekly:",
      phases: [
        {
          title: "Phase 1 (2 days)",
          color: "bg-sys-orange",
          meals: [
            "Morning: Oatmeal with fruit",
            "Snack: Fruit",
            "Lunch: Meat + Carbs + Vegetables + Fruit",
            "Snack: Fruit",
            "Dinner: Meat + Carbs + Vegetables"
          ],
          note: "Tip: Cook everything with water, no added oil."
        },
        {
          title: "Phase 2 (2 days)",
          color: "bg-tint",
          meals: [
            "All meals: Meat + Vegetables"
          ],
          note: "Restriction: NO carbs and NO oils!"
        },
        {
          title: "Phase 3 (3 days)",
          color: "bg-sys-purple",
          meals: [
            "All meals: Everything allowed + healthy fats"
          ],
          note: "Allowed: avocado, hummus, nuts, oils, nut butter, coconut"
        }
      ],
      allowedCarbs: {
        title: "Allowed Carbs",
        items: ["Wild/brown rice", "Lentil/chickpea pasta", "Rye bread only", "Lentils", "Beans", "Buckwheat", "Quinoa", "Sweet potato"]
      },
      forbidden: {
        title: "FORBIDDEN foods for entire program",
        items: ["Wheat", "Dairy", "Soy", "Corn", "Potato", "Bananas", "Grapes", "Sugars", "Juices", "Alcohol", "Coffee"]
      }
    }
  };

  const t = content[language] || content.ro;

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle className="flex items-start gap-2 text-lg font-semibold text-label min-w-0">
          <Info className="w-6 h-6 text-tint shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span className="min-w-0 break-words">{t.title}</span>
        </CardTitle>
        <p className="text-sm text-label-2 mt-1">{t.subtitle}</p>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* FAZE */}
        {t.phases.map((phase, index) => (
          <div key={index} className="space-y-2 min-w-0">
            <h3 className="flex items-center gap-2 text-base font-semibold text-label">
              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${phase.color}`} aria-hidden="true" />
              <span className="min-w-0 break-words">{phase.title}</span>
            </h3>
            <ul className="space-y-1 pl-[18px]">
              {phase.meals.map((meal, idx) => (
                <li key={idx} className="text-label text-sm break-words">
                  • {meal}
                </li>
              ))}
            </ul>
            <p className="text-sm text-label-2 pl-[18px] break-words">
              {phase.note}
            </p>
          </div>
        ))}

        {/* CARBOHIDRAȚI PERMISI - OPTIMIZAT cu Collapse */}
        <div className="ios-list bg-cell-2">
          <button
            type="button"
            onClick={() => setShowAllowedCarbs(!showAllowedCarbs)}
            aria-expanded={showAllowedCarbs}
            className="w-full min-h-11 px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-fill transition-colors"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Flame className="w-5 h-5 text-tint shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <h3 className="text-base font-semibold text-label min-w-0 break-words">{t.allowedCarbs.title}</h3>
              <Badge className="bg-fill text-label-2 shrink-0">{t.allowedCarbs.items.length}</Badge>
            </div>
            {showAllowedCarbs ? (
              <ChevronUp className="w-5 h-5 text-label-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <ChevronDown className="w-5 h-5 text-label-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
          {showAllowedCarbs && (
            <div className="px-4 py-3 flex flex-wrap gap-2">
              {t.allowedCarbs.items.map((item, idx) => (
                <Badge key={idx} variant="outline" className="bg-fill border-0 text-label text-sm font-normal">
                  {item}
                </Badge>
              ))}
            </div>
          )}
        </div>

        {/* PRODUSE INTERZISE - OPTIMIZAT cu Collapse */}
        <div className="ios-list bg-cell-2">
          <button
            type="button"
            onClick={() => setShowForbidden(!showForbidden)}
            aria-expanded={showForbidden}
            className="w-full min-h-11 px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-fill transition-colors"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Ban className="w-5 h-5 text-sys-red shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <h3 className="text-base font-semibold text-label min-w-0 break-words">{t.forbidden.title}</h3>
              <Badge className="bg-fill text-label-2 shrink-0">{t.forbidden.items.length}</Badge>
            </div>
            {showForbidden ? (
              <ChevronUp className="w-5 h-5 text-label-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <ChevronDown className="w-5 h-5 text-label-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
          {showForbidden && (
            <div className="px-4 py-3 flex flex-wrap gap-2">
              {t.forbidden.items.map((item, idx) => (
                <Badge key={idx} variant="outline" className="bg-fill border-0 text-sys-red text-sm font-normal">
                  {item}
                </Badge>
              ))}
            </div>
          )}
        </div>

        <div className="bg-cell-2 p-4 rounded-[14px]">
          <p className="text-sm text-label">
            <strong className="flex items-center gap-2 mb-1 font-semibold">
              <Droplet className="w-5 h-5 text-tint" strokeWidth={1.75} aria-hidden="true" />
              {language === 'ro' ? 'Important:' : 'Important:'}
            </strong>
            {language === 'ro' 
              ? 'Bea 2-3 litri de apă pe zi și respectă strict regulile fiecărei etape pentru rezultate optime!' 
              : 'Drink 2-3 liters of water per day and strictly follow each phase rules for optimal results!'}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
