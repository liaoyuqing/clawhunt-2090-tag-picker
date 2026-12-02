import {
  buildConfirmValue,
  buildViewGroups,
  clampSelection,
  normalizeGroups,
  selectionFromValue,
  toggleOption,
} from '../components/tag-picker/logic';
import { demoGroups } from './fixtures';

const groups = normalizeGroups(demoGroups());

describe('场景 5 回显', () => {
  it('数组形式的 value 回显为选中态', () => {
    const selected = selectionFromValue({ industry: ['manufacture', 'energy'] }, groups);
    const nodes = buildViewGroups(groups, selected, '');
    expect(nodes[0].selectedCount).toBe(2);
    expect(nodes[0].options.filter((item) => item.selected).map((item) => item.value)).toEqual(['manufacture', 'energy']);
  });

  it('字符串形式的 value 归一化成单元素数组', () => {
    const selected = selectionFromValue({ resource: 'roadshow' }, groups);
    expect(selected.resource).toEqual(['roadshow']);
  });

  it('回显值中的未知项被丢弃', () => {
    const selected = selectionFromValue({ industry: ['manufacture', 'ghost'] }, groups);
    expect(selected.industry).toEqual(['manufacture']);
  });

  it('单组超过上限时按顺序截断', () => {
    const selected = selectionFromValue(
      { industry: ['manufacture', 'energy', 'biomed', 'digital', 'logistics', 'culture'] },
      groups
    );
    expect(selected.industry.length).toBe(5);
    expect(selected.industry).toEqual(['manufacture', 'energy', 'biomed', 'digital', 'logistics']);
  });

  it('单选组回显只保留第一个值', () => {
    const selected = selectionFromValue({ resource: ['meeting', 'roadshow'] }, groups);
    expect(selected.resource).toEqual(['meeting']);
  });

  it('回显后可以继续追加选择且不丢失原值', () => {
    const selected = selectionFromValue({ industry: ['manufacture'] }, groups);
    const next = toggleOption({ groups, selected }, 'industry', 'energy');
    expect(next.selected.industry).toEqual(['manufacture', 'energy']);
    expect(buildConfirmValue(groups, next.selected).industry).toEqual(['manufacture', 'energy']);
  });

  it('空 value 回显为空选择', () => {
    const selected = selectionFromValue({}, groups);
    expect(buildConfirmValue(groups, selected)).toEqual({ industry: [], resource: [], status: [] });
  });

  it('clampSelection 会在选项变化后剔除已失效值', () => {
    const shrunk = normalizeGroups([
      {
        key: 'industry',
        title: '行业',
        mode: 'multiple',
        options: [{ value: 'manufacture', label: '智能制造', count: 3 }],
      },
    ]);
    const clamped = clampSelection({ industry: ['manufacture', 'energy'] }, shrunk);
    expect(clamped.industry).toEqual(['manufacture']);
  });
});
