const { callCloud } = require('../../../utils/cloud');

Page({
  data: {
    list: [],
    keyword: '',
    loading: false,
    showDetail: false,
    detail: null
  },

  async onShow() {
    const app = getApp();
    if (!app.globalData.staff) { wx.showToast({ title: '无管理权限', icon: 'none' }); return; }
    await this.loadList();
  },

  async loadList() {
    this.setData({ loading: true });
    try {
      const res = await callCloud('adminArchives', {
        action: 'list',
        keyword: this.data.keyword
      }, { useCache: false });
      this.setData({ list: res.list || [], loading: false });
    } catch (err) {
      this.setData({ loading: false });
      wx.showToast({ title: err.message || '读取失败', icon: 'none' });
    }
  },

  onSearchInput(e) { this.setData({ keyword: e.detail.value }); },
  onSearch() { this.loadList(); },

  openDetail(e) {
    const item = e.currentTarget.dataset.item;
    this.setData({ showDetail: true, detail: item });
  },
  closeDetail() { this.setData({ showDetail: false }); }
});
