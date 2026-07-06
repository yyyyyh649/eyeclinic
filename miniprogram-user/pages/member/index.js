const { callCloud } = require('../../utils/cloud');

// 会员等级配置（4级）
const LEVEL_CONFIG = {
  0: { text: '普通会员', threshold: 0, nextThreshold: 500 },
  1: { text: '银卡会员', threshold: 500, nextThreshold: 2000, cls: 'silver' },
  2: { text: '金卡会员', threshold: 2000, nextThreshold: 8000, cls: 'gold' },
  3: { text: '钻石会员', threshold: 8000, nextThreshold: Infinity, cls: 'diamond' }
};

// 各等级权益
const BENEFITS = {
  1: [
    { name: '折扣优惠', value: '9.5折' },
    { name: '生日礼', value: '50积分', highlight: true },
    { name: '积分倍率', value: '1.2倍' },
    { name: '免费验光', value: '每年2次' },
    { name: '镜架清洗', value: '免费' }
  ],
  2: [
    { name: '折扣优惠', value: '9折' },
    { name: '生日礼', value: '200积分', highlight: true },
    { name: '积分倍率', value: '1.5倍' },
    { name: '免费验光', value: '不限次' },
    { name: '镜架清洗', value: '免费' },
    { name: '换镜片优惠', value: '减50元' }
  ],
  3: [
    { name: '折扣优惠', value: '8.5折' },
    { name: '生日礼', value: '500积分', highlight: true },
    { name: '积分倍率', value: '2倍', highlight: true },
    { name: '免费验光', value: '不限次' },
    { name: '镜架清洗', value: '免费' },
    { name: '换镜片优惠', value: '减100元' },
    { name: '专属客服', value: '1对1', highlight: true }
  ]
};

Page({
  data: {
    levelText: '普通会员',
    levelClass: '',
    points: 0,
    balance: 0,
    growthPercent: 0,
    nextNeed: 500,
    nextLevelText: '银卡会员',
    activeLevel: 1,
    currentBenefits: BENEFITS[1],
    orders: [],
    topups: []
  },

  async onShow() {
    try {
      const res = await callCloud('getMemberDetail');
      const user = res.user || {};
      const level = user.level || 0;
      const points = user.points || 0;
      const config = LEVEL_CONFIG[level] || LEVEL_CONFIG[0];
      const nextConfig = LEVEL_CONFIG[level + 1];

      let growthPercent = 0, nextNeed = 0, nextLevelText = '已满级';
      if (nextConfig && nextConfig.threshold !== Infinity) {
        growthPercent = Math.min(100, ((points - config.threshold) / (nextConfig.threshold - config.threshold)) * 100);
        nextNeed = Math.max(0, nextConfig.threshold - points);
        nextLevelText = nextConfig.text;
      } else {
        growthPercent = 100;
      }

      this.setData({
        levelText: config.text,
        levelClass: config.cls || '',
        points,
        balance: user.balance || 0,
        growthPercent,
        nextNeed,
        nextLevelText,
        orders: res.orders || [],
        topups: res.topups || []
      });
    } catch (err) {
      wx.showToast({ title: err.message || '加载失败', icon: 'none' });
    }
  },

  switchLevel(e) {
    const level = Number(e.currentTarget.dataset.level);
    this.setData({
      activeLevel: level,
      currentBenefits: BENEFITS[level] || []
    });
  }
});
