import { getSupabase } from "@/lib/supabase/client";
import { normalizeCode } from "@/lib/utils/discount";
import type { DiscountCode } from "@/types";
import { RepositoryError, type DiscountRepository } from "../types";
import { check, checkMaybe } from "./errors";
import { toDiscount } from "./mappers";

export class SupabaseDiscountRepository implements DiscountRepository {
  async list(): Promise<DiscountCode[]> {
    const rows = check(
      await getSupabase().from("discount_codes").select("*").order("created_at", { ascending: false }),
    );
    return rows.map(toDiscount);
  }

  async lookup(code: string): Promise<DiscountCode | null> {
    const rows = check(await getSupabase().rpc("lookup_discount", { p_code: normalizeCode(code) }));
    const row = rows[0];
    return row ? toDiscount(row) : null;
  }

  async save(discount: DiscountCode, isNew: boolean): Promise<DiscountCode> {
    const values = {
      code: discount.code,
      type: discount.type,
      value: discount.value,
      min_order: discount.minOrder ?? null,
      is_active: discount.isActive,
    };
    const supabase = getSupabase();
    const row = isNew
      ? check(await supabase.from("discount_codes").insert(values).select("*").single())
      : checkMaybe(await supabase.from("discount_codes").update(values).eq("code", discount.code).select("*").maybeSingle());
    if (!row) throw new RepositoryError("forbidden");
    return toDiscount(row);
  }

  async remove(code: string): Promise<void> {
    checkMaybe(await getSupabase().from("discount_codes").delete().eq("code", code));
  }
}
