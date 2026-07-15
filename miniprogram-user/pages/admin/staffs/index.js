const { callCloud, clearCloudCache } = require('../../../utils/cloud');

const EMPTY_STAFF = {
  openid: '',
  name: '',
  phone: '',
  role: 'staff',
  store_id: 'store_001',
  status: 1
};

const ROLE_OPTIONS = [
  { value: 'staff', label: '店员' },
  { value: 'owner', label: '店长' }
];

Page({
  data: {
    list: [],
    stores: [],
    loading: false,
    showModal: false,
    editingId: '',
    form: { ...EMPTY_STAFF },
    roleOptions: ROLE_OPTIONS
  },

  async onShow() {
    const app = getApp();
    const staff = app.globalData.staff;
    if (!staff || staff.role !== 'owner') {
      wx.showToast({ title: '仅店长可操作', icon: 'none' });
      return;
    }
    this.setData({ stores: app.globalData.stores || [] });
    await this.loadStaff();
  },

  async loadStaff() {
    this.setData({ loading: true });
    try {
      const res = await callCloud('adminStaff', { action: 'list' }, { useCache: false });
      this.setData({ list: res.list || [], loading: false });
    } catch (err) {
      this.setData({ loading: false });
      wx.showToast({ title: err.message || '读取失败', icon: 'none' });
    }
  },

  openAdd() {
    this.setData({ showModal: true, editingId: '', form: { ...EMPTY_STAFF } });
  },

  openEdit(e) {
    const item = e.currentTarget.dataset.item;
    this.setData({
      showModal: true,
      editingId: item._id,
      form: {
        openid: item.openid || '',
        name: item.name || '',
        phone: item.phone || '',
        role: item.role || 'staff',
        store_id: item.store_id || 'store_001',
        status: item.status === 0 || item.status === 'disabled' ? 0 : 1
      }
    });
  },

  closeModal() { this.setData({ showModal: false }); },

  onInput(e) {
    const { field } = e.currentTarget.dataset;
    this.setData({ [`form.${field}`]: e.detail.value });
  },

  onRoleChange(e) {
    const index = parseInt(e.detail.value);
    this.setData({ 'form.role': ROLE_OPTIONS[index].value });
  },

  onStoreChange(e) {
    const index = parseInt(e.detail.value);
    const store = this.data.stores[index];
    this.setData({ 'form.store_id': store ? store.id : 'store_001' });
  },

  onStatusChange(e) {
    this.setData({ 'form.status': e.detail.value ? 1 : 0 });
  },

  async saveStaff() {
    const { form, editingId } = this.data;
    if (!form.name.trim()) { wx.showToast({ title: '请填写店员姓名', icon: 'none' }); return; }
    if (!editingId && !form.openid.trim()) { wx.showToast({ title: '请填写 openid', icon: 'none' }); return; }
    const staff = { name: form.name.trim(), phone: form.phone.trim(), role: form.role, store_id: form.store_id, status: form.status };
    if (!editingId) staff.openid = form.openid.trim();
    try {
      if (editingId) {
        await callCloud('adminStaff', { action: 'update', staffId: editingId, staff }, { useCache: false });
      } else {
        await callCloud('adminStaff', { action: 'add', staff }, { useCache: false });
      }
      wx.showToast({ title: '保存成功', icon: 'success' });
      this.setData({ showModal: false });
      clearCloudCache();
      await this.loadStaff();
    } catch (err) {
      wx.showToast({ title: err.message || '保存失败', icon: 'none' });
    }
  },

  async deleteStaff(e) {
    const id = e.currentTarget.dataset.id;
    const res = await wx.showModal({ title: '确认删除', content: '删除后该账号将失去店员权限，是否继续？', confirmColor: '#dc2626' });
    if (!res.confirm) return;
    try {
      await callCloud('adminStaff', { action: 'delete', staffId: id }, { useCache: false });
      wx.showToast({ title: '删除成功', icon: 'success' });
      clearCloudCache();
      await this.loadStaff();
    } catch (err) {
      wx.showToast({ title: err.message || '删除失败', icon: 'none' });
    }
  }
});
