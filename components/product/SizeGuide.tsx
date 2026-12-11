"use client";

import { Modal } from "@/components/ui/Modal";
import { SIZE_GUIDE } from "@/data/sizeGuide";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { SIZES, type Category } from "@/types";

interface SizeGuideProps {
  open: boolean;
  onClose: () => void;
  category: Category;
}

export function SizeGuide({ open, onClose, category }: SizeGuideProps) {
  const { t } = useTranslation();
  const table = SIZE_GUIDE[category];
  return (
    <Modal open={open} onClose={onClose} title={t("sizeGuide.title")} closeLabel={t("common.close")} size="md">
      <div className="flex flex-col gap-6 p-6">
        <p className="text-sm text-muted">{t("sizeGuide.intro")}</p>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <caption className="sr-only">
              {t("sizeGuide.title")}, {t(`categories.${category}`)}
            </caption>
            <thead>
              <tr className="border-b border-line-strong">
                <th scope="col" className="h-11 pe-4 text-start text-2xs font-normal uppercase tracking-label text-muted">
                  {t("sizeGuide.size")}
                </th>
                {table.measurements.map((m) => (
                  <th key={m} scope="col" className="h-11 px-4 text-end text-2xs font-normal uppercase tracking-label text-muted">
                    {t(`sizeGuide.${m}`)} (cm)
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SIZES.map((size) => (
                <tr key={size} className="border-b border-line">
                  <th scope="row" className="h-12 pe-4 text-start font-medium text-fg">
                    {size}
                  </th>
                  {table.rows[size].map((value, i) => (
                    <td key={i} className="h-12 px-4 text-end tabular-nums text-fg">
                      {value}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs leading-relaxed text-muted">{t("sizeGuide.howToMeasure")}</p>
      </div>
    </Modal>
  );
}
