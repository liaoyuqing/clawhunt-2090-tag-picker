/**
 * AC3 折叠分支的真实执行测试（不依赖真机）。
 *
 * 组件里的 `measure()` 依赖 `wx.createSelectorQuery()`。这里用一个最小的
 * `Component()` / `wx` 运行时替身把 `components/tag-picker/index.ts` 真正装配起来，
 * 让 `measure()` 走完 createSelectorQuery -> exec 回调 -> foldViewGroups -> setData 的整条链路，
 * 断言收起态只渲染 2 行、出现展开按钮、点击展开后 overflow 为 true、再点收起回到 2 行。
 */
import path from 'path';

const COMPONENT_PATH = path.resolve(__dirname, '../components/tag-picker/index.ts');
const NODE_MODULES = path.resolve(__dirname, '../node_modules').replace(/\\/g, '\\\\');

const ROW_HEIGHT = 44;
const OPTions_PER_GROUP: Record<string, number> = { industry: 5, status: 1 };

interface Rect {
  key: string;
  value: string;
  top: number;
}

/** Builds the rect list createSelectorQuery would return: 3 rows for industry (2 + 2 + 1). */
function buildRects(): Array<{ dataset: { group: string; value: string }; top: number }> {
  const rects: Array<{ dataset: { group: string; value: string }; top: number }> = [];
  Object.keys(OPTions_PER_GROUP).forEach((key) => {
    const total = OPTions_PER_GROUP[key];
    for (let index = 0; index < total; index += 1) {
      const row = Math.floor(index / 2);
      rects.push({ dataset: { group: key, value: key + '-' + index }, top: 100 + row * ROW_HEIGHT });
    }
  });
  return rects;
}

interface Registered {
  options: any;
  definition: any;
  instance: any;
}

function loadComponent(rects: () => any[] = buildRects): Registered {
  let definition: any = null;
  const register = (options: any) => { definition = options; return options; };

  const wxStub = {
    nextTick: (fn: () => void) => fn(),
    showToast: jest.fn(),
    createSelectorQuery: () => {
      const nodesRef: any = { fields: () => nodesRef };
      const query: any = {
        selectAll: () => nodesRef,
        exec: (cb: (res: any[]) => void) => { cb([rects()]); },
      };
      return query;
    },
  };
  (globalThis as any).wx = wxStub;
  (globalThis as any).Component = register;

  jest.isolateModules(() => {
    jest.doMock('tdesign-miniprogram', () => ({}), { virtual: true });
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    require(COMPONENT_PATH);
  });

  if (!definition) throw new Error('Component() was not called by tag-picker/index.ts');

  const instance: any = {
    data: JSON.parse(JSON.stringify(definition.data || {})),
    events: [] as Array<{ name: string; detail: any }>,
  };
  Object.keys(definition.properties || {}).forEach((name) => {
    const meta = definition.properties[name];
    instance.data[name] = meta && Object.prototype.hasOwnProperty.call(meta, 'value') ? meta.value : undefined;
  });
  instance.setData = (patch: any, cb?: () => void) => {
    Object.keys(patch).forEach((key) => { instance.data[key] = patch[key]; });
    if (typeof cb === 'function') cb();
  };
  instance.triggerEvent = (name: string, detail: any) => { instance.events.push({ name, detail }); };
  instance.createSelectorQuery = wxStub.createSelectorQuery;
  Object.keys(definition.methods || {}).forEach((name) => {
    instance[name] = (definition.methods[name] as Function).bind(instance);
  });
  if (definition.lifetimes && definition.lifetimes.attached) {
    definition.lifetimes.attached.call(instance);
  }
  return { options: definition.options, definition, instance };
}

const GROUPS = [
  {
    key: 'industry',
    title: '行业',
    mode: 'multiple',
    type: 'industry',
    options: [
      { value: 'industry-0', label: '智能制造', count: 36 },
      { value: 'industry-1', label: '新能源', count: 24 },
      { value: 'industry-2', label: '生物医药', count: 18 },
      { value: 'industry-3', label: '数字经济', count: 41 },
      { value: 'industry-4', label: '现代物流', count: 12 },
    ],
  },
  {
    key: 'status',
    title: '状态',
    mode: 'multiple',
    type: 'status',
    options: [{ value: 'status-0', label: '招募中', count: 33 }],
  },
];

describe('AC3 折叠分支真实执行（mock wx.createSelectorQuery）', () => {
  let harness: Registered;

  beforeEach(() => {
    harness = loadComponent();
    harness.instance.setData({ groups: GROUPS });
    harness.instance.syncProps('groups');
  });

  afterEach(() => {
    delete (globalThis as any).Component;
    jest.dontMock('tdesign-miniprogram');
    jest.resetModules();
  });

  it('测得的 5 个行业选项排成 3 行，收起态只保留前 2 行', () => {
    const industry = harness.instance.data.viewGroups.filter((group: any) => group.key === 'industry')[0];
    expect(industry.rows).toBe(3);
    expect(industry.overflow).toBe(true);
    expect(industry.collapsed).toBe(true);
    expect(industry.clampHeight).toBe(2 * ROW_HEIGHT);

    const visibleRows = industry.clampHeight / ROW_HEIGHT;
    expect(visibleRows).toBe(2);
    expect(industry.options.length).toBe(5);
    expect(industry.options.slice(0, 4).length / 2).toBe(2);
  });

  it('单行分组不折叠、没有展开按钮', () => {
    const status = harness.instance.data.viewGroups.filter((group: any) => group.key === 'status')[0];
    expect(status.rows).toBe(1);
    expect(status.overflow).toBe(false);
    expect(status.collapsed).toBe(false);
    expect(status.clampHeight).toBe(0);
  });

  it('渲染模板里只有 overflow 为 true 的分组才出现展开按钮', () => {
    const wxml = require('fs').readFileSync(
      path.resolve(__dirname, '../components/tag-picker/index.wxml'),
      'utf8'
    );
    expect(wxml).toContain('wx:if="{{group.overflow}}"');
    expect(wxml).toContain("group.collapsed ? '展开全部' : '收起'");
    expect(wxml).toContain("group.collapsed ? 'max-height:' + group.clampHeight + 'px;' : ''");
  });

  it('点击展开后 overflow 仍为 true 但 collapsed 变为 false，再点收起回到 2 行', () => {
    const toggle = (key: string) => harness.instance.onToggleGroup({
      currentTarget: { dataset: { group: key } },
    });

    toggle('industry');
    let industry = harness.instance.data.viewGroups.filter((group: any) => group.key === 'industry')[0];
    expect(industry.overflow).toBe(true);
    expect(industry.collapsed).toBe(false);
    expect(industry.clampHeight).toBe(2 * ROW_HEIGHT);
    expect(harness.instance.data.expanded.industry).toBe(true);

    toggle('industry');
    industry = harness.instance.data.viewGroups.filter((group: any) => group.key === 'industry')[0];
    expect(industry.collapsed).toBe(true);
    expect(harness.instance.data.expanded.industry).toBe(false);
    expect(industry.clampHeight / ROW_HEIGHT).toBe(2);
  });

  it('切换选项后重新测量，折叠态保持（不因选中而丢失）', () => {
    harness.instance.onOptionTap({ currentTarget: { dataset: { group: 'industry', value: 'industry-0' } } });
    const industry = harness.instance.data.viewGroups.filter((group: any) => group.key === 'industry')[0];
    expect(industry.collapsed).toBe(true);
    expect(industry.rows).toBe(3);
    expect(industry.options.filter((option: any) => option.selected).length).toBe(1);
  });

  it('无测量结果时降级为不折叠（无渲染环境/纯逻辑环境）', () => {
    const bare = loadComponent(() => []);
    bare.instance.setData({ groups: GROUPS });
    bare.instance.syncProps('groups');
    const industry = bare.instance.data.viewGroups.filter((group: any) => group.key === 'industry')[0];
    expect(industry.overflow).toBe(false);
    expect(!!industry.collapsed).toBe(false);
    expect(industry.clampHeight).toBe(0);
  });
});
