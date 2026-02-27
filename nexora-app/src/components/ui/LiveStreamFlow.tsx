'use client';

import React, { useEffect, useRef, useCallback } from 'react';
import { cn } from '@/lib/utils';

interface StreamTrack {
  id: number;
  label: string;
  color: string;
  ratePerSecond: number; // STT/s — drives particle speed
  progress: number; // 0–1
  from: string;
  to: string;
}

interface Particle {
  trackIdx: number;
  x: number;
  y: number;
  progress: number; // 0–1 along the track
  opacity: number;
  speed: number; // pixels per frame
  size: number;
}

interface LiveStreamFlowProps {
  streams?: StreamTrack[];
  hasLiveStreams?: boolean;
  className?: string;
}

// Track layout constants
const TRACK_HEIGHT = 56;
const TRACK_PADDING = 16;
const CANVAS_PADDING_LEFT = 120;
const CANVAS_PADDING_RIGHT = 80;
const PARTICLE_CHANCE = 0.06; // probability of spawning a new particle per frame per active track

const DEFAULT_COLORS = ['#0ea5e9', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444'];

function buildDefaultTracks(streams: StreamTrack[], canvasWidth: number): {
  y: number;
  width: number;
  track: StreamTrack;
}[] {
  return streams.map((track, i) => ({
    y: TRACK_PADDING + i * TRACK_HEIGHT + TRACK_HEIGHT / 2,
    width: canvasWidth - CANVAS_PADDING_LEFT - CANVAS_PADDING_RIGHT,
    track,
  }));
}

// Static placeholder tracks used only for the non-live background layout
const STATIC_TRACKS: StreamTrack[] = [
  { id: 1, label: 'Engineering Payroll',  color: DEFAULT_COLORS[0], ratePerSecond: 0.002,  progress: 0.6, from: 'Treasury', to: 'Dev Team' },
  { id: 2, label: 'Design Subscription', color: DEFAULT_COLORS[1], ratePerSecond: 0.001,  progress: 0.3, from: 'Treasury', to: 'Design'   },
  { id: 3, label: 'Ops Payroll',          color: DEFAULT_COLORS[2], ratePerSecond: 0.0015, progress: 0.8, from: 'Treasury', to: 'Ops'      },
];

export default function LiveStreamFlow({ streams, hasLiveStreams = false, className }: LiveStreamFlowProps) {
  const canvasRef   = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const rafRef      = useRef<number>(0);
  const streamsRef  = useRef<StreamTrack[]>([]);
  // Keep a stable ref so the rAF callback can read the latest value
  // without being recreated every render.
  const liveRef = useRef(hasLiveStreams);
  useEffect(() => { liveRef.current = hasLiveStreams; }, [hasLiveStreams]);

  // Tracks rendered on canvas — real streams when live, static layout otherwise
  const activeTracks = (streams && streams.length > 0 ? streams : STATIC_TRACKS).slice(0, 6);
  streamsRef.current = activeTracks;

  // ── Shared canvas draw helper (track lines + labels, no particles) ──
  const drawStaticFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = canvas.width;
    ctx.clearRect(0, 0, W, canvas.height);
    buildDefaultTracks(streamsRef.current, W).forEach(({ y, width, track }) => {
      const x0 = CANVAS_PADDING_LEFT;
      const x1 = x0 + width;
      ctx.beginPath();
      ctx.moveTo(x0, y); ctx.lineTo(x1, y);
      ctx.strokeStyle = hexAlpha(track.color, 0.18);
      ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x0, y); ctx.lineTo(x0 + width * track.progress, y);
      ctx.strokeStyle = hexAlpha(track.color, 0.45);
      ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = hexAlpha(track.color, 0.7);
      ctx.font = '11px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(track.from, x0 - 8, y + 4);
      ctx.textAlign = 'left';
      ctx.fillText(track.to, x1 + 8, y + 4);
      ctx.fillStyle = hexAlpha('#6b7280', 0.6);
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${track.label} · ${(track.ratePerSecond * 1000).toFixed(3)} mSTT/s`, x0 + width / 2, y - 10);
      const speedLevel = Math.min(5, Math.ceil((track.ratePerSecond / 0.002) * 5));
      for (let b = 0; b < 5; b++) {
        ctx.fillStyle = b < speedLevel ? hexAlpha(track.color, 0.35) : hexAlpha('#d1d5db', 0.5);
        ctx.fillRect(x1 + 12 + b * 5, y + 5 - b * 5, 3, speedLevel > b ? 3 + b : 2);
      }
    });
  }, []);

  // ── Full animated draw loop ──────────────────────────────────────────
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const tracks = buildDefaultTracks(streamsRef.current, W);

    ctx.clearRect(0, 0, W, canvas.height);

    // Draw track lines + labels
    tracks.forEach(({ y, width, track }) => {
      const x0 = CANVAS_PADDING_LEFT;
      const x1 = x0 + width;
      ctx.beginPath();
      ctx.moveTo(x0, y); ctx.lineTo(x1, y);
      ctx.strokeStyle = hexAlpha(track.color, 0.18);
      ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x0, y); ctx.lineTo(x0 + width * track.progress, y);
      ctx.strokeStyle = hexAlpha(track.color, 0.45);
      ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = hexAlpha(track.color, 0.7);
      ctx.font = '11px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(track.from, x0 - 8, y + 4);
      ctx.textAlign = 'left';
      ctx.fillText(track.to, x1 + 8, y + 4);
      ctx.fillStyle = hexAlpha('#6b7280', 0.6);
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${track.label} · ${(track.ratePerSecond * 1000).toFixed(3)} mSTT/s`, x0 + width / 2, y - 10);
      const speedLevel = Math.min(5, Math.ceil((track.ratePerSecond / 0.002) * 5));
      for (let b = 0; b < 5; b++) {
        ctx.fillStyle = b < speedLevel ? track.color : hexAlpha('#d1d5db', 0.5);
        ctx.fillRect(x1 + 12 + b * 5, y + 5 - b * 5, 3, speedLevel > b ? 3 + b : 2);
      }
    });

    // Only spawn + animate particles when there are live streams
    if (liveRef.current) {
      tracks.forEach((t, i) => {
        if (Math.random() < PARTICLE_CHANCE) {
          const speed = 0.004 + t.track.ratePerSecond * 3;
          particlesRef.current.push({
            trackIdx: i, x: CANVAS_PADDING_LEFT, y: t.y,
            progress: 0, opacity: 0.9, speed,
            size: 3 + t.track.ratePerSecond * 300,
          });
        }
      });
    }

    // Update & draw particles (drain existing ones even after live stops)
    particlesRef.current = particlesRef.current.filter(p => p.opacity > 0.02);
    particlesRef.current.forEach(p => {
      const track = tracks[p.trackIdx];
      if (!track) return;
      p.progress += p.speed;
      p.x = CANVAS_PADDING_LEFT + p.progress * track.width;
      p.y = track.y;
      if (p.progress >= 1) p.opacity *= 0.5;
      const color = track.track.color;
      const grd = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 3);
      grd.addColorStop(0, hexAlpha(color, p.opacity * 0.5));
      grd.addColorStop(1, hexAlpha(color, 0));
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 3, 0, Math.PI * 2);
      ctx.fillStyle = grd; ctx.fill();
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = hexAlpha(color, p.opacity); ctx.fill();
    });

    rafRef.current = requestAnimationFrame(draw);
  }, []);

  // ── Start / stop rAF based on hasLiveStreams ─────────────────────────
  useEffect(() => {
    if (hasLiveStreams) {
      // Start animation loop
      rafRef.current = requestAnimationFrame(draw);
    } else {
      // Stop loop, clear all particles, render one static frame
      cancelAnimationFrame(rafRef.current);
      particlesRef.current = [];
      // Defer by one tick so the canvas has been sized by ResizeObserver
      const t = setTimeout(() => drawStaticFrame(), 0);
      return () => clearTimeout(t);
    }
    return () => cancelAnimationFrame(rafRef.current);
  }, [hasLiveStreams, draw, drawStaticFrame]);

  // Resize observer to keep canvas pixel-accurate
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const obs = new ResizeObserver(entries => {
      for (const entry of entries) {
        canvas.width  = entry.contentRect.width;
        canvas.height = TRACK_PADDING * 2 + activeTracks.length * TRACK_HEIGHT;
        // Redraw static frame immediately after resize when not live
        if (!liveRef.current) drawStaticFrame();
      }
    });
    obs.observe(canvas);
    return () => obs.disconnect();
  }, [activeTracks.length, drawStaticFrame]);

  const canvasHeight = TRACK_PADDING * 2 + activeTracks.length * TRACK_HEIGHT;

  return (
    <div className={cn('rounded-2xl border border-gray-200 bg-white shadow-sm hover:shadow-md transition-shadow duration-200 p-6', className)}>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Live Payment Flow</h3>
          <p className="text-sm text-gray-500 mt-0.5">Real-time stream visualization</p>
        </div>
        {/* LIVE badge — only shown when there are real active streams */}
        {hasLiveStreams && (
          <div className="flex items-center gap-1.5 bg-green-50 px-2 py-1 rounded-full border border-green-100">
            <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
            <span className="text-xs text-green-600 font-medium">LIVE</span>
          </div>
        )}
      </div>

      {hasLiveStreams ? (
        <div className="w-full overflow-hidden rounded-xl bg-gray-50" style={{ height: canvasHeight }}>
          <canvas
            ref={canvasRef}
            style={{ display: 'block', width: '100%', height: canvasHeight }}
            width={600}
            height={canvasHeight}
          />
        </div>
      ) : (
        <div className="w-full overflow-hidden rounded-xl bg-gray-50" style={{ height: canvasHeight }}>
          {/* Static track lines drawn via canvas */}
          <canvas
            ref={canvasRef}
            style={{ display: 'block', width: '100%', height: canvasHeight }}
            width={600}
            height={canvasHeight}
          />
          {/* Overlay placeholder text */}
          <div
            className="pointer-events-none flex items-center justify-center"
            style={{ marginTop: -(canvasHeight), height: canvasHeight }}
          >
            <p className="text-sm text-gray-400 text-center py-6">No active payment flows</p>
          </div>
        </div>
      )}
    </div>
  );
}

// Helper: hex color + alpha → rgba string
function hexAlpha(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}
