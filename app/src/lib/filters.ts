// Global filter state lives in the URL search params (shared across pages via the root route).
export interface Filters {
  country?: number;
  who?: string;
  income?: string;
  model?: string;
  system?: number;
  area?: string;
  from?: number; // date_id
  to?: number; // date_id
  phase?: string;
}

export type FilterKey = keyof Filters;
export type FilterPatch = { [K in FilterKey]?: Filters[K] | undefined };

const numParam = (v: unknown) => {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : undefined;
};
const strParam = (v: unknown) => (typeof v === "string" && v.length > 0 ? v : undefined);

export function cleanFilters(input: FilterPatch): Filters {
  const out: Filters = {};
  (Object.keys(input) as FilterKey[]).forEach((k) => {
    const v = input[k];
    if (v !== undefined && v !== "") (out as Record<string, unknown>)[k] = v;
  });
  return out;
}

export function validateFilters(search: Record<string, unknown>): Filters {
  return cleanFilters({
    country: numParam(search["country"]),
    who: strParam(search["who"]),
    income: strParam(search["income"]),
    model: strParam(search["model"]),
    system: numParam(search["system"]),
    area: strParam(search["area"]),
    from: numParam(search["from"]),
    to: numParam(search["to"]),
    phase: strParam(search["phase"]),
  });
}
