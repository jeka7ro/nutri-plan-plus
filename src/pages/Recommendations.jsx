import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Check, XCircle, Info, BookOpen, AlertCircle, Droplets } from "lucide-react";
import { useLanguage } from '../components/LanguageContext';

export default function Recommendations() {
  const { language } = useLanguage();

  const summary = {
    ro: {
      title: "Ghid Dieta Fast Metabolism",
      intro: "Bun venit în program! Iată un ghid complet al regulilor dietei:",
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
          note: "Gătește totul pe apă, FĂRĂ ulei!"
        },
        {
          title: "A Doua Etapă (2 zile)",
          color: "bg-tint",
          meals: [
            "Toate mesele: Carne + Legume"
          ],
          note: "FĂRĂ carbohidrați și uleiuri!"
        },
        {
          title: "A Treia Etapă (3 zile)",
          color: "bg-sys-purple",
          meals: [
            "Toate mesele: Carne + Carbohidrați + Legume + Grăsimi sănătoase și fructe"
          ],
          note: "Poți adăuga: avocado, humus, nuci, uleiuri, unt de arahide, cocos"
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
      title: "Fast Metabolism Diet Guide",
      intro: "Welcome to the program! Here's a complete guide to the diet rules:",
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
          note: "Cook everything with water, NO oil!"
        },
        {
          title: "Phase 2 (2 days)",
          color: "bg-tint",
          meals: [
            "All meals: Meat + Vegetables"
          ],
          note: "NO carbs or oils!"
        },
        {
          title: "Phase 3 (3 days)",
          color: "bg-sys-purple",
          meals: [
            "All meals: Meat + Carbs + Vegetables + Healthy fats and fruits"
          ],
          note: "You can add: avocado, hummus, nuts, oils, peanut butter, coconut"
        }
      ],
      allowedCarbs: {
        title: "Allowed Carbohydrates",
        items: ["Wild/brown rice", "Lentil/chickpea pasta", "Rye bread only", "Lentils", "Beans", "Buckwheat", "Quinoa", "Sweet potato", "Peas", "Millet"]
      },
      forbidden: {
        title: "FORBIDDEN products for the entire period",
        items: ["Wheat", "Dairy", "Soy", "Corn", "Potato (regular)", "Bananas", "Grapes", "Sugars", "Juices", "Alcohol", "Coffee"]
      }
    }
  };

  const currentLang = summary[language];

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 min-h-screen">
      <div className="max-w-5xl w-full space-y-6">
        {/* Header */}
        <div className="min-w-0">
          <h1 className="text-3xl font-bold text-label flex items-center gap-3 min-w-0">
            <BookOpen className="w-7 h-7 text-tint shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span className="min-w-0 break-words">{currentLang.title}</span>
          </h1>
          <p className="text-base text-label-2 mt-2">
            {currentLang.intro}
          </p>
        </div>

        {/* Phases */}
        <div className="space-y-4">
          {currentLang.phases.map((phase, index) => (
            <Card key={index}>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg font-semibold text-label flex items-center gap-2.5 min-w-0">
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${phase.color}`} aria-hidden="true" />
                  <span className="min-w-0 break-words">{phase.title}</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {phase.meals.map((meal, mealIndex) => (
                    <li key={mealIndex} className="flex items-start gap-3 min-w-0">
                      <Check className="w-5 h-5 text-tint flex-shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
                      <span className="text-base text-label min-w-0 break-words">{meal}</span>
                    </li>
                  ))}
                </ul>
                {phase.note && (
                  <p className="mt-4 px-3 py-2.5 bg-fill rounded-[14px] text-sm flex items-start gap-2 text-label min-w-0">
                    <AlertCircle className="w-5 h-5 flex-shrink-0 text-sys-orange" strokeWidth={1.75} aria-hidden="true" />
                    <span className="min-w-0 break-words">{phase.note}</span>
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Allowed Carbs */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg font-semibold flex items-center gap-2 text-label min-w-0">
              <Check className="w-5 h-5 text-tint shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span className="min-w-0 break-words">{currentLang.allowedCarbs.title}</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {currentLang.allowedCarbs.items.map((item, index) => (
                <span 
                  key={index}
                  className="px-3 py-1.5 bg-tint-soft text-tint-text rounded-full text-sm font-medium"
                >
                  {item}
                </span>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Forbidden Products */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg font-semibold flex items-center gap-2 text-label min-w-0">
              <XCircle className="w-5 h-5 text-sys-red shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span className="min-w-0 break-words">{currentLang.forbidden.title}</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {currentLang.forbidden.items.map((item, index) => (
                <span 
                  key={index}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-fill text-label rounded-full text-sm font-medium"
                >
                  <XCircle className="w-3.5 h-3.5 text-sys-red" strokeWidth={1.75} aria-hidden="true" />
                  <span>{item}</span>
                </span>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Important Notes */}
        <Card>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-start gap-3 min-w-0">
              <Info className="w-6 h-6 text-tint flex-shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <div className="space-y-2 text-sm text-label-2 min-w-0">
                <p className="text-base font-semibold text-label">
                  {language === 'ro' ? 'Notă Importantă:' : 'Important Note:'}
                </p>
                <p className="break-words">
                  {language === 'ro' 
                    ? 'Acest program se repetă săptămânal: 2 zile Faza 1 → 2 zile Faza 2 → 3 zile Faza 3, și din nou!'
                    : 'This program repeats weekly: 2 days Phase 1 → 2 days Phase 2 → 3 days Phase 3, and repeat!'}
                </p>
                <p className="flex items-start gap-1.5">
                  <Droplets className="w-4 h-4 mt-0.5 text-tint flex-shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span className="min-w-0 break-words">
                    {language === 'ro'
                      ? 'Bea 8 pahare de apă zilnic, indiferent de fază!'
                      : 'Drink 8 glasses of water daily, regardless of phase!'}
                  </span>
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
