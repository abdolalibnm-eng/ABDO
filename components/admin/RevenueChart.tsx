"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { colors } from "@/lib/design-tokens";
import { useTranslation } from "@/lib/i18n/useTranslation";
import type { RevenuePoint } from "@/lib/utils/analytics";
import { formatPrice } from "@/lib/utils/format";

export default function RevenueChart({ data }: { data: RevenuePoint[] }) {
  const { t, locale, isRtl } = useTranslation();
  const dayLabel = (iso: string) =>
    new Intl.DateTimeFormat(locale === "ar" ? "ar-MA" : "en-GB", { day: "2-digit", month: "short" }).format(
      new Date(`${iso}T12:00:00`),
    );

  return (
    <div className="h-64 w-full" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={isRtl ? [...data].reverse() : data} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={colors.line} />
          <XAxis
            dataKey="date"
            tickFormatter={dayLabel}
            tick={{ fill: colors.muted, fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: colors.line }}
            interval="preserveStartEnd"
            minTickGap={24}
          />
          <YAxis
            orientation={isRtl ? "right" : "left"}
            tick={{ fill: colors.muted, fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            width={48}
            allowDecimals={false}
          />
          <Tooltip
            cursor={{ fill: colors.elevated }}
            contentStyle={{
              background: colors.elevated,
              border: `1px solid ${colors["line-strong"]}`,
              borderRadius: 2,
              fontSize: 12,
              color: colors.fg,
            }}
            labelStyle={{ color: colors.muted, marginBottom: 4 }}
            labelFormatter={(label) => dayLabel(String(label))}
            formatter={(value) => [formatPrice(Number(value), locale), t("admin.stats.revenue")]}
          />
          <Bar dataKey="revenue" fill={colors.accent} maxBarSize={18} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
