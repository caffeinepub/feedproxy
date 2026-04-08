import Types "../types/common";
import FeedsLib "../lib/feeds";
import List "mo:core/List";
import Map "mo:core/Map";
import Set "mo:core/Set";
import Time "mo:core/Time";
import Runtime "mo:core/Runtime";
import Principal "mo:core/Principal";
import OutCall "mo:caffeineai-http-outcalls/outcall";

mixin (
  feeds : List.List<Types.FeedSource>,
  responseCache : Map.Map<Types.FeedId, Types.CachedResponse>,
  whitelist : Set.Set<Principal>,
  counters : Types.Counters
) {

  // Transform callback required by HTTP outcalls
  public query func transform(input : OutCall.TransformationInput) : async OutCall.TransformationOutput {
    OutCall.transform(input);
  };

  // ---- Access control helpers ----

  func requireWhitelisted(caller : Principal) {
    if (counters.whitelistEnabled) {
      if (not whitelist.contains(caller)) {
        Runtime.trap("Unauthorized: caller not whitelisted");
      };
    };
  };

  // ---- Admin: feed management ----

  public shared ({ caller = _ }) func addFeed(
    name : Text,
    url : Text,
    feedType : Types.FeedType,
    cacheTTLSeconds : Nat,
  ) : async Types.FeedId {
    let id = counters.nextFeedId;
    counters.nextFeedId += 1;
    let feed : Types.FeedSource = {
      id;
      var name;
      var url;
      var feedType;
      var cacheTTLSeconds;
      var enabled = true;
      var lastFetched = null;
      var lastStatus = "never fetched";
    };
    feeds.add(feed);
    id;
  };

  public shared ({ caller = _ }) func removeFeed(id : Types.FeedId) : async Bool {
    let before = feeds.size();
    let filtered = feeds.filter(func(f : Types.FeedSource) : Bool { f.id != id });
    feeds.clear();
    feeds.append(filtered);
    responseCache.remove(id);
    feeds.size() < before;
  };

  public shared ({ caller = _ }) func updateFeed(
    id : Types.FeedId,
    name : Text,
    url : Text,
    feedType : Types.FeedType,
    cacheTTLSeconds : Nat,
  ) : async Bool {
    switch (feeds.find(func(f : Types.FeedSource) : Bool { f.id == id })) {
      case null false;
      case (?feed) {
        feed.name := name;
        feed.url := url;
        feed.feedType := feedType;
        feed.cacheTTLSeconds := cacheTTLSeconds;
        true;
      };
    };
  };

  public shared ({ caller = _ }) func toggleFeed(id : Types.FeedId, enabled : Bool) : async Bool {
    switch (feeds.find(func(f : Types.FeedSource) : Bool { f.id == id })) {
      case null false;
      case (?feed) {
        feed.enabled := enabled;
        true;
      };
    };
  };

  // ---- Public: feed queries ----

  public query func getAllFeeds() : async [Types.FeedSourcePublic] {
    FeedsLib.getAllFeedsPublic(feeds);
  };

  public shared ({ caller }) func fetchFeed(id : Types.FeedId) : async Types.FeedResponse {
    requireWhitelisted(caller);
    counters.totalQueries += 1;

    let feed = switch (feeds.find(func(f : Types.FeedSource) : Bool { f.id == id })) {
      case null Runtime.trap("Feed not found");
      case (?f) f;
    };

    if (not feed.enabled) Runtime.trap("Feed is disabled");

    // Check cache first
    switch (responseCache.get(id)) {
      case (?cached) {
        if (FeedsLib.isCacheValid(feed, cached)) {
          counters.cacheHits += 1;
          return {
            content = cached.content;
            contentType = cached.contentType;
            fetchedAt = cached.fetchedAt;
            fromCache = true;
            status = "ok (cached)";
          };
        };
      };
      case null {};
    };

    // Cache miss — fetch live
    counters.cacheMisses += 1;
    let contentType = FeedsLib.contentTypeOf(feed.feedType);
    let now = Time.now();

    let content = try {
      await OutCall.httpGetRequest(feed.url, [], transform);
    } catch (e) {
      feed.lastStatus := "error";
      Runtime.trap("HTTP outcall failed");
    };

    let cached : Types.CachedResponse = {
      content;
      contentType;
      fetchedAt = now;
    };
    responseCache.add(id, cached);
    feed.lastFetched := ?now;
    feed.lastStatus := "ok";

    {
      content;
      contentType;
      fetchedAt = now;
      fromCache = false;
      status = "ok";
    };
  };

  public shared ({ caller = _ }) func refreshFeed(id : Types.FeedId) : async Types.FeedResponse {

    let feed = switch (feeds.find(func(f : Types.FeedSource) : Bool { f.id == id })) {
      case null Runtime.trap("Feed not found");
      case (?f) f;
    };

    // Invalidate cache
    responseCache.remove(id);

    counters.totalQueries += 1;
    counters.cacheMisses += 1;

    let contentType = FeedsLib.contentTypeOf(feed.feedType);
    let now = Time.now();

    let content = try {
      await OutCall.httpGetRequest(feed.url, [], transform);
    } catch (e) {
      feed.lastStatus := "error";
      Runtime.trap("HTTP outcall failed");
    };

    let cached : Types.CachedResponse = {
      content;
      contentType;
      fetchedAt = now;
    };
    responseCache.add(id, cached);
    feed.lastFetched := ?now;
    feed.lastStatus := "ok";

    {
      content;
      contentType;
      fetchedAt = now;
      fromCache = false;
      status = "ok (forced refresh)";
    };
  };

  // ---- Feed items: fetch + parse ----

  public shared ({ caller }) func getFeedItems(id : Types.FeedId) : async { #ok : [Types.FeedItem]; #err : Text } {
    requireWhitelisted(caller);

    let feed = switch (feeds.find(func(f : Types.FeedSource) : Bool { f.id == id })) {
      case null return #err("Feed not found");
      case (?f) f;
    };

    if (not feed.enabled) return #err("Feed is disabled");

    // Reuse fetchFeed cache logic — get content
    counters.totalQueries += 1;

    let content : Text = switch (responseCache.get(id)) {
      case (?cached) {
        if (FeedsLib.isCacheValid(feed, cached)) {
          counters.cacheHits += 1;
          cached.content;
        } else {
          counters.cacheMisses += 1;
          let fetched = try {
            await OutCall.httpGetRequest(feed.url, [], transform);
          } catch (_e) {
            feed.lastStatus := "error";
            return #err("HTTP outcall failed: could not reach " # feed.url);
          };
          let now = Time.now();
          responseCache.add(id, { content = fetched; contentType = FeedsLib.contentTypeOf(feed.feedType); fetchedAt = now });
          feed.lastFetched := ?now;
          feed.lastStatus := "ok";
          fetched;
        };
      };
      case null {
        counters.cacheMisses += 1;
        let fetched = try {
          await OutCall.httpGetRequest(feed.url, [], transform);
        } catch (_e) {
          feed.lastStatus := "error";
          return #err("HTTP outcall failed: could not reach " # feed.url);
        };
        let now = Time.now();
        responseCache.add(id, { content = fetched; contentType = FeedsLib.contentTypeOf(feed.feedType); fetchedAt = now });
        feed.lastFetched := ?now;
        feed.lastStatus := "ok";
        fetched;
      };
    };

    let items = switch (feed.feedType) {
      case (#RSS) FeedsLib.parseRSS(content);
      case (#Atom) FeedsLib.parseAtom(content);
      case (#JSON) FeedsLib.parseJSON(content);
      case (#API) FeedsLib.parseJSON(content);
      case (#HTML) FeedsLib.parseHTML(content);
    };

    if (items.size() == 0) {
      #err("No items could be parsed from the feed. The page may use a format not yet supported or the content structure may be unusual.")
    } else {
      #ok(items)
    };
  };

  // ---- Cache stats ----

  public query func getCacheStats() : async Types.CacheStats {
    {
      totalQueries = counters.totalQueries;
      cacheHits = counters.cacheHits;
      cacheMisses = counters.cacheMisses;
      estimatedCycleSavings = FeedsLib.estimateCycleSavings(counters.cacheHits);
    };
  };

  // ---- Whitelist management ----

  public shared ({ caller = _ }) func addToWhitelist(principal : Principal) : async () {
    whitelist.add(principal);
  };

  public shared ({ caller = _ }) func removeFromWhitelist(principal : Principal) : async () {
    whitelist.remove(principal);
  };

  public shared ({ caller = _ }) func toggleWhitelist(enabled : Bool) : async () {
    counters.whitelistEnabled := enabled;
  };

  public query func getWhitelist() : async Types.WhitelistInfo {
    {
      principals = whitelist.toArray();
      enabled = counters.whitelistEnabled;
    };
  };
};
