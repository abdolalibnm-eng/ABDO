import { dictionaries, translate } from "@/lib/i18n/dictionaries";
import type { Order } from "@/types";
import { formatPhone, formatPrice } from "./format";
import { toWhatsAppNumber } from "./phone";

/**
 * Builds the pre-filled order message in the customer's language.
 * Plain text with WhatsApp *bold* markers; URL encoding happens in the link builder.
 */
export function buildOrderMessage(order: Order): string {
  const { locale } = order;
  const dict = dictionaries[locale];
  const t = (key: Parameters<typeof translate>[1]) => translate(dict, key);
  const price = (n: number) => formatPrice(n, locale);
  const divider = "------------------------------";

  const lines: string[] = [
    t("whatsapp.greeting"),
    "",
    `*${t("whatsapp.order")}: ${order.id}*`,
    divider,
    `*${t("whatsapp.items")}*`,
    ...order.items.map(
      (item, i) =>
        `${i + 1}. ${item.name[locale] || item.name.en}\n   ${t("whatsapp.size")} ${item.size} × ${item.quantity} = ${price(item.price * item.quantity)}`,
    ),
    divider,
    `${t("whatsapp.subtotal")}: ${price(order.subtotal)}`,
  ];

  if (order.discount > 0) {
    lines.push(
      `${t("whatsapp.discount")}${order.discountCode ? ` (${order.discountCode})` : ""}: -${price(order.discount)}`,
    );
  }

  lines.push(
    `${t("whatsapp.delivery")}: ${order.deliveryFee > 0 ? price(order.deliveryFee) : t("whatsapp.deliveryFree")}`,
    `*${t("whatsapp.total")}: ${price(order.total)}*`,
    t("whatsapp.payment"),
    divider,
    `*${t("whatsapp.customer")}*`,
    `${t("whatsapp.name")}: ${order.customer.fullName}`,
    `${t("whatsapp.phone")}: ${formatPhone(order.customer.phone)}`,
    `${t("whatsapp.city")}: ${order.customer.city}`,
    `${t("whatsapp.address")}: ${order.customer.address}`,
  );

  if (order.customer.notes) lines.push(`${t("whatsapp.notes")}: ${order.customer.notes}`);

  return lines.join("\n");
}

/** wa.me link to the store (number from the owner's settings) with the order pre-filled. */
export function buildStoreWhatsAppLink(order: Order, storeNumber: string): string {
  return `https://wa.me/${storeNumber}?text=${encodeURIComponent(buildOrderMessage(order))}`;
}

/** wa.me link from the admin to a customer. */
export function buildCustomerWhatsAppLink(order: Order): string {
  const dict = dictionaries[order.locale];
  const text = translate(dict, "whatsapp.adminGreeting", {
    name: order.customer.fullName,
    id: order.id,
  });
  return `https://wa.me/${toWhatsAppNumber(order.customer.phone)}?text=${encodeURIComponent(text)}`;
}

/** Generic contact link to the store (footer). */
export function buildContactLink(storeNumber: string): string {
  return `https://wa.me/${storeNumber}`;
}

/** wa.me link from the admin to any customer phone (Customers page). */
export function buildPhoneWhatsAppLink(phone: string): string {
  return `https://wa.me/${toWhatsAppNumber(phone)}`;
}
