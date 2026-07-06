// 产品缓存管理器
class ProductCache {
  constructor() {
    this.cache = {};
    this.maxSize = 100;
    this.currentSize = 0;
    this.loadingPromises = {};
  }

  _getCacheKey(category, sortType, page) {
    return `${category}_${sortType}_${page}`;
  }

  _evict() {
    const keys = Object.keys(this.cache);
    if (keys.length > this.maxSize) {
      const oldestKey = keys[0];
      delete this.cache[oldestKey];
      this.currentSize--;
    }
  }

  async preloadProducts(category, sortType, page = 1) {
    const cacheKey = this._getCacheKey(category, sortType, page);
    if (this.cache[cacheKey]) {
      return this.cache[cacheKey];
    }

    if (this.loadingPromises[cacheKey]) {
      return this.loadingPromises[cacheKey];
    }

    const promise = new Promise(async (resolve, reject) => {
      try {
        const res = await wx.cloud.callFunction({
          name: 'listProducts',
          data: {
            category,
            sortType,
            page,
            pageSize: 10
          }
        });
        this.cache[cacheKey] = res.result.list || [];
        this.currentSize++;
        this._evict();
        resolve(this.cache[cacheKey]);
      } catch (err) {
        reject(err);
      } finally {
        delete this.loadingPromises[cacheKey];
      }
    });

    this.loadingPromises[cacheKey] = promise;
    return promise;
  }

  get(category, sortType, page) {
    return this.cache[this._getCacheKey(category, sortType, page)];
  }

  clear() {
    this.cache = {};
    this.loadingPromises = {};
    this.currentSize = 0;
  }
}

const productCache = new ProductCache();

module.exports = productCache;