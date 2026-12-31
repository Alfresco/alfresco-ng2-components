---
Title: Form renderer component
Added: v3.2.0
Status: Active
Last reviewed: 2026-12-31
---

# [Form renderer component](../../../lib/core/src/lib/form/components/form-renderer.component.ts "Defined in form-renderer.component.ts")

Renders the fields, sections and tabs of a form definition. It is used internally by the form components, such as the Form cloud component and the Form component.

## Contents

-   [Basic Usage](#basic-usage)
-   [Details](#details)
    -   [Keeping form tabs visible while scrolling](#keeping-form-tabs-visible-while-scrolling)

## Basic Usage

```html
<adf-form-renderer [formDefinition]="form" [readOnly]="false"></adf-form-renderer>
```

## Details

### Keeping form tabs visible while scrolling

A tabbed form can keep its tab header pinned to the top of the scroll container while the user scrolls through a long tab. Set `stickyTabs` in the form definition to turn it on:

```json
{
    "stickyTabs": true,
    "tabs": [ ... ],
    "fields": [ ... ]
}
```

Forms that do not set `stickyTabs` render their tabs as before. Sticky tabs are rendered with Angular Material's tab nav bar (`mat-tab-nav-bar` and `mat-tab-nav-panel`) instead of `mat-tab-group`, so styles or tests that target `mat-tab-group` internals do not apply to these forms.

#### Layout requirements

The tab header uses `position: sticky`, so it sticks to its nearest scroll container. Every element between the form and the container that actually scrolls must not be a scroll container itself: `overflow: hidden`, `auto` or `scroll` makes an element one even when it never scrolls, and the header then sticks to that element and scrolls away with it. `overflow: clip` does not create a scroll container, so it is safe. Check the containers around the form in your layout, for example a card that wraps it, and make sure only the intended container scrolls.

#### Styling

The header can be tuned with CSS variables set on any ancestor of the form:

| Variable | Default | Description |
| -------- | ------- | ----------- |
| `--adf-form-sticky-tabs-top` | `0` | Distance from the top of the scroll container, for example the height of another sticky header above the form. |
| `--adf-form-sticky-tabs-z-index` | `2` | Stacking order, so form fields scrolled under the header stay behind it. |
| `--adf-form-sticky-tabs-background-color` | `var(--mat-sys-surface)` | Background of the header, so scrolled content does not show through it. |

When the user switches tabs, the new tab slides in. The duration follows `animationDuration` from Angular Material's `MAT_TABS_CONFIG` (default `500ms`); the animation is skipped when Material animations are disabled (`MATERIAL_ANIMATIONS` or no-op animations), when the duration is `0`, and when the user prefers reduced motion.
