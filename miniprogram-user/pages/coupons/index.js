const { callCloud } = require('../../utils/cloud');

Page({
  data: {
    activeTab: 'available',
    availableCount: 0,
    availableList: [],
    usedList: [],
    expiredList: [],
    currentList: []
  },

  onLoad() { this.loadCoupons(); },
  onShow() { this.loadCoupons(); },

  async loadCoupons() {
    try {
      const res = await callCloud('getMyCoupons');
      const list = res.list || [];
      const now = new Date();
      const available = [], used = [], expired = [];

      list.forEach(item => {
        const fmt = i => ({
          ...i,
          expireText: i.expireAt ? new Date(i.expireAt).toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' }).replace(/\//g, '.') + ' 到期' : '永久有效'
        });
        if (item.used) {
          used.push(fmt(item));
        } else if (item.expireAt && new Date(item.expireAt) < now) {
          expired.push({ ...fmt(item), expired: true });
        } else {
          available.push(fmt(item));
        }
      });

      const listMap = { available, used, expired };
      this.setData({
        availableCount: available.length,
        availableList: available,
        usedList: used,
        expiredList: expired,
        currentList: listMap[this.data.activeTab]
      });
    } catch (err) {
      wx.showToast({ title: '加载优惠券失败', icon: 'none' });
    }
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    const listMap = {
      available: this.data.availableList,
      used: this.data.usedList,
      expired: this.data.expiredList
    };
    this.setData({ activeTab: tab, currentList: listMap[tab] });
  }
});
