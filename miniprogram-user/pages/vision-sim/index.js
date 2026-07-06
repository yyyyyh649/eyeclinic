// 近视/散光视觉模拟 - Canvas 多层叠加算法
Page({
  data: {
    hasImage: false,
    isSimulating: false,
    imagePath: '',
    currentMyopia: 300,
    currentAstigmatism: 0,
    currentAxis: 90,
    canvasWidth: 0,
    canvasHeight: 0
  },

  chooseImage() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempPath = res.tempFiles[0].tempFilePath;
        this.setData({ imagePath: tempPath, hasImage: true });
        wx.getImageInfo({
          src: tempPath,
          success: (info) => {
            const maxW = 350;
            const scale = maxW / info.width;
            this.setData({ canvasWidth: maxW, canvasHeight: Math.floor(info.height * scale) });
            this.drawVisionEffect();
          }
        });
      }
    });
  },

  drawVisionEffect() {
    const { imagePath, currentMyopia, currentAstigmatism, currentAxis, canvasWidth, canvasHeight } = this.data;
    if (!imagePath) return;

    const ctx = wx.createCanvasContext('visionCanvas', this);
    const w = canvasWidth || 350;
    const h = canvasHeight || 350;

    ctx.clearRect(0, 0, w, h);
    ctx.save();

    const blurRadius = Math.min(currentMyopia / 100, 15);

    if (blurRadius === 0 && currentAstigmatism === 0) {
      ctx.drawImage(imagePath, 0, 0, w, h);
    } else {
      ctx.drawImage(imagePath, 0, 0, w, h);
      ctx.restore();

      const layers = Math.max(1, Math.floor(blurRadius));
      for (let i = 0; i < layers; i++) {
        ctx.save();
        ctx.setGlobalAlpha(0.15);
        const offset = (i + 1) * 1.5;

        if (currentAstigmatism > 0) {
          const rad = currentAxis * Math.PI / 180;
          const astigFactor = 1 + currentAstigmatism / 300;
          const dx = Math.cos(rad) * offset * astigFactor;
          const dy = Math.sin(rad) * offset * astigFactor;
          ctx.drawImage(imagePath, dx, dy, w, h);
          ctx.drawImage(imagePath, -dx, -dy, w, h);
        } else {
          ctx.drawImage(imagePath, offset, 0, w, h);
          ctx.drawImage(imagePath, -offset, 0, w, h);
          ctx.drawImage(imagePath, 0, offset, w, h);
          ctx.drawImage(imagePath, 0, -offset, w, h);
        }
        ctx.restore();
      }
    }
    ctx.draw();
    this.setData({ isSimulating: true });
  },

  onMyopiaChange(e) {
    this.setData({ currentMyopia: e.detail.value });
    this.drawVisionEffect();
  },

  onAstigmatismChange(e) {
    this.setData({ currentAstigmatism: e.detail.value });
    this.drawVisionEffect();
  },

  onAxisChange(e) {
    this.setData({ currentAxis: e.detail.value });
    this.drawVisionEffect();
  },

  applyPreset(e) {
    const { myopia, astig, axis } = e.currentTarget.dataset;
    this.setData({ currentMyopia: Number(myopia), currentAstigmatism: Number(astig), currentAxis: Number(axis) });
    this.drawVisionEffect();
  },

  resetPreview() {
    this.setData({ currentMyopia: 0, currentAstigmatism: 0 });
    this.drawVisionEffect();
  },

  saveImage() {
    wx.canvasToTempFilePath({
      canvasId: 'visionCanvas',
      success: (res) => {
        wx.saveImageToPhotosAlbum({
          filePath: res.tempFilePath,
          success: () => wx.showToast({ title: '已保存', icon: 'success' }),
          fail: () => wx.showToast({ title: '保存失败', icon: 'none' })
        });
      }
    }, this);
  },

  onShareAppMessage() {
    return {
      title: `近视${this.data.currentMyopia}度看世界是什么样？来试试！`,
      path: '/pages/vision-sim/index'
    };
  }
});
