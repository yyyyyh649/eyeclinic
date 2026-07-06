const { callCloud, clearCloudCache } = require('../../utils/cloud');
const productCache = require('../../utils/productCache');

Page({
  data: {
    categories: [{ id: 'all', name: '全部' }],
    activeCategory: 'all',
    sortType: 'default',
    list: [],
    page: 1,
    pageSize: 10,
    loading: false,
    noMore: false,
    refreshing: false,
    loadingCategories: false
  },

  onLoad() {
    this.loadCategories();
    this.loadProducts(true);
  },

  async loadCategories() {
    try {
      this.setData({ loadingCategories: true });
      const res = await callCloud('listCategories');
      const cats = (res.list || []).map(c => ({ id: c._id || c.id, name: c.name }));
      this.setData({ categories: [{ id: 'all', name: '全部' }, ...cats], loadingCategories: false });
    } catch (e) {
      this.setData({ loadingCategories: false });
      // 分类加载失败不影响商品列表
    }
  },

  switchCategory(e) {
    const id = e.currentTarget.dataset.id;
    this.setData({ activeCategory: id });
    // 切换分类时清除相关缓存
    productCache.clear();
    clearCloudCache();
    this.loadProducts(true);
  },

  changeSort(e) {
    let type = e.currentTarget.dataset.type;
    if (type === 'price-asc' && this.data.sortType === 'price-asc') {
      type = 'price-desc';
    }
    this.setData({ sortType: type });
    // 切换排序时清除缓存
    productCache.clear();
    clearCloudCache();
    this.loadProducts(true);
  },

  async loadProducts(reset = false) {
    if (this.data.loading) return;
    const page = reset ? 1 : this.data.page;
    this.setData({ loading: true });

    try {
      // 尝试从缓存获取
      const cacheKey = productCache._getCacheKey(
        this.data.activeCategory === 'all' ? undefined : this.data.activeCategory,
        this.data.sortType,
        page
      );
      const cachedList = productCache.get(
        this.data.activeCategory === 'all' ? undefined : this.data.activeCategory,
        this.data.sortType,
        page
      );

      if (cachedList) {
        const newItems = cachedList;
        this.setData({
          list: reset ? newItems : [...this.data.list, ...newItems],
          page: page + 1,
          noMore: newItems.length < this.data.pageSize,
          loading: false,
          refreshing: false
        });
        return;
      }

      // 缓存未命中，从云函数获取
      const res = await callCloud('listProducts', {
        category: this.data.activeCategory === 'all' ? undefined : this.data.activeCategory,
        sortType: this.data.sortType,
        page,
        pageSize: this.data.pageSize
      });
      const newItems = res.list || [];

      // 缓存结果
      productCache.cache[cacheKey] = newItems;

      this.setData({
        list: reset ? newItems : [...this.data.list, ...newItems],
        page: page + 1,
        noMore: newItems.length < this.data.pageSize,
        loading: false,
        refreshing: false
      });
    } catch (err) {
      this.setData({ loading: false, refreshing: false });
      wx.showToast({ title: '加载失败，请重试', icon: 'none' });
    }
  },

  loadMore() {
    if (!this.data.noMore && !this.data.loading) {
      this.loadProducts(false);
    }
  },

  onRefresh() {
    this.setData({ refreshing: true });
    this.loadProducts(true);
  }
});
