import type { Category } from "@/types";

export const NAV_CATEGORIES: Category[] = ["tops", "bottoms", "outerwear", "accessories"];

export const categoryHref = (category: Category) => `/shop?category=${category}`;
