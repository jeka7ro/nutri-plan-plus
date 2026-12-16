import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Crown, Zap, Check } from "lucide-react";
import { useLanguage } from "./LanguageContext";
import { Link } from "react-router-dom";

export default function Paywall({ title, description, feature }) {
  const { language } = useLanguage();

  return (
    <div className="flex items-center justify-center min-h-[60vh] px-4 py-6">
      <Card className="max-w-lg w-full">
        <CardContent className="p-6 sm:p-8 text-center">
          {/* Icon */}
          <div className="flex justify-center mb-5">
            <div className="w-16 h-16 bg-tint-soft rounded-full flex items-center justify-center">
              <Crown className="w-8 h-8 text-tint" strokeWidth={1.75} />
            </div>
          </div>

          {/* Title */}
          <h2 className="text-2xl font-bold text-label mb-2 break-words">
            {title || (language === 'ro' ? 'Premium Necesar' : 'Premium Required')}
          </h2>

          {/* Description */}
          <p className="text-base text-label-2 mb-6">
            {description || (language === 'ro' 
              ? 'Această funcție este disponibilă doar pentru utilizatorii Premium.' 
              : 'This feature is available only for Premium users.')}
          </p>

          {/* Benefits */}
          <ul className="ios-list bg-fill mb-6 text-left">
            <li className="flex items-start gap-3 min-h-11 px-4 py-3">
              <Check className="w-5 h-5 text-tint shrink-0 mt-0.5" strokeWidth={2} />
              <div className="min-w-0">
                <p className="text-base text-label">
                  {language === 'ro' ? 'Rețete Nelimitate' : 'Unlimited Recipes'}
                </p>
                <p className="text-sm text-label-2">
                  {language === 'ro' ? 'Creează cât vrei' : 'Create as many as you want'}
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3 min-h-11 px-4 py-3">
              <Check className="w-5 h-5 text-tint shrink-0 mt-0.5" strokeWidth={2} />
              <div className="min-w-0">
                <p className="text-base text-label">
                  {language === 'ro' ? 'Prieteni Nelimitați' : 'Unlimited Friends'}
                </p>
                <p className="text-sm text-label-2">
                  {language === 'ro' ? 'Conectează-te cu toți' : 'Connect with everyone'}
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3 min-h-11 px-4 py-3">
              <Check className="w-5 h-5 text-tint shrink-0 mt-0.5" strokeWidth={2} />
              <div className="min-w-0">
                <p className="text-base text-label">
                  {language === 'ro' ? 'Food Database' : 'Food Database'}
                </p>
                <p className="text-sm text-label-2">
                  {language === 'ro' ? '200+ ingrediente' : '200+ ingredients'}
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3 min-h-11 px-4 py-3">
              <Check className="w-5 h-5 text-tint shrink-0 mt-0.5" strokeWidth={2} />
              <div className="min-w-0">
                <p className="text-base text-label">
                  {language === 'ro' ? 'AI Analyzer' : 'AI Analyzer'}
                </p>
                <p className="text-sm text-label-2">
                  {language === 'ro' ? 'Scor & feedback' : 'Score & feedback'}
                </p>
              </div>
            </li>
          </ul>

          {/* Pricing */}
          <div className="mb-6">
            <p className="ios-section-header !px-0">
              {language === 'ro' ? 'OFERTĂ SPECIALĂ' : 'SPECIAL OFFER'}
            </p>
            <div className="flex flex-wrap items-baseline justify-center gap-x-2 mb-1">
              <span className="text-3xl font-bold text-label">200 RON</span>
              <span className="text-base text-label-2">
                {language === 'ro' ? '/ prima lună' : '/ first month'}
              </span>
            </div>
            <p className="text-sm text-label-2">
              {language === 'ro' ? 'Apoi doar 20 RON/lună' : 'Then only 20 RON/month'}
            </p>
          </div>

          {/* CTA Button */}
          <Button
            asChild
            size="lg"
            className="w-full"
          >
            <Link to="/upgrade">
              <Zap strokeWidth={1.75} />
              <span>{language === 'ro' ? 'Upgrade la Premium' : 'Upgrade to Premium'}</span>
            </Link>
          </Button>

          <p className="text-footnote text-center text-label-2 mt-3">
            {language === 'ro' 
              ? 'Activare instant • Anulare oricând • Suport prioritar' 
              : 'Instant activation • Cancel anytime • Priority support'}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
