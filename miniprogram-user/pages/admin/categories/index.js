const { callCloud, clearCloudCache } = require('../../../utils/cloud');

const EMPTY_CATEGORY = { name: '', sort: 0, enabled: true };

Page({
  data: {
    list: [], loading: false, showModal: false, editingId: '', form: { ...EMPTY_CATEGORY }
  },

  async onShow() {
    const app = getApp();
    if (!app.globalData.staff) { wx.showToast({ title: '无管理权限', icon: 'none' }); return; }
    await this.loadCategories();
  },

  async loadCategories() {
    this.setData({ loading: true });
    try {
      const res = await callCloud('adminCategory', { action: 'list' }, { useCache: false });
      this.setData({ list: res.list || [], loading: false });
    } catch (err) { this.setData({ loading: false }); wx.showToast({ title: err.message || '读取失败', icon: 'none' }); }
  },

  openAdd() { this.setData({ showModal: true, editingId: '', form: { ...EMPTY_CATEGORY, sort: this.data.list.length } }); },
  openEdit(e) {
    const item = e.currentTarget.dataset.item;
    this.setData({ showModal: true, editingId: item._id, form: { name: item.name || '', sort: item.sort || 0, enabled: item.enabled !== false } });
  },
  closeModal() { this.setData({ showModal: false }); },
  onInput(e) { const { field } = e.currentTarget.dataset; this.setData({ [`form.${field}`]: e.detail.value }); },
  onSortInput(e) { this.setData({ 'form.sort': parseInt(e.detail.value) || 0 }); },
  onEnabledChange(e) { this.setData({ 'form.enabled': e.detail.value }); },

  async saveCategory() {
    const { form, editingId } = this.data;
    if (!form.name.trim()) { wx.showToast({ title: '请填写分类名称', icon: 'none' }); return; }
    const category = { name: form.name.trim(), sort: form.sort, enabled: form.enabled };
    try {
      if (editingId) { await callCloud('adminCategory', { action: 'update', categoryId: editingId, category }, { useCache: false }); }
      else { await callCloud('adminCategory', { action: 'add', category }, { useCache: false }); }
      wx.showToast({ title: '保存成功', icon: 'success' });
      this.setData({ showModal: false }); clearCloudCache(); await this.loadCategories();
    } catch (err) { wx.showToast({ title: err.message || '保存失败', icon: 'none' }); }
  },

  async deleteCategory(e) {
    const id = e.currentTarget.dataset.id;
    const res = await wx.showModal({ title: '确认删除', content: '删除后不可恢复，是否继续？', confirmColor: '#dc2626' });
    if (!res.confirm) return;
    try { await callCloud('adminCategory', { action: 'delete', categoryId: id }, { useCache: false }); wx.showToast({ title: '删除成功', icon: 'success' }); clearCloudCache(); await this.loadCategories(); }
    catch (err) { wx.showToast({ title: err.message || '删除失败', icon: 'none' }); }
  }
});
