const { callCloud } = require('../../../utils/cloud');

Page({
  data: {
    scope: 'day',
    scopeOptions: [
      { value: 'day', label: '今日' },
      { value: 'week', label: '本周' },
      { value: 'month', label: '本月' },
      { value: 'all', label: '全部' }
    ],
    summary: { totalBalance: 0, customerCount: 0, positiveBalanceCount: 0, zeroBalanceCount: 0, topupTotal: 0, topupCount: 0 },
    topCustomers: [],
    recentTopups: []
  },

  async onShow() {
    const app = getApp();
    if (!app.globalData.staff) { wx.showToast({ title: '无管理权限', icon: 'none' }); return; }
    await this.loadReport();
  },

  onScopeChange(e) {
    const scope = e.currentTarget.dataset.scope;
    this.setData({ scope });
    this.loadReport();
  },

  async loadReport() {
    try {
      const res = await callCloud('adminBalanceReport', { scope: this.data.scope }, { useCache: false });
      this.setData({ summary: res.summary || {}, topCustomers: res.topCustomers || [], recentTopups: res.recentTopups || [] });
    } catch (err) { wx.showToast({ title: err.message || '读取报表失败', icon: 'none' }); }
  },

  goCustomerDetail(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;
    wx.navigateTo({ url: `/pages/admin/customers/index?user_id=${id}` });
  }
});
