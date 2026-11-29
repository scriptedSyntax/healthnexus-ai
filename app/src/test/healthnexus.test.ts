import { describe, expect, it } from "vitest";
import { alignWorkforceToYear, wmean } from "@/lib/analytics/aggregate";
import { buildScope } from "@/lib/analytics/scope";
import { validateCsvText } from "@/lib/data/csv";
import { getFixture } from "@/lib/data/fixture";
import { normalisePhase, phaseFor } from "@/lib/data/phases";

describe("HealthNexus AI analytics & CSV validation", () => {
  it("computes population-weighted average over non-missing values only", () => {
    const rows = [
      { val: 80, pop: 100 },
      { val: 90, pop: 300 },
      { val: null, pop: 500 },
      { val: 50, pop: 0 },
    ];
    // (80*100 + 90*300) / (100 + 300) = 35000 / 400 = 87.5
    expect(wmean(rows, (r) => r.val, (r) => r.pop)).toBe(87.5);
  });

  it("maps exact quarter boundaries to the four documented pandemic phases", () => {
    expect(phaseFor(2018, 1)).toBe("Pre-Pandemic");
    expect(phaseFor(2020, 1)).toBe("Pre-Pandemic");
    expect(phaseFor(2020, 2)).toBe("Acute Pandemic");
    expect(phaseFor(2021, 3)).toBe("Acute Pandemic");
    expect(phaseFor(2021, 4)).toBe("Recovery");
    expect(phaseFor(2022, 4)).toBe("Recovery");
    expect(phaseFor(2023, 1)).toBe("Post-Pandemic");
    expect(phaseFor(2024, 4)).toBe("Post-Pandemic");
    expect(normalisePhase("unknown label", 2020, 3)).toBe("Acute Pandemic");
  });

  it("aligns annual workforce survey to yearly average performance without duplicating quarters", () => {
    const dataset = getFixture();
    const scope = buildScope(dataset, {});
    const pairs = alignWorkforceToYear(scope, "vacancy_rate_pct", "elective_wait_weeks", 2024);
    expect(pairs.length).toBe(dataset.systems.length);
    const ids = new Set(pairs.map((p) => p.system_id));
    expect(ids.size).toBe(dataset.systems.length);
  });

  it("validates expected CSV headers and flags missing columns and row-count mismatches", () => {
    const valid = validateCsvText(
      "country",
      "country_id,iso3,country_name,who_region,income_group,is_oecd_member,is_eu_member,healthcare_model,population_millions\n1,ALD,Aldoria,Europe,High income,true,true,Beveridge,12.4\n",
    );
    expect(valid.ok).toBe(true);
    expect(valid.rowCount).toBe(1);
    expect(valid.warnings.some((w) => w.includes("Expected 32 rows"))).toBe(true);

    const bad = validateCsvText("country", "country_id,iso3\n1,ALD\n");
    expect(bad.ok).toBe(false);
    expect(bad.errors[0]).toContain("Missing required columns");
  });
});