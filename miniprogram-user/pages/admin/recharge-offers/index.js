const { callCloud, clearCloudCache } = require('../../../utils/cloud');

const EMPTY_OFFER = { amount: '', gift: '', sort: 0, enabled: true };

Page({
  data: {
    list: [], loading: false, showModal: false, editingId: '', form: { ...EMPTY_OFFER }
  },

  async onShow() {
    const app = getApp();
    if (!app.globalData.staff) { wx.showToast({ title: '无管理权限', icon: 'none' }); return; }
    await this.loadOffers();
  },

  async loadOffers() {
    this.setData({ loading: true });
    try {
      const res = await callCloud('adminRechargeOffer', { action: 'list' }, { useCache: false });
      this.setData({ list: res.list || [], loading: false });
    } catch (err) { this.setData({ loading: false }); wx.showToast({ title: err.message || '读取失败', icon: 'none' }); }
  },

  openAdd() { this.setData({ showModal: true, editingId: '', form: { ...EMPTY_OFFER, sort: this.data.list.length } }); },
  openEdit(e) {
    const item = e.currentTarget.dataset.item;
    this.setData({ showModal: true, editingId: item._id, form: { amount: item.amount !== undefined ? String(item.amount) : '', gift: item.gift !== undefined ? String(item.gift) : '', sort: item.sort || 0, enabled: item.enabled !== false } });
  },
  closeModal() { this.setData({ showModal: false }); },
  onInput(e) { const { field } = e.currentTarget.dataset; this.setData({ [`form.${field}`]: e.detail.value }); },
  onSortInput(e) { this.setData({ 'form.sort': parseInt(e.detail.value) || 0 }); },
  onEnabledChange(e) { this.setData({ 'form.enabled': e.detail.value }); },

  async saveOffer() {
    const { form, editingId } = this.data;
    if (form.amount === '' || Number(form.amount) <= 0) { wx.showToast({ title: '请填写充值金额', icon: 'none' }); return; }
    const offer = { amount: Number(form.amount), gift: form.gift === '' ? 0 : Number(form.gift), sort: form.sort, enabled: form.enabled };
    try {
      if (editingId) { await callCloud('adminRechargeOffer', { action: 'update', offerId: editingId, offer }, { useCache: false }); }
      else { await callCloud('adminRechargeOffer', { action: 'add', offer }, { useCache: false }); }
      wx.showToast({ title: '保存成功', icon: 'success' });
      this.setData({ showModal: false }); clearCloudCache(); await this.loadOffers();
    } catch (err) { wx.showToast({ title: err.message || '保存失败', icon: 'none' }); }
  },

  async deleteOffer(e) {
    const id = e.currentTarget.dataset.id;
    const res = await wx.showModal({ title: '确认删除', content: '删除后不可恢复，是否继续？', confirmColor: '#dc2626' });
    if (!res.confirm) return;
    try { await callCloud('adminRechargeOffer', { action: 'delete', offerId: id }, { useCache: false }); wx.showToast({ title: '删除成功', icon: 'success' }); clearCloudCache(); await this.loadOffers(); }
    catch (err) { wx.showToast({ title: err.message || '删除失败', icon: 'none' }); }
  }
});
