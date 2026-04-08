import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";
import { forwardRef } from "react";

type ButtonVariant =
  | "primary"
  | "secondary"
  | "destructive"
  | "ghost"
  | "outline"
  | "success";

type ButtonSize = "sm" | "md" | "lg" | "icon";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  children?: React.ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-primary-foreground hover:opacity-90 active:opacity-80 glow-primary",
  secondary:
    "bg-secondary text-secondary-foreground hover:bg-muted border border-border",
  destructive:
    "bg-destructive/15 text-destructive border border-destructive/30 hover:bg-destructive/25",
  ghost:
    "bg-transparent text-muted-foreground hover:bg-muted/60 hover:text-foreground",
  outline:
    "bg-transparent border border-border text-foreground hover:bg-muted/50",
  success:
    "bg-success/15 text-success border border-success/30 hover:bg-success/25",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-7 px-2.5 text-xs gap-1.5",
  md: "h-8 px-3 text-xs gap-2",
  lg: "h-9 px-4 text-sm gap-2",
  icon: "h-7 w-7 p-0",
};

export const AppButton = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "secondary",
      size = "md",
      loading = false,
      disabled,
      className,
      children,
      ...props
    },
    ref,
  ) => {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(
          "inline-flex items-center justify-center font-medium rounded-md transition-smooth",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background",
          "disabled:opacity-50 disabled:pointer-events-none",
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          className,
        )}
        {...props}
      >
        {loading && <Loader2 className="w-3 h-3 animate-spin shrink-0" />}
        {children}
      </button>
    );
  },
);

AppButton.displayName = "AppButton";
