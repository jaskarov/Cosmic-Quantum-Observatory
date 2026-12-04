import { useEffect, useRef, useState } from 'react';
import type { JoystickVector } from '../world/ObservatoryScene';

interface TouchJoystickProps {
  joystickRef: React.MutableRefObject<JoystickVector>;
  ariaLabel: string;
}

const MAX_OFFSET = 32;

export function TouchJoystick({ joystickRef, ariaLabel }: TouchJoystickProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isCoarsePointer, setIsCoarsePointer] = useState(false);
  const activePointerId = useRef<number | null>(null);

  // Only show the virtual joystick on actual touch-primary devices (pointer: coarse)
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(pointer: coarse)');
    const update = () => setIsCoarsePointer(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  if (!isCoarsePointer) return null;

  const updateFromClient = (clientX: number, clientY: number) => {
    const rect = baseRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_OFFSET) {
      dx = (dx / dist) * MAX_OFFSET;
      dy = (dy / dist) * MAX_OFFSET;
    }
    setKnob({ x: dx, y: dy });
    joystickRef.current = {
      x: dx / MAX_OFFSET,
      y: -dy / MAX_OFFSET,
    };
  };

  const reset = () => {
    activePointerId.current = null;
    setKnob({ x: 0, y: 0 });
    joystickRef.current = { x: 0, y: 0 };
  };

  return (
    <div
      ref={baseRef}
      role="application"
      aria-label={ariaLabel}
      onPointerDown={(e) => {
        e.stopPropagation();
        activePointerId.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (activePointerId.current !== e.pointerId) return;
        e.stopPropagation();
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (activePointerId.current !== e.pointerId) return;
        e.stopPropagation();
        reset();
      }}
      onPointerCancel={reset}
      className="fixed bottom-32 left-4 z-20 flex h-24 w-24 touch-none select-none items-center justify-center rounded-full border border-white/15 bg-[#090c12]/80"
    >
      <div className="h-12 w-12 rounded-full border border-white/10" aria-hidden="true" />
      <div
        className="pointer-events-none absolute h-9 w-9 rounded-full border border-cyan-400/60 bg-cyan-400/25 shadow-lg"
        style={{
          transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
        }}
        aria-hidden="true"
      />
    </div>
  );
}
