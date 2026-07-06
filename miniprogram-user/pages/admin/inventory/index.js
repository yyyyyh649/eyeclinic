const { callCloud } = require('../../../utils/cloud');

Page({
  data: {
    list: [],
    logs: [],
    selectedSkuId: '',
    qty: '',
    remark: ''
  },

  async onShow() {
    const app = getApp();
    if (!app.globalData.staff) {
      wx.showToast({ title: '无管理权限', icon: 'none' });
      return;
    }
    await this.loadAll();
  },

  async loadAll() {
    try {
      const [invRes, logRes] = await Promise.all([
        callCloud('listInventory'),
        callCloud('listStockLogs')
      ]);
      this.setData({ list: invRes.list || [], logs: logRes.list || [] });
    } catch (err) {
      wx.showToast({ title: err.message || '读取库存失败', icon: 'none' });
    }
  },

  selectSku(e) {
    this.setData({ selectedSkuId: e.currentTarget.dataset.id });
  },

  onQtyInput(e) {
    this.setData({ qty: e.detail.value || '' });
  },

  onRemarkInput(e) {
    this.setData({ remark: e.detail.value || '' });
  },

  async stockIn() {
    await this.handleStock('stockIn');
  },

  async stockOut() {
    await this.handleStock('stockOut');
  },

  async handleStock(fnName) {
    const qty = Number(this.data.qty || 0);
    if (!this.data.selectedSkuId || qty <= 0) {
      wx.showToast({ title: '请选择商品并填写数量', icon: 'none' });
      return;
    }
    try {
      await callCloud(fnName, {
        sku_id: this.data.selectedSkuId,
        qty,
        remark: this.data.remark
      });
      wx.showToast({ title: fnName === 'stockIn' ? '入库成功' : '出库成功' });
      this.setData({ qty: '', remark: '' });
      await this.loadAll();
    } catch (err) {
      wx.showToast({ title: err.message || '库存操作失败', icon: 'none' });
    }
  }
});
