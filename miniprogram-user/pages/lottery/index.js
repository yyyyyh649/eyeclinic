const { callCloud } = require('../../utils/cloud');

Page({
  data: {
    prizes: [
      { id: 1, name: '全场8折券', icon: '🎫', probability: 0.1 },
      { id: 2, name: '免费清洗', icon: '🧹', probability: 0.25 },
      { id: 3, name: '眼镜布', icon: '🧴', probability: 0.25 },
      { id: 4, name: '眼镜盒', icon: '📦', probability: 0.15 },
      { id: 5, name: '10积分', icon: '⭐', probability: 0.15 },
      { id: 6, name: '谢谢参与', icon: '🙏', probability: 0.1 }
    ],
    hasDrawnToday: false,
    isDrawing: false,
    highlightIndex: -1,
    selectedIndex: -1,
    showResult: false,
    resultPrize: null,
    myPrizes: []
  },

  onLoad() {
    this.checkTodayLottery();
    this.loadMyPrizes();
  },

  onShow() {
    this.loadMyPrizes();
  },

  async checkTodayLottery() {
    try {
      const res = await callCloud('lottery', { action: 'checkToday' }, false);
      if (res && res.success) {
        this.setData({ hasDrawnToday: res.data.hasDrawn });
      }
    } catch (e) {}
  },

  async loadMyPrizes() {
    try {
      const res = await callCloud('lottery', { action: 'getMyPrizes' }, false);
      if (res && res.success) {
        const prizes = res.data.prizes || [];
        const now = new Date();
        const processedPrizes = prizes.map(p => {
          const expireDate = new Date(p.expireAt);
          const diffTime = expireDate - now;
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          return {
            ...p,
            expireDays: Math.max(0, diffDays),
            isExpired: diffDays <= 0 && !p.isUsed
          };
        });

        processedPrizes.sort((a, b) => {
          if (!a.isUsed && !a.isExpired && (b.isUsed || b.isExpired)) return -1;
          if ((a.isUsed || a.isExpired) && !b.isUsed && !b.isExpired) return 1;
          return 0;
        });

        this.setData({ myPrizes: processedPrizes });
      }
    } catch (e) {}
  },

  async startDraw() {
    if (this.data.hasDrawnToday || this.data.isDrawing) return;

    this.setData({ isDrawing: true });

    try {
      const res = await callCloud('lottery', { action: 'draw' }, false);
      if (res && res.success) {
        this.animateDraw(res.data.prizeIndex, res.data.prize);
      } else {
        wx.showToast({ title: res.message || '抽奖失败', icon: 'none' });
        this.setData({ isDrawing: false });
      }
    } catch (e) {
      this.setData({ isDrawing: false });
    }
  },

  animateDraw(targetIndex, prize) {
    let count = 0;
    const maxCount = 20 + targetIndex;
    let currentIndex = 0;
    let speed = 50;

    const animate = () => {
      this.setData({ highlightIndex: currentIndex });

      if (count >= maxCount) {
        this.setData({
          selectedIndex: targetIndex,
          highlightIndex: -1,
          isDrawing: false,
          hasDrawnToday: true
        });

        setTimeout(() => {
          this.showPrizeResult(prize);
        }, 300);
        return;
      }

      count++;
      currentIndex = (currentIndex + 1) % this.data.prizes.length;

      if (count > maxCount - 6) {
        speed += 50;
      }

      setTimeout(animate, speed);
    };

    animate();
  },

  showPrizeResult(prize) {
    const expireDate = new Date();
    expireDate.setDate(expireDate.getDate() + 3);
    const dateStr = `${expireDate.getFullYear()}-${String(expireDate.getMonth() + 1).padStart(2, '0')}-${String(expireDate.getDate()).padStart(2, '0')}`;

    this.setData({
      showResult: true,
      resultPrize: { ...prize, expireDate: dateStr }
    });

    this.loadMyPrizes();
  },

  closeResult() {
    this.setData({ showResult: false });
  }
});
