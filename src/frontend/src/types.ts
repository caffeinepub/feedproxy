// ─── Feed Types ────────────────────────────────────────────────────────────────

export type FeedId = string; // bigint from backend, converted to string for display

/** Feed types supported by the backend: RSS, Atom, JSON, HTML, API */
export type FeedType = "rss" | "atom" | "json" | "html" | "api";

export interface FeedSource {
  id: FeedId;
  name: string;
  url: string;
  feedType: FeedType;
  cacheTTLSeconds: number;
  enabled: boolean;
  lastFetched: bigint | null; // nanoseconds timestamp or null
  lastStatus: string;
}

export interface FeedResponse {
  content: string;
  contentType: string;
  fetchedAt: bigint; // nanoseconds
  fromCache: boolean;
  status: string;
}

// ─── Cache Stats ───────────────────────────────────────────────────────────────

export interface CacheStats {
  totalQueries: bigint;
  cacheHits: bigint;
  cacheMisses: bigint;
  estimatedCycleSavings: bigint;
}

// ─── Whitelist ─────────────────────────────────────────────────────────────────

export interface WhitelistInfo {
  enabled: boolean;
  principals: string[];
}

// ─── Feed Items ────────────────────────────────────────────────────────────────

export interface FeedItem {
  title: string;
  link: string;
  description: string;
  pubDate: string;
  imageUrl?: string;
}

// ─── UI Helpers ────────────────────────────────────────────────────────────────

export type FeedStatus = "live" | "paused" | "error" | "pending";

export function getFeedStatus(feed: FeedSource): FeedStatus {
  if (!feed.enabled) return "paused";
  if (
    feed.lastStatus !== "ok" &&
    feed.lastStatus !== "never fetched" &&
    feed.lastStatus !== ""
  )
    return "error";
  if (feed.lastFetched === null) return "pending";
  return "live";
}

export function formatTimestamp(ns: bigint | null): string {
  if (ns === null) return "Never";
  const ms = Number(ns) / 1_000_000;
  return new Date(ms).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatNumber(n: bigint | number): string {
  const num = typeof n === "bigint" ? Number(n) : n;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return num.toString();
}

export function formatCacheHitRate(stats: CacheStats): string {
  const total = Number(stats.totalQueries);
  if (total === 0) return "0%";
  const rate = (Number(stats.cacheHits) / total) * 100;
  return `${rate.toFixed(1)}%`;
}
