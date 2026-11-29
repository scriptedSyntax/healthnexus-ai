# HealthNexus AI — 12-Slide Pitch Deck Plan

> **Purpose:** a visual, evidence-led presentation for the 10Alytics Global Hackathon 2026. This is a slide-by-slide content and screenshot plan, not a claim that the app has been independently validated or deployed.

> **Important source note:** the supplied challenge brief lists the required deliverables but does not provide numeric marks or category weights. This plan covers every stated deliverable without inventing a scoring rubric. All performance, workforce, spending and fictional regional data are synthetic scenario data. Derived values below use the supplied CSV files and are not real-world country estimates.

## Deck rules

- Keep the deck to **exactly 12 slides**. No appendix slides.
- Make each slide visual-first: one headline, one main visual, a few short evidence labels, and the method/caveat in a small footer or speaker notes.
- Put **value above product or service**, and product or service above brand and messaging. Treat the brand as a way to make value recognizable, not as the value itself.
- Say what the current scenario data supports. Label supply, procurement, waste and environmental outcomes as **not measured** because the supplied files do not contain those fields.
- Country-level and phase values in this plan are population-weighted averages using the supplied fictional health-system regional population weights. Round to one decimal unless shown otherwise. Country and group results remain scenario figures.

## Slide 01 — HealthNexus AI: make system pressure easier to see

**Purpose:** open with the value created for health planners.

**Headline:** “See where healthcare pressure is building. See the evidence behind it.”

**On-slide content:**

- HealthNexus AI is a planning and analytics workspace for health authorities, provider networks and health analysts.
- New value: put capacity, workforce, service, outcome and spending signals in one traceable view, then help a planner decide what to investigate next.
- One-line boundary: “Decision support using a synthetic hackathon scenario dataset.”

**Visual / screenshot:** use a real, uncluttered Overview Dashboard screenshot as the background. Add three small callouts pointing to the geography/time filters, a capacity KPI and the trend panel. Keep the product name and promise prominent; do not lead with a feature list or technology logos.

**Value lens:** relief—less switching between disconnected reports; desired value to validate—greater confidence that planning conversations share the same evidence.

## Slide 02 — The board’s question and the assignment

**Purpose:** show the operational decision the project supports and cover the challenge brief’s deliverables.

**Headline:** “How did systems absorb the shock—and who recovered?”

**On-slide content:**

- **ICU:** weighted phase average rose from 69.4% pre-pandemic to 79.1% in the acute phase, then returned to 69.6% post-pandemic.
- **Emergency care:** the ED four-hour measure reached a 57.4% quarterly low in 2022 Q2; the post-pandemic phase average was 64.7% versus 77.7% pre-pandemic.
- **Elective waits:** the weighted phase average rose from 10.1 weeks pre-pandemic to a 16.1-week recovery peak; it remained 13.2 weeks post-pandemic.
- **Board recommendation:** use the analytics to prioritize regional review of waits and ED performance; do not claim supply or waste savings until those data are connected.
- The challenge asks for capacity and patient service, essential supplies, avoidable waste, procurement and environmental impact. The supplied scenario tracks 32 countries, 212 fictional regions and 2018–2024 performance plus annual workforce data, but contains no stock, purchase, expiry, disposal, emissions, water or energy fields.

**Visual:** a board-decision path: **Where is pressure? → What changed? → What can we verify? → What needs another dataset?** Put the five source-table names in a narrow footer, not a paragraph.

**Presenter takeaway:** HealthNexus addresses the measurable parts now and makes the data gap visible instead of fabricating a waste or sustainability result.

**Challenge coverage:** assignment context and the limits on its supply/waste/environment requirements.

## Slide 03 — Value theory: durability + sufficiency

**Purpose:** define value as what the customer continues to get, not as the feature list.

**Headline:** “Value = durability + sufficiency.”

**Visual:** a two-by-two value map with **Relief (need)** and **Desire (want)** across the columns, and **Sufficient now** / **Durable over time** down the rows.

**On-slide content:**

| Value type | HealthNexus value to demonstrate or validate |
|---|---|
| Relief: fixes | Brings related system indicators into one planning view. |
| Relief: protects | Keeps figures tied to source fields, definitions, periods and caveats. |
| Relief: saves | Could reduce time spent assembling recurring reviews; measure this in a pilot before claiming a time saving. |
| Desire: identity, pleasure, belonging, meaning or growth | Could make evidence review feel clearer and help teams feel more confident, coordinated and accountable in planning; treat this as a user hypothesis to test. |

**Small footer:** “Sufficient means enough evidence for the next planning question. Durable means that usefulness continues across reporting cycles.”

**Presenter takeaway:** value is dynamic: revisit whether the product still gives the user enough evidence as their decisions and data change.

## Slide 04 — Value-mixing game: create new value

**Purpose:** show innovation as a combination of useful outcomes, not a claim of uniqueness.

**Headline:** “Borrow the useful logic of two other categories.”

**Visual:** three columns, with arrows from two deliberately different categories into health planning.

1. **Generic health analytics values:** dashboards, filters, comparisons, reports.
2. **Air-traffic control values:** visibility of queues, early pressure signals, clear prioritisation.
3. **Library discovery values:** searchable evidence, source provenance, clear paths to supporting information.

**Overlay into this category:** “A planning attention queue with a source trail”—surface regions for review, show which measures contribute, then let a planner open the underlying trend and definition.

**Avoid the fake-value trap:** cosmetic process differences, a generic “unique” claim, or copied competitor purpose language do not establish new customer value.

**Status label:** “Innovation hypothesis / prototype direction.” Do not imply that an automated queue or operational alert has been evaluated or is already deployed unless the live UI demonstrates it.

**Presenter takeaway:** the new value is the combined planning outcome—prioritisation plus inspectable evidence—not merely a different dashboard style.

## Slide 05 — Put value above product, product above brand

**Purpose:** connect the value promise to concrete app evidence and keep branding subordinate.

**Visual hierarchy:**

**VALUE** — faster, more joined-up review; traceable pressure signals; clearer next questions.

↓

**PRODUCT / SERVICE** — overview dashboard, analytics pages, grounded AI insight, methodology and data views.

↓

**BRAND / MESSAGE** — HealthNexus AI name, restrained visual design and the line “See pressure. Follow the evidence.”

**Screenshot plan:** use four real captures from the current app: (1) Overview Dashboard, (2) Capacity & Service Delivery trend/table, (3) AI Insights answer with its reused chart(s), (4) Data & Methodology/provenance view. Add short callouts that connect each screen to a user outcome. Avoid fabricated UI mockups if a real screenshot can be captured.

**Presenter takeaway:** a logo or slogan does not create value by itself; it helps people recognize and access the value delivered by the service.

## Slide 06 — From supplied files to a grounded planning insight

**Purpose:** explain the product flow and why its AI output can be checked.

**Visual:** a left-to-right pipeline:

**Five CSVs** → **linked and stored tables** → **filters and deterministic calculations** → **compact evidence payload** → **AI explanation beside reused charts and sources** → **human planner decides what to investigate**

**On-slide guardrails:**

- Quarterly performance and annual Q4 workforce observations stay at their own grain.
- Country summaries can use the supplied regional population weights; the regional population split is fictional.
- The language model explains supplied, precomputed evidence; it is not the source of the numbers and is not trained on this project.
- Show the supporting metric, geography, period and caveat beside an insight.
- AI suggestions are planning prompts, not clinical advice or automated allocation decisions.

**Screenshot:** crop the AI Insights result to show its explanation and chart(s) together. Use a simple diagram for the server-side request; keep provider credentials and secrets off the slide.

**Presenter takeaway:** AI adds a readable explanation; the data layer remains responsible for the calculations.

## Slide 07 — Capacity shock and recovery: the scenario findings

**Purpose:** answer the acute-care and elective-backlog questions with measured numbers.

**Headline:** “ICU occupancy returned near baseline; emergency performance and waits did not move in lockstep.”

**Visual:** three phase trend lines or small multiples, with phase boundaries labelled Pre-Pandemic, Acute Pandemic, Recovery and Post-Pandemic.

**Weighted phase averages from the supplied scenario:**

| Indicator | Pre-pandemic | Acute pandemic | Recovery | Post-pandemic |
|---|---:|---:|---:|---:|
| ICU occupancy | 69.4% | 79.1% | 75.2% | 69.6% |
| ED patients meeting the 4-hour measure | 77.7% | 73.2% | 58.9% | 64.7% |
| Elective wait | 10.1 weeks | 15.4 weeks | 16.1 weeks | 13.2 weeks |
| Recorded respiratory illness | 8.6% | 10.2% | 9.1% | 8.5% |

**Callouts:**

- ICU occupancy: median country change from pre-pandemic to acute phase was +9.8 percentage points; changes ranged from +0.3 points in Australia to +20.1 in Egypt.
- The lowest weighted quarterly ED measure was 57.4% in 2022 Q2.
- Respiratory-illness phase average was 8.6% pre-pandemic and 8.5% post-pandemic in this scenario.
- Elective waits rose in all 32 countries from 2019 to 2021; the median country increase was 8.0 weeks. This describes the scenario, not a real-world pandemic effect.

**Second visual, if space allows:** a small UK-versus-EU elective-wait line from 2018–2024. In 2021, UK was 13.8 weeks and the EU-member-country group was 22.9; by 2024 the values were 15.4 and 12.5. The two series use the same scenario and weighting convention.

**Chart data for the UK/EU line (weeks, 2018→2024):** UK 7.7, 7.8, 11.8, 13.8, 14.9, 15.6, 15.4; EU-member-country group 9.4, 9.4, 15.1, 22.9, 17.0, 14.0, 12.5.

**Recovery small-multiple option (elective waits, weeks, 2021→2024):** Germany 22.5→8.9; Sweden 14.6→8.8; Norway 13.4→7.9; Denmark 16.2→9.5; Finland 13.0→8.5.

**“Similar movement” definition:** the challenge brief does not define a tolerance. If a count is required, define “similar” transparently as within ±2 weeks of the 32-country median 2019–2021 change (+8.0 weeks): 10 of 32 countries fall in that band. All 32 increased; the country range was +1.2 to +22.5 weeks.

**Method footer:** phase means are population-weighted across fictional regions and the quarters in each phase. They are descriptive, not causal.

**Challenge coverage:** ICU/acute-care shock, ED trend, respiratory illness, elective backlog, country comparisons and recovery.

## Slide 08 — Workforce, spending and longer-running health indicators

**Purpose:** cover the remaining core analysis questions with compact, readable charts.

**Visual layout:** three panels: workforce, spending and disease trends.

**Workforce panel:**

- Weighted burnout index: 59.2 in 2018; peak 73.5 in 2022; 64.3 in 2024.
- Vacancy and burnout had a Pearson correlation of **r = 0.58** across 1,484 region-year records. This is an association, not evidence that one causes the other.
- UK vacancy was 13.5% in 2024 versus 7.4% for the EU-member-country group in this scenario.

**Spending panel:**

- UK weighted mean health spending per person across 2018–2024: **$4,758**; EU-member-country group: **$5,029**.
- In 2024: **$5,276** versus **$5,563**. Show the full year-by-year series as a line chart if legible; label dollars as current, annualised USD and do not imply inflation adjustment or efficiency.
- Chart data in current annualised USD/person, 2018→2024: UK $4,276, $4,415, $4,583, $4,752, $4,895, $5,112, $5,276; EU-member-country group $4,524, $4,684, $4,852, $5,014, $5,201, $5,368, $5,563.

**Disease panel:**

- Weighted cardiovascular prevalence rose from 6.66% pre-pandemic to 7.41% post-pandemic; age-adjusted diabetes prevalence from 9.59% to 10.22%.
- Include a six-row WHO-region 2018→2024 mini-chart/table. Values below are region-weighted percentages, shown as cardiovascular / diabetes: African Region 2.71→3.47 / 4.21→4.99; Eastern Mediterranean 6.06→6.85 / 20.77→21.44; European Region 10.01→10.94 / 7.98→8.67; Americas 7.71→8.61 / 11.19→11.91; South-East Asia 4.44→5.58 / 9.71→10.48; Western Pacific 8.29→9.05 / 10.09→10.87.
- Recorded cancer incidence in 2024 was 715.3 per 100,000 for high-income and 64.0 for low-income groups in the scenario (693.6 and 71.3, respectively, in 2018). Call it **recorded crude incidence**; do not treat the difference as a causal or directly comparable measure of underlying disease burden.
- Optional trend labels, high-income vs low-income recorded cancer incidence per 100,000 for 2018→2024: 693.6, 696.5, 699.3, 703.8, 707.3, 710.9, 715.3 vs 71.3, 69.6, 67.9, 66.2, 65.8, 64.0, 64.0.

**Method footer:** workforce is annual survey data; performance metrics are quarterly. Regional weights are fictional. Disease and spending figures are simulated.

**Challenge coverage:** workforce strain, vacancy/burnout relationship, UK/EU comparisons, spending and disease trends.

## Slide 09 — Methods, traceability and what the dataset cannot answer

**Purpose:** fulfill the method-notes deliverable and make the supply/waste gap auditable.

**Visual:** left side is a compact star-schema/join diagram; right side is a four-row “available / missing” matrix.

**Dataset and method panel:**

- country.csv: 32 countries; date.csv: 28 quarters; health_system.csv: 212 fictional regions; fact_health_performance.csv: 5,936 region-quarter records; workforce.csv: 1,484 region-year records.
- Join facts to region, country and date using the documented keys.
- State units and exact periods on every chart. Use population-weighted means for country/region rollups; show workforce at annual grain.
- Mark scenario data in every screenshot/footer. Identify crude versus age-adjusted measures and explain any composite or derived value.

**Data-availability matrix:**

| Challenge topic | Supplied support | What the next data connection needs |
|---|---|---|
| Beds, ICU, ED, waiting, outcomes | Available in scenario performance file | Verify with real, governed service data for a pilot |
| Staff density, vacancies, burnout | Available as annual synthetic survey | Real annual workforce data and definitions |
| Supply availability / stockouts | Not supplied | Inventory snapshots, consumption and stockout dates |
| Procurement / expiry / waste / environment | Not supplied | Purchase and expiry logs, disposal quantities, and agreed energy/water/emissions measures |

**Presenter takeaway:** no supply, procurement, waste or environmental chart should be filled with proxy values and presented as measured impact. Show “not available in the supplied files” and request the required fields.

**Challenge coverage:** all analysis areas, definitions, filters, periods, formulas, data limits and synthetic-data footer.

## Slide 10 — Selling beyond the market: a second value game

**Purpose:** find a route to people who need the value but may not buy enterprise analytics.

**Visual:** a four-step exercise:

1. **Detach the value from the product:** a concise, trusted answer to “what changed, where, and what should we inspect next?”
2. **Name non-customers to test:** regional programme coordinators, spreadsheet-only service leads, health-policy researchers, and NGO/funder teams without a shared analytics workspace. These are hypotheses, not confirmed customer research.
3. **Repackage the access:** test a monthly, source-linked planning brief or board-ready PDF alongside the app; make a short readout usable in existing planning meetings.
4. **Build the channel and brand around the value:** a brief distributed through a pilot health authority or partner network, with a clear “scenario data” label and links back to evidence.

**Presenter takeaway:** change how people reach and experience the value; do not assume the only route is selling a software licence to an existing BI buyer.

**Status note:** proposed discovery experiment; the brief and distribution channel are not represented as implemented features.

## Slide 11 — A durable, sufficient business model

**Purpose:** show how value could recur while avoiding invented pricing or margin claims.

**Visual:** a loop connecting **recurring planning need → trusted review → next decision → updated data → next review**.

**Potential revenue model from the product blueprint:**

- Annual subscription for a defined organisation or geography.
- Onboarding, data mapping and integration services.
- Premium benchmarks, tailored reporting or additional analytics after customer need is validated.
- Enterprise/national deployment where governance and support are funded.

**Durability tests:** do users return each planning cycle? Do they keep source data current? Does the review continue to support decisions after the initial demo?

**Sufficiency tests:** can users answer their priority questions with fewer manual steps? Are definitions, comparisons and caveats enough to support a review? Measure preparation time and planning use in a pilot before claiming savings.

**Cost discipline:** do not claim a gross-margin percentage until hosting, database, support, integration, security and AI usage costs are measured. No price or margin has been validated in the current prototype.

## Slide 12 — Next step: validate with a real planning team

**Purpose:** close with a concrete, responsible ask.

**Headline:** “Take the evidence workflow into a small, governed pilot.”

**Visual:** three steps from prototype to validated value:

1. **Review:** demo the dashboard, capacity analysis, workforce view, AI explanation and source trail.
2. **Validate:** ask planners which recurring decisions are hardest; measure review-preparation effort and whether the evidence changes what they investigate.
3. **Extend:** connect governed real operational data; add stock, procurement, expiry, waste and environmental fields before claiming supply or SDG 12 outcomes.

**Ask:** introductions to one planning team and the owners of service, workforce and procurement/inventory data; agreement on a small set of decision questions and definitions.

**Closing statement:** “HealthNexus does not allocate resources for the planner. It makes the evidence easier to compare, explain and act on.”

**Optional final footer:** deployment through a GitHub-connected Vercel project is a later hosting step, after repository ownership, environment variables and data handling are agreed. This pitch plan does not claim the app is already hosted.

## Submission coverage map

| Challenge deliverable / analysis area | Slide(s) |
|---|---|
| Executive summary and board recommendation | 01, 02, 12 |
| Capacity and acute-care pandemic shock | 07 |
| Elective backlog and recovery, including country and UK/EU comparisons | 07 |
| Workforce strain, burnout, vacancies and relationship | 08 |
| UK versus EU health spending | 08 |
| Cardiovascular, diabetes and recorded cancer trends | 08 |
| Measures, filters, periods, calculations and caveats | 06, 07, 08, 09 |
| Supply availability, wastage, procurement and environmental impact | 02, 09, 12 — explicitly marked unavailable in the supplied files; data needed for a valid analysis is specified |
| Actionable, non-causal recommendations | 09, 10, 11, 12 |
| Value theory, value games and value/product/brand hierarchy | 03, 04, 05, 10, 11 |

## Calculation notes for the example findings

- The challenge dataset and data dictionary identify all performance, workforce and spending values as simulated and the region records as fictional. Do not cite them as real-world country evidence.
- For performance and workforce summaries, this plan weights regional values by the health-system population weights. Phase means also average across the quarters in that phase. The weights are scenario allocations.
- The UK/EU spending and waiting comparisons aggregate the member-country regions using those same regional population weights. EU means the EU member countries represented in the supplied scenario.
- The burnout/vacancy correlation uses the 1,484 region-year records and Pearson correlation, without causal interpretation.
- Currency is current, annualised USD per person. The year series is not adjusted for inflation.
- To recreate or revise these figures, use the five CSVs in the healthcare-dataset and extras folder and the definitions in its DATA_DICTIONARY.md.

