import { useRef, useEffect, useState, useCallback } from 'react';
import type { Mantra } from '../data/mantras';

interface Props {
  mantra: Mantra;
  chantCount: number;
  isPlaying: boolean;
}

export default function InteractiveMandala({ mantra, chantCount, isPlaying }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [symmetry, setSymmetry] = useState(12);
  const [brushSize, setBrushSize] = useState(3);
  const [colorMode, setColorMode] = useState<'single' | 'rainbow' | 'gradient'>('gradient');
  const [isDrawing, setIsDrawing] = useState(false);
  const pointsRef = useRef<{ x: number; y: number; count: number }[]>([]);

  const getSymmetricPoints = useCallback((x: number, y: number, centerX: number, centerY: number) => {
    const points: [number, number][] = [];
    const dx = x - centerX;
    const dy = y - centerY;
    const angle = Math.atan2(dy, dx);
    const dist = Math.sqrt(dx * dx + dy * dy);

    for (let i = 0; i < symmetry; i++) {
      const newAngle = angle + (i * 2 * Math.PI) / symmetry;
      points.push([
        centerX + Math.cos(newAngle) * dist,
        centerY + Math.sin(newAngle) * dist,
      ]);
    }
    return points;
  }, [symmetry]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = canvas.offsetWidth * window.devicePixelRatio;
      canvas.height = canvas.offsetHeight * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };
    resize();

    // Initialize with base mandala
    const centerX = canvas.offsetWidth / 2;
    const centerY = canvas.offsetHeight / 2;

    // Draw base pattern
    const drawBase = () => {
      ctx.clearRect(0, 0, canvas.offsetWidth, canvas.offsetHeight);

      // Background
      const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 300);
      gradient.addColorStop(0, '#1a0b2e');
      gradient.addColorStop(1, '#0a0515');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.offsetWidth, canvas.offsetHeight);

      // Draw stored points
      pointsRef.current.forEach((point) => {
        const symmetricPoints = getSymmetricPoints(point.x, point.y, centerX, centerY);
        symmetricPoints.forEach(([sx, sy], i) => {
          ctx.beginPath();
          ctx.arc(sx, sy, brushSize, 0, Math.PI * 2);

          let color = mantra.color;
          if (colorMode === 'rainbow') {
            const hue = (i * 360) / symmetry;
            color = `hsl(${hue}, 80%, 60%)`;
          } else if (colorMode === 'gradient') {
            const lightness = 40 + (point.count / 100) * 40;
            color = `hsl(${mantra.color === '#dc2626' ? 0 : mantra.color === '#f97316' ? 30 : mantra.color === '#fbbf24' ? 45 : mantra.color === '#10b981' ? 150 : mantra.color === '#3b82f6' ? 220 : 260}, 80%, ${lightness}%)`;
          }

          ctx.fillStyle = color;
          ctx.globalAlpha = 0.7 + (point.count / 200) * 0.3;
          ctx.fill();
          ctx.globalAlpha = 1;
        });
      });

      // Draw chant-count triggered rings
      const rings = Math.floor(chantCount / 10);
      for (let i = 0; i < rings; i++) {
        ctx.beginPath();
        ctx.arc(centerX, centerY, 50 + i * 25, 0, Math.PI * 2);
        ctx.strokeStyle = `${mantra.color}${Math.max(0.1 - i * 0.01, 0.05).toString()}`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    };

    drawBase();

    // Animation loop for subtle movement
    let time = 0;
    const animate = () => {
      time += 0.02;
      if (isPlaying) {
        drawBase();
        // Add subtle pulse
        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.scale(1 + Math.sin(time) * 0.02, 1 + Math.sin(time) * 0.02);
        ctx.translate(-centerX, -centerY);
        drawBase();
        ctx.restore();
      }
      requestAnimationFrame(animate);
    };
    animate();

    const handlePointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      if (isDrawing) {
        pointsRef.current.push({ x, y, count: chantCount });
        drawBase();
      }
    };

    canvas.addEventListener('pointerdown', (e) => {
      setIsDrawing(true);
      handlePointer(e);
    });
    canvas.addEventListener('pointermove', handlePointer);
    canvas.addEventListener('pointerup', () => setIsDrawing(false));
    canvas.addEventListener('pointerleave', () => setIsDrawing(false));

    return () => {
      canvas.removeEventListener('pointerdown', () => {});
      canvas.removeEventListener('pointermove', handlePointer);
    };
  }, [mantra, chantCount, isPlaying, symmetry, brushSize, colorMode, getSymmetricPoints]);

  return (
    <div className="relative">
      <canvas
        ref={canvasRef}
        className="w-full h-64 md:h-80 rounded-2xl cursor-crosshair touch-none"
        style={{
          border: `2px solid ${mantra.color}44`,
          boxShadow: `0 0 40px ${mantra.color}22`,
        }}
      />

      {/* Controls */}
      <div className="absolute bottom-2 left-2 right-2 flex flex-wrap gap-2 justify-center">
        <div className="px-2 py-1 rounded bg-black/60 backdrop-blur text-[10px] text-purple-200/80">
          Symmetry: {symmetry}
        </div>
        <input
          type="range"
          min="4"
          max="24"
          value={symmetry}
          onChange={(e) => {
            setSymmetry(parseInt(e.target.value));
            pointsRef.current = [];
          }}
          className="w-20 accent-amber-400"
        />
        <div className="px-2 py-1 rounded bg-black/60 backdrop-blur text-[10px] text-purple-200/80">
          Brush: {brushSize}
        </div>
        <input
          type="range"
          min="1"
          max="8"
          value={brushSize}
          onChange={(e) => {
            setBrushSize(parseInt(e.target.value));
          }}
          className="w-16 accent-amber-400"
        />
        <select
          value={colorMode}
          onChange={(e) => setColorMode(e.target.value as any)}
          className="px-2 py-1 rounded bg-black/60 backdrop-blur text-[10px] text-purple-200/80 border border-purple-700/50"
        >
          <option value="single">Single</option>
          <option value="rainbow">Rainbow</option>
          <option value="gradient">Gradient</option>
        </select>
        <button
          onClick={() => {
            pointsRef.current = [];
          }}
          className="px-2 py-1 rounded bg-red-900/40 border border-red-700/50 text-[10px] text-red-200"
        >
          Clear
        </button>
      </div>

      <div className="absolute top-2 left-2 px-2 py-1 rounded bg-black/60 backdrop-blur text-[10px] text-purple-200/60">
        ✨ Draw your sacred mandala
      </div>
    </div>
  );
}
