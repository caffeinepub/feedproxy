import Types "types/common";
import FeedsApi "mixins/feeds-api";
import Migration "migration";
import List "mo:core/List";
import Map "mo:core/Map";
import Set "mo:core/Set";

(with migration = Migration.run)
actor {
  let feeds = List.empty<Types.FeedSource>();
  let responseCache = Map.empty<Types.FeedId, Types.CachedResponse>();
  let whitelist = Set.empty<Principal>();
  let counters : Types.Counters = {
    var nextFeedId = 0;
    var totalQueries = 0;
    var cacheHits = 0;
    var cacheMisses = 0;
    var whitelistEnabled = false;
  };

  include FeedsApi(
    feeds,
    responseCache,
    whitelist,
    counters,
  );
};
