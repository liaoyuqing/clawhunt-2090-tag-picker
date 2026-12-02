import {
  buildConfirmValue,
  buildViewGroups,
  clampSelection,
  COLLAPSE_ROWS,
  computeRowMetrics,
  createDebouncer,
  Debouncer,
  foldViewGroups,
  normalizeGroups,
  NormalizedGroup,
  resetPanel,
  SEARCH_DEBOUNCE_MS,
  SelectionMap,
  selectionFromValue,
  toggleOption,
  totalSelected,
} from './logic';

Component({
  options: { addGlobalClass: true },
  properties: {
    groups: { type: Array, value: [] },
    value: { type: Object, value: {} },
    showSearch: { type: Boolean, value: true },
    showFooter: { type: Boolean, value: true },
    collapseRows: { type: Number, value: COLLAPSE_ROWS },
    searchPlaceholder: { type: String, value: '搜索标签' },
    confirmText: { type: String, value: '确定' },
    resetText: { type: String, value: '重置' },
    emptyText: { type: String, value: '无匹配项' },
  },

  data: {
    keyword: '',
    viewGroups: [] as any[],
    totalSelected: 0,
    expanded: {} as Record<string, boolean>,
  },

  observers: {
    groups(this: any) { this.syncProps('groups'); },
    value(this: any) { this.syncProps('value'); },
  },

  lifetimes: {
    attached(this: any) {
      this._groups = normalizeGroups(this.data.groups);
      this._selected = selectionFromValue(this.data.value, this._groups);
      this._debouncer = createDebouncer((keyword: string) => this.applyKeyword(keyword), SEARCH_DEBOUNCE_MS);
      this._ready = true;
      this.render(true);
    },
    detached(this: any) {
      if (this._debouncer) (this._debouncer as Debouncer).cancel();
    },
  },

  methods: {
    syncProps(this: any, source: string) {
      if (!this._ready) return;
      const groups: NormalizedGroup[] = normalizeGroups(this.data.groups);
      this._groups = groups;
      this._selected = source === 'value'
        ? selectionFromValue(this.data.value, groups)
        : clampSelection(this._selected as SelectionMap, groups);
      this.render(true);
    },

    render(this: any, resetExpanded?: boolean) {
      const groups: NormalizedGroup[] = this._groups;
      const selected: SelectionMap = this._selected;
      const expanded = resetExpanded ? {} : this.data.expanded;
      const viewGroups = buildViewGroups(groups, selected, this.data.keyword);
      this.setData({
        viewGroups,
        expanded,
        totalSelected: totalSelected(groups, selected),
      }, () => { this.measure(); });
    },

    /** Measures every option rect, then folds rows beyond collapseRows (2 by default). */
    measure(this: any) {
      const rows = this.data.collapseRows || COLLAPSE_ROWS;
      wx.nextTick(() => {
        const query = this.createSelectorQuery();
        query.selectAll('.tp-option').fields({ dataset: true, rect: true, size: true });
        query.exec((res: any[]) => {
          const items = (res && res[0]) || [];
          if (!items.length) return;
          const measured = items
            .map((item: any) => ({
              key: item && item.dataset ? item.dataset.group : '',
              top: item ? item.top : NaN,
            }));
          const viewGroups = foldViewGroups(this.data.viewGroups || [], measured, rows, this.data.expanded);
          this.setData({ viewGroups });
        });
      });
    },

    applyKeyword(this: any, keyword: string) {
      this.setData({ keyword }, () => { this.render(false); });
    },

    onSearchInput(this: any, e: any) {
      const raw = e && e.detail && typeof e.detail.value === 'string' ? e.detail.value : '';
      (this._debouncer as Debouncer).schedule(raw);
    },

    onSearchConfirm(this: any) {
      (this._debouncer as Debouncer).flush();
    },

    onSearchClear(this: any) {
      (this._debouncer as Debouncer).cancel();
      this.setData({ keyword: '' }, () => { this.render(false); });
    },

    onOptionTap(this: any, e: any) {
      const dataset = (e && e.currentTarget && e.currentTarget.dataset) || {};
      const groupKey = dataset.group;
      const optionValue = dataset.value;
      if (!groupKey || !optionValue) return;
      const result = toggleOption({ groups: this._groups, selected: this._selected }, groupKey, optionValue);
      if (result.effect.type === 'limit') {
        wx.showToast({ title: result.effect.message || '', icon: 'none', duration: 2500 });
        return;
      }
      if (!result.changed) return;
      this._selected = result.selected;
      const viewGroups = buildViewGroups(this._groups, this._selected, this.data.keyword);
      const expanded = this.data.expanded;
      this.setData({
        viewGroups: viewGroups.map((group: any) => ({
          ...group,
          collapsed: group.overflow && !expanded[group.key],
        })),
        totalSelected: totalSelected(this._groups, this._selected),
      }, () => { this.measure(); });
      this.triggerEvent('change', buildConfirmValue(this._groups, this._selected));
    },

    onToggleGroup(this: any, e: any) {
      const key = e && e.currentTarget && e.currentTarget.dataset ? e.currentTarget.dataset.group : '';
      if (!key) return;
      const expanded = { ...this.data.expanded, [key]: !this.data.expanded[key] };
      const viewGroups = (this.data.viewGroups || []).map((group: any) => (
        group.key === key
          ? { ...group, collapsed: group.overflow && !expanded[key] }
          : group
      ));
      this.setData({ expanded, viewGroups });
      this.triggerEvent('expand', { key, expanded: !!expanded[key] });
    },

    onReset(this: any) {
      (this._debouncer as Debouncer).cancel();
      const state = resetPanel(this._groups);
      this._selected = state.selected;
      this.setData({ keyword: state.keyword, expanded: state.expanded }, () => { this.render(false); });
      const payload = buildConfirmValue(this._groups, this._selected);
      this.triggerEvent('reset', payload);
      this.triggerEvent('change', payload);
    },

    onConfirm(this: any) {
      const payload = buildConfirmValue(this._groups, this._selected);
      this.triggerEvent('confirm', payload);
    },
  },
});
