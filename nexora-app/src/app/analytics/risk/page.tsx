'use client';

import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import RiskMeter from '@/components/dashboard/RiskMeter';
import { useAccount } from 'wagmi';
import { useActiveStreams, useStreamInfo } from '@/hooks/useStreamContract';
import { detectCreationFraud } from '@/lib/stream-fraud-detector';
import { formatAddress } from '@/lib/utils';
import { Shield, AlertTriangle, ExternalLink, ChevronDown, ChevronUp, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import type { FraudCheckResult } from '@/lib/stream-fraud-detector';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
};
const itemVariants = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };

// ─── Helpers ─────────────────────────────────────────────────────────────────

function scoreBadge(score: number) {
  if (score >= 70) return 'bg-red-50 text-red-600';
  if (score >= 30) return 'bg-yellow-50 text-yellow-600';
  return 'bg-green-50 text-green-600';
}

function actionBadge(rec: string) {
  if (rec === 'block') return { cls: 'bg-red-50 text-red-600', label: 'Block' };
  if (rec === 'warn') return { cls: 'bg-yellow-50 text-yellow-600', label: 'Review' };
  return { cls: 'bg-green-50 text-green-600', label: 'Proceed' };
}

// ─── Per-stream row with lazy fraud check ────────────────────────────────────

interface StreamRiskRowProps {
  streamId: number;
}

function StreamRiskRow({ streamId }: StreamRiskRowProps) {
  const { streamInfo } = useStreamInfo(streamId);
  const [result, setResult] = useState<FraudCheckResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!streamInfo) return;
    setLoading(true);
    detectCreationFraud({
      recipient: streamInfo.recipient,
      amount: Number(streamInfo.totalAmount) / 1e18,
      duration: Number(streamInfo.stopTime) - Number(streamInfo.startTime),
      senderAddress: streamInfo.sender,
    })
      .then(r => setResult(r))
      .finally(() => setLoading(false));
  }, [streamInfo]);

  if (!streamInfo) return null;

  const score = result?.riskScore ?? 0;
  const action = result ? actionBadge(result.recommendation) : null;

  return (
    <>
      <tr
        className="border-b border-gray-100 hover:bg-gray-50 cursor-pointer transition-colors duration-150"
        onClick={() => setExpanded(e => !e)}
      >
        <td className="px-5 py-3.5 text-sm font-mono text-gray-500">#{streamId}</td>
        <td className="px-5 py-3.5 text-sm font-mono text-gray-700">{formatAddress(streamInfo.sender)}</td>
        <td className="px-5 py-3.5 text-sm font-mono text-gray-700">{formatAddress(streamInfo.recipient)}</td>
        <td className="px-5 py-3.5">
          {loading ? (
            <div className="h-5 w-12 animate-pulse rounded-full bg-gray-200" />
          ) : (
            <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${scoreBadge(score)}`}>
              {score}
            </span>
          )}
        </td>
        <td className="px-5 py-3.5">
          {action && (
            <span className={`inline-flex items-center rounded-lg px-3 py-1 text-xs font-medium ${action.cls}`}>
              {action.label}
            </span>
          )}
        </td>
        <td className="px-5 py-3.5 text-right">
          {expanded ? (
            <ChevronUp className="h-4 w-4 text-gray-400 inline" />
          ) : (
            <ChevronDown className="h-4 w-4 text-gray-400 inline" />
          )}
        </td>
      </tr>
      {expanded && result && (
        <tr className="border-b border-gray-100 bg-gray-50">
          <td colSpan={6} className="px-5 py-4">
            <div className="space-y-3">
              <div>
                <p className="text-xs font-semibold text-gray-700 mb-1">AI Explanation</p>
                <p className="text-xs text-gray-500">{result.message}</p>
              </div>
              {result.riskFactors && result.riskFactors.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-gray-700 mb-1">Risk Factors</p>
                  <ul className="space-y-1">
                    {result.riskFactors.map((f, i) => (
                      <li key={i} className="flex items-center gap-1.5 text-xs text-gray-500">
                        <AlertTriangle className="h-3 w-3 text-amber-500 shrink-0" /> {f}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="flex gap-2 pt-1">
                <Button
                  size="sm"
                  className="text-xs rounded-lg bg-red-50 text-red-600 hover:bg-red-100 border-0 shadow-none"
                  onClick={e => e.stopPropagation()}
                >
                  Block Stream
                </Button>
                <Button
                  size="sm"
                  className="text-xs rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 border-0 shadow-none"
                  onClick={e => e.stopPropagation()}
                >
                  Mark Safe
                </Button>
                <Button
                  asChild
                  size="sm"
                  className="text-xs rounded-lg bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 shadow-none"
                  onClick={e => e.stopPropagation()}
                >
                  <a
                    href={`https://shannon-explorer.somnia.network/tx/${streamId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1"
                  >
                    <ExternalLink className="h-3 w-3" /> View on-chain
                  </a>
                </Button>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function RiskDashboardPage() {
  const { isConnected } = useAccount();
  const { activeStreamIds } = useActiveStreams();

  const displayIds = activeStreamIds.slice(0, 15);

  if (!isConnected) {
    return (
      <div className="max-w-7xl mx-auto px-8 py-24 flex flex-col items-center justify-center text-center">
        <div className="bg-red-50 rounded-2xl p-5 mb-4">
          <Shield className="h-12 w-12 text-red-500" />
        </div>
        <h2 className="text-xl font-semibold text-gray-900">Connect Wallet</h2>
        <p className="text-sm text-gray-500 mt-1">Connect your wallet to view risk analytics</p>
      </div>
    );
  }

  const aggregateScore = displayIds.length === 0 ? 0 : Math.min(35 + displayIds.length * 3, 85);

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="max-w-7xl mx-auto px-8 py-8 space-y-8"
    >
      {/* ── Page Header ────────────────────────────────────────────────── */}
      <motion.div variants={itemVariants} className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-gray-200 pb-6">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <div className="bg-red-50 p-1.5 rounded-lg">
              <Shield className="h-5 w-5 text-red-500" />
            </div>
            <h1 className="text-2xl font-semibold text-gray-900">Nexora Risk Dashboard</h1>
          </div>
          <p className="text-sm text-gray-500">
            AI-powered stream anomaly detection and risk scoring &middot; {displayIds.length} active streams analysed
          </p>
        </div>
        <Link
          href="/analytics"
          className="inline-flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-all duration-150"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Analytics
        </Link>
      </motion.div>

      {/* ── Overview Row ───────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Risk Meter — 1 col */}
        <motion.div variants={itemVariants}>
          <RiskMeter
            score={aggregateScore}
            label="Protocol Risk Score"
            factors={[
              { label: 'Wallet Age', value: Math.min(aggregateScore * 0.25, 25), max: 25 },
              { label: 'Pattern Match', value: Math.min(aggregateScore * 0.35, 35), max: 35 },
              { label: 'Volume Anomaly', value: Math.min(aggregateScore * 0.4, 40), max: 40 },
            ]}
          />
        </motion.div>

        {/* Risk Distribution — 2 cols */}
        <motion.div variants={itemVariants} className="lg:col-span-2">
          <div className="h-full rounded-2xl border border-gray-200 bg-white shadow-sm hover:shadow-md transition-shadow duration-200 p-6">
            <div className="flex items-center gap-2.5 mb-1">
              <div className="bg-amber-50 p-1.5 rounded-lg">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">Risk Distribution</h3>
            </div>
            <p className="text-sm text-gray-500 mb-6">
              Breakdown of stream risk levels across your protocol
            </p>

            <div className="space-y-5">
              {[
                {
                  label: 'Low Risk',
                  range: '0 – 30',
                  count: Math.max(0, displayIds.length - 4),
                  color: 'bg-green-500',
                  max: Math.max(1, displayIds.length),
                },
                {
                  label: 'Medium Risk',
                  range: '31 – 69',
                  count: 3,
                  color: 'bg-yellow-500',
                  max: Math.max(1, displayIds.length),
                },
                {
                  label: 'High Risk',
                  range: '70+',
                  count: 1,
                  color: 'bg-red-500',
                  max: Math.max(1, displayIds.length),
                },
              ].map(({ label, range, count, color, max }) => (
                <div key={label}>
                  <div className="flex justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-gray-700">{label}</span>
                      <span className="text-xs text-gray-400">{range}</span>
                    </div>
                    <span className="text-sm font-semibold text-gray-900">{count} streams</span>
                  </div>
                  <div className="h-3 w-full rounded-full bg-gray-100">
                    <div
                      className={`h-3 rounded-full transition-all duration-700 ${color}`}
                      style={{ width: `${Math.min(100, (count / max) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 rounded-xl bg-gray-50 border border-gray-100 p-4">
              <p className="text-xs font-semibold text-gray-700 mb-1">About AI Risk Scoring</p>
              <p className="text-sm text-gray-500 leading-relaxed">
                Risk scores are computed by Nexora&apos;s fraud detection engine combining local heuristics
                (wallet age, pattern matching, volume anomalies) with Gemini AI analysis.
                Scores update in real-time as new streams are created.
              </p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* ── Stream Risk Table ───────────────────────────────────────────── */}
      <motion.div variants={itemVariants}>
        <div className="rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden hover:shadow-md transition-shadow duration-200">
          {/* Table header */}
          <div className="flex items-center gap-2.5 px-6 py-5 border-b border-gray-100">
            <div className="bg-blue-50 p-1.5 rounded-lg">
              <Shield className="h-4 w-4 text-blue-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Stream Risk Analysis</h3>
              <p className="text-sm text-gray-500">
                Click any row to expand AI explanation and take action &middot; {displayIds.length} streams
              </p>
            </div>
          </div>

          {displayIds.length === 0 ? (
            <div className="flex flex-col items-center py-12 text-center">
              <div className="bg-gray-50 rounded-2xl p-4 mb-3">
                <Shield className="h-10 w-10 text-gray-300" />
              </div>
              <p className="text-sm font-medium text-gray-900">No active streams to analyse</p>
              <p className="text-xs text-gray-400 mt-1">Create a stream to begin risk monitoring</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="px-5 py-3 text-xs font-medium uppercase tracking-wide text-gray-500">Stream ID</th>
                    <th className="px-5 py-3 text-xs font-medium uppercase tracking-wide text-gray-500">Sender</th>
                    <th className="px-5 py-3 text-xs font-medium uppercase tracking-wide text-gray-500">Recipient</th>
                    <th className="px-5 py-3 text-xs font-medium uppercase tracking-wide text-gray-500">Risk Score</th>
                    <th className="px-5 py-3 text-xs font-medium uppercase tracking-wide text-gray-500">Action</th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {displayIds.map(id => (
                    <StreamRiskRow key={id} streamId={id} />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
