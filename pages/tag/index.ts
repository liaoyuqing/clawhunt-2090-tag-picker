Page({
  data: {
    types: [
      { type: 'industry', label: '行业 industry', values: ['智能制造', '新能源', '生物医药'] },
      { type: 'resource', label: '资源类别 resource', values: ['会议室', '路演厅', '共享工位'] },
      { type: 'status', label: '状态 status', values: ['招募中', '已满员', '已结束'] },
    ],
    sizes: ['small', 'medium'],
    lastEvent: '',
  },
  onTagClick(e: any) {
    this.setData({ lastEvent: 'click · type=' + e.detail.type });
  },
  onTagClose(e: any) {
    this.setData({ lastEvent: 'close · type=' + e.detail.type });
  },
});
