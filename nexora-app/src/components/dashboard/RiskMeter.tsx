'use client';

import React, { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

interface RiskFactor {
  label: string;
  value: number;
  max: number;
}

interface RiskMeterProps {
  score: number; // 0–100
  factors?: RiskFactor[];
  label?: string;
  className?: string;
}

const DEFAULT_FACTORS: RiskFactor[] = [
  { label: 'Wallet Age', value: 0, max: 25 },
  { label: 'Pattern Match', value: 0, max: 35 },
  { label: 'Volume Anomaly', value: 0, max: 40 },
];

// Gauge geometry
const R = 70;
const CIRCUMFERENCE = 2 * Math.PI * R;        // full circle ≈ 439.82
const ARC_FRACTION = 0.75;                     // 270° sweep = 3/4 of circle
const ARC_LENGTH = CIRCUMFERENCE * ARC_FRACTION; // ≈ 329.87
// Rotate so the open gap sits at the bottom centre:
// gap starts at bottom (90°). Open gap = 90° total, so gap from 90°–180° each side.
// We want arc from 135° to 45° (going clockwise 270°).
// stroke-dashoffset trick: rotate the circle -225deg (= 135° clockwise from top).
const ROTATE_DEG = -225;

function scoreColor(score: number): string {
  if (score >= 70) return '#EF4444'; // red-500
  if (score >= 30) return '#F59E0B'; // amber-500
  return '#22C55E';                   // green-500
}

export default function RiskMeter({
  score,
  factors = DEFAULT_FACTORS,
  label = 'Risk Score',
  className,
}: RiskMeterProps) {
  const fillRef = useRef<SVGCircleElement>(null);

  const clampedScore = Math.max(0, Math.min(100, score));
  const color = scoreColor(clampedScore);

  // filled portion of the 270° arc
  const filledLength = ARC_LENGTH * (clampedScore / 100);
  // dasharray: filled arc + gap to hide the rest
  const dashArray = `${filledLength} ${CIRCUMFERENCE - filledLength}`;
  // track shows 270° arc then transparent gap
  const trackDash = `${ARC_LENGTH} ${CIRCUMFERENCE - ARC_LENGTH}`;

  // Animate fill on score change
  useEffect(() => {
    const el = fillRef.current;
    if (!el) return;
    // start from 0
    el.style.transition = 'none';
    el.style.strokeDasharray = `0 ${CIRCUMFERENCE}`;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        el.style.transition = 'stroke-dasharray 1s cubic-bezier(0.4, 0, 0.2, 1)';
        el.style.strokeDasharray = dashArray;
      });
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clampedScore]);

  const riskBadge =
    clampedScore >= 70
      ? { cls: 'bg-red-50 text-red-600', text: 'High Risk — Review Required' }
      : clampedScore >= 30
      ? { cls: 'bg-yellow-50 text-yellow-600', text: 'Medium Risk — Monitor Closely' }
      : { cls: 'bg-green-50 text-green-600', text: 'Low Risk — Safe to Proceed' };

  return (
    <div className={cn('rounded-2xl border border-gray-200 bg-white shadow-sm p-6 hover:shadow-md transition-shadow duration-200 space-y-4', className)}>
      <div>
        <h3 className="text-lg font-semibold text-gray-900">{label}</h3>
        <p className="text-xs text-gray-500 mt-0.5">AI-powered stream risk assessment</p>
      </div>

      {/* ── Gauge ────────────────────────────────────────────────────── */}
      <div className="flex flex-col items-center">
        {/* Circular gauge with HTML text overlay */}
        <div className="relative flex items-center justify-center" style={{ width: 180, height: 180 }}>
          <svg
            viewBox="0 0 200 200"
            width="180"
            height="180"
            style={{ overflow: 'visible' }}
          >
            {/* Track arc (270°, gray) */}
            <circle
              cx="100"
              cy="100"
              r={R}
              fill="none"
              stroke="#E5E7EB"
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={trackDash}
              style={{ transform: `rotate(${ROTATE_DEG}deg)`, transformOrigin: '100px 100px' }}
            />
            {/* Fill arc (animated) */}
            <circle
              ref={fillRef}
              cx="100"
              cy="100"
              r={R}
              fill="none"
              stroke={color}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={dashArray}
              style={{ transform: `rotate(${ROTATE_DEG}deg)`, transformOrigin: '100px 100px' }}
            />
          </svg>

          {/* Score text — HTML overlay, perfectly centered */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-4xl font-semibold leading-none" style={{ color }}>
              {clampedScore}
            </span>
            <span className="text-sm text-gray-400 mt-1">/ 100</span>
          </div>
        </div>

        {/* Low / Med / High labels */}
        <div className="flex justify-between w-44 text-xs text-gray-400 -mt-2">
          <span className="text-green-500 font-medium">Low</span>
          <span>Med</span>
          <span className="text-red-500 font-medium">High</span>
        </div>
      </div>

      {/* ── Factor Breakdown ─────────────────────────────────────────── */}
      <div className="space-y-3">
        {factors.map(f => {
          const rawScore = Math.min(f.value, f.max);
          const pct = f.max > 0 ? (rawScore / f.max) * 100 : 0;
          const fColor = scoreColor((pct / 100) * 100);
          return (
            <div key={f.label}>
              <div className="mb-1 flex justify-between">
                <span className="text-xs uppercase tracking-wide text-gray-500 font-medium">
                  {f.label}
                </span>
                <span className="text-xs font-semibold text-gray-700">
                  {rawScore}/{f.max}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-gray-200">
                <div
                  className="h-2 rounded-full transition-all duration-700"
                  style={{ width: `${pct}%`, backgroundColor: fColor }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Risk Badge ───────────────────────────────────────────────── */}
      <div className={cn('rounded-full px-4 py-1.5 text-center text-sm font-medium', riskBadge.cls)}>
        {riskBadge.text}
      </div>
    </div>
  );
}
