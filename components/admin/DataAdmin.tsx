"use client";

import { useRef, useState, type ReactNode } from "react";
import { Database, FileJson, FileSpreadsheet, RotateCcw, Upload } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { repositories, RepositoryError } from "@/lib/repositories";
import { useDiscountStore } from "@/lib/store/discountStore";
import { useOrderStore } from "@/lib/store/orderStore";
import { useProductStore } from "@/lib/store/productStore";
import { toast } from "@/lib/store/toastStore";
import { ordersToCsv } from "@/lib/utils/csv";
import { downloadFile } from "@/lib/utils/download";
import { formatBytes } from "@/lib/utils/storage";
import { backupSchema } from "@/lib/utils/validation";
import type { StoreBackup } from "@/types";
import { AdminPageHeader } from "./AdminPageHeader";
import { useStorageUsage } from "./StorageWarning";

function Panel({
  icon: Icon,
  title,
  body,
  children,
}: {
  icon: typeof Database;
  title: string;
  body: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-5 border border-line bg-surface p-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-4">
        <Icon className="mt-0.5 h-5 w-5 shrink-0 text-accent" strokeWidth={1.5} aria-hidden />
        <div className="flex flex-col gap-1">
          <h2 className="text-sm font-medium text-fg">{title}</h2>
          <p className="max-w-md text-xs leading-relaxed text-muted">{body}</p>
        </div>
      </div>
      <div className="shrink-0">{children}</div>
    </section>
  );
}

async function reloadAll() {
  await Promise.all([
    useProductStore.getState().load(true),
    useOrderStore.getState().load(true),
    useDiscountStore.getState().load(true),
  ]);
}

export function DataAdmin() {
  const { t } = useTranslation();
  const usage = useStorageUsage();
  const orders = useOrderStore((s) => s.orders);
  const fileRef = useRef<HTMLInputElement>(null);
  const [pendingImport, setPendingImport] = useState<StoreBackup | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [busy, setBusy] = useState(false);
  const stamp = () => new Date().toISOString().slice(0, 10);

  const exportCsv = () => {
    downloadFile(`zaza-orders-${stamp()}.csv`, ordersToCsv(orders), "text/csv;charset=utf-8");
    toast(t("admin.ordersPage.exported"), { variant: "success" });
  };

  const exportJson = async () => {
    const backup = await repositories.backup.exportAll();
    downloadFile(`zaza-backup-${stamp()}.json`, JSON.stringify(backup, null, 2), "application/json");
    toast(t("admin.dataPage.exported"), { variant: "success" });
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const parsed = backupSchema.safeParse(JSON.parse(await file.text()));
      if (!parsed.success) throw new Error("invalid");
      setPendingImport(parsed.data as StoreBackup);
    } catch {
      toast(t("admin.dataPage.importInvalid"), { variant: "error" });
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const runImport = async () => {
    if (!pendingImport) return;
    setBusy(true);
    try {
      await repositories.backup.importAll(pendingImport);
      await reloadAll();
      toast(t("admin.dataPage.importSuccess"), { variant: "success" });
    } catch (e) {
      toast(
        e instanceof RepositoryError && e.code === "quota" ? t("admin.saveFailedQuota") : t("checkout.genericError"),
        { variant: "error" },
      );
    } finally {
      setBusy(false);
      setPendingImport(null);
    }
  };

  const runReset = async () => {
    setBusy(true);
    try {
      await repositories.backup.resetToSeed();
      await reloadAll();
      toast(t("admin.dataPage.resetDone"), { variant: "success" });
    } finally {
      setBusy(false);
      setConfirmReset(false);
    }
  };

  return (
    <>
      <AdminPageHeader
        title={t("admin.dataPage.title")}
        meta={
          usage
            ? t("admin.storageUsage", { used: formatBytes(usage.usedBytes), budget: formatBytes(usage.budgetBytes) })
            : undefined
        }
      />
      <p className="text-sm text-muted">{t("admin.dataPage.intro")}</p>

      {usage && (
        <div className="h-1 w-full bg-elevated" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(usage.ratio * 100)} aria-label={t("admin.storageUsage", { used: formatBytes(usage.usedBytes), budget: formatBytes(usage.budgetBytes) })}>
          <div
            className={usage.nearFull ? "h-full bg-danger" : "h-full bg-accent"}
            style={{ width: `${Math.min(100, usage.ratio * 100)}%` }}
          />
        </div>
      )}

      <div className="flex flex-col gap-4">
        <Panel icon={FileSpreadsheet} title={t("admin.dataPage.exportCsvTitle")} body={t("admin.dataPage.exportCsvBody")}>
          <Button variant="secondary" onClick={exportCsv} disabled={orders.length === 0}>
            {t("admin.dataPage.exportCsv")}
          </Button>
        </Panel>
        <Panel icon={FileJson} title={t("admin.dataPage.exportJsonTitle")} body={t("admin.dataPage.exportJsonBody")}>
          <Button variant="secondary" onClick={() => void exportJson()}>
            {t("admin.dataPage.exportJson")}
          </Button>
        </Panel>
        <Panel icon={Upload} title={t("admin.dataPage.importTitle")} body={t("admin.dataPage.importBody")}>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            id="backup-file"
            onChange={(e) => void onFile(e.target.files?.[0])}
          />
          <Button variant="secondary" onClick={() => fileRef.current?.click()}>
            {t("admin.dataPage.import")}
          </Button>
        </Panel>
        <Panel icon={RotateCcw} title={t("admin.dataPage.resetTitle")} body={t("admin.dataPage.resetBody")}>
          <Button variant="danger" onClick={() => setConfirmReset(true)}>
            {t("admin.dataPage.reset")}
          </Button>
        </Panel>
      </div>

      <ConfirmDialog
        open={pendingImport !== null}
        title={t("admin.dataPage.importConfirmTitle")}
        body={t("admin.dataPage.importConfirmBody", {
          products: pendingImport?.products.length ?? 0,
          orders: pendingImport?.orders.length ?? 0,
          discounts: pendingImport?.discounts.length ?? 0,
        })}
        confirmLabel={t("admin.dataPage.importConfirm")}
        cancelLabel={t("common.cancel")}
        closeLabel={t("common.close")}
        destructive
        busy={busy}
        onConfirm={() => void runImport()}
        onCancel={() => setPendingImport(null)}
      />
      <ConfirmDialog
        open={confirmReset}
        title={t("admin.dataPage.resetConfirmTitle")}
        body={t("admin.dataPage.resetConfirmBody")}
        confirmLabel={t("admin.dataPage.reset")}
        cancelLabel={t("common.cancel")}
        closeLabel={t("common.close")}
        destructive
        busy={busy}
        onConfirm={() => void runReset()}
        onCancel={() => setConfirmReset(false)}
      />
    </>
  );
}
