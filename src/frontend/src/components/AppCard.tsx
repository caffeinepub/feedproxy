import { cn } from "@/lib/utils";

interface CardProps {
  children: React.ReactNode;
  className?: string;
  variant?: "default" | "elevated" | "inset";
  padding?: "none" | "sm" | "md" | "lg";
}

export function AppCard({
  children,
  className,
  variant = "default",
  padding = "md",
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-lg border bg-card text-card-foreground",
        variant === "elevated" && "shadow-elevated border-border/60",
        variant === "inset" && "bg-muted/30 border-border/40",
        padding === "none" && "p-0",
        padding === "sm" && "p-3",
        padding === "md" && "p-4",
        padding === "lg" && "p-6",
        className,
      )}
    >
      {children}
    </div>
  );
}

interface CardHeaderProps {
  children: React.ReactNode;
  className?: string;
  action?: React.ReactNode;
}

export function AppCardHeader({
  children,
  className,
  action,
}: CardHeaderProps) {
  return (
    <div className={cn("flex items-center justify-between mb-4", className)}>
      <div className="min-w-0">{children}</div>
      {action && <div className="shrink-0 ml-4">{action}</div>}
    </div>
  );
}

export function AppCardTitle({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <h2
      className={cn(
        "font-display font-semibold text-sm text-foreground tracking-tight",
        className,
      )}
    >
      {children}
    </h2>
  );
}

export function AppCardMeta({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <p className={cn("text-xs text-muted-foreground mt-0.5", className)}>
      {children}
    </p>
  );
}

interface MetricCardProps {
  label: string;
  value: string;
  subValue?: string;
  icon?: React.ReactNode;
  trend?: "up" | "down" | "neutral";
  accentColor?: "primary" | "success" | "warning" | "destructive";
  className?: string;
}

export function MetricCard({
  label,
  value,
  subValue,
  icon,
  accentColor = "primary",
  className,
}: MetricCardProps) {
  const accentClass = {
    primary: "text-primary",
    success: "text-success",
    warning: "text-warning",
    destructive: "text-destructive",
  }[accentColor];

  return (
    <AppCard className={cn("relative overflow-hidden", className)} padding="md">
      <div className="flex items-start justify-between gap-2 mb-2">
        <span className="text-xs text-muted-foreground font-medium">
          {label}
        </span>
        {icon && <span className={cn("shrink-0", accentClass)}>{icon}</span>}
      </div>
      <div
        className={cn(
          "font-display font-semibold text-2xl leading-none",
          accentClass,
        )}
      >
        {value}
      </div>
      {subValue && (
        <div className="text-xs text-muted-foreground mt-1 font-mono">
          {subValue}
        </div>
      )}
    </AppCard>
  );
}
