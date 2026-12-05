import { useState } from 'react';
import { AlertCircle, ArrowRight } from 'lucide-react';
import { signInWithGoogle } from '../lib/auth';
import { PASTEL_KEYS, PASTEL_PALETTE } from '../types/bookmark';
import { AuthModalMode } from './AuthModal';
import { GoogleAuthButton } from './GoogleAuthButton';

interface LandingPageProps {
  onOpenAuthModal: (mode: AuthModalMode) => void;
}

export function LandingPage({ onOpenAuthModal }: LandingPageProps) {
  const [heroLoading, setHeroLoading] = useState(false);
  const [heroError, setHeroError] = useState<string | null>(null);

  const handleHeroGoogleStart = async () => {
    setHeroError(null);
    setHeroLoading(true);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('auth/popup-closed-by-user')) {
        setHeroError('Sign-in window closed. Click Continue with Google whenever you are ready.');
      } else if (msg.includes('auth/popup-blocked')) {
        setHeroError('Pop-up was blocked by your browser. Please allow pop-ups and try again.');
      } else {
        setHeroError(msg || 'Unable to connect to Google right now. Please try again.');
      }
    } finally {
      setHeroLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Bar Contract: [Brand Wordmark] — [4 Single-Line Links] — [1 Primary Action] */}
      <header className="border-b border-[#211812]/20 bg-[#E4D7C3]/95 backdrop-blur-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#211812] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#211812]"
          >
            Broadsheet Marks
          </a>

          <nav
            aria-label="Landing navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5B4A3B]"
          >
            <a
              href="#how-it-works"
              className="py-1 hover:text-[#211812] transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#aesthetic"
              className="py-1 hover:text-[#211812] transition-colors whitespace-nowrap shrink-0"
            >
              Aesthetic
            </a>
            <a
              href="#questions"
              className="py-1 hover:text-[#211812] transition-colors whitespace-nowrap shrink-0"
            >
              Questions
            </a>
            <button
              type="button"
              onClick={() => onOpenAuthModal('login')}
              className="py-1 hover:text-[#211812] transition-colors whitespace-nowrap shrink-0"
            >
              Log In
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuthModal('signup')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#211812] text-[#F3EAD9] text-sm font-medium hover:bg-[#3A2B21] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#211812]"
            >
              <span>Get Started</span>
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 pt-6 pb-20">
        {/* Broadsheet Dateline */}
        <div className="flex flex-wrap items-center justify-between gap-2 py-2 border-y border-[#211812]/20 text-xs text-[#5B4A3B]">
          <span>Personal Web Folio · Brown Newsprint Edition</span>
          <span>Sign in with Google to start your own page</span>
        </div>

        {/* Hero Section */}
        <section className="py-10 sm:py-14 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch border-b border-[#211812]/20">
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-tight text-[#211812] leading-[1.06] [text-wrap:balance]">
                Your favorite corners of the web, sketched in ink.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-[#4A3B2F] leading-relaxed max-w-xl">
                Save the websites you return to inside a calm, warm brown newsprint broadsheet. Every link you add gets its own black-and-white character doodle drawn on soft pastel paper.
              </p>

              {heroError && (
                <div
                  role="alert"
                  className="mt-5 flex items-start gap-2.5 px-3.5 py-2.5 rounded-md bg-[#EBD0CD] border border-[#7A2E26]/30 text-[#5C1D16] text-xs leading-relaxed max-w-md"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{heroError}</span>
                </div>
              )}

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <GoogleAuthButton
                  label="Start your page with Google"
                  loading={heroLoading}
                  onClick={handleHeroGoogleStart}
                />
                <button
                  type="button"
                  onClick={() => onOpenAuthModal('login')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-[#3B2E24] hover:text-[#211812] underline underline-offset-4 decoration-[#211812]/35 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Log in</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="mt-10 pt-5 border-t border-[#211812]/15 grid grid-cols-3 gap-4 text-xs text-[#5B4A3B]">
              <div>
                <div className="font-display text-base font-semibold text-[#211812]">
                  Private Page
                </div>
                <p className="mt-0.5 leading-relaxed">
                  Tied to your Google login
                </p>
              </div>
              <div>
                <div className="font-display text-base font-semibold text-[#211812]">
                  Ink Doodles
                </div>
                <p className="mt-0.5 leading-relaxed">
                  Generated per saved URL
                </p>
              </div>
              <div>
                <div className="font-display text-base font-semibold text-[#211812]">
                  Pastel Paper
                </div>
                <p className="mt-0.5 leading-relaxed">
                  Six calm archival tints
                </p>
              </div>
            </div>
          </div>

          {/* Minimal Broadsheet Graphic Composition */}
          <div className="lg:col-span-6 rounded-md bg-[#EDE2D1]/85 border border-[#211812]/20 p-5 sm:p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-[#5B4A3B] pb-3 border-b border-[#211812]/15">
              <span className="font-medium text-[#211812]">Sample Broadsheet Layout</span>
              <span className="font-mono-tabular">3 sketches</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-5 flex-1">
              {/* Featured sample card */}
              <div className="sm:col-span-2 rounded-md border border-[#48381A]/22 bg-[#EDE0BC] p-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-xs text-[#5B4A3B]">Reading · aeon.co</div>
                  <div className="font-display text-xl font-semibold text-[#211812] mt-1">
                    Aeon Essays
                  </div>
                  <p className="text-xs text-[#4A3B2F] mt-1 line-clamp-2 max-w-xs">
                    Long-form essays on philosophy, science, and modern life.
                  </p>
                </div>
                <div className="w-28 h-28 shrink-0">
                  <img
                    src="/src/assets/images/doodle_reader_owl_1796460878084.jpg"
                    alt="Owl character reading a broadsheet ink sketch"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain ink-sketch-blend"
                  />
                </div>
              </div>

              <div className="rounded-md border border-[#4A2926]/22 bg-[#EAD4D0] p-4 flex flex-col items-center text-center">
                <div className="w-28 h-28">
                  <img
                    src="/src/assets/images/doodle_designer_cat_1796460877445.jpg"
                    alt="Cat with beret arranging paper squares ink sketch"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain ink-sketch-blend"
                  />
                </div>
                <div className="mt-2 text-xs text-[#5B4A3B]">Design · are.na</div>
                <div className="font-display text-base font-semibold text-[#211812]">
                  Are.na
                </div>
              </div>

              <div className="rounded-md border border-[#2A3627]/22 bg-[#D8E1D3] p-4 flex flex-col items-center text-center">
                <div className="w-28 h-28">
                  <img
                    src="/src/assets/images/doodle_music_frog_1796460876932.jpg"
                    alt="Frog wearing headphones by a turntable ink sketch"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain ink-sketch-blend"
                  />
                </div>
                <div className="mt-2 text-xs text-[#5B4A3B]">Culture · nts.live</div>
                <div className="font-display text-base font-semibold text-[#211812]">
                  NTS Radio
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[#211812]/15 flex items-center justify-between text-xs text-[#5B4A3B]">
              <span>Every bookmark generates a fresh character doodle</span>
              <button
                type="button"
                onClick={() => onOpenAuthModal('signup')}
                className="font-medium text-[#211812] hover:underline underline-offset-4 whitespace-nowrap"
              >
                Create yours
              </button>
            </div>
          </div>
        </section>

        {/* Mechanism Section */}
        <section id="how-it-works" className="py-14 border-b border-[#211812]/20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-8">
              <div>
                <h2 className="font-display text-3xl font-bold tracking-tight text-[#211812] [text-wrap:balance]">
                  Built to make returning to your saved web feel effortless.
                </h2>
                <p className="mt-2 text-sm sm:text-base text-[#5B4A3B] max-w-xl leading-relaxed">
                  No cluttered folders or endless link lists. Just a quiet personal broadsheet you enjoy opening every morning.
                </p>
              </div>

              <div className="space-y-6">
                <div className="pt-4 border-t border-[#211812]/15">
                  <h3 className="font-display text-lg font-semibold text-[#211812]">
                    01. Sign in with Google
                  </h3>
                  <p className="mt-1 text-sm text-[#4A3B2F] leading-relaxed">
                    Start in seconds using your existing Google account. Your page is isolated to your profile so you begin with a clean slate.
                  </p>
                </div>

                <div className="pt-4 border-t border-[#211812]/15">
                  <h3 className="font-display text-lg font-semibold text-[#211812]">
                    02. Drop in any link
                  </h3>
                  <p className="mt-1 text-sm text-[#4A3B2F] leading-relaxed">
                    Click Add Bookmark, paste a URL, and pick a pastel paper shade. A black-and-white character sketch is drawn to match the site.
                  </p>
                </div>

                <div className="pt-4 border-t border-[#211812]/15">
                  <h3 className="font-display text-lg font-semibold text-[#211812]">
                    03. Pin what matters today
                  </h3>
                  <p className="mt-1 text-sm text-[#4A3B2F] leading-relaxed">
                    Pin your favorite read to the lead slot, track your most-visited spots, and redraw any character whenever you want a fresh sketch.
                  </p>
                </div>
              </div>
            </div>

            {/* Secondary Minimal Graphics Pair */}
            <div className="lg:col-span-5 grid grid-cols-2 gap-4">
              <div className="rounded-md border border-[#233742]/22 bg-[#D2E0E6] p-5 flex flex-col items-center text-center">
                <div className="w-32 h-32">
                  <img
                    src="/src/assets/images/doodle_coder_fox_1796460877835.jpg"
                    alt="Fox in knit sweater holding wrench ink sketch"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain ink-sketch-blend"
                  />
                </div>
                <span className="mt-3 text-xs text-[#5B4A3B]">Tools · github.com</span>
                <span className="font-display text-base font-semibold text-[#211812]">
                  GitHub
                </span>
              </div>

              <div className="rounded-md border border-[#362A42]/22 bg-[#DFD7E6] p-5 flex flex-col items-center text-center sm:translate-y-6">
                <div className="w-32 h-32">
                  <img
                    src="/src/assets/images/doodle_writer_badger_1796460879115.jpg"
                    alt="Badger dipping a quill pen ink sketch"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain ink-sketch-blend"
                  />
                </div>
                <span className="mt-3 text-xs text-[#5B4A3B]">Reading · substack.com</span>
                <span className="font-display text-base font-semibold text-[#211812]">
                  Substack
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Aesthetic & Pastel Palette Showcase */}
        <section id="aesthetic" className="py-14 border-b border-[#211812]/20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#211812]">
                Warm brown newsprint meets six archival pastels.
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[#5B4A3B] max-w-xl">
                Gentle low-glare paper tones paired with crisp modern typography keep long reading lists easy on the eyes.
              </p>
            </div>
            <span className="text-xs font-mono-tabular text-[#5B4A3B]">
              Bricolage Grotesque · Plus Jakarta Sans
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {PASTEL_KEYS.map((key) => {
              const swatch = PASTEL_PALETTE[key];
              return (
                <div
                  key={key}
                  style={{
                    backgroundColor: swatch.bg,
                    borderColor: swatch.border,
                  }}
                  className="rounded-md border p-4 flex flex-col justify-between min-h-[112px]"
                >
                  <span className="font-mono-tabular text-[11px] text-[#4A3B2F]">
                    {swatch.bg}
                  </span>
                  <span className="font-display text-sm font-semibold text-[#211812]">
                    {swatch.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Quiet FAQ + Final Conversion */}
        <section id="questions" className="pt-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7 space-y-6">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#211812]">
              Common questions
            </h2>

            <div className="divide-y divide-[#211812]/15 border-y border-[#211812]/15">
              <div className="py-4">
                <h3 className="font-display text-base font-semibold text-[#211812]">
                  Do I start with my own clean bookmark page?
                </h3>
                <p className="mt-1 text-sm text-[#4A3B2F] leading-relaxed">
                  Yes. Every Google sign-up creates your own private workspace. You can start adding your own links right away, or optionally load five starter bookmarks to explore.
                </p>
              </div>
              <div className="py-4">
                <h3 className="font-display text-base font-semibold text-[#211812]">
                  How are the character sketch doodles created?
                </h3>
                <p className="mt-1 text-sm text-[#4A3B2F] leading-relaxed">
                  Whenever you save a website URL, a custom black-and-white outlined ink character sketch is drawn specifically for that site—and you can redraw it anytime.
                </p>
              </div>
              <div className="py-4">
                <h3 className="font-display text-base font-semibold text-[#211812]">
                  Can I organize sites and export my list?
                </h3>
                <p className="mt-1 text-sm text-[#4A3B2F] leading-relaxed">
                  Yes. Filter across Reading, Design, Tools, and Culture sections, pin a daily favorite to the top, search instantly, and export a JSON copy whenever you like.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-md bg-[#EDE2D1] border border-[#211812]/20 p-6 sm:p-8">
            <h3 className="font-display text-2xl font-semibold text-[#211812] [text-wrap:balance]">
              Ready to press your own morning edition?
            </h3>
            <p className="mt-2 text-sm text-[#5B4A3B] leading-relaxed">
              Sign up or log in with Google to open your personal broadsheet and sketch your first bookmark.
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <GoogleAuthButton
                label="Sign up with Google"
                onClick={() => onOpenAuthModal('signup')}
                className="w-full"
              />
              <button
                type="button"
                onClick={() => onOpenAuthModal('login')}
                className="w-full px-4 py-2.5 rounded-md border border-[#211812]/25 text-sm font-medium text-[#211812] hover:bg-[#E4D7C3] transition-colors"
              >
                Log in to existing account
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#211812]/18 bg-[#E4D7C3]">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[#5B4A3B]">
          <span>Broadsheet Marks · Personal Newsprint Bookmarks</span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => onOpenAuthModal('signup')}
              className="hover:text-[#211812] transition-colors"
            >
              Sign Up
            </button>
            <button
              type="button"
              onClick={() => onOpenAuthModal('login')}
              className="hover:text-[#211812] transition-colors"
            >
              Log In
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
