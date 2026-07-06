// 图片优化工具 — 适配微信小程序（无 DOM 操作）
class ImageOptimizer {
  constructor() {
    this.imageCache = new Map();
    this.loadingImages = new Set();
    this.maxCacheSize = 50;
  }

  /**
   * 预加载图片（使用 wx.getImageInfo 缓存图片信息）
   * @param {string[]} imageUrls - 图片URL列表
   */
  preloadImages(imageUrls) {
    imageUrls.forEach(url => {
      if (url && !this.imageCache.has(url) && !this.loadingImages.has(url)) {
        this.loadingImages.add(url);
        wx.getImageInfo({
          src: url,
          success: (info) => {
            this.imageCache.set(url, info);
            this.loadingImages.delete(url);
          },
          fail: () => {
            this.loadingImages.delete(url);
          }
        });
      }
    });
  }

  /**
   * 获取缓存图片信息
   * @param {string} url
   * @returns {object|undefined}
   */
  getCachedImage(url) {
    return this.imageCache.get(url);
  }

  /**
   * 清除过期缓存
   */
  clearCache() {
    if (this.imageCache.size > this.maxCacheSize) {
      const keysToDelete = Array.from(this.imageCache.keys()).slice(0, this.imageCache.size - this.maxCacheSize);
      keysToDelete.forEach(key => this.imageCache.delete(key));
    }
  }

  /**
   * 优化图片URL（添加云存储缩略图参数）
   * @param {string} url - 原始图片URL
   * @param {number} width - 目标宽度
   * @param {number} height - 目标高度
   * @returns {string} 优化后的URL
   */
  optimizeImageUrl(url, width = 400, height = 400) {
    if (!url) return '';

    // 如果URL已经包含尺寸参数，返回原URL
    if (url.includes('imageView')) {
      return url;
    }

    // 添加图片优化参数（腾讯云COS格式）
    const separator = url.includes('?') ? '&' : '?';
    return `${url}${separator}imageView2/2/w/${width}/h/${height}/q/75`;
  }

  /**
   * 懒加载图片 — 返回优化URL，由页面 setData 驱动渲染
   * 不再操作 DOM，改为返回 { url, loaded } 供 WXML 绑定
   * @param {string} url - 原始图片URL
   * @param {number} width
   * @param {number} height
   * @returns {Promise<{url: string, loaded: boolean}>}
   */
  lazyLoadImage(url, width = 400, height = 400) {
    if (!url) return Promise.resolve({ url: '', loaded: false });

    // 检查是否已经缓存
    if (this.imageCache.has(url)) {
      return Promise.resolve({ url: this.optimizeImageUrl(url, width, height), loaded: true });
    }

    // 加载图片并缓存
    const optimizedUrl = this.optimizeImageUrl(url, width, height);
    this.loadingImages.add(url);

    return new Promise((resolve) => {
      wx.getImageInfo({
        src: optimizedUrl,
        success: (info) => {
          this.imageCache.set(url, info);
          this.loadingImages.delete(url);
          resolve({ url: optimizedUrl, loaded: true });
        },
        fail: () => {
          this.loadingImages.delete(url);
          // 加载失败返回原始URL
          resolve({ url, loaded: false });
        }
      });
    });
  }
}

const imageOptimizer = new ImageOptimizer();

module.exports = imageOptimizer;
