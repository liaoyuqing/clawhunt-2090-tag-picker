import { COLLAPSE_ROWS, computeRowMetrics } from '../components/tag-picker/logic';

describe('AC3 默认两行与展开收起（行度量）', () => {
  it('默认折叠行数为 2', () => {
    expect(COLLAPSE_ROWS).toBe(2);
  });

  it('一行不触发折叠', () => {
    const metrics = computeRowMetrics([10, 10, 10], 2);
    expect(metrics.rows).toBe(1);
    expect(metrics.overflow).toBe(false);
    expect(metrics.clampHeight).toBe(0);
  });

  it('两行不触发折叠', () => {
    const metrics = computeRowMetrics([10, 10, 60, 60], 2);
    expect(metrics.rows).toBe(2);
    expect(metrics.overflow).toBe(false);
  });

  it('三行触发折叠，裁剪高度为第三行顶到第一行顶的距离', () => {
    const metrics = computeRowMetrics([10, 60, 110], 2);
    expect(metrics.rows).toBe(3);
    expect(metrics.overflow).toBe(true);
    expect(metrics.clampHeight).toBe(100);
  });

  it('同一行的 1px 内抖动视为同一行', () => {
    const metrics = computeRowMetrics([10, 10.6, 60, 60.4], 2);
    expect(metrics.rows).toBe(2);
    expect(metrics.overflow).toBe(false);
  });

  it('无测量结果时降级为不折叠', () => {
    expect(computeRowMetrics([], 2)).toEqual({ rows: 0, overflow: false, clampHeight: 0 });
    expect(computeRowMetrics([NaN, Infinity], 2).rows).toBe(0);
  });
});
