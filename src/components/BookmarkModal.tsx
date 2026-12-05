import { FormEvent, useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, Feather, X } from 'lucide-react';
import { getFreshIdToken } from '../lib/auth';
import {
  BookmarkCategory,
  BookmarkItem,
  CATEGORIES,
  PASTEL_KEYS,
  PASTEL_PALETTE,
  PastelKey,
} from '../types/bookmark';

interface BookmarkModalProps {
  isOpen: boolean;
  editingBookmark: BookmarkItem | null;
  defaultPastel: PastelKey;
  onClose: () => void;
  onSaveNew: (bookmark: BookmarkItem) => void;
  onSaveEdit: (bookmark: BookmarkItem) => void;
}

export function BookmarkModal({
  isOpen,
  editingBookmark,
  defaultPastel,
  onClose,
  onSaveNew,
  onSaveEdit,
}: BookmarkModalProps) {
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [category, setCategory] = useState<BookmarkCategory | 'auto'>('auto');
  const [pastel, setPastel] = useState<PastelKey>(defaultPastel);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const urlInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingBookmark) {
      setUrl(editingBookmark.url);
      setTitle(editingBookmark.title);
      setNote(editingBookmark.note);
      setCategory(editingBookmark.category);
      setPastel(editingBookmark.pastel);
    } else {
      setUrl('');
      setTitle('');
      setNote('');
      setCategory('auto');
      setPastel(defaultPastel);
    }
    const timer = window.setTimeout(() => {
      urlInputRef.current?.focus();
    }, 40);
    return () => window.clearTimeout(timer);
  }, [isOpen, editingBookmark, defaultPastel]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedUrl = url.trim();
    if (!trimmedUrl) {
      setError('Please enter a website URL to save.');
      return;
    }

    if (editingBookmark) {
      const candidate = /^https?:\/\//i.test(trimmedUrl)
        ? trimmedUrl
        : `https://${trimmedUrl}`;
      let parsedDomain = editingBookmark.domain;
      let validUrl = candidate;
      try {
        const parsed = new URL(candidate);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          setError('URL must begin with http:// or https://.');
          return;
        }
        parsedDomain = parsed.hostname.replace(/^www\./i, '');
        validUrl = parsed.toString();
      } catch {
        setError('Please enter a valid website URL.');
        return;
      }

      onSaveEdit({
        ...editingBookmark,
        url: validUrl,
        domain: parsedDomain,
        title: title.trim() || parsedDomain,
        note: note.trim() || editingBookmark.note,
        category: category === 'auto' ? editingBookmark.category : category,
        pastel,
      });
      onClose();
      return;
    }

    setIsSubmitting(true);
    try {
      const idToken = await getFreshIdToken();
      if (!idToken) {
        throw new Error('Your session expired. Please sign in with Google again.');
      }

      const response = await fetch('/api/bookmarks/sketch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          url: trimmedUrl,
          title: title.trim(),
          note: note.trim(),
          category: category === 'auto' ? undefined : category,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Could not generate character sketch for this bookmark.');
      }

      const newBookmark: BookmarkItem = {
        id: `bm-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        url: data.url,
        domain: data.domain,
        title: data.title,
        note: data.note,
        category: data.category,
        pastel,
        pinned: false,
        visits: 0,
        createdAt: new Date().toISOString(),
        sketch: data.sketch,
      };

      onSaveNew(newBookmark);
      onClose();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reach the sketch studio. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1B130D]/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bookmark-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-lg bg-[#F3EAD9] text-[#211812] border border-[#211812]/25 shadow-[0_24px_60px_rgba(24,16,10,0.32)] overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#211812]/15">
          <div>
            <h2
              id="bookmark-modal-title"
              className="font-display text-xl font-semibold tracking-tight text-[#211812]"
            >
              {editingBookmark ? 'Edit Bookmark' : 'Add Bookmark'}
            </h2>
            <p className="text-xs text-[#6B5847] mt-0.5">
              {editingBookmark
                ? 'Update site details or switch its pastel broadsheet tint.'
                : 'Save a website and sketch a bespoke black-and-white character doodle.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close modal"
            className="w-9 h-9 inline-flex items-center justify-center rounded-md text-[#5B4A3B] hover:text-[#211812] hover:bg-[#211812]/8 transition-colors disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#211812]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-md bg-[#EBD0CD] border border-[#7A2E26]/30 text-[#5C1D16] text-xs leading-relaxed"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="bookmark-url"
              className="block text-xs font-semibold text-[#3B2E24] mb-1.5"
            >
              Website URL
            </label>
            <input
              ref={urlInputRef}
              id="bookmark-url"
              type="text"
              inputMode="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com"
              disabled={isSubmitting}
              className="w-full px-3.5 py-2.5 rounded-md bg-[#FAF4E8] border border-[#211812]/20 text-sm font-mono text-[#211812] placeholder:text-[#8E7C6B] focus:outline-none focus:border-[#211812] transition-colors"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="bookmark-title"
                className="block text-xs font-semibold text-[#3B2E24] mb-1.5"
              >
                Site Title <span className="font-normal text-[#786554]">(Optional)</span>
              </label>
              <input
                id="bookmark-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Auto-named from URL"
                disabled={isSubmitting}
                maxLength={80}
                className="w-full px-3.5 py-2.5 rounded-md bg-[#FAF4E8] border border-[#211812]/20 text-sm text-[#211812] placeholder:text-[#8E7C6B] focus:outline-none focus:border-[#211812] transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="bookmark-category"
                className="block text-xs font-semibold text-[#3B2E24] mb-1.5"
              >
                Newspaper Section
              </label>
              <select
                id="bookmark-category"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as BookmarkCategory | 'auto')
                }
                disabled={isSubmitting}
                className="w-full px-3.5 py-2.5 rounded-md bg-[#FAF4E8] border border-[#211812]/20 text-sm text-[#211812] focus:outline-none focus:border-[#211812] transition-colors"
              >
                {!editingBookmark && <option value="auto">Auto-classify</option>}
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="bookmark-note"
              className="block text-xs font-semibold text-[#3B2E24] mb-1.5"
            >
              Short Note <span className="font-normal text-[#786554]">(Optional)</span>
            </label>
            <textarea
              id="bookmark-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Why you saved this site, or leave blank for a concise summary..."
              disabled={isSubmitting}
              maxLength={180}
              className="w-full px-3.5 py-2.5 rounded-md bg-[#FAF4E8] border border-[#211812]/20 text-sm text-[#211812] placeholder:text-[#8E7C6B] focus:outline-none focus:border-[#211812] transition-colors resize-none"
            />
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#3B2E24] mb-2">
              Pastel Paper Tint
            </span>
            <div className="grid grid-cols-6 gap-2.5">
              {PASTEL_KEYS.map((key) => {
                const swatch = PASTEL_PALETTE[key];
                const selected = pastel === key;
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setPastel(key)}
                    aria-label={swatch.label}
                    title={swatch.label}
                    style={{ backgroundColor: swatch.bg }}
                    className={`h-10 rounded-md border flex items-center justify-center transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#211812] ${
                      selected
                        ? 'border-[#211812] ring-2 ring-[#211812]/35 scale-[1.03]'
                        : 'border-[#211812]/20 hover:scale-[1.02]'
                    }`}
                  >
                    {selected && <Check className="w-4 h-4 text-[#211812]" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#211812]/12">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-sm font-medium text-[#5B4A3B] hover:text-[#211812] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium rounded-md bg-[#211812] text-[#F3EAD9] hover:bg-[#3A2B21] transition-colors disabled:opacity-70 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#211812]"
            >
              {isSubmitting ? (
                <>
                  <Feather className="w-4 h-4 animate-pulse" />
                  <span>Sketching Doodle...</span>
                </>
              ) : editingBookmark ? (
                <span>Save Changes</span>
              ) : (
                <span>Save &amp; Sketch</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
