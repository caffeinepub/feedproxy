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
  public func extractBetween(src : Text, open : Text, close : Text) : Text {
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
  public func extractAll(src : Text, open : Text, close : Text) : [Text] {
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
  public func stripTags(src : Text) : Text {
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
  public func extractAttr(tag : Text, attrName : Text) : Text {
    let dq = attrName # "=\"";
    let sq = attrName # "='";
    let fromDq = extractBetween(tag, dq, "\"");
    if (fromDq != "") return fromDq;
    let fromSq = extractBetween(tag, sq, "'");
    fromSq;
  };

  // Trim leading/trailing whitespace approximation (remove \n, \r, \t, spaces)
  public func trimText(t : Text) : Text {
    t.trim(#predicate(func(c : Char) : Bool {
      c == ' ' or c == '\n' or c == '\r' or c == '\t'
    }))
  };

  // Resolve a URL against a base URL (handle relative paths)
  public func resolveUrl(href : Text, baseUrl : Text) : Text {
    if (href.startsWith(#text "http://") or href.startsWith(#text "https://")) {
      href
    } else if (href.startsWith(#text "//")) {
      // Protocol-relative
      let proto = if (baseUrl.startsWith(#text "https")) "https:" else "http:";
      proto # href
    } else if (href.startsWith(#text "/")) {
      // Absolute path — extract origin from baseUrl
      let origin = extractOrigin(baseUrl);
      origin # href
    } else {
      // Relative path — just return as-is (best effort)
      href
    }
  };

  // Extract "https://host" from a full URL
  func extractOrigin(url : Text) : Text {
    // Find the third slash (after https://)
    let iter = url.split(#text "/");
    switch (iter.next()) {
      case null url;
      case (?proto) {
        switch (iter.next()) {
          case null url; // empty after first /
          case (?_empty) {
            switch (iter.next()) {
              case null url;
              case (?host) proto # "//" # host;
            };
          };
        };
      };
    };
  };

  // Extract OpenGraph image from HTML page meta tags
  func extractOgImage(html : Text) : ?Text {
    // <meta property="og:image" content="..."/>
    let ogProp = extractBetween(html, "og:image", ">");
    if (ogProp != "") {
      let val = extractAttr(ogProp, "content");
      if (val != "") return ?val;
    };
    // <meta name="twitter:image" content="..."/>
    let twProp = extractBetween(html, "twitter:image", ">");
    if (twProp != "") {
      let val = extractAttr(twProp, "content");
      if (val != "") return ?val;
    };
    null
  };

  // Extract first <img src> from a block of HTML
  func extractFirstImg(block : Text) : ?Text {
    let imgTag = extractBetween(block, "<img ", ">");
    if (imgTag == "") return null;
    let src = extractAttr(imgTag, "src");
    if (src != "") ?src else null
  };

  // ---- Feed parsers ----

  // Parse RSS: extract <item> blocks, then title/link/description/pubDate/imageUrl
  public func parseRSS(content : Text) : [Types.FeedItem] {
    let items = extractAll(content, "<item>", "</item>");
    if (items.size() == 0) {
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

      // Thumbnail: media:thumbnail, then enclosure image, then <img> in content
      let imageUrl : ?Text = label findImg : ?Text {
        // media:thumbnail url="..."
        let mediaThumbnail = extractBetween(block, "<media:thumbnail ", "/>");
        if (mediaThumbnail != "") {
          let u = extractAttr(mediaThumbnail, "url");
          if (u != "") break findImg (?u);
        };
        // media:thumbnail url="..." (not self-closing)
        let mediaThumbnail2 = extractBetween(block, "<media:thumbnail ", ">");
        if (mediaThumbnail2 != "") {
          let u = extractAttr(mediaThumbnail2, "url");
          if (u != "") break findImg (?u);
        };
        // enclosure with image type
        let enclosureTag = extractBetween(block, "<enclosure ", "/>");
        if (enclosureTag != "") {
          let encType = extractAttr(enclosureTag, "type");
          if (encType.startsWith(#text "image/")) {
            let u = extractAttr(enclosureTag, "url");
            if (u != "") break findImg (?u);
          };
        };
        // img in description/content
        let descContent = extractBetween(block, "<description>", "</description>");
        let imgInDesc = extractFirstImg(descContent);
        switch (imgInDesc) {
          case (?u) break findImg (?u);
          case null {};
        };
        null
      };

      if (title != "" or link2 != "") {
        results.add({ title; link = link2; description = desc2; pubDate = date2; imageUrl });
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

      // Thumbnail: media:thumbnail, then img in content/summary
      let imageUrl : ?Text = label findImg : ?Text {
        let mediaThumbnail = extractBetween(block, "<media:thumbnail ", "/>");
        if (mediaThumbnail != "") {
          let u = extractAttr(mediaThumbnail, "url");
          if (u != "") break findImg (?u);
        };
        let mediaThumbnail2 = extractBetween(block, "<media:thumbnail ", ">");
        if (mediaThumbnail2 != "") {
          let u = extractAttr(mediaThumbnail2, "url");
          if (u != "") break findImg (?u);
        };
        let contentBlock = extractBetween(block, "<content>", "</content>");
        let imgInContent = extractFirstImg(contentBlock);
        switch (imgInContent) {
          case (?u) break findImg (?u);
          case null {};
        };
        let summaryBlock = extractBetween(block, "<summary>", "</summary>");
        let imgInSummary = extractFirstImg(summaryBlock);
        switch (imgInSummary) {
          case (?u) break findImg (?u);
          case null {};
        };
        null
      };

      if (title != "" or link2 != "") {
        results.add({ title; link = link2; description = desc2; pubDate = date2; imageUrl });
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

      // Thumbnail
      var imgStr = jsonGetStr(obj, "image");
      if (imgStr == "") imgStr := jsonGetStr(obj, "banner_image");
      if (imgStr == "") imgStr := jsonGetStr(obj, "_thumbnail");
      if (imgStr == "") imgStr := jsonGetStr(obj, "thumbnail");
      if (imgStr == "") imgStr := jsonGetStr(obj, "featured_image");
      let imageUrl : ?Text = if (imgStr != "") ?imgStr else null;

      if (title != "" or link != "") {
        results.add({ title; link; description = desc; pubDate = date; imageUrl });
      };
    };
    results.toArray()
  };

  // Parse HTML: find article-like blocks and extract titles + links + thumbnails
  // Handles: <article>, divs with blog/post/card class patterns, heading+link fallback
  public func parseHTML(content : Text, baseUrl : Text) : [Types.FeedItem] {
    let results = List.empty<Types.FeedItem>();

    // Extract page-level OG image as fallback
    let pageOgImage = extractOgImage(content);

    // Strategy 1: <article>...</article> blocks
    let articles = extractAll(content, "<article", "</article>");
    if (articles.size() > 0) {
      for (block in articles.vals()) {
        let item = extractHTMLItem(block, baseUrl, pageOgImage);
        if (item.title != "" or item.link != "") results.add(item);
      };
      if (results.size() > 0) {
        let arr = results.toArray();
        return if (arr.size() > 50) arr.sliceToArray(0, 50) else arr;
      };
    };

    // Strategy 2: divs with blog/post/card/entry class patterns
    let classPatterns = ["post-item", "blog-item", "blog-post", "article-item", "entry-item", "card-item", "post ", "article ", "entry ", "card "];
    for (pat in classPatterns.vals()) {
      if (results.size() == 0) {
        let divBlocks = extractAll(content, "<div class=\"" # pat, "</div>");
        for (block in divBlocks.vals()) {
          let item = extractHTMLItem(block, baseUrl, pageOgImage);
          if (item.title != "" or item.link != "") results.add(item);
        };
        // Also try single-quote variant
        if (results.size() == 0) {
          let divBlocks2 = extractAll(content, "<div class='" # pat, "</div>");
          for (block in divBlocks2.vals()) {
            let item = extractHTMLItem(block, baseUrl, pageOgImage);
            if (item.title != "" or item.link != "") results.add(item);
          };
        };
      };
    };

    if (results.size() > 0) {
      let arr = results.toArray();
      return if (arr.size() > 50) arr.sliceToArray(0, 50) else arr;
    };

    // Strategy 3: <h2>/<h3> headings with links nearby
    let h2blocks = extractAll(content, "<h2", "</h2>");
    for (block in h2blocks.vals()) {
      let item = extractHTMLItem(block, baseUrl, pageOgImage);
      if (item.title != "" or item.link != "") results.add(item);
    };

    let h3blocks = extractAll(content, "<h3", "</h3>");
    for (block in h3blocks.vals()) {
      let item = extractHTMLItem(block, baseUrl, pageOgImage);
      if (item.title != "" or item.link != "") results.add(item);
    };

    // Strategy 4: generic <a href> links — collect all links with text
    if (results.size() == 0) {
      let aTags = extractAll(content, "<a ", "</a>");
      for (tag in aTags.vals()) {
        let href = extractAttr(tag, "href");
        if (href != "" and not href.startsWith(#text "#") and not href.startsWith(#text "javascript")) {
          let text = trimText(stripTags(tag));
          if (text != "") {
            let resolvedHref = resolveUrl(href, baseUrl);
            results.add({ title = text; link = resolvedHref; description = ""; pubDate = ""; imageUrl = null });
          };
        };
      };
    };

    let arr = results.toArray();
    if (arr.size() > 50) arr.sliceToArray(0, 50) else arr
  };

  func extractHTMLItem(block : Text, baseUrl : Text, pageFallbackImg : ?Text) : Types.FeedItem {
    // Extract the first <a href> link
    let aContent = extractBetween(block, "<a ", "</a>");
    let rawHref = if (aContent != "") extractAttr(aContent, "href") else "";
    let link = if (rawHref != "") resolveUrl(rawHref, baseUrl) else "";

    // Title: text inside the <a> or heading text
    let linkText = trimText(stripTags(aContent));
    let h2text = trimText(stripTags(extractBetween(block, "<h2", "</h2>")));
    let h3text = trimText(stripTags(extractBetween(block, "<h3", "</h3>")));
    let h4text = trimText(stripTags(extractBetween(block, "<h4", "</h4>")));
    let title = if (linkText != "") linkText
      else if (h2text != "") h2text
      else if (h3text != "") h3text
      else if (h4text != "") h4text
      else trimText(stripTags(block));

    // Description: first <p> content
    let desc = trimText(stripTags(extractBetween(block, "<p>", "</p>")));
    let desc2 = if (desc == "") trimText(stripTags(extractBetween(block, "<p ", "</p>"))) else desc;

    // Date: look for time/datetime attributes
    let timeTag = extractBetween(block, "<time", "</time>");
    let date = if (timeTag != "") {
      let dt = extractAttr(timeTag, "datetime");
      if (dt != "") dt else trimText(stripTags(timeTag))
    } else "";
    // Also try meta date patterns
    let date2 = if (date == "") trimText(extractBetween(block, "published_at", "\"")) else date;

    // Thumbnail: og:image in block, then <img src>, then page fallback
    let imageUrl : ?Text = label findImg : ?Text {
      // Block-level og:image meta
      let ogImg = extractOgImage(block);
      switch (ogImg) {
        case (?u) break findImg (?u);
        case null {};
      };
      // <img src> in block
      let imgInBlock = extractFirstImg(block);
      switch (imgInBlock) {
        case (?u) {
          let resolved = resolveUrl(u, baseUrl);
          break findImg (?resolved);
        };
        case null {};
      };
      // Page-level fallback OG image
      pageFallbackImg
    };

    { title; link; description = desc2; pubDate = date2; imageUrl }
  };

  // ---- Feed discovery helpers ----

  // Return candidate URLs to try when discovering real feeds from an HTML page URL
  public func feedDiscoveryCandidates(url : Text) : [Text] {
    // Strip trailing slash
    let base = if (url.endsWith(#text "/")) {
      switch (url.stripEnd(#text "/")) {
        case (?s) s;
        case null url;
      }
    } else url;

    [
      base # ".atom",
      base # "/feed.atom",
      base # "/feed",
      base # "/feed.xml",
      base # "/rss.xml",
      base # "/rss",
    ]
  };

  // Detect feed type from content string (simple heuristic)
  public func detectFeedType(content : Text) : ?Types.FeedType {
    let lower = content.toLower();
    if (lower.contains(#text "<rss") or lower.contains(#text "<channel>")) {
      ?#RSS
    } else if (lower.contains(#text "<feed") and lower.contains(#text "xmlns")) {
      ?#Atom
    } else if (lower.startsWith(#text "{") or lower.startsWith(#text "[")) {
      ?#JSON
    } else {
      null
    }
  };
};
