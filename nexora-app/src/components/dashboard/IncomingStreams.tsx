'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import {
  useStreamInfo,
  useRealTimeBalance,
  useWithdrawFromStream,
  useCancelStream,
} from '@/hooks/useStreamContract';
import { useAccount } from 'wagmi';
import {
  formatAddress,
  formatDuration,
  formatTimeRemaining,
  formatToken,
  calculateProgress,
  getStreamTypeIcon,
} from '@/lib/utils';
import {
  TrendingUp,
  Download,
  X,
  ExternalLink,
  ChevronDown,
  ArrowDownLeft,
} from 'lucide-react';
import { NETWORK_CONFIG, STT_DECIMALS } from '@/lib/contracts';

interface IncomingStreamsProps {
  streamIds?: number[];
}

/* ─── Single stream item ──────────────────────────────────────────────────── */
function IncomingStreamItem({ streamId }: { streamId: number }) {
  const [expanded, setExpanded] = useState(false);
  const { address } = useAccount();

  const { streamInfo, isLoading, refetch: refetchStreamInfo } = useStreamInfo(streamId);
  const { balance: realTimeBalance, refetchBalance } = useRealTimeBalance(streamId);
  const { withdrawFromStream, isPending: isWithdrawing } = useWithdrawFromStream();
  const { cancelStream, isPending: isCancelling } = useCancelStream();

  const handleWithdraw = async () => {
    try {
      await withdrawFromStream(streamId);
      refetchStreamInfo();
      refetchBalance();
      setTimeout(() => {
        refetchStreamInfo();
        refetchBalance();
      }, 2000);
    } catch (error) {
      console.error('Withdraw failed:', error);
    }
  };

  const handleCancel = async () => {
    try {
      await cancelStream(streamId);
      refetchStreamInfo();
      refetchBalance();
    } catch (error) {
      console.error('Cancel failed:', error);
    }
  };

  /* ── Loading skeleton ─────────────────────────────────────────────── */
  if (isLoading) {
    return (
      <div className="animate-pulse rounded-xl border border-gray-200 bg-gray-50 h-16" />
    );
  }

  if (!streamInfo) return null;

  const progress = calculateProgress(
    Number(streamInfo.startTime),
    Number(streamInfo.stopTime)
  );
  const isCompleted = progress >= 100;
  const withdrawableAmount = realTimeBalance;
  const canWithdraw =
    withdrawableAmount != null && withdrawableAmount > 0n && streamInfo.isActive;
  const canCancel =
    (address === streamInfo.sender || address === streamInfo.recipient) &&
    streamInfo.isActive &&
    !isCompleted;
  const streamTypeIcon = getStreamTypeIcon(streamInfo.streamType);

  /* ── Shared detail panel ──────────────────────────────────────────── */
  const DetailPanel = ({ inCard, completed = false }: { inCard: boolean; completed?: boolean }) => (
    <div className={inCard ? 'space-y-4' : 'bg-gray-50 rounded-xl p-5 border border-gray-200 mt-3 space-y-4'}>
      {/* Balance box */}
      <div className="p-4 rounded-xl bg-white border border-gray-200">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs font-medium uppercase tracking-wide text-gray-500">
            Available to Withdraw
          </span>
          {streamInfo.isActive && !completed && (
            <div className="flex items-center gap-1 text-xs text-green-600">
              <TrendingUp className="h-3 w-3" />
              <span>Live</span>
            </div>
          )}
        </div>
        <div className="flex items-end gap-2 mt-1">
          <span
            className={`text-2xl font-semibold ${
              completed ? 'text-gray-900' : 'text-green-600'
            } ${
              streamInfo.isActive && !completed ? 'animate-pulse-balance' : ''
            }`}
          >
            {formatToken(withdrawableAmount ?? 0n, STT_DECIMALS, 4)}
          </span>
          <span className="text-sm text-gray-400 mb-0.5">STT</span>
        </div>
        <div className="text-xs text-gray-400 mt-0.5">
          Total: {formatToken(streamInfo.totalAmount, STT_DECIMALS)} STT
        </div>
      </div>

      {/* Duration / Remaining */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-xl border border-gray-200 p-3">
          <p className="text-xs text-gray-400 mb-1">Duration</p>
          <p className="text-sm font-medium text-gray-900">
            {formatDuration(Number(streamInfo.stopTime - streamInfo.startTime))}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-3">
          <div className="flex items-center justify-between mb-1">
            <p className="text-xs text-gray-400">Remaining</p>
            {completed && (
              <span className="bg-gray-100 text-gray-500 text-xs px-2 py-0.5 rounded-full font-medium">
                Completed
              </span>
            )}
          </div>
          <p className="text-sm font-medium text-gray-900">
            {formatTimeRemaining(Number(streamInfo.stopTime))}
          </p>
        </div>
      </div>

      {/* Flow rate */}
      <div className="bg-white rounded-xl border border-gray-200 p-3">
        <p className="text-xs text-gray-400 mb-1">Flow Rate</p>
        <p className="text-sm font-mono font-medium text-gray-900">
          {formatToken(streamInfo.flowRate * 3600n, STT_DECIMALS, 6)} STT/hour
        </p>
      </div>

      {/* Progress */}
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs text-gray-500">
          <span>Progress</span>
          <span>{Math.round(progress)}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className={`h-2 rounded-full transition-all duration-700 ${
              completed
                ? 'bg-gray-400'
                : streamInfo.isActive
                ? 'bg-green-500'
                : 'bg-gray-300'
            }`}
            style={{ width: `${Math.min(progress, 100)}%` }}
          />
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2 pt-1">
        {canWithdraw && (
          <Button
            onClick={handleWithdraw}
            disabled={isWithdrawing}
            size="sm"
            className={`flex-1 rounded-xl text-white ${
              completed
                ? 'bg-gray-900 hover:bg-black'
                : 'bg-green-600 hover:bg-green-700'
            }`}
          >
            <Download className="h-4 w-4 mr-1.5" />
            {isWithdrawing
              ? 'Withdrawing…'
              : `Withdraw ${formatToken(withdrawableAmount!, STT_DECIMALS, 4)} STT`}
          </Button>
        )}
        {canCancel && (
          <Button
            onClick={handleCancel}
            disabled={isCancelling}
            size="sm"
            variant="destructive"
            className={`rounded-xl ${canWithdraw ? '' : 'flex-1'}`}
          >
            <X className="h-4 w-4 mr-1.5" />
            {isCancelling ? 'Cancelling…' : 'Cancel'}
          </Button>
        )}
        <Button
          variant="outline"
          size="sm"
          className="rounded-xl border-gray-200"
          asChild
        >
          <a
            href={`${NETWORK_CONFIG.BLOCK_EXPLORER}/tx/${streamId}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink className="h-4 w-4" />
          </a>
        </Button>
      </div>
    </div>
  );

  /* ── Completed stream — neutral archived card ────────────────────── */
  if (streamInfo.isActive && isCompleted) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-gray-50 shadow-sm p-6 space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="text-xl">{streamTypeIcon}</span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-gray-900">
                  Stream #{streamId}
                </span>
                <span className="text-xs text-gray-400 capitalize bg-gray-200 px-2 py-0.5 rounded-full">
                  {streamInfo.streamType}
                </span>
              </div>
              {streamInfo.description && (
                <p className="text-xs text-gray-400 mt-0.5">{streamInfo.description}</p>
              )}
            </div>
          </div>
          <span className="bg-gray-100 text-gray-500 text-xs px-2 py-1 rounded-full font-medium">
            Ended
          </span>
        </div>
        <p className="text-xs text-gray-400">
          From <span className="font-mono text-gray-600">{formatAddress(streamInfo.sender)}</span>
        </p>
        <DetailPanel inCard={true} completed={true} />
      </div>
    );
  }

  /* ── Active stream — hero card with green left border ─────────────── */
  if (streamInfo.isActive) {
    return (
      <div className="rounded-xl border border-gray-200 border-l-4 border-l-green-500 bg-white overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <span className="text-xl">{streamTypeIcon}</span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-gray-900">
                  Stream #{streamId}
                </span>
                <span className="bg-green-50 text-green-600 px-2 py-1 text-xs rounded-full font-medium">
                  Active
                </span>
                <span className="text-xs text-gray-400 capitalize bg-gray-100 px-2 py-0.5 rounded-full">
                  {streamInfo.streamType}
                </span>
              </div>
              {streamInfo.description && (
                <p className="text-xs text-gray-400 mt-0.5">{streamInfo.description}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-green-600 font-medium shrink-0">
            <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
            Live
          </div>
        </div>

        {/* Sender */}
        <div className="px-5 pt-3 text-xs text-gray-400">
          From <span className="font-mono text-gray-600">{formatAddress(streamInfo.sender)}</span>
        </div>

        {/* Detail panel inline */}
        <div className="p-5">
          <DetailPanel inCard={true} />
        </div>
      </div>
    );
  }

  /* ── Ended stream — compact row with accordion expand ─────────────── */
  return (
    <div>
      <button
        onClick={() => setExpanded(v => !v)}
        className="flex justify-between items-center w-full py-3 px-4 border-b border-gray-100 hover:bg-gray-50 cursor-pointer transition-all duration-150 text-left"
      >
        {/* Left: id + type + sender */}
        <div className="flex items-center gap-3">
          <span className="text-base">{streamTypeIcon}</span>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-gray-700">Stream #{streamId}</span>
              <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full capitalize">
                {streamInfo.streamType}
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-0.5">
              From {formatAddress(streamInfo.sender)}
            </p>
          </div>
        </div>

        {/* Right: ended badge + chevron */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs bg-gray-100 text-gray-400 px-2 py-1 rounded-full">
            Ended
          </span>
          <ChevronDown
            className={`h-4 w-4 text-gray-400 transition-transform duration-200 ${
              expanded ? 'rotate-180' : ''
            }`}
          />
        </div>
      </button>

      {/* Accordion body */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4">
              <DetailPanel inCard={false} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─── Main export ─────────────────────────────────────────────────────────── */
export default function IncomingStreams({ streamIds }: IncomingStreamsProps) {
  if (!streamIds || streamIds.length === 0) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white shadow-sm p-6">
        <div className="flex items-center gap-2 mb-1">
          <ArrowDownLeft className="h-5 w-5 text-emerald-500" />
          <h3 className="text-lg font-semibold text-gray-900">Incoming Streams</h3>
          <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">0</span>
        </div>
        <p className="text-sm text-gray-500 mb-6">Payments streaming to you</p>
        <div className="flex flex-col items-center py-8 text-center">
          <div className="bg-emerald-50 rounded-2xl p-4 mb-3">
            <ArrowDownLeft className="h-8 w-8 text-emerald-400" />
          </div>
          <p className="text-sm font-medium text-gray-900">No incoming streams yet</p>
          <p className="text-xs text-gray-500 mt-1">Share your address to receive streams</p>
        </div>
      </div>
    );
  }

  const reversedIds = [...streamIds].reverse();

  return (
    <div className="rounded-2xl border border-gray-200 bg-white shadow-sm p-6">
      {/* Section header */}
      <div className="flex items-center gap-2 mb-1">
        <ArrowDownLeft className="h-5 w-5 text-emerald-500" />
        <h3 className="text-lg font-semibold text-gray-900">Incoming Streams</h3>
        <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
          {streamIds.length}
        </span>
      </div>
      <p className="text-sm text-gray-500 mb-6">Payments streaming to you</p>

      {/* Stream items */}
      <div className="space-y-4">
        {reversedIds.map(id => (
          <IncomingStreamItem key={id} streamId={id} />
        ))}
      </div>
    </div>
  );
}
