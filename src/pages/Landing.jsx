import { Sparkles, Calendar, ChefHat, Star, Flame, Heart, Check, X, ChevronRight, Loader2 } from 'lucide-react';
import React, { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useLanguage } from "@/components/LanguageContext";
import LanguageSelector from "@/components/LanguageSelector";
import api from "@/api/apiAdapter";
const localApi = api;
import { createPageUrl } from "@/utils";

export default function Landing() {
  const { language } = useLanguage();
  const navigate = useNavigate();
  const [isCheckingAuth, setIsCheckingAuth] = React.useState(true);

  // Verifică dacă utilizatorul este autentificat și redirecționează
  useEffect(() => {
    const checkAuthAndRedirect = async () => {
      try {
        const user = await localApi.auth.me();
        
        // Utilizator autentificat - redirecționează direct la aplicație
        if (user.role === 'admin') {
          navigate(createPageUrl("DailyPlan"));
          return;
        }
        
        const hasCompletedProfile = user.start_date && user.current_weight && user.target_weight;
        const hasBasicInfo = user.profile_picture || (user.name && user.name !== user.email.split('@')[0]);
        
        if (hasCompletedProfile || hasBasicInfo) {
          navigate(createPageUrl("DailyPlan"));
        } else {
          navigate(createPageUrl("Onboarding"));
        }
      } catch (error) {
        // Utilizator neautentificat - lasă-l să vadă landing page-ul
        console.log("User not authenticated - showing landing page");
        setIsCheckingAuth(false);
      }
    };

    checkAuthAndRedirect();
  }, [navigate]);

  // Afișează loading în timpul verificării
  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-grouped flex items-center justify-center px-4">
        <div className="text-center">
          <Loader2 className="w-8 h-8 text-tint animate-spin mx-auto mb-3" strokeWidth={1.75} />
          <p className="text-sm text-label-2">{language === 'ro' ? 'Se încarcă...' : 'Loading...'}</p>
        </div>
      </div>
    );
  }
  
  const t = {
    hero: {
      title1: language === 'ro' ? 'Accelerează-ți' : 'Accelerate Your',
      title2: language === 'ro' ? 'Metabolismul' : 'Metabolism',
      subtitle: language === 'ro' 
        ? 'Transformă-ți metabolismul în **28 de zile**. Program științific, rezultate reale, meniu personalizat.'
        : 'Transform your metabolism in **28 days**. Scientific program, real results, personalized menu.',
      days28: language === 'ro' ? '28 de zile' : '28 days',
      btnDashboard: language === 'ro' ? 'Mergi la Dashboard' : 'Go to Dashboard',
      feature2: language === 'ro' ? 'Rețete noi zilnic' : 'New recipes daily',
      feature3: language === 'ro' ? 'Program personalizat' : 'Personalized program',
    },
    programNumbers: {
      title1: language === 'ro' ? 'Programul în' : 'Program in',
      title2: language === 'ro' ? 'Cifre' : 'Numbers',
      phase1: language === 'ro' ? 'Rețete Faza 1' : 'Phase 1 Recipes',
      phase2: language === 'ro' ? 'Rețete Faza 2' : 'Phase 2 Recipes',
      phase3: language === 'ro' ? 'Rețete Faza 3' : 'Phase 3 Recipes',
      dailyUpdate: language === 'ro' ? 'Actualizare zilnică' : 'Daily updates',
      phase1Desc: language === 'ro' ? 'Destresare & Energie' : 'Destress & Energy',
      phase2Desc: language === 'ro' ? 'Deblocare Grăsimi' : 'Unlock Fat',
      phase3Desc: language === 'ro' ? 'Accelerare Metabolică' : 'Metabolic Boost',
    },
    recipes: {
      title1: language === 'ro' ? 'Rețete' : 'Recipes',
      title2: language === 'ro' ? 'Recomandate' : 'Recommended',
      subtitle: language === 'ro' 
        ? 'Descoperă cele mai populare rețete din programul Fast Metabolism Diet'
        : 'Discover the most popular recipes from the Fast Metabolism Diet program',
      recipe1: language === 'ro' ? 'Clătite din hrișcă cu fructe de pădure' : 'Buckwheat pancakes with berries',
      recipe2: language === 'ro' ? 'Terci de quinoa fierbinte' : 'Hot quinoa porridge',
      recipe3: language === 'ro' ? 'Bol cu pui la grătar și orez brun' : 'Grilled chicken and brown rice bowl',
      vegetarian: language === 'ro' ? 'Vegetarian' : 'Vegetarian',
      phase: language === 'ro' ? 'Faza' : 'Phase',
    },
    everyone: {
      title1: language === 'ro' ? 'Pentru' : 'For',
      title2: language === 'ro' ? 'Toată Lumea' : 'Everyone',
      subtitle: language === 'ro' 
        ? 'Rețete adaptate pentru diferite preferințe alimentare'
        : 'Recipes adapted for different dietary preferences',
      vegetarianRecipes: language === 'ro' ? 'Rețete Vegetariene' : 'Vegetarian Recipes',
      veganRecipes: language === 'ro' ? 'Rețete Vegane' : 'Vegan Recipes',
      totalRecipes: language === 'ro' ? 'Total Rețete' : 'Total Recipes',
      noMeatFish: language === 'ro' ? 'Fără carne, pește sau pasăre' : 'No meat, fish or poultry',
      plantBased: language === 'ro' ? '100% pe bază de plante' : '100% plant-based',
      allPhases: language === 'ro' ? 'Pentru toate fazele programului' : 'For all program phases',
      updatesDaily: language === 'ro' ? 'Se actualizează zilnic' : 'Updated daily',
    },
    cta: {
      title: language === 'ro' ? 'Începe Transformarea Astăzi' : 'Start Your Transformation Today',
      subtitle: language === 'ro' 
        ? 'Primești 30 de zile gratuit să testezi programul complet. Rețete personalizate, actualizate zilnic!'
        : 'Get 30 days free to test the complete program. Personalized recipes, updated daily!',
      btn: language === 'ro' ? 'Mergi la Dashboard' : 'Go to Dashboard',
    },
  };

  return (
    <div className="min-h-screen bg-grouped text-label">
      {/* Top Bar: Language + Login */}
      <header className="flex items-center justify-between gap-2 px-4 sm:px-6 pt-[max(1rem,env(safe-area-inset-top))]">
        <LanguageSelector />
        <Button asChild variant="ghost" className="px-3">
          <Link to="/login">
            {language === 'ro' ? 'Autentificare' : 'Log In'}
          </Link>
        </Button>
      </header>

      {/* Hero Section */}
      <section className="px-4 sm:px-6 pt-4 pb-16 md:pb-24">
        <div className="max-w-3xl mx-auto text-center">
          {/* Logo */}
          <img
            src="/logolight.png"
            alt="EatnFit"
            className="w-44 h-44 md:w-56 md:h-56 mx-auto object-contain dark:hidden"
          />
          <img
            src="/logodark.png"
            alt="EatnFit"
            className="w-44 h-44 md:w-56 md:h-56 mx-auto object-contain hidden dark:block"
          />

          {/* Slogan */}
          <p className="text-lg font-semibold text-label-2 -mt-12 md:-mt-16 mb-10">
            Eat Smart. Stay Fit
          </p>

          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight mb-4 break-words [text-wrap:balance]">
            <span>{t.hero.title1} </span>
            <span className="text-tint-text">{t.hero.title2}</span>
          </h1>

          <p className="text-lg text-label-2 max-w-xl mx-auto mb-8 [text-wrap:pretty]">
            {t.hero.subtitle.split('**')[0]}<strong className="font-semibold text-label">{t.hero.days28}</strong>{t.hero.subtitle.split('**')[2]}
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4 mb-10">
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link to="/app">
                {t.hero.btnDashboard}
                <ChevronRight strokeWidth={1.75} />
              </Link>
            </Button>
            <Button asChild variant="ghost" size="lg" className="w-full sm:w-auto">
              <a href="#pricing">
                {language === 'ro' ? 'Prețuri' : 'Pricing'}
                <ChevronRight strokeWidth={1.75} />
              </a>
            </Button>
          </div>

          {/* Features */}
          <ul className="flex flex-wrap justify-center gap-x-6 gap-y-3 text-sm text-label-2">
            <li className="flex items-center gap-2 min-w-0">
              <Calendar className="w-5 h-5 text-tint shrink-0" strokeWidth={1.75} />
              {language === 'ro' ? 'Program 28 zile' : '28-day program'}
            </li>
            <li className="flex items-center gap-2 min-w-0">
              <ChefHat className="w-5 h-5 text-tint shrink-0" strokeWidth={1.75} />
              {t.hero.feature2}
            </li>
            <li className="flex items-center gap-2 min-w-0">
              <Star className="w-5 h-5 text-tint shrink-0" strokeWidth={1.75} />
              {t.hero.feature3}
            </li>
          </ul>
        </div>
      </section>

      {/* Programul în Cifre */}
      <section className="px-4 sm:px-6 pb-16">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl font-bold text-center mb-6 break-words">
            {t.programNumbers.title1} {t.programNumbers.title2}
          </h2>

          <div className="grid md:grid-cols-3 gap-4">
            {[
              { Icon: Flame, color: 'text-sys-orange', dot: 'bg-sys-orange', title: t.programNumbers.phase1, desc: t.programNumbers.phase1Desc },
              { Icon: Heart, color: 'text-tint', dot: 'bg-tint', title: t.programNumbers.phase2, desc: t.programNumbers.phase2Desc },
              { Icon: Sparkles, color: 'text-sys-purple', dot: 'bg-sys-purple', title: t.programNumbers.phase3, desc: t.programNumbers.phase3Desc },
            ].map(({ Icon, color, dot, title, desc }) => (
              <Card key={title} className="bg-cell rounded-[22px] border-0 shadow-none">
                <CardContent className="p-6 flex items-start gap-4 min-w-0">
                  <div className={`w-11 h-11 shrink-0 rounded-[12px] bg-fill ${color} flex items-center justify-center`}>
                    <Icon className="w-6 h-6" strokeWidth={1.75} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-lg font-semibold text-label break-words">{title}</div>
                    <div className="text-sm text-label-2">{t.programNumbers.dailyUpdate}</div>
                    <div className="mt-2 flex items-center gap-2 text-sm text-label-2 min-w-0">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${dot}`} aria-hidden="true" />
                      <span className="min-w-0 break-words">{desc}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Rețete Recomandate */}
      <section className="px-4 sm:px-6 pb-16">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl font-bold text-center mb-2 break-words">
            {t.recipes.title1} {t.recipes.title2}
          </h2>
          <p className="text-center text-base text-label-2 max-w-xl mx-auto mb-6">
            {t.recipes.subtitle}
          </p>

          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
            {[
              { img: 'https://images.unsplash.com/photo-1528207776546-365bb710ee93?w=800&q=80', alt: 'Pancakes cu fructe', name: t.recipes.recipe1, kcal: '280 kcal', protein: '10g proteine', veg: true },
              { img: 'https://images.unsplash.com/photo-1517673400267-0251440c45dc?w=800&q=80', alt: 'Terci cu quinoa', name: t.recipes.recipe2, kcal: '320 kcal', protein: '12g proteine', veg: true },
              { img: 'https://images.unsplash.com/photo-1598103442097-8b74394b95c6?w=800&q=80', alt: 'Pui la grătar', name: t.recipes.recipe3, kcal: '395 kcal', protein: '35g proteine', veg: false },
            ].map((r) => (
              <Card key={r.img} className="bg-cell rounded-[22px] border-0 shadow-none overflow-hidden">
                <div className="relative h-44 overflow-hidden bg-fill">
                  <img src={r.img} alt={r.alt} loading="lazy" className="w-full h-full object-cover" />
                  <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 bg-cell text-label text-footnote font-semibold px-2.5 py-1 rounded-full">
                    <span className="w-2 h-2 rounded-full bg-sys-orange" aria-hidden="true" />
                    {t.recipes.phase} 1
                  </span>
                </div>
                <CardContent className="p-5 min-w-0">
                  <h3 className="text-base font-semibold text-label mb-1 break-words">{r.name}</h3>
                  <div className="flex flex-wrap items-center gap-x-3 text-sm text-label-2 tabular-nums">
                    <span>{r.kcal}</span>
                    <span aria-hidden="true">·</span>
                    <span>{r.protein}</span>
                  </div>
                  {r.veg && (
                    <span className="mt-3 inline-block bg-tint-soft text-tint-text text-footnote font-semibold px-2.5 py-1 rounded-full">
                      {t.recipes.vegetarian}
                    </span>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* PREȚURI - ABONAMENTE */}
      <section id="pricing" className="px-4 sm:px-6 pb-16 scroll-mt-4">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl font-bold text-center mb-2 break-words">
            {language === 'ro' ? 'Prețuri' : 'Pricing'} {language === 'ro' ? 'Simple' : 'Simple'}
          </h2>
          <p className="text-center text-base text-label-2 mb-6">
            {language === 'ro' ? 'Începe gratis, upgrade când ești gata' : 'Start free, upgrade when ready'}
          </p>

          <div className="grid md:grid-cols-2 gap-4">
            {/* FREE */}
            <Card className="bg-cell rounded-[22px] border-0 shadow-none">
              <CardContent className="p-6 sm:p-8 flex flex-col h-full">
                <span className="self-start bg-fill text-label-2 text-footnote font-semibold px-2.5 py-1 rounded-full mb-4">
                  FREE
                </span>
                <div className="mb-6">
                  <div className="text-3xl font-bold text-label tabular-nums">0 RON</div>
                  <p className="text-sm text-label-2">{language === 'ro' ? 'Pentru totdeauna' : 'Forever'}</p>
                </div>
                <ul className="space-y-3 mb-8 text-base flex-1">
                  <li className="text-label flex items-start gap-3"><Check className="w-5 h-5 mt-0.5 text-tint shrink-0" strokeWidth={1.75} /><span className="min-w-0">{language === 'ro' ? 'Plan de bază' : 'Basic plan'}</span></li>
                  <li className="text-label flex items-start gap-3"><Check className="w-5 h-5 mt-0.5 text-tint shrink-0" strokeWidth={1.75} /><span className="min-w-0">{language === 'ro' ? '1 rețetă personalizată' : '1 custom recipe'}</span></li>
                  <li className="text-label-2 flex items-start gap-3"><X className="w-5 h-5 mt-0.5 text-label-3 shrink-0" strokeWidth={1.75} /><span className="min-w-0">{language === 'ro' ? 'Features limitate' : 'Limited features'}</span></li>
                </ul>
                <Button asChild variant="secondary" size="lg" className="w-full">
                  <Link to="/app">{language === 'ro' ? 'Începe Gratuit' : 'Start Free'}</Link>
                </Button>
              </CardContent>
            </Card>

            {/* PREMIUM */}
            <Card className="bg-cell rounded-[22px] border-0 shadow-none">
              <CardContent className="p-6 sm:p-8 flex flex-col h-full">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span className="bg-tint-soft text-tint-text text-footnote font-semibold px-2.5 py-1 rounded-full">
                    PREMIUM
                  </span>
                  <span className="bg-fill text-label-2 text-footnote font-semibold px-2.5 py-1 rounded-full">
                    POPULAR
                  </span>
                </div>
                <div className="mb-6">
                  <div className="flex items-baseline gap-2 tabular-nums">
                    <span className="text-3xl font-bold text-label">200</span>
                    <span className="text-xl font-semibold text-label">RON</span>
                  </div>
                  <p className="text-sm text-label-2">{language === 'ro' ? 'Prima lună' : 'First month'}</p>
                  <p className="text-footnote text-label-2">{language === 'ro' ? 'Apoi 20 RON/lună' : 'Then 20 RON/month'}</p>
                </div>
                <ul className="space-y-3 mb-8 text-base text-label flex-1">
                  <li className="flex items-start gap-3"><Check className="w-5 h-5 mt-0.5 text-tint shrink-0" strokeWidth={1.75} /><span className="min-w-0">{language === 'ro' ? 'Rețete nelimitate' : 'Unlimited recipes'}</span></li>
                  <li className="flex items-start gap-3"><Check className="w-5 h-5 mt-0.5 text-tint shrink-0" strokeWidth={1.75} /><span className="min-w-0">{language === 'ro' ? 'Food Database (200+ ingrediente)' : 'Food Database (200+ ingredients)'}</span></li>
                  <li className="flex items-start gap-3"><Check className="w-5 h-5 mt-0.5 text-tint shrink-0" strokeWidth={1.75} /><span className="min-w-0">{language === 'ro' ? 'AI Assistant inteligent' : 'Smart AI Assistant'}</span></li>
                  <li className="flex items-start gap-3"><Check className="w-5 h-5 mt-0.5 text-tint shrink-0" strokeWidth={1.75} /><span className="min-w-0">{language === 'ro' ? 'Prieteni & Sharing' : 'Friends & Sharing'}</span></li>
                  <li className="flex items-start gap-3"><Check className="w-5 h-5 mt-0.5 text-tint shrink-0" strokeWidth={1.75} /><span className="min-w-0">{language === 'ro' ? 'Statistici complete' : 'Complete stats'}</span></li>
                </ul>
                <Button asChild size="lg" className="w-full">
                  <Link to="/upgrade">{language === 'ro' ? 'Activează Premium' : 'Activate Premium'}</Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Final */}
      <section className="px-4 sm:px-6 pb-24">
        <div className="max-w-2xl mx-auto">
          <Card className="bg-cell rounded-[22px] border-0 shadow-none">
            <CardContent className="p-8 sm:p-10 text-center">
              <Calendar className="w-12 h-12 mx-auto mb-4 text-tint" strokeWidth={1.75} />
              <h2 className="text-2xl font-bold text-label mb-2 break-words">
                {t.cta.title}
              </h2>
              <p className="text-base text-label-2 mb-6">
                {language === 'ro' 
                  ? 'Înregistrează-te acum și începe transformarea! Rețete personalizate, actualizate zilnic!'
                  : 'Sign up now and start your transformation! Personalized recipes, updated daily!'}
              </p>
              <Button asChild size="lg" className="w-full sm:w-auto">
                <Link to="/app">
                  {t.cta.btn}
                  <ChevronRight strokeWidth={1.75} />
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Floating Action Button */}
      <div className="fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-50">
        <Button
          asChild
          size="icon"
          className="w-14 h-14 rounded-full shadow-[0_4px_14px_rgba(0,0,0,0.18)]"
        >
          <Link to="/app" aria-label={t.hero.btnDashboard}>
            <Sparkles className="!w-6 !h-6" strokeWidth={1.75} />
          </Link>
        </Button>
      </div>

      {/* Footer */}
      <footer className="py-8 pb-[calc(2rem+env(safe-area-inset-bottom))] border-t border-separator">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center">
          <p className="text-footnote text-label-2 mb-2">© 2025 EatnFit. {language === 'ro' ? 'Toate drepturile rezervate.' : 'All rights reserved.'}</p>
          <div className="flex justify-center gap-2">
            <Link to="/support" className="inline-flex items-center justify-center min-h-11 min-w-11 px-3 text-sm text-tint-text hover:underline">{language === 'ro' ? 'Contact' : 'Contact'}</Link>
            <Link to="/app" className="inline-flex items-center justify-center min-h-11 min-w-11 px-3 text-sm text-tint-text hover:underline">Login</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
