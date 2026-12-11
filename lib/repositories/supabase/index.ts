import type { Repositories } from "../types";
import { SupabaseCustomerRepository } from "./customers";
import { SupabaseDiscountRepository } from "./discounts";
import { SupabaseOrderRepository } from "./orders";
import { SupabaseProductRepository } from "./products";

export const supabaseRepositories: Repositories = {
  products: new SupabaseProductRepository(),
  orders: new SupabaseOrderRepository(),
  discounts: new SupabaseDiscountRepository(),
  customers: new SupabaseCustomerRepository(),
};
