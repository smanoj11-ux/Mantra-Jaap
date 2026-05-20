import { useRef, useEffect } from 'react';
import type { Mantra } from '../data/mantras';

interface Props {
  mantra: Mantra;
  chantCount: number;
  isPlaying: boolean;
  audioData?: Uint8Array;
  voiceDetected: boolean;
}

export default function Visualizer({ mantra, chantCount, isPlaying, audioData, voiceDetected }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<{ x: number; y: number; vx: number; vy: number; size: number; life: number; color: string }[]>([]);
  const ringsRef = useRef<{ radius: number; alpha: number; width: number }[]>([]);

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
    window.addEventListener('resize', resize);

    // Initialize particles
    if (particlesRef.current.length === 0) {
      for (let i = 0; i < 150; i++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * 200;
        particlesRef.current.push({
          x: Math.cos(angle) * dist,
          y: Math.sin(angle) * dist,
          vx: (Math.random() - 0.5) * 0.3,
          vy: (Math.random() - 0.5) * 0.3,
          size: Math.random() * 3 + 1,
          life: Math.random(),
          color: Math.random() > 0.5 ? mantra.color : '#fbbf24',
        });
      }
    }

    let animationId: number;
    let time = 0;

    const render = () => {
      time += 0.016;
      const width = canvas.offsetWidth;
      const height = canvas.offsetHeight;
      const centerX = width / 2;
      const centerY = height / 2;

      ctx.clearRect(0, 0, width, height);

      // Background gradient
      const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, Math.max(width, height) / 1.5);
      gradient.addColorStop(0, `${mantra.color}22`);
      gradient.addColorStop(0.5, '#0a0515');
      gradient.addColorStop(1, '#05020a');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      // Audio reactive rings
      if (audioData && isPlaying) {
        const avg = audioData.reduce((a, b) => a + b, 0) / audioData.length;
        const baseRadius = 80 + avg * 0.5;

        for (let i = 0; i < 8; i++) {
          const ringRadius = baseRadius + i * 25 + Math.sin(time * 2 + i) * 10;
          const alpha = 0.15 - i * 0.015;
          ctx.beginPath();
          ctx.arc(centerX, centerY, ringRadius, 0, Math.PI * 2);
          ctx.strokeStyle = `${mantra.color}${Math.floor(alpha * 255).toString(16).padStart(2, '0')}`;
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        // Create new ring on chant
        if (chantCount > 0 && ringsRef.current.length < 5) {
          ringsRef.current.push({ radius: 80, alpha: 0.8, width: 3 });
        }
      }

      // Expanding rings from chants
      ringsRef.current = ringsRef.current.filter((ring) => {
        ring.radius += 2;
        ring.alpha -= 0.008;
        ring.width *= 0.99;
        if (ring.alpha <= 0) return false;
        ctx.beginPath();
        ctx.arc(centerX, centerY, ring.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `${mantra.color}${Math.floor(ring.alpha * 255).toString(16).padStart(2, '0')}`;
        ctx.lineWidth = ring.width;
        ctx.stroke();
        return true;
      });

      // Particles
      particlesRef.current.forEach((p) => {
        // Rotate around center
        const angle = Math.atan2(p.y, p.x);
        const dist = Math.sqrt(p.x * p.x + p.y * p.y);
        const newAngle = angle + (isPlaying || voiceDetected ? 0.005 : 0.001) * (p.size / 3);
        const newDist = dist + Math.sin(time * 3 + p.life * 10) * 0.5;

        p.x = Math.cos(newAngle) * newDist;
        p.y = Math.sin(newAngle) * newDist;

        // Pulse size with audio
        const pulse = isPlaying && audioData ? 1 + (audioData[Math.floor(p.life * 32)] / 255) * 0.5 : 1;
        const size = p.size * pulse * (voiceDetected ? 1.5 : 1);

        ctx.beginPath();
        ctx.arc(centerX + p.x, centerY + p.y, size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = 0.6 + Math.sin(time * 4 + p.life * 20) * 0.2;
        ctx.fill();
        ctx.globalAlpha = 1;

        // Connection lines to nearby particles
        particlesRef.current.forEach((p2, idx) => {
          if (idx === particlesRef.current.indexOf(p)) return;
          const dx = p.x - p2.x;
          const dy = p.y - p2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 50) {
            ctx.beginPath();
            ctx.moveTo(centerX + p.x, centerY + p.y);
            ctx.lineTo(centerX + p2.x, centerY + p2.y);
            ctx.strokeStyle = `${mantra.color}33`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        });
      });

      // Central mandala
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(time * 0.2 * (isPlaying ? 2 : 1));

      // Draw sacred geometry
      const petals = 12;
      for (let i = 0; i < petals; i++) {
        ctx.rotate((Math.PI * 2) / petals);
        ctx.beginPath();
        const petalSize = 60 + Math.sin(time * 3) * 10 * (isPlaying ? 1.5 : 1);
        ctx.ellipse(0, petalSize / 2, 15, petalSize / 2, 0, 0, Math.PI * 2);
        ctx.fillStyle = `${mantra.color}${isPlaying ? '44' : '22'}`;
        ctx.fill();
        ctx.strokeStyle = `${mantra.color}${isPlaying ? '88' : '44'}`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Inner triangle (Sri Yantra hint)
      ctx.rotate(-time * 0.1);
      ctx.beginPath();
      const triSize = 40;
      for (let i = 0; i < 3; i++) {
        const angle = (i / 3) * Math.PI * 2 - Math.PI / 2;
        const x = Math.cos(angle) * triSize;
        const y = Math.sin(angle) * triSize;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.restore();

      // Voice detection indicator
      if (voiceDetected) {
        ctx.beginPath();
        ctx.arc(centerX, centerY, 100 + Math.sin(time * 8) * 20, 0, Math.PI * 2);
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = '#10b981';
        ctx.font = '12px Cinzel';
        ctx.textAlign = 'center';
        ctx.fillText('VOICE DETECTED', centerX, centerY + 130);
      }

      animationId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationId);
    };
  }, [mantra, chantCount, isPlaying, audioData, voiceDetected]);

  return <canvas ref={canvasRef} className="w-full h-full" />;
}
