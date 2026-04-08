import { AppButton } from "@/components/AppButton";
import {
  AppCard,
  AppCardMeta,
  AppCardTitle,
  MetricCard,
} from "@/components/AppCard";
import { Skeleton } from "@/components/ui/skeleton";
import { useCacheStats, useFeeds } from "@/hooks/useBackend";
import { queryKeys } from "@/hooks/useBackend";
import {
  formatCacheHitRate,
  formatNumber,
  formatTimestamp,
  getFeedStatus,
} from "@/types";
import { useQueryClient } from "@tanstack/react-query";
import { Activity, Database, RefreshCw, TrendingUp, Zap } from "lucide-react";
import { toast } from "sonner";

function StatRow({
  label,
  value,
  mono = false,
}: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-border/40 last:border-0">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span
        className={`text-xs font-medium text-foreground ${mono ? "font-mono" : ""}`}
      >
        {value}
      </span>
    </div>
  );
}

export function StatsPage() {
  const { data: stats, isLoading: statsLoading } = useCacheStats();
  const { data: feeds = [], isLoading: feedsLoading } = useFeeds();
  const qc = useQueryClient();

  const liveCount = feeds.filter((f) => getFeedStatus(f) === "live").length;
  const errorCount = feeds.filter((f) => getFeedStatus(f) === "error").length;
  const pausedCount = feeds.filter((f) => getFeedStatus(f) === "paused").length;

  const handleRefresh = () => {
    qc.invalidateQueries({ queryKey: queryKeys.cacheStats });
    qc.invalidateQueries({ queryKey: queryKeys.feeds });
    toast.success("Stats refreshed");
  };

  return (
    <div className="space-y-5 max-w-4xl">
      {/* Header action */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display font-semibold text-base text-foreground">
            Cache Statistics
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Real-time performance metrics. Refreshes every 15 seconds.
          </p>
        </div>
        <AppButton
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          data-ocid="stats-refresh-btn"
        >
          <RefreshCw className="w-3 h-3" />
          Refresh
        </AppButton>
      </div>

      {/* KPI grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {statsLoading ? (
          (["s1", "s2", "s3", "s4"] as const).map((k) => (
            <Skeleton key={k} className="h-20 rounded-lg" />
          ))
        ) : (
          <>
            <MetricCard
              label="Cache Hit Rate"
              value={stats ? formatCacheHitRate(stats) : "—"}
              subValue={`of ${formatNumber(stats?.totalQueries ?? 0n)} queries`}
              icon={<TrendingUp className="w-4 h-4" />}
              accentColor="success"
            />
            <MetricCard
              label="Cycle Savings"
              value={formatNumber(stats?.estimatedCycleSavings ?? 0n)}
              subValue="total cycles saved"
              icon={<Zap className="w-4 h-4" />}
              accentColor="warning"
            />
            <MetricCard
              label="Cache Misses"
              value={formatNumber(stats?.cacheMisses ?? 0n)}
              subValue="total misses"
              icon={<Activity className="w-4 h-4" />}
              accentColor="primary"
            />
            <MetricCard
              label="Active Feeds"
              value={String(
                feeds.filter((f) => getFeedStatus(f) === "live").length,
              )}
              subValue="feeds live now"
              icon={<Database className="w-4 h-4" />}
              accentColor="primary"
            />
          </>
        )}
      </div>

      {/* Two-column detail */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Request breakdown */}
        <AppCard padding="md">
          <div className="mb-3">
            <AppCardTitle>Request Breakdown</AppCardTitle>
            <AppCardMeta>Cache efficiency over all-time queries</AppCardMeta>
          </div>
          {statsLoading ? (
            <div className="space-y-2">
              {(["b1", "b2", "b3", "b4", "b5"] as const).map((k) => (
                <Skeleton key={k} className="h-7 rounded" />
              ))}
            </div>
          ) : (
            <div>
              <StatRow
                label="Total Queries"
                value={formatNumber(stats?.totalQueries ?? 0n)}
                mono
              />
              <StatRow
                label="Cache Hits"
                value={formatNumber(stats?.cacheHits ?? 0n)}
                mono
              />
              <StatRow
                label="Cache Misses"
                value={formatNumber(stats?.cacheMisses ?? 0n)}
                mono
              />
              <StatRow
                label="Hit Rate"
                value={stats ? formatCacheHitRate(stats) : "—"}
                mono
              />
              <StatRow
                label="Estimated Cycle Savings"
                value={formatNumber(stats?.estimatedCycleSavings ?? 0n)}
                mono
              />
            </div>
          )}
        </AppCard>

        {/* Feed health */}
        <AppCard padding="md">
          <div className="mb-3">
            <AppCardTitle>Feed Health</AppCardTitle>
            <AppCardMeta>
              Current status across all configured feeds
            </AppCardMeta>
          </div>
          {feedsLoading ? (
            <div className="space-y-2">
              {(["h1", "h2", "h3", "h4", "h5"] as const).map((k) => (
                <Skeleton key={k} className="h-7 rounded" />
              ))}
            </div>
          ) : (
            <div>
              <StatRow label="Total Feeds" value={String(feeds.length)} mono />
              <StatRow label="Live" value={String(liveCount)} mono />
              <StatRow label="Paused" value={String(pausedCount)} mono />
              <StatRow label="Error" value={String(errorCount)} mono />
              {feeds.length > 0 && (
                <StatRow
                  label="Last Activity"
                  value={formatTimestamp(
                    feeds
                      .map((f) => f.lastFetched)
                      .filter((t): t is bigint => t !== null)
                      .sort((a, b) => (a > b ? -1 : 1))[0] ?? null,
                  )}
                />
              )}
            </div>
          )}
        </AppCard>
      </div>
    </div>
  );
}
