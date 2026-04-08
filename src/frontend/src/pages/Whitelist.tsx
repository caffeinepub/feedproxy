import { AppBadge } from "@/components/AppBadge";
import { AppButton } from "@/components/AppButton";
import { AppCard, AppCardHeader, AppCardTitle } from "@/components/AppCard";
import { EmptyState } from "@/components/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAddToWhitelist,
  useRemoveFromWhitelist,
  useToggleWhitelist,
  useWhitelist,
} from "@/hooks/useBackend";
import {
  Check,
  Plus,
  Shield,
  ToggleLeft,
  ToggleRight,
  Trash2,
  X,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface AddPrincipalFormProps {
  onClose: () => void;
}

function AddPrincipalForm({ onClose }: AddPrincipalFormProps) {
  const add = useAddToWhitelist();
  const [principal, setPrincipal] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!principal.trim()) return;
    add.mutate(principal.trim(), {
      onSuccess: () => {
        toast.success("Principal added to whitelist");
        onClose();
      },
      onError: (err) => toast.error(err.message),
    });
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
        <AppCardTitle>Add Principal to Whitelist</AppCardTitle>
        <p className="text-xs text-muted-foreground mt-0.5">
          Enter the Internet Computer principal ID of the canister or user to
          allow.
        </p>
      </AppCardHeader>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label
            className="block text-xs text-muted-foreground mb-1"
            htmlFor="principal-input"
          >
            Principal ID
          </label>
          <input
            id="principal-input"
            type="text"
            value={principal}
            onChange={(e) => setPrincipal(e.target.value)}
            placeholder="aaaaa-aa"
            className="w-full h-8 bg-muted/40 border border-input rounded px-2.5 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-ring font-mono"
            data-ocid="whitelist-principal-input"
            required
          />
        </div>
        <div className="flex items-center justify-end gap-2">
          <AppButton type="button" variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </AppButton>
          <AppButton
            type="submit"
            variant="primary"
            size="sm"
            loading={add.isPending}
            data-ocid="whitelist-add-submit-btn"
          >
            <Check className="w-3 h-3" />
            Add Principal
          </AppButton>
        </div>
      </form>
    </AppCard>
  );
}

export function WhitelistPage() {
  const { data: whitelist, isLoading } = useWhitelist();
  const remove = useRemoveFromWhitelist();
  const toggle = useToggleWhitelist();
  const [showAdd, setShowAdd] = useState(false);

  const isEnabled = whitelist?.enabled ?? false;
  const principals = whitelist?.principals ?? [];

  return (
    <div className="space-y-4 max-w-3xl">
      {/* Enable/disable whitelist */}
      <AppCard padding="md">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-display font-semibold text-sm text-foreground">
              Access Control
            </p>
            <p className="text-xs text-muted-foreground mt-0.5 max-w-sm">
              When enabled, only principals in the whitelist can call the proxy.
              Disable to allow public access.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <AppBadge variant={isEnabled ? "success" : "muted"}>
              {isEnabled ? "Enforced" : "Open"}
            </AppBadge>
            <AppButton
              variant={isEnabled ? "destructive" : "success"}
              size="sm"
              loading={toggle.isPending}
              onClick={() =>
                toggle.mutate(!isEnabled, {
                  onSuccess: () =>
                    toast.success(
                      isEnabled
                        ? "Whitelist disabled — proxy is now public"
                        : "Whitelist enabled",
                    ),
                  onError: (e) => toast.error(e.message),
                })
              }
              data-ocid="whitelist-toggle-btn"
            >
              {isEnabled ? (
                <>
                  <ToggleRight className="w-3.5 h-3.5" /> Disable
                </>
              ) : (
                <>
                  <ToggleLeft className="w-3.5 h-3.5" /> Enable
                </>
              )}
            </AppButton>
          </div>
        </div>
      </AppCard>

      {showAdd && <AddPrincipalForm onClose={() => setShowAdd(false)} />}

      {/* Principals table */}
      <AppCard padding="none">
        <AppCardHeader
          className="px-4 pt-4 pb-3"
          action={
            <AppButton
              variant="primary"
              size="sm"
              onClick={() => setShowAdd(true)}
              data-ocid="whitelist-add-btn"
            >
              <Plus className="w-3 h-3" />
              Add Principal
            </AppButton>
          }
        >
          <AppCardTitle>Allowed Principals</AppCardTitle>
          <p className="text-xs text-muted-foreground mt-0.5">
            {principals.length} configured
          </p>
        </AppCardHeader>

        {isLoading ? (
          <div className="px-4 pb-4 space-y-2">
            {(["w1", "w2", "w3"] as const).map((k) => (
              <Skeleton key={k} className="h-10 rounded" />
            ))}
          </div>
        ) : principals.length === 0 ? (
          <EmptyState
            icon={Shield}
            title="No principals whitelisted"
            description="Add canister or user principals to control access to your proxy endpoints."
            compact
            action={
              <AppButton
                variant="primary"
                size="sm"
                onClick={() => setShowAdd(true)}
                data-ocid="whitelist-empty-add-btn"
              >
                <Plus className="w-3 h-3" />
                Add First Principal
              </AppButton>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border/60">
                  <th className="text-left py-2 px-3 text-muted-foreground font-medium">
                    Principal ID
                  </th>
                  <th className="text-right py-2 px-3 text-muted-foreground font-medium" />
                </tr>
              </thead>
              <tbody>
                {principals.map((p) => (
                  <tr
                    key={p}
                    className="table-row-hover border-b border-border/40 last:border-0"
                    data-ocid="whitelist-row"
                  >
                    <td className="py-2.5 px-3">
                      <span className="font-mono text-xs text-foreground break-all">
                        {p}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <AppButton
                        variant="ghost"
                        size="icon"
                        loading={remove.isPending}
                        onClick={() =>
                          remove.mutate(p, {
                            onSuccess: () => toast.success("Principal removed"),
                            onError: (e) => toast.error(e.message),
                          })
                        }
                        aria-label="Remove principal"
                        data-ocid="whitelist-remove-btn"
                      >
                        <Trash2 className="w-3 h-3 text-destructive" />
                      </AppButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AppCard>
    </div>
  );
}
