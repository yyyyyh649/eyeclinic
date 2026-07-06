const { callCloud } = require('../../../utils/cloud');

Page({
  data: {
    scope: 'day',
    todayTotal: 0,
    commissionTotal: 0,
    commissionList: [],
    recentOrders: [],
    users: [],
    userIndex: 0,
    totalInput: '',
    payMethod: 'cash'
  },

  async onShow() {
    const app = getApp();
    if (!app.globalData.staff) {
      wx.showToast({ title: '无管理权限', icon: 'none' });
      return;
    }
    await this.loadUsers();
    await this.loadReport();
  },

  async loadUsers() {
    try {
      const res = await callCloud('listCustomers');
      this.setData({ users: res.list || [], userIndex: 0 });
    } catch (err) {
      wx.showToast({ title: err.message || '客户读取失败', icon: 'none' });
    }
  },

  onScopeChange(e) {
    this.setData({ scope: e.currentTarget.dataset.scope });
    this.loadReport();
  },

  onUserChange(e) {
    this.setData({ userIndex: Number(e.detail.value || 0) });
  },

  onTotalInput(e) {
    this.setData({ totalInput: e.detail.value || '' });
  },

  onPayMethodChange(e) {
    this.setData({ payMethod: e.detail.value || 'cash' });
  },

  async createOrder() {
    const users = this.data.users || [];
    if (!users.length) {
      wx.showToast({ title: '暂无可选客户', icon: 'none' });
      return;
    }
    const user = users[this.data.userIndex];
    const total = Number(this.data.totalInput || 0);
    if (!user || total <= 0) {
      wx.showToast({ title: '请选择客户并填写金额', icon: 'none' });
      return;
    }

    const staff = getApp().globalData.staff;

    try {
      await callCloud('addPoints', {
        user_id: user._id,
        store_id: user.store_id,
        staff_id: staff._id,
        items: [{ sku_id: 'manual', name: '门店录单', qty: 1, price: total }],
        total,
        pay_method: this.data.payMethod
      });
      wx.showToast({ title: '录单成功' });
      this.setData({ totalInput: '' });
      await this.loadReport();
    } catch (err) {
      wx.showToast({ title: err.message || '录单失败', icon: 'none' });
    }
  },

  async loadReport() {
    try {
      const res = await callCloud('getSalesReport', { scope: this.data.scope });
      this.setData({
        todayTotal: res.total || 0,
        commissionTotal: res.commission_total || 0,
        commissionList: res.commission_list || [],
        recentOrders: res.recent_orders || []
      });
    } catch (err) {
      wx.showToast({ title: err.message || '报表读取失败', icon: 'none' });
    }
  }
});
