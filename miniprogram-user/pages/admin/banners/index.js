const { callCloud } = require('../../../utils/cloud');

const EMPTY_BANNER = { image_url: '', link: '', link_type: 'none', sort: 0, enabled: true };

Page({
  data: {
    list: [], loading: false, showModal: false, editingId: '', form: { ...EMPTY_BANNER }
  },

  async onShow() {
    const app = getApp();
    if (!app.globalData.staff) { wx.showToast({ title: '无管理权限', icon: 'none' }); return; }
    await this.loadBanners();
  },

  async loadBanners() {
    this.setData({ loading: true });
    try {
      const res = await callCloud('adminBanner', { action: 'list' }, { useCache: false });
      this.setData({ list: res.list || [], loading: false });
    } catch (err) { this.setData({ loading: false }); wx.showToast({ title: err.message || '读取失败', icon: 'none' }); }
  },

  openAdd() { this.setData({ showModal: true, editingId: '', form: { ...EMPTY_BANNER, sort: this.data.list.length } }); },
  openEdit(e) {
    const item = e.currentTarget.dataset.item;
    this.setData({ showModal: true, editingId: item._id, form: { image_url: item.image_url || '', link: item.link || '', link_type: item.link_type || 'none', sort: item.sort || 0, enabled: item.enabled !== false } });
  },
  closeModal() { this.setData({ showModal: false }); },
  onInput(e) { const { field } = e.currentTarget.dataset; this.setData({ [`form.${field}`]: e.detail.value }); },
  onSortInput(e) { this.setData({ 'form.sort': parseInt(e.detail.value) || 0 }); },
  onEnabledChange(e) { this.setData({ 'form.enabled': e.detail.value }); },
  onLinkTypeChange(e) { this.setData({ 'form.link_type': e.detail.value }); },

  async saveBanner() {
    const { form, editingId } = this.data;
    if (!form.image_url.trim()) { wx.showToast({ title: '请填写图片地址', icon: 'none' }); return; }
    const banner = { image_url: form.image_url.trim(), link: form.link.trim(), link_type: form.link_type, sort: form.sort, enabled: form.enabled };
    try {
      if (editingId) { await callCloud('adminBanner', { action: 'update', bannerId: editingId, banner }, { useCache: false }); }
      else { await callCloud('adminBanner', { action: 'add', banner }, { useCache: false }); }
      wx.showToast({ title: '保存成功', icon: 'success' });
      this.setData({ showModal: false }); await this.loadBanners();
    } catch (err) { wx.showToast({ title: err.message || '保存失败', icon: 'none' }); }
  },

  async deleteBanner(e) {
    const id = e.currentTarget.dataset.id;
    const res = await wx.showModal({ title: '确认删除', content: '删除后不可恢复，是否继续？', confirmColor: '#dc2626' });
    if (!res.confirm) return;
    try { await callCloud('adminBanner', { action: 'delete', bannerId: id }, { useCache: false }); wx.showToast({ title: '删除成功', icon: 'success' }); await this.loadBanners(); }
    catch (err) { wx.showToast({ title: err.message || '删除失败', icon: 'none' }); }
  }
});
