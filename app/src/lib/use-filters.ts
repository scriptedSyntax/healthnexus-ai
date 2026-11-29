import { useNavigate, useSearch } from "@tanstack/react-router";
import { useCallback, useMemo } from "react";
import { cleanFilters, type FilterPatch, type Filters } from "./filters";
import { buildScope } from "./analytics/scope";
import { useDataState } from "./data/store";

export function useFilters() {
  const search = useSearch({ from: "__root__" });
  const navigate = useNavigate();
  const filters: Filters = search;
  const setFilters = useCallback(
    (patch: FilterPatch) => navigate({ to: ".", search: (prev: Filters) => cleanFilters({ ...prev, ...patch }), replace: true }),
    [navigate],
  );
  const reset = useCallback(() => navigate({ to: ".", search: {}, replace: true }), [navigate]);
  return { filters, setFilters, reset };
}

/** Filtered analytics scope for the current page. */
export function useScope() {
  const { dataset } = useDataState();
  const { filters } = useFilters();
  const key = JSON.stringify(filters);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => buildScope(dataset, filters), [dataset, key]);
}
