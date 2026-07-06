const { callCloud } = require('../../../utils/cloud');

Page({
  data: {
    storeName: '',
    storeAddress: '',
    commissionRate: '',
    lowStockThreshold: '',
    businessHours: '',
    contactPhone: '',
    saving: false,
    staffList: []
  },

  async onLoad() {
    this.loadSettings();
    this.loadStaff();
  },

  async loadSettings() {
    try {
      const res = await callCloud('systemConfig', { action: 'get' });
      const config = res.config || {};
      this.setData({
        storeName: config.store_name || '',
        storeAddress: config.store_address || '',
        commissionRate: config.commission_rate !== undefined ? String(config.commission_rate) : '',
        lowStockThreshold: config.low_stock_threshold !== undefined ? String(config.low_stock_threshold) : '',
        businessHours: config.business_hours || '',
        contactPhone: config.contact_phone || ''
      });
    } catch (e) {
      // 首次使用时配置不存在，静默处理
    }
  },

  async loadStaff() {
    try {
      const res = await callCloud('systemConfig', { action: 'listStaff' });
      this.setData({ staffList: res.list || [] });
    } catch (e) {}
  },

  onStoreNameInput(e) { this.setData({ storeName: e.detail.value }); },
  onStoreAddressInput(e) { this.setData({ storeAddress: e.detail.value }); },
  onCommissionInput(e) { this.setData({ commissionRate: e.detail.value }); },
  onThresholdInput(e) { this.setData({ lowStockThreshold: e.detail.value }); },
  onHoursInput(e) { this.setData({ businessHours: e.detail.value }); },
  onPhoneInput(e) { this.setData({ contactPhone: e.detail.value }); },

  async saveSettings() {
    this.setData({ saving: true });
    try {
      await callCloud('systemConfig', {
        action: 'update',
        config: {
          store_name: this.data.storeName,
          store_address: this.data.storeAddress,
          commission_rate: this.data.commissionRate ? Number(this.data.commissionRate) : 0.05,
          low_stock_threshold: this.data.lowStockThreshold ? Number(this.data.lowStockThreshold) : 5,
          business_hours: this.data.businessHours,
          contact_phone: this.data.contactPhone
        }
      });
      wx.showToast({ title: '保存成功', icon: 'success' });
    } catch (err) {
      wx.showToast({ title: err.message || '保存失败', icon: 'none' });
    } finally {
      this.setData({ saving: false });
    }
  },

  goSelfCheck() {
    wx.navigateTo({ url: '/pages/self-check/index' });
  }
});
