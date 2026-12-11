"use client";

import { ADMIN_BASE } from "@/lib/admin/routes";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { MessageCircle, Phone, Search, Users } from "lucide-react";
import { AddressSummary } from "@/components/account/AddressesTab";
import { OrderStatusBadge } from "@/components/order/OrderStatusBadge";
import { Badge } from "@/components/ui/Badge";
import { buttonClasses } from "@/components/ui/Button";
import { Drawer } from "@/components/ui/Drawer";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Skeleton, SkeletonText } from "@/components/ui/Skeleton";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { repositories } from "@/lib/repositories";
import { useCustomerStore } from "@/lib/store/customerStore";
import { formatDate, formatPhone, formatPrice } from "@/lib/utils/format";
import { normalizeSearch } from "@/lib/utils/search";
import { buildPhoneWhatsAppLink } from "@/lib/utils/whatsapp";
import type { Address, CustomerSummary, Order } from "@/types";
import { AdminPageHeader } from "./AdminPageHeader";

export function CustomersAdmin() {
  const { t, locale } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const customers = useCustomerStore((s) => s.customers);
  const ready = useCustomerStore((s) => s.status === "ready");
  const [query, setQuery] = useState("");

  useEffect(() => {
    void useCustomerStore.getState().load(true);
  }, []);

  const selectedId = params.get("id");
  const selected = selectedId ? (customers.find((c) => c.id === selectedId) ?? null) : null;
  const select = (id: string | null) => router.replace(id ? `${pathname}?id=${id}` : pathname, { scroll: false });

  const filtered = useMemo(() => {
    const q = normalizeSearch(query);
    const digits = query.replace(/\D/g, "");
    if (!q) return customers;
    return customers.filter((c) => {
      if (normalizeSearch(c.fullName).includes(q) || normalizeSearch(c.email).includes(q)) return true;
      if (digits.length >= 3) {
        const local = digits.startsWith("0") ? digits.slice(1) : digits;
        return c.phone.replace(/\D/g, "").includes(local);
      }
      return false;
    });
  }, [customers, query]);

  return (
    <>
      <AdminPageHeader
        title={t("admin.customersPage.title")}
        meta={ready ? t("admin.customersPage.count", { count: filtered.length }) : undefined}
      />

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" strokeWidth={1.5} aria-hidden />
        <Input
          type="search"
          aria-label={t("admin.customersPage.search")}
          placeholder={t("admin.customersPage.search")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="ps-11"
        />
      </div>

      {!ready ? (
        <div className="flex flex-col gap-2" aria-busy="true">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          message={customers.length === 0 ? t("admin.customersPage.empty") : t("admin.customersPage.noMatch")}
        />
      ) : (
        <div className="overflow-x-auto border-y border-line">
          <table className="w-full min-w-[44rem] text-sm">
            <thead>
              <tr className="border-b border-line text-2xs uppercase tracking-label text-muted">
                <th scope="col" className="h-11 px-3 text-start font-normal">{t("admin.customersPage.name")}</th>
                <th scope="col" className="h-11 px-3 text-start font-normal">{t("admin.customersPage.phone")}</th>
                <th scope="col" className="h-11 px-3 text-end font-normal">{t("admin.customersPage.orders")}</th>
                <th scope="col" className="h-11 px-3 text-end font-normal">{t("admin.customersPage.spent")}</th>
                <th scope="col" className="h-11 px-3 text-end font-normal">{t("admin.customersPage.lastOrder")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((c) => (
                <tr key={c.id} className="transition-colors hover:bg-surface">
                  <td className="h-14 px-3">
                    <button
                      type="button"
                      onClick={() => select(c.id)}
                      aria-label={t("admin.customersPage.view", { name: c.fullName || c.email })}
                      className="flex flex-col items-start gap-0.5 text-start"
                    >
                      <span className="link-underline flex items-center gap-2 text-fg">
                        {c.fullName || c.email}
                        {c.role === "admin" && <Badge variant="outline">{t("admin.customersPage.admin")}</Badge>}
                      </span>
                      <span className="text-xs text-muted" dir="ltr">
                        {c.email}
                      </span>
                    </button>
                  </td>
                  <td className="h-14 px-3 tabular-nums text-muted" dir="ltr">
                    <span className="rtl:block rtl:text-right">{c.phone ? formatPhone(c.phone) : "—"}</span>
                  </td>
                  <td className="h-14 px-3 text-end tabular-nums text-fg">{c.orderCount}</td>
                  <td className="h-14 px-3 text-end tabular-nums text-fg">{formatPrice(c.totalSpent, locale)}</td>
                  <td className="h-14 px-3 text-end text-muted">
                    {c.lastOrderAt ? formatDate(c.lastOrderAt, locale) : t("admin.customersPage.never")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <CustomerDetail customer={selected} onClose={() => select(null)} />
    </>
  );
}

function CustomerDetail({ customer: selected, onClose }: { customer: CustomerSummary | null; onClose: () => void }) {
  const { t, locale } = useTranslation();
  // Keep the last customer visible while the drawer animates closed.
  const [customer, setCustomer] = useState<CustomerSummary | null>(selected);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [addresses, setAddresses] = useState<Address[] | null>(null);

  useEffect(() => {
    if (!selected) return;
    setCustomer(selected);
    setOrders(null);
    setAddresses(null);
    let active = true;
    Promise.all([repositories.orders.listByUser(selected.id), repositories.customers.listAddresses(selected.id)])
      .then(([o, a]) => {
        if (!active) return;
        setOrders(o);
        setAddresses(a);
      })
      .catch(() => {
        if (!active) return;
        setOrders([]);
        setAddresses([]);
      });
    return () => {
      active = false;
    };
  }, [selected]);

  return (
    <Drawer
      open={selected !== null}
      onClose={onClose}
      title={customer?.fullName || customer?.email || ""}
      closeLabel={t("common.close")}
      className="max-w-lg"
    >
      {customer && (
        <div className="flex flex-col gap-8 p-6">
          <section className="flex flex-col gap-3">
            <p className="text-xs text-muted">{t("admin.customersPage.joined", { date: formatDate(customer.createdAt, locale) })}</p>
            <dl className="grid grid-cols-2 gap-4 border-y border-line py-4 text-sm">
              <div className="flex flex-col gap-1">
                <dt className="text-2xs uppercase tracking-label text-muted">{t("admin.customersPage.orders")}</dt>
                <dd className="tabular-nums text-fg">{customer.orderCount}</dd>
              </div>
              <div className="flex flex-col gap-1">
                <dt className="text-2xs uppercase tracking-label text-muted">{t("admin.customersPage.spent")}</dt>
                <dd className="tabular-nums text-fg">{formatPrice(customer.totalSpent, locale)}</dd>
              </div>
              <div className="col-span-2 flex flex-col gap-1">
                <dt className="text-2xs uppercase tracking-label text-muted">{t("admin.customersPage.email")}</dt>
                <dd className="break-all text-fg" dir="ltr">
                  <span className="rtl:block rtl:text-right">{customer.email}</span>
                </dd>
              </div>
              <div className="col-span-2 flex flex-col gap-1">
                <dt className="text-2xs uppercase tracking-label text-muted">{t("admin.customersPage.phone")}</dt>
                <dd className="tabular-nums text-fg" dir="ltr">
                  <span className="rtl:block rtl:text-right">
                    {customer.phone ? formatPhone(customer.phone) : t("admin.customersPage.noPhone")}
                  </span>
                </dd>
              </div>
            </dl>
            {customer.phone && (
              <div className="flex gap-2">
                <a
                  href={buildPhoneWhatsAppLink(customer.phone)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClasses("secondary", "sm", "flex-1")}
                >
                  <MessageCircle className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                  WhatsApp
                </a>
                <a href={`tel:${customer.phone}`} className={buttonClasses("ghost", "sm")}>
                  <Phone className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                  {t("admin.ordersPage.callCustomer")}
                </a>
              </div>
            )}
          </section>

          <section className="flex flex-col gap-3">
            <h3 className="text-2xs uppercase tracking-label text-muted">{t("admin.customersPage.ordersTitle")}</h3>
            {orders === null ? (
              <SkeletonText lines={3} />
            ) : orders.length === 0 ? (
              <p className="text-sm text-muted">{t("admin.customersPage.noOrders")}</p>
            ) : (
              <ul className="divide-y divide-line border-y border-line">
                {orders.map((o) => (
                  <li key={o.id}>
                    <Link
                      href={`${ADMIN_BASE}/orders?id=${o.id}`}
                      className="flex min-h-14 items-center justify-between gap-3 py-2 transition-colors hover:bg-surface"
                    >
                      <span className="flex flex-col gap-0.5">
                        <span className="text-sm tabular-nums text-fg" dir="ltr">
                          {o.id}
                        </span>
                        <span className="text-xs text-muted">{formatDate(o.createdAt, locale)}</span>
                      </span>
                      <span className="flex items-center gap-3">
                        <OrderStatusBadge status={o.status} />
                        <span className="text-sm tabular-nums text-fg">{formatPrice(o.total, locale)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="flex flex-col gap-3">
            <h3 className="text-2xs uppercase tracking-label text-muted">{t("admin.customersPage.addressesTitle")}</h3>
            {addresses === null ? (
              <SkeletonText lines={3} />
            ) : addresses.length === 0 ? (
              <p className="text-sm text-muted">{t("admin.customersPage.noAddresses")}</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {addresses.map((a) => (
                  <li key={a.id} className="flex flex-col gap-2 border border-line p-4">
                    <span className="flex items-center gap-2 text-xs uppercase tracking-label text-fg">
                      {a.label || t("account.addresses.labelFallback")}
                      {a.isDefault && <Badge variant="outline">{t("account.addresses.default")}</Badge>}
                    </span>
                    <AddressSummary address={a} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </Drawer>
  );
}
