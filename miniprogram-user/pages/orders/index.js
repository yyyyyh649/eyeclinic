const { callCloud } = require('../../utils/cloud');

const STATUS_MAP = {
  pending: '待处理',
  completed: '已完成',
  cancelled: '已取消'
};

Page({
  data: {
    list: [],
    page: 1,
    pageSize: 20,
    hasMore: false,
    loading: false,
    loadingMore: false
  },

  onLoad() {
    this.loadList();
  },

  onShow() {
    // 每次显示时刷新第一页
    if (this.data.list.length > 0) {
      this.setData({ page: 1 });
      this.loadList();
    }
  },

  async loadList() {
    if (this.data.loading) return;
    this.setData({ loading: true });
    try {
      const res = await callCloud('getMyOrders', {
        page: 1,
        pageSize: this.data.pageSize
      }, { useCache: false });
      const list = (res.list || []).map(item => ({
        ...item,
        statusText: STATUS_MAP[item.status] || item.status,
        totalText: this.formatMoney(item.total)
      }));
      this.setData({
        list,
        page: 1,
        hasMore: res.hasMore || false,
        loading: false
      });
    } catch (err) {
      this.setData({ loading: false });
      wx.showToast({ title: err.message || '加载失败', icon: 'none' });
    }
  },

  async loadMore() {
    if (this.data.loadingMore || !this.data.hasMore) return;
    this.setData({ loadingMore: true });
    try {
      const nextPage = this.data.page + 1;
      const res = await callCloud('getMyOrders', {
        page: nextPage,
        pageSize: this.data.pageSize
      }, { useCache: false });
      const newList = (res.list || []).map(item => ({
        ...item,
        statusText: STATUS_MAP[item.status] || item.status,
        totalText: this.formatMoney(item.total)
      }));
      this.setData({
        list: this.data.list.concat(newList),
        page: nextPage,
        hasMore: res.hasMore || false,
        loadingMore: false
      });
    } catch (err) {
      this.setData({ loadingMore: false });
      wx.showToast({ title: '加载更多失败', icon: 'none' });
    }
  },

  onPullDownRefresh() {
    this.loadList().then(() => {
      wx.stopPullDownRefresh();
    });
  },

  onReachBottom() {
    this.loadMore();
  },

  formatMoney(fen) {
    const n = Number(fen || 0);
    return (n / 100).toFixed(2);
  }
});
