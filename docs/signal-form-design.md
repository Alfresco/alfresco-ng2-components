# Signal forms: design and migration plan

Status: proposal · Repositories: `alfresco-ng2-components` (ADF) and `hxp-frontend-apps` (HFA)

## 1. Goal

Rebuild forms on Angular Signal Forms and end up with a clean, modern way to run, extend and design them. Nothing
users or integrations rely on may break, and nothing may be lost.

| Part           | Today                                                                                           | Target                                                                                                                 |
| -------------- | ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Runtime engine | `adf-form-renderer` / `adf-cloud-form` on a mutable `FormModel` and global `FormService` events | `adf-signal-form` / `adf-cloud-signal-form` on signal state, with native visibility, validation, expressions and rules |
| Widgets        | 15 core and 13 cloud widgets plus 4 HFA `hxp-*` widgets, extending `WidgetComponent`            | rewritten as signal components (`FormValueControl`), one per field type                                                |
| Extensibility  | up to six tokens and registries per widget, plus hard-coded lists                               | one widget definition per field type, covering runtime, designer, validation and value conversion                      |
| Form rules     | HFA `shared-form-rules`, plugged in through `FORM_RULES_MANAGER` and global events              | a native rules runtime on the form's signals, with HFA-specific actions registered as extensions                       |
| Form designer  | HFA `studio-shared-form-editor` (about 33k lines) editing a JSON string through two write paths | a signal-based designer with one write path, generated from the widget definitions                                     |

Out of scope:

- `lib/process-services`, the non-cloud `adf-form`. It stays on the current engine.
- HFA's `form-fields-renderer`, which drives Studio configuration panels. It is a separate track.

## 2. The contract: the JSON does not change

The form definition JSON is the integration contract, and it is kept exactly in both directions.

- **Runtime input.** The new runtime accepts the current form definition as it is: `formRepresentation` /
  `formDefinition` with `tabs`, `fields`, `outcomes`, `variables`, `rules`, `theme` and `metadata`. It also accepts
  every place the definition comes from today: by task, by form id, a ready-made definition, or a `FormModel` JSON.
- **Runtime output.** Saving and completing post exactly today's `values` payload (see 4.6).
- **Designer output.** The new designer writes the same JSON the current one writes. That includes:
    - columns stored as objects keyed `"1"…"n"`;
    - `params.existingColspan` / `params.maxColspan`;
    - colspan changes moving and deleting columns;
    - nested sections and `row.tab`;
    - rules stored under `form` / `fields[fieldId][event]`;
    - the 4-space indentation.
- **What changes is everything behind the JSON.** The JSON is read once by an adapter into a clean internal model.
  The adapter keeps only the conversion rules that matter and drops the current mutable machinery.
- **Parity is proven.** A shared corpus of definitions and scripted interactions runs through the current engine and
  the new one. Values, validity, visibility, rule effects and payload must match. The designer gets golden tests that
  replay the same edits through `FormParserHelper` and through the new designer, and compare the JSON.

## 3. Decisions

| Topic                    | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Coexistence              | Current components stay untouched; the new system is built next to them                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Granularity              | A form runs entirely on one engine. If a definition uses a field type, rule action or trigger that is neither registered nor announced (6.6), the host falls back to the current engine for that form                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Existing behaviour       | Kept by default, quirks included, so forms authored today behave the same. Improvements to rule semantics are opt-in per form (see 6.5)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Behaviour policy         | Widget behaviour (input, per-type validation, presentation) is fixed and improved in the new widgets. Form-level behaviour (visibility, form validity, rules, variables) is kept by default, with improvements opt-in per form. Clear bugs nobody can rely on are fixed everywhere. Every intentional difference is listed and tested (section 11)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Hidden fields            | A field hidden by its own condition, a parent section or group, or a tab is never validated. This replaces today's opt-in `enableParentVisibilityCheck`. Hidden fields' values are still submitted, as today                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Integer limit            | The 10-digit limit on integer fields stays: it was added on purpose (AAE-30058, ADF `aae4efdd92`). The integer widget declares it explicitly instead of a hidden validator default                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Read-only fields         | Handled the Angular way: Signal Forms' `readonly()` state, which also means read-only fields are never validated, so an empty required read-only field no longer blocks the form. Listed as an intentional difference; whether the backend relies on the old behaviour is still to be confirmed (section 12)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Settings                 | No widget-level injection tokens. Switches every host turns on today become the default (read-only text expressions, a field's own pattern message, the form's `showBottomTabNavButtons` deciding the tab buttons, the read-only amount placeholder). Behaviours still being rolled out are form options, `SignalFormOptions.features` (a value or a signal, for feature flags), removed once rolled out: `typedValueFormatting`, `tabErrorIndicators`, `localeAmounts`. Field-level settings are Signal Forms metadata computed by the engine (`TYPED_VALUE_FORMATTING`, `LOCALE_AMOUNTS`), so a widget reads `field()().metadata(KEY)` and never knows where the setting comes from; a per-field source can be added later without touching widgets                                                                                            |
| Saved values             | A host passes saved form values (a task's data) to `readFormDefinition(json, widgets, values)`, keyed by field id or `variables.<name>` as today; they are read like JSON values, so every type's reader converts them. Constant-value types keep their own value. A repeatable section's saved value gives its rows                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Refreshed data           | A host refreshes a live form without rebuilding it: `refreshValues(values)` sets the given fields (and replaces a repeatable section's rows), read by type as at load, keyed by field id or `variables.<name>`; `fillMissingValues(values)` sets only fields still without a value (today's `addValuesNotPresent`); `refreshProcessVariables(list)` updates the variables conditions read. The host passes the values that changed, so what the user typed elsewhere stays (today's cloud form restores it after rebuilding)                                                                                                                                                                                                                                                                                                                     |
| App validators           | Validators that apply across field types come as a form option (`SignalFormOptions.validators`), applied after the type's own validators; each decides which fields it applies to and returns an error kind (one of ADF's, or its own translation key); hidden and read-only fields are not validated                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Empty repeatable section | Submits nothing (the key is left out), as today                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Legacy DOM ids           | Kept (`field-<id>-container`, `adf-focus`, the date widgets' container ids), so existing page objects and CSS keep working (to do)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Column layout            | Wrapping flexbox, CSS only, no breakpoints. Each authored column spans the tracks of its largest colspan (today's width rule, `getFormLayoutColumnWidth`, gives the span; a column covered by an earlier colspan is left out instead of kept at 0%). A column's flex basis is what its span needs at a minimum readable track (240px plus the gaps it covers) and it grows in proportion to its span: when everything fits, columns share one row in exactly today's proportions; as the form narrows, columns that no longer fit wrap below and fill their row, so a form slides from its authored columns (12 → 4 → 3 → 2 per row…) to a single one. It follows the form's own width, so forms in side panels and dialogs slide too, and there is no column limit. The layout parity spec checks today's proportions on every legacy form mock |
| New components           | `adf-signal-form` and `adf-cloud-signal-form` are designed from scratch. The current components (`adf-cloud-form` in particular) are a reference for logic worth keeping, not an API to mirror                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Packaging (ADF)          | New secondary entry points `@alfresco/adf-core/signal-form` and `@alfresco/adf-process-services-cloud/signal-form`. Peer ranges stay at `>=20.3.27`; only code importing the new entry points needs Angular 21 or later                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Angular version          | Work starts on 21.2. Signal Forms are experimental there and stable (`@publicApi 22.0`) from Angular 22; the APIs used are the same in 21.2 and 22.2. Refine when the repositories move to 22                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Designer location        | HFA (`studio-shared`), as today. It uses the ADF widget definitions for rendering and properties                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Designer property panels | ADF card-view stays for the first release, kept in sync through the designer's commands. A card-view review is a separate topic                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Plugins                  | The extension points are designed so plugins can later be loaded at runtime (module federation, section 10)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| HFA adoption             | Behind feature flags, one screen at a time (runtime) and as a whole editor (designer)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |

## 4. Current system: what must be preserved

### 4.1 Runtime engine (ADF core and cloud)

- **Models:** mutable `FormModel` / `FormFieldModel` / `ContainerModel` / `TabModel` / `FormOutcomeModel`. Setters
  have side effects (`value`, `readOnly` and `required` call `updateForm()`).
- **Events:** about 20 global RxJS subjects on the root `FormService`. Every widget forwards its DOM events.
- **Widget creation:** imperative, with `createComponent` plus `instance.field = …`.
- **Validation:** runs several times per change, and on every widget's first render.
- **Not AOT/zoneless/CSP safe:**
    - JIT custom templates (`customFieldTemplates`, `window.adf`);
    - visibility chains evaluated with `Function()`.
- **Signals:** none besides the renderer's tab index.

### 4.2 Field types in scope

| Group           | Types                                                                                                                                  |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Layout          | container (legacy "Row"), group, section, repeatable-section, tabs                                                                     |
| Text and number | text, string, integer, bigdecimal, multi-line-text, amount                                                                             |
| Choice          | boolean, dropdown (manual / REST / variable / linked through `rule`, multi-select), radio-buttons (manual / REST)                      |
| Dates           | date (static and dynamic ranges), datetime                                                                                             |
| People          | people, functional-group                                                                                                               |
| Content         | upload / attach-file, file-viewer, properties-viewer, base-viewer; HFA: `hxp-upload`, `hxp-file-viewer`, `hxp-properties-viewer`       |
| Display         | readonly, readonly-text, display-rich-text, hyperlink, json, data-table, display-external-property, button; HFA: `hxp-table-reference` |
| Custom          | project custom widgets (`isCustomType`, `widgetId`, `valueType`) from the Studio widget editor                                         |

### 4.3 Validation

- **Built-in rules:** required, number, min/max length, min/max value, regex, fixed value, decimal precision, date
  ranges (static, dynamic relative to today), parse errors.
- **Custom validators:** `FORM_SERVICE_FIELD_VALIDATORS_TOKEN`, `FORM_CLOUD_FIELD_VALIDATORS_TOKEN`,
  `FORM_CLOUD_SERVICE_FIELD_VALIDATORS_TOKEN` and `[fieldValidators]`. HFA adds required checks for its `hxp-*`
  widgets.
- **Hidden fields:** fields that are hidden, or have a hidden parent, are skipped (`enableParentVisibilityCheck`).
- **Messages:** `ADF_CUSTOM_MESSAGE`; errors are shown once a field is touched or `showAllValidationErrors` is set.

### 4.4 Visibility conditions

- **Where they apply:** fields, tabs and outcomes.
- **Condition shape:** `{leftType, leftValue, operator, rightType, rightValue, nextConditionOperator, nextCondition}`.
  The sources are field / variable / value.
- **Operators:** `== != < > <= >= empty !empty contains !contains`.
- **Chains:** `and`, `or`, `and-not`, `or-not`.
- **Value resolution:**
    - an empty field-type left value falls back to the variable;
    - option labels are matched with `_LABEL`;
    - variables resolve through runtime-set values first;
    - repeatable-row ids are rewritten.
- **Tabs:** a field is visible only if its tab is visible.

### 4.5 Form rules (HFA `shared-form-rules`)

**JSON:** `formDefinition.rules = { form?: {[event]: Rule[]}, fields?: {[fieldId]: {[event]: Rule[]}} }`, where
`Rule = { name?, filter?, actions: {target, payload}[] }`. Order is kept per event key, and actions run in array
order.

**Triggers:**

- form: `formLoaded`, `onProcessFinish` (with correlation key), `outcomeClicked.<outcomeId>`, `dataRefreshed`;
- field: `fieldValueChanged`, `blur`, `change`, `focus`, `focusin`, `focusout`, `input`, `invalid`, `select`,
  `click` (button);
- repeatable section: `onRowCountChanged`.

The Studio editor offers a set of events per field type.

**Conditions:**

- predicates `every` / `some` / `none`, or a string expression;
- operands `VARIABLE` (`field.x` / `variable.x` / `process.variable.x`), `EXPRESSION`, `VALUE`, `CORRELATION_KEY`;
- operators `eq ne gt ge lt le contains !contains` and IS_SET / NOT_SET (`hasNullOperator`);
- the type quirks: dropdown `'empty'` is null, numeric strings are coerced, arrays are matched by `.id` / `.name`,
  and typed normalisation applies when `ADF_TYPED_VALUE_FORMATTING_ENABLED` is on.

**Expressions:**

- `${field.x}`, `${variable.x}`, `${process.variable.x.path}`, `${"literal"}` and interpolation;
- typed nested paths (`${field.x.a.b}`);
- repeatable references (`section.field`, a section as a matrix, row scoping with the `-RowN` suffix);
- formulas starting with `=`, evaluated with mathjs BigNumber at precision 64, with `rowCount()`, giving 2
  decimals with trailing zeros trimmed; an error gives `''`.

**Actions:**

- `field.X.display` / `disabled` / `required` / `value`, and fan-out to all row instances;
- `variable.X.value` (sets `runtimeSet`, updates variable-bound dropdowns, data tables and display values);
- `form.validate`;
- `toggleSpinner`;
- `startProcess` (deployed app, inputs, correlation key, 500 ms debounce on value change, linked processes);
- `outcome.X.display`;
- `submitOutcome.X` (single, last).

**Execution semantics:**

- **No else-actions.** When a filter fails, boolean field and outcome actions write the inverse;
  `toggleSpinner` always runs.
- **Rules override authored visibility.** A rule's display action replaces the authored `visibilityCondition`
  ("last writer wins").
- **Cascading.** Writes cascade synchronously; limits are 10 levels and 200 events; the first error stops the cascade
  and goes to `cascadeErrors$`.
- **No loops.** A deep-equal guard stops rule loops, and the widget echo of a rule write is suppressed.
- **Outcome rules.** They run before submit and are validated unless `skipValidation`. Async actions are not awaited
  (known issue AAE-48688). Errors: ambiguous, recursive, multiple submit, validation.
- **Public forms** allow only field, outcome, variable and `form.validate` actions.
- **Process finish** arrives through a GraphQL subscription, can be disabled in config, and is followed by a process
  variables fetch.

**Feature flags:** `studio-forms-repeatable-sections-rules`, `studio-typed-form-rules`,
`studio-configurable-form-outcomes`, `studio-linked-processes`.

**Baseline:** about 550 `it()` in `shared-form-rules`, plus about 400 in the Studio rules and visibility editors.

### 4.6 Host features and submission

- **Loading:** by task (form plus task and process variables), by form id with `data`, or a given definition.
  Data refresh keeps runtime state.
- **Outcomes:** `$save`, `$complete`, `$startProcess`, `$custom` and named outcomes; `skipValidation`; visibility;
  confirm message; `executeOutcome` can be cancelled.
- **Presentation:** display modes inline / fullScreen / standalone; tab navigation; validation icon; theme and
  `style`; fixed-space grid and column layout; collapsible groups; repeatable sections (initial and max rows, labels,
  delete confirmation).
- **Content:** linked viewers driven by uploads; metadata retrieval into values.
- **Payload rules:**
    - dropdown and radio as option objects;
    - upload as a comma-separated id list;
    - date as `yyyy-MM-ddT00:00:00.000Z` and datetime as ISO;
    - numbers parsed;
    - `today` / `now` tokens;
    - repeatable rows as `values[section][row][field]`;
    - rich-text expressions materialised (`materializeSubmissionValues`).

### 4.7 Designer (HFA `studio-shared-form-editor`)

- **Shell:** five tabs: canvas, preview (`adf-cloud-form` plus device sizes), JSON (Monaco with the backend schema),
  styles (`theme`), dependencies.
- **Canvas:**
    - rows, groups, sections and repeatable sections, columns, colspan/rowspan;
    - tabs (add, move, delete keeping or dropping content) and outcomes, edited inline;
    - CDK drag and drop from the palette and between rows, columns and sections;
    - copy or move to another tab, with id regeneration;
    - selection;
    - read-only mode.
- **It renders the runtime widgets** through `adf-form-field`.
- **Properties:**
    - about 87 property keys and about 55 handlers (`get` / `set` on the JSON) in General / Advanced tabs, on ADF
      card-view, with per-property editor components;
    - dialogs for rules, visibility conditions, variables, groups restriction, data-table schema, rich text,
      confirmation message, and advanced dropdown/radio/date.
- **Validation:** JSON syntax, name, duplicate field id vs variable name, rules (`INVALID_RULE`, outcome action order
  and context, field references) and visibility conditions. Backend validation runs before save.
- **State:** NgRx entity slice (saved and draft content), a JSON string service and selection services. There are
  two write paths for dialogs, and no undo/redo.
- **Custom widgets:** project `FORM_WIDGET` models appear in a "Custom widgets" palette group.
- **Other users of the palette registry:**
    - the rules editor (`rulesConfig`);
    - the process editor's form-key variable mapping (`FormMappingService`);
    - IDP form generation (`createFieldFunction`).
- **Feature flags:** `studio-forms-require-sections-in-repeatable`, `studio-auto-form-rule-labels`,
  `studio-locale-specific-amount`, `studio-multitab-validation-indicators`.
- **Tests:** about 145 spec files in the editor, about 70 Studio form e2e files, and two near-identical sets of page
  objects of about 3k lines each.

### 4.8 Extensibility today

| Concern                                               | Mechanism                                                                                                                                            |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Runtime rendering                                     | `FormRenderingService` / `CloudFormRenderingService` subclasses calling `register()`; runtime `setComponentTypeResolver` in `TaskFormCloudComponent` |
| Palette item, defaults, properties list, rules config | `FORM_PALETTE_ITEMS` (`FormItemConfig`)                                                                                                              |
| Property editors                                      | `FORM_FIELD_PROPERTY_HANDLERS` (`FieldPropertyConfig`, returns ADF `CardViewItem`s)                                                                  |
| Project custom widgets                                | `FORM_PALETTE_EXTENSION_ITEMS`                                                                                                                       |
| Process variable mapping                              | `FORM_MAPPING_SERVICE_EXTENSION`                                                                                                                     |
| Validators                                            | three validator tokens plus `[fieldValidators]`                                                                                                      |
| Value conversion and formatting                       | `FormFieldValueAdapterService`, `FormFieldValueFormatterService`, render middlewares                                                                 |
| Rules                                                 | `FORM_RULES_MANAGER`                                                                                                                                 |
| Hard-coded lists                                      | palette groups (`form-fields-palette.component.ts`), `PreviewGeneralFieldValidator` types, `REACTIVE_TYPES`                                          |

## 5. Signal Forms basis

APIs used from `@angular/forms/signals`, the same in 21.2 and 22.2:

- `form(model, schema)`;
- rules `required` (with `when`), `min`, `max`, `minLength`, `maxLength`, `pattern`, `validate`, `validateTree`,
  `validateAsync`, `disabled`, `hidden`, `readonly`, `applyWhen`, `applyEach`, `metadata`, `debounce`;
- `FormValueControl` / `FormCheckboxControl` with `[formField]`;
- `submit()`.

Rule logic is reactive, and `applyEach` over a record keyed by field id gives per-field rules (`ctx.key()`).

Semantics the design accounts for:

1. **Rules are fixed when the form is created.** Every runtime change (rules, overrides) must be a signal the schema
   reads.
2. **Hidden, disabled and read-only fields are not validated.** This matches "skip hidden" today. Read-only cases
   are covered in the parity corpus.
3. **`hidden` does not touch the DOM.** The renderer removes hidden fields with `@if`.
4. Async validators run after synchronous ones pass.

## 6. Target architecture

### 6.1 Overview

```
form definition JSON ──► contract adapter ──► FormDefinition (immutable)
                                                   │
                                   ┌───────────────┼────────────────┐
                                   ▼               ▼                ▼
                             FormState        expressions       widget registry
                        (values, variables,  (conditions,      (FormWidgetDefinition
                         overrides signals)   ${}, formulas)    per field type)
                                   │               │                │
                                   ├──► Signal Forms schema ◄───────┤
                                   ├──► rules runtime (triggers, actions)
                                   ▼
                     renderer + widgets ──► submission ──► values payload (contract)

designer: FormDefinition JSON ◄── commands ◄── canvas / palette / properties / rules editor
          (same contract adapter, same widget registry, same expressions)
```

### 6.2 Contract adapter

- **`readFormDefinition(json)`** produces a `FormDefinition`: fields by id, a layout tree (tabs, rows, columns,
  sections, repeatable sections), outcomes, variables, rules, theme, and the per-field validation and visibility
  config. It reads every input variant listed in section 2.
- **`writeFormDefinition(definition)`** is used by the designer. It produces JSON identical to today's, column keys
  and params included.
- **`toSubmissionValues(definition, state)`** produces today's payload, driven by each widget's value converter
  (6.6).
- These are pure functions with no Angular, and they are the place the golden and parity tests target.

### 6.3 State

- `values: WritableSignal<Record<string, unknown>>` holds field values; repeatable sections hold arrays of row
  records.
- `variables: WritableSignal<Record<string, VariableState>>` holds `{value, runtimeSet}`; process variables are
  read-only input.
- `overrides: WritableSignal<FieldOverrides>` holds what rules set at runtime (display, disabled, required) for
  fields and outcomes, including per row.
- **Derived state** comes from `computed()`: effective visibility, required, disabled, validity, visible outcomes and
  visible tabs.
    - Visibility is `rule override ?? authored condition`, ANDed with tab visibility.
    - This keeps today's "rule wins" behaviour, but as a separate layer: the authored condition is no longer
      overwritten, so a data refresh can restore it on purpose.
- **Signal Forms schema:** built once, with `applyEach` over `values`. Each field's rules come from its definition
  and from `overrides` (`required({ when })`, `hidden`, `readonly`, `validate` for definition and injected
  validators).

### 6.4 Expressions (one evaluator for everything)

A single typed evaluator in `@alfresco/adf-core/signal-form`:

- visibility conditions (all operators and chains, label matching, tab rule);
- rule predicates (`every` / `some` / `none`, operand types, null operators, type quirks);
- `${…}` references (field, variable, process variable, literals, interpolation, typed nested paths, repeatable row
  and section references);
- formulas (`=…`): behind a pluggable `FormulaEngine` interface. The mathjs-based implementation keeps today's
  precision and output rules, and ships as an optional provider so the core package doesn't depend on mathjs.

Every evaluation is a pure function of `(definition, state snapshot, scope)`. Inside `computed()` it is reactive
automatically. There is no `Function()` and no global service state. The designer uses the same evaluator to
validate references, so editor validation and runtime behaviour can't drift apart.

### 6.5 Rules runtime

Three layers, replacing today's `FormRulesImplementationService`, which reacts to the global `formRulesEvent` subject,
rebuilds its context from the mutable `FormModel` on every evaluation and acts through `form.changeField*` calls.

| Layer          | Lives in                               | Responsibility                                                                                                                                                                                                                                                                                                                                          |
| -------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rules core     | ADF `@alfresco/adf-core/signal-form`   | Reads `formDefinition.rules` through the contract adapter, turns triggers into typed events per form instance, evaluates conditions and `${…}` with the shared evaluator (6.4), runs actions in order and enforces the cascade semantics. Knows nothing about processes                                                                                 |
| Core actions   | ADF, same entry point                  | Actions that only touch the form: field display / disabled / required / value, variable value, outcome display, validate, submit outcome, spinner. They write `values`, `variables` and `overrides` through one `FormCommands` API, never a model object                                                                                                |
| Extension pack | HFA (what `shared-form-rules` becomes) | HxP-specific actions and triggers, registered through the rules registry: `startProcess` (deployed app, debounce, linked processes) and `onProcessFinish` (GraphQL subscription and process variables). Also configuration: the public-form action allowlist and the flag-driven options (typed rules, repeatable-section rules, configurable outcomes) |

**Triggers** are a typed stream per form (`FormTrigger`):

- `formLoaded`, `dataRefreshed`;
- `fieldValueChanged`, derived from the `values` signal after user and rule writes;
- widget interaction events (blur, focus, input, click, …), reported by widgets through a small `FormEvents`
  interface instead of host listeners on every widget;
- `rowCountChanged`, `outcomeClicked`;
- extension triggers such as `processFinished`.

**Example.** A user changes `country`; a rule sets `field.city.value` and hides `field.zip`.

1. `values` changes, and the trigger stream emits `fieldValueChanged(country)`.
2. The rules core takes the rules under `fields.country.fieldValueChanged` in order and evaluates each filter
   against the current state.
3. `field.city.value`: the deep-equal guard checks the value differs, then `FormCommands.setValue('city', …)`. That
   write is itself a `fieldValueChanged(city)` trigger. It is handled immediately, inside the same cascade, before
   the next action.
4. `field.zip.display = false` sets an override. The visibility of `zip` is derived (override, otherwise the
   authored condition, ANDed with tab visibility), so rendering and validation update with no refresh call.
5. An error stops the cascade and is reported on the form instance.

**Execution semantics, kept as they are today:**

- **Ordering:** rules ordered per event key, actions ordered within a rule.
- **Depth-first cascading:** a nested trigger runs before the remaining actions of the current rule, exactly as
  today's synchronous emission does. This is implemented explicitly (a recursive dispatcher with a cascade context),
  not through event emission, and it must not become a breadth-first queue, which would change results.
- **Limits and errors:** 10 levels and 200 events; the first error stops the cascade; the same error types.
- **Inverse writes:** when a filter fails, boolean field and outcome actions write the inverse; there are no
  else-actions.
- **Loop protection:** the deep-equal guard on value writes, and suppression of the widget echo.
- **Gating:** `field.*` / `outcome.*` always run (with the match result); `form.*`, `variable.*` and extension
  actions run only on a match; `toggleSpinner` always runs.
- **Repeatable sections:** per-row evaluation, row scoping and fan-out to all row instances.
- **Outcomes:** outcome rules run before submit, with the existing error cases (ambiguous, recursive, multiple
  submit, validation).

**Improvements are opt-in per form.** A form gets better semantics only when it declares them, so existing forms
never change behaviour. The candidates:

- awaiting async actions in outcome rules (AAE-48688);
- not running `toggleSpinner` when its filter fails;
- rule visibility as an override that a data refresh can reset, not a permanent replacement.

The declaration would be a rules version in the definition. The proposed place is `formDefinition.metadata`, which
every definition already has; the exact key has to be agreed with the backend, whose JSON schema the designer
validates against. The current engine ignores it.

### 6.6 Widgets and the single extension point

Each field type is described by one `FormWidgetDefinition`, registered with
`provideFormWidgets(...definitions)`. Later registrations override earlier ones, so cloud overrides core and apps
override cloud. There is no runtime re-registration and there are no hard-coded type lists.

```ts
interface FormWidgetDefinition<TValue = unknown> {
    type: string;
    runtime: () => Promise<Type<FormWidget<TValue>>>; // lazy; FormValueControl-based component
    value?: {
        read(json: FieldJson, raw: unknown): TValue; // backend value -> state
        write(value: TValue, field: FieldDefinition): unknown; // state -> payload (contract)
        format?(value: TValue): string; // read-only / typed display
    };
    validation?: FieldValidatorDefinition[]; // built-in and extra validators
    rules?: { events: FormRuleEvent[]; payloadInputs?: …; valuePicker?: … };
    designer?: {
        palette: { group: string; order: number; label: string; icon: string };
        createField(context): FieldJson; // defaults, ids, params
        properties: PropertyDefinition[]; // General / Advanced, declarative
        variableMapping?: VariableMapping[]; // process editor form-key mapping
    };
}
```

- **Runtime widget:** a standalone OnPush component that implements `FormValueControl<TValue>` and takes the field
  definition as a signal input. It reports interaction events through `FormEvents`. A `designMode` input lets the
  same component render on the designer canvas.
- **Properties:** declarative definitions (`key`, JSON path or `get` / `set`, editor component, validators,
  visibility). The designer's property panel is generated from them and built with Signal Forms, which replaces
  ADF card-view in the editor.
- **Project custom widgets:** registered at runtime from the `FORM_WIDGET` models through a definition source
  provider, so they need no special-casing.
- **DOM:** widgets keep today's `data-automation-id`s where possible, to protect the existing Playwright page
  objects.
- **Runtime registration:** besides `provideFormWidgets(...)` at startup, the registry accepts definitions at
  runtime (`FormWidgetRegistry.register(definition)`) and exposes the registered set as a signal. Rule actions and
  triggers use the same pattern (`FormRuleRegistry`). Project custom widgets and future plugins (section 10) both
  need this.
- **Rendering follows the registry.** Each field's outlet is derived from it
  (`computed(() => registry.definitionFor(type))`). A definition registered after the form is on screen swaps the
  placeholder for the real widget, and registering a type again replaces its widget. No state is lost, because the
  value, touched state, errors and rule overrides live in the form's signals, not in the widget component. Today's
  engine resolves the widget once in `FormFieldComponent.ngOnInit`, so a late registration only affects fields
  rendered afterwards.
- **Type states:**

    | State                                                                                     | Behaviour                                                                                                                                                                 |
    | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
    | Registered                                                                                | Rendered normally; its component loads lazily, with a loading state                                                                                                       |
    | Announced, not loaded yet (listed by a plugin manifest or the project custom widget list) | Loading placeholder, swapped in on arrival; the value is kept and submitted unchanged                                                                                     |
    | Unknown (nobody announced it)                                                             | During the migration, the host falls back to the current engine for that form (section 3). Afterwards, an "unsupported widget" placeholder that keeps the value untouched |

- **Resolution order for a field** (`fieldWidget`, shared by the engine and the renderer):
    1. a definition registered for its type;
    2. a Studio custom widget (`isCustomType` with a `valueType`) without its own definition: the built-in definition
       of its value type (`string` → text, `integer`, `bigdecimal`, `boolean`, `date`, `datetime`, `json`), lent under
       the custom type, so it validates and submits as that value type and renders with the value type's component in a
       custom-widget frame; registering the widget's own definition replaces it, live;
    3. a type announced but not loaded yet: a loading placeholder;
    4. a truly unknown type: fallback to the current engine during the migration, then an "unsupported widget"
       placeholder that keeps the value.
- **Submitting before every widget is resolved:** outcomes that need validation wait until the form's announced
  widgets are loaded, with a timeout that reports an error. Outcomes with `skipValidation` are not blocked.

**Date and datetime widgets.**

- **Pickers.** The date widget uses Material's datepicker, as today. The datetime widget replaces the third-party
  `@mat-datetimepicker/core` (whose styles ADF overrides through internal selectors) with one text input and a
  popup picker built from Material parts: a CDK overlay anchored under the input (like the legacy non-touch picker, with a transparent backdrop and no modal dimming) with a header
  showing the day, the time and AM/PM, and a body that switches between `mat-calendar` and hour and minute buttons
  (minutes every 5, as today). Picking a day moves on to the hours, then the minutes; OK applies the choice and
  Cancel, Escape or a click outside discards it. There is no clock face, which Material doesn't have; the hour and minute buttons are kept on purpose, as they are more accessible (keyboard and screen readers) and easier to use on a touch screen than a clock. Hours and minutes outside the field's range are disabled on the first and last day, and OK is disabled while the choice is outside it. The popup follows the width of the field, scrolls its body in a short window and keeps its buttons in view.
- **Validation** stays in the form schema: required, range and parse errors, as in `validation/field-validation.ts`. It also works
  headlessly, and the errors are part of the form state. The widget passes `min` and `max` to the pickers, so dates
  outside the range can't be picked.
- **Binding (verified).** The datepicker input is bound by hand, not through `[formField]`. With `[formField]`, the
  datepicker reports unparseable text as `null`, so the parse error is lost, and Signal Forms writes every change
  back through `writeValue`, which reformats the text while the user types. The widget parses the text itself and
  stores an invalid `Date` on a parse failure, which the existing `dateValidator` rejects and the submission turns
  into `null`. It pushes only values it didn't write (initial values, rules) to the input. The datetime input is bound
  the same way. Without an `NgControl`, `MatInput` doesn't refresh its error state, so the widget calls
  `updateErrorState()` when the error changes.
- **Datetime.** One input holds the day and the time, in the field's `dateDisplayFormat` (default
  `D-M-YYYY hh:mm A`), typed, pasted or picked. A day without a time is its midnight; a time without a day, or text
  that doesn't parse, makes the value invalid. The picker is a 12-hour one when the format has an AM/PM token.
- **Look.** Matching today's appearance comes later, through Material's design tokens (`mat.datepicker-overrides`), without overriding internal classes.

### 6.7 Renderer and hosts

- **`adf-signal-form`** (core) renders the layout tree:
    - fixed-space grid and columns, sections, groups (collapse), tabs with navigation, repeatable sections;
    - outcomes, confirm message, validation icon, theme.
    - Its outputs and signals are instance-scoped: `formLoaded`, `valueChange`, `validityChange`, `executeOutcome`,
      `formSaved`, `formCompleted`, `formContentClicked`, rule errors.
- **`adf-cloud-signal-form`** (cloud) is a new component with a small, deliberate API. It is not a copy of
  `adf-cloud-form`, which has grown into a set of workarounds (snapshot and restore on data refresh, runtime widget
  re-registration, global display-mode state, global event coupling). It provides:
    - loading by task, by form id or from a given definition, plus data refresh. Refresh merges new data into the
      signal state, so runtime state survives without snapshots;
    - save and complete with `appVersion`;
    - display modes, as instance state;
    - expression materialisation in the payload;
    - the content features (linked viewers, metadata retrieval).

    Logic from `adf-cloud-form` is reused only where it encodes a real requirement, and the parity corpus is the check.

- **Compatibility:** an opt-in `provideLegacyFormEvents()` re-emits the main events into the old `FormService`
  subjects, for consumers that still listen there during the transition. It is removed once they move to the
  instance outputs.

### 6.8 Designer (HFA)

- **State:** a signal store holding the `FormDefinition` (the same one the runtime uses), plus selection, active tab,
  dirty, read-only and validation state.
    - Every edit is a typed command (`addField`, `moveField`, `setProperty`, `setRules`, `setVisibility`, `addTab`,
      …) that returns a new definition. That gives one write path (no more string mutation plus reducer patches),
      and undo/redo almost for free.
    - The NgRx entity slice stays only for saved and draft content, written from the store through
      `writeFormDefinition`.
- **Canvas:** the layout tree rendered with the runtime widgets in `designMode`, CDK drag and drop, drop rules driven
  by the definition, context menu, tabs and outcomes inline.
- **Palette and properties:** generated from the widget registry (groups, order, defaults, property definitions).
  Extensions add a widget by adding one definition.
- **Property panel in the first release:** ADF card-view stays. The panel builds its card-view items from the
  property definitions, and every card-view update becomes a designer command (and the reverse), so the canvas, the
  dialogs and card-view always show the same state. Replacing card-view is a separate review.
- **Rules and visibility editors:** built on the same expression model and evaluator (6.4), with the reference
  validation that exists today (row scoping, outcome action order and context).
- **Other tabs:** the JSON tab (Monaco with the backend schema), styles, dependencies, and a preview running
  `adf-cloud-signal-form` (preview state, outcome rules).
- **Consumers kept working:** the process editor form-key mapping and IDP form generation get adapters that read
  the new registry.

### 6.9 Project custom widgets (Studio form-widget editor)

**Today:**

- **What a custom widget is.** The editor (`studio-shared-form-widget-editor`) stores a small JSON model per project
  (`CUSTOM-FORM-WIDGET`): `name`, `description`, `type` (the key), `valueType`, a base64 `icon` and an unused
  `className`.
- **In the designer.** Custom widgets appear in a "Custom widgets" palette group. The form field gets `type`,
  `isCustomType`, `widgetId` and `valueType`, plus only generic properties; the canvas shows a static placeholder.
- **At runtime nothing renders them.** ADF shows "Unknown type", unless a developer builds an Angular component with
  the `@hyland/extend:form-widget` generator into a custom Workspace build.

**With the new widget model:**

- **The contract stays.** The widget model JSON and the field JSON (`type`, `isCustomType`, `widgetId`,
  `valueType`) are unchanged.
- **Custom widgets become definitions.** A definition source reads the project's widget models and registers one
  `FormWidgetDefinition` per widget at runtime (6.6). The palette, properties, value type (validation, visibility
  operators, variable mapping), rule events and rendering then work like any built-in widget, through the same
  registry.
- **Where the implementation comes from.** A definition's `runtime` is resolved from one of two places:
    - a component contributed by code (today's generator path, and later a federated plugin, section 10);
    - a safe, declarative implementation authored in Studio.
- **What "safe" means for authored widgets.** No arbitrary code runs with the user's session: authored widgets
  compose built-in widgets and properties, with the shared expression evaluator (6.4) for logic. Running user code
  in isolation is a later option.
- **Its own perks.** A custom widget declares its own properties (6.6), rule events and validators in its model.
  The designer and the runtime pick them up from the definition.
- **Preview.** Studio already previews forms: the form designer's Preview tab and the formKey preview. Both move to
  `adf-cloud-signal-form`, so a custom widget appears there as soon as its definition is registered (today it shows
  "Unknown type"). The widget editor reuses the same preview, rendering a sample form that contains only the widget
  being edited. There is no separate renderer.
- **Scope.** This is a consumer of the widget model, not its driver. The editor itself is redesigned in a later
  phase (7, phase 9).

Fixes to make along the way:

- `FORM_PALETTE_EXTENSION_ITEMS` is single, not multi, so it becomes a registry source;
- the palette shows the user-supplied icon through `bypassSecurityTrustResourceUrl`, which is replaced by a safe
  rendering;
- a widget used by any form is fully read-only;
- the generator docs say to register under the widget name, but the lookup key is the field `type`;
- the Playwright widget fixture has the wrong shape.

## 7. Phases

| #   | Phase                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Repo     | Exit criteria                                                                              |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------ |
| 0   | **Spike and harnesses.** Signal Forms with `applyEach` on 3 real forms (repeatable section, linked dropdown, rules). Runtime parity harness on the current `FormModel` and rules engine. Designer golden harness on `FormParserHelper`.                                                                                                                                                                                                                                                       | ADF, HFA | Approach confirmed; both harnesses run against the current code                            |
| 1   | **Contract adapter and `FormDefinition`** (read, write, submission)                                                                                                                                                                                                                                                                                                                                                                                                                           | ADF      | Corpus round-trips; payload matches                                                        |
| 2   | **State, expressions, schema** (visibility, validation, `${}`, formula interface)                                                                                                                                                                                                                                                                                                                                                                                                             | ADF      | Corpus matches values, validity and visibility                                             |
| 3   | **Rules runtime** (triggers, predicates, core actions, cascade) plus HFA action pack                                                                                                                                                                                                                                                                                                                                                                                                          | ADF, HFA | `shared-form-rules` behaviour suite passes on the new runtime                              |
| 4   | **Widget definitions and registry; renderer and core widgets**                                                                                                                                                                                                                                                                                                                                                                                                                                | ADF      | Visual parity, same automation ids                                                         |
| 5   | **Cloud host and cloud widgets; `hxp-*` widgets as definitions**                                                                                                                                                                                                                                                                                                                                                                                                                              | ADF, HFA | Cloud scenarios pass; no unsupported types for HFA forms                                   |
| 5a  | **Legacy spec audit**, once every widget is translated: every test of the old form and widget specs (`lib/core/src/lib/form`: 43 specs, about 1,240 tests; `lib/process-services-cloud/src/lib/form`: 30 specs, about 630 tests) is classified as covered (a new test asserts it), intentional difference (section 11), not applicable (an implementation detail of the old engine), or gap. Gaps are implemented or listed as decisions, and the classification is kept in a coverage matrix | ADF      | No unclassified legacy test; every gap closed or decided                                   |
| 6   | **Runtime adoption in HFA, screen by screen** behind flags (order in section 8)                                                                                                                                                                                                                                                                                                                                                                                                               | HFA      | Each screen passes its e2e tests in both flag states                                       |
| 7   | **Designer** (store and commands, canvas, palette and properties from definitions, rules and visibility editors, preview)                                                                                                                                                                                                                                                                                                                                                                     | HFA      | Designer golden tests and Studio form e2e pass                                             |
| 8   | **Deprecation** of `adf-cloud-form` / `adf-form-renderer` for cloud use, the old tokens and the old designer                                                                                                                                                                                                                                                                                                                                                                                  | both     | All screens migrated                                                                       |
| 9   | **Custom widgets:** definition source for project widgets; then the form-widget editor redesign (declarative safe widgets, own properties, preview through the existing Studio form preview)                                                                                                                                                                                                                                                                                                  | ADF, HFA | A widget authored in Studio renders in the preview and in Workspace without a custom build |

Phase 5a runs after phase 5 and before HFA adoption, so adoption starts from a known feature set. Phases 4–5 go widget by widget, and the fallback (section 3) keeps partially supported forms working. Phase 7 can
start once phases 1–4 are done, in parallel with phases 5–6.

## 8. HFA adoption order

Runtime render points, simplest first:

1. AI assistant read-only preview (`adf-form-renderer`)
2. Studio formKey preview (read-only)
3. Designer preview tab
4. Public form (own definition loading, restricted rules)
5. IDP field verification (event-heavy; uses the legacy event bridge until it moves to the instance outputs)
6. Task details (`adf-cloud-user-task`) and start process (`adf-cloud-start-process`): display modes, outcome rules,
   uploads, process-finish rules

The designer switches as a whole behind its own flag, after the runtime it previews is on the new engine. The flags
follow HFA's existing pattern: a token carrying the flag keys for each app, read with `isOn$`.

## 9. Risks

| Risk                                                                                | Mitigation                                                                                                                |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Behaviour drift (validation order, read-only validation, date formats, rule quirks) | Parity corpus and golden tests in CI against both implementations                                                         |
| Designer JSON drift breaks the backend or other apps                                | Golden tests replaying edits through `FormParserHelper`; JSON schema validation in CI                                     |
| Rule cascade order changes in the rewrite                                           | Depth-first dispatcher matching today's order; the `shared-form-rules` suite (about 550 tests) as the acceptance baseline |
| Event-heavy consumers rely on global subjects                                       | Opt-in legacy event bridge; those screens migrate last                                                                    |
| Scope (runtime plus designer, about 40k lines on the designer side)                 | Fallback per form; the designer starts after the core is done; phases deliver independently                               |
| E2e page objects tied to the current DOM                                            | Keep automation ids; update the two page-object sets once per migrated area                                               |
| mathjs as a core dependency                                                         | Formula engine behind an interface, shipped as an optional provider                                                       |
| Consumers on Angular 20.3                                                           | Only the new secondary entry points need Angular 21 or later                                                              |

## 10. Future: plugins with module federation

A proof of concept is planned to move ADF and HFA to module federation, so plugins can be installed at runtime. This
design avoids anything that would block it.

- **Registries, not only providers.** Widgets, rule actions and rule triggers can be registered at runtime (6.6), so
  a remote plugin can contribute them after startup.
- **Metadata separate from code.** A widget definition's designer metadata (palette, properties, defaults) is plain
  data, and its runtime component is always loaded lazily (`runtime: () => import(...)`). A plugin manifest can list
  what it contributes before any code loads.
- **Small, versioned contracts.** `FormWidgetDefinition`, `FormValueControl`-based widgets, rule action and trigger
  definitions and `FormCommands` are the whole plugin surface. They are versioned, so the host can check
  compatibility.
- **Shared singletons.** `@alfresco/adf-core/signal-form` holds the registries and must be a shared singleton in the
  federation configuration, together with Angular.
- **No global mutable state** in the engine. Every form is self-contained, so plugins can't interfere with each
  other's forms.

## 10a. Phase 1 status

The spike is now the `@alfresco/adf-core/signal-form` entry point (`lib/core/signal-form`):

| Folder         | Content                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `definition/`  | the model (`FormDefinition`, `FieldDefinition`, …, `FormFieldType`), the JSON input shapes, `readFormDefinition` (nested or flattened JSON in, never modified), initial values and options                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `expressions/` | visibility conditions (no `Function()`), the value a condition reads, form and process variables                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `validation/`  | the built-in validators per field type, in today's order                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `submission/`  | the submitted values, in today's payload shape                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `outcomes/`    | the host rules for showing and enabling outcomes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `state/`       | `SignalForm`: the values signal, the Signal Forms tree (`applyEach` with `hidden` and `validate`), rule overrides, runtime variables, derived visibility, read-only state, validity and submission values, and the commands for values, rows and rules                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `parity/`      | the harness: the current-engine driver, the intentional differences, the `SignalForm` adapter, and the parity spec (not exported)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `widgets/`     | `FormWidgetDefinition` (initial value, submitted value and validators per field type, and the lazily loaded component), the built-in definitions for every current type, and `FormWidgetRegistry` (built-ins, then `provideFormWidgets(...)`, then runtime `register()`; registered / announced / unknown states; a signal, so forms react to later registrations)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `ui/`          | `adf-signal-form` (the host: title, falling back to the definition's `name`; validation icon; the form `theme`; outcome buttons shown and enabled by the outcome rules, with `showSaveButton`/`showCompleteButton` and `disableSaveButton`/`disableCompleteButton`; a cancellable `executeOutcome` event carrying the submission values, leaving save and complete to the host that knows the backend; previous and next tab buttons when the form sets `showBottomTabNavButtons` and more than one tab is visible), `adf-signal-form-renderer` (renders the layout tree: tabs (visible ones only, the selected one a two-way `selectedTabIndex`, with the invalid-tab marker behind the `tabErrorIndicators` feature), containers, groups, sections and their columns, and repeatable sections with row labels, add-row up to the maximum, and row removal confirmed through ADF's dialog; row inputs get unique ids `<id>-Row<index>`), `adf-signal-form-field` (resolves the widget through `fieldWidget`, loads its component lazily, follows the registry, and shows the loading, custom-widget, unsupported and load-failed states), `SignalWidgetFieldDirective` (the widget contract, a host directive every widget composes instead of extending a base class: the `form`, `field`, `definition`, `elementId` and `row` inputs, and the read-only state, required state, input id, left labels, first error once touched and the error state matcher derived from them, using ADF's existing messages), and the text (also for `string` and display value), multi-line, integer, decimal, amount, checkbox, radio, dropdown, date, datetime, hyperlink, read-only text and JSON widgets, and the input controls behind date, datetime, amount and masked text |

Status on `develop`. The table above describes the whole design. The code merged so far is the engine (`definition/`, `expressions/`, `validation/`, `submission/`, `outcomes/`, `state/`, `field-types/`, `parity/`) and, in `ui/`, the controls and the widgets for text, multi-line text, integer, decimal, amount, checkbox, dropdown, radio buttons, date, datetime, hyperlink and read-only text. Not merged yet: the host (`adf-signal-form`), the renderer, the field outlet, layout and the form `theme`, which are on earlier branches that still have to be split into pull requests, and the JSON and button widgets. Field types without a component (upload, people, functional-group, display-external-property, file-viewer, properties-viewer, base-viewer, display-rich-text, data-table, json and button) are read and validated by the engine but render nothing yet.

The engine reads every per-type behaviour from the widget definitions; nothing in it switches on field types. The
parity suite (31 tests) and the registry spec (5 tests, including a field type defined outside ADF and one
registered after the form exists) run on it. Not done yet: the button widget (it only emits a DOM event for rules, so
it comes with the field event stream of the rules runtime), outcomes requested by a field (with
`FormOutcomeNotFoundError`), the base viewer and the cloud widgets, parity cases for dynamic date ranges, and the cloud option sources.

Display widgets. A read-only field (hyperlink, display value, read-only text) showing a process field (`params.field`)
takes that field's process variable as its value, as today; the reader does it, for every read-only type. Read-only
text expressions (`${field.<id>}`, `${variable.<name>}`) are resolved by a pure function over the form's signals
(`SignalForm.resolveText`), so the text follows the values it uses without today's rules-event subscription and
300 ms debounce. They are always resolved; showing typed values by name is the `typedValueFormatting` feature.
Typed values are formatted by the field type's `displayValue` in its widget definition (options, people and groups
built in), so a cloud or custom widget brings its own formatter.

Widgets render declaratively: every widget binds `[formField]`. Where the text shown isn't the value itself (a
datepicker, a datepicker plus timepicker, an input mask, a locale-formatted amount), the widget binds `[formField]` to
an input control (`adf-signal-date-input`, `adf-signal-date-time-input`, `adf-signal-masked-text-input`,
`adf-signal-amount-input`): a Signal Forms custom control (`FormValueControl`) around
the Material input. The shared inputs of every control (`inputId`, `label`, `labelAutomationId`, `placeholder`, `tooltip`, `error`, `disabled`, `readonly`, `required`) are declared once, in `SignalFieldInputsDirective`, which each control composes as a host directive; `touched` and `value` stay on the control, because Signal Forms only picks them up from the component itself. `[formField]` keeps the control's value, touched, disabled, read-only and required state in sync;
the widget only gives the label and the error to show. A control never reads the field, only its own inputs, so
nothing reads a removed repeatable row while its views are torn down. Its one after-render effect refreshes Material's
error state, which `MatInput` only does by itself with an `NgControl`. The controls are exported for custom widgets. The widgets follow the same rule: none extends a base class. Each declares `SIGNAL_WIDGET_FIELD_HOST_DIRECTIVE` and reads the shared state through `injectSignalWidgetField<TValue>()`, so every widget takes the same inputs and derives the read-only, required, input id, error and error state matcher the same way. A shared widget frame (one wrapper component projecting each widget's control) was considered and left out: it would fit only about half of the widgets and would need inputs for the legacy ids and classes, so it saves little.

Repeatable section rows are tracked by a stable key (`SignalForm.rowKeys`), so removing a row removes only that
row's views.

Read-only fields use Signal Forms' own `readonly()` state, so `[formField]` applies the native attribute. Angular
rejects any other `readonly` binding on an element with `[formField]`, which keeps a single source for it. Material's
`ControlValueAccessor` controls (select, checkbox, radio group) only take `disabled` through the bridge, so read-only
fields are also `disabled()`; like read-only, disabled fields skip validation.

Signal Forms stamps an identity symbol on objects inside arrays (for example the options of a multiple dropdown).
Initial values are cloned from the definition, the dropdown renders copies of its options, and submissions drop
symbol keys, so neither the definition nor the payload carries them.

## 11. Phase 0 findings

Code: the harness in `lib/core/signal-form/src/lib/parity` (not exported); since phase 1 it runs on `SignalForm`. The
parity spec runs 21 corpus cases plus 10 targeted tests against the current engine, and all pass.

**Covered so far:**

- every cloud field type:
    - text, multi-line, integer, amount, decimal, boolean;
    - dropdown (empty option, multiple selection), radio buttons;
    - date and datetime (static ranges);
    - people, group, upload;
    - rich text, data table, JSON, button, external property, file and properties viewers;
    - the display types that write no value;
- every built-in validator, in today's order;
- visibility conditions in both JSON shapes (`leftFormFieldId` / `rightFormFieldId` and `leftType` / `leftValue`),
  chained with `and`, `or`, `and-not` and `or-not`, including `_LABEL` references and option, checkbox and date
  values;
- form variables and process variables, plain and with the `variables.` prefix;
- repeatable sections (rows added up to the maximum, removed, values per row);
- sections with their own conditions;
- tabs with conditions;
- read-only forms and read-only fields;
- outcomes: the default ones, custom ones with `skipValidation` and visibility conditions, the selected outcome of a
  read-only form, and the host's `showSaveButton` / `showCompleteButton`.
- the commands rules use to change a form: `changeFieldVisibility` (including whole sections), `changeFieldDisabled`,
  `changeFieldRequired`, `changeFieldValue` and `changeVariableValue` (by name or id, over process variables). In
  the new engine they are overrides held in signals, read by visibility, read-only state, validation and conditions.

Each type has one module for its initial value, payload value and condition value (`definition/field-initial-values.ts`,
`submission/submission-values.ts`, `expressions/condition-values.ts`), and one validator list
(`validation/field-validation.ts`). These are the seeds of each widget definition's `value` and `validation`
parts. Date handling reuses ADF's `DateFnsUtils`.

**What the corpus confirmed about today's engine:**

1. **Fields start at `null`.** A field without a value starts as `null`, never `undefined`. This matters because
   Signal Forms creates no field for an `undefined` key, so `null` is the right internal representation.
2. **Visibility reads the payload, and reads validity.** Conditions use the submitted values (`form.values`), and a
   referenced field that is invalid counts as having no value. Conditions can therefore depend on another field's
   validity, and cyclic conditions need explicit handling.
3. **Chains follow JavaScript precedence.** `and` binds tighter than `or`; the chain is not evaluated left to right.
4. **Literal right values are parsed as `'yyyy-mm-dd'` dates.** In date-fns `mm` means minutes, so this is likely a
   latent bug. It is fixed as an intentional difference (see below).
5. **The hidden-parent check is opt-in.** Without `enableParentVisibilityCheck` /
   `checkParentVisibilityForValidation`, a field inside a hidden section or group is not shown but is still
   validated, and can block the form.
6. **Tab quirks:**
    - A tab's visibility enters a field's own visibility only when the field sits directly in the tab's root
      `container`, not inside nested sections or groups.
    - Fields in a hidden tab never block the form, whatever the parent check says. So a field can be invalid while
      the form is valid.
    - The new engine therefore computes form validity explicitly, not only from Signal Forms' aggregate.
7. **Tabs are only read from the top level of the JSON.** `FormModel` reads `json.tabs` only, while fields and
   variables also fall back to `formDefinition`. The cloud flow flattens the representation first, so the contract
   adapter must accept both the flattened and the nested shape.
8. **Integer payload values.** An empty integer is submitted as `parseInt` of `null`, which is `NaN` and becomes
   `null` once serialised. Payload parity is compared after a JSON round trip, which is what the backend receives.

9. **Outcomes.**
    - A form gets `$save`, plus either its custom outcomes or, when it has none, `$complete` and `$startProcess`.
    - Showing and enabling outcomes is the host's job: complete only with `showCompleteButton`, start-process never,
      save with `showSaveButton`, and only the selected outcome in a read-only form.
    - Every outcome except save needs a valid form unless it has `skipValidation`, and none is enabled in a read-only
      form.
    - The new host, `adf-cloud-signal-form`, keeps these rules.
10. **Read-only fields are validated today.** An empty required read-only field blocks the outcomes that need a
    valid form. The new engine doesn't validate them (decision in section 3, intentional difference).
11. **Rule commands.**
    - A rule's visibility replaces the authored condition for the life of the form: a later change that meets the
      condition doesn't bring the field back.
    - `changeFieldDisabled(false)` can enable a field the JSON marks read-only.
    - A variable set by a rule takes precedence over process variables.
    - The new engine keeps these semantics as overrides and never rewrites the authored condition.
12. **The current engine changes the definition it's given.** `FormModel` keeps the definition's variable objects
    without copying them, and `changeVariableValue` writes `value` and `runtimeSet` into them. Re-parsing the same
    definition object (as a data refresh does) therefore keeps values set by earlier rules. The new engine never
    modifies its input, and the harness gives the current engine its own copy.
13. **Rule triggers come from widgets and hosts.** Events like `fieldValueChanged`, and the DOM events, are emitted
    by widgets and the renderer, not by the model, so the trigger stream is tested with the renderer (phase 4). The
    rules themselves (JSON triggers, conditions, actions) live in HFA and are compared through golden files once HFA
    is back in scope.
14. **Field type quirks:**
    - A radio value given by option name resolves to the option id.
    - A dropdown's empty option (`hasEmptyValue`, `{ id: 'empty' }`) submits `null`.
    - A required people or group field with an empty list passes `required`.
    - `today` in a date field resolves to the current date when the form loads.
    - Display types (`hyperlink`, `readonly`, `readonly-text`, `group`) write nothing to the payload.
    - `display-external-property`, `file-viewer` and `properties-viewer` take part in `required`.

**Intentional differences.** The harness lists them in `parity/intentional-differences.ts`. Each entry applies the
fix to the current engine, and has a scenario proving the fix changes today's result and that the new engine matches
the fixed result. The corpus compares against the current engine with every listed fix applied, and everything else
must still match. Registered so far: hidden fields not validated, empty people list, condition dates, unmatched
dropdown value. The date widget fixes are not registered yet.

| Difference                                                                                                                                                                                                                                                                                                                                  | Group                    |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| Hidden fields (own condition, parent, tab) are never validated                                                                                                                                                                                                                                                                              | Decision (hidden fields) |
| A required people or group field with an empty list is invalid                                                                                                                                                                                                                                                                              | Widget fix               |
| Date parse errors, ranges and dynamic ranges handled by the date widgets                                                                                                                                                                                                                                                                    | Widget fix               |
| An empty integer submits `NaN`, as today (`parseInt('')`); the same JSON as `null` once serialised                                                                                                                                                                                                                                          | Widget fix               |
| Literal dates in conditions parsed as `yyyy-MM-dd` instead of `yyyy-mm-dd`. The wrong token round-trips every valid date unchanged, so only impossible dates (`2024-13-01`, or `2024-02-30` depending on the current month) are affected                                                                                                    | Bug fix                  |
| Tabs read from both the flattened and the nested definition shape                                                                                                                                                                                                                                                                           | Bug fix                  |
| A dropdown value matching no option no longer leaves the previous value in the payload                                                                                                                                                                                                                                                      | Bug fix                  |
| A Studio custom widget without an implementation is validated and submitted as its value type (today: "Unknown type", no validation)                                                                                                                                                                                                        | Decision                 |
| A `string` field, rendered with the text widget, is validated as a text field (today no validator supports `string`, so a required one never blocks the form)                                                                                                                                                                               | Widget fix               |
| Read-only text expressions are always resolved (today only with `ADF_DISPLAY_TEXT_SETTINGS.enableExpressionEvaluation`, which every HFA host sets)                                                                                                                                                                                          | Decision                 |
| A field's own `customValidationMessage` is shown when its pattern fails (today only with `ADF_CUSTOM_MESSAGE`, which every HFA host sets)                                                                                                                                                                                                   | Decision                 |
| The tab buttons follow the form's `showBottomTabNavButtons` alone (today also `ADF_FORM_TAB_NAV_ENABLED`, which every HFA host sets)                                                                                                                                                                                                        | Decision                 |
| A read-only amount shows its placeholder (today only with `ADF_AMOUNT_SETTINGS.showReadonlyPlaceholder`, which HFA always sets)                                                                                                                                                                                                             | Decision                 |
| Every saved repeatable section row is shown, even beyond the section maximum (today the extra rows are hidden but still submitted)                                                                                                                                                                                                          | Decision                 |
| Saved repeatable section rows are read like field values, so an untouched saved date is submitted as an ISO date (today the saved string is submitted as it was)                                                                                                                                                                            | Widget fix               |
| Saved form values given by the host also restore repeatable section rows (today they don't rebuild the rows)                                                                                                                                                                                                                                | Decision                 |
| The form's `leftLabels` puts the label left of every input widget: text, masked text, integer, decimal, amount, date, datetime, multi-line text and dropdown (today only text, number, decimal, amount and datetime; date, multi-line and dropdown keep the label inside), as a real `<label for>` (the dropdown through `aria-labelledby`) | Widget fix               |
| A repeatable section read-only by its definition makes its row fields read-only (today only a rule making it read-only does; the definition only disables its row buttons)                                                                                                                                                                  | Bug fix                  |
| A group starts collapsed only when it can be expanded (today `collapseByDefault` without `allowCollapse` hides its content with no way to open it)                                                                                                                                                                                          | Bug fix                  |
| Collapsible groups use the disclosure pattern: a real toggle button with `aria-expanded` and `aria-controls`, named when the header is hidden (today an unnamed icon button and a `span` with `role="button"`)                                                                                                                              | Widget fix               |
| No `validateFormField` veto: a subscriber can't reject a field or skip its validation from outside (nothing in ADF uses it; validation comes from the field types and `SignalFormOptions.validators`)                                                                                                                                       | Decision                 |
| A read-only field is never validated, so it never blocks the form (Signal Forms semantics; today an empty required read-only field blocks it)                                                                                                                                                                                               | Decision                 |

**Next corpus steps:**

- dynamic date ranges, REST and variable options, linked dropdowns (cloud widgets with services);
- form rules (with HFA's rules engine);
- the designer golden harness in HFA.

## 12. Open questions

1. The rules version key in `formDefinition.metadata`: name and backend schema support.
2. Which opt-in rule improvements go into the first version.
3. The minimal input and output API of `adf-cloud-signal-form`, agreed with its consumers.
4. When ADF and HFA move to Angular 22, and which parts to refine then.
5. The scope and timing of the card-view review (separate topic).
6. Whether hidden fields stop being submitted. It would make validation and submission consistent, since we know at
   submit time what was hidden, but it changes the payload contract. Forms commonly use hidden fields to carry data
   to the process (prefilled from process variables or defaults, set by rules or expressions, ids the user should
   not see), and dropping them would silently leave process variables unset. To be decided in a separate activity
   after an impact evaluation:
    - how many existing form definitions have fields that can be hidden (own condition, parent, tab) and that hold
      a value at submit time: a default, a process variable, or a rule or expression writing to them;
    - which of those fields are mapped to process variables in the process definitions that use the forms;
    - how the backend treats a missing key versus `null` in the submitted values.

    Until then, hidden fields' values are still submitted, as today.

7. Confirm with the backend that nothing relies on read-only fields being validated. The new engine doesn't
8. ~~Where the cloud part lives.~~ Decided: `process-services-cloud` now lives in `hxp-frontend-apps`, so `adf-cloud-signal-form`, the cloud widgets, and the cloud half of the phase 5a audit are built there, on top of `@alfresco/adf-core/signal-form`. The core part is completed in ADF first and consumed in HFA through a new `@alfresco/adf-core` package version.
   validate them (Signal Forms semantics), while today an empty required read-only field blocks the form. Values
   the backend provides read-only (options or data from an API call) are the case to check.

## 13. Commits on the branch

Kept so the work can be ported (for example cherry-picked into `hxp-frontend-apps` if the cloud library moves
there). Branch `improvement/AAE-53844-adding-signal-form`. All signal-form work so far is in `lib/core/signal-form`
and this document; nothing touches `process-services-cloud`.

| Commit       | Content                                                                                                                                                                                                                                                                                                                                                                                                         | Port notes                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `269f86e5b1` | Phase 0: parity harness (current-engine driver, intentional differences) and the spike engine with its spec                                                                                                                                                                                                                                                                                                     | Core only                                                                                                          |
| `63cacb3e76` | Phase 1 engine: definition model and reader, initial values, expressions, validation, submission, outcome rules, `SignalForm`, secondary entry point `@alfresco/adf-core/signal-form`; spike removed                                                                                                                                                                                                            | Also contains `docs/mat-selectors-migration-progress.md`, which is not signal-form work: leave it out when porting |
| `04d541113f` | Widget definitions and registry, `fieldWidget` (custom widgets by value type), renderer (tabs, containers, repeatable sections), field outlet, widget base, the text, multi-line, integer, decimal, amount, checkbox, radio, dropdown, date and datetime widgets, engine spec for identity symbols, i18n keys                                                                                                   | Core only; adds `FORM.SIGNAL_FORM.*` keys to `lib/core/src/lib/i18n/en.json`                                       |
| `c546db45ff` | Form host (`adf-signal-form`, renderer renamed `adf-signal-form-renderer`), definition `name` and `theme`; display widgets (hyperlink, read-only text, JSON, display value, `string`), `params.field` values, display formatters and text expressions; tab navigation buttons and invalid-tab marker; fields of a repeatable section get its tab (they were validated on a hidden tab); shared spec helpers     | Core only; still reads the old tokens (`inject-setting.ts`), replaced by the next change                           |
| `7c0f8b3b34` | Settings moved from widget tokens to form features and field metadata; custom pattern messages; locale amounts; audit fixes (row-scoped conditions, saved values and rows, datetime `now` and ISO, decimal rounding, empty sections omitted, input masks, stable row keys); date and limit messages; required marker; date, datetime, amount and masked text widgets moved to `FormValueControl` input controls | Core only                                                                                                          |
| uncommitted  | This document and `docs/signal-form-audit/` (never committed so far)                                                                                                                                                                                                                                                                                                                                            | Docs only                                                                                                          |
