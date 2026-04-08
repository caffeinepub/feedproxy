import { AppBadge } from "@/components/AppBadge";
import { AppButton } from "@/components/AppButton";
import {
  AppCard,
  AppCardHeader,
  AppCardMeta,
  AppCardTitle,
  MetricCard,
} from "@/components/AppCard";
import { EmptyState } from "@/components/EmptyState";
import { StatusDot } from "@/components/StatusDot";
import { Skeleton } from "@/components/ui/skeleton";
import { useCacheStats, useFeeds, useRefreshFeed } from "@/hooks/useBackend";
import {
  type FeedSource,
  formatCacheHitRate,
  formatNumber,
  formatTimestamp,
  getFeedStatus,
} from "@/types";
import { Link } from "@tanstack/react-router";
import {
  Activity,
  AlertCircle,
  Eye,
  RefreshCw,
  Rss,
  TrendingUp,
  Zap,
} from "lucide-react";
import { toast } from "sonner";

function FeedRow({ feed }: { feed: FeedSource }) {
  const refresh = useRefreshFeed();
  const status = getFeedStatus(feed);

  return (
    <tr
      className="table-row-hover border-b border-border/40 last:border-0"
      data-ocid="feed-row"
    >
      <td className="py-2.5 px-3">
        <span className="font-medium text-xs text-foreground font-mono truncate max-w-[160px] block">
          {feed.name}
        </span>
      </td>
      <td className="py-2.5 px-3">
        <span className="text-xs text-muted-foreground font-mono truncate max-w-[180px] block">
          {feed.url}
        </span>
      </td>
      <td className="py-2.5 px-3">
        <StatusDot status={status} />
      </td>
      <td className="py-2.5 px-3 text-right">
        <span className="text-xs font-mono text-muted-foreground">
          {formatTimestamp(feed.lastFetched)}
        </span>
      </td>
      <td className="py-2.5 px-3 text-right">
        <div className="flex items-center gap-1 justify-end">
          <Link to="/feed/$id" params={{ id: feed.id }}>
            <AppButton
              variant="ghost"
              size="icon"
              aria-label={`View articles for ${feed.name}`}
              data-ocid="feed-view-btn"
            >
              <Eye className="w-3 h-3" />
            </AppButton>
          </Link>
          <AppButton
            variant="ghost"
            size="icon"
            loading={refresh.isPending}
            onClick={() =>
              refresh.mutate(feed.id, {
                onSuccess: () => toast.success(`${feed.name} refreshed`),
                onError: (e) => toast.error(e.message),
              })
            }
            aria-label={`Refresh ${feed.name}`}
            data-ocid="feed-refresh-btn"
          >
            <RefreshCw className="w-3 h-3" />
          </AppButton>
        </div>
      </td>
    </tr>
  );
}

export function DashboardPage() {
  const { data: feeds = [], isLoading: feedsLoading } = useFeeds();
  const { data: stats, isLoading: statsLoading } = useCacheStats();

  const liveCount = feeds.filter((f) => getFeedStatus(f) === "live").length;
  const errorCount = feeds.filter((f) => getFeedStatus(f) === "error").length;
  const recentFeeds = feeds.slice(0, 6);

  return (
    <div className="space-y-5 max-w-6xl">
      {/* KPI row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {statsLoading ? (
          (["c1", "c2", "c3", "c4"] as const).map((k) => (
            <Skeleton key={k} className="h-20 rounded-lg" />
          ))
        ) : (
          <>
            <MetricCard
              label="Cache Hit Rate"
              value={stats ? formatCacheHitRate(stats) : "—"}
              subValue={`${formatNumber(stats?.cacheHits ?? 0n)} hits`}
              icon={<TrendingUp className="w-4 h-4" />}
              accentColor="success"
            />
            <MetricCard
              label="Cycle Savings"
              value={formatNumber(stats?.estimatedCycleSavings ?? 0n)}
              subValue="cycles saved"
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
              label="Total Queries"
              value={formatNumber(stats?.totalQueries ?? 0n)}
              subValue="all time"
              icon={<Rss className="w-4 h-4" />}
              accentColor="primary"
            />
          </>
        )}
      </div>

      {/* Active feeds table */}
      <AppCard padding="none">
        <AppCardHeader
          className="px-4 pt-4 pb-3"
          action={
            <div className="flex items-center gap-2">
              {errorCount > 0 && (
                <AppBadge variant="destructive">
                  <AlertCircle className="w-2.5 h-2.5 mr-1" />
                  {errorCount} error{errorCount > 1 ? "s" : ""}
                </AppBadge>
              )}
              <Link to="/feeds">
                <AppButton
                  variant="primary"
                  size="sm"
                  data-ocid="dashboard-add-feed-cta"
                >
                  + Add Feed
                </AppButton>
              </Link>
            </div>
          }
        >
          <AppCardTitle>Active Feed Sources</AppCardTitle>
          <AppCardMeta>
            {liveCount} live · {feeds.length} total
          </AppCardMeta>
        </AppCardHeader>

        {feedsLoading ? (
          <div className="px-4 pb-4 space-y-2">
            {(["r1", "r2", "r3", "r4"] as const).map((k) => (
              <Skeleton key={k} className="h-8 rounded" />
            ))}
          </div>
        ) : recentFeeds.length === 0 ? (
          <EmptyState
            icon={Rss}
            title="No feeds configured"
            description="Add your first feed source to start proxying and caching external data."
            compact
            action={
              <Link to="/feeds">
                <AppButton
                  variant="primary"
                  size="sm"
                  data-ocid="empty-add-feed-btn"
                >
                  Add First Feed
                </AppButton>
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border/60">
                  <th className="text-left py-2 px-3 text-muted-foreground font-medium">
                    Source Name
                  </th>
                  <th className="text-left py-2 px-3 text-muted-foreground font-medium">
                    Origin URL
                  </th>
                  <th className="text-left py-2 px-3 text-muted-foreground font-medium">
                    Status
                  </th>
                  <th className="text-right py-2 px-3 text-muted-foreground font-medium">
                    Last Sync
                  </th>
                  <th className="text-right py-2 px-3 text-muted-foreground font-medium" />
                </tr>
              </thead>
              <tbody>
                {recentFeeds.map((feed) => (
                  <FeedRow key={feed.id} feed={feed} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AppCard>
    </div>
  );
}
