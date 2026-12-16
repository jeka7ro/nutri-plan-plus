import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import localApi from "@/api/localClient"; // Direct client pentru auth
import { createPageUrl } from "@/utils";
import { Loader2, CheckCircle2, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useLanguage } from "@/components/LanguageContext";
import { useTheme } from "@/components/ThemeContext";
import LanguageSelector from "@/components/LanguageSelector";

export default function IndexPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t, language } = useLanguage();
  const { theme } = useTheme() || { theme: 'light' };
  const [isLoading, setIsLoading] = useState(true);
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    phone: '',
    country_code: '+40',
    country: '',
    city: '',
    date_of_birth: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState('');
  const [forgotPasswordSubmitting, setForgotPasswordSubmitting] = useState(false);
  const [forgotPasswordSuccess, setForgotPasswordSuccess] = useState(false);

  useEffect(() => {
    const checkAuthAndRedirect = async () => {
      try {
        // Verifică dacă user-ul este autentificat
        const user = await localApi.auth.me();
        
        // ADMINS bypass onboarding complet
        if (user.role === 'admin') {
          console.log('Admin detectat - SKIP onboarding');
          navigate(createPageUrl("DailyPlan"));
          return;
        }
        
        // Verifică dacă user-ul are datele complete SAU a completat deja onboarding
        // Dacă are profile_picture sau name completat, considerăm că a trecut deja prin onboarding
        const hasCompletedProfile = (user.start_date || user.program_status === 'abandoned') && user.current_weight && user.target_weight;
        const hasBasicInfo = user.profile_picture || (user.name && user.name !== user.email.split('@')[0]);
        
              if (hasCompletedProfile || hasBasicInfo) {
                console.log('Profil deja completat - SKIP onboarding');
                // Navighează la DailyPlan (ziua curentă) în loc de Dashboard
                navigate(createPageUrl("DailyPlan"));
              } else {
                console.log('→ Profil incomplet - navigare la Onboarding');
                navigate(createPageUrl("Onboarding"));
              }
      } catch (error) {
        // User NEAUTENTIFICAT - verifică credențiale salvate pentru AUTO-LOGIN
        console.log("User not authenticated - checking saved credentials");
        
        const savedEmail = localStorage.getItem('remembered_email');
        const savedPassword = localStorage.getItem('remembered_password');
        const savedRemember = localStorage.getItem('remember_me') === 'true';
        
        console.log('Remember me check:', { savedEmail, hasSavedPassword: !!savedPassword, savedRemember });
        
        if (savedEmail && savedPassword && savedRemember) {
          // AUTO-LOGIN INSTANT - PĂSTRĂM LOADING ACTIV!
          console.log('AUTO-LOGIN cu credențiale salvate... (LOADING rămâne activ)');
          
          try {
            const loginResult = await localApi.auth.login(savedEmail, savedPassword);
            console.log('AUTO-LOGIN SUCCESS! Navigare automată...');
            
            const user = await localApi.auth.me();
            
            // ADMINS bypass onboarding complet
            if (user.role === 'admin') {
              console.log('Admin detectat - SKIP onboarding');
              navigate(createPageUrl("DailyPlan"));
              return;
            }
            
            const hasCompletedProfile = (user.start_date || user.program_status === 'abandoned') && user.current_weight && user.target_weight;
            const hasBasicInfo = user.profile_picture || (user.name && user.name !== user.email.split('@')[0]);
            
            if (hasCompletedProfile || hasBasicInfo) {
              // Navighează la DailyPlan (ziua curentă)
              navigate(createPageUrl("DailyPlan"));
            } else {
              navigate(createPageUrl("Onboarding"));
            }
            // NU setăm isLoading(false) aici - navigarea se va face automat
          } catch (autoLoginError) {
            console.error('AUTO-LOGIN FAILED:', autoLoginError);
            // Șterge credențialele invalide
            localStorage.removeItem('remembered_email');
            localStorage.removeItem('remembered_password');
            localStorage.removeItem('remember_me');
            // Acum DA, arătăm login form-ul
            setIsLoading(false);
          }
        } else {
          // Nu avem credențiale salvate - arătăm login form-ul
          if (savedEmail) {
            setFormData(prev => ({ ...prev, email: savedEmail }));
            setRememberMe(savedRemember);
          }
          setIsLoading(false);
        }
      }
    };

    checkAuthAndRedirect();
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      if (isLogin) {
        // Login
        console.log('LOGIN START:', formData.email);
        const loginResult = await localApi.auth.login(formData.email, formData.password);
        console.log('LOGIN SUCCESS! Token saved:', !!loginResult.token);
        
        // Salvează credențialele și PAROLA dacă "Remember me" este bifat
        if (rememberMe) {
          localStorage.setItem('remembered_email', formData.email);
          localStorage.setItem('remembered_password', formData.password); // SALVĂM ȘI PAROLA!
          localStorage.setItem('remember_me', 'true');
          console.log('Credențiale SALVATE în localStorage');
        } else {
          localStorage.removeItem('remembered_email');
          localStorage.removeItem('remembered_password');
          localStorage.removeItem('remember_me');
          console.log('Credențiale ȘTERSE din localStorage');
        }
        
        toast({
          title: language === 'ro' ? "Bine ai revenit!" : "Welcome back!",
          description: language === 'ro' ? "Te-ai autentificat cu succes." : "You have successfully logged in.",
          duration: 3000,
        });
        
        // Check if user has completed onboarding
        console.log('Verificăm datele user...');
        const user = await localApi.auth.me();
        console.log('User data:', user);
        
        // ADMINS bypass onboarding complet
        if (user.role === 'admin') {
          console.log('Admin detectat - SKIP onboarding');
          navigate(createPageUrl("DailyPlan"));
          return;
        }
        
        const hasCompletedProfile = (user.start_date || user.program_status === 'abandoned') && user.current_weight && user.target_weight;
        const hasBasicInfo = user.profile_picture || (user.name && user.name !== user.email.split('@')[0]);
        
        if (hasCompletedProfile || hasBasicInfo) {
          console.log('→ Navigăm la DailyPlan (ziua Today)');
          navigate(createPageUrl("DailyPlan"));
        } else {
          console.log('→ Navigăm la Onboarding');
          navigate(createPageUrl("Onboarding"));
        }
      } else {
        // Register
        await localApi.auth.register(
          formData.email, 
          formData.password, 
          formData.first_name,
          formData.last_name,
          formData.phone,
          formData.country_code,
          formData.country,
          formData.city,
          formData.date_of_birth
        );
        toast({
          title: language === 'ro' ? "Cont creat cu succes!" : "Account created successfully!",
          description: language === 'ro' ? "Bine ai venit! Te rugăm să completezi datele tale." : "Welcome! Please complete your profile.",
          duration: 3000,
        });
        navigate(createPageUrl("Onboarding"));
      }
    } catch (error) {
      toast({
        title: language === 'ro' ? "Eroare" : "Error",
        description: error.message || (language === 'ro' ? "A apărut o eroare. Te rugăm să încerci din nou." : "An error occurred. Please try again."),
        variant: "destructive",
        duration: 4000,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-grouped px-4">
        <div className="text-center">
          <img 
            src={theme === 'dark' ? '/logodark.png' : '/logolight.png'}
            alt="EatnFit Logo" 
            className="w-24 h-24 object-contain mx-auto mb-2"
          />
          <Loader2 className="w-8 h-8 text-tint animate-spin mx-auto mb-4" strokeWidth={1.75} />
          <h1 className="text-2xl font-bold text-label mb-1">
            EatnFit
          </h1>
          <p className="text-sm text-label-2">
            {language === 'ro' ? 'Se încarcă aplicația...' : 'Loading application...'}
          </p>
        </div>
      </div>
    );
  }

  const rowClass = "px-4 pt-2 pb-1 focus-within:ring-2 focus-within:ring-inset focus-within:ring-tint";
  const rowLabelClass = "block text-footnote font-normal text-label-2";
  const rowInputClass = "bg-transparent rounded-none px-0 py-1 focus-visible:ring-0";

  // Pagina de Login/Register
  return (
    <div className="min-h-screen bg-grouped px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
      <div className="w-full max-w-md mx-auto">
        {/* Language Selector */}
        <div className="flex justify-end mb-2">
          <LanguageSelector />
        </div>
        
        <div className="space-y-6">
          {/* Logo și Tagline */}
          <div className="text-center">
            <img 
              src={theme === 'dark' ? '/logodark.png' : '/logolight.png'}
              alt="EatnFit Logo" 
              className="w-36 h-36 object-contain mx-auto"
            />
            <p className="text-callout font-semibold text-tint-text -mt-8 mb-4">
              Eat Smart. Stay Fit
            </p>
            <h1 className="text-2xl font-bold text-label break-words">
              {isLogin 
                ? (language === 'ro' ? 'Autentifică-te pentru a continua' : 'Sign in to continue')
                : (language === 'ro' ? 'Creează un cont nou' : 'Create a new account')
              }
            </h1>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="ios-list">
              {!isLogin && (
                <>
                  <div className={rowClass}>
                    <Label htmlFor="first_name" className={rowLabelClass}>
                      {language === 'ro' ? 'Prenume' : 'First Name'}
                    </Label>
                    <Input
                      id="first_name"
                      name="first_name"
                      type="text"
                      autoComplete="given-name"
                      placeholder={language === 'ro' ? 'Ion' : 'John'}
                      value={formData.first_name}
                      onChange={handleChange}
                      className={rowInputClass}
                      required={!isLogin}
                    />
                  </div>

                  <div className={rowClass}>
                    <Label htmlFor="last_name" className={rowLabelClass}>
                      {language === 'ro' ? 'Nume' : 'Last Name'}
                    </Label>
                    <Input
                      id="last_name"
                      name="last_name"
                      type="text"
                      autoComplete="family-name"
                      placeholder={language === 'ro' ? 'Popescu' : 'Doe'}
                      value={formData.last_name}
                      onChange={handleChange}
                      className={rowInputClass}
                      required={!isLogin}
                    />
                  </div>

                  {/* Telefon */}
                  <div className={rowClass}>
                    <Label htmlFor="phone" className={rowLabelClass}>
                      {language === 'ro' ? 'Număr Telefon' : 'Phone Number'}
                    </Label>
                    <div className="flex items-center gap-3 min-w-0">
                      <Input
                        id="country_code"
                        name="country_code"
                        type="text"
                        aria-label={language === 'ro' ? 'Prefix țară' : 'Country code'}
                        placeholder="Cod"
                        value={formData.country_code}
                        onChange={handleChange}
                        className={`${rowInputClass} w-14 shrink-0 tabular-nums`}
                        required={!isLogin}
                      />
                      <span className="self-stretch my-2 w-px bg-separator" aria-hidden="true" />
                      <Input
                        id="phone"
                        name="phone"
                        type="tel"
                        autoComplete="tel-national"
                        placeholder={language === 'ro' ? '712345678' : '712345678'}
                        value={formData.phone}
                        onChange={handleChange}
                        className={`${rowInputClass} flex-1 tabular-nums`}
                        required={!isLogin}
                      />
                    </div>
                  </div>
                </>
              )}

              <div className={rowClass}>
                <Label htmlFor="email" className={rowLabelClass}>
                  Email
                </Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  spellCheck={false}
                  placeholder={language === 'ro' ? 'email@exemplu.com' : 'email@example.com'}
                  value={formData.email}
                  onChange={handleChange}
                  className={rowInputClass}
                  required
                />
              </div>

              <div className={rowClass}>
                <Label htmlFor="password" className={rowLabelClass}>
                  {language === 'ro' ? 'Parolă' : 'Password'}
                </Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={handleChange}
                  className={rowInputClass}
                  required
                  minLength={6}
                />
              </div>
            </div>

            {/* Remember Me - doar la login */}
            {isLogin && (
              <div className="ios-list">
                <div className="flex items-center justify-between gap-3 min-h-11 px-4 py-1.5">
                  <Label 
                    htmlFor="rememberMe" 
                    className="flex-1 min-w-0 text-base font-normal text-label cursor-pointer py-1.5"
                  >
                    {language === 'ro' ? 'Ține-mă minte' : 'Remember me'}
                  </Label>
                  <Switch 
                    id="rememberMe" 
                    aria-label={language === 'ro' ? 'Ține-mă minte' : 'Remember me'}
                    checked={rememberMe}
                    onCheckedChange={setRememberMe}
                  />
                </div>
              </div>
            )}

            <Button 
              type="submit"
              size="lg"
              disabled={submitting}
              className="w-full"
            >
              {submitting ? (
                <>
                  <Loader2 className="animate-spin" />
                  {language === 'ro' ? 'Se procesează...' : 'Processing...'}
                </>
              ) : (
                isLogin 
                  ? (language === 'ro' ? 'Intră în cont' : 'Sign In')
                  : (language === 'ro' ? 'Creează cont' : 'Create Account')
              )}
            </Button>
          </form>

          {/* Modal Recuperare Parolă */}
          <Dialog open={showForgotPassword} onOpenChange={(open) => {
            setShowForgotPassword(open);
            if (!open) {
              setForgotPasswordEmail('');
              setForgotPasswordSuccess(false);
            }
          }}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <KeyRound className="w-5 h-5 text-tint shrink-0" strokeWidth={1.75} />
                  <span className="min-w-0">{language === 'ro' ? 'Recuperare Parolă' : 'Password Recovery'}</span>
                </DialogTitle>
                <DialogDescription asChild>
                  {forgotPasswordSuccess ? (
                    <div className="space-y-4 pt-2 text-left">
                      <div className="bg-tint-soft p-4 rounded-[14px]">
                        <p className="text-base text-label font-semibold flex items-center gap-2">
                          <CheckCircle2 className="w-5 h-5 text-tint shrink-0" strokeWidth={1.75} />
                          <span className="min-w-0">
                            {language === 'ro' 
                              ? 'Email trimis cu succes!' 
                              : 'Email sent successfully!'}
                          </span>
                        </p>
                        <p className="text-sm text-label-2 mt-2">
                          {language === 'ro'
                            ? 'Dacă acest email există în sistem, vei primi un link de resetare a parolei. Verifică-ți inbox-ul și spam-ul.'
                            : 'If this email exists in the system, you will receive a password reset link. Check your inbox and spam folder.'}
                        </p>
                      </div>
                      <Button 
                        size="lg"
                        onClick={() => {
                          setShowForgotPassword(false);
                          setForgotPasswordEmail('');
                          setForgotPasswordSuccess(false);
                        }}
                        className="w-full"
                      >
                        {language === 'ro' ? 'Am înțeles' : 'Got it'}
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4 pt-2 text-left">
                      <p className="text-base text-label-2">
                        {language === 'ro' 
                          ? 'Introdu adresa ta de email și vei primi un link pentru resetarea parolei.'
                          : 'Enter your email address and you will receive a link to reset your password.'}
                      </p>
                      <div className="space-y-1.5">
                        <Label htmlFor="forgotEmail" className="px-1 text-footnote font-normal text-label-2">
                          {language === 'ro' ? 'Email' : 'Email'}
                        </Label>
                        <Input
                          id="forgotEmail"
                          type="email"
                          autoComplete="email"
                          spellCheck={false}
                          placeholder={language === 'ro' ? 'email@exemplu.com' : 'email@example.com'}
                          value={forgotPasswordEmail}
                          onChange={(e) => setForgotPasswordEmail(e.target.value)}
                          disabled={forgotPasswordSubmitting}
                        />
                      </div>
                      <div className="flex flex-col-reverse sm:flex-row gap-2 sm:justify-end pt-2">
                        <Button 
                          variant="secondary"
                          onClick={() => {
                            setShowForgotPassword(false);
                            setForgotPasswordEmail('');
                          }}
                          disabled={forgotPasswordSubmitting}
                          className="w-full sm:w-auto"
                        >
                          {language === 'ro' ? 'Anulează' : 'Cancel'}
                        </Button>
                        <Button 
                          onClick={async () => {
                            if (!forgotPasswordEmail.trim()) {
                              toast({
                                title: language === 'ro' ? 'Eroare' : 'Error',
                                description: language === 'ro' ? 'Introdu adresa de email' : 'Enter email address',
                                variant: 'destructive',
                              });
                              return;
                            }
                            
                            setForgotPasswordSubmitting(true);
                            try {
                              await localApi.auth.forgotPassword(forgotPasswordEmail);
                              setForgotPasswordSuccess(true);
                            } catch (error) {
                              toast({
                                title: language === 'ro' ? 'Eroare' : 'Error',
                                description: error.message || (language === 'ro' ? 'A apărut o eroare' : 'An error occurred'),
                                variant: 'destructive',
                              });
                            } finally {
                              setForgotPasswordSubmitting(false);
                            }
                          }}
                          disabled={forgotPasswordSubmitting || !forgotPasswordEmail.trim()}
                          className="w-full sm:w-auto"
                        >
                          {forgotPasswordSubmitting ? (
                            <>
                              <Loader2 className="animate-spin" />
                              {language === 'ro' ? 'Se trimite...' : 'Sending...'}
                            </>
                          ) : (
                            language === 'ro' ? 'Trimite Link' : 'Send Link'
                          )}
                        </Button>
                      </div>
                    </div>
                  )}
                </DialogDescription>
              </DialogHeader>
            </DialogContent>
          </Dialog>

          {/* Forgot password + Toggle Login/Register */}
          <div className="flex flex-col items-center gap-1 text-center">
            {isLogin && (
              <Button
                type="button"
                variant="ghost"
                onClick={() => setShowForgotPassword(true)}
                className="whitespace-normal"
              >
                {language === 'ro' ? 'Ai uitat parola?' : 'Forgot password?'}
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setIsLogin(!isLogin);
                setFormData({ email: '', password: '', first_name: '', last_name: '' });
              }}
              className="whitespace-normal h-auto"
            >
              {isLogin 
                ? (language === 'ro' ? 'Nu ai cont? Creează unul aici' : "Don't have an account? Create one here")
                : (language === 'ro' ? 'Ai deja cont? Autentifică-te' : 'Already have an account? Sign in')
              }
            </Button>
          </div>

        </div>

      </div>
    </div>
  );
}
