export type Brand = { name: string; site: string; kind: string; keys: string[] };
export const BRANDS: Brand[];
export function plain(s: string): string;
export function brandOf(name: string): Brand | null;
export function kindOf(name: string): string | null;
export function findBrands(q: string): Brand[];
