import { useEffect, useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertCircle,
  BookOpen,
  Download,
  LogOut,
  Pin,
  Plus,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { AuthModal, AuthModalMode } from './components/AuthModal';
import { BookmarkCard } from './components/BookmarkCard';
import { BookmarkModal } from './components/BookmarkModal';
import { LandingPage } from './components/LandingPage';
import { STARTER_BOOKMARKS } from './data/starterBookmarks';
import { getFreshIdToken, signOutUser, subscribeToAuth } from './lib/auth';
import {
  createBookmarkInFirestore,
  deleteBookmarkInFirestore,
  ensureUserProfile,
  recordBookmarkVisitInFirestore,
  seedStarterBookmarksInFirestore,
  subscribeUserBookmarks,
  updateBookmarkInFirestore,
} from './lib/firestoreBookmarks';
import {
  BookmarkCategory,
  BookmarkItem,
  CATEGORIES,
  PASTEL_KEYS,
  PastelKey,
} from './types/bookmark';

type SortOption = 'recent' | 'visits' | 'title';
type FilterSection = 'All' | BookmarkCategory;

const NAV_SECTIONS: FilterSection[] = ['All', ...CATEGORIES];

function formatUserFacingFirestoreError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('Quota exceeded')) {
    return 'Firestore daily free-tier quota exceeded. Quota resets at midnight Pacific.';
  }
  if (raw.includes('Missing or insufficient permissions')) {
    return 'Permission denied while syncing with Firebase. Please sign out and sign back in with your verified Google account.';
  }
  return 'Unable to sync with Firebase right now. Please try again.';
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileReadyUid, setProfileReadyUid] = useState<string | null>(null);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>('signup');

  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [bookmarksLoading, setBookmarksLoading] = useState(false);

  const [activeSection, setActiveSection] = useState<FilterSection>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('recent');
  const [pinnedOnly, setPinnedOnly] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBookmark, setEditingBookmark] = useState<BookmarkItem | null>(null);
  const [redrawingId, setRedrawingId] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const unsubscribe = subscribeToAuth((firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setProfileReadyUid(null);
        setBookmarks([]);
        setBookmarksLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  const uid = user?.uid ?? null;

  useEffect(() => {
    if (!authReady || !user || !uid) return;

    let cancelled = false;
    setBookmarksLoading(true);
    setBannerError(null);

    (async () => {
      try {
        await ensureUserProfile(user);
        if (!cancelled) {
          setProfileReadyUid(uid);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setBannerError(formatUserFacingFirestoreError(err));
          setBookmarksLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authReady, user, uid]);

  useEffect(() => {
    if (!authReady || !uid || profileReadyUid !== uid) return;

    setBookmarksLoading(true);
    const unsubscribe = subscribeUserBookmarks(
      uid,
      (items) => {
        setBookmarks(items);
        setBookmarksLoading(false);
      },
      (err) => {
        setBannerError(formatUserFacingFirestoreError(err));
        setBookmarksLoading(false);
      }
    );

    return unsubscribe;
  }, [authReady, uid, profileReadyUid]);

  useEffect(() => {
    if (!user) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;

      if (e.key === '/' && !isTyping && !modalOpen) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (
        (e.key === 'n' || e.key === 'N') &&
        !isTyping &&
        !modalOpen &&
        !e.metaKey &&
        !e.ctrlKey
      ) {
        e.preventDefault();
        setEditingBookmark(null);
        setModalOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [user, modalOpen]);

  const nextDefaultPastel: PastelKey = useMemo(() => {
    return PASTEL_KEYS[bookmarks.length % PASTEL_KEYS.length];
  }, [bookmarks.length]);

  const filteredBookmarks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = bookmarks.filter((item) => {
      if (activeSection !== 'All' && item.category !== activeSection) return false;
      if (pinnedOnly && !item.pinned) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.domain.toLowerCase().includes(q) ||
        item.note.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      if (sortBy === 'visits') return b.visits - a.visits;
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [bookmarks, activeSection, searchQuery, sortBy, pinnedOnly]);

  const leadBookmark = useMemo(() => {
    if (filteredBookmarks.length === 0) return null;
    if (filteredBookmarks[0].pinned) return filteredBookmarks[0];
    if (activeSection === 'All' && !searchQuery.trim() && !pinnedOnly) {
      return filteredBookmarks[0];
    }
    return null;
  }, [filteredBookmarks, activeSection, searchQuery, pinnedOnly]);

  const gridBookmarks = useMemo(() => {
    if (!leadBookmark) return filteredBookmarks;
    return filteredBookmarks.filter((b) => b.id !== leadBookmark.id);
  }, [filteredBookmarks, leadBookmark]);

  const totalVisits = useMemo(
    () => bookmarks.reduce((sum, b) => sum + b.visits, 0),
    [bookmarks]
  );

  const pinnedCount = useMemo(
    () => bookmarks.filter((b) => b.pinned).length,
    [bookmarks]
  );

  const formattedDate = useMemo(() => {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date());
  }, []);

  const firstName = useMemo(() => {
    if (!user) return '';
    if (user.displayName) return user.displayName.split(' ')[0];
    if (user.email) return user.email.split('@')[0];
    return 'Reader';
  }, [user]);

  const handleOpenAdd = () => {
    setBannerError(null);
    setEditingBookmark(null);
    setModalOpen(true);
  };

  const handleSaveNew = async (newItem: BookmarkItem) => {
    if (!uid) return;
    setBannerError(null);
    try {
      await createBookmarkInFirestore(uid, newItem);
    } catch (err: unknown) {
      setBannerError(formatUserFacingFirestoreError(err));
    }
  };

  const handleSaveEdit = async (updated: BookmarkItem) => {
    if (!uid) return;
    setBannerError(null);
    try {
      await updateBookmarkInFirestore(uid, updated);
    } catch (err: unknown) {
      setBannerError(formatUserFacingFirestoreError(err));
    }
  };

  const handleVisit = async (id: string) => {
    if (!uid) return;
    try {
      await recordBookmarkVisitInFirestore(uid, id);
    } catch (err: unknown) {
      setBannerError(formatUserFacingFirestoreError(err));
    }
  };

  const handleTogglePin = async (id: string) => {
    if (!uid) return;
    const target = bookmarks.find((item) => item.id === id);
    if (!target) return;
    setBannerError(null);
    try {
      await updateBookmarkInFirestore(uid, {
        ...target,
        pinned: !target.pinned,
      });
    } catch (err: unknown) {
      setBannerError(formatUserFacingFirestoreError(err));
    }
  };

  const handleDelete = async (id: string) => {
    if (!uid) return;
    setBannerError(null);
    try {
      await deleteBookmarkInFirestore(uid, id);
    } catch (err: unknown) {
      setBannerError(formatUserFacingFirestoreError(err));
    }
  };

  const handleRedraw = async (bookmark: BookmarkItem) => {
    if (!uid) return;
    setBannerError(null);
    setRedrawingId(bookmark.id);
    try {
      const idToken = await getFreshIdToken();
      if (!idToken) {
        throw new Error('Your session expired. Please sign in again.');
      }

      const response = await fetch('/api/bookmarks/sketch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          url: bookmark.url,
          title: bookmark.title,
          note: bookmark.note,
          category: bookmark.category,
          variationHint: `Create a fresh, different character species or playful pose than before (attempt ${Date.now() % 1000}).`,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Could not redraw character sketch.');
      }

      await updateBookmarkInFirestore(uid, {
        ...bookmark,
        imageUrl: undefined,
        sketch: data.sketch,
      });
    } catch (err: unknown) {
      setBannerError(
        err instanceof Error
          ? err.message
          : 'Unable to generate a new character sketch right now.'
      );
    } finally {
      setRedrawingId(null);
    }
  };

  const handleExportJson = () => {
    const payload = JSON.stringify(bookmarks, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `broadsheet-marks-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleLoadStarters = async () => {
    if (!uid) return;
    setBannerError(null);
    try {
      await seedStarterBookmarksInFirestore(uid, STARTER_BOOKMARKS);
      setActiveSection('All');
      setSearchQuery('');
      setPinnedOnly(false);
    } catch (err: unknown) {
      setBannerError(formatUserFacingFirestoreError(err));
    }
  };

  const handleSignOut = async () => {
    setBannerError(null);
    setActiveSection('All');
    setSearchQuery('');
    setPinnedOnly(false);
    await signOutUser();
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="font-display text-xl font-bold text-[#211812]">
            Broadsheet Marks
          </div>
          <p className="text-sm text-[#5B4A3B]">Opening press...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <LandingPage
          onOpenAuthModal={(mode) => {
            setAuthModalMode(mode);
            setAuthModalOpen(true);
          }}
        />
        <AuthModal
          isOpen={authModalOpen}
          initialMode={authModalMode}
          onClose={() => setAuthModalOpen(false)}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Zone-disciplined Top Bar: [Brand Wordmark] — [5 Single-Line Links] — [1 Primary Action] */}
      <header className="border-b border-[#211812]/20 bg-[#E4D7C3]/95 backdrop-blur-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveSection('All');
              setSearchQuery('');
              setPinnedOnly(false);
            }}
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#211812] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#211812]"
          >
            Broadsheet Marks
          </a>

          <nav
            aria-label="Bookmark sections"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5B4A3B]"
          >
            {NAV_SECTIONS.map((section) => {
              const active = activeSection === section;
              return (
                <button
                  key={section}
                  type="button"
                  onClick={() => setActiveSection(section)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#211812] ${
                    active
                      ? 'text-[#211812] border-[#211812]'
                      : 'border-transparent hover:text-[#211812] hover:border-[#211812]/35'
                  }`}
                >
                  {section}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleOpenAdd}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#211812] text-[#F3EAD9] text-sm font-medium hover:bg-[#3A2B21] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#211812]"
            >
              <Plus className="w-4 h-4" />
              <span>Add Bookmark</span>
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 pt-6 pb-16">
        {/* Broadsheet Masthead */}
        <section className="mb-8">
          <div className="flex flex-wrap items-center justify-between gap-3 py-2 border-y border-[#211812]/20 text-xs text-[#5B4A3B]">
            <div className="flex flex-wrap items-center gap-2">
              <span>{formattedDate}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {bookmarks.length} {bookmarks.length === 1 ? 'site' : 'sites'} saved
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">{pinnedCount} pinned</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">{totalVisits} visits</span>
            </div>

            <div className="flex items-center gap-3">
              <span className="truncate max-w-[200px]">
                {user.displayName || user.email}
              </span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1 font-medium text-[#211812] hover:underline underline-offset-4 whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign out</span>
              </button>
            </div>
          </div>

          <div className="py-6 sm:py-7 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#211812] leading-[1.06] [text-wrap:balance]">
                {firstName}&rsquo;s Daily Folio
              </h1>
              <p className="mt-2.5 text-sm sm:text-base text-[#5B4A3B] max-w-xl leading-relaxed">
                Your personal brown-paper archive of favorite sites, paired with custom black-and-white character ink sketches.
              </p>
            </div>

            {/* Workspace Controls Toolbar */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 w-full lg:w-auto">
              <div className="relative flex-1 sm:w-60">
                <Search className="w-4 h-4 text-[#6B5847] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search sites or notes..."
                  aria-label="Search bookmarks"
                  className="w-full pl-9 pr-3 py-2 rounded-md bg-[#EDE2D1] border border-[#211812]/20 text-sm text-[#211812] placeholder:text-[#786554] focus:outline-none focus:border-[#211812] transition-colors"
                />
              </div>

              <button
                type="button"
                onClick={() => setPinnedOnly((p) => !p)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#211812] ${
                  pinnedOnly
                    ? 'bg-[#211812] text-[#F3EAD9] border-[#211812]'
                    : 'bg-[#EDE2D1] text-[#3B2E24] border-[#211812]/20 hover:border-[#211812]/40'
                }`}
              >
                <Pin className={`w-3.5 h-3.5 ${pinnedOnly ? 'fill-current' : ''}`} />
                <span>Pinned</span>
              </button>

              <select
                aria-label="Sort bookmarks"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="px-3 py-2 rounded-md bg-[#EDE2D1] border border-[#211812]/20 text-xs font-medium text-[#3B2E24] focus:outline-none focus:border-[#211812] transition-colors shrink-0"
              >
                <option value="recent">Recent</option>
                <option value="visits">Most Visited</option>
                <option value="title">Title A–Z</option>
              </select>
            </div>
          </div>

          {/* Mobile Section Filter Strip */}
          <div className="flex md:hidden items-center gap-4 overflow-x-auto pb-2 mb-1 text-sm font-medium text-[#5B4A3B]">
            {NAV_SECTIONS.map((section) => {
              const active = activeSection === section;
              return (
                <button
                  key={section}
                  type="button"
                  onClick={() => setActiveSection(section)}
                  className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    active
                      ? 'text-[#211812] border-[#211812]'
                      : 'border-transparent hover:text-[#211812]'
                  }`}
                >
                  {section}
                </button>
              );
            })}
          </div>

          <div className="broadsheet-double-rule" aria-hidden="true" />
        </section>

        {bannerError && (
          <div
            role="alert"
            className="mb-6 flex items-center justify-between gap-3 px-4 py-3 rounded-md bg-[#EBD0CD] border border-[#7A2E26]/30 text-[#5C1D16] text-sm"
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{bannerError}</span>
            </div>
            <button
              type="button"
              onClick={() => setBannerError(null)}
              aria-label="Dismiss error"
              className="p-1 rounded hover:bg-[#5C1D16]/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Broadsheet Content */}
        {bookmarksLoading ? (
          <section className="py-16 text-center max-w-md mx-auto">
            <p className="text-sm text-[#5B4A3B]">Syncing your personal broadsheet...</p>
          </section>
        ) : filteredBookmarks.length === 0 ? (
          <section className="py-16 text-center max-w-lg mx-auto">
            <div className="w-24 h-24 mx-auto mb-5 rounded-md bg-[#EDE0BC] border border-[#211812]/20 p-2">
              <img
                src="/src/assets/images/doodle_writer_badger_1796460879115.jpg"
                alt="Badger sketching at a desk"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain ink-sketch-blend"
              />
            </div>
            <h2 className="font-display text-2xl font-semibold text-[#211812]">
              {bookmarks.length === 0
                ? 'Your personal page is ready'
                : 'No matching dispatches'}
            </h2>
            <p className="mt-2 text-sm text-[#5B4A3B] leading-relaxed">
              {bookmarks.length === 0
                ? 'Add your first website URL to draw a custom black-and-white character doodle, or load five curated starter bookmarks to explore.'
                : 'Try clearing your search or switching back to all newspaper sections.'}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {bookmarks.length === 0 ? (
                <>
                  <button
                    type="button"
                    onClick={handleOpenAdd}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#211812] text-[#F3EAD9] text-sm font-medium hover:bg-[#3A2B21] transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add First Bookmark</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleLoadStarters}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-[#211812]/25 text-sm font-medium text-[#211812] hover:bg-[#EDE2D1] transition-colors whitespace-nowrap"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>Load 5 Starter Examples</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setActiveSection('All');
                    setSearchQuery('');
                    setPinnedOnly(false);
                  }}
                  className="px-4 py-2 rounded-md bg-[#211812] text-[#F3EAD9] text-sm font-medium hover:bg-[#3A2B21] transition-colors"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </section>
        ) : (
          <div className="space-y-8">
            {leadBookmark && (
              <BookmarkCard
                bookmark={leadBookmark}
                variant="lead"
                isRedrawing={redrawingId === leadBookmark.id}
                onVisit={handleVisit}
                onTogglePin={handleTogglePin}
                onEdit={(item) => {
                  setEditingBookmark(item);
                  setModalOpen(true);
                }}
                onRedraw={handleRedraw}
                onDelete={handleDelete}
              />
            )}

            {gridBookmarks.length > 0 && (
              <section
                aria-label="Saved bookmarks grid"
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
              >
                {gridBookmarks.map((item) => (
                  <BookmarkCard
                    key={item.id}
                    bookmark={item}
                    variant="column"
                    isRedrawing={redrawingId === item.id}
                    onVisit={handleVisit}
                    onTogglePin={handleTogglePin}
                    onEdit={(bm) => {
                      setEditingBookmark(bm);
                      setModalOpen(true);
                    }}
                    onRedraw={handleRedraw}
                    onDelete={handleDelete}
                  />
                ))}
              </section>
            )}
          </div>
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#211812]/18 bg-[#E4D7C3]">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[#5B4A3B]">
          <span>
            Broadsheet Marks · Press{' '}
            <kbd className="font-mono px-1.5 py-0.5 rounded bg-[#EDE2D1] border border-[#211812]/20 text-[#211812]">
              N
            </kbd>{' '}
            to add or{' '}
            <kbd className="font-mono px-1.5 py-0.5 rounded bg-[#EDE2D1] border border-[#211812]/20 text-[#211812]">
              /
            </kbd>{' '}
            to search
          </span>
          <div className="flex items-center gap-4">
            {bookmarks.length > 0 && (
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 hover:text-[#211812] transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export JSON</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleLoadStarters}
              className="inline-flex items-center gap-1.5 hover:text-[#211812] transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Load Starter Edition</span>
            </button>
          </div>
        </div>
      </footer>

      <BookmarkModal
        isOpen={modalOpen}
        editingBookmark={editingBookmark}
        defaultPastel={nextDefaultPastel}
        onClose={() => setModalOpen(false)}
        onSaveNew={handleSaveNew}
        onSaveEdit={handleSaveEdit}
      />
    </div>
  );
}
