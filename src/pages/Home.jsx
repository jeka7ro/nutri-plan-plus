import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { createPageUrl } from "@/utils";
import { Loader2 } from "lucide-react";

export default function HomePage() {
  const navigate = useNavigate();

  useEffect(() => {
    const checkAuthAndRedirect = async () => {
      try {
        // Încearcă să obții user-ul curent
        const user = await base44.auth.me();
        
        // Verifică dacă user-ul are datele complete
        if ((!user.start_date && user.program_status !== 'abandoned') || !user.current_weight || !user.target_weight) {
          // User autentificat dar nu a completat onboarding
          navigate(createPageUrl("Onboarding"));
        } else {
          // User autentificat și cu date complete
          navigate(createPageUrl("Dashboard"));
        }
      } catch (error) {
        // User NEAUTENTIFICAT - redirectează la login Base44
        console.log("User not authenticated - redirecting to login");
        base44.auth.redirectToLogin(window.location.href);
      }
    };

    checkAuthAndRedirect();
  }, [navigate]);

  // Loading screen în timp ce se verifică autentificarea
  return (
    <div className="min-h-screen flex items-center justify-center bg-grouped px-4">
      <div className="text-center space-y-3">
        <Loader2 className="w-8 h-8 text-tint animate-spin mx-auto" strokeWidth={1.75} aria-hidden="true" />
        <h1 className="text-xl font-bold text-label">
          EatnFit
        </h1>
        <p className="text-sm text-label-2">
          Se încarcă aplicația…
        </p>
      </div>
    </div>
  );
}