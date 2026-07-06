const { callCloud } = require('../../../utils/cloud');

Page({
  data: {
    users: [],
    selectedUserId: '',
    amount: '',
    detail: null,
    archiveForm: {
      exam_date: '',
      pd: '',
      note: '',
      left_sph: '',
      left_cyl: '',
      left_axis: '',
      right_sph: '',
      right_cyl: '',
      right_axis: ''
    }
  },

  async onShow() {
    const app = getApp();
    const staff = app.globalData.staff;
    if (!staff) {
      wx.showToast({ title: '无管理权限', icon: 'none' });
      return;
    }

    try {
      const res = await callCloud('listCustomers');
      this.setData({ users: res.list || [] });
    } catch (err) {
      wx.showToast({ title: err.message || '读取客户失败', icon: 'none' });
    }
  },

  async selectUser(e) {
    const userId = e.currentTarget.dataset.id;
    this.setData({ selectedUserId: userId });
    try {
      const res = await callCloud('getCustomerDetail', { user_id: userId });
      this.setData({ detail: res });
    } catch (err) {
      wx.showToast({ title: err.message || '读取客户详情失败', icon: 'none' });
    }
  },

  onAmountInput(e) {
    this.setData({ amount: e.detail.value || '' });
  },

  onArchiveInput(e) {
    const key = e.currentTarget.dataset.key;
    const val = e.detail.value || '';
    this.setData({ [`archiveForm.${key}`]: val });
  },

  async saveArchive() {
    const app = getApp();
    const staff = app.globalData.staff;
    const f = this.data.archiveForm;
    if (!this.data.selectedUserId || !f.exam_date || !f.pd) {
      wx.showToast({ title: '请先选择客户并填写日期/PD', icon: 'none' });
      return;
    }
    try {
      await callCloud('saveArchive', {
        user_id: this.data.selectedUserId,
        store_id: staff.store_id,
        staff_name: staff.name || '店员',
        exam_date: f.exam_date,
        left_eye: { sph: f.left_sph, cyl: f.left_cyl, axis: f.left_axis },
        right_eye: { sph: f.right_sph, cyl: f.right_cyl, axis: f.right_axis },
        pd: f.pd,
        note: f.note
      });
      wx.showToast({ title: '档案已保存' });
      this.selectUser({ currentTarget: { dataset: { id: this.data.selectedUserId } } });
    } catch (err) {
      wx.showToast({ title: err.message || '保存失败', icon: 'none' });
    }
  },

  async topup() {
    const amount = Number(this.data.amount || 0);
    if (!this.data.selectedUserId || amount <= 0) {
      wx.showToast({ title: '请选择客户并输入金额', icon: 'none' });
      return;
    }
    try {
      wx.showLoading({ title: '处理中' });
      await callCloud('topupBalance', {
        user_id: this.data.selectedUserId,
        amount,
        remark: '门店人工充值'
      });
      wx.showToast({ title: '充值成功' });
      this.setData({ amount: '' });
      this.onShow();
      if (this.data.selectedUserId) {
        this.selectUser({ currentTarget: { dataset: { id: this.data.selectedUserId } } });
      }
    } catch (err) {
      wx.showToast({ title: err.message || '充值失败', icon: 'none' });
    } finally {
      wx.hideLoading();
    }
  }
});
