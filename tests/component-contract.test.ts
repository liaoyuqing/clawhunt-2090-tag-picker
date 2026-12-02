import * as fs from 'fs';
import * as path from 'path';

const rootDir = path.resolve(__dirname, '..');

function read(relative: string): string {
  return fs.readFileSync(path.join(rootDir, relative), 'utf8');
}

function handlersOf(wxml: string): string[] {
  const found: string[] = [];
  const pattern = /(?:bind|catch):?[a-z]+="([A-Za-z0-9_]+)"/g;
  let match = pattern.exec(wxml);
  while (match) {
    if (found.indexOf(match[1]) < 0) found.push(match[1]);
    match = pattern.exec(wxml);
  }
  return found;
}

describe('组件接线契约（wxml 事件 -> 组件方法）', () => {
  it('tag 的 wxml 事件处理函数都存在于 index.ts', () => {
    const wxml = read('components/tag/index.wxml');
    const ts = read('components/tag/index.ts');
    const handlers = handlersOf(wxml);
    expect(handlers).toEqual(['onTap', 'onClose']);
    handlers.forEach((name) => expect(ts.indexOf(name + '(') >= 0).toBe(true));
  });

  it('tag-picker 的 wxml 事件处理函数都存在于 index.ts', () => {
    const wxml = read('components/tag-picker/index.wxml');
    const ts = read('components/tag-picker/index.ts');
    const handlers = handlersOf(wxml);
    expect(handlers.sort()).toEqual(['onConfirm', 'onOptionTap', 'onReset', 'onSearchClear', 'onSearchConfirm', 'onSearchInput', 'onToggleGroup']);
    handlers.forEach((name) => expect(ts.indexOf(name + '(') >= 0).toBe(true));
  });

  it('搜索框绑定 keyword 并复用 200ms 防抖常量', () => {
    const wxml = read('components/tag-picker/index.wxml');
    const ts = read('components/tag-picker/index.ts');
    expect(wxml).toContain('value="{{keyword}}"');
    expect(ts).toContain('SEARCH_DEBOUNCE_MS');
    expect(ts).toContain('createDebouncer');
  });

  it('选项以 tag 组件渲染并携带 group/value 数据集', () => {
    const wxml = read('components/tag-picker/index.wxml');
    expect(wxml).toContain('<tag');
    expect(wxml).toContain('data-group="{{group.key}}"');
    expect(wxml).toContain('data-value="{{option.value}}"');
  });

  it('底部重置 / 确定按钮使用 TDesign 组件', () => {
    const wxml = read('components/tag-picker/index.wxml');
    const config = JSON.parse(read('components/tag-picker/index.json'));
    expect(wxml).toContain('<t-button');
    expect(config.usingComponents['t-button']).toBe('tdesign-miniprogram/button/button');
    expect(fs.existsSync(path.join(rootDir, 'node_modules/tdesign-miniprogram/miniprogram_dist/button/button.js'))).toBe(true);
  });

  it('折叠态使用 max-height 裁剪并保留 is-collapsed 类', () => {
    const wxml = read('components/tag-picker/index.wxml');
    expect(wxml).toContain('is-collapsed');
    expect(wxml).toContain('max-height');
    expect(wxml).toContain('展开全部');
  });
});
