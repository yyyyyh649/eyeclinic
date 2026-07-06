// 图片缓存管理器
class ImageCache {
  constructor() {
    this.cache = {};
    this.loadingPromises = {};
    this.maxSize = 50; // 最大缓存数量
    this.currentSize = 0;
  }

  // 生成缓存key
  _getCacheKey(url) {
    return url;
  }

  // 缓存淘汰
  _evict() {
    // 简单的FIFO淘汰策略
    const keys = Object.keys(this.cache);
    if (keys.length > this.maxSize) {
      const oldestKey = keys[0];
      delete this.cache[oldestKey];
      this.currentSize--;
    }
  }

  // 预加载图片
  preload(url) {
    if (this.cache[url]) {
      return Promise.resolve(this.cache[url]);
    }

    if (this.loadingPromises[url]) {
      return this.loadingPromises[url];
    }

    const promise = new Promise((resolve, reject) => {
      wx.getImageInfo({
        src: url,
        success: (res) => {
          this.cache[url] = res;
          this.currentSize++;
          this._evict();
          resolve(res);
        },
        fail: reject
      });
    });

    this.loadingPromises[url] = promise;
    return promise;
  }

  // 获取缓存图片信息
  get(url) {
    return this.cache[url];
  }

  // 清除缓存
  clear() {
    this.cache = {};
    this.loadingPromises = {};
    this.currentSize = 0;
  }
}

// 全局缓存实例
const imageCache = new ImageCache();

module.exports = imageCache;