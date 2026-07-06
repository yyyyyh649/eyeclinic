/**
 * 首页业务逻辑
 * @module pages/index
 */

const { callCloud } = require('../../utils/cloud');
const skeleton = require('../../utils/skeleton');
const imageOptimizer = require('../../utils/imageOptimizer');

/**
 * 将会员等级转换为文本
 * @param {number} level - 会员等级 (1-4)
 * @returns {string} 会员等级文本
 */
function levelToText(level) {
  // 等级编号统一：0=普通 / 1=银卡 / 2=金卡 / 3=钻石
  const map = { 0: '普通会员', 1: '银卡会员', 2: '金卡会员', 3: '钻石会员' };
  return map[level] || '普通会员';
}

Page({
  /**
   * 页面的初始数据
   */
  data: {
    stores: getApp().globalData.stores || [],
    member: {
      levelText: '普通会员',
      points: 0,
      balance: 0
    },
    loading: true,                     // 页面加载状态
    loadingMember: true,             // 会员信息加载状态
    loadingStores: true,            // 门店信息加载状态
    loadingQuickItems: true,         // 快捷入口加载状态
    loadingBanner: true,            // 轮播图加载状态
    banners: []                     // 轮播图数据
  },

  /**
   * 生命周期函数--监听页面加载
   */
  async onLoad() {
    // 显示骨架屏
    this.showSkeleton();

    // 预加载关键资源
    this.preloadResources();
  },

  async onShow() {
    try {
      const app = getApp();
      // ensureRole 内部已调用 login，直接复用结果，不重复调用
      const role = await app.ensureRole();
      if (role === 'staff') {
        wx.reLaunch({ url: '/pages/admin/overview/index' });
        return;
      }

      // 从 globalData 读取已缓存的用户信息，减少云函数调用
      const user = app.globalData.userInfo || {};
      this.setData({
        member: {
          levelText: levelToText(user.level),
          points: user.points || 0,
          balance: user.balance || 0
        }
      });

      // 延迟加载非关键数据
      this.loadMemberInfo();
      this.loadStoreInfo();

      // 优化加载顺序：按优先级加载
      this.loadContentWithPriority();

      // 隐藏骨架屏
      setTimeout(() => {
        this.setData({ loading: false });
      }, 300);
    } catch (err) {
      // 未登录时静默降级，不影响页面展示
      setTimeout(() => {
        this.setData({ loading: false });
      }, 300);
    }
  },

  /**
   * 显示骨架屏
   * 在数据加载期间显示骨架屏提升用户体验
   */
  showSkeleton() {
    // 创建骨架屏数据
    this.setData({
      loading: true,
      loadingMember: true,
      loadingStores: true,
      loadingQuickItems: true,
      loadingBanner: true
    });
  },

  /**
   * 预加载关键资源
   * 使用imageOptimizer预加载轮播图图片
   */
  preloadResources() {
    // 预加载轮播图图片
    const banners = getApp().globalData.banners || [];
    const imageUrls = banners.map(banner => banner.image).filter(Boolean);
    imageOptimizer.preloadImages(imageUrls);
  },

  loadContentWithPriority() {
    // 按优先级加载内容
    this.loadBannerContent(); // 最高优先级
    setTimeout(() => this.loadQuickItems(), 100); // 快速入口
    setTimeout(() => this.loadMemberContent(), 200); // 会员信息
    setTimeout(() => this.loadStoreContent(), 300); // 门店信息
  },

  loadBannerContent() {
    const app = getApp();
    const banners = app.globalData.banners;

    // 如果 globalData 中已有 banners，直接使用
    if (banners && banners.length > 0) {
      this.setData({ banners, loadingBanner: false });
      return;
    }

    // 否则从云函数加载
    callCloud('listBanners').then(res => {
      const list = res.list || [];
      app.globalData.banners = list;
      this.setData({ banners: list, loadingBanner: false });
    }).catch(() => {
      this.setData({ banners: [], loadingBanner: false });
    });
  },

  loadQuickItems() {
    this.setData({ loadingQuickItems: false });
  },

  loadMemberContent() {
    this.setData({ loadingMember: false });
  },

  loadStoreContent() {
    this.setData({ loadingStores: false });
  },

  // 图片懒加载
  lazyLoadImage(element, url) {
    if (!url) return;
    imageOptimizer.lazyLoadImage(element, url);
  },

  async loadMemberInfo() {
    try {
      const app = getApp();
      const user = app.globalData.userInfo || {};

      // 延迟加载会员信息，提升首屏速度
      setTimeout(() => {
        this.setData({
          member: {
            levelText: levelToText(user.level),
            points: user.points || 0,
            balance: user.balance || 0
          },
          loadingMember: false
        });
      }, 300);
    } catch (err) {
      this.setData({ loadingMember: false });
    }
  },

  async loadStoreInfo() {
    try {
      // 延迟加载门店信息
      setTimeout(() => {
        const app = getApp();
        this.setData({
          stores: app.globalData.stores || [],
          loadingStores: false
        });
      }, 200);
    } catch (err) {
      this.setData({ loadingStores: false });
    }
  }
});
