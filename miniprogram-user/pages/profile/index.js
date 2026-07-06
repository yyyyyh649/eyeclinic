const { callCloud } = require('../../utils/cloud');

Page({
  data: {
    isLoggedIn: false,
    userInfo: {},
    maskedPhone: '',
    memberLevelText: '',
    couponCount: 0
  },

  async onShow() {
    const app = getApp();
    try {
      const role = await app.ensureRole();
      // 如果是员工，跳转管理端
      if (role === 'staff') {
        wx.reLaunch({ url: '/pages/admin/overview/index' });
        return;
      }

      // 直接复用 ensureRole 的缓存结果，不再重复调 login
      const user = app.globalData.userInfo || {};
      const phone = user.phone || '';
      const maskedPhone = phone ? phone.substring(0, 3) + '****' + phone.substring(7) : '';
      const levelMap = { 0: '普通会员', 1: '银卡会员', 2: '金卡会员', 3: '钻石会员' };
      this.setData({
        isLoggedIn: !!(user && user._id),
        userInfo: user,
        maskedPhone,
        memberLevelText: levelMap[user.level] || '普通会员'
      });
      if (user && user._id) {
        this._loadExtras();
      }
    } catch (e) {
      this.setData({ isLoggedIn: false });
    }
  },

  async _loadExtras() {
    try {
      const res = await callCloud('getMemberDetail');
      this.setData({ couponCount: res.couponCount || 0 });
    } catch (e) {}
  },

  goMember() {
    wx.navigateTo({ url: '/pages/member/index' });
  },

  goLottery() {
    wx.navigateTo({ url: '/pages/lottery/index' });
  },

  goQRCode() {
    wx.navigateTo({ url: '/pages/qrcode/index' });
  },

  goAppointment() {
    wx.navigateTo({ url: '/pages/appointment/index' });
  },

  goOrders() {
    wx.navigateTo({ url: '/pages/orders/index' });
  },

  goArchive() {
    wx.navigateTo({ url: '/pages/archive/index' });
  },

  goVisionSim() {
    wx.navigateTo({ url: '/pages/vision-sim/index' });
  },

  goArTryon() {
    wx.navigateTo({ url: '/pages/ar-tryon/index' });
  },

  goFaq() {
    wx.navigateTo({ url: '/pages/faq/index' });
  },

  goLogin() {
    wx.navigateTo({ url: '/pages/login/index' });
  }
});
