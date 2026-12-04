import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getStationById,
  type Language,
  type StationId,
} from './data/stations';
import { TRANSLATIONS } from './data/i18n';
import { INITIAL_DRONE_POSE } from './world/flightMath';
import {
  ObservatoryScene,
  type JoystickVector,
  type TelemetrySnapshot,
} from './world/ObservatoryScene';
import { TopHudBar } from './components/TopHudBar';
import { StationInspectionCard } from './components/StationInspectionCard';
import { OrbitalRadarDock } from './components/OrbitalRadarDock';
import { TouchJoystick } from './components/TouchJoystick';
import { GenieWorldPortal } from './components/GenieWorldPortal';
import { observatoryAudio } from './audio/ambientAudio';

export default function App() {
  const [language, setLanguage] = useState<Language>('uz');
  const [audioEnabled, setAudioEnabled] = useState<boolean>(false);
  const [selectedStationId, setSelectedStationId] = useState<StationId | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [liveWorldOpen, setLiveWorldOpen] = useState<boolean>(false);
  const [autopilotRequest, setAutopilotRequest] = useState<{
    target: StationId | 'core';
    seq: number;
  } | null>(null);

  const [telemetry, setTelemetry] = useState<TelemetrySnapshot>({
    position: { ...INITIAL_DRONE_POSE.position },
    yaw: INITIAL_DRONE_POSE.yaw,
    pitch: INITIAL_DRONE_POSE.pitch,
    coreDistance: Math.hypot(
      INITIAL_DRONE_POSE.position.x,
      INITIAL_DRONE_POSE.position.y,
      INITIAL_DRONE_POSE.position.z,
    ),
    isAutopilot: false,
    nearbyStationId: null,
  });

  const joystickRef = useRef<JoystickVector>({ x: 0, y: 0 });
  const seqRef = useRef<number>(0);

  const t = TRANSLATIONS[language];
  const selectedStation = getStationById(selectedStationId);

  // Sync HTML lang attribute
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  // Keyboard shortcut H to toggle Cinema / Zen HUD mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || liveWorldOpen) return;
      if (e.code === 'KeyH') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [liveWorldOpen]);

  // Cleanup Web Audio on unmount
  useEffect(() => {
    return () => {
      observatoryAudio.dispose();
    };
  }, []);

  const handleToggleAudio = useCallback(() => {
    setAudioEnabled((prev) => {
      const next = !prev;
      observatoryAudio.setEnabled(next);
      if (next) observatoryAudio.playClick();
      return next;
    });
  }, []);

  const handleTeleportStation = useCallback((stationId: StationId) => {
    seqRef.current += 1;
    setSelectedStationId(stationId);
    setAutopilotRequest({ target: stationId, seq: seqRef.current });
  }, []);

  const handleTeleportCore = useCallback(() => {
    seqRef.current += 1;
    setSelectedStationId(null);
    setAutopilotRequest({ target: 'core', seq: seqRef.current });
  }, []);

  const handleSelectStationFromScene = useCallback((stationId: StationId | null) => {
    setSelectedStationId(stationId);
  }, []);

  const handleTelemetry = useCallback((snap: TelemetrySnapshot) => {
    setTelemetry(snap);
  }, []);

  return (
    <main
      className="relative h-screen w-screen overflow-hidden bg-[#050608] text-slate-100"
      data-lang={language}
      data-active-station={selectedStationId ?? 'core'}
    >
      {/* Full-viewport Procedural Three.js World */}
      <ObservatoryScene
        selectedStationId={selectedStationId}
        autopilotRequest={autopilotRequest}
        joystickRef={joystickRef}
        suspended={liveWorldOpen}
        onSelectStation={handleSelectStationFromScene}
        onTelemetry={handleTelemetry}
        webglUnavailableTitle={t.webglUnavailableTitle}
        webglUnavailableBody={t.webglUnavailableBody}
      />

      {/* Top HUD Bar (Language Switcher UZ/RU/EN + Audio Toggle) */}
      <TopHudBar
        language={language}
        audioEnabled={audioEnabled}
        t={t}
        onChangeLanguage={setLanguage}
        onToggleAudio={handleToggleAudio}
        onReturnToCore={handleTeleportCore}
      />

      {/* Central Hero Identity Header (Unobstructed center Quantum Core below) */}
      {!selectedStation && !dockCollapsed && (
        <section
          aria-label={t.heroName}
          className="pointer-events-none fixed inset-x-0 top-16 z-10 flex flex-col items-center px-4 text-center sm:top-20"
        >
          <h1
            className="font-display text-2xl font-semibold tracking-tight text-slate-50 sm:text-4xl"
            style={{ textWrap: 'balance' }}
          >
            {t.heroName}
          </h1>
          <p className="mt-1.5 text-sm font-medium text-cyan-300/90 sm:text-base">
            {t.heroRole}
          </p>
          <p className="mt-1 hidden text-xs text-slate-400 sm:block">
            {t.heroCoreHint}
          </p>
        </section>
      )}

      {/* Project Station Inspection Card */}
      {selectedStation && (
        <StationInspectionCard
          station={selectedStation}
          language={language}
          t={t}
          onClose={() => setSelectedStationId(null)}
          onOpenLiveWorld={() => setLiveWorldOpen(true)}
        />
      )}

      {/* Subtle Bottom-Left Controls Hint (Desktop) */}
      {!dockCollapsed && (
        <div
          aria-label="Controls guide"
          className="pointer-events-none fixed bottom-28 left-6 z-10 hidden flex-col gap-1 text-[11px] text-slate-400 xl:flex"
        >
          <span>{t.controlsMove}</span>
          <span>{t.controlsLook}</span>
          <span>{t.controlsInspect}</span>
        </div>
      )}

      {/* Mobile Touch Virtual Joystick */}
      {!dockCollapsed && !liveWorldOpen && (
        <TouchJoystick joystickRef={joystickRef} ariaLabel={t.joystickLabel} />
      )}

      {/* Unified Collapsible Bottom Orbital Radar & Contact Terminal Dock */}
      <OrbitalRadarDock
        telemetry={telemetry}
        selectedStationId={selectedStationId}
        collapsed={dockCollapsed}
        t={t}
        onToggleCollapsed={() => setDockCollapsed((prev) => !prev)}
        onTeleportStation={handleTeleportStation}
        onTeleportCore={handleTeleportCore}
        onOpenLiveWorld={() => setLiveWorldOpen(true)}
      />

      {/* Genie 4 Real-Time Interactive World Portal */}
      <GenieWorldPortal
        isOpen={liveWorldOpen}
        initialStationId={selectedStationId}
        t={t}
        onClose={() => setLiveWorldOpen(false)}
      />
    </main>
  );
}
