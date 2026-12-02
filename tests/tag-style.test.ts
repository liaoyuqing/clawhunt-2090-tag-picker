import { buildTagClass, normalizeTagSize, normalizeTagType, TAG_PALETTE, TAG_TYPES } from '../components/tag/style';

describe('tag 组件 class 与配色', () => {
  it('三种类型各自生成独立 class', () => {
    expect(buildTagClass({ type: 'industry' })).toBe('tag tag--industry tag--medium');
    expect(buildTagClass({ type: 'resource' })).toBe('tag tag--resource tag--medium');
    expect(buildTagClass({ type: 'status' })).toBe('tag tag--status tag--medium');
  });

  it('尺寸 class 与选中/禁用 class 可以叠加', () => {
    expect(buildTagClass({ type: 'status', size: 'small', selected: true })).toBe('tag tag--status tag--small is-selected');
    expect(buildTagClass({ type: 'resource', size: 'small', disabled: true })).toBe('tag tag--resource tag--small is-disabled');
  });

  it('未知类型与尺寸回落到默认值', () => {
    expect(normalizeTagType('unknown')).toBe('industry');
    expect(normalizeTagSize('large')).toBe('medium');
    expect(buildTagClass({ type: 'x', size: 'y' })).toBe('tag tag--industry tag--medium');
  });

  it('三种配色的前景色互不相同', () => {
    const colors = TAG_TYPES.map((type) => TAG_PALETTE[type].color);
    expect(TAG_TYPES.length).toBe(3);
    expect(new Set(colors).size).toBe(3);
  });
});
