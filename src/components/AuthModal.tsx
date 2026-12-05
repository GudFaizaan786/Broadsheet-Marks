import { useEffect, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { signInWithGoogle } from '../lib/auth';
import { GoogleAuthButton } from './GoogleAuthButton';

export type AuthModalMode = 'signup' | 'login';

interface AuthModalProps {
  isOpen: boolean;
  initialMode: AuthModalMode;
  onClose: () => void;
}

function getFriendlyAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : '';
  if (raw.includes('auth/popup-closed-by-user')) {
    return 'The Google sign-in window was closed before finishing. Click again when ready.';
  }
  if (raw.includes('auth/popup-blocked')) {
    return 'Your browser blocked the sign-in pop-up. Please allow pop-ups for this site and try again.';
  }
  if (raw.includes('auth/cancelled-popup-request')) {
    return 'Another sign-in window is already open.';
  }
  if (raw.includes('auth/network-request-failed')) {
    return 'Network error while connecting to Google. Please check your connection.';
  }
  return raw || 'Unable to sign in with Google right now. Please try again.';
}

export function AuthModal({ isOpen, initialMode, onClose }: AuthModalProps) {
  const [mode, setMode] = useState<AuthModalMode>(initialMode);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setMode(initialMode);
    setError(null);
  }, [isOpen, initialMode]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isLoading) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isLoading, onClose]);

  if (!isOpen) return null;

  const handleGoogleAuth = async () => {
    setError(null);
    setIsLoading(true);
    try {
      await signInWithGoogle();
      onClose();
    } catch (err: unknown) {
      setError(getFriendlyAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1B130D]/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isLoading) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-lg bg-[#F3EAD9] text-[#211812] border border-[#211812]/25 shadow-[0_24px_60px_rgba(24,16,10,0.32)] overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#211812]/15">
          <div className="flex items-center gap-1 p-1 rounded-md bg-[#E4D7C3] border border-[#211812]/12">
            <button
              type="button"
              disabled={isLoading}
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                mode === 'signup'
                  ? 'bg-[#FAF4E8] text-[#211812] shadow-xs'
                  : 'text-[#5B4A3B] hover:text-[#211812]'
              }`}
            >
              Sign Up
            </button>
            <button
              type="button"
              disabled={isLoading}
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                mode === 'login'
                  ? 'bg-[#FAF4E8] text-[#211812] shadow-xs'
                  : 'text-[#5B4A3B] hover:text-[#211812]'
              }`}
            >
              Log In
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            aria-label="Close sign in dialog"
            className="w-9 h-9 inline-flex items-center justify-center rounded-md text-[#5B4A3B] hover:text-[#211812] hover:bg-[#211812]/8 transition-colors disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 shrink-0 rounded-md bg-[#EDE0BC] border border-[#211812]/18 p-1.5 flex items-center justify-center overflow-hidden">
              <img
                src="/src/assets/images/doodle_reader_owl_1796460878084.jpg"
                alt="Owl ink sketch doodle"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain ink-sketch-blend"
              />
            </div>
            <div>
              <h2
                id="auth-modal-title"
                className="font-display text-2xl font-semibold tracking-tight text-[#211812]"
              >
                {mode === 'signup'
                  ? 'Start your own page'
                  : 'Open your broadsheet'}
              </h2>
              <p className="mt-1 text-sm text-[#5B4A3B] leading-relaxed">
                {mode === 'signup'
                  ? 'Create your personal brown-paper bookmark folio with your Google account.'
                  : 'Sign back in with Google to view your saved sites and custom character sketches.'}
              </p>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-md bg-[#EBD0CD] border border-[#7A2E26]/30 text-[#5C1D16] text-xs leading-relaxed"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="pt-1">
            <GoogleAuthButton
              label={mode === 'signup' ? 'Sign up with Google' : 'Sign in with Google'}
              loading={isLoading}
              onClick={handleGoogleAuth}
              className="w-full py-3"
            />
          </div>

          <p className="text-xs text-[#6B5847] leading-relaxed border-t border-[#211812]/12 pt-4">
            {mode === 'signup'
              ? 'Each Google account opens its own private bookmark page. You can start fresh or load starter examples inside.'
              : 'Your bookmarks and custom ink doodles stay tied to your Google profile.'}
          </p>
        </div>
      </div>
    </div>
  );
}
