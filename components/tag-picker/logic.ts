import { TagType } from '../tag/style';

export type GroupMode = 'single' | 'multiple';

export const DEFAULT_MAX = 5;
export const SEARCH_DEBOUNCE_MS = 200;
export const COLLAPSE_ROWS = 2;

export interface PickerOption {
  value: string;
  label: string;
  /** Number of matched resources; 0 means the option is disabled. Omitted = unlimited/unknown. */
  count?: number;
}

export interface PickerGroup {
  key: string;
  title: string;
  options: PickerOption[];
  /** Preferred explicit field; falls back to the boolean below, then to single. */
  mode?: GroupMode;
  multiple?: boolean;
  max?: number;
  type?: TagType;
}

export interface NormalizedOption {
  value: string;
  label: string;
  /** -1 means the caller did not supply a count. */
  count: number;
  disabled: boolean;
}

export interface NormalizedGroup {
  key: string;
  title: string;
  mode: GroupMode;
  max: number;
  type: TagType;
  options: NormalizedOption[];
}

export type SelectionValue = Record<string, string[] | string | null | undefined>;
export type SelectionMap = Record<string, string[]>;

export interface ViewOption extends NormalizedOption {
  selected: boolean;
}

export interface ViewGroup {
  key: string;
  title: string;
  mode: GroupMode;
  max: number;
  type: TagType;
  options: ViewOption[];
  selectedCount: number;
  isEmpty: boolean;
  rows?: number;
  overflow: boolean;
  clampHeight: number;
  collapsed?: boolean;
}

export type ToggleEffectType = 'selected' | 'unselected' | 'blocked' | 'limit';

export interface ToggleEffect {
  type: ToggleEffectType;
  message?: string;
  reason?: string;
}

export interface ToggleResult {
  selected: SelectionMap;
  effect: ToggleEffect;
  changed: boolean;
}

export interface RowMetrics {
  rows: number;
  overflow: boolean;
  clampHeight: number;
}

const TAG_TYPE_SET = ['industry', 'resource', 'status'];

function toCount(raw: unknown): number {
  return typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 ? Math.floor(raw) : -1;
}

function positiveMax(raw: unknown): number {
  return typeof raw === 'number' && Number.isFinite(raw) && raw >= 1 ? Math.floor(raw) : DEFAULT_MAX;
}

export function limitMessage(max: number): string {
  return '最多选择 ' + max + ' 个';
}

/** Normalises caller supplied groups: defaults mode/max/type, drops malformed entries, keeps first key on duplicates. */
export function normalizeGroups(groups?: PickerGroup[] | null): NormalizedGroup[] {
  if (!Array.isArray(groups)) return [];
  const seen: Record<string, boolean> = {};
  const result: NormalizedGroup[] = [];
  groups.forEach((group) => {
    if (!group || typeof group.key !== 'string' || !group.key) return;
    if (seen[group.key]) return;
    seen[group.key] = true;
    const mode: GroupMode = group.mode === 'multiple' || (group.mode !== 'single' && group.multiple === true) ? 'multiple' : 'single';
    const max = mode === 'single' ? 1 : positiveMax(group.max);
    const type: TagType = TAG_TYPE_SET.indexOf(group.type as string) >= 0 ? (group.type as TagType) : 'industry';
    const options: NormalizedOption[] = (Array.isArray(group.options) ? group.options : [])
      .filter((option) => !!option && typeof option.value === 'string' && option.value !== '')
      .map((option) => {
        const count = toCount(option.count);
        return {
          value: option.value,
          label: typeof option.label === 'string' && option.label ? option.label : option.value,
          count,
          disabled: count === 0,
        };
      });
    result.push({ key: group.key, title: group.title || group.key, mode, max, type, options });
  });
  return result;
}

function knownValues(group: NormalizedGroup): Record<string, boolean> {
  const map: Record<string, boolean> = {};
  group.options.forEach((option) => {
    map[option.value] = true;
  });
  return map;
}

/** Keeps only values that still exist, are selectable (count !== 0) and fit the group limit. */
export function clampSelection(selected: SelectionMap | undefined, groups: NormalizedGroup[]): SelectionMap {
  const source = selected || {};
  const result: SelectionMap = {};
  groups.forEach((group) => {
    const known = knownValues(group);
    const raw = Array.isArray(source[group.key]) ? source[group.key] : [];
    const values: string[] = [];
    raw.forEach((value) => {
      if (typeof value !== 'string' || !known[value]) return;
      if (values.indexOf(value) >= 0) return;
      const option = group.options.filter((item) => item.value === value)[0];
      if (!option || option.disabled) return;
      values.push(value);
    });
    result[group.key] = group.mode === 'single' ? values.slice(0, 1) : values.slice(0, group.max);
  });
  return result;
}

/** Turns the component `value` property into the internal selection map for echo/回显. */
export function selectionFromValue(value: SelectionValue | undefined | null, groups: NormalizedGroup[]): SelectionMap {
  const raw: SelectionMap = {};
  groups.forEach((group) => {
    const item = value ? value[group.key] : undefined;
    if (Array.isArray(item)) {
      raw[group.key] = item.map((entry) => String(entry));
    } else if (typeof item === 'string' && item) {
      raw[group.key] = [item];
    } else {
      raw[group.key] = [];
    }
  });
  return clampSelection(raw, groups);
}

/** label contains, case insensitive, keyword trimmed. */
export function filterOptions(options: NormalizedOption[], keyword: string): NormalizedOption[] {
  const needle = (keyword || '').trim().toLowerCase();
  if (!needle) return options;
  return options.filter((option) => option.label.toLowerCase().indexOf(needle) >= 0);
}

export function buildViewGroups(groups: NormalizedGroup[], selected: SelectionMap, keyword: string): ViewGroup[] {
  const needle = (keyword || '').trim();
  return groups.map((group) => {
    const picked = Array.isArray(selected[group.key]) ? selected[group.key] : [];
    const options = filterOptions(group.options, needle).map((option) => ({
      value: option.value,
      label: option.label,
      count: option.count,
      disabled: option.disabled,
      selected: picked.indexOf(option.value) >= 0,
    }));
    return {
      key: group.key,
      title: group.title,
      mode: group.mode,
      max: group.max,
      type: group.type,
      options,
      selectedCount: picked.length,
      isEmpty: !!needle && options.length === 0,
      overflow: false,
      clampHeight: 0,
    };
  });
}

/** Pure reducer behind a tap on one option. count=0 blocks before any state change (AC2). */
export function toggleOption(
  state: { groups: NormalizedGroup[]; selected: SelectionMap },
  groupKey: string,
  optionValue: string
): ToggleResult {
  const groups = state.groups;
  const selected = state.selected;
  const group = groups.filter((item) => item.key === groupKey)[0];
  if (!group) {
    return { selected, effect: { type: 'blocked', reason: 'unknown-group' }, changed: false };
  }
  const option = group.options.filter((item) => item.value === optionValue)[0];
  if (!option) {
    return { selected, effect: { type: 'blocked', reason: 'unknown-option' }, changed: false };
  }
  if (option.disabled) {
    return { selected, effect: { type: 'blocked', reason: 'count-zero' }, changed: false };
  }
  const current = Array.isArray(selected[groupKey]) ? selected[groupKey].slice() : [];
  const index = current.indexOf(optionValue);
  if (group.mode === 'single') {
    if (index >= 0) {
      return { selected, effect: { type: 'selected' }, changed: false };
    }
    const next: SelectionMap = {};
    Object.keys(selected).forEach((key) => { next[key] = selected[key].slice(); });
    next[groupKey] = [optionValue];
    return { selected: next, effect: { type: 'selected' }, changed: true };
  }
  if (index >= 0) {
    const next: SelectionMap = {};
    Object.keys(selected).forEach((key) => { next[key] = selected[key].slice(); });
    next[groupKey] = current.filter((item) => item !== optionValue);
    return { selected: next, effect: { type: 'unselected' }, changed: true };
  }
  if (current.length >= group.max) {
    return { selected, effect: { type: 'limit', message: limitMessage(group.max) }, changed: false };
  }
  const next: SelectionMap = {};
  Object.keys(selected).forEach((key) => { next[key] = selected[key].slice(); });
  next[groupKey] = current.concat(optionValue);
  return { selected: next, effect: { type: 'selected' }, changed: true };
}

/** Reset clears every group but keeps the group keys in the payload for a stable shape. */
export function resetSelection(groups: NormalizedGroup[]): SelectionMap {
  const next: SelectionMap = {};
  groups.forEach((group) => { next[group.key] = []; });
  return next;
}

export interface PanelState {
  selected: SelectionMap;
  keyword: string;
  expanded: Record<string, boolean>;
}

/** Full reset used by the 重置 button: clears selection, search keyword and every expand state. */
export function resetPanel(groups: NormalizedGroup[]): PanelState {
  return { selected: resetSelection(groups), keyword: '', expanded: {} };
}

export function buildConfirmValue(groups: NormalizedGroup[], selected: SelectionMap): Record<string, string[]> {
  const payload: Record<string, string[]> = {};
  groups.forEach((group) => {
    const values = Array.isArray(selected[group.key]) ? selected[group.key] : [];
    payload[group.key] = values.slice();
  });
  return payload;
}

export function totalSelected(groups: NormalizedGroup[], selected: SelectionMap): number {
  let total = 0;
  groups.forEach((group) => {
    const values = Array.isArray(selected[group.key]) ? selected[group.key] : [];
    total += values.length;
  });
  return total;
}

export interface MeasuredItem {
  key: string;
  top: number;
}

/**
 * Applies measured option rects to rendered groups: computes rows, the clip height and the
 * collapsed flag. Pure — the component only supplies what createSelectorQuery returned, so the
 * folding branch is unit-testable without the WeChat runtime.
 */
export function foldViewGroups(
  viewGroups: ViewGroup[],
  measured: MeasuredItem[],
  collapseRows: number = COLLAPSE_ROWS,
  expanded: Record<string, boolean> = {}
): ViewGroup[] {
  const topsByGroup: Record<string, number[]> = {};
  (Array.isArray(measured) ? measured : []).forEach((item) => {
    if (!item || !item.key) return;
    const list = topsByGroup[item.key] || (topsByGroup[item.key] = []);
    list.push(item.top);
  });
  return (viewGroups || []).map((group) => {
    const metrics = computeRowMetrics(topsByGroup[group.key] || [], collapseRows);
    const isExpanded = !!expanded[group.key];
    return {
      ...group,
      rows: metrics.rows,
      overflow: metrics.overflow,
      clampHeight: metrics.clampHeight,
      collapsed: metrics.overflow && !isExpanded,
    };
  });
}

/** Collapses rect tops into row count and the pixel height that clips after `collapseRows` rows. */
export function computeRowMetrics(tops: number[], collapseRows: number = COLLAPSE_ROWS): RowMetrics {
  const clean = (Array.isArray(tops) ? tops : [])
    .filter((top) => typeof top === 'number' && Number.isFinite(top))
    .slice()
    .sort((a, b) => a - b);
  if (!clean.length) return { rows: 0, overflow: false, clampHeight: 0 };
  const unique: number[] = [];
  clean.forEach((top) => {
    if (!unique.length || Math.abs(top - unique[unique.length - 1]) > 1) unique.push(top);
  });
  const rows = unique.length;
  const overflow = rows > collapseRows;
  const clampHeight = overflow ? Math.round(unique[collapseRows] - unique[0]) : 0;
  return { rows, overflow, clampHeight };
}

export interface Debouncer {
  schedule(...args: any[]): void;
  cancel(): void;
  flush(): void;
  readonly pending: boolean;
}

/** Small timer helper the search box uses; 200ms by default (SEARCH_DEBOUNCE_MS). */
export function createDebouncer(fn: (...args: any[]) => void, wait: number = SEARCH_DEBOUNCE_MS): Debouncer {
  let timer: any = null;
  let lastArgs: any[] | null = null;
  const cancel = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };
  const run = () => {
    timer = null;
    const args = lastArgs;
    lastArgs = null;
    if (args) fn.apply(null, args);
  };
  return {
    schedule(...args: any[]) {
      lastArgs = args;
      cancel();
      timer = setTimeout(run, wait);
    },
    cancel,
    flush() {
      if (timer !== null) {
        cancel();
        run();
      }
    },
    get pending() {
      return timer !== null;
    },
  };
}
