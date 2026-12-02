import { buildConfirmValue, limitMessage, normalizeGroups, PickerGroup, SelectionMap, toggleOption } from '../components/tag-picker/logic';
import { demoGroups } from './fixtures';

const groups = normalizeGroups(demoGroups());

function pick(selected: SelectionMap, groupKey: string, value: string) {
  return toggleOption({ groups, selected }, groupKey, value);
}

describe('场景 2 多选上限提示', () => {
  it('默认上限为 5', () => {
    const industry = groups.filter((group) => group.key === 'industry')[0];
    expect(industry.mode).toBe('multiple');
    expect(industry.max).toBe(5);
    expect(limitMessage(5)).toBe('最多选择 5 个');
  });

  it('选满 5 个后再选第 6 个返回 limit 且选择不变', () => {
    let selected: SelectionMap = {};
    ['manufacture', 'energy', 'biomed', 'digital', 'logistics'].forEach((value) => {
      selected = pick(selected, 'industry', value).selected;
    });
    expect(selected.industry.length).toBe(5);
    const overflow = pick(selected, 'industry', 'culture');
    expect(overflow.effect.type).toBe('limit');
    expect(overflow.effect.message).toBe('最多选择 5 个');
    expect(overflow.changed).toBe(false);
    expect(overflow.selected.industry).toEqual(selected.industry);
    expect(overflow.selected.industry.length).toBe(5);
  });

  it('自定义 max 使用同一个提示文案', () => {
    const custom: PickerGroup[] = [
      {
        key: 'tags',
        title: '标签',
        mode: 'multiple',
        max: 2,
        options: [
          { value: 'a', label: '甲' },
          { value: 'b', label: '乙' },
          { value: 'c', label: '丙' },
        ],
      },
    ];
    const customGroups = normalizeGroups(custom);
    const first = toggleOption({ groups: customGroups, selected: {} }, 'tags', 'a');
    const second = toggleOption({ groups: customGroups, selected: first.selected }, 'tags', 'b');
    const third = toggleOption({ groups: customGroups, selected: second.selected }, 'tags', 'c');
    expect(second.selected.tags).toEqual(['a', 'b']);
    expect(third.effect.type).toBe('limit');
    expect(third.effect.message).toBe('最多选择 2 个');
    expect(third.selected.tags).toEqual(['a', 'b']);
  });

  it('取消一个已选后可以再选新的', () => {
    let selected: SelectionMap = {};
    ['manufacture', 'energy', 'biomed', 'digital', 'logistics'].forEach((value) => {
      selected = pick(selected, 'industry', value).selected;
    });
    const removed = pick(selected, 'industry', 'energy');
    expect(removed.effect.type).toBe('unselected');
    expect(removed.selected.industry.length).toBe(4);
    const added = pick(removed.selected, 'industry', 'culture');
    expect(added.effect.type).toBe('selected');
    expect(added.selected.industry.length).toBe(5);
    expect(added.selected.industry).toContain('culture');
  });

  it('一个组达到上限不影响另一个多选组', () => {
    let selected: SelectionMap = {};
    ['manufacture', 'energy', 'biomed', 'digital', 'logistics'].forEach((value) => {
      selected = pick(selected, 'industry', value).selected;
    });
    const blocked = pick(selected, 'industry', 'culture');
    const other = toggleOption({ groups, selected: blocked.selected }, 'status', 'open');
    expect(other.effect.type).toBe('selected');
    expect(other.selected.status).toEqual(['open']);
  });

  it('每次切换都会刷新确定值', () => {
    const first = pick({}, 'industry', 'manufacture');
    const second = pick(first.selected, 'industry', 'energy');
    expect(buildConfirmValue(groups, second.selected).industry).toEqual(['manufacture', 'energy']);
  });
});
