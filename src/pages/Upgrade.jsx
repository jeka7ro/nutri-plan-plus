import React, { useState } from "react";
import localApi from "@/api/localClient";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Crown, 
  Check, 
  X,
  Zap,
  ChefHat,
  Users,
  Calendar,
  BarChart3,
  Bell,
  Database,
  Sparkles
} from "lucide-react";
import { useLanguage } from "../components/LanguageContext";
import { useNavigate } from "react-router-dom";

export default function Upgrade() {
  const { language } = useLanguage();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);

  React.useEffect(() => {
    localApi.auth.me().then(setUser).catch(() => {});
  }, []);

  // Dacă e deja Premium, redirect
  if (user && user.subscription_plan === 'premium') {
    return (
      <div className="px-4 sm:px-6 py-6 min-h-screen flex items-center justify-center">
        <Card className="max-w-lg w-full">
          <CardContent className="p-8 text-center">
            <div className="w-16 h-16 bg-tint-soft rounded-full flex items-center justify-center mx-auto mb-5">
              <Crown className="w-8 h-8 text-tint" strokeWidth={1.75} />
            </div>
            <h2 className="text-2xl font-bold text-label mb-2 break-words">
              {language === 'ro' ? 'Ești deja Premium!' : 'You are already Premium!'}
            </h2>
            <p className="text-base text-label-2 mb-6">
              {language === 'ro' 
                ? 'Profilul tău are acces complet la toate funcțiile EatnFit.' 
                : 'Your profile has full access to all EatnFit features.'}
            </p>
            <Button onClick={() => navigate('/dashboard')}>
              {language === 'ro' ? 'Înapoi la Dashboard' : 'Back to Dashboard'}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const features = [
    {
      icon: ChefHat,
      title: language === 'ro' ? 'Rețete Nelimitate' : 'Unlimited Recipes',
      free: '1 rețetă',
      premium: 'Nelimitat',
      color: 'text-tint'
    },
    {
      icon: Users,
      title: language === 'ro' ? 'Prieteni' : 'Friends',
      free: language === 'ro' ? 'Blocat' : 'Locked',
      premium: 'Nelimitați',
      color: 'text-tint'
    },
    {
      icon: Database,
      title: language === 'ro' ? 'Food Database' : 'Food Database',
      free: language === 'ro' ? 'Blocat' : 'Locked',
      premium: '200+ ingrediente',
      color: 'text-tint'
    },
    {
      icon: Sparkles,
      title: language === 'ro' ? 'AI Analyzer' : 'AI Analyzer',
      free: language === 'ro' ? 'Blocat' : 'Locked',
      premium: 'Scor & Feedback',
      color: 'text-tint'
    },
    {
      icon: Calendar,
      title: language === 'ro' ? 'Calendar' : 'Calendar',
      free: 'Doar ziua curentă',
      premium: '28 zile complet',
      color: 'text-tint'
    },
    {
      icon: Bell,
      title: language === 'ro' ? 'Notificări' : 'Notifications',
      free: language === 'ro' ? 'Blocat' : 'Locked',
      premium: 'Notificări instant',
      color: 'text-tint'
    },
    {
      icon: BarChart3,
      title: language === 'ro' ? 'Statistici' : 'Statistics',
      free: '7 zile',
      premium: 'Istoric complet',
      color: 'text-tint'
    },
  ];

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 min-h-screen max-w-full overflow-x-hidden">
      <div className="max-w-5xl w-full space-y-6">
        {/* Header */}
        <div className="min-w-0">
          <h1 className="text-3xl font-bold text-label break-words">
            {language === 'ro' ? 'Upgrade la Premium' : 'Upgrade to Premium'}
          </h1>
          <p className="text-base text-label-2 max-w-xl mt-2">
            {language === 'ro' 
              ? 'Deblochează toate funcțiile și accelerează-ți metabolismul!' 
              : 'Unlock all features and boost your metabolism!'}
          </p>
        </div>

        {/* Pricing Cards */}
        <div className="grid md:grid-cols-2 gap-6 items-start">
          {/* FREE Card */}
          <section className="min-w-0">
            <h2 className="ios-section-header">FREE</h2>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xl font-bold text-label">{language === 'ro' ? 'Gratis' : 'Free'}</CardTitle>
                <p className="text-sm text-label-2">
                  {language === 'ro' ? 'Plan de bază' : 'Basic plan'}
                </p>
              </CardHeader>
              <ul className="divide-y divide-separator px-4 sm:px-5 pb-2">
                {features.map((feature, idx) => (
                  <li key={idx} className="flex items-center justify-between gap-3 min-h-11 py-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <feature.icon className="w-5 h-5 shrink-0 text-label-2" strokeWidth={1.75} />
                      <span className="text-base text-label min-w-0 break-words">{feature.title}</span>
                    </div>
                    <span className="text-sm text-label-2 text-right shrink-0 max-w-[45%] break-words">
                      {feature.free}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          </section>

          {/* PREMIUM Card */}
          <section className="min-w-0">
            <h2 className="ios-section-header">PREMIUM</h2>
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl font-bold text-label">200</span>
                  <span className="text-lg text-label-2">RON</span>
                </div>
                <p className="text-sm text-label-2">
                  {language === 'ro' ? 'Prima lună' : 'First month'}
                  {' · '}
                  {language === 'ro' ? 'Apoi 20 RON/lună' : 'Then 20 RON/month'}
                </p>
              </CardHeader>
              <CardContent>
                <ul className="divide-y divide-separator mb-5">
                  {features.map((feature, idx) => (
                    <li key={idx} className="flex items-center justify-between gap-3 min-h-11 py-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <feature.icon className={`w-5 h-5 shrink-0 ${feature.color}`} strokeWidth={1.75} />
                        <span className="text-base text-label min-w-0 break-words">{feature.title}</span>
                      </div>
                      <span className="text-sm font-semibold text-tint-text text-right shrink-0 max-w-[45%] break-words">
                        {feature.premium}
                      </span>
                    </li>
                  ))}
                </ul>

                <Button
                  size="lg"
                  className="w-full whitespace-normal"
                  onClick={() => {
                    // TODO: Integrate Netopia Payments
                    alert(language === 'ro' 
                      ? 'Integrare plată în curând! Contactează admin pentru activare Premium.' 
                      : 'Payment integration coming soon! Contact admin to activate Premium.');
                  }}
                >
                  <Zap strokeWidth={1.75} />
                  <span>{language === 'ro' ? 'Activează Premium Acum!' : 'Activate Premium Now!'}</span>
                </Button>

                <p className="text-footnote text-center text-label-2 mt-3">
                  {language === 'ro' 
                    ? 'Activare instant • Anulare oricând • Suport prioritar' 
                    : 'Instant activation • Cancel anytime • Priority support'}
                </p>
              </CardContent>
            </Card>
          </section>
        </div>

        {/* Additional Info */}
        <Card>
          <CardContent className="p-5">
            <div className="flex items-start gap-3">
              <Sparkles className="w-6 h-6 text-tint shrink-0" strokeWidth={1.75} />
              <div className="min-w-0">
                <h3 className="text-lg font-semibold text-label mb-1">
                  {language === 'ro' ? 'De ce Premium?' : 'Why Premium?'}
                </h3>
                <p className="text-base text-label-2">
                  {language === 'ro' 
                    ? 'Premium îți oferă acces complet la toate instrumentele necesare pentru a-ți accelera metabolismul: rețete personalizate nelimitate, conectare cu prieteni, food database cu 200+ ingrediente, AI analyzer pentru feedback instant, și multe altele!' 
                    : 'Premium gives you full access to all the tools you need to boost your metabolism: unlimited custom recipes, friend connections, food database with 200+ ingredients, AI analyzer for instant feedback, and much more!'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
