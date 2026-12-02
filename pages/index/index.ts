Page({
  data: {
    links: [
      { url: '/pages/tag/index', title: 'tag 组件', desc: '三种配色 · 两种尺寸 · 可关闭 / 选中态' },
      { url: '/pages/picker/index', title: 'tag-picker 面板', desc: '分组单选 / 多选 · 搜索 · 展开收起 · 重置 / 确定' },
    ],
  },
  onNavigate(e: any) {
    wx.navigateTo({ url: e.currentTarget.dataset.url });
  },
});
