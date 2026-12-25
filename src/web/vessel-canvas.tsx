import { useEffect, useRef, useState } from 'react';
import type { GameState } from '../engine/types.ts';
import { mountVessel } from './vessel.ts';

export function VesselCanvas({ state }: { state: Pick<GameState, 'fires'> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    if (!mountVessel(canvas, state)) setFallback(true);
    return () => {
      canvas.onpointerdown = null;
      canvas.onpointermove = null;
      canvas.onkeydown = null;
    };
  }, [state.fires.length]);

  if (fallback) return <span>碧落鼎 · 青铜三足，双耳鎏金</span>;
  return (
    <canvas
      ref={ref}
      width={760}
      height={540}
      tabIndex={0}
      className="vessel"
      aria-label="碧落鼎三维模型，拖动或按左右键旋转"
    />
  );
}
