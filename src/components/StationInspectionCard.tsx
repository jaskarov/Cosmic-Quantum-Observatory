import { ArrowUpRight, Globe, X } from 'lucide-react';
import type { Language, ProjectStation } from '../data/stations';
import type { TranslationBundle } from '../data/i18n';
import { observatoryAudio } from '../audio/ambientAudio';

interface StationInspectionCardProps {
  station: ProjectStation;
  language: Language;
  t: TranslationBundle;
  onClose: () => void;
  onOpenLiveWorld: () => void;
}

export function StationInspectionCard({
  station,
  language,
  t,
  onClose,
  onOpenLiveWorld,
}: StationInspectionCardProps) {
  const localized = station.copy[language];

  return (
    <aside
      aria-label={localized.title}
      data-testid="station-inspection-card"
      className="fixed right-3 top-16 z-20 flex max-h-[calc(100vh-14.5rem)] w-[min(410px,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#090c12]/92 shadow-2xl sm:right-6 sm:top-20"
    >
      {/* Top hairline accent bar (full width, ultra-subtle 2px) */}
      <div
        className="h-0.5 w-full shrink-0"
        style={{ backgroundColor: station.accentHex }}
        aria-hidden="true"
      />

      <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-5 sm:p-6">
        {/* Header with unboxed metadata kicker */}
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span
                className="font-mono-tabular font-medium"
                style={{ color: station.accentHex }}
              >
                {station.indexLabel}
              </span>
              {station.handle && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular text-slate-300">{station.handle}</span>
                </>
              )}
            </div>
            <h2 className="font-display text-xl font-semibold tracking-tight text-slate-50 sm:text-2xl">
              {localized.title}
            </h2>
            <p className="text-xs font-medium text-slate-300">{localized.subtitle}</p>
          </div>

          <button
            type="button"
            onClick={() => {
              observatoryAudio.playClick();
              onClose();
            }}
            aria-label={`${t.closeCard} ${localized.title}`}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 text-slate-400 transition-colors hover:border-white/25 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Description */}
        <p className="text-sm leading-relaxed text-slate-300">{localized.description}</p>

        {/* Key Highlights separated by hairline */}
        <div className="space-y-2.5 border-t border-white/8 pt-4">
          <h3 className="text-xs font-medium text-slate-400">{t.keyHighlights}</h3>
          <ul className="space-y-2 text-xs leading-relaxed text-slate-200">
            {localized.highlights.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <span
                  className="mt-1.5 h-1 w-1 shrink-0 rounded-full"
                  style={{ backgroundColor: station.accentHex }}
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Tech stack — strict zero-pill unboxed typographic separators */}
        <div className="space-y-1.5 border-t border-white/8 pt-4">
          <h3 className="text-xs font-medium text-slate-400">{t.techStack}</h3>
          <p className="font-mono-tabular text-xs leading-relaxed text-slate-200">
            {station.tech.map((tech, idx) => (
              <span key={tech}>
                {idx > 0 && (
                  <span className="mx-1.5 text-slate-500" aria-hidden="true">
                    ·
                  </span>
                )}
                {tech}
              </span>
            ))}
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2.5 border-t border-white/8 pt-4">
          <a
            href={station.link}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => observatoryAudio.playClick()}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold text-slate-950 transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
            style={{ backgroundColor: station.accentHex }}
          >
            <span>{localized.ctaLabel}</span>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={() => {
              observatoryAudio.playClick();
              onOpenLiveWorld();
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-3.5 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-cyan-400/45 hover:text-cyan-200 whitespace-nowrap shrink-0"
          >
            <Globe className="h-3.5 w-3.5 shrink-0 text-cyan-400" aria-hidden="true" />
            <span>{t.liveWorldButton}</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
