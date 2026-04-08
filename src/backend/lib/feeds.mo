import Types "../types/common";
import List "mo:core/List";
import Time "mo:core/Time";
import Text "mo:core/Text";

module {
  // Cycle cost estimate per HTTP outcall (approximate)
  let CYCLES_PER_OUTCALL : Nat = 49_000_000;

  // Convert feedType to content-type string
  public func contentTypeOf(feedType : Types.FeedType) : Text {
    switch (feedType) {
      case (#RSS) "application/rss+xml";
      case (#Atom) "application/atom+xml";
      case (#JSON) "application/json";
      case (#HTML) "text/html";
      case (#API) "text/plain";
    };
  };

  // Convert a FeedSource (with var fields) to a public immutable version
  public func toPublic(feed : Types.FeedSource) : Types.FeedSourcePublic {
    {
      id = feed.id;
      name = feed.name;
      url = feed.url;
      feedType = feed.feedType;
      cacheTTLSeconds = feed.cacheTTLSeconds;
      enabled = feed.enabled;
      lastFetched = feed.lastFetched;
      lastStatus = feed.lastStatus;
    };
  };

  // Check if a cached response is still valid
  public func isCacheValid(feed : Types.FeedSource, cache : Types.CachedResponse) : Bool {
    let now = Time.now();
    let ttlNanos : Int = feed.cacheTTLSeconds.toInt() * 1_000_000_000;
    (now - cache.fetchedAt) < ttlNanos;
  };

  // Compute estimated cycle savings from cache hits
  public func estimateCycleSavings(cacheHits : Nat) : Nat {
    cacheHits * CYCLES_PER_OUTCALL;
  };

  // Get all feeds as an array of public types
  public func getAllFeedsPublic(feeds : List.List<Types.FeedSource>) : [Types.FeedSourcePublic] {
    feeds.map<Types.FeedSource, Types.FeedSourcePublic>(toPublic).toArray()
  };

  // ---- Text parsing helpers ----

  // Extract substring between first occurrence of `open` and the following `close`.
  // Returns "" if not found.
  func extractBetween(src : Text, open : Text, close : Text) : Text {
    switch (src.split(#text open).next()) {
      case null "";
      case (?_before) {
        let iter = src.split(#text open);
        ignore iter.next(); // skip before
        switch (iter.next()) {
          case null "";
          case (?after) {
            switch (after.split(#text close).next()) {
              case null "";
              case (?inner) inner;
            };
          };
        };
      };
    };
  };

  // Extract ALL substrings between occurrences of open/close tags.
  func extractAll(src : Text, open : Text, close : Text) : [Text] {
    let results = List.empty<Text>();
    var remaining = src;
    label search loop {
      // Find open tag
      let parts = remaining.split(#text open);
      ignore parts.next(); // before
      switch (parts.next()) {
        case null break search;
        case (?after) {
          // Update remaining to everything after this open tag
          switch (after.split(#text close).next()) {
            case null break search;
            case (?inner) {
              results.add(inner);
              // advance remaining past this close tag
              let closeParts = after.split(#text close);
              ignore closeParts.next();
              switch (closeParts.next()) {
                case null break search;
                case (?rest) remaining := rest;
              };
            };
          };
        };
      };
    };
    results.toArray()
  };

  // Strip all HTML tags from a string
  func stripTags(src : Text) : Text {
    var result = "";
    var remaining = src;
    label stripLoop loop {
      switch (remaining.split(#text "<").next()) {
        case null break stripLoop;
        case (?before) {
          result := result # before;
          let afterOpen = remaining.split(#text "<");
          ignore afterOpen.next();
          switch (afterOpen.next()) {
            case null break stripLoop;
            case (?rest) {
              switch (rest.split(#text ">").next()) {
                case null break stripLoop;
                case (?_tag) {
                  let afterClose = rest.split(#text ">");
                  ignore afterClose.next();
                  switch (afterClose.next()) {
                    case null { remaining := ""; break stripLoop };
                    case (?r) remaining := r;
                  };
                };
              };
            };
          };
        };
      };
    };
    result # remaining
  };

  // Extract attribute value: given `attr="..."` or `attr='...'` patterns
  func extractAttr(tag : Text, attrName : Text) : Text {
    let dq = attrName # "=\"";
    let sq = attrName # "='";
    let fromDq = extractBetween(tag, dq, "\"");
    if (fromDq != "") return fromDq;
    let fromSq = extractBetween(tag, sq, "'");
    fromSq;
  };

  // Trim leading/trailing whitespace approximation (remove \n, \r, \t, spaces)
  func trimText(t : Text) : Text {
    // Use Text.trim with a char predicate
    t.trim(#predicate(func(c : Char) : Bool {
      c == ' ' or c == '\n' or c == '\r' or c == '\t'
    }))
  };

  // ---- Feed parsers ----

  // Parse RSS: extract <item> blocks, then title/link/description/pubDate
  public func parseRSS(content : Text) : [Types.FeedItem] {
    let items = extractAll(content, "<item>", "</item>");
    if (items.size() == 0) {
      // Try case-insensitive variant
      let items2 = extractAll(content, "<item ", "</item>");
      return parseRSSItems(items2);
    };
    parseRSSItems(items)
  };

  func parseRSSItems(blocks : [Text]) : [Types.FeedItem] {
    let results = List.empty<Types.FeedItem>();
    for (block in blocks.vals()) {
      let title = trimText(stripTags(extractBetween(block, "<title>", "</title>")));
      let link = trimText(extractBetween(block, "<link>", "</link>"));
      let link2 = if (link == "") trimText(extractAttr(block, "href")) else link;
      let desc = trimText(stripTags(extractBetween(block, "<description>", "</description>")));
      let desc2 = if (desc == "") trimText(stripTags(extractBetween(block, "<summary>", "</summary>"))) else desc;
      let date = trimText(extractBetween(block, "<pubDate>", "</pubDate>"));
      let date2 = if (date == "") trimText(extractBetween(block, "<published>", "</published>")) else date;
      if (title != "" or link2 != "") {
        results.add({ title; link = link2; description = desc2; pubDate = date2 });
      };
    };
    results.toArray()
  };

  // Parse Atom: extract <entry> blocks
  public func parseAtom(content : Text) : [Types.FeedItem] {
    let items = extractAll(content, "<entry>", "</entry>");
    let results = List.empty<Types.FeedItem>();
    for (block in items.vals()) {
      let title = trimText(stripTags(extractBetween(block, "<title>", "</title>")));
      // Atom link is <link href="..."/> or <link href='...'/>
      let linkTag = extractBetween(block, "<link", "/>");
      let link = trimText(extractAttr(linkTag, "href"));
      let link2 = if (link == "") trimText(extractBetween(block, "<id>", "</id>")) else link;
      let desc = trimText(stripTags(extractBetween(block, "<summary>", "</summary>")));
      let desc2 = if (desc == "") trimText(stripTags(extractBetween(block, "<content>", "</content>"))) else desc;
      let date = trimText(extractBetween(block, "<published>", "</published>"));
      let date2 = if (date == "") trimText(extractBetween(block, "<updated>", "</updated>")) else date;
      if (title != "" or link2 != "") {
        results.add({ title; link = link2; description = desc2; pubDate = date2 });
      };
    };
    results.toArray()
  };

  // Simple JSON value extractor — looks for "key":"value" or "key": "value"
  func jsonGetStr(json : Text, key : Text) : Text {
    let pat1 = "\"" # key # "\":\"";
    let pat2 = "\"" # key # "\": \"";
    var val = extractBetween(json, pat1, "\"");
    if (val == "") val := extractBetween(json, pat2, "\"");
    trimText(val)
  };

  // Try extracting a JSON array of objects by finding repeated {...} blocks
  func extractJsonObjects(json : Text) : [Text] {
    extractAll(json, "{", "}")
  };

  // Parse JSON/API feeds: try common key names
  public func parseJSON(content : Text) : [Types.FeedItem] {
    let objects = extractJsonObjects(content);
    let results = List.empty<Types.FeedItem>();
    for (obj in objects.vals()) {
      // Try many common key names
      var title = jsonGetStr(obj, "title");
      if (title == "") title := jsonGetStr(obj, "name");
      if (title == "") title := jsonGetStr(obj, "heading");

      var link = jsonGetStr(obj, "url");
      if (link == "") link := jsonGetStr(obj, "link");
      if (link == "") link := jsonGetStr(obj, "href");
      if (link == "") link := jsonGetStr(obj, "permalink");
      if (link == "") link := jsonGetStr(obj, "slug");

      var desc = jsonGetStr(obj, "description");
      if (desc == "") desc := jsonGetStr(obj, "summary");
      if (desc == "") desc := jsonGetStr(obj, "excerpt");
      if (desc == "") desc := jsonGetStr(obj, "body");
      if (desc == "") desc := jsonGetStr(obj, "content");

      var date = jsonGetStr(obj, "pubDate");
      if (date == "") date := jsonGetStr(obj, "published");
      if (date == "") date := jsonGetStr(obj, "date");
      if (date == "") date := jsonGetStr(obj, "created_at");
      if (date == "") date := jsonGetStr(obj, "publishedAt");

      if (title != "" or link != "") {
        results.add({ title; link; description = desc; pubDate = date });
      };
    };
    results.toArray()
  };

  // Parse HTML: find article-like blocks and extract titles + links
  // Strategy: look for <article>, <h2>, <h3> + adjacent <a href> patterns
  public func parseHTML(content : Text) : [Types.FeedItem] {
    let results = List.empty<Types.FeedItem>();

    // Strategy 1: <article>...</article> blocks
    let articles = extractAll(content, "<article", "</article>");
    if (articles.size() > 0) {
      for (block in articles.vals()) {
        let item = extractHTMLItem(block);
        if (item.title != "" or item.link != "") results.add(item);
      };
      if (results.size() > 0) return results.toArray();
    };

    // Strategy 2: <h2>/<h3> headings with links nearby
    let h2blocks = extractAll(content, "<h2", "</h2>");
    for (block in h2blocks.vals()) {
      let item = extractHTMLItem(block);
      if (item.title != "" or item.link != "") results.add(item);
    };

    let h3blocks = extractAll(content, "<h3", "</h3>");
    for (block in h3blocks.vals()) {
      let item = extractHTMLItem(block);
      if (item.title != "" or item.link != "") results.add(item);
    };

    // Strategy 3: generic <a href> links — collect all links with text
    if (results.size() == 0) {
      let aTags = extractAll(content, "<a ", "</a>");
      for (tag in aTags.vals()) {
        let href = extractAttr(tag, "href");
        // Skip empty, anchor-only, or navigation links
        if (href != "" and not href.startsWith(#text "#") and not href.startsWith(#text "javascript")) {
          let text = trimText(stripTags(tag));
          if (text != "") {
            results.add({ title = text; link = href; description = ""; pubDate = "" });
          };
        };
      };
    };

    results.toArray()
  };

  func extractHTMLItem(block : Text) : Types.FeedItem {
    // Extract the first <a href> link
    let aContent = extractBetween(block, "<a ", "</a>");
    let link = if (aContent != "") extractAttr(aContent, "href") else "";
    // Title: text inside the <a> or heading text
    let linkText = trimText(stripTags(aContent));
    // Also check for standalone title text
    let h2text = trimText(stripTags(extractBetween(block, "<h2", "</h2>")));
    let h3text = trimText(stripTags(extractBetween(block, "<h3", "</h3>")));
    let title = if (linkText != "") linkText
      else if (h2text != "") h2text
      else if (h3text != "") h3text
      else trimText(stripTags(block));
    // Description: first <p> content
    let desc = trimText(stripTags(extractBetween(block, "<p>", "</p>")));
    let desc2 = if (desc == "") trimText(stripTags(extractBetween(block, "<p ", "</p>"))) else desc;
    // Date: look for time/datetime attributes
    let timeTag = extractBetween(block, "<time", "</time>");
    let date = if (timeTag != "") extractAttr(timeTag, "datetime") else "";
    { title; link; description = desc2; pubDate = date }
  };
};
