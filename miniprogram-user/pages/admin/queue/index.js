const { callCloud } = require('../../../utils/cloud');

const STATUS_FILTERS = [
  { key: 'all', label: '全部' },
  { key: 'pending', label: '待确认' },
  { key: 'checked_in', label: '已到店' },
  { key: 'serving', label: '服务中' },
  { key: 'completed', label: '已完成' },
  { key: 'skipped', label: '过号' }
];

Page({
  data: {
    activeFilter: 'all',
    filters: STATUS_FILTERS,
    list: [],
    stats: {},
    currentServing: null,
    loading: true,
    scanning: false
  },

  async onShow() {
    await this.loadList();
  },

  async loadList() {
    this.setData({ loading: true });
    try {
      const res = await callCloud('queueManage', {
        action: 'list',
        status: this.data.activeFilter
      }, { useCache: false });
      this.setData({
        list: res.list || [],
        stats: res.stats || {},
        currentServing: res.currentServing || null,
        loading: false
      });
    } catch (err) {
      this.setData({ loading: false });
      wx.showToast({ title: err.message || '加载失败', icon: 'none' });
    }
  },

  switchFilter(e) {
    const key = e.currentTarget.dataset.key;
    this.setData({ activeFilter: key });
    this.loadList();
  },

  // 扫码核销
  async onScanCheckin() {
    if (this.data.scanning) return;
    this.setData({ scanning: true });
    try {
      const scanRes = await new Promise((resolve, reject) => {
        wx.scanCode({
          onlyFromCamera: false,
          success: resolve,
          fail: reject
        });
      });

      const appointmentId = scanRes.result;
      if (!appointmentId) {
        wx.showToast({ title: '扫描内容为空', icon: 'none' });
        return;
      }

      wx.showLoading({ title: '核销中...' });
      const res = await callCloud('queueManage', {
        action: 'checkin',
        appointmentId
      }, { useCache: false });
      wx.showToast({ title: res.message || '核销成功', icon: 'success' });
      await this.loadList();
    } catch (err) {
      if (err.errMsg && err.errMsg.includes('scanCode:fail')) {
        // 用户取消扫码，不报错
        return;
      }
      wx.showToast({ title: err.message || '核销失败', icon: 'none' });
    } finally {
      wx.hideLoading();
      this.setData({ scanning: false });
    }
  },

  // 叫号
  async onCall(e) {
    const { id } = e.currentTarget.dataset;
    try {
      wx.showLoading({ title: '叫号中...' });
      const res = await callCloud('queueManage', {
        action: 'call',
        appointmentId: id
      }, { useCache: false });
      wx.showToast({ title: res.message || '叫号成功', icon: 'success' });
      await this.loadList();
    } catch (err) {
      wx.showToast({ title: err.message || '叫号失败', icon: 'none' });
    } finally {
      wx.hideLoading();
    }
  },

  // 完成服务
  async onComplete(e) {
    const { id } = e.currentTarget.dataset;
    try {
      wx.showLoading({ title: '处理中...' });
      const res = await callCloud('queueManage', {
        action: 'complete',
        appointmentId: id
      }, { useCache: false });
      wx.showToast({ title: res.message || '已完成', icon: 'success' });
      await this.loadList();
    } catch (err) {
      wx.showToast({ title: err.message || '操作失败', icon: 'none' });
    } finally {
      wx.hideLoading();
    }
  },

  // 过号
  async onSkip(e) {
    const { id } = e.currentTarget.dataset;
    wx.showModal({
      title: '确认过号',
      content: '确定将此预约标记为过号吗？过号后可重新叫号。',
      success: async (r) => {
        if (!r.confirm) return;
        try {
          wx.showLoading({ title: '处理中...' });
          const res = await callCloud('queueManage', {
            action: 'skip',
            appointmentId: id
          }, { useCache: false });
          wx.showToast({ title: res.message || '已过号', icon: 'success' });
          await this.loadList();
        } catch (err) {
          wx.showToast({ title: err.message || '操作失败', icon: 'none' });
        } finally {
          wx.hideLoading();
        }
      }
    });
  }
});
