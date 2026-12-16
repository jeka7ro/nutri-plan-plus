import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import { Loader2, CheckCircle, XCircle } from 'lucide-react';
import localApi from '@/api/localClient';
import { useLanguage } from '@/components/LanguageContext';
import { useTheme } from '@/components/ThemeContext';

export default function ResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { language } = useLanguage();
  const { theme } = useTheme() || { theme: 'light' };
  
  const token = searchParams.get('token');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) {
      setError(language === 'ro' ? 'Token invalid sau lipsă' : 'Invalid or missing token');
    }
  }, [token, language]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!password || !confirmPassword) {
      setError(language === 'ro' ? 'Completează toate câmpurile' : 'Fill all fields');
      return;
    }

    if (password.length < 6) {
      setError(language === 'ro' ? 'Parola trebuie să aibă minim 6 caractere' : 'Password must be at least 6 characters');
      return;
    }

    if (password !== confirmPassword) {
      setError(language === 'ro' ? 'Parolele nu coincid' : 'Passwords do not match');
      return;
    }

    setSubmitting(true);
    try {
      await localApi.auth.resetPassword(token, password);
      setSuccess(true);
      
      toast({
        title: language === 'ro' ? 'Parolă resetată!' : 'Password reset!',
        description: language === 'ro' 
          ? 'Parola ta a fost resetată cu succes. Te poți autentifica acum.' 
          : 'Your password has been reset successfully. You can now sign in.',
        duration: 5000,
      });

      // Redirect la login după 3 secunde
      setTimeout(() => {
        navigate('/login');
      }, 3000);
    } catch (err) {
      setError(err.message || (language === 'ro' ? 'Eroare la resetarea parolei' : 'Error resetting password'));
    } finally {
      setSubmitting(false);
    }
  };

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-grouped px-4 py-8">
        <div className="bg-cell rounded-[22px] p-6 sm:p-8 max-w-md w-full">
          <div className="text-center">
            <XCircle className="w-12 h-12 text-sys-red mx-auto mb-4" strokeWidth={1.75} />
            <h1 className="text-2xl font-bold text-label mb-2 break-words">
              {language === 'ro' ? 'Token Invalid' : 'Invalid Token'}
            </h1>
            <p className="text-base text-label-2 mb-6">
              {language === 'ro' 
                ? 'Link-ul de resetare este invalid sau a expirat. Te rugăm să soliciți un link nou.' 
                : 'The reset link is invalid or expired. Please request a new link.'}
            </p>
            <Button 
              size="lg"
              onClick={() => navigate('/login')}
              className="w-full sm:w-auto"
            >
              {language === 'ro' ? 'Înapoi la Login' : 'Back to Login'}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-grouped px-4 py-8">
        <div className="bg-cell rounded-[22px] p-6 sm:p-8 max-w-md w-full">
          <div className="text-center">
            <CheckCircle className="w-12 h-12 text-tint mx-auto mb-4" strokeWidth={1.75} />
            <h1 className="text-2xl font-bold text-label mb-2 break-words">
              {language === 'ro' ? 'Parolă Resetată!' : 'Password Reset!'}
            </h1>
            <p className="text-base text-label-2 mb-6">
              {language === 'ro' 
                ? 'Parola ta a fost resetată cu succes. Vei fi redirecționat la pagina de login...' 
                : 'Your password has been reset successfully. You will be redirected to the login page...'}
            </p>
            <Loader2 className="w-6 h-6 text-tint animate-spin mx-auto" strokeWidth={1.75} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-grouped px-4 pt-[max(2rem,env(safe-area-inset-top))] pb-8 flex items-center justify-center">
      <div className="max-w-md w-full space-y-6">
        <div className="text-center">
          <img 
            src={theme === 'dark' ? '/logodark.png' : '/logolight.png'}
            alt="EatnFit Logo" 
            className="w-28 h-28 object-contain mx-auto"
          />
          <h1 className="text-2xl font-bold text-label mb-1 break-words">
            {language === 'ro' ? 'Resetează Parola' : 'Reset Password'}
          </h1>
          <p className="text-base text-label-2">
            {language === 'ro' 
              ? 'Introdu parola nouă pentru contul tău' 
              : 'Enter your new password'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div role="alert" className="bg-cell rounded-[14px] px-4 py-3 flex items-start gap-2">
              <XCircle className="w-5 h-5 mt-px text-sys-red shrink-0" strokeWidth={1.75} />
              <p className="text-sm text-label min-w-0">{error}</p>
            </div>
          )}

          <div>
            <div className="ios-list">
              <div className="px-4 pt-2 pb-1 focus-within:ring-2 focus-within:ring-inset focus-within:ring-tint">
                <Label htmlFor="password" className="block text-footnote font-normal text-label-2">
                  {language === 'ro' ? 'Parolă Nouă' : 'New Password'}
                </Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-transparent rounded-none px-0 py-1 focus-visible:ring-0"
                  required
                  minLength={6}
                  disabled={submitting}
                />
              </div>

              <div className="px-4 pt-2 pb-1 focus-within:ring-2 focus-within:ring-inset focus-within:ring-tint">
                <Label htmlFor="confirmPassword" className="block text-footnote font-normal text-label-2">
                  {language === 'ro' ? 'Confirmă Parola' : 'Confirm Password'}
                </Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="bg-transparent rounded-none px-0 py-1 focus-visible:ring-0"
                  required
                  minLength={6}
                  disabled={submitting}
                />
              </div>
            </div>
            <p className="px-4 pt-1.5 text-footnote text-label-2">
              {language === 'ro' ? 'Minim 6 caractere' : 'Minimum 6 characters'}
            </p>
          </div>

          <Button 
            type="submit"
            size="lg"
            disabled={submitting || !password || !confirmPassword}
            className="w-full"
          >
            {submitting ? (
              <>
                <Loader2 className="animate-spin" />
                {language === 'ro' ? 'Se resetează...' : 'Resetting...'}
              </>
            ) : (
              language === 'ro' ? 'Resetează Parola' : 'Reset Password'
            )}
          </Button>

          <div className="text-center">
            <Button
              type="button"
              variant="ghost"
              onClick={() => navigate('/login')}
            >
              {language === 'ro' ? 'Înapoi la Login' : 'Back to Login'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
