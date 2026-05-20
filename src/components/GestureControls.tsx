import { useState, useRef, useEffect } from 'react';

interface Props {
  onChant: () => void;
  onBell: () => void;
  sensitivity: 'low' | 'medium' | 'high';
}

export default function GestureControls({ onChant, onBell, sensitivity }: Props) {
  const [gestureMode, setGestureMode] = useState<'tap' | 'swipe' | 'circle'>('tap');
  const [lastGesture, setLastGesture] = useState<string>('');
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const touchPathRef = useRef<{ x: number; y: number }[]>([]);

  const sensitivityMultiplier = sensitivity === 'low' ? 1.5 : sensitivity === 'high' ? 0.5 : 1;

  useEffect(() => {
    const handleTouchStart = (e: TouchEvent) => {
      touchStartRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
        time: Date.now(),
      };
      touchPathRef.current = [{ x: e.touches[0].clientX, y: e.touches[0].clientY }];
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!touchStartRef.current) return;
      touchPathRef.current.push({ x: e.touches[0].clientX, y: e.touches[0].clientY });
    };

    const handleTouchEnd = () => {
      if (!touchStartRef.current) return;

      const path = touchPathRef.current;
      const startTime = touchStartRef.current.time;
      const duration = Date.now() - startTime;

      if (gestureMode === 'tap') {
        // Quick tap = chant
        if (duration < 200 && path.length < 5) {
          onChant();
          setLastGesture('Tap → Chant');
        }
        // Long press = bell
        else if (duration > 500) {
          onBell();
          setLastGesture('Hold → Bell');
        }
      } else if (gestureMode === 'swipe') {
        const dx = path[path.length - 1].x - path[0].x;
        const dy = path[path.length - 1].y - path[0].y;

        if (Math.abs(dx) > 50 * sensitivityMultiplier) {
          onChant();
          setLastGesture(dx > 0 ? 'Swipe Right → Chant' : 'Swipe Left → Chant');
        } else if (Math.abs(dy) > 50 * sensitivityMultiplier) {
          onBell();
          setLastGesture(dy > 0 ? 'Swipe Down → Bell' : 'Swipe Up → Bell');
        }
      } else if (gestureMode === 'circle') {
        // Detect circular motion
        const totalDist = path.reduce((acc, p, i) => {
          if (i === 0) return 0;
          const dx = p.x - path[i - 1].x;
          const dy = p.y - path[i - 1].y;
          return acc + Math.sqrt(dx * dx + dy * dy);
        }, 0);

        if (totalDist > 150 && duration < 1000) {
          onChant();
          setLastGesture('Circle → Chant');
        }
      }

      touchStartRef.current = null;
      touchPathRef.current = [];

      setTimeout(() => setLastGesture(''), 1500);
    };

    document.addEventListener('touchstart', handleTouchStart, { passive: true });
    document.addEventListener('touchmove', handleTouchMove, { passive: true });
    document.addEventListener('touchend', handleTouchEnd);

    return () => {
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleTouchEnd);
    };
  }, [gestureMode, sensitivity, onChant, onBell]);

  return (
    <div className="p-4 rounded-2xl border border-purple-800/40 bg-black/30">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-cinzel text-sm font-bold tracking-widest text-purple-200">
          GESTURES
        </h3>
        {lastGesture && (
          <span className="text-xs text-amber-300 animate-pulse">{lastGesture}</span>
        )}
      </div>

      <div className="flex gap-2 mb-3">
        {(['tap', 'swipe', 'circle'] as const).map((mode) => (
          <button
            key={mode}
            onClick={() => setGestureMode(mode)}
            className={`flex-1 py-2 rounded-lg text-xs font-cinzel tracking-wider transition-all ${
              gestureMode === mode
                ? 'bg-amber-500/30 text-amber-200 border-amber-400/60'
                : 'bg-black/40 text-purple-300/60 border-purple-800/40'
            } border`}
          >
            {mode === 'tap' && '👆 Tap'}
            {mode === 'swipe' && '✋ Swipe'}
            {mode === 'circle' && '🔄 Circle'}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <span className="text-[10px] text-purple-300/60">Sensitivity:</span>
        <div className="flex gap-1">
          {(['low', 'medium', 'high'] as const).map((s) => (
            <button
              key={s}
              onClick={() => {}}
              className={`px-2 py-0.5 rounded text-[9px] font-cinzel ${
                sensitivity === s ? 'bg-amber-500/30 text-amber-200' : 'bg-black/40 text-purple-300/40'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 text-[10px] text-purple-300/50 font-cormorant italic">
        {gestureMode === 'tap' && 'Quick tap to chant • Long press for bell'}
        {gestureMode === 'swipe' && 'Swipe horizontally to chant • Vertically for bell'}
        {gestureMode === 'circle' && 'Draw a circle in the air to chant'}
      </div>
    </div>
  );
}
