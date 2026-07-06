const { callCloud } = require('../../../utils/cloud');

Page({
  data: {
    todayAppointments: 0,
    lowStockCount: 0,
    appointments: [],
    lowStocks: []
  },

  async onShow() {
    const app = getApp();
    const staff = app.globalData.staff;
    if (!staff) {
      wx.showToast({ title: '无管理权限', icon: 'none' });
      return;
    }

    try {
      const res = await callCloud('getAdminOverview');
      this.setData({
        todayAppointments: res.todayAppointments || 0,
        lowStockCount: res.lowStockCount || 0,
        appointments: res.appointments || [],
        lowStocks: res.lowStocks || []
      });
    } catch (err) {
      wx.showToast({ title: err.message || '读取概览失败', icon: 'none' });
    }
  },

  goSelfCheck() {
    wx.navigateTo({ url: '/pages/self-check/index' });
  }
});
