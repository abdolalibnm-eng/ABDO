"use client";

import { useEffect, useState } from "react";
import { MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { useAddressStore } from "@/lib/store/addressStore";
import { toast } from "@/lib/store/toastStore";
import type { Address } from "@/types";
import { AddressFormModal } from "./AddressFormModal";

export function AddressSummary({ address }: { address: Address }) {
  return (
    <address className="flex flex-col gap-0.5 text-sm not-italic leading-relaxed text-muted">
      <span className="text-fg">{address.street}</span>
      {(address.building || address.neighborhood) && (
        <span>{[address.building, address.neighborhood].filter(Boolean).join(", ")}</span>
      )}
      <span>{address.city}</span>
      {address.landmark && <span>{address.landmark}</span>}
      {address.deliveryNotes && <span className="pt-1 text-xs">{address.deliveryNotes}</span>}
    </address>
  );
}

export function AddressesTab() {
  const { t } = useTranslation();
  const addresses = useAddressStore((s) => s.addresses);
  const status = useAddressStore((s) => s.status);
  const load = useAddressStore((s) => s.load);
  const remove = useAddressStore((s) => s.remove);
  const setDefault = useAddressStore((s) => s.setDefault);
  const [editing, setEditing] = useState<Address | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<Address | null>(null);

  useEffect(() => {
    void load();
  }, [load]);

  const labelOf = (a: Address) => a.label || t("account.addresses.labelFallback");
  const openNew = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const run = async (fn: () => Promise<void>, message: string) => {
    try {
      await fn();
      toast(message, { variant: "success" });
    } catch {
      toast(t("auth.errors.generic"), { variant: "error" });
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-2xs uppercase tracking-label text-muted">{t("account.addresses.title")}</h2>
        {addresses.length > 0 && (
          <Button variant="secondary" size="sm" onClick={openNew}>
            <Plus className="h-4 w-4" strokeWidth={1.5} aria-hidden />
            {t("account.addresses.add")}
          </Button>
        )}
      </div>

      {status !== "ready" && addresses.length === 0 ? (
        <div className="grid gap-4 sm:grid-cols-2" aria-busy="true">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      ) : addresses.length === 0 ? (
        <EmptyState
          icon={MapPin}
          message={t("account.addresses.empty")}
          action={
            <Button onClick={openNew}>
              <Plus className="h-4 w-4" strokeWidth={1.5} aria-hidden />
              {t("account.addresses.add")}
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {addresses.map((a) => (
            <li key={a.id} className="flex flex-col gap-4 border border-line p-5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs uppercase tracking-label text-fg">{labelOf(a)}</span>
                {a.isDefault && <Badge variant="outline">{t("account.addresses.default")}</Badge>}
              </div>
              <AddressSummary address={a} />
              <div className="mt-auto flex items-center gap-1 border-t border-line pt-3">
                <div className="me-auto">
                  {!a.isDefault && (
                    <Button
                      variant="link"
                      className="min-h-11 text-xs"
                      onClick={() => void run(() => setDefault(a.id), t("account.addresses.defaultSet"))}
                    >
                      {t("account.addresses.makeDefault")}
                    </Button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditing(a);
                    setFormOpen(true);
                  }}
                  aria-label={t("account.addresses.editLabel", { label: labelOf(a) })}
                  className="flex h-11 w-11 items-center justify-center text-muted hover:text-fg"
                >
                  <Pencil className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleting(a)}
                  aria-label={t("account.addresses.deleteLabel", { label: labelOf(a) })}
                  className="flex h-11 w-11 items-center justify-center text-muted hover:text-danger"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <AddressFormModal open={formOpen} address={editing} onClose={() => setFormOpen(false)} />
      <ConfirmDialog
        open={deleting !== null}
        onCancel={() => setDeleting(null)}
        closeLabel={t("common.close")}
        onConfirm={() => {
          const target = deleting;
          setDeleting(null);
          if (target) void run(() => remove(target.id), t("account.addresses.deleted"));
        }}
        title={t("account.addresses.deleteTitle")}
        body={t("account.addresses.deleteBody", { label: deleting ? labelOf(deleting) : "" })}
        confirmLabel={t("common.delete")}
        cancelLabel={t("common.cancel")}
        destructive
      />
    </div>
  );
}
