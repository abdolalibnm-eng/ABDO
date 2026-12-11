"use client";

import { Field, describedBy } from "@/components/ui/Field";
import { Input, Textarea } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { MOROCCAN_CITIES, OTHER_CITY } from "@/data/cities";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { useTranslation } from "@/lib/i18n/useTranslation";

export interface AddressFieldValues {
  label?: string;
  city: string;
  otherCity?: string;
  neighborhood?: string;
  street: string;
  building?: string;
  landmark?: string;
  deliveryNotes?: string;
}

type Key = keyof AddressFieldValues;

interface AddressFieldsProps {
  values: AddressFieldValues;
  errorKey: (field: Key) => TranslationKey | undefined;
  setField: (field: Key, value: string) => void;
  onBlur: (field: Key) => void;
  /** Prefix for element ids (two forms can be on one page). */
  idPrefix?: string;
  showLabel?: boolean;
}

/** Structured Moroccan delivery address: city dropdown + Other, neighborhood, street, building, landmark, notes. */
export function AddressFields({ values, errorKey, setField, onBlur, idPrefix = "", showLabel = true }: AddressFieldsProps) {
  const { t } = useTranslation();
  const id = (f: Key) => `${idPrefix}${f}`;
  const err = (f: Key) => (errorKey(f) ? t(errorKey(f)!) : undefined);
  const cityOptions = [
    ...MOROCCAN_CITIES.map((c) => ({ value: c, label: c })),
    { value: OTHER_CITY, label: t("checkout.otherCity") },
  ];

  const text = (f: Key, label: TranslationKey, placeholder: TranslationKey, opts: { optional?: boolean; autoComplete?: string } = {}) => (
    <Field id={id(f)} label={t(label)} error={err(f)} optionalLabel={opts.optional ? t("common.optional") : undefined}>
      <Input
        id={id(f)}
        name={f}
        autoComplete={opts.autoComplete ?? "off"}
        placeholder={t(placeholder)}
        value={values[f] ?? ""}
        onChange={(e) => setField(f, e.target.value)}
        onBlur={() => onBlur(f)}
        invalid={!!err(f)}
        aria-describedby={describedBy(id(f), err(f))}
        aria-required={!opts.optional || undefined}
      />
    </Field>
  );

  return (
    <div className="flex flex-col gap-6">
      {showLabel && text("label", "account.addresses.label", "account.addresses.labelPlaceholder", { optional: true })}

      <div className="grid gap-6 sm:grid-cols-2">
        <Field id={id("city")} label={t("checkout.city")} error={err("city")} className={values.city === OTHER_CITY ? "" : "sm:col-span-2"}>
          <Select
            id={id("city")}
            name="city"
            autoComplete="address-level2"
            placeholder={t("checkout.cityPlaceholder")}
            options={cityOptions}
            value={values.city}
            onChange={(e) => setField("city", e.target.value)}
            onBlur={() => onBlur("city")}
            invalid={!!err("city")}
            aria-describedby={describedBy(id("city"), err("city"))}
            aria-required
          />
        </Field>
        {values.city === OTHER_CITY &&
          text("otherCity", "checkout.otherCityName", "checkout.otherCityPlaceholder", { autoComplete: "address-level2" })}
      </div>

      {text("neighborhood", "account.addresses.neighborhood", "account.addresses.neighborhoodPlaceholder", {
        optional: true,
        autoComplete: "address-level3",
      })}
      {text("street", "account.addresses.street", "account.addresses.streetPlaceholder", { autoComplete: "address-line1" })}
      <div className="grid gap-6 sm:grid-cols-2">
        {text("building", "account.addresses.building", "account.addresses.buildingPlaceholder", {
          optional: true,
          autoComplete: "address-line2",
        })}
        {text("landmark", "account.addresses.landmark", "account.addresses.landmarkPlaceholder", { optional: true })}
      </div>

      <Field
        id={id("deliveryNotes")}
        label={t("account.addresses.deliveryNotes")}
        optionalLabel={t("common.optional")}
        error={err("deliveryNotes")}
      >
        <Textarea
          id={id("deliveryNotes")}
          name="deliveryNotes"
          rows={2}
          maxLength={300}
          placeholder={t("account.addresses.deliveryNotesPlaceholder")}
          value={values.deliveryNotes ?? ""}
          onChange={(e) => setField("deliveryNotes", e.target.value)}
          onBlur={() => onBlur("deliveryNotes")}
          invalid={!!err("deliveryNotes")}
          aria-describedby={describedBy(id("deliveryNotes"), err("deliveryNotes"))}
        />
      </Field>
    </div>
  );
}

/** Saved city value back to the form: unknown cities become "Other". */
export function cityToForm(city: string): { city: string; otherCity: string } {
  return (MOROCCAN_CITIES as readonly string[]).includes(city) ? { city, otherCity: "" } : { city: OTHER_CITY, otherCity: city };
}

export function cityFromForm(values: { city: string; otherCity?: string }): string {
  return values.city === OTHER_CITY ? (values.otherCity ?? "").trim() : values.city;
}
