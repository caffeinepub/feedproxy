module {
  public type FeedId = Nat;
  public type Timestamp = Int;

  public type FeedType = {
    #RSS;
    #Atom;
    #JSON;
    #HTML;
    #API;
  };

  public type FeedSource = {
    id : FeedId;
    var name : Text;
    var url : Text;
    var feedType : FeedType;
    var cacheTTLSeconds : Nat;
    var enabled : Bool;
    var lastFetched : ?Timestamp;
    var lastStatus : Text;
  };

  public type FeedSourcePublic = {
    id : FeedId;
    name : Text;
    url : Text;
    feedType : FeedType;
    cacheTTLSeconds : Nat;
    enabled : Bool;
    lastFetched : ?Timestamp;
    lastStatus : Text;
  };

  public type CachedResponse = {
    content : Text;
    contentType : Text;
    fetchedAt : Timestamp;
  };

  public type FeedResponse = {
    content : Text;
    contentType : Text;
    fetchedAt : Timestamp;
    fromCache : Bool;
    status : Text;
  };

  public type FeedItem = {
    title : Text;
    link : Text;
    description : Text;
    pubDate : Text;
    imageUrl : ?Text;
  };

  public type CacheStats = {
    totalQueries : Nat;
    cacheHits : Nat;
    cacheMisses : Nat;
    estimatedCycleSavings : Nat;
  };

  public type WhitelistInfo = {
    principals : [Principal];
    enabled : Bool;
  };

  public type Counters = {
    var nextFeedId : Nat;
    var totalQueries : Nat;
    var cacheHits : Nat;
    var cacheMisses : Nat;
    var whitelistEnabled : Bool;
  };
};
