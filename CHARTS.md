# Cashlock Charts Reference

This document covers the **Android app** implementation of Cashlock's charts. A companion web app exists as a separate repository — charts shared across both platforms should be kept conceptually consistent even where the implementation differs.

## Platform & library

- **Platform:** Android (Jetpack Compose)
- **Chart library:** [Vico](https://github.com/patrykandpatrick/vico) for Vico-based charts (line and bar). Donut, heatmap, and horizontal-bar charts are drawn with Compose `Canvas` / layout primitives directly — no third-party library.
- **Theming:** All charts pull colours from Material 3 `MaterialTheme.colorScheme`. Category and card colours come from user-defined hex strings stored in the database and are parsed at render time with a grey fallback.
- **Animation:** Entry animations are used throughout — bars animate their width from 0, lines animate via Vico's built-in transitions, and the donut sweeps in over 800 ms.

---

## Screen map

```
Home
└── WeeklySpendingChart

Analytics
├── Overview tab
│   ├── DonutChart
│   ├── WeeklyTrendsChart
│   ├── TopCategoriesBarChart
│   ├── SpendingByCardChart          (only when cards exist)
│   └── SpendingCalendarHeatmap
└── Trends tab
    ├── MonthComparisonChart
    ├── DailySpendingLineChart
    └── DayOfWeekChart               (only when data available)

Category Detail  (reached by tapping a category in Analytics)
├── MonthlyTrendChart                (inline — not a shared component)
└── DailyTrendMiniChart              (inline — not a shared component)
```

---

## Charts in `ui/components/charts/`

### 1. `DonutChart.kt`
**Type:** Custom Canvas donut

**What it shows:** Spending split across categories for the selected month. Each arc is the category's colour with a small gap between slices. The total amount is displayed in the centre. Animates in over 800 ms on data change.

**Interactions:** Each slice is tappable (`onSliceClick` callback).

**Where it's shown:**
- **Analytics → Overview tab** — tapping a slice navigates to the Category Detail screen for that category.

---

### 2. `TopCategoriesBarChart.kt`
**Type:** Custom Compose horizontal bar chart

**What it shows:** The top 5 categories by spending for the period, sorted descending. Each row shows the category name, formatted amount, and an animated horizontal bar in the category's colour. Bars animate their width from 0 on load.

**Interactions:** Each row is tappable (`onCategoryClick` callback).

**Where it's shown:**
- **Analytics → Overview tab** — "Top Categories" card. Tapping navigates to Category Detail.

---

### 3. `WeeklyTrendsChart.kt`
**Type:** Vico line chart

**What it shows:** Total spending per week across the weeks of the selected month. X-axis labels are short week identifiers supplied by the ViewModel.

**Interactions:** Vico marker (tooltip) on tap.

**Where it's shown:**
- **Analytics → Overview tab** — "Weekly Trends" card.

---

### 4. `SpendingByCardChart.kt`
**Type:** Custom Compose horizontal bar chart

**What it shows:** Total spending per payment card, sorted highest to lowest. Each bar uses the card's user-defined colour. Only rendered when card spending data is present.

**Interactions:** None (display only).

**Where it's shown:**
- **Analytics → Overview tab** — "Spending by Card" card.

---

### 5. `SpendingCalendarHeatmap.kt`
**Type:** Custom Compose calendar grid

**What it shows:** A full month calendar where each day cell is shaded in the primary colour at an opacity proportional to that day's spend relative to the month's highest-spend day. Zero-spend days show a faint surface colour. Monday-first layout. Includes a "Less → More" legend strip below the grid.

**Interactions:** Each day cell is tappable (`onDayClick` callback receives a `YYYY-MM-DD` date string).

**Where it's shown:**
- **Analytics → Overview tab** — "Daily Heatmap" card. Tapping a day filters the transaction list to that date.

---

### 6. `MonthComparisonChart.kt`
**Type:** Vico dual-series line chart

**What it shows:** Cumulative spending day-by-day for the selected month (primary colour) overlaid against the same cumulative view for the previous month (muted outline colour). A small colour-coded legend is shown below. Lets the user see whether spending is running ahead of or behind the prior month.

**Interactions:** Vico marker (tooltip) on tap.

**Where it's shown:**
- **Analytics → Trends tab** — "Month-over-Month" card.

---

### 7. `DailySpendingLineChart.kt`
**Type:** Vico line chart

**What it shows:** Individual daily spending totals across every day of the selected month. X-axis labels are day-of-month numbers extracted from the date string.

**Interactions:** Vico marker (tooltip) on tap.

**Where it's shown:**
- **Analytics → Trends tab** — "Daily Spending" card.

---

### 8. `DayOfWeekChart.kt`
**Type:** Vico vertical bar chart

**What it shows:** Average spending per day of the week (Mon–Sun) for the selected month. Useful for spotting recurring patterns (e.g. consistently high Friday spending).

**Interactions:** Vico marker (tooltip) on tap.

**Where it's shown:**
- **Analytics → Trends tab** — "Day-of-Week Pattern" card. Only rendered when data is available.

---

### 9. `WeeklySpendingChart.kt`
**Type:** Vico vertical bar chart (single series, per-bar colouring via custom `ColumnProvider`)

**What it shows:** Daily spending for Mon–Sun of the selected week. Three visual states per bar: past days (primary container colour), today (accent colour from `ExtendedTheme`), future days (surface variant / greyed out). A dashed horizontal line marks the week's daily average. The card header shows the week label and weekly total; left/right arrows navigate between weeks.

**Interactions:** Vico marker (tooltip) on tap. Week navigation via arrow buttons.

**Where it's shown:**
- **Home screen** — the primary spending overview card.

**Note:** Per-bar colour differentiation is achieved with a single series and a custom `ColumnProvider` (see `CLAUDE.md` for the reasoning — multiple zeroed-out series cause Vico animation artefacts).

---

## Inline charts in `ui/category_detail/CategoryDetailScreen.kt`

These are private composables defined inside the screen file rather than in the shared charts directory. They are specific to the Category Detail screen and unlikely to be reused elsewhere.

### 10. `MonthlyTrendChart` (private composable)
**Type:** Vico line chart

**What it shows:** This category's total spend per month over recent months, coloured with the category's hex colour. X-axis labels are month abbreviations. Gives a long-range view of whether spending in this category is growing or shrinking.

**Interactions:** Vico marker (tooltip) on tap — label appears above the data point.

**Where it's shown:**
- **Category Detail screen** — "Monthly Trend" card. Reached by tapping a category in the Analytics screen.

---

### 11. `DailyTrendMiniChart` (private composable)
**Type:** Vico line chart (compact)

**What it shows:** This category's daily spending across the current month, coloured with the category's hex colour. Rendered at a smaller height (120 dp) to fit in a two-column row alongside the Subcategory Breakdown.

**Interactions:** Vico marker (tooltip) on tap.

**Where it's shown:**
- **Category Detail screen** — "Daily Trend" mini-card (left column of the charts row).

---

## Summary table

| # | Chart | Type | Library | Screen | Tab / Section |
|---|---|---|---|---|---|
| 1 | `DonutChart` | Donut | Canvas | Analytics | Overview — category split |
| 2 | `TopCategoriesBarChart` | Horizontal bars | Compose | Analytics | Overview — Top Categories |
| 3 | `WeeklyTrendsChart` | Line | Vico | Analytics | Overview — Weekly Trends |
| 4 | `SpendingByCardChart` | Horizontal bars | Compose | Analytics | Overview — Spending by Card |
| 5 | `SpendingCalendarHeatmap` | Calendar heatmap | Canvas | Analytics | Overview — Daily Heatmap |
| 6 | `MonthComparisonChart` | Dual line | Vico | Analytics | Trends — Month-over-Month |
| 7 | `DailySpendingLineChart` | Line | Vico | Analytics | Trends — Daily Spending |
| 8 | `DayOfWeekChart` | Vertical bars | Vico | Analytics | Trends — Day-of-Week Pattern |
| 9 | `WeeklySpendingChart` | Vertical bars | Vico | Home | Main dashboard card |
| 10 | `MonthlyTrendChart` (inline) | Line | Vico | Category Detail | Monthly Trend card |
| 11 | `DailyTrendMiniChart` (inline) | Line | Vico | Category Detail | Daily Trend mini-card |
