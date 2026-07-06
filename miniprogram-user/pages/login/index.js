const { callCloud } = require('../../utils/cloud');
const SecurityUtils = require('../../utils/security');

Page({
  data: {
    loading: false
  },

  async onShow() {
    try {
      // ensureRole 内部已调用 login，直接复用，不重复调
      const app = getApp();
      const role = await app.ensureRole();
      if (role === 'customer') {
        const user = app.globalData.userInfo || {};
        const hasPhone = !!(user && user.phone);
        if (hasPhone) {
          const home = app.getHomeByRole(role);
          wx.reLaunch({ url: home });
        }
      } else if (role === 'staff') {
        const home = app.getHomeByRole(role);
        wx.reLaunch({ url: home });
      }
    } catch (err) {
      // 未登录或登录失败，停留在登录页
    }
  },

  async onGetPhoneNumber(e) {
    if (this.data.loading) return;
    try {
      this.setData({ loading: true });

      // 先确保已登录获取 openid
      const app = getApp();
      const role = await app.ensureRole();
      const user = app.globalData.userInfo || {};

      if (!user || !user.openid) {
        throw new Error('登录信息无效');
      }

      // 验证手机号授权码
      if (e.detail && e.detail.code) {
        const code = e.detail.code.trim();
        if (!code) {
          throw new Error('授权码不能为空');
        }
        await callCloud('getPhoneNumber', { code });
      } else {
        throw new Error('未获取到手机号授权');
      }

      // 重新获取角色（手机号已绑定）
      const newRole = await app.ensureRole();
      const home = app.getHomeByRole(newRole);
      wx.reLaunch({ url: home });
    } catch (err) {
      wx.showToast({ title: err.message || '登录失败', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  }
});
