import { ArrowUpRight, ChevronDown, ChevronUp, Compass, Globe } from 'lucide-react';
import {
  CONTACT_LINKS,
  PROJECT_STATIONS,
  type StationId,
} from '../data/stations';
import type { TranslationBundle } from '../data/i18n';
import { projectToRadar } from '../world/flightMath';
import type { TelemetrySnapshot } from '../world/ObservatoryScene';
import { observatoryAudio } from '../audio/ambientAudio';

interface OrbitalRadarDockProps {
  telemetry: TelemetrySnapshot;
  selectedStationId: StationId | null;
  collapsed: boolean;
  t: TranslationBundle;
  onToggleCollapsed: () => void;
  onTeleportStation: (stationId: StationId) => void;
  onTeleportCore: () => void;
  onOpenLiveWorld: () => void;
}

export function OrbitalRadarDock({
  telemetry,
  selectedStationId,
  collapsed,
  t,
  onToggleCollapsed,
  onTeleportStation,
  onTeleportCore,
  onOpenLiveWorld,
}: OrbitalRadarDockProps) {
  const radarRadius = 32;
  const center = 38;
  const corePt = projectToRadar(
    { x: 0, y: 0, z: 0 },
    telemetry.position,
    telemetry.yaw,
    radarRadius,
    36,
  );

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3 z-20 flex flex-col items-center px-3 sm:bottom-4">
      {/* Collapse / Expand tab for Cinema / Zen Mode */}
      <button
        type="button"
        onClick={() => {
          observatoryAudio.playClick();
          onToggleCollapsed();
        }}
        aria-expanded={!collapsed}
        className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 border-white/10 bg-[#080b11]/90 px-3 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:text-white whitespace-nowrap"
      >
        {collapsed ? (
          <>
            <ChevronUp className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
            <span>{t.showDock}</span>
          </>
        ) : (
          <>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span>{t.hideDock}</span>
          </>
        )}
      </button>

      {/* Unified Collapsible Bottom Dock */}
      {!collapsed && (
        <nav
          aria-label={t.radarTitle}
          className="pointer-events-auto flex w-full max-w-[min(1080px,96vw)] flex-col gap-3 rounded-2xl border border-white/10 bg-[#080b11]/92 px-3.5 py-3 shadow-2xl sm:px-5"
        >
          <div className="flex items-center gap-3.5">
            {/* Live Interactive 2D Orbital Mini-Radar */}
            <div className="relative hidden shrink-0 sm:block" aria-label={t.radarTitle}>
              <svg
                width="76"
                height="76"
                viewBox="0 0 76 76"
                className="overflow-visible"
                role="img"
                aria-label={t.radarTitle}
              >
                <circle
                  cx={center}
                  cy={center}
                  r={radarRadius}
                  fill="#05070b"
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="1"
                />
                <circle
                  cx={center}
                  cy={center}
                  r={radarRadius * 0.55}
                  fill="none"
                  stroke="rgba(34,211,238,0.18)"
                  strokeWidth="0.75"
                  strokeDasharray="2 3"
                />
                <line
                  x1={center}
                  y1={center - radarRadius}
                  x2={center}
                  y2={center + radarRadius}
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth="0.75"
                />
                <line
                  x1={center - radarRadius}
                  y1={center}
                  x2={center + radarRadius}
                  y2={center}
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth="0.75"
                />

                {/* Quantum Core blip */}
                <circle
                  cx={center + corePt.x}
                  cy={center + corePt.y}
                  r={3}
                  fill="#f8fafc"
                  opacity={0.75}
                />

                {/* 5 Project station blips */}
                {PROJECT_STATIONS.map((st) => {
                  const pt = projectToRadar(
                    st.position,
                    telemetry.position,
                    telemetry.yaw,
                    radarRadius,
                    36,
                  );
                  const isActive = selectedStationId === st.id;
                  return (
                    <g
                      key={st.id}
                      className="cursor-pointer"
                      onClick={() => {
                        observatoryAudio.playWarp();
                        onTeleportStation(st.id);
                      }}
                    >
                      <circle
                        cx={center + pt.x}
                        cy={center + pt.y}
                        r={isActive ? 5.2 : 3.4}
                        fill={st.accentHex}
                        opacity={isActive ? 1 : 0.85}
                      />
                    </g>
                  );
                })}

                {/* Player Drone Heading Chevron at center */}
                <polygon
                  points={`${center},${center - 4.5} ${center - 3.2},${center + 3.5} ${center + 3.2},${center + 3.5}`}
                  fill="#22d3ee"
                />
              </svg>
            </div>

            {/* Station 1-Click Autopilot Navigation Strip */}
            <div className="flex flex-1 flex-col gap-2 min-w-0">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                <button
                  type="button"
                  onClick={() => {
                    observatoryAudio.playClick();
                    onTeleportCore();
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    selectedStationId === null
                      ? 'border-cyan-400/45 bg-cyan-400/14 text-cyan-200'
                      : 'border-white/8 bg-white/[0.03] text-slate-300 hover:border-white/20 hover:text-white'
                  }`}
                >
                  <Compass className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.returnToCore}</span>
                </button>

                {PROJECT_STATIONS.map((st) => {
                  const active = selectedStationId === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      aria-current={active ? 'location' : undefined}
                      onMouseEnter={() => observatoryAudio.playHover()}
                      onClick={() => {
                        observatoryAudio.playWarp();
                        onTeleportStation(st.id);
                      }}
                      className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'border-white/30 bg-white/[0.11] text-white'
                          : 'border-white/8 bg-white/[0.03] text-slate-300 hover:border-white/20 hover:text-white'
                      }`}
                    >
                      <span
                        className="font-mono-tabular text-[11px]"
                        style={{ color: st.accentHex }}
                      >
                        {st.indexLabel}
                      </span>
                      <span>{st.shortLabel}</span>
                    </button>
                  );
                })}
              </div>

              {/* Bottom row: Telemetry readouts + Live World Portal + Contact Terminal Dock */}
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-t border-white/8 pt-2 text-xs">
                <div className="flex items-center gap-3 text-slate-400">
                  <span className="font-mono-tabular text-[11px] text-slate-300">
                    {telemetry.isAutopilot ? t.autopilotEngaged : t.freeFlight}
                  </span>
                  <span aria-hidden="true" className="text-slate-600">
                    ·
                  </span>
                  <span className="font-mono-tabular text-[11px]">
                    {t.coreDistanceLabel}: {telemetry.coreDistance.toFixed(1)}m
                  </span>
                </div>

                {/* Persistent Contact Terminal & Live World Portal */}
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      observatoryAudio.playClick();
                      onOpenLiveWorld();
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300 transition-colors hover:text-cyan-200 whitespace-nowrap shrink-0"
                  >
                    <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.liveWorldButton}</span>
                  </button>

                  <span aria-hidden="true" className="hidden text-slate-700 sm:inline">
                    /
                  </span>

                  <div className="flex items-center gap-3.5">
                    <a
                      href={CONTACT_LINKS.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => observatoryAudio.playClick()}
                      className="inline-flex items-center gap-1 text-slate-300 transition-colors hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                    >
                      <span>{t.contactGitHub}</span>
                      <ArrowUpRight className="h-3 w-3 text-slate-500" aria-hidden="true" />
                    </a>
                    <a
                      href={CONTACT_LINKS.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => observatoryAudio.playClick()}
                      className="inline-flex items-center gap-1 text-slate-300 transition-colors hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                    >
                      <span>{t.contactLinkedIn}</span>
                      <ArrowUpRight className="h-3 w-3 text-slate-500" aria-hidden="true" />
                    </a>
                    <a
                      href={CONTACT_LINKS.portfolio}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => observatoryAudio.playClick()}
                      className="inline-flex items-center gap-1 text-amber-300/90 transition-colors hover:text-amber-200 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                    >
                      <span>{t.contactPortfolio}</span>
                      <ArrowUpRight className="h-3 w-3 text-amber-400/70" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </nav>
      )}
    </div>
  );
}
