import type { Repositories } from "../types";
import { SupabaseCustomerRepository } from "./customers";
import { SupabaseDiscountRepository } from "./discounts";
import { SupabaseOrderRepository } from "./orders";
import { SupabaseProductRepository } from "./products";
import { SupabaseSettingsRepository } from "./settings";

export const supabaseRepositories: Repositories = {
  settings: new SupabaseSettingsRepository(),
  products: new SupabaseProductRepository(),
  orders: new SupabaseOrderRepository(),
  discounts: new SupabaseDiscountRepository(),
  customers: new SupabaseCustomerRepository(),
};
