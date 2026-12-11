import { getSupabase } from "@/lib/supabase/client";
import type { StoreSettings } from "@/types";
import { RepositoryError, type SettingsRepository } from "../types";
import { checkMaybe } from "./errors";
import { toSettings } from "./mappers";

export class SupabaseSettingsRepository implements SettingsRepository {
  async get(): Promise<StoreSettings> {
    const row = checkMaybe(await getSupabase().from("store_settings").select("*").eq("id", 1).maybeSingle());
    if (!row) throw new RepositoryError("not-found");
    return toSettings(row);
  }

  async save(settings: Omit<StoreSettings, "catalogVersion">): Promise<StoreSettings> {
    const row = checkMaybe(
      await getSupabase()
        .from("store_settings")
        .update({
          whatsapp_number: settings.whatsappNumber,
          announcement: { en: settings.announcement.en, ar: settings.announcement.ar },
          delivery_fee: settings.deliveryFee,
          free_delivery_threshold: settings.freeDeliveryThreshold,
        })
        .eq("id", 1)
        .select("*")
        .maybeSingle(),
    );
    // RLS turns a non-admin update into "0 rows", not an error.
    if (!row) throw new RepositoryError("forbidden");
    return toSettings(row);
  }
}
