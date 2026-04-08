import { AppButton } from "@/components/AppButton";
import {
  AppCard,
  AppCardHeader,
  AppCardMeta,
  AppCardTitle,
} from "@/components/AppCard";
import { EmptyState } from "@/components/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { useFeeds, useGetFeedItems, useRefreshFeed } from "@/hooks/useBackend";
import { queryKeys } from "@/hooks/useBackend";
import type { FeedItem } from "@/types";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "@tanstack/react-router";
import {
  ArrowLeft,
  Calendar,
  ExternalLink,
  RefreshCw,
  Rss,
} from "lucide-react";
import { toast } from "sonner";

// ─── Article Card ──────────────────────────────────────────────────────────────

function ArticleCard({ item }: { item: FeedItem }) {
  const hasDate = item.pubDate && item.pubDate !== "";
  const snippet = item.description
    ? item.description
        .replace(/<[^>]+>/g, "")
        .trim()
        .slice(0, 200)
    : null;

  return (
    <div
      className="border border-border/40 rounded-lg p-4 bg-card hover:border-border transition-colors"
      data-ocid="article-card"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          {item.link ? (
            <a
              href={item.link}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-start gap-1 text-sm font-medium text-foreground hover:text-primary transition-colors"
              data-ocid="article-link"
            >
              <span className="line-clamp-2">{item.title || "Untitled"}</span>
              <ExternalLink className="w-3 h-3 shrink-0 mt-0.5 opacity-0 group-hover:opacity-60 transition-opacity" />
            </a>
          ) : (
            <span className="text-sm font-medium text-foreground line-clamp-2">
              {item.title || "Untitled"}
            </span>
          )}
          {hasDate && (
            <div className="flex items-center gap-1 mt-1.5 text-xs text-muted-foreground">
              <Calendar className="w-3 h-3" />
              <span>{item.pubDate}</span>
            </div>
          )}
          {snippet && (
            <p className="mt-2 text-xs text-muted-foreground leading-relaxed line-clamp-3">
              {snippet}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Page ──────────────────────────────────────────────────────────────────────

export function FeedViewerPage() {
  const { id } = useParams({ from: "/feed/$id" });
  const { data: feeds = [] } = useFeeds();
  const feed = feeds.find((f) => f.id === id);
  const { data: items = [], isLoading, error } = useGetFeedItems(id);
  const refresh = useRefreshFeed();
  const qc = useQueryClient();

  const handleRefresh = () => {
    refresh.mutate(id, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: queryKeys.feedItems(id) });
        toast.success("Feed refreshed");
      },
      onError: (e) => toast.error(e.message),
    });
  };

  return (
    <div className="space-y-4 max-w-4xl">
      {/* Back nav + header */}
      <div className="flex items-center gap-3">
        <Link to="/feeds">
          <AppButton variant="ghost" size="sm" data-ocid="feed-viewer-back-btn">
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Feeds
          </AppButton>
        </Link>
      </div>

      <AppCard padding="none">
        <AppCardHeader
          className="px-4 pt-4 pb-3"
          action={
            <AppButton
              variant="ghost"
              size="sm"
              onClick={handleRefresh}
              loading={refresh.isPending}
              data-ocid="feed-viewer-refresh-btn"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </AppButton>
          }
        >
          <AppCardTitle>{feed ? feed.name : `Feed #${id}`}</AppCardTitle>
          {feed && (
            <AppCardMeta>
              <span className="font-mono truncate">{feed.url}</span>
            </AppCardMeta>
          )}
        </AppCardHeader>

        <div className="px-4 pb-4">
          {isLoading ? (
            <div className="space-y-3">
              {(["a", "b", "c", "d", "e"] as const).map((k) => (
                <Skeleton key={k} className="h-20 rounded-lg" />
              ))}
            </div>
          ) : error ? (
            <div
              className="rounded-lg bg-destructive/10 border border-destructive/30 p-4 text-sm text-destructive"
              data-ocid="feed-viewer-error"
            >
              <strong>Failed to load articles:</strong>{" "}
              {error instanceof Error ? error.message : "Unknown error"}
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              icon={Rss}
              title="No articles found"
              description="This feed hasn't been fetched yet, or it returned no items. Try refreshing."
              compact
              action={
                <AppButton
                  variant="primary"
                  size="sm"
                  onClick={handleRefresh}
                  loading={refresh.isPending}
                  data-ocid="feed-viewer-empty-refresh-btn"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Fetch Now
                </AppButton>
              }
            />
          ) : (
            <div className="space-y-2.5" data-ocid="article-list">
              <p className="text-xs text-muted-foreground mb-3">
                {items.length} article{items.length !== 1 ? "s" : ""}
              </p>
              {items.map((item, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: items may lack unique keys
                <ArticleCard key={`${item.link}-${i}`} item={item} />
              ))}
            </div>
          )}
        </div>
      </AppCard>
    </div>
  );
}
