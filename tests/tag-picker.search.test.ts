import {
  buildViewGroups,
  createDebouncer,
  filterOptions,
  normalizeGroups,
  SEARCH_DEBOUNCE_MS,
  SelectionMap,
  toggleOption,
} from '../components/tag-picker/logic';
import { demoGroups } from './fixtures';

const groups = normalizeGroups(demoGroups());

describe('场景 3 搜索过滤', () => {
  it('按 label 包含匹配（中文）', () => {
    const industry = groups.filter((group) => group.key === 'industry')[0];
    const hits = filterOptions(industry.options, '智能');
    expect(hits.map((item) => item.value)).toEqual(['manufacture']);
  });

  it('忽略关键字首尾空格', () => {
    const industry = groups.filter((group) => group.key === 'industry')[0];
    expect(filterOptions(industry.options, '  能源  ').map((item) => item.value)).toEqual(['energy']);
  });

  it('英文关键字大小写不敏感', () => {
    const custom = normalizeGroups([
      {
        key: 'en',
        title: 'EN',
        options: [
          { value: 'ai', label: 'AI 平台' },
          { value: 'cloud', label: 'Cloud 服务' },
          { value: 'ai2', label: 'ai 助手' },
        ],
      },
    ]);
    expect(filterOptions(custom[0].options, 'AI').map((item) => item.value)).toEqual(['ai', 'ai2']);
    expect(filterOptions(custom[0].options, 'cloud').map((item) => item.value)).toEqual(['cloud']);
  });

  it('空关键字返回全部选项', () => {
    const industry = groups.filter((group) => group.key === 'industry')[0];
    expect(filterOptions(industry.options, '').length).toBe(12);
    expect(filterOptions(industry.options, '   ').length).toBe(12);
  });

  it('无命中时该组标记为空并渲染无匹配项', () => {
    const nodes = buildViewGroups(groups, {}, '不存在的关键字');
    expect(nodes.length).toBe(3);
    nodes.forEach((node) => {
      expect(node.options.length).toBe(0);
      expect(node.isEmpty).toBe(true);
    });
  });

  it('过滤只影响展示，不改变已选值与已选计数', () => {
    const selected: SelectionMap = { industry: ['manufacture', 'energy'] };
    const nodes = buildViewGroups(groups, selected, '物流');
    const industry = nodes.filter((node) => node.key === 'industry')[0];
    expect(industry.options.map((item) => item.value)).toEqual(['logistics']);
    expect(industry.selectedCount).toBe(2);
  });

  it('命中的选项保留选中态', () => {
    const selected: SelectionMap = { industry: ['manufacture'] };
    const nodes = buildViewGroups(groups, selected, '制造');
    expect(nodes[0].options.length).toBe(1);
    expect(nodes[0].options[0].selected).toBe(true);
  });

  it('搜索防抖为 200ms：连续输入只在停止后触发一次', () => {
    jest.useFakeTimers();
    const calls: string[] = [];
    const debouncer = createDebouncer((keyword: string) => calls.push(keyword), SEARCH_DEBOUNCE_MS);
    expect(SEARCH_DEBOUNCE_MS).toBe(200);
    debouncer.schedule('智');
    jest.advanceTimersByTime(120);
    debouncer.schedule('智能');
    jest.advanceTimersByTime(199);
    expect(calls).toEqual([]);
    jest.advanceTimersByTime(1);
    expect(calls).toEqual(['智能']);
    jest.useRealTimers();
  });

  it('防抖可以被取消，flush 立即生效', () => {
    jest.useFakeTimers();
    const calls: string[] = [];
    const debouncer = createDebouncer((keyword: string) => calls.push(keyword), SEARCH_DEBOUNCE_MS);
    debouncer.schedule('能');
    debouncer.cancel();
    jest.advanceTimersByTime(500);
    expect(calls).toEqual([]);
    debouncer.schedule('能源');
    expect(debouncer.pending).toBe(true);
    debouncer.flush();
    expect(calls).toEqual(['能源']);
    expect(debouncer.pending).toBe(false);
    jest.useRealTimers();
  });

  it('搜索期间仍可切换选中', () => {
    const nodes = buildViewGroups(groups, {}, '物流');
    expect(nodes[0].options.length).toBe(1);
    const result = toggleOption({ groups, selected: {} }, 'industry', 'logistics');
    expect(result.selected.industry).toEqual(['logistics']);
  });
});
