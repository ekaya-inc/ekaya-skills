# The Ekaya kit

One stylesheet, one script, a font and, for charts, Apache ECharts. The patterns are built from it; use the same
pieces for a page no pattern covers.

Ekaya serves kit 0.1.0 to every app. Replace `{{kit}}` with `_ekaya/kit/0.1.0/` in pages at the app root.

```html
<link rel="stylesheet" href="{{kit}}ekaya-kit.css">
<script src="{{kit}}vendor/echarts.min.js"></script>   <!-- only on pages with charts, before the kit -->
<script src="{{kit}}ekaya-kit.js"></script>
```

## Patterns

`Ekaya.kanban`, `Ekaya.flow`, `Ekaya.cohorts`, `Ekaya.scorecard` and `Ekaya.calendar` each draw a whole app from a
config. The pattern's skill documents the config and its `assets/index.html` is a working page.

## Data

`const data = Ekaya.connect()` reads the Project id from the page's address.

- `await data.read(id, parameters)` resolves to `{ rows }` (objects keyed by column) only for a complete answer.
- `await data.write(id, parameters)` resolves to `{ rowsAffected, rows }` (the `RETURNING` rows). It never retries.
- `await data.all({ a: () => data.read(...), b: () => ... })` loads side by side; each entry is `{ ok, value | error }`.
- Errors are `Ekaya.EkayaError` with `kind`: `auth`, `denied`, `not_found`, `too_large`, `busy`, `unavailable`,
  `incomplete`, `indeterminate` (a write that may have happened: re-read before anything else), `conflict`,
  `confirmation`, `sign_in`, `datasource`, `invalid`, `server`. `Ekaya.ui.failed(error, retry)` shows any of them with
  the right next step.

## Page pieces (`Ekaya.ui`)

- `shell({ mount, title, subtitle, views: [{ id, label, icon }], onView, actions })` draws the header and returns
  `{ main, setSync(text), busy(on), view(), setView(id) }`. Put content in `main`.
- `stats([{ label, value, note, alert, onClick, pressed }])`, a row of headline numbers.
- `table(columns, rows, { onRow })`; a column is `{ key, label, align: "right", format(value, row), render(row) }`.
- `dialog({ title })`, `drawer({ title })` return `{ body, setFoot(...nodes), open(), close() }`.
- `form(fields, { values, submit, onSubmit, onCancel })`, `confirm({ title, body, action, danger })`.
- `toast(text)`, `empty({ title, body, action })`, `banner(text, { tone })`, `legend(items)`, `button(label, opts)`.
- `Ekaya.h(tag, attrs, ...children)` builds elements; text always goes in as text.

## Numbers, dates and color

- `Ekaya.fmt`: `int`, `num`, `compact`, `pct`, `money(value, "USD", { compact })`, `date`, `month`, `dateTime`,
  `relDay` ("Tomorrow"), `ago`. `Ekaya.toDate` reads a calendar day without shifting it a day.
- `Ekaya.theme.series()` is the eight chart colors in their fixed order; `sequential()` is the one-hue ramp for
  magnitude; `token(name)` reads any other. `accent(light, dark)` rebrands. Light and dark follow the person's system.

## Charts

`Ekaya.chart(element, () => option)` draws an ECharts option in the kit's theme and redraws it when the theme
changes. Read colors inside the function. Rules: one y-axis; colors in the fixed order and never generated (past
eight series, fold the rest into "Other"); a legend for two or more series; a table of the same numbers beside every
chart.

```html
<div id="app"></div>
<script>
  (async () => {
    const data = Ekaya.connect();
    const shell = Ekaya.ui.shell({ mount: "#app", title: "Revenue by month" });
    let rows;
    try { ({ rows } = await data.read("REQUEST_ID")); }
    catch (error) { shell.main.append(Ekaya.ui.failed(error, () => location.reload())); return; }
    const chart = Ekaya.h("div", { style: { height: "320px" } });
    shell.main.append(chart, Ekaya.ui.table([
      { key: "month", label: "Month", format: Ekaya.fmt.month },
      { key: "revenue", label: "Revenue", align: "right", format: (v) => Ekaya.fmt.money(v) },
    ], rows));
    Ekaya.chart(chart, () => ({
      xAxis: { type: "category", data: rows.map((r) => Ekaya.fmt.month(r.month)) },
      yAxis: { type: "value" },
      series: [{ type: "bar", data: rows.map((r) => r.revenue), itemStyle: { color: Ekaya.theme.series()[0] } }],
    }));
  })();
</script>
```
