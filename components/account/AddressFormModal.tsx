"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useZodForm } from "@/lib/hooks/useZodForm";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { useAddressStore } from "@/lib/store/addressStore";
import { toast } from "@/lib/store/toastStore";
import { addressSchema } from "@/lib/utils/validation";
import type { Address } from "@/types";
import { AddressFields, cityFromForm, cityToForm, type AddressFieldValues } from "./AddressFields";

const EMPTY: Required<AddressFieldValues> = {
  label: "",
  city: "",
  otherCity: "",
  neighborhood: "",
  street: "",
  building: "",
  landmark: "",
  deliveryNotes: "",
};

const toValues = (a: Address | null): Required<AddressFieldValues> =>
  a
    ? {
        label: a.label,
        ...cityToForm(a.city),
        neighborhood: a.neighborhood,
        street: a.street,
        building: a.building,
        landmark: a.landmark,
        deliveryNotes: a.deliveryNotes,
      }
    : EMPTY;

export function AddressFormModal({
  open,
  address,
  onClose,
}: {
  open: boolean;
  /** null = new address */
  address: Address | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const save = useAddressStore((s) => s.save);
  const form = useZodForm(addressSchema, toValues(address));
  const [makeDefault, setMakeDefault] = useState(false);
  const [busy, setBusy] = useState(false);

  const { setValues, setErrors } = form;
  useEffect(() => {
    if (!open) return;
    setValues(toValues(address));
    setErrors({});
    setMakeDefault(address?.isDefault ?? false);
  }, [open, address, setValues, setErrors]);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const data = form.validate();
    if (!data) return;
    setBusy(true);
    try {
      await save({
        id: address?.id,
        label: data.label ?? "",
        city: cityFromForm(data),
        neighborhood: data.neighborhood ?? "",
        street: data.street,
        building: data.building ?? "",
        landmark: data.landmark ?? "",
        deliveryNotes: data.deliveryNotes ?? "",
        isDefault: makeDefault,
      });
      toast(t("account.addresses.saved"), { variant: "success" });
      onClose();
    } catch {
      toast(t("auth.errors.generic"), { variant: "error" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={address ? t("account.addresses.edit") : t("account.addresses.new")}
      closeLabel={t("common.close")}
      size="lg"
    >
      <form ref={form.formRef} onSubmit={onSubmit} noValidate className="flex flex-col gap-6 p-6">
        <AddressFields
          idPrefix="addr-"
          values={form.values}
          errorKey={form.errorKey}
          setField={(f, v) => form.setField(f, v)}
          onBlur={form.onBlur}
        />
        {!address?.isDefault && (
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-fg">
            <input
              type="checkbox"
              checked={makeDefault}
              onChange={(e) => setMakeDefault(e.target.checked)}
              className="h-4 w-4 accent-fg"
            />
            {t("account.addresses.isDefault")}
          </label>
        )}
        <div className="flex gap-3">
          <Button variant="ghost" onClick={onClose} className="flex-1">
            {t("common.cancel")}
          </Button>
          <Button type="submit" className="flex-1" disabled={busy} aria-busy={busy}>
            {t("common.save")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
