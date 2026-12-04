import { Volume2, VolumeX } from 'lucide-react';
import type { Language } from '../data/stations';
import type { TranslationBundle } from '../data/i18n';
import { observatoryAudio } from '../audio/ambientAudio';

interface TopHudBarProps {
  language: Language;
  audioEnabled: boolean;
  t: TranslationBundle;
  onChangeLanguage: (lang: Language) => void;
  onToggleAudio: () => void;
  onReturnToCore: () => void;
}

const LANGUAGES: { code: Language; label: string }[] = [
  { code: 'uz', label: 'UZ' },
  { code: 'ru', label: 'RU' },
  { code: 'en', label: 'EN' },
];

export function TopHudBar({
  language,
  audioEnabled,
  t,
  onChangeLanguage,
  onToggleAudio,
  onReturnToCore,
}: TopHudBarProps) {
  return (
    <header className="fixed inset-x-0 top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-white/8 bg-[#07090e]/85 px-4 sm:px-6">
      {/* Zone 1: Clean single-line brand wordmark */}
      <button
        type="button"
        onClick={() => {
          observatoryAudio.playClick();
          onReturnToCore();
        }}
        className="font-display text-sm font-semibold tracking-tight text-slate-100 transition-colors hover:text-cyan-300 sm:text-base whitespace-nowrap shrink-0"
      >
        {t.brandTitle}
      </button>

      {/* Zone 2: Quiet utility controls (Language switcher + Audio toggle) */}
      <div className="flex items-center gap-3 shrink-0">
        <div
          role="group"
          aria-label={t.languageLabel}
          className="flex items-center rounded-lg border border-white/10 bg-[#0c1018] p-0.5"
        >
          {LANGUAGES.map((item) => {
            const active = language === item.code;
            return (
              <button
                key={item.code}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  observatoryAudio.playClick();
                  onChangeLanguage(item.code);
                }}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-cyan-400/20 text-cyan-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          aria-pressed={audioEnabled}
          aria-label={t.audioToggleAria}
          onClick={onToggleAudio}
          className={`inline-flex h-8 items-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            audioEnabled
              ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-300 hover:bg-emerald-500/20'
              : 'border-white/10 bg-[#0c1018] text-slate-300 hover:border-white/25 hover:text-white'
          }`}
        >
          {audioEnabled ? (
            <Volume2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <VolumeX className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">{audioEnabled ? t.audioOn : t.audioOff}</span>
        </button>
      </div>
    </header>
  );
}
