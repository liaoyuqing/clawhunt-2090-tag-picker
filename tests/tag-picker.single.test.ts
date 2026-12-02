import { buildConfirmValue, normalizeGroups, SelectionMap, toggleOption } from '../components/tag-picker/logic';
import { demoGroups } from './fixtures';

const groups = normalizeGroups(demoGroups());

function pick(selected: SelectionMap, groupKey: string, value: string) {
  return toggleOption({ groups, selected }, groupKey, value);
}

describe('场景 1 单选：点一个换一个，重复点保持', () => {
  it('单选组点击后只保留一个值', () => {
    const first = pick({}, 'resource', 'meeting');
    expect(first.changed).toBe(true);
    expect(first.selected.resource).toEqual(['meeting']);
  });

  it('单选组再点另一个值会整体替换', () => {
    const first = pick({}, 'resource', 'meeting');
    const second = pick(first.selected, 'resource', 'roadshow');
    expect(second.selected.resource).toEqual(['roadshow']);
  });

  it('重复点已选项不产生变化（无线电不可取消）', () => {
    const first = pick({}, 'resource', 'roadshow');
    const again = pick(first.selected, 'resource', 'roadshow');
    expect(again.changed).toBe(false);
    expect(again.effect.type).toBe('selected');
    expect(again.selected.resource).toEqual(['roadshow']);
  });

  it('单选组的 max 恒为 1，不会被 options 数量撑大', () => {
    const resource = groups.filter((group) => group.key === 'resource')[0];
    expect(resource.mode).toBe('single');
    expect(resource.max).toBe(1);
    expect(resource.options.length).toBe(6);
  });

  it('单选结果在确定时输出为单元素数组', () => {
    const result = pick({}, 'resource', 'desk');
    const payload = buildConfirmValue(groups, result.selected);
    expect(payload.resource).toEqual(['desk']);
    expect(payload.resource.length).toBe(1);
    expect(payload.industry).toEqual([]);
  });

  it('单选组与多选组互不影响', () => {
    const industry = pick({}, 'industry', 'manufacture');
    const resource = pick(industry.selected, 'resource', 'meeting');
    expect(resource.selected.industry).toEqual(['manufacture']);
    expect(resource.selected.resource).toEqual(['meeting']);
  });
});
