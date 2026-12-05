import { ArrowUpRight, Pencil, Pin, RefreshCw, Trash2 } from 'lucide-react';
import { BookmarkItem, PASTEL_PALETTE } from '../types/bookmark';
import { CharacterDoodle } from './CharacterDoodle';

interface BookmarkCardProps {
  bookmark: BookmarkItem;
  variant?: 'lead' | 'column';
  isRedrawing?: boolean;
  onVisit: (id: string) => void;
  onTogglePin: (id: string) => void;
  onEdit: (bookmark: BookmarkItem) => void;
  onRedraw: (bookmark: BookmarkItem) => void;
  onDelete: (id: string) => void;
}

export function BookmarkCard({
  bookmark,
  variant = 'column',
  isRedrawing = false,
  onVisit,
  onTogglePin,
  onEdit,
  onRedraw,
  onDelete,
}: BookmarkCardProps) {
  const swatch = PASTEL_PALETTE[bookmark.pastel] ?? PASTEL_PALETTE.sage;

  if (variant === 'lead') {
    return (
      <article className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch pb-8 border-b border-[#211812]/20">
        <div className="lg:col-span-7 flex flex-col justify-between py-1">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#5B4A3B] mb-3">
              <span className="font-semibold text-[#211812]">Lead Dispatch</span>
              <span aria-hidden="true">·</span>
              <span>{bookmark.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">{bookmark.domain}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {bookmark.visits} {bookmark.visits === 1 ? 'visit' : 'visits'}
              </span>
            </div>

            <a
              href={bookmark.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onVisit(bookmark.id)}
              className="group inline-block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#211812]"
            >
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#211812] leading-[1.12] [text-wrap:balance] group-hover:underline decoration-[#211812]/45 underline-offset-4">
                {bookmark.title}
              </h2>
            </a>

            <p className="mt-4 text-base text-[#4A3B2F] leading-relaxed max-w-xl">
              {bookmark.note}
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-[#211812]/12 flex flex-wrap items-center justify-between gap-4">
            <a
              href={bookmark.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onVisit(bookmark.id)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#211812] text-[#F3EAD9] text-sm font-medium hover:bg-[#3A2B21] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#211812]"
            >
              <span>Open Site</span>
              <ArrowUpRight className="w-4 h-4" />
            </a>

            <div className="flex items-center gap-1 text-xs text-[#5B4A3B]">
              <button
                type="button"
                onClick={() => onTogglePin(bookmark.id)}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-md hover:bg-[#211812]/8 hover:text-[#211812] transition-colors whitespace-nowrap"
                title={bookmark.pinned ? 'Unpin from Lead Dispatch' : 'Pin as Lead Dispatch'}
              >
                <Pin className={`w-3.5 h-3.5 ${bookmark.pinned ? 'fill-current text-[#211812]' : ''}`} />
                <span>{bookmark.pinned ? 'Pinned' : 'Pin'}</span>
              </button>
              <button
                type="button"
                onClick={() => onRedraw(bookmark)}
                disabled={isRedrawing}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-md hover:bg-[#211812]/8 hover:text-[#211812] transition-colors disabled:opacity-50 whitespace-nowrap"
                title="Generate a fresh character sketch doodle"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRedrawing ? 'animate-spin' : ''}`} />
                <span>{isRedrawing ? 'Sketching...' : 'Redraw'}</span>
              </button>
              <button
                type="button"
                onClick={() => onEdit(bookmark)}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-md hover:bg-[#211812]/8 hover:text-[#211812] transition-colors whitespace-nowrap"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => onDelete(bookmark.id)}
                aria-label={`Delete ${bookmark.title}`}
                className="inline-flex items-center justify-center w-8 h-8 rounded-md hover:bg-[#7A2E26]/12 hover:text-[#7A2E26] transition-colors"
                title="Delete bookmark"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        <a
          href={bookmark.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onVisit(bookmark.id)}
          style={{
            backgroundColor: swatch.bg,
            borderColor: swatch.border,
          }}
          className="lg:col-span-5 relative rounded-md border p-6 sm:p-8 flex items-center justify-center min-h-[260px] lg:h-full transition-colors duration-200 group overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#211812]"
        >
          <div className="w-full max-w-[250px] aspect-square transition-transform duration-200 group-hover:scale-[1.03]">
            <CharacterDoodle
              title={bookmark.title}
              imageUrl={bookmark.imageUrl}
              sketch={bookmark.sketch}
            />
          </div>
        </a>
      </article>
    );
  }

  return (
    <article className="flex flex-col justify-between p-5 rounded-md bg-[#EDE2D1]/80 border border-[#211812]/16 transition-colors duration-150 hover:border-[#211812]/30">
      <div>
        <a
          href={bookmark.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onVisit(bookmark.id)}
          style={{
            backgroundColor: swatch.bg,
            borderColor: swatch.border,
          }}
          className="block rounded-md border aspect-[4/3] p-5 flex items-center justify-center overflow-hidden group transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#211812]"
        >
          <div className="w-full h-full max-w-[195px] max-h-[195px] transition-transform duration-200 group-hover:scale-[1.04]">
            <CharacterDoodle
              title={bookmark.title}
              imageUrl={bookmark.imageUrl}
              sketch={bookmark.sketch}
            />
          </div>
        </a>

        <div className="mt-4 flex items-center gap-2 text-xs text-[#6B5847] truncate">
          <span>{bookmark.category}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular truncate">{bookmark.domain}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular shrink-0">{bookmark.visits}</span>
        </div>

        <a
          href={bookmark.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onVisit(bookmark.id)}
          className="group mt-1.5 inline-flex items-baseline gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#211812]"
        >
          <h3 className="font-display text-xl font-semibold tracking-tight text-[#211812] leading-snug group-hover:underline decoration-[#211812]/45 underline-offset-4">
            {bookmark.title}
          </h3>
          <ArrowUpRight className="w-3.5 h-3.5 text-[#6B5847] shrink-0 opacity-75 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </a>

        <p className="mt-2 text-sm text-[#4A3B2F] leading-relaxed line-clamp-2">
          {bookmark.note}
        </p>
      </div>

      <div className="mt-5 pt-3 border-t border-[#211812]/12 flex items-center justify-between gap-2 text-xs text-[#5B4A3B]">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onTogglePin(bookmark.id)}
            className={`inline-flex items-center gap-1 px-2 py-1.5 rounded hover:bg-[#211812]/8 transition-colors whitespace-nowrap ${
              bookmark.pinned ? 'text-[#211812] font-medium' : ''
            }`}
            title={bookmark.pinned ? 'Unpin from front page' : 'Pin to front page'}
          >
            <Pin className={`w-3.5 h-3.5 ${bookmark.pinned ? 'fill-current' : ''}`} />
            <span>{bookmark.pinned ? 'Pinned' : 'Pin'}</span>
          </button>
          <button
            type="button"
            onClick={() => onRedraw(bookmark)}
            disabled={isRedrawing}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded hover:bg-[#211812]/8 hover:text-[#211812] transition-colors disabled:opacity-50 whitespace-nowrap"
            title="Draw a new black-and-white character sketch"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRedrawing ? 'animate-spin' : ''}`} />
            <span>{isRedrawing ? 'Sketching' : 'Redraw'}</span>
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onEdit(bookmark)}
            aria-label={`Edit ${bookmark.title}`}
            className="inline-flex items-center justify-center w-8 h-8 rounded hover:bg-[#211812]/8 hover:text-[#211812] transition-colors"
            title="Edit bookmark"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(bookmark.id)}
            aria-label={`Delete ${bookmark.title}`}
            className="inline-flex items-center justify-center w-8 h-8 rounded hover:bg-[#7A2E26]/12 hover:text-[#7A2E26] transition-colors"
            title="Delete bookmark"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}
