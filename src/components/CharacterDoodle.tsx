import { useState } from 'react';
import { Feather } from 'lucide-react';
import { CharacterSketchData } from '../types/bookmark';

interface CharacterDoodleProps {
  title: string;
  imageUrl?: string;
  sketch?: CharacterSketchData;
  className?: string;
}

export function CharacterDoodle({
  title,
  imageUrl,
  sketch,
  className = '',
}: CharacterDoodleProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (sketch && (sketch.paths.length > 0 || sketch.circles.length > 0)) {
    return (
      <svg
        viewBox="0 0 240 240"
        role="img"
        aria-label={sketch.characterLabel || `Character sketch doodle for ${title}`}
        className={`w-full h-full select-none ${className}`}
      >
        <g
          stroke="#1C140F"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {sketch.paths.map((p, idx) => (
            <path
              key={`p-${idx}`}
              d={p.d}
              strokeWidth={p.strokeWidth ?? 2.3}
              fill={p.fill === 'ink' ? '#1C140F' : 'none'}
            />
          ))}
          {sketch.circles.map((c, idx) => (
            <circle
              key={`c-${idx}`}
              cx={c.cx}
              cy={c.cy}
              r={c.r}
              strokeWidth={c.strokeWidth ?? 2.0}
              fill={c.fill === 'ink' ? '#1C140F' : 'none'}
            />
          ))}
        </g>
      </svg>
    );
  }

  if (imageUrl && !imgFailed) {
    return (
      <img
        src={imageUrl}
        alt={`Black and white ink character sketch doodle for ${title}`}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`w-full h-full object-contain ink-sketch-blend select-none ${className}`}
      />
    );
  }

  return (
    <div
      className={`w-full h-full flex flex-col items-center justify-center gap-2 text-[#211812]/70 p-6 ${className}`}
      aria-label={`Sketch placeholder for ${title}`}
    >
      <Feather className="w-8 h-8 stroke-[1.5]" />
      <span className="font-display text-sm font-medium text-center line-clamp-2">
        {title}
      </span>
    </div>
  );
}
