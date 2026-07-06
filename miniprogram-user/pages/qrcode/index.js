const { callCloud } = require('../../utils/cloud');
const QRCode = require('../../utils/qrcode');

function formatPrice(cents) {
  return (Number(cents || 0) / 100).toFixed(2);
}

Page({
  data: {
    isUnlocked: false,
    password: '',
    hasSetPassword: true,
    isGenerating: false,
    qrcodeData: '',
    refreshCountdown: 300,
    userInfo: null,
    balance: '0.00',
    availablePrizes: []
  },

  refreshTimer: null,
  countdownTimer: null,

  onLoad() {
    const app = getApp();
    this.setData({ userInfo: app.globalData.userInfo || {} });
    this.loadUserData();
    this.loadAvailablePrizes();
  },

  onUnload() {
    this.clearTimers();
  },

  onHide() {
    this.lockQRCode();
  },

  clearTimers() {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer);
      this.refreshTimer = null;
    }
    if (this.countdownTimer) {
      clearInterval(this.countdownTimer);
      this.countdownTimer = null;
    }
  },

  async loadUserData() {
    try {
      const app = getApp();
      const user = app.globalData.userInfo || {};
      this.setData({
        balance: formatPrice(user.balance || 0),
        hasSetPassword: !!user.paymentPassword
      });
    } catch (e) {}
  },

  async loadAvailablePrizes() {
    try {
      const res = await callCloud('lottery', { action: 'getMyPrizes' }, false);
      if (res && res.success) {
        const prizes = res.data.prizes || [];
        const now = new Date();
        const validPrizes = prizes.filter(p => {
          return !p.isUsed && new Date(p.expireAt) > now;
        }).map(p => {
          const expireDate = new Date(p.expireAt);
          const diffDays = Math.ceil((expireDate - now) / (1000 * 60 * 60 * 24));
          return { ...p, expireDays: diffDays };
        });
        this.setData({ availablePrizes: validPrizes });
      }
    } catch (e) {}
  },

  onPasswordInput(e) {
    const password = e.detail.value;
    this.setData({ password });
    if (password.length === 6) {
      this.verifyPassword(password);
    }
  },

  async verifyPassword(password) {
    wx.showLoading({ title: '验证中...' });
    try {
      const res = await callCloud('qrcode', { action: 'verifyPassword', password }, false);
      if (res && res.success) {
        if (res.firstSet) {
          const app = getApp();
          const user = app.globalData.userInfo || {};
          user.hasPaymentPassword = true;
          app.globalData.userInfo = user;
        }
        this.setData({ isUnlocked: true, password: '', hasSetPassword: true });
        this.generateQRCode();
        this.startRefreshTimer();
      } else {
        wx.showToast({ title: res.message || '密码错误', icon: 'none' });
        this.setData({ password: '' });
      }
    } catch (e) {
      wx.showToast({ title: '验证失败', icon: 'none' });
      this.setData({ password: '' });
    } finally {
      wx.hideLoading();
    }
  },

  async generateQRCode() {
    this.setData({ isGenerating: true });
    try {
      const res = await callCloud('qrcode', { action: 'generate' }, false);
      if (res && res.success) {
        const qrcodeData = res.data.qrcodeData;
        this.setData({ qrcodeData });
        this.drawQRCode(qrcodeData);
      } else {
        wx.showToast({ title: '生成二维码失败', icon: 'none' });
      }
    } catch (e) {
      wx.showToast({ title: '生成失败', icon: 'none' });
    } finally {
      this.setData({ isGenerating: false });
    }
  },

  drawQRCode(text) {
    const matrix = QRCode.generate(text);
    if (!matrix) return;

    const size = matrix.length;
    const query = wx.createSelectorQuery();
    query.select('#qrcode').fields({ node: true, size: true }).exec((res) => {
      if (!res[0]) return;
      const canvas = res[0].node;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const dpr = wx.getSystemInfoSync().pixelRatio;
      const pixelSize = 400;
      canvas.width = pixelSize * dpr;
      canvas.height = pixelSize * dpr;
      ctx.scale(dpr, dpr);

      const cellSize = pixelSize / (size + 2);
      const offset = cellSize;

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, pixelSize, pixelSize);

      ctx.fillStyle = '#000000';
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (matrix[r][c]) {
            ctx.fillRect(offset + c * cellSize, offset + r * cellSize, cellSize, cellSize);
          }
        }
      }
    });
  },

  startRefreshTimer() {
    this.setData({ refreshCountdown: 300 });
    this.countdownTimer = setInterval(() => {
      if (this.data.refreshCountdown <= 1) {
        this.generateQRCode();
        this.setData({ refreshCountdown: 300 });
      } else {
        this.setData({ refreshCountdown: this.data.refreshCountdown - 1 });
      }
    }, 1000);
  },

  forgotPassword() {
    wx.showModal({
      title: '忘记密码',
      content: '请联系店员重置您的支付密码',
      showCancel: false
    });
  },

  setPassword() {
    wx.navigateTo({ url: '/pages/profile/index?setPayPassword=1' });
  },

  lockQRCode() {
    this.clearTimers();
    this.setData({
      isUnlocked: false,
      password: '',
      qrcodeData: ''
    });
  }
});
