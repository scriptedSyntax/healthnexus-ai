# HealthNexus AI
## Healthcare System Performance, Capacity & Resource Intelligence

## Run locally

From the repository root, run these commands in PowerShell:

```powershell
Set-Location app
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
bun install
bun run dev
```

Before starting the app, add your `DATABASE_URL` to `app/.env.local`. To enable live AI insights, also set `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`. Keep `.env.local` private and do not commit it. When Vite starts, open [http://localhost:3000](http://localhost:3000).

**Product blueprint | 10Alytics Global Hackathon 2026 | Version 1.0**

> **Product in two paragraphs**  
> HealthNexus AI is a healthcare intelligence and decision-support platform for ministries of health, regional health planners, hospital networks, development organisations and healthcare analysts. It brings healthcare performance, service capacity, workforce, outcomes, expenditure and recovery indicators into one clear workspace. Users can compare countries and regions, monitor operational pressure, understand how indicators move together, identify areas that deserve attention and review evidence-backed planning insights. The first version will use the five healthcare files supplied for the hackathon as its primary and exclusive source of analytical data.
>
> The product's value is faster, more joined-up healthcare planning: decision-makers can move from scattered spreadsheets to comparable indicators, transparent pressure signals and a prioritised view of operational questions. Its future commercial model could combine recurring SaaS subscriptions for health authorities and provider networks with paid onboarding, data integration, benchmarking and custom reporting. Reusable software and recurring contracts create the potential for attractive software margins as deployments grow, but no margin percentage should be claimed until hosting, support, AI usage, integration and delivery costs are measured in a pilot. The initial AI feature does not require training a model: use a hosted, pre-trained language model through a secure server-side API to explain metrics already calculated by the platform. The numbers remain deterministic and traceable to the data.

---

## 1. Executive summary

HealthNexus AI turns connected healthcare datasets into operational intelligence. It is not an electronic medical record, patient diagnosis tool, hospital billing system or inventory management system. It is a planning and analytics product that helps decision-makers understand system-level pressure and make better-informed resource allocation decisions.

The hackathon prototype will focus on six connected questions:

1. **Performance:** How are health systems performing across service delivery and outcomes?
2. **Capacity:** Where are bed availability, ICU occupancy, emergency performance and waiting times under pressure?
3. **Workforce:** Where are staffing density, vacancies and burnout signals concerning?
4. **Outcomes:** What do mortality, readmissions and disease indicators show over time?
5. **Finance:** How does health expenditure compare with available capacity and service indicators?
6. **Resilience:** How did health systems change across the pre-pandemic, acute-pandemic, recovery and post-pandemic phases?

The central product experience is a clean executive dashboard followed by focused analytical pages and an AI Insights workspace. The prototype should make the data useful without overstating what it proves.

## 2. Problem statement

Healthcare leaders often need to review capacity, service performance, workforce, outcomes and spending across separate reports and datasets. This makes it difficult to see the relationship between operational pressures, compare health systems consistently, identify where attention is needed and communicate evidence to decision-makers.

**Problem statement:** Healthcare planners and provider networks lack a unified, accessible way to interpret system-level performance, capacity, workforce and expenditure indicators together, making it harder to identify emerging operational pressure and prioritise the use of existing healthcare resources.

The hackathon case study specifically asks how healthcare providers can increase patient capacity and improve essential medical-supply availability while reducing resource wastage, unnecessary procurement and environmental impact. The supplied files support analysis of capacity, workforce, service delivery, outcomes and spending. They do **not** contain stock levels, medicine expiry, procurement, disposal, emissions, water or energy fields. HealthNexus must therefore treat supply-waste optimisation as a future extension, not as an outcome already measured by this dataset.

## 3. Product description and value proposition

### What it is

A multi-country, multi-region healthcare analytics workspace that combines operational indicators, gives users a consistent view of system performance, and uses AI to explain evidence-derived patterns in plain language.

### What it helps users do

- Monitor capacity and service indicators over time.
- Compare countries, WHO regions, income groups and simulated health-system regions.
- Explore relationships between workforce pressure and service performance.
- Review mortality, readmission and disease indicators in context.
- Compare expenditure with service and capacity indicators without assuming causation.
- Understand how indicators changed across pandemic phases.
- Receive concise, traceable summaries of what the data shows and what deserves further investigation.

### Value proposition

**One place to see healthcare pressure, understand the contributing indicators and prioritise where to investigate next.**

The value is decision support and reduced analysis friction. The platform does not automatically allocate staff, beds, medicines or budgets; it helps authorised people make better-informed decisions.

## 4. Vision, objectives and non-goals

### Vision

Become a trusted healthcare system intelligence layer that helps public and private healthcare organisations turn operational data into clearer, more responsible planning decisions.

### MVP objectives

- Load and connect the five supplied healthcare datasets correctly.
- Show a coherent national and regional overview.
- Provide filters for country, WHO region, income group, health-system region and time period.
- Display capacity, workforce, outcome, expenditure and resilience indicators.
- Explain patterns using a grounded AI insight layer.
- Show data provenance, metric definitions and limitations beside the analysis.
- Provide a polished, usable web prototype that can be demonstrated live.

### Explicit non-goals for the hackathon MVP

- No diagnosis, treatment recommendations or patient-level risk scoring.
- No patient-identifiable or clinical record processing.
- No live hospital integrations or production health information exchange.
- No automated staff scheduling, procurement or bed allocation.
- No claim that the supplied dataset measures medical waste, stockouts, expired medicine, emissions, water or energy use.
- No custom model training requirement.

## 5. Target users and primary jobs

| User | Main job | Product value |
|---|---|---|
| Ministry / national health planner | Understand system-wide performance and where pressure is concentrated | Country comparisons, trends, capacity and workforce views |
| Regional health manager | Identify regional bottlenecks and track operational indicators | Regional explorer, pressure signals and trend comparisons |
| Hospital network executive | Review service delivery, staffing and spending patterns | Service, workforce and expenditure analysis |
| Health policy / research analyst | Explore trends, relationships and recovery patterns | Filterable data, documented metrics and exportable analysis |
| Development organisation / funder | Identify where further assessment or support may be useful | Comparative profiles and transparent priority indicators |

The MVP is designed for professional decision-makers, not patients.

## 6. Data strategy and source hierarchy

### Source priority

**Tier 1 - supplied internal hackathon files (exclusive source for the first analytical MVP).** The first version must work using the files already supplied in the `healthcare/` folder. Do not silently supplement missing internal variables with invented or external figures. Treat the supplied performance and workforce values as a simulated scenario dataset and label them clearly in the interface. Country names and selected reference attributes are included, while the regional health-system records are fictional.

**Tier 2 - official external data (optional future enrichment only).** External sources may be added after the internal version works and its calculations are verified. Every external indicator must be stored with its publisher, source URL, indicator code, unit, geography, year, retrieval date, licence/usage note and any methodological caveat. External values must be shown as a separate data layer and must never overwrite the supplied scenario data.

### Supplied healthcare files

| File | Grain / size | Core fields and use |
|---|---|---|
| `country.csv` | 32 countries x 9 columns | `country_id`, `iso3`, `country_name`, `who_region`, `income_group`, membership flags, `healthcare_model`, `population_millions`. Country filter and benchmark dimensions. |
| `date.csv` | 28 quarters x 9 columns | `date_id`, quarter dates, `year`, `quarter`, `year_quarter`, `uk_fiscal_year`, `pandemic_phase`, `is_acute_pandemic`. Time filters and phase comparisons. |
| `health_system.csv` | 212 fictional regions x 7 columns | `system_id`, `country_id`, `system_code`, `system_name`, `area_type`, `population_thousands`, `hospitals_count`. Regional grouping and population weights. |
| `fact_health_performance.csv` | 5,936 region-quarter rows x 17 columns | Capacity, service, outcomes, disease and health-spend metrics. Main quarterly fact table. |
| `workforce.csv` | 1,484 region-year rows x 10 columns | Annual workforce density, vacancy, burnout and international recruitment metrics. Main annual workforce fact table. |

### Key performance columns

- Capacity/service: `beds_per_1000`, `icu_occupancy_pct`, `ed_4hr_pct`, `elective_wait_weeks`, `avg_length_of_stay_days`, `readmission_30d_pct`.
- Outcomes/disease: `excess_mortality_per_100k`, `mortality_per_1000`, `cardiovascular_prevalence_pct`, `diabetes_prevalence_pct`, `cancer_incidence_per_100k`, `respiratory_illness_pct`.
- Spending: `health_spend_per_capita_usd` (annualised current US dollars per person).
- Workforce: `doctors_per_1000`, `nurses_per_1000`, `vacancy_rate_pct`, `burnout_index`, `international_recruit_pct`.

### Data relationships

- `fact_health_performance.system_id` -> `health_system.system_id`.
- `fact_health_performance.country_id` -> `country.country_id`.
- `fact_health_performance.date_id` -> `date.date_id`.
- `workforce.system_id` -> `health_system.system_id` and `workforce.country_id` -> `country.country_id`.
- `workforce.date_id` -> `date.date_id`; its date is always Q4 for the relevant survey year.
- Align annual workforce observations to the matching `system_id` and `survey_year` / performance `year` only when performing explicitly annual or year-level analysis. Do not pretend an annual Q4 workforce survey is a measured quarterly value for all four quarters.

The supplied tables have complete cells and valid key relationships according to the inventory. The healthcare dictionary notes that performance, workforce and spending figures are simulated, regions are fictional, and a referenced README containing original reference-source/licence details is missing. The product must surface these caveats.

### External references for future enrichment

Only add these after the internal data layer is stable:

1. **WHO Global Health Observatory OData API** - https://www.who.int/data/gho/info/gho-odata-api  
   Potential use: selected global health indicators and comparable country/time-series context. Review each indicator's definition, coverage and year before linking.
2. **WHO Global Health Expenditure Database (GHED)** - https://apps.who.int/nha/database/  
   Potential use: government, household and donor health expenditure and health financing comparisons. WHO states that GHED provides comparable expenditure data for 195 countries and territories since 2000; the page indicates 2023 spending is available in the current published update.
3. **World Bank Indicators API documentation** - https://datahelpdesk.worldbank.org/knowledgebase/articles/889392  
   Potential use: country-level development, population and economic indicators. The API documentation describes access to nearly 16,000 time-series indicators; use exact indicator codes and year coverage.
4. **Kenya National Health Facility Registry** - https://nhfr.dha.go.ke/ and https://nhfr.dha.go.ke/about  
   Potential use: future Kenya-specific facility profiles, location, level, services and available-bed information. It is not directly joinable to the fictional regions in the supplied dataset; matching must use actual facility and administrative geography and should be a separate Kenya module.

## 7. Product information architecture - every MVP page

The application opens directly on the dashboard. Do not create a marketing homepage or a separate public landing page for the hackathon prototype.

### Page 1 - Overview Dashboard (`/`)

Purpose: provide a 30-second executive view of the selected geography and period.

Components:
- Compact header with page title, data-status badge and last-loaded/source information.
- Global filters: country, WHO region, income group, health-system region, date range and pandemic phase. Filters should be applied consistently across all analytics pages where applicable.
- Five or six KPI cards, chosen to avoid clutter: beds per 1,000; ICU occupancy; emergency department four-hour performance; elective waiting time; vacancy rate (latest annual observation); health spending per capita.
- Quarterly trend chart for a selected primary metric.
- Pandemic-phase comparison panel.
- Regional pressure table showing region, country, selected indicators and a transparent pressure label.
- Workforce snapshot with vacancy and burnout context.
- Small AI executive summary showing two or three findings and source/metric links.

### Page 2 - Country & Regional Explorer (`/analytics`)

Purpose: compare health systems and drill from country to regional scenario records.

Components:
- Country selector and comparison mode for up to three countries.
- WHO region, income group, healthcare model and area-type filters.
- Country comparison table with chosen performance indicators.
- Region table with search, sort and pagination.
- Map placeholder or geographic comparison panel only if real geospatial boundaries are available. Do not invent region coordinates or draw fictional regions as real boundaries.
- Country profile drawer or detail panel showing trends and region breakdowns.
- Export current filtered table to CSV.

### Page 3 - Capacity & Service Delivery (`/capacity`)

Purpose: understand availability and service pressure.

Indicators:
- `beds_per_1000`
- `icu_occupancy_pct`
- `ed_4hr_pct`
- `elective_wait_weeks`
- `avg_length_of_stay_days`
- `readmission_30d_pct`

Components: trend lines, ranked regions, scatter plot comparing ICU occupancy and elective wait, service-performance table and clear definitions. Use thresholds only when they are explicitly described as user-selected screening thresholds, not clinical standards.

### Page 4 - Workforce Intelligence (`/workforce`)

Purpose: understand annual workforce availability and pressure.

Indicators:
- `doctors_per_1000`
- `nurses_per_1000`
- `vacancy_rate_pct`
- `burnout_index`
- `international_recruit_pct`

Components: annual trends, country/region comparisons, vacancy vs burnout scatter, workforce density cards, top/bottom region table and a context panel linking annual workforce results to service indicators at year level. Clearly mark workforce data as annual survey observations.

### Page 5 - Health Outcomes & Disease (`/outcomes`)

Purpose: review system-level outcome and disease indicators.

Indicators:
- `excess_mortality_per_100k`
- `mortality_per_1000`
- `readmission_30d_pct`
- `cardiovascular_prevalence_pct`
- `diabetes_prevalence_pct`
- `cancer_incidence_per_100k`
- `respiratory_illness_pct`

Components: trend chart, indicator selector, comparison table and metric notes. Distinguish crude rates from age-adjusted indicators. Do not combine unlike denominators into one score or infer that one indicator caused another.

### Page 6 - Spending & Resource Efficiency (`/finance`)

Purpose: make expenditure and service indicators visible together.

Components:
- Health spending per capita trend and comparison.
- Scatter plot of spending against selected service/capacity metrics.
- Country/region comparison table.
- Context notes describing possible patterns for further investigation.

Important language: call this **spending and service comparison** or **resource-use analysis**, not proof of technical efficiency. The dataset does not include all input costs, service mix, quality adjustment, procurement, supply consumption or environmental outputs needed for a defensible efficiency score. Do not say that higher or lower expenditure causes performance outcomes.

### Page 7 - Resilience & Recovery (`/resilience`)

Purpose: compare indicator movement across the four documented phases:
- Pre-Pandemic: 2018 Q1 - 2020 Q1.
- Acute Pandemic: 2020 Q2 - 2021 Q3.
- Recovery: 2021 Q4 - 2022 Q4.
- Post-Pandemic: 2023 Q1 - 2024 Q4.

Components: phase comparison cards, time series with phase shading, baseline-vs-later-period comparison, regional recovery profile table and optional exploratory clustering of phase-change patterns. State that observed patterns are scenario results and not causal effects.

### Page 8 - AI Insights & Recommendations (`/ai-insights`)

Purpose: explain computed findings and help users identify what to investigate next.

Components:
- AI status label: connected / demo mode / unavailable.
- Prompt box with examples such as “Which regions show the strongest combined capacity pressure?” and “Compare workforce vacancy and waiting-time patterns in 2022.”
- Summary cards: observation, supporting indicators, geography and time period, caveat, suggested follow-up.
- Each insight must display the supporting dataset and column names or link to the relevant analytics page.
- “Generate insight” and “Copy summary” actions.

AI implementation rule: do not train a model. Send only precomputed, filtered, aggregated metrics and a compact data dictionary to a pre-trained language model through a server-side API endpoint. The LLM explains the supplied values; it does not calculate metrics or fetch independent facts. If the API is not configured, show a clearly labelled deterministic demo insight. Never present demo output as a live AI response.

### Page 9 - Data Sources & Methodology (`/data-methodology`)

Purpose: make the product auditable and show where every number comes from.

Components:
- Five internal dataset cards with filenames, row counts, grain, covered years and load status.
- Data provenance banner: “Hackathon scenario dataset - performance, workforce and spending figures are simulated.”
- Join-key diagram or compact join table.
- Metric glossary with names, units and definitions.
- Data quality summary: missing cells, duplicate rows, coverage and known limitations.
- External sources section marked “Not connected in MVP / optional future enrichment”.
- CSV import/replace controls can be prepared for the next stage, with file validation and column checks. Do not overwrite the original source files.

### Page 10 - Settings & Profile (`/settings`)

Keep this minimal for the MVP:
- Profile name, email and organisation fields (demo profile is acceptable).
- Role/title and preferred country/region.
- Basic display preference (light theme only is acceptable).
- Save changes and reset demo profile.

Do not build complex user administration, billing, permissions or authentication flows for the hackathon unless specifically needed by the hosting environment.

## 8. Core indicators and transparent calculations

All values must be calculated from the selected data and filters. Do not hardcode fabricated KPIs as if they came from the source data.

### Aggregation

For country-level summaries derived from regional values, the data dictionary permits population-weighted averages using `health_system.population_thousands` as the weight. Use:

`weighted_average = sum(metric * population_thousands) / sum(population_thousands)`

Calculate only over records where the metric is present. Label the population weights as part of the simulated scenario because regional populations are fictional. Show unweighted results only where appropriate and label them.

### Operational pressure indicator (optional MVP composite)

A transparent 0-100 **screening indicator**, not a validated clinical score, may be built using within-cohort percentile ranks:
- higher `icu_occupancy_pct` = higher pressure;
- higher `elective_wait_weeks` = higher pressure;
- lower `ed_4hr_pct` = higher pressure (reverse the percentile);
- lower `beds_per_1000` = higher pressure (reverse the percentile).

Average available components only when at least three are present. Show the formula, cohort and selected period. Call it “Operational pressure indicator”, not “clinical risk”. Do not silently mix in annual workforce values at quarterly grain.

### Workforce pressure view

Show vacancies, burnout and clinician density separately. If a composite is used, it must be labelled exploratory and calculated only at the annual workforce grain. Do not interpolate annual observations into quarterly values.

### Expenditure comparison

Show spending per capita alongside capacity and service indicators. Do not calculate an “efficiency score” or claim savings without the inputs and outputs needed to support it.

## 9. AI approach - no model training required

### MVP AI architecture

1. The data layer loads the supplied CSV data.
2. The analytics layer computes exact KPIs, group comparisons, percentiles, trends and correlations.
3. The server constructs a small structured payload containing the selected geography, period, computed metrics, relevant data definitions and source references.
4. A hosted, pre-trained LLM API generates a short explanation in a constrained JSON format.
5. The UI displays the explanation next to the metrics that support it.

### What the LLM may produce

- A plain-language description of an observed pattern.
- A comparison between selected countries or periods.
- A list of indicators associated with the observed pressure.
- Suggested questions or operational areas for a human planner to investigate.
- A short executive briefing.

### What the LLM must not do

- Invent values, sources, countries, facilities or time periods.
- Claim correlation is causation.
- Diagnose, prescribe treatment or make patient-level decisions.
- Claim a specific intervention will reduce waiting times or waste unless an evaluation supports it.
- Answer from general knowledge when the user asks what the supplied dataset says.

### Safe fallback

If no AI key is configured, the product still works. Use deterministic templates to show precomputed observations, and label them “Rule-based demo insight”. Store AI credentials only on the server, never in browser code. Do not send patient-identifiable data; the supplied scenario is aggregate-level.

### Optional later model

If additional development time becomes available, add a small, explainable forecasting baseline for `elective_wait_weeks` or `ed_4hr_pct` using lagged quarterly values and chronological validation. This is not necessary for the initial dashboard or minimum hackathon build.

## 10. Technical architecture

### Frontend prototype

- React + TypeScript.
- Tailwind CSS and a small reusable component system.
- Recharts (or equivalent) for responsive charts.
- Lucide icons.
- React Router or the framework's native routing.
- Papa Parse or equivalent CSV parser if browser-side upload is implemented.

### Data and analysis

For the first design iteration, the dashboard can use clearly labelled illustrative preview data and a typed data adapter. Replace preview fixtures with the supplied five CSV files before using real demo figures. A Python/Pandas preprocessing script can validate data, perform joins, calculate metrics and export clean JSON if required. Keep analytical calculations separate from presentation components.

### Suggested logical structure

- `src/data/` - demo fixtures, dataset schemas and data adapter.
- `src/lib/analytics/` - filters, aggregations, weighted averages, pressure indicator and trend calculations.
- `src/components/` - KPI cards, filter bar, charts, tables, status badges and insight panels.
- `src/pages/` - the ten product pages.
- `src/services/` - AI insight client and data-loading service.
- `api/` or secure server/edge function - hosted LLM call; secrets via environment variables.

No database is required for the first front-end prototype. Add persistent storage only when user accounts, recurring uploads or shared organisational data are required.

## 11. User experience and visual design principles

- Clean, minimal enterprise healthcare SaaS design.
- Light background, white or near-white cards, restrained navy/blue/teal accents.
- Use colour to communicate status, not decoration.
- Clear typography, consistent spacing and strong visual hierarchy.
- Sidebar navigation on desktop and collapsible navigation on smaller screens.
- Keep the dashboard focused; avoid too many KPI cards, dense chart walls and oversized illustrations.
- Use concise labels and meaningful empty/loading/error states.
- Every chart needs a title, units, time range, legend where relevant and a tooltip.
- Every page should have a clear purpose and one primary question it answers.
- Include responsive layouts and keyboard-accessible controls.
- Avoid neon, excessive gradients, glowing edges, glassmorphism and unnecessary animation.

## 12. SDG 12 alignment and impact measurement

HealthNexus aligns with SDG 12 through the responsible use of healthcare resources: more informed capacity planning, better visibility of workforce and service pressure, and more deliberate allocation discussions. The current files provide operational proxies and planning context, not direct measurements of material waste or environmental impact.

### Metrics the MVP can report

- Number and share of regions with complete quarterly performance coverage.
- Number of countries and regions represented.
- Time period and pandemic-phase coverage.
- Number of regions above a user-selected operational pressure threshold.
- Change in elective waiting time, ICU occupancy and ED four-hour performance across phases.
- Workforce vacancy and burnout trends at annual grain.
- Number of country/region comparisons and insights generated during the demo.

### Metrics for a real pilot

- Time taken by planners to prepare a performance review before and after adoption.
- Number of planning decisions supported by the platform.
- Whether capacity or workforce interventions were initiated after review.
- Change in selected operational indicators after an intervention, measured with an appropriate evaluation design.
- Later, with additional source data: stockout frequency, medicine expiry, procurement variance, clinical consumable waste, energy/water use and waste disposal indicators.

Do not claim the MVP reduces waste, costs, mortality or waiting times. It can show where further investigation may be warranted and establish a baseline for future measurement.

## 13. Commercial model and future margin potential

### Target buyers

- Ministries and departments of health.
- County and regional health authorities.
- Public and private hospital networks.
- Healthcare development organisations and funders.
- Health policy and research institutions.

### Potential revenue streams

1. **Recurring SaaS subscription:** annual licence for a defined organisation, user group or geographic scope.
2. **Enterprise / national deployment:** larger contract for multi-region or national reporting, with governance and support requirements.
3. **Onboarding and data integration:** one-off setup, data mapping, validation and connector implementation.
4. **Premium analytics:** custom benchmarks, tailored reports, additional modules and advanced AI usage.
5. **API / data services:** controlled access to validated analytics for partner systems, where rights and privacy rules allow.

### Margin logic

The core dashboards, calculations and reusable software can be deployed to multiple customers, so the product has the potential for attractive software gross margins once the initial product and integrations are built. Margins will depend on hosting, storage, data engineering, customer support, AI token usage, security requirements, procurement cycles and custom implementation. Do not publish a numeric gross-margin forecast until a pilot supplies real usage and delivery-cost data.

## 14. Risks, limitations and safeguards

- **Simulated operational data:** clearly label all supplied performance, workforce, spending and fictional regional values as scenario data.
- **Missing direct waste fields:** do not claim measured medicine waste, stockouts, procurement savings or environmental impact.
- **Aggregate geography:** there are country and fictional region records, not real hospital-level or patient-level observations.
- **Annual/quarterly mismatch:** workforce data is annual; performance is quarterly. Keep grains explicit.
- **Different metric definitions:** some measures are crude and others age-adjusted; show definitions and avoid invalid composite comparisons.
- **External source compatibility:** only combine data after checking country codes, years, units, denominators, source methodology and licence.
- **AI hallucination:** constrain the LLM to precomputed facts and require supporting indicators to be displayed.
- **Decision safety:** insights are planning support, not clinical advice or automated resource-allocation decisions.

## 15. MVP build priorities

### Must have

- Overview dashboard with global filters.
- Country and regional comparisons.
- Capacity and service delivery page.
- Workforce intelligence page.
- Health outcomes page.
- Spending comparison page.
- Resilience and recovery page.
- AI Insights interface with demo fallback.
- Data and methodology page.
- Minimal profile/settings page.
- Clear scenario-data label and metric definitions.

### Should have

- CSV validation/import UI.
- Filtered data export.
- Country comparison mode.
- Insight-to-chart navigation.
- Responsive mobile/tablet layout.

### Later

- Live WHO / World Bank connectors.
- Kenya-specific facility layer using the National Health Facility Registry.
- Multi-tenant accounts, role-based access and audit trails.
- Real intervention tracking and outcome evaluation.
- Medical inventory, procurement, expiry and waste data integrations.

## 16. Demo story and presentation flow

1. Start on the Overview Dashboard and state the planning problem.
2. Select a country and a time period.
3. Open Capacity & Service Delivery to show waiting times, ICU occupancy and emergency performance.
4. Open Workforce Intelligence and compare vacancy/burnout patterns at annual level.
5. Open Resilience & Recovery to compare the four defined phases.
6. Ask the AI Insights page to explain the observed pattern, with supporting metrics and caveats.
7. Finish on Data & Methodology to show source files, definitions and transparency.
8. Close with the product's future path: verified external benchmarks, real facility data and eventually inventory/waste datasets.

## 17. Definition of done

The prototype is ready for submission when:

- All ten pages exist and navigation works.
- The dashboard opens first; there is no unnecessary marketing homepage.
- Shared filters update the visible charts, tables and KPI cards.
- Every displayed indicator has a source field and unit.
- The app makes the simulated-data status obvious.
- Quarterly and annual data are not blended incorrectly.
- Weighted averages and pressure calculations are explained.
- AI output is either a real server-side LLM response grounded in supplied metrics or clearly labelled deterministic demo output.
- No button appears clickable unless it performs a real UI action.
- Layout is clean, readable, responsive and suitable for a recorded demo.

## 18. References

### Supplied primary files

- `healthcare/DATA_DICTIONARY.md` - indicator definitions, table grain, keys, date phases and simulation caveats.
- `healthcare/CHALLENGE_BRIEF.docx` - hackathon case context and requested healthcare analysis.
- `healthcare/country.csv`
- `healthcare/date.csv`
- `healthcare/health_system.csv`
- `healthcare/fact_health_performance.csv`
- `healthcare/workforce.csv`

### Official external sources - future enrichment only

- WHO Global Health Observatory OData API: https://www.who.int/data/gho/info/gho-odata-api
- WHO Global Health Expenditure Database: https://apps.who.int/nha/database/
- World Bank Indicators API documentation: https://datahelpdesk.worldbank.org/knowledgebase/articles/889392
- Kenya National Health Facility Registry: https://nhfr.dha.go.ke/
- Kenya National Health Facility Registry - About / capabilities: https://nhfr.dha.go.ke/about

**External-source note:** WHO's GHED describes comparable health-expenditure data for 195 countries and territories since 2000 and identifies 2023 spending in the currently published update. The World Bank Indicators API documentation describes access to nearly 16,000 time-series indicators. The Kenya National Health Facility Registry describes facility-level information and geographic coverage across Kenya's 47 counties. Check the current source documentation, release date, exact indicator definition and usage terms before integrating any external series.

---

**Product principle:** internal data first; clear calculations second; AI explanations third; external enrichment only after validation. HealthNexus AI should be useful, traceable and honest before it becomes sophisticated.
