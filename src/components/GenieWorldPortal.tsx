import { useCallback, useEffect, useRef, useState } from 'react';
import { Globe, Play, Send, Square, X } from 'lucide-react';
import {
  OBSERVATORY_GENIE_PROMPT,
  PROJECT_STATIONS,
  type StationId,
} from '../data/stations';
import type { TranslationBundle } from '../data/i18n';
import {
  mapKeyboardCodeToGenieInput,
  startGenieWorld,
  type GenieMoveInput,
  type GenieSessionController,
} from '../genie/genieClient';
import { observatoryAudio } from '../audio/ambientAudio';

interface GenieWorldPortalProps {
  isOpen: boolean;
  initialStationId: StationId | null;
  t: TranslationBundle;
  onClose: () => void;
}

type PortalStatus = 'idle' | 'connecting' | 'live' | 'ended' | 'error';

const SESSION_CAP_SECONDS = 120;

export function GenieWorldPortal({
  isOpen,
  initialStationId,
  t,
  onClose,
}: GenieWorldPortalProps) {
  const [selectedPreset, setSelectedPreset] = useState<StationId | 'core'>(
    initialStationId ?? 'core',
  );
  const [worldPrompt, setWorldPrompt] = useState<string>(() => {
    const st = PROJECT_STATIONS.find((s) => s.id === initialStationId);
    return st ? st.geniePrompt : OBSERVATORY_GENIE_PROMPT;
  });
  const [steerInput, setSteerInput] = useState('');
  const [isSteering, setIsSteering] = useState(false);
  const [status, setStatus] = useState<PortalStatus>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(SESSION_CAP_SECONDS);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const controllerRef = useRef<GenieSessionController | null>(null);
  const heldKeysRef = useRef<Set<GenieMoveInput>>(new Set());

  // Sync preset when opening from a specific station
  useEffect(() => {
    if (isOpen && status === 'idle') {
      const target = initialStationId ?? 'core';
      setSelectedPreset(target);
      const st = PROJECT_STATIONS.find((s) => s.id === target);
      setWorldPrompt(st ? st.geniePrompt : OBSERVATORY_GENIE_PROMPT);
      setErrorMsg(null);
    }
  }, [isOpen, initialStationId, status]);

  const stopSession = useCallback(async () => {
    const ctrl = controllerRef.current;
    controllerRef.current = null;
    heldKeysRef.current.clear();
    if (ctrl) {
      await ctrl.stop();
    }
  }, []);

  // Ensure session.complete() is ALWAYS called on unmount or close
  useEffect(() => {
    if (!isOpen && controllerRef.current) {
      void stopSession().then(() => setStatus('idle'));
    }
  }, [isOpen, stopSession]);

  useEffect(() => {
    return () => {
      if (controllerRef.current) {
        void controllerRef.current.stop();
        controllerRef.current = null;
      }
    };
  }, []);

  // Countdown timer during live session
  useEffect(() => {
    if (status !== 'live') return;
    setSecondsLeft(SESSION_CAP_SECONDS);
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [status]);

  // Real-time WASD / Arrow keyboard steering during live WebRTC stream
  useEffect(() => {
    if (!isOpen || status !== 'live') return;

    const isInputFocused = () => {
      const tag = document.activeElement?.tagName.toLowerCase();
      return tag === 'input' || tag === 'textarea';
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || isInputFocused()) return;
      const mapped = mapKeyboardCodeToGenieInput(e.code);
      if (!mapped || !controllerRef.current) return;
      e.preventDefault();
      heldKeysRef.current.add(mapped);
      void controllerRef.current.sendKey('key_down', mapped);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const mapped = mapKeyboardCodeToGenieInput(e.code);
      if (!mapped || !controllerRef.current) return;
      if (heldKeysRef.current.has(mapped)) {
        heldKeysRef.current.delete(mapped);
        void controllerRef.current.sendKey('key_up', mapped);
      }
    };

    const onBlur = () => {
      if (!controllerRef.current) return;
      for (const k of heldKeysRef.current) {
        void controllerRef.current.sendKey('key_up', k);
      }
      heldKeysRef.current.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [isOpen, status]);

  const handleSelectPreset = (id: StationId | 'core') => {
    observatoryAudio.playClick();
    setSelectedPreset(id);
    if (id === 'core') {
      setWorldPrompt(OBSERVATORY_GENIE_PROMPT);
    } else {
      const st = PROJECT_STATIONS.find((s) => s.id === id);
      if (st) setWorldPrompt(st.geniePrompt);
    }
  };

  const handleLaunch = async () => {
    const trimmed = worldPrompt.trim();
    if (!trimmed) return;
    observatoryAudio.playWarp();
    setStatus('connecting');
    setErrorMsg(null);

    try {
      const resp = await fetch('/api/genie/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = (await resp.json().catch(() => ({}))) as {
        interactionId?: string;
        authToken?: string;
        error?: string;
      };

      if (!resp.ok || !data.interactionId || !data.authToken) {
        throw new Error(data.error || `Server error (${resp.status})`);
      }

      if (!videoRef.current) {
        throw new Error('Video surface unavailable.');
      }

      const controller = await startGenieWorld(
        videoRef.current,
        data.interactionId,
        data.authToken,
        trimmed,
        (msg) => {
          setErrorMsg(msg);
          setStatus('error');
        },
        () => {
          controllerRef.current = null;
          setStatus('ended');
        },
      );
      controllerRef.current = controller;
      setStatus('live');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
      setStatus('error');
    }
  };

  const handleStop = async () => {
    observatoryAudio.playClick();
    await stopSession();
    setStatus('ended');
  };

  const handleSteerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!controllerRef.current || !steerInput.trim() || isSteering) return;
    setIsSteering(true);
    const text = steerInput;
    setSteerInput('');
    try {
      await controllerRef.current.steerWorld(text);
    } finally {
      setIsSteering(false);
    }
  };

  const handleClose = async () => {
    observatoryAudio.playClick();
    await stopSession();
    setStatus('idle');
    setErrorMsg(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#050608]/88 p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="genie-portal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#0a0d13] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <Globe className="h-4 w-4 shrink-0 text-cyan-400" aria-hidden="true" />
            <div className="min-w-0">
              <h2
                id="genie-portal-title"
                className="font-display truncate text-base font-semibold text-slate-100"
              >
                {t.liveWorldTitle}
              </h2>
              <p className="truncate text-xs text-slate-400">{t.liveWorldSubtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            {status === 'live' && (
              <span className="font-mono-tabular text-xs text-amber-400">
                {t.liveWorldTimeLeft}: {secondsLeft}s
              </span>
            )}
            <button
              type="button"
              onClick={() => void handleClose()}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-slate-300 transition-colors hover:border-white/25 hover:text-white"
              aria-label={`${t.closeCard} ${t.liveWorldTitle}`}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-6">
          {/* 16:9 Live WebRTC Video Stage */}
          <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-white/10 bg-[#050608]">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              className="h-full w-full object-cover"
            />
            {status !== 'live' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
                {status === 'connecting' ? (
                  <p className="font-display text-sm font-medium text-cyan-300">
                    {t.liveWorldConnecting}
                  </p>
                ) : status === 'error' && errorMsg ? (
                  <div className="max-w-lg space-y-2">
                    <p className="font-display text-sm font-semibold text-amber-400">
                      {errorMsg}
                    </p>
                  </div>
                ) : status === 'ended' ? (
                  <p className="text-sm text-slate-300">{t.liveWorldEnded}</p>
                ) : (
                  <p className="max-w-md text-sm leading-relaxed text-slate-400">
                    {t.liveWorldSubtitle}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* World Preset Selector + Prompt or Live Steering Controls */}
          {status === 'live' ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <form onSubmit={(e) => void handleSteerSubmit(e)} className="flex flex-1 gap-2">
                <input
                  type="text"
                  value={steerInput}
                  onChange={(e) => setSteerInput(e.target.value)}
                  placeholder={t.liveWorldSteerPlaceholder}
                  className="flex-1 rounded-lg border border-white/12 bg-[#050608] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/60 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isSteering || !steerInput.trim()}
                  className="inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-4 py-2.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-300 disabled:opacity-45 whitespace-nowrap shrink-0"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.liveWorldSteerSend}</span>
                </button>
              </form>
              <button
                type="button"
                onClick={() => void handleStop()}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs font-semibold text-amber-300 transition-colors hover:bg-amber-500/20 whitespace-nowrap shrink-0"
              >
                <Square className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.liveWorldStop}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Preset selector tabs */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleSelectPreset('core')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    selectedPreset === 'core'
                      ? 'bg-cyan-400/18 text-cyan-200 border border-cyan-400/40'
                      : 'border border-white/8 bg-white/[0.03] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {t.liveWorldPresetCore}
                </button>
                {PROJECT_STATIONS.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => handleSelectPreset(st.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      selectedPreset === st.id
                        ? 'bg-cyan-400/18 text-cyan-200 border border-cyan-400/40'
                        : 'border border-white/8 bg-white/[0.03] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {st.indexLabel}. {st.shortLabel}
                  </button>
                ))}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="genie-world-prompt"
                  className="block text-xs font-medium text-slate-400"
                >
                  {t.liveWorldPromptLabel}
                </label>
                <textarea
                  id="genie-world-prompt"
                  rows={3}
                  value={worldPrompt}
                  onChange={(e) => setWorldPrompt(e.target.value)}
                  className="w-full resize-none rounded-lg border border-white/12 bg-[#050608] px-3.5 py-2.5 text-sm leading-relaxed text-slate-100 focus:border-cyan-400/60 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-400">{t.liveWorldControlsHint}</p>
                <button
                  type="button"
                  disabled={status === 'connecting' || !worldPrompt.trim()}
                  onClick={() => void handleLaunch()}
                  className="inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-5 py-2.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-300 disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {status === 'connecting' ? t.liveWorldConnecting : t.liveWorldLaunch}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
