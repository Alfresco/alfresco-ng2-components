# Signal form: legacy spec audit (phase 5a, core)

Every test of the 43 legacy core form specs (`lib/core/src/lib/form`), classified against the new engine
(`lib/core/signal-form`). The cloud specs (`lib/process-services-cloud/src/lib/form`) are audited with the cloud host.
Method and classes: `docs/signal-form-design.md`, phase 5a. Each file holds the full matrix, test by test.

| File                                                         | Scope                                                                                                             | Tests |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- | ----- |
| [validation-and-values.md](validation-and-values.md)         | field validators, value adapter, decimal middleware                                                               | 195   |
| [field-models.md](field-models.md)                           | field, container, tab, outcome and widget models                                                                  | 167   |
| [form-model.md](form-model.md)                               | form model, form rules model, rule and visibility handlers                                                        | 152   |
| [visibility.md](visibility.md)                               | core and cloud visibility services                                                                                | 155   |
| [renderer-and-host.md](renderer-and-host.md)                 | renderer, section, field outlet, form base, helpers, pipes, rendering service                                     | 172   |
| [input-widgets.md](input-widgets.md)                         | amount, text, multi-line, number, decimal, checkbox                                                               | 162   |
| [date-display-and-services.md](date-display-and-services.md) | date, datetime, hyperlink, display text, header, repeat, button, viewer, error, expression and formatter services | 234   |

## Totals

| Class            | Tests | Meaning                                                               |
| ---------------- | ----- | --------------------------------------------------------------------- |
| covered          | 387   | the behaviour exists and a new test asserts it                        |
| covered-untested | 398   | the behaviour exists, no new test asserts it yet                      |
| difference       | 66    | deliberate (design decisions and section 11)                          |
| not-applicable   | 118   | implementation detail of the old engine                               |
| planned          | 149   | a later phase (rules runtime, cloud widgets, button widget, APS-only) |
| gap              | 119   | missing or wrong; grouped below                                       |
| **total**        | 1,237 |                                                                       |

## Gaps, by priority

Fixed so far: 1–19, 22–27 (one part of 27 deferred); 20 deferred to the IDP adoption; 21 needs no change; 28 dropped (parity cases and unit tests added).

Duplicates found by several files are merged. The five high ones were re-checked in the code.

| #   | Severity                                                                                                                               | Gap                                                                                                                                                                             | Found in                                      |
| --- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| 1   | high (fixed)                                                                                                                           | Conditions inside a repeatable row don't read the sibling field of the same row (top-level lookup only): row fields hidden and never validated                                  | form-model, visibility                        |
| 2   | high (fixed)                                                                                                                           | Saved repeatable section rows (`value`) are never read: reopening a saved form shows empty rows and submits them                                                                | field-models                                  |
| 3   | high (fixed)                                                                                                                           | A datetime saved as an ISO string (how the new engine itself submits it) is not shown; the hidden value is still submitted                                                      | date-display                                  |
| 4   | high (fixed)                                                                                                                           | A datetime with value `now` stays a string: invalid, blocks the form, submits `null`                                                                                            | field-models                                  |
| 5   | high (fixed)                                                                                                                           | Decimals are not rounded to `precision` on load: invalid from the start, blocks outcomes, submits the raw number                                                                | validation-and-values                         |
| 6   | high (fixed)                                                                                                                           | Text input masks (`inputMask`, reversed, mask placeholder) are not supported                                                                                                    | input-widgets                                 |
| 7   | medium (fixed)                                                                                                                         | Date errors collapse to one message; legacy shows required, format (with format), and min/max (with formatted bound), in that priority                                          | validation, form-model, date-display          |
| 8   | medium (fixed)                                                                                                                         | Max-length message shows the configured `maxLength` (0 when the 1024/10 default applies); numeric params not locale-formatted                                                   | validation, input-widgets                     |
| 9   | medium (fixed)                                                                                                                         | No required marker (asterisk, `required`, `aria-required`); widgets read `definition().required`, missing `setRequired` overrides                                               | input-widgets, date-display                   |
| 10  | medium (fixed: CSS grid with today's proportions; fixed-space grid is APS-only, out of scope)                                          | Colspan ignored; legacy column widths, fixed-space grid and track count missing                                                                                                 | renderer-and-host, field-models               |
| 11  | medium (fixed)                                                                                                                         | Groups: `allowCollapse`, `collapseByDefault`, `hideHeader` ignored                                                                                                              | renderer-and-host, field-models, date-display |
| 12  | medium (fixed)                                                                                                                         | `leftLabels` layout not supported                                                                                                                                               | input-widgets, date-display                   |
| 13  | medium (fixed; the triggers come with the rules runtime and requested outcomes)                                                        | Errors only after touch; no "show all errors" state for hosts (invalid initial values, blocked outcomes)                                                                        | input-widgets, date-display                   |
| 14  | medium (fixed)                                                                                                                         | A repeatable section made read-only (rule or definition) doesn't make its rows read-only; add/remove stay enabled                                                               | field-models, renderer-and-host               |
| 15  | medium (fixed)                                                                                                                         | Per-field theme styles (`style`, `theme.widgets`, predefined theme) not applied                                                                                                 | renderer-and-host                             |
| 16  | medium (fixed)                                                                                                                         | Legacy DOM ids missing (`field-<id>-container`, `adf-focus`, `#data-widget`, `#data-time-widget`): page objects and CSS rely on them                                            | renderer-and-host, date-display               |
| 17  | medium (fixed)                                                                                                                         | No app/host validators across field types (legacy `FORM_*_FIELD_VALIDATORS`, `[fieldValidators]`); design 6.3 promises them                                                     | form-model                                    |
| 18  | medium (fixed)                                                                                                                         | Process variables supplied or refreshed by the host after creation; process variables matched by `id`                                                                           | visibility                                    |
| 19  | medium (fixed)                                                                                                                         | Text paste guard over max length                                                                                                                                                | input-widgets                                 |
| 20  | medium (deferred: with the IDP panel adoption in HFA)                                                                                  | Custom status template slot on the text widget (HFA IDP metadata panel uses it)                                                                                                 | input-widgets                                 |
| 21  | low (no change needed: a display value shows its value as text either way; legacy does not convert dates when a display format is set) | Display value doesn't convert its value by the shown field's type (date, boolean)                                                                                               | field-models                                  |
| 22  | low (fixed)                                                                                                                            | Read-only text doesn't format its own non-text value (people, group) with typed formatting on                                                                                   | date-display                                  |
| 23  | low (fixed)                                                                                                                            | Dynamic date range reference date not fixed per form (validator and picker can disagree after midnight)                                                                         | validation-and-values                         |
| 24  | low (fixed)                                                                                                                            | Empty repeatable section submits `[]`; legacy omits the key                                                                                                                     | field-models                                  |
| 25  | low (fixed)                                                                                                                            | No outcomes for a definition without `fields`                                                                                                                                   | form-model                                    |
| 26  | low (fixed)                                                                                                                            | Field and form `className`, `adf-readonly-form` not applied                                                                                                                     | field-models, renderer-and-host               |
| 27  | low (fixed, except read-only integer formatting: to check in the app first)                                                            | Multi-line `autoGrow: false`; read-only integer formatting; amount keeps typed text while a rule writes; checkbox touched on click; Enter opens the datetime picker; error icon | input-widgets, date-display                   |
| 28  | low (decision: dropped, no ADF caller; recorded in section 11)                                                                         | `validateFormField` veto hook (no ADF caller)                                                                                                                                   | form-model                                    |

Also: section 11 says an empty integer submits `null`; the code submits `NaN` (same JSON once serialised). Doc or
code to align.

## Decisions needed

See the per-file "Questions" sections for the evidence.

1. **Saved values (gap 2):** saved values only inside the definition JSON (fix in the reader), or a values input on
   `SignalForm` / the host, as legacy `FormModel(json, formValues)`.
2. **Validators from apps (gap 17):** an option on `SignalFormOptions`, or provider-registered validators.
3. **`validateFormField` veto (gap 28):** drop as an intentional difference, or provide an equivalent.
4. **Empty section (gap 24):** submit `[]` or omit the key (ties to open question 12.6).
5. **Repeatable row ids:** `<id>-Row<index>` (deterministic) instead of legacy random suffixes; record as a difference.
6. **Malformed condition chains:** legacy throws, the new engine ignores the bad link; record as a difference.
7. **APS-only types** (`typeahead`, `dynamic-table`, `attach-folder`): out of scope (non-cloud), or fallback.
8. **Status template slot (gap 20):** an extension point in the new form, or the IDP panel stays on the current one.
