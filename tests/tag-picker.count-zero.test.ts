import { buildConfirmValue, buildViewGroups, normalizeGroups, selectionFromValue, SelectionMap, toggleOption } from '../components/tag-picker/logic';
import { demoGroups } from './fixtures';

const groups = normalizeGroups(demoGroups());

function pick(selected: SelectionMap, groupKey: string, value: string) {
  return toggleOption({ groups, selected }, groupKey, value);
}

describe('AC2 count=0 的选项点击无效', () => {
  it('count 为 0 的选项被标记为禁用', () => {
    const industry = groups.filter((group) => group.key === 'industry')[0];
    const chip = industry.options.filter((option) => option.value === 'chip')[0];
    const agri = industry.options.filter((option) => option.value === 'agri')[0];
    expect(chip.count).toBe(0);
    expect(chip.disabled).toBe(true);
    expect(agri.disabled).toBe(true);
    expect(industry.options.filter((option) => option.disabled).length).toBe(2);
  });

  it('点击 count=0 选项返回 blocked 且选择不变', () => {
    const result = pick({}, 'industry', 'chip');
    expect(result.effect.type).toBe('blocked');
    expect(result.effect.reason).toBe('count-zero');
    expect(result.changed).toBe(false);
    expect(result.selected).toEqual({});
  });

  it('点击 count=0 前后确定值完全一致', () => {
    const before = pick({}, 'industry', 'manufacture');
    const blocked = pick(before.selected, 'industry', 'chip');
    expect(blocked.selected).toBe(before.selected);
    expect(buildConfirmValue(groups, blocked.selected)).toEqual(buildConfirmValue(groups, before.selected));
  });

  it('count=0 不被回显为已选', () => {
    const selected = selectionFromValue({ industry: ['chip', 'agri'] }, groups);
    expect(selected.industry).toEqual([]);
    const nodes = buildViewGroups(groups, {}, '');
    const chip = nodes[0].options.filter((option) => option.value === 'chip')[0];
    expect(chip.disabled).toBe(true);
    expect(chip.selected).toBe(false);
  });

  it('同一组内其他选项不受影响', () => {
    const blocked = pick({}, 'industry', 'chip');
    const ok = pick(blocked.selected, 'industry', 'equip');
    expect(ok.effect.type).toBe('selected');
    expect(ok.selected.industry).toEqual(['equip']);
  });

  it('未知组或未知选项同样无效', () => {
    expect(pick({}, 'ghost-group', 'manufacture').effect.reason).toBe('unknown-group');
    expect(pick({}, 'industry', 'ghost-option').effect.reason).toBe('unknown-option');
  });
});
