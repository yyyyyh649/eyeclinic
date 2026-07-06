const { callCloud } = require('../../utils/cloud');

Page({
  data: {
    list: []
  },

  async onShow() {
    try {
      const res = await callCloud('getArchives');
      this.setData({ list: res.list || [] });
    } catch (err) {
      wx.showToast({ title: err.message || '读取失败', icon: 'none' });
    }
  }
});
