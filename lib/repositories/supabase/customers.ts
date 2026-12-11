import { getSupabase } from "@/lib/supabase/client";
import { SIZES, type Address, type AddressInput, type CartItem, type CustomerSummary, type Profile, type Size } from "@/types";
import { RepositoryError, type CustomerRepository } from "../types";
import { check, checkMaybe } from "./errors";
import { toAddress, toProfile, type AddressRow } from "./mappers";

export class SupabaseCustomerRepository implements CustomerRepository {
  async getProfile(userId: string): Promise<Profile | null> {
    const row = checkMaybe(await getSupabase().from("profiles").select("*").eq("id", userId).maybeSingle());
    return row ? toProfile(row) : null;
  }

  async updateProfile(userId: string, patch: Pick<Profile, "fullName" | "phone">): Promise<Profile> {
    const row = checkMaybe(
      await getSupabase()
        .from("profiles")
        .update({ full_name: patch.fullName, phone: patch.phone })
        .eq("id", userId)
        .select("*")
        .maybeSingle(),
    );
    if (!row) throw new RepositoryError("not-found");
    return toProfile(row);
  }

  async listAddresses(userId: string): Promise<Address[]> {
    const rows = check(
      await getSupabase()
        .from("addresses")
        .select("*")
        .eq("user_id", userId)
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: true }),
    );
    return rows.map(toAddress);
  }

  async saveAddress(userId: string, address: AddressInput): Promise<Address> {
    const supabase = getSupabase();
    const fields = {
      label: address.label,
      city: address.city,
      neighborhood: address.neighborhood,
      street: address.street,
      building: address.building,
      landmark: address.landmark,
      delivery_notes: address.deliveryNotes,
    };
    // The default flag is set separately (set_default_address) to keep one default per user.
    const row: AddressRow | null = address.id
      ? checkMaybe(
          await supabase
            .from("addresses")
            .update(fields)
            .eq("id", address.id)
            .select("*")
            .maybeSingle(),
        )
      : check(
          await supabase
            .from("addresses")
            .insert({ ...fields, user_id: userId, is_default: false })
            .select("*")
            .single(),
        );
    if (!row) throw new RepositoryError("not-found");
    if (address.isDefault && !row.is_default) {
      await this.setDefaultAddress(row.id);
      return { ...toAddress(row), isDefault: true };
    }
    return toAddress(row);
  }

  async deleteAddress(id: string): Promise<void> {
    checkMaybe(await getSupabase().from("addresses").delete().eq("id", id));
  }

  async setDefaultAddress(id: string): Promise<void> {
    checkMaybe(await getSupabase().rpc("set_default_address", { p_address_id: id }));
  }

  async getCart(userId: string): Promise<CartItem[]> {
    const rows = check(
      await getSupabase()
        .from("cart_items")
        .select("product_id, size, quantity, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: true }),
    );
    return rows
      .filter((r) => (SIZES as readonly string[]).includes(r.size))
      .map((r) => ({ productId: r.product_id, size: r.size as Size, quantity: r.quantity, addedAt: r.created_at }));
  }

  async replaceCart(userId: string, items: CartItem[]): Promise<void> {
    const supabase = getSupabase();
    // Upsert first so new lines are saved by the very first request, then drop stale lines.
    if (items.length > 0) {
      checkMaybe(
        await supabase.from("cart_items").upsert(
          items.map((i) => ({
            user_id: userId,
            product_id: i.productId,
            size: i.size,
            quantity: Math.min(99, i.quantity),
            created_at: i.addedAt,
          })),
          { onConflict: "user_id,product_id,size" },
        ),
      );
    }
    const key = (i: { productId: string; size: string }) => `${i.productId}::${i.size}`;
    const wanted = new Set(items.map(key));
    const stale = (await this.getCart(userId)).filter((i) => !wanted.has(key(i)));
    for (const item of stale) {
      checkMaybe(
        await supabase
          .from("cart_items")
          .delete()
          .eq("user_id", userId)
          .eq("product_id", item.productId)
          .eq("size", item.size),
      );
    }
  }

  async getWishlist(userId: string): Promise<string[]> {
    const rows = check(
      await getSupabase()
        .from("wishlist_items")
        .select("product_id")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
    );
    return rows.map((r) => r.product_id);
  }

  async addToWishlist(userId: string, productId: string): Promise<void> {
    checkMaybe(
      await getSupabase()
        .from("wishlist_items")
        .upsert({ user_id: userId, product_id: productId }, { onConflict: "user_id,product_id", ignoreDuplicates: true }),
    );
  }

  async removeFromWishlist(userId: string, productId: string): Promise<void> {
    checkMaybe(await getSupabase().from("wishlist_items").delete().eq("user_id", userId).eq("product_id", productId));
  }

  async listCustomers(): Promise<CustomerSummary[]> {
    const rows = check(await getSupabase().rpc("admin_list_customers"));
    return rows.map((r) => ({
      id: r.id,
      fullName: r.full_name,
      phone: r.phone,
      email: r.email,
      role: r.role === "admin" ? "admin" : "customer",
      createdAt: r.created_at,
      orderCount: Number(r.order_count),
      totalSpent: Number(r.total_spent),
      lastOrderAt: r.last_order_at,
    }));
  }
}
