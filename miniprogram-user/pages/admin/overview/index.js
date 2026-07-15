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

  goStaffManage() { wx.navigateTo({ url: '/pages/admin/staffs/index' }); },
  goRechargeOfferManage() { wx.navigateTo({ url: '/pages/admin/recharge-offers/index' }); },
  goPrizeManage() { wx.navigateTo({ url: '/pages/admin/prizes/index' }); },
  goArchives() { wx.navigateTo({ url: '/pages/admin/archives/index' }); },
  goBalanceReport() { wx.navigateTo({ url: '/pages/admin/balance-report/index' }); },
  goBannerManage() { wx.navigateTo({ url: '/pages/admin/banners/index' }); },
  goProductManage() { wx.navigateTo({ url: '/pages/admin/products/index' }); },
  goCategoryManage() { wx.navigateTo({ url: '/pages/admin/categories/index' }); },
  goSelfCheck() {
    wx.navigateTo({ url: '/pages/self-check/index' });
  }
});
