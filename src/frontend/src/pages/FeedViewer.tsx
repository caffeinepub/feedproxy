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
  Image,
  Newspaper,
  RefreshCw,
  Rss,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

// ─── Article Thumbnail ─────────────────────────────────────────────────────────

function ArticleThumbnail({ src, alt }: { src?: string; alt: string }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="shrink-0 w-full h-40 sm:w-[120px] sm:h-[80px] rounded-md bg-muted/60 flex items-center justify-center">
        <Newspaper className="w-5 h-5 text-muted-foreground/30" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className="shrink-0 w-full h-40 sm:w-[120px] sm:h-[80px] object-cover rounded-md bg-muted/60"
    />
  );
}

// ─── Article Card ──────────────────────────────────────────────────────────────

function ArticleCard({ item }: { item: FeedItem }) {
  const hasDate = item.pubDate && item.pubDate !== "";
  const snippet = item.description
    ? item.description
        .replace(/<[^>]+>/g, "")
        .trim()
        .slice(0, 220)
    : null;

  const cardContent = (
    <div
      className="border border-border/40 rounded-lg bg-card hover:border-border hover:shadow-sm transition-all duration-200 overflow-hidden cursor-pointer"
      data-ocid="article-card"
    >
      {/* Mobile: image on top; Desktop: image on left */}
      <div className="flex flex-col sm:flex-row gap-0 sm:gap-3 sm:p-4">
        {/* Thumbnail — full-width on mobile, fixed sidebar on desktop */}
        <div className="sm:shrink-0">
          <div className="sm:hidden">
            {item.imageUrl ? (
              <ArticleThumbnailFull src={item.imageUrl} alt={item.title} />
            ) : null}
          </div>
          <div className="hidden sm:block">
            <ArticleThumbnail src={item.imageUrl} alt={item.title} />
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0 p-3 sm:p-0">
          <div className="flex items-start justify-between gap-2">
            <span className="text-sm font-medium text-foreground line-clamp-2 leading-snug">
              {item.title || "Untitled"}
            </span>
            {item.link && (
              <ExternalLink className="w-3.5 h-3.5 shrink-0 text-muted-foreground/50 mt-0.5" />
            )}
          </div>
          {hasDate && (
            <div className="flex items-center gap-1 mt-1.5 text-xs text-muted-foreground">
              <Calendar className="w-3 h-3" />
              <span>{item.pubDate}</span>
            </div>
          )}
          {snippet && (
            <p className="mt-2 text-xs text-muted-foreground leading-relaxed line-clamp-2">
              {snippet}
            </p>
          )}
        </div>
      </div>
    </div>
  );

  if (item.link) {
    return (
      <a
        href={item.link}
        target="_blank"
        rel="noopener noreferrer"
        className="block"
        data-ocid="article-link"
      >
        {cardContent}
      </a>
    );
  }

  return cardContent;
}

// Full-width thumbnail for mobile (lazy loaded)
function ArticleThumbnailFull({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className="w-full h-44 object-cover"
      loading="lazy"
    />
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

  const withThumbnail = items.filter((i) => i.imageUrl).length;

  return (
    <div className="space-y-4 max-w-4xl">
      {/* Back nav */}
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
                <Skeleton key={k} className="h-24 rounded-lg" />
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
              description="This feed hasn't been fetched yet, or returned no items. Try refreshing."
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
              <div className="flex items-center gap-3 mb-3">
                <p className="text-xs text-muted-foreground">
                  {items.length} article{items.length !== 1 ? "s" : ""}
                  {withThumbnail > 0 && (
                    <span className="ml-1.5 inline-flex items-center gap-0.5">
                      · <Image className="w-3 h-3 inline" /> {withThumbnail}{" "}
                      with thumbnail
                    </span>
                  )}
                </p>
              </div>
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
