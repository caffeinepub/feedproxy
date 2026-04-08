import { AppBadge } from "@/components/AppBadge";
import { AppButton } from "@/components/AppButton";
import {
  AppCard,
  AppCardHeader,
  AppCardMeta,
  AppCardTitle,
} from "@/components/AppCard";
import { EmptyState } from "@/components/EmptyState";
import { StatusDot } from "@/components/StatusDot";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAddFeed,
  useFeeds,
  useRefreshFeed,
  useRemoveFeed,
  useToggleFeed,
} from "@/hooks/useBackend";
import { cn } from "@/lib/utils";
import {
  type FeedSource,
  type FeedType,
  formatTimestamp,
  getFeedStatus,
} from "@/types";
import { Link } from "@tanstack/react-router";
import {
  Check,
  Eye,
  Plus,
  RefreshCw,
  Rss,
  ToggleLeft,
  ToggleRight,
  Trash2,
  X,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const FEED_TYPES: { value: FeedType; label: string }[] = [
  { value: "rss", label: "RSS" },
  { value: "atom", label: "Atom" },
  { value: "json", label: "JSON" },
  { value: "html", label: "HTML" },
  { value: "api", label: "API" },
];

interface AddFeedFormProps {
  onClose: () => void;
}

function AddFeedForm({ onClose }: AddFeedFormProps) {
  const addFeed = useAddFeed();
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [feedType, setFeedType] = useState<FeedType>("rss");
  const [ttl, setTtl] = useState("300");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !url.trim()) return;
    addFeed.mutate(
      {
        name: name.trim(),
        url: url.trim(),
        feedType,
        cacheTTLSeconds: Number.parseInt(ttl) || 300,
      },
      {
        onSuccess: () => {
          toast.success(`Feed "${name}" added`);
          onClose();
        },
        onError: (err) => toast.error(err.message),
      },
    );
  };

  return (
    <AppCard className="mb-4 border-primary/30" padding="md">
      <AppCardHeader
        action={
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-muted/60 text-muted-foreground"
            aria-label="Cancel"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        }
      >
        <AppCardTitle>New Feed Source</AppCardTitle>
      </AppCardHeader>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              className="block text-xs text-muted-foreground mb-1"
              htmlFor="feed-name"
            >
              Name
            </label>
            <input
              id="feed-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="FinancialTimes_NY"
              className="w-full h-8 bg-muted/40 border border-input rounded px-2.5 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-ring font-mono"
              data-ocid="feed-name-input"
              required
            />
          </div>
          <div>
            <label
              className="block text-xs text-muted-foreground mb-1"
              htmlFor="feed-url"
            >
              URL
            </label>
            <input
              id="feed-url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com/feed.xml"
              className="w-full h-8 bg-muted/40 border border-input rounded px-2.5 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-ring font-mono"
              data-ocid="feed-url-input"
              required
            />
          </div>
          <div>
            <label
              className="block text-xs text-muted-foreground mb-1"
              htmlFor="feed-type"
            >
              Type
            </label>
            <select
              id="feed-type"
              value={feedType}
              onChange={(e) => setFeedType(e.target.value as FeedType)}
              className="w-full h-8 bg-muted/40 border border-input rounded px-2.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring font-mono"
              data-ocid="feed-type-select"
            >
              {FEED_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              className="block text-xs text-muted-foreground mb-1"
              htmlFor="feed-ttl"
            >
              Cache TTL (seconds)
            </label>
            <input
              id="feed-ttl"
              type="number"
              min="10"
              max="86400"
              value={ttl}
              onChange={(e) => setTtl(e.target.value)}
              className="w-full h-8 bg-muted/40 border border-input rounded px-2.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring font-mono"
              data-ocid="feed-ttl-input"
            />
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 pt-1">
          <AppButton type="button" variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </AppButton>
          <AppButton
            type="submit"
            variant="primary"
            size="sm"
            loading={addFeed.isPending}
            data-ocid="feed-add-submit-btn"
          >
            <Check className="w-3 h-3" />
            Add Feed
          </AppButton>
        </div>
      </form>
    </AppCard>
  );
}

function FeedCard({ feed }: { feed: FeedSource }) {
  const toggle = useToggleFeed();
  const remove = useRemoveFeed();
  const refresh = useRefreshFeed();
  const status = getFeedStatus(feed);

  return (
    <tr
      className="table-row-hover border-b border-border/40 last:border-0"
      data-ocid="feeds-row"
    >
      <td className="py-2.5 px-3 max-w-[160px]">
        <span className="font-mono text-xs text-foreground font-medium truncate block">
          {feed.name}
        </span>
      </td>
      <td className="py-2.5 px-3 max-w-[200px]">
        <span className="font-mono text-xs text-muted-foreground truncate block">
          {feed.url}
        </span>
      </td>
      <td className="py-2.5 px-3">
        <AppBadge
          variant={feed.feedType === "rss" ? "primary" : "muted"}
          size="sm"
        >
          {feed.feedType.toUpperCase()}
        </AppBadge>
      </td>
      <td className="py-2.5 px-3">
        <div className="flex items-center gap-1.5">
          <StatusDot status={status} />
          {status === "error" && (
            <span
              className="text-xs text-destructive truncate max-w-[120px]"
              title={feed.lastStatus}
            >
              {feed.lastStatus}
            </span>
          )}
        </div>
      </td>
      <td className="py-2.5 px-3 text-right">
        <span className="text-xs font-mono text-muted-foreground">
          {feed.cacheTTLSeconds}s
        </span>
      </td>
      <td className="py-2.5 px-3 text-right">
        <span className="text-xs font-mono text-muted-foreground">
          {formatTimestamp(feed.lastFetched)}
        </span>
      </td>
      <td className="py-2.5 px-3">
        <div className="flex items-center gap-1 justify-end">
          <Link to="/feed/$id" params={{ id: feed.id }}>
            <AppButton
              variant="ghost"
              size="icon"
              aria-label="View articles"
              data-ocid="feed-view-btn"
            >
              <Eye className="w-3 h-3" />
            </AppButton>
          </Link>
          <AppButton
            variant="ghost"
            size="icon"
            loading={refresh.isPending}
            onClick={() =>
              refresh.mutate(feed.id, {
                onSuccess: () => toast.success(`${feed.name} refreshed`),
                onError: (e) => toast.error(e.message),
              })
            }
            aria-label="Refresh feed"
            data-ocid="feed-refresh-btn"
          >
            <RefreshCw className="w-3 h-3" />
          </AppButton>
          <AppButton
            variant="ghost"
            size="icon"
            loading={toggle.isPending}
            onClick={() =>
              toggle.mutate(
                { id: feed.id, enabled: !feed.enabled },
                {
                  onSuccess: () =>
                    toast.success(
                      `${feed.name} ${feed.enabled ? "paused" : "resumed"}`,
                    ),
                  onError: (e) => toast.error(e.message),
                },
              )
            }
            aria-label={feed.enabled ? "Pause feed" : "Resume feed"}
            data-ocid="feed-toggle-btn"
          >
            {feed.enabled ? (
              <ToggleRight className={cn("w-4 h-4 text-success")} />
            ) : (
              <ToggleLeft className="w-4 h-4 text-muted-foreground" />
            )}
          </AppButton>
          <AppButton
            variant="ghost"
            size="icon"
            loading={remove.isPending}
            onClick={() =>
              remove.mutate(feed.id, {
                onSuccess: () => toast.success(`${feed.name} removed`),
                onError: (e) => toast.error(e.message),
              })
            }
            aria-label="Remove feed"
            data-ocid="feed-remove-btn"
          >
            <Trash2 className="w-3 h-3 text-destructive" />
          </AppButton>
        </div>
      </td>
    </tr>
  );
}

export function FeedsPage() {
  const { data: feeds = [], isLoading } = useFeeds();
  const [showAdd, setShowAdd] = useState(false);
  const [search, setSearch] = useState("");

  const filtered = feeds.filter(
    (f) =>
      f.name.toLowerCase().includes(search.toLowerCase()) ||
      f.url.toLowerCase().includes(search.toLowerCase()),
  );

  const headers = [
    "Name",
    "URL",
    "Type",
    "Status",
    "TTL",
    "Last Sync",
    "actions",
  ] as const;
  return (
    <div className="space-y-4 max-w-6xl">
      {showAdd && <AddFeedForm onClose={() => setShowAdd(false)} />}

      <AppCard padding="none">
        <AppCardHeader
          className="px-4 pt-4 pb-3"
          action={
            <div className="flex items-center gap-2">
              <input
                type="search"
                placeholder="Search feeds..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-7 w-40 bg-muted/40 border border-input rounded px-2.5 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-ring font-mono"
                data-ocid="feeds-search-input"
              />
              <AppButton
                variant="primary"
                size="sm"
                onClick={() => setShowAdd(true)}
                data-ocid="feeds-add-btn"
              >
                <Plus className="w-3 h-3" />
                Add Feed
              </AppButton>
            </div>
          }
        >
          <AppCardTitle>Feed Sources</AppCardTitle>
          <AppCardMeta>
            {feeds.length} configured · {feeds.filter((f) => f.enabled).length}{" "}
            active
          </AppCardMeta>
        </AppCardHeader>

        {isLoading ? (
          <div className="px-4 pb-4 space-y-2">
            {(["f1", "f2", "f3", "f4", "f5"] as const).map((k) => (
              <Skeleton key={k} className="h-9 rounded" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Rss}
            title={search ? "No matching feeds" : "No feeds yet"}
            description={
              search
                ? "Try a different search term."
                : "Add your first feed source to start proxying and aggregating external data."
            }
            compact
            action={
              !search ? (
                <AppButton
                  variant="primary"
                  size="sm"
                  onClick={() => setShowAdd(true)}
                  data-ocid="feeds-empty-add-btn"
                >
                  <Plus className="w-3 h-3" />
                  Add First Feed
                </AppButton>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border/60">
                  {headers.map((h) => (
                    <th
                      key={h}
                      className={cn(
                        "py-2 px-3 text-muted-foreground font-medium",
                        h === "TTL" || h === "Last Sync" || h === "actions"
                          ? "text-right"
                          : "text-left",
                      )}
                    >
                      {h === "actions" ? null : h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((feed) => (
                  <FeedCard key={feed.id} feed={feed} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AppCard>
    </div>
  );
}
