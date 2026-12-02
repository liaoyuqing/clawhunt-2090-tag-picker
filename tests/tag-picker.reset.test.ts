import { buildConfirmValue, buildViewGroups, normalizeGroups, resetPanel, resetSelection, SelectionMap, toggleOption } from '../components/tag-picker/logic';
import { demoGroups } from './fixtures';

const groups = normalizeGroups(demoGroups());

describe('场景 4 重置', () => {
  it('resetSelection 清空所有组并保留 key', () => {
    const cleared = resetSelection(groups);
    expect(Object.keys(cleared)).toEqual(['industry', 'resource', 'status']);
    expect(cleared.industry).toEqual([]);
    expect(cleared.resource).toEqual([]);
    expect(cleared.status).toEqual([]);
  });

  it('重置后确定值为全部空数组', () => {
    const state = resetPanel(groups);
    const payload = buildConfirmValue(groups, state.selected);
    expect(payload).toEqual({ industry: [], resource: [], status: [] });
  });

  it('重置同时清空关键字与展开状态', () => {
    const state = resetPanel(groups);
    expect(state.keyword).toBe('');
    expect(state.expanded).toEqual({});
  });

  it('重置后搜索恢复全量选项', () => {
    const filtered = buildViewGroups(groups, {}, '智能');
    expect(filtered[0].options.length).toBe(1);
    const state = resetPanel(groups);
    const all = buildViewGroups(groups, state.selected, state.keyword);
    expect(all[0].options.length).toBe(12);
    expect(all[2].options.length).toBe(4);
  });

  it('先选中再重置，回显状态与确定值都归零', () => {
    let selected: SelectionMap = {};
    selected = toggleOption({ groups, selected }, 'industry', 'manufacture').selected;
    selected = toggleOption({ groups, selected }, 'resource', 'roadshow').selected;
    expect(buildConfirmValue(groups, selected).industry).toEqual(['manufacture']);
    const state = resetPanel(groups);
    const nodes = buildViewGroups(groups, state.selected, state.keyword);
    nodes.forEach((node) => {
      expect(node.selectedCount).toBe(0);
      node.options.forEach((option) => expect(option.selected).toBe(false));
    });
  });
});
