import { cn } from "@/lib/utils";
import type { FeedStatus } from "@/types";

interface StatusDotProps {
  status: FeedStatus;
  size?: "sm" | "md";
  showLabel?: boolean;
}

const STATUS_CONFIG: Record<
  FeedStatus,
  { dot: string; label: string; pulse: boolean }
> = {
  live: { dot: "bg-success", label: "Live", pulse: true },
  paused: { dot: "bg-warning", label: "Paused", pulse: false },
  error: { dot: "bg-destructive", label: "Error", pulse: false },
  pending: { dot: "bg-muted-foreground", label: "Pending", pulse: false },
};

export function StatusDot({
  status,
  size = "md",
  showLabel = true,
}: StatusDotProps) {
  const config = STATUS_CONFIG[status];
  const dotSize = size === "sm" ? "w-1.5 h-1.5" : "w-2 h-2";

  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className={cn(
          "rounded-full shrink-0",
          dotSize,
          config.dot,
          config.pulse && "animate-status-pulse",
        )}
        aria-hidden="true"
      />
      {showLabel && (
        <span
          className={cn(
            "font-medium",
            size === "sm" ? "text-xs" : "text-xs",
            status === "live" && "text-success",
            status === "paused" && "text-warning",
            status === "error" && "text-destructive",
            status === "pending" && "text-muted-foreground",
          )}
        >
          {config.label}
        </span>
      )}
    </span>
  );
}
