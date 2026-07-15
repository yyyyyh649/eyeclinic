const { callCloud, clearCloudCache } = require('../../../utils/cloud');

const EMPTY_PRIZE = { name: '', icon: '🎁', probability: '', stock: -1, sort: 0, enabled: true };

Page({
  data: {
    list: [], loading: false, showModal: false, editingId: '', form: { ...EMPTY_PRIZE }
  },

  async onShow() {
    const app = getApp();
    if (!app.globalData.staff) { wx.showToast({ title: '无管理权限', icon: 'none' }); return; }
    await this.loadPrizes();
  },

  async loadPrizes() {
    this.setData({ loading: true });
    try {
      const res = await callCloud('adminPrize', { action: 'list' }, { useCache: false });
      this.setData({ list: res.list || [], loading: false });
    } catch (err) { this.setData({ loading: false }); wx.showToast({ title: err.message || '读取失败', icon: 'none' }); }
  },

  openAdd() { this.setData({ showModal: true, editingId: '', form: { ...EMPTY_PRIZE, sort: this.data.list.length } }); },
  openEdit(e) {
    const item = e.currentTarget.dataset.item;
    this.setData({ showModal: true, editingId: item._id, form: { name: item.name || '', icon: item.icon || '🎁', probability: item.probability !== undefined ? String(item.probability) : '', stock: item.stock !== undefined ? item.stock : -1, sort: item.sort || 0, enabled: item.enabled !== false } });
  },
  closeModal() { this.setData({ showModal: false }); },
  onInput(e) { const { field } = e.currentTarget.dataset; this.setData({ [`form.${field}`]: e.detail.value }); },
  onNumberInput(e) { const { field } = e.currentTarget.dataset; this.setData({ [`form.${field}`]: e.detail.value }); },
  onStockInput(e) { const value = e.detail.value; this.setData({ 'form.stock': value === '' ? -1 : (parseInt(value) || 0) }); },
  onSortInput(e) { this.setData({ 'form.sort': parseInt(e.detail.value) || 0 }); },
  onEnabledChange(e) { this.setData({ 'form.enabled': e.detail.value }); },

  async savePrize() {
    const { form, editingId } = this.data;
    if (!form.name.trim()) { wx.showToast({ title: '请填写奖品名称', icon: 'none' }); return; }
    const probability = form.probability === '' ? 0 : Number(form.probability);
    if (isNaN(probability) || probability < 0 || probability > 1) { wx.showToast({ title: '概率需在 0~1 之间', icon: 'none' }); return; }
    const prize = { name: form.name.trim(), icon: form.icon.trim() || '🎁', probability, stock: form.stock, sort: form.sort, enabled: form.enabled };
    try {
      if (editingId) { await callCloud('adminPrize', { action: 'update', prizeId: editingId, prize }, { useCache: false }); }
      else { await callCloud('adminPrize', { action: 'add', prize }, { useCache: false }); }
      wx.showToast({ title: '保存成功', icon: 'success' });
      this.setData({ showModal: false }); clearCloudCache(); await this.loadPrizes();
    } catch (err) { wx.showToast({ title: err.message || '保存失败', icon: 'none' }); }
  },

  async deletePrize(e) {
    const id = e.currentTarget.dataset.id;
    const res = await wx.showModal({ title: '确认删除', content: '删除后不可恢复，是否继续？', confirmColor: '#dc2626' });
    if (!res.confirm) return;
    try { await callCloud('adminPrize', { action: 'delete', prizeId: id }, { useCache: false }); wx.showToast({ title: '删除成功', icon: 'success' }); clearCloudCache(); await this.loadPrizes(); }
    catch (err) { wx.showToast({ title: err.message || '删除失败', icon: 'none' }); }
  }
});
