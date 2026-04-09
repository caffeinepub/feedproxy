import { createActor } from "@/backend";
import type {
  CacheStats,
  FeedId,
  FeedItem,
  FeedResponse,
  FeedSource,
  FeedType,
  WhitelistInfo,
} from "@/types";
import { useActor } from "@caffeineai/core-infrastructure";
import type { Principal } from "@icp-sdk/core/principal";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

// ─── Query Keys ────────────────────────────────────────────────────────────────

export const queryKeys = {
  feeds: ["feeds"] as const,
  feed: (id: FeedId) => ["feed", id] as const,
  feedItems: (id: FeedId) => ["feedItems", id] as const,
  cacheStats: ["cacheStats"] as const,
  whitelist: ["whitelist"] as const,
};

// ─── FeedType mapping ─────────────────────────────────────────────────────────
// Backend uses Motoko variant objects: { RSS: null }, { Atom: null }, { JSON_: null }, { HTML: null }, { API: null }
// Frontend uses lowercase strings: 'rss', 'atom', 'json', 'html', 'api'

type BackendFeedType =
  | { RSS: null }
  | { Atom: null }
  | { JSON_: null }
  | { HTML: null }
  | { API: null };

function toBackendFeedType(ft: FeedType): BackendFeedType {
  switch (ft) {
    case "rss":
      return { RSS: null };
    case "atom":
      return { Atom: null };
    case "json":
      return { JSON_: null };
    case "html":
      return { HTML: null };
    case "api":
      return { API: null };
  }
}

function fromBackendFeedType(ft: BackendFeedType): FeedType {
  if ("RSS" in ft) return "rss";
  if ("Atom" in ft) return "atom";
  if ("JSON_" in ft) return "json";
  if ("HTML" in ft) return "html";
  if ("API" in ft) return "api";
  return "rss"; // fallback
}

// ─── FeedSource mapping ───────────────────────────────────────────────────────

interface BackendFeedSource {
  id: bigint;
  name: string;
  url: string;
  feedType: BackendFeedType;
  cacheTTLSeconds: bigint;
  enabled: boolean;
  lastFetched?: bigint;
  lastStatus: string;
}

function mapFeedSource(fs: BackendFeedSource): FeedSource {
  return {
    id: fs.id.toString(),
    name: fs.name,
    url: fs.url,
    feedType: fromBackendFeedType(fs.feedType),
    cacheTTLSeconds: Number(fs.cacheTTLSeconds),
    enabled: fs.enabled,
    lastFetched: fs.lastFetched !== undefined ? fs.lastFetched : null,
    lastStatus: fs.lastStatus,
  };
}

// ─── Feed Queries ──────────────────────────────────────────────────────────────

export function useFeeds() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<FeedSource[]>({
    queryKey: queryKeys.feeds,
    queryFn: async () => {
      if (!actor) return [];
      const result = await (
        actor as unknown as { getAllFeeds: () => Promise<BackendFeedSource[]> }
      ).getAllFeeds();
      return result.map(mapFeedSource);
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 30_000,
  });
}

export function useCacheStats() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<CacheStats>({
    queryKey: queryKeys.cacheStats,
    queryFn: async () => {
      if (!actor) return defaultCacheStats();
      const result = await (
        actor as unknown as { getCacheStats: () => Promise<CacheStats> }
      ).getCacheStats();
      return result;
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 15_000,
  });
}

export function useWhitelist() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<WhitelistInfo>({
    queryKey: queryKeys.whitelist,
    queryFn: async () => {
      if (!actor) return { enabled: false, principals: [] };
      const result = await (
        actor as unknown as {
          getWhitelist: () => Promise<{
            enabled: boolean;
            principals: Principal[];
          }>;
        }
      ).getWhitelist();
      return {
        enabled: result.enabled,
        principals: result.principals.map((p) => p.toString()),
      };
    },
    enabled: !!actor && !isFetching,
  });
}

// ─── Feed Mutations ────────────────────────────────────────────────────────────

export function useAddFeed() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: {
      name: string;
      url: string;
      feedType: FeedType;
      cacheTTLSeconds: number;
    }) => {
      if (!actor) throw new Error("Actor not ready");
      const a = actor as unknown as {
        addFeed: (
          name: string,
          url: string,
          feedType: BackendFeedType,
          ttl: bigint,
        ) => Promise<bigint>;
      };
      // addFeed returns FeedId (bigint) directly — no Result wrapping
      const feedId = await a.addFeed(
        args.name,
        args.url,
        toBackendFeedType(args.feedType),
        BigInt(args.cacheTTLSeconds),
      );
      return feedId.toString() as FeedId;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.feeds }),
  });
}

export function useRemoveFeed() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: FeedId) => {
      if (!actor) throw new Error("Actor not ready");
      const a = actor as unknown as {
        removeFeed: (id: bigint) => Promise<boolean>;
      };
      const ok = await a.removeFeed(BigInt(id));
      if (!ok) throw new Error("Feed not found");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.feeds }),
  });
}

export function useUpdateFeed() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: {
      id: FeedId;
      name: string;
      url: string;
      feedType: FeedType;
      cacheTTLSeconds: number;
    }) => {
      if (!actor) throw new Error("Actor not ready");
      const a = actor as unknown as {
        updateFeed: (
          id: bigint,
          name: string,
          url: string,
          feedType: BackendFeedType,
          ttl: bigint,
        ) => Promise<boolean>;
      };
      const ok = await a.updateFeed(
        BigInt(args.id),
        args.name,
        args.url,
        toBackendFeedType(args.feedType),
        BigInt(args.cacheTTLSeconds),
      );
      if (!ok) throw new Error("Feed not found or update failed");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.feeds }),
  });
}

export function useToggleFeed() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: { id: FeedId; enabled: boolean }) => {
      if (!actor) throw new Error("Actor not ready");
      const a = actor as unknown as {
        toggleFeed: (id: bigint, enabled: boolean) => Promise<boolean>;
      };
      const ok = await a.toggleFeed(BigInt(args.id), args.enabled);
      if (!ok) throw new Error("Feed not found");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.feeds }),
  });
}

export function useRefreshFeed() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: FeedId) => {
      if (!actor) throw new Error("Actor not ready");
      const a = actor as unknown as {
        refreshFeed: (id: bigint) => Promise<FeedResponse>;
      };
      return await a.refreshFeed(BigInt(id));
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.feeds }),
  });
}

export function useFetchFeed() {
  const { actor } = useActor(createActor);
  return useMutation({
    mutationFn: async (id: FeedId) => {
      if (!actor) throw new Error("Actor not ready");
      const a = actor as unknown as {
        fetchFeed: (id: bigint) => Promise<FeedResponse>;
      };
      return await a.fetchFeed(BigInt(id));
    },
  });
}

// ─── Feed Items ────────────────────────────────────────────────────────────────

interface BackendFeedItem {
  title: string;
  link: string;
  description: string;
  pubDate: string;
  imageUrl?: string;
}

function mapFeedItem(item: BackendFeedItem): FeedItem {
  return {
    title: item.title,
    link: item.link,
    description: item.description,
    pubDate: item.pubDate,
    imageUrl: item.imageUrl ?? undefined,
  };
}

export function useGetFeedItems(feedId: FeedId | undefined) {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<FeedItem[]>({
    queryKey: feedId ? queryKeys.feedItems(feedId) : ["feedItems", "none"],
    queryFn: async () => {
      if (!actor || !feedId) return [];
      const a = actor as unknown as {
        getFeedItems: (
          id: bigint,
        ) => Promise<
          | { __kind__: "ok"; ok: BackendFeedItem[] }
          | { __kind__: "err"; err: string }
        >;
      };
      const result = await a.getFeedItems(BigInt(feedId));
      if (result.__kind__ === "err") throw new Error(result.err);
      return result.ok.map(mapFeedItem);
    },
    enabled: !!actor && !isFetching && !!feedId,
  });
}

// ─── Preview Feed (by URL — no saved feed ID needed) ──────────────────────────

export function usePreviewFeed() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (args: {
      url: string;
      feedType: FeedType;
    }): Promise<FeedItem[]> => {
      if (!actor) throw new Error("Actor not ready");
      // We add a temporary feed, fetch its items, then remove it
      const a = actor as unknown as {
        addFeed: (
          name: string,
          url: string,
          feedType: BackendFeedType,
          ttl: bigint,
        ) => Promise<bigint>;
        getFeedItems: (
          id: bigint,
        ) => Promise<
          | { __kind__: "ok"; ok: BackendFeedItem[] }
          | { __kind__: "err"; err: string }
        >;
        removeFeed: (id: bigint) => Promise<boolean>;
      };
      const feedId = await a.addFeed(
        `__preview_${Date.now()}`,
        args.url,
        toBackendFeedType(args.feedType),
        BigInt(60),
      );
      try {
        const result = await a.getFeedItems(feedId);
        if (result.__kind__ === "err") throw new Error(result.err);
        return result.ok.map(mapFeedItem);
      } finally {
        await a.removeFeed(feedId).catch(() => undefined);
        queryClient.invalidateQueries({ queryKey: queryKeys.feeds });
      }
    },
  });
}

// ─── Whitelist Mutations ───────────────────────────────────────────────────────

export function useAddToWhitelist() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (principalText: string) => {
      if (!actor) throw new Error("Actor not ready");
      const { Principal } = await import("@icp-sdk/core/principal");
      const a = actor as unknown as {
        addToWhitelist: (p: Principal) => Promise<void>;
      };
      await a.addToWhitelist(Principal.fromText(principalText));
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.whitelist }),
  });
}

export function useRemoveFromWhitelist() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (principalText: string) => {
      if (!actor) throw new Error("Actor not ready");
      const { Principal } = await import("@icp-sdk/core/principal");
      const a = actor as unknown as {
        removeFromWhitelist: (p: Principal) => Promise<void>;
      };
      await a.removeFromWhitelist(Principal.fromText(principalText));
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.whitelist }),
  });
}

export function useToggleWhitelist() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (enabled: boolean) => {
      if (!actor) throw new Error("Actor not ready");
      const a = actor as unknown as {
        toggleWhitelist: (enabled: boolean) => Promise<void>;
      };
      await a.toggleWhitelist(enabled);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.whitelist }),
  });
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

function defaultCacheStats(): CacheStats {
  return {
    totalQueries: 0n,
    cacheHits: 0n,
    cacheMisses: 0n,
    estimatedCycleSavings: 0n,
  };
}
