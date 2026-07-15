const { callCloud, clearCloudCache } = require('../../../utils/cloud');

const EMPTY_PRODUCT = { name: '', coverImage: '', subtitle: '', category_id: '', price: '', sales: 0, sort: 0, status: 'on' };

Page({
  data: {
    list: [], categories: [], loading: false, showModal: false, editingId: '', keyword: '', form: { ...EMPTY_PRODUCT }
  },

  async onShow() {
    const app = getApp();
    if (!app.globalData.staff) { wx.showToast({ title: '无管理权限', icon: 'none' }); return; }
    await this.loadCategories();
    await this.loadProducts();
  },

  async loadCategories() {
    try {
      const res = await callCloud('listCategories', {}, { useCache: true });
      const cats = (res.list || []).map(c => ({ id: c._id || c.id, name: c.name }));
      this.setData({ categories: cats });
    } catch (err) {}
  },

  async loadProducts() {
    this.setData({ loading: true });
    try {
      const res = await callCloud('adminProduct', { action: 'list', keyword: this.data.keyword }, { useCache: false });
      this.setData({ list: res.list || [], loading: false });
    } catch (err) { this.setData({ loading: false }); wx.showToast({ title: err.message || '读取失败', icon: 'none' }); }
  },

  onSearchInput(e) { this.setData({ keyword: e.detail.value }); },
  onSearch() { this.loadProducts(); },

  openAdd() { this.setData({ showModal: true, editingId: '', form: { ...EMPTY_PRODUCT, sort: this.data.list.length } }); },
  openEdit(e) {
    const item = e.currentTarget.dataset.item;
    this.setData({ showModal: true, editingId: item._id, form: { name: item.name || '', coverImage: item.coverImage || '', subtitle: item.subtitle || '', category_id: item.category_id || '', price: item.price !== undefined ? String(item.price) : '', sales: item.sales || 0, sort: item.sort || 0, status: item.status === 'off' ? 'off' : 'on' } });
  },
  closeModal() { this.setData({ showModal: false }); },
  onInput(e) { const { field } = e.currentTarget.dataset; this.setData({ [`form.${field}`]: e.detail.value }); },
  onNumberInput(e) { const { field } = e.currentTarget.dataset; const value = e.detail.value; this.setData({ [`form.${field}`]: field === 'price' ? value : (parseInt(value) || 0) }); },
  onCategoryChange(e) { const index = parseInt(e.detail.value); const category = this.data.categories[index]; this.setData({ 'form.category_id': category ? category.id : '' }); },
  onStatusChange(e) { this.setData({ 'form.status': e.detail.value ? 'on' : 'off' }); },

  async saveProduct() {
    const { form, editingId } = this.data;
    if (!form.name.trim()) { wx.showToast({ title: '请填写商品名称', icon: 'none' }); return; }
    const product = { name: form.name.trim(), coverImage: form.coverImage.trim(), subtitle: form.subtitle.trim(), category_id: form.category_id, price: form.price === '' ? 0 : Number(form.price), sales: form.sales, sort: form.sort, status: form.status };
    try {
      if (editingId) { await callCloud('adminProduct', { action: 'update', productId: editingId, product }, { useCache: false }); }
      else { await callCloud('adminProduct', { action: 'add', product }, { useCache: false }); }
      wx.showToast({ title: '保存成功', icon: 'success' });
      this.setData({ showModal: false }); clearCloudCache(); await this.loadProducts();
    } catch (err) { wx.showToast({ title: err.message || '保存失败', icon: 'none' }); }
  },

  async deleteProduct(e) {
    const id = e.currentTarget.dataset.id;
    const res = await wx.showModal({ title: '确认删除', content: '删除后不可恢复，是否继续？', confirmColor: '#dc2626' });
    if (!res.confirm) return;
    try { await callCloud('adminProduct', { action: 'delete', productId: id }, { useCache: false }); wx.showToast({ title: '删除成功', icon: 'success' }); clearCloudCache(); await this.loadProducts(); }
    catch (err) { wx.showToast({ title: err.message || '删除失败', icon: 'none' }); }
  }
});
