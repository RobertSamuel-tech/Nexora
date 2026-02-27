'use client';

import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import OutgoingStreams from '@/components/dashboard/OutgoingStreams';
import IncomingStreams from '@/components/dashboard/IncomingStreams';
import TreasuryOverview from '@/components/dashboard/TreasuryOverview';
import RunwayChart from '@/components/dashboard/RunwayChart';
import RoleSwitcher from '@/components/dashboard/RoleSwitcher';
import AIRecommendationsPanel from '@/components/dashboard/AIRecommendationsPanel';
import StreamTable from '@/components/dashboard/StreamTable';
import LiveStreamFlow from '@/components/ui/LiveStreamFlow';
import { useAccount } from 'wagmi';
import {
  useUserStreams,
  useProtocolStats,
  useActiveStreams,
  useFilteredActiveStreamCount,
  useStreamEvents,
} from '@/hooks/useStreamContract';
import { useCashflow } from '@/hooks/useCashflow';
import { useTreasuryAgent } from '@/hooks/useTreasuryAgent';
import { formatToken } from '@/lib/utils';
import { STT_DECIMALS } from '@/lib/contracts';
import {
  Activity,
  TrendingUp,
  Users,
  Plus,
  Zap,
  BarChart3,
  Shield,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, useMemo } from 'react';
import type { RoleType } from '@/types';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
};
const itemVariants = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };

export default function Dashboard() {
  const { address, isConnected } = useAccount();
  const [mounted, setMounted] = useState(false);
  const [isClient, setIsClient] = useState(false);
  const [role, setRole] = useState<RoleType>('founder');

  useEffect(() => {
    setMounted(true);
    setIsClient(true);
  }, []);

  const { sentStreams, receivedStreams } = useUserStreams(mounted && isClient ? address : undefined);
  const { stats } = useProtocolStats();
  const { activeStreamIds } = useActiveStreams();
  const { recentEvents } = useStreamEvents();

  // Deduplicated union of all the user's streams so we can compute the
  // true active count with time-based filtering (progress < 100 & remaining > 0).
  const allUserStreamIds = useMemo(
    () => Array.from(new Set([...sentStreams, ...receivedStreams])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sentStreams.join(','), receivedStreams.join(',')],
  );
  const { activeCount: filteredActiveCount } = useFilteredActiveStreamCount(allUserStreamIds);

  // AI hooks
  const { prediction, isLoading: cashflowLoading } = useCashflow();
  const { output: agentOutput, isLoading: agentLoading } = useTreasuryAgent();

  // Hydration skeleton
  if (!mounted || !isClient) {
    return (
      <div className="max-w-7xl mx-auto px-8 py-8 animate-pulse space-y-8">
        <div className="h-32 bg-gray-100 rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-28 bg-gray-100 rounded-2xl" />
          ))}
        </div>
        <div className="h-72 bg-gray-100 rounded-2xl" />
      </div>
    );
  }

  // Wallet not connected
  if (!isConnected) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-7xl mx-auto px-8 py-16 text-center"
      >
        <div className="max-w-lg mx-auto">
          <div className="mb-8 flex justify-center">
            <div className="bg-blue-50 rounded-2xl p-5">
              <Zap className="h-16 w-16 text-blue-600" />
            </div>
          </div>
          <h1 className="text-4xl font-semibold text-gray-900 mb-3 tracking-tight">
            Nexora Treasury
          </h1>
          <p className="text-lg text-gray-600 mb-2 font-medium">
            Real-Time Payroll &amp; Smart Cashflow Platform
          </p>
          <p className="text-gray-500 mb-10">
            Connect your wallet to manage on-chain payroll streams, fraud risk monitoring, and
            treasury analytics on Somnia blockchain.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm text-left mb-8">
            {[
              { icon: TrendingUp, color: 'text-blue-600', bg: 'bg-blue-50', text: 'Cashflow forecast' },
              { icon: Shield, color: 'text-red-500', bg: 'bg-red-50', text: 'Real-time fraud risk scoring' },
              { icon: Activity, color: 'text-emerald-600', bg: 'bg-emerald-50', text: 'Autonomous treasury agent' },
            ].map(({ icon: Icon, color, bg, text }) => (
              <div key={text} className="flex items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
                <div className={`${bg} rounded-lg p-2`}>
                  <Icon className={`h-5 w-5 ${color} shrink-0`} />
                </div>
                <span className="text-gray-700 font-medium">{text}</span>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    );
  }

  const streamIds = role === 'founder' ? sentStreams : receivedStreams;

  return (
    <motion.div
      key={`dashboard-${role}`}
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="max-w-7xl mx-auto px-8 py-8 space-y-8"
    >
      {/* ── Header: Role switcher + branding ─────────────────────────── */}
      <motion.div variants={itemVariants} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 tracking-tight">Nexora Treasury</h1>
          <p className="text-sm text-gray-500 mt-1">
            Real-Time Payroll &amp; Smart Cashflow Platform · Somnia Testnet
          </p>
        </div>
        <div className="flex items-center gap-3">
          <RoleSwitcher role={role} onRoleChange={setRole} />
          <Button asChild size="sm" className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-4">
            <Link href="/create">
              <Plus className="h-4 w-4 mr-1" />
              New Stream
            </Link>
          </Button>
        </div>
      </motion.div>

      {/* ── Treasury Overview Stats ───────────────────────────────────── */}
      <motion.div variants={itemVariants}>
        <TreasuryOverview
          prediction={prediction}
          agentOutput={agentOutput}
          activeStreamCount={filteredActiveCount}
          role={role}
          isLoading={cashflowLoading || agentLoading}
        />
      </motion.div>

      {/* ── Main Grid ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left / centre column (2/3 width) */}
        <div className="xl:col-span-2 space-y-6">
          <motion.div variants={itemVariants}>
            <RunwayChart prediction={prediction} isLoading={cashflowLoading} />
          </motion.div>
          <motion.div variants={itemVariants}>
            <LiveStreamFlow hasLiveStreams={filteredActiveCount > 0} />
          </motion.div>
          <motion.div variants={itemVariants}>
            <StreamTable streamIds={streamIds} role={role} />
          </motion.div>
        </div>

        {/* Right column (1/3 width) */}
        <div className="space-y-6">
          <motion.div variants={itemVariants}>
            <AIRecommendationsPanel
              recommendations={agentOutput?.recommendations ?? []}
              isLoading={agentLoading}
              healthScore={agentOutput?.healthScore}
              summary={agentOutput?.summary}
            />
          </motion.div>

          <motion.div variants={itemVariants}>
            <div className="rounded-2xl border border-gray-200 bg-white shadow-sm p-6">
              <div className="flex items-center gap-2 mb-4">
                <div className="bg-blue-50 rounded-lg p-2">
                  <Activity className="h-4 w-4 text-blue-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900">Protocol Stats</h3>
              </div>
              <div className="space-y-4">
                {[
                  { label: 'Total Streams', value: stats?.totalStreams ?? 0, icon: Users },
                  { label: 'Active Streams', value: stats?.activeStreams ?? 0, icon: TrendingUp },
                  {
                    label: 'Total Volume',
                    value: stats?.totalVolume ? `${formatToken(stats.totalVolume, STT_DECIMALS, 2)} STT` : '0 STT',
                    icon: BarChart3,
                  },
                ].map(({ label, value, icon: Icon }) => (
                  <div key={label} className="flex justify-between items-center">
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <Icon className="h-3.5 w-3.5" />
                      {label}
                    </div>
                    <span className="text-sm font-semibold text-gray-900">{String(value)}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>

          <motion.div variants={itemVariants}>
            <div className="rounded-2xl border border-gray-200 bg-white shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
              <div className="flex flex-col gap-2">
                {[
                  { href: '/create', icon: Plus, label: 'Create Stream' },
                  { href: '/templates', icon: BarChart3, label: 'Templates' },
                  { href: '/analytics', icon: TrendingUp, label: 'Analytics' },
                  { href: '/analytics/risk', icon: Shield, label: 'Risk Dashboard' },
                ].map(({ href, icon: Icon, label }) => (
                  <Link
                    key={href}
                    href={href}
                    className="flex items-center gap-3 w-full bg-white border border-gray-200 rounded-xl py-3 px-4 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-all duration-150"
                  >
                    <Icon className="h-4 w-4 text-gray-500" />
                    {label}
                  </Link>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* ── Recent Activity ───────────────────────────────────────────── */}
      {recentEvents && recentEvents.length > 0 && (
        <motion.div variants={itemVariants}>
          <div className="rounded-2xl border border-gray-200 bg-white shadow-sm p-6">
            <div className="flex items-center gap-2 mb-1">
              <Activity className="h-5 w-5 text-blue-600" />
              <h3 className="text-lg font-semibold text-gray-900">Recent Activity</h3>
            </div>
            <p className="text-sm text-gray-500 mb-4">Latest stream events in real-time</p>
            <div className="space-y-2">
              {recentEvents.slice(0, 5).map((event, index) => (
                <div
                  key={`${event.transactionHash}-${index}`}
                  className="flex items-center justify-between rounded-xl bg-gray-50 border border-gray-100 p-4"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`h-2 w-2 rounded-full animate-pulse ${
                        event.type === 'StreamCreated'
                          ? 'bg-emerald-500'
                          : event.type === 'Withdrawn'
                          ? 'bg-sky-500'
                          : 'bg-red-500'
                      }`}
                    />
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {event.type === 'StreamCreated'
                          ? 'Stream Created'
                          : event.type === 'Withdrawn'
                          ? 'Funds Withdrawn'
                          : 'Stream Cancelled'}
                      </p>
                      <p className="text-xs text-gray-500">
                        Stream #{event.args?.streamId?.toString() ?? '—'}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-gray-500 bg-white border border-gray-200 rounded-full px-3 py-1">
                    {new Date(event.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      )}

      {/* ── Classic Stream Cards (detailed view) ─────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <motion.div variants={itemVariants}>
          <OutgoingStreams streamIds={sentStreams} />
        </motion.div>

        <motion.div variants={itemVariants}>
          <IncomingStreams streamIds={receivedStreams} />
        </motion.div>
      </div>
    </motion.div>
  );
}