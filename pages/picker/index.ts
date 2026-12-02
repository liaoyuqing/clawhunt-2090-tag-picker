interface DemoOption { value: string; label: string; count?: number }

Page({
  data: {
    groups: [
      {
        key: 'industry',
        title: '行业',
        mode: 'multiple',
        max: 5,
        type: 'industry',
        options: [
          { value: 'manufacture', label: '智能制造', count: 36 },
          { value: 'energy', label: '新能源', count: 24 },
          { value: 'biomed', label: '生物医药', count: 18 },
          { value: 'digital', label: '数字经济', count: 41 },
          { value: 'logistics', label: '现代物流', count: 12 },
          { value: 'culture', label: '文旅康养', count: 9 },
          { value: 'chip', label: '集成电路', count: 0 },
          { value: 'lowalt', label: '低空经济', count: 7 },
          { value: 'service', label: '商务服务', count: 15 },
          { value: 'green', label: '绿色低碳', count: 11 },
          { value: 'agri', label: '智慧农业', count: 0 },
          { value: 'equip', label: '高端装备', count: 22 },
        ],
      },
      {
        key: 'resource',
        title: '资源类别',
        mode: 'single',
        type: 'resource',
        options: [
          { value: 'meeting', label: '会议室', count: 8 },
          { value: 'roadshow', label: '路演厅', count: 3 },
          { value: 'desk', label: '共享工位', count: 26 },
          { value: 'studio', label: '直播棚', count: 2 },
          { value: 'talk', label: '洽谈室', count: 6 },
          { value: 'hall', label: '多功能厅', count: 0 },
        ],
      },
      {
        key: 'status',
        title: '状态',
        mode: 'multiple',
        type: 'status',
        options: [
          { value: 'open', label: '招募中', count: 33 },
          { value: 'full', label: '已满员', count: 21 },
          { value: 'prep', label: '筹备中', count: 5 },
          { value: 'closed', label: '已结束', count: 0 },
        ],
      },
    ] as Array<{ key: string; title: string; mode: string; max?: number; type: string; options: DemoOption[] }>,
    value: {} as Record<string, string[] | string>,
    resultJson: '',
    changeJson: '',
  },

  onConfirm(e: any) {
    this.setData({
      resultJson: JSON.stringify(e.detail),
      changeJson: '',
    });
  },

  onChange(e: any) {
    this.setData({ changeJson: JSON.stringify(e.detail) });
  },

  onReset(e: any) {
    this.setData({ resultJson: JSON.stringify(e.detail), changeJson: '' });
  },

  loadEcho() {
    this.setData({
      value: {
        industry: ['manufacture', 'energy', 'biomed'],
        resource: 'roadshow',
        status: ['open'],
      },
      resultJson: '',
      changeJson: '',
    });
  },

  clearEcho() {
    this.setData({ value: {}, resultJson: '', changeJson: '' });
  },
});
