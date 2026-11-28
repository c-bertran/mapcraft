# Quasar migration rule

Convert one file at a time; retain the model shape, validation, keyboard behavior and all displayed content. Import kit controls from `@/app/ui`; Options API components must also register them in `components`. Reference conversions: `builtin/advancement/components/interface/effect.vue` (select), `entityPlayer.vue` (nested sections and nullable flags), `biome.vue` (nullable switch and ranges), plus the converted app components and pages. Do not copy implementation blindly when the original control has different props.

## Controls and props

| Quasar | Replacement and conversion |
|---|---|
| q-btn | McButton: color/flat/outline/unelevated to variant primary/secondary/ghost/danger, dense to size 24, :disable to :disabled, icon to icon; icon-only needs aria-label; label or default slot for text. Wrap in router-link for to/href. loading remains loading. |
| q-input | McInput: v-model, label, placeholder, min/max/step, readonly, disabled; hint to help, rules/bottom-slots to explicit error. type=textarea becomes rows, monospace becomes mono, type=number already emits numbers. Append/prepend slots need adjacent controls or prefix/suffix text. |
| q-select | McSelect for fixed options: emit-value/map-options are automatic, label/placeholder/multiple retained, disable -> disabled. Values cannot be empty string; convert to null and map back where required. Use McCombobox for use-input + filter: options are filtered internally and values remain ids; remove @filter/input-debounce. For use-input/use-chips/multiple/new-value-mode=add-unique use McTags. |
| q-toggle | McSwitch, :disable -> :disabled, left-label retained; for nullable boolean use :model-value=!!value and @update:model-value to assign, preserving null until interaction. |
| q-checkbox | McCheckbox; for toggle-indeterminate map null <-> 'indeterminate' and explicitly cycle null -> true -> false -> null (see entityPlayer.vue). |
| q-slider | McSlider with min/max/step/modelValue/label; disable -> disabled. |
| q-option-group, q-radio | McSegmented for a single selection with options; McCheckbox controls for multiple, preserving option values and disabled state. |
| q-dialog, q-card, q-card-section, q-card-actions | McDialog with v-model:open, title, default and footer slots, McButton for actions; keep busy/persistent behavior by ignoring close while busy. Ordinary cards become semantic div/section with panel class; card actions are row justify-end. |
| q-expansion-item, q-list | McSection :title and slots, list -> div; nested sections remain nested. Preserve lazy initialization on opening and v-for keys. |
| q-tabs, q-tab, q-tab-panels, q-tab-panel | McTabs with tabs [{ value, label, icon }] and named slots, modelValue, close events when used. |
| q-splitter | McSplitter + McSplitterPanel and McSplitterHandle; pass sizes to panels. |
| q-banner | McCallout variant info/warn/danger, preserve role=alert. |
| q-icon | McIcon name and size; icon-only interactive controls must use a labelled McButton. |
| q-tooltip | McTooltip text (and shortcut/side if needed); attach to its trigger. |
| q-item, q-item-section, q-item-label | McRow when selecting a row; otherwise semantic div/span. Preserve role and keyboard selection. |
| q-slide-item | McRow and explicit labelled action buttons; preserve delete confirmations where they exist. |
| q-badge | span with scoped styling. |
| q-separator | hr or scoped border. |
| q-circular-progress | native progress with max and accessible label; include numeric text. |
| q-spinner-cube | McButton loading or native status text. |
| q-slide-transition | Vue Transition; keep conditional mounting semantics. |
| q-layout, q-page-container, q-page | semantic main/div layout; remove Quasar page host when no q-page remains. |

Do not replace a searchable selector with McSelect when that removes filtering, or an array editor with a single text field. McTags accepts null/string/string[] and emits a unique string[]; Enter or Add commits a value. McCombobox accepts strings/numbers or {label,value,disable} options and filters without allowing unlisted values. For registry items McItemPicker reads the actual registry and shows textures.

## Services

- Replace $q.notify / useQuasar().notify with useToast().error for failures and info only for actionable status.
- Replace $q.loading with local loading state / status bar; never hide a real operation.
- Replace $q.localStorage with browser localStorage (serialize and handle parse errors).
- Replace Quasar Dialog plugin with McDialog and explicit confirm/cancel state; preserve validation and cancellation.
- Remove imports and variables for useQuasar, and replace $q.dark with theme CSS tokens.

## Layout and styles

Utilities are in layout.css and base.css. Keep row, column, wrap, items-center, items-start, justify-center/around/evenly/between/end, no-wrap, full-width/full-height, text-center. Use flex grow instead of col, scoped CSS for fixed col-N widths. Convert q-gutter-xs/sm/md -> gap-1/2/4; q-pa-xs/sm/md -> p-1/2/4; q-p[trlb]-xs/sm/md -> p[t r l b]-1/2/4; q-ma-xs/sm/md -> m-1/2/4; q-m[trlb]-xs/sm/md/xl -> m[t r l b]-1/2/4/6. Use p-0 for no-padding. Convert align-center to items-center, inline to scoped display:inline-flex, reverse to flex-direction:row-reverse. Convert text-h*, text-body*, text-weight*, text-white/teal/grey and bg-* to component styles using theme tokens; do not rely on removed Quasar colors. Use panel for bordered flat cards, semantic headings and .ms/McIcon for material icons.

## Four disjoint interface batches

There are only 13 Vue files in components/interface in this tree (not ~55); the 3 references are above. The remaining 10 are allocated below. Other advancement components, including tab/criteria, select, type and graph, belong to T8.3b.

### T8.2a

- `app/src/builtin/advancement/components/interface/block.vue`
- `app/src/builtin/advancement/components/interface/damage.vue`
- `app/src/builtin/advancement/components/interface/distance.vue`

### T8.2b

- `app/src/builtin/advancement/components/interface/enchantement.vue`
- `app/src/builtin/advancement/components/interface/equipement.vue`
- `app/src/builtin/advancement/components/interface/fluid.vue`

### T8.2c

- `app/src/builtin/advancement/components/interface/item.vue`
- `app/src/builtin/advancement/components/interface/light.vue`

### T8.2d

- `app/src/builtin/advancement/components/interface/slot.vue`
- `app/src/builtin/advancement/components/interface/type.vue`
