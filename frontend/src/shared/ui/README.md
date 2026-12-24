# Shared UI

Import reusable controls through their own public APIs, e.g. `@shared/ui/button` or
`@shared/ui/select`. Components are standalone, use signal inputs/models and OnPush, native controls
where applicable and the shared monochrome design tokens. Labels and identifiers are supplied by the
consumer so controls do not depend on a particular translation or domain.

| Component  | Public contract                                               |
| ---------- | ------------------------------------------------------------- |
| Button     | native button, `variant` (primary or outline)                 |
| Tabs       | `items`, `[(value)]`, `idPrefix`, `ariaLabel`                 |
| Select     | `options`, `[(value)]`, `inputId`, `label`                    |
| Dropdown   | `items`, `panelId`, `label`, `(selected)`                     |
| Badge      | projected content, `variant` (outline or filled)              |
| Textarea   | `[(value)]`, `inputId`, `label`, optional `rows`              |
| Dialog     | `[(open)]`, `titleId`, `title`, projected content             |
| Pagination | `[(page)]`, `total`, `pageSize`, translated navigation labels |

## Composition rules

- Tab values are unique, stable strings. Supply a valid enabled value and unique ID prefix. Each tab
  controls a consumer-provided element with role `tabpanel`, ID `<prefix>-panel-<value>`, and
  aria-labelledby `<prefix>-tab-<value>`. Keep matching panel IDs in the DOM and hide inactive
  panels. Keyboard support: Left/Right, Home, End.
- Select option values are unique strings; supply a value present in the options. Select and
  Textarea implement Angular Signal Forms' FormValueControl (value, touch, focus and native field
  state). Use either `[(value)]` or `[formField]` when integrating with Signal Forms, not both.
- Dropdown is a disclosure containing normal native buttons, not an ARIA menu. Tab navigates its
  actions; Escape, a selection, or leaving its surface dismisses it. It is positioned relative to
  its host, so avoid mounting it in a clipping scroll container until an overlay is warranted.
- Dialog uses the browser's modal top layer. Supply explicit cancel/confirm buttons in the projected
  content and bind open to a signal. Escape updates open to false. The caller owns the requested
  action; the dialog does not perform mutations.
- Pagination uses one-based pages. The parent owns the current page and should reset or clamp it
  when filters, total or page size change. The component clamps the displayed page and emitted
  navigation values; it never triggers data loading itself.

No API calls, feature-specific strings, or blog models belong in this layer.
