import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface FeedSourcePublic {
    id: FeedId;
    url: string;
    name: string;
    cacheTTLSeconds: bigint;
    feedType: FeedType;
    enabled: boolean;
    lastFetched?: Timestamp;
    lastStatus: string;
}
export type Timestamp = bigint;
export interface WhitelistInfo {
    enabled: boolean;
    principals: Array<Principal>;
}
export interface TransformationOutput {
    status: bigint;
    body: Uint8Array;
    headers: Array<http_header>;
}
export interface TransformationInput {
    context: Uint8Array;
    response: http_request_result;
}
export interface FeedResponse {
    status: string;
    content: string;
    contentType: string;
    fetchedAt: Timestamp;
    fromCache: boolean;
}
export interface FeedItem {
    title: string;
    link: string;
    description: string;
    imageUrl?: string;
    pubDate: string;
}
export interface CacheStats {
    totalQueries: bigint;
    cacheHits: bigint;
    cacheMisses: bigint;
    estimatedCycleSavings: bigint;
}
export type FeedId = bigint;
export interface http_header {
    value: string;
    name: string;
}
export interface http_request_result {
    status: bigint;
    body: Uint8Array;
    headers: Array<http_header>;
}
export enum FeedType {
    API = "API",
    RSS = "RSS",
    Atom = "Atom",
    HTML = "HTML",
    JSON_ = "JSON"
}
export interface backendInterface {
    addFeed(name: string, url: string, feedType: FeedType, cacheTTLSeconds: bigint): Promise<FeedId>;
    addToWhitelist(principal: Principal): Promise<void>;
    fetchFeed(id: FeedId): Promise<FeedResponse>;
    getAllFeeds(): Promise<Array<FeedSourcePublic>>;
    getCacheStats(): Promise<CacheStats>;
    getFeedItems(id: FeedId): Promise<{
        __kind__: "ok";
        ok: Array<FeedItem>;
    } | {
        __kind__: "err";
        err: string;
    }>;
    getWhitelist(): Promise<WhitelistInfo>;
    refreshFeed(id: FeedId): Promise<FeedResponse>;
    removeFeed(id: FeedId): Promise<boolean>;
    removeFromWhitelist(principal: Principal): Promise<void>;
    toggleFeed(id: FeedId, enabled: boolean): Promise<boolean>;
    toggleWhitelist(enabled: boolean): Promise<void>;
    transform(input: TransformationInput): Promise<TransformationOutput>;
    updateFeed(id: FeedId, name: string, url: string, feedType: FeedType, cacheTTLSeconds: bigint): Promise<boolean>;
}
