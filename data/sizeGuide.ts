import type { Category, Size } from "@/types";

export type MeasurementKey = "chest" | "length" | "waist" | "inseam" | "head";

export interface SizeGuideTable {
  measurements: MeasurementKey[];
  rows: Record<Size, number[]>;
}

/** Garment measurements in centimetres, measured flat and doubled where relevant. */
export const SIZE_GUIDE: Record<Category, SizeGuideTable> = {
  tops: {
    measurements: ["chest", "length"],
    rows: { S: [112, 70], M: [118, 72], L: [124, 74], XL: [130, 76] },
  },
  outerwear: {
    measurements: ["chest", "length"],
    rows: { S: [120, 68], M: [126, 70], L: [132, 72], XL: [138, 74] },
  },
  bottoms: {
    measurements: ["waist", "length", "inseam"],
    rows: { S: [74, 100, 76], M: [80, 102, 78], L: [86, 104, 80], XL: [92, 106, 82] },
  },
  accessories: {
    measurements: ["head"],
    rows: { S: [55], M: [57], L: [59], XL: [61] },
  },
};
