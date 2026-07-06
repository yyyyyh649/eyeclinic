// AR试镜页 - 照片叠加眼镜素材，可调节大小和位置
const { callCloud, loadingManager } = require('../../utils/cloud');
const imageCache = require('../../utils/imageCache');

Page({
  data: {
    frames: [],
    activeFrame: null,
    photoPath: '',
    glassesScale: 100,
    glassesX: 0,
    glassesY: 0,
    canvasW: 350,
    canvasH: 350,
    glassesImageObj: null,
    vkSupported: false,
    loadingFrames: false,
    showTips: false,
    tipMessage: '',
    isProcessing: false,
    showEffects: false,
    selectedEffect: 'normal',
    effects: [
      { id: 'normal', name: '原始', icon: '👓' },
      { id: 'brightness', name: '增亮', icon: '☀️' },
      { id: 'contrast', name: '对比', icon: '🎨' },
      { id: 'blur', name: '模糊', icon: '🌫️' }
    ]
  },

  async onLoad() {
    // 检查是否支持 VisionKit（高端机型 AR 模式）
    const vkSupported = typeof wx.createVKSession === 'function';
    this.setData({ vkSupported });
    await this.loadFrames();
  },

  onUnload() {
    if (this.vkSession) {
      this.vkSession.stop();
      this.vkSession = null;
    }
  },

  async loadFrames() {
    try {
      this.setData({ loadingFrames: true });
      const res = await callCloud('listFrames');
      const list = res.list || [];

      // 只加载前5个镜框的图片，其余延迟加载
      this.setData({ frames: list, loadingFrames: false });

      if (list.length > 0) {
        this.selectFrameByObj(list[0]);
        // 预加载前几个镜框图片
        for (let i = 0; i < Math.min(5, list.length); i++) {
          const imgUrl = list[i].image || list[i].tryOnImage;
          if (imgUrl && !imageCache.get(imgUrl)) {
            imageCache.preload(imgUrl).catch(() => {});
          }
        }
      }
    } catch (err) {
      this.setData({ loadingFrames: false });
      loadingManager.showError('加载镜框失败，请重试');
    }
  },

  async selectFrameByObj(frame) {
    this.setData({ activeFrame: frame, glassesScale: 100, glassesX: 0, glassesY: 0 });
    if (frame.image || frame.tryOnImage) {
      const imgUrl = frame.image || frame.tryOnImage;

      // 优先从缓存获取
      let cachedInfo = imageCache.get(imgUrl);
      if (cachedInfo) {
        this.setData({ glassesImageObj: cachedInfo });
        if (this.data.photoPath) this.drawTryOn();
      } else {
        // 缓存未命中，加载图片并缓存
        try {
          const hideLoading = loadingManager.showLoading('加载镜框中...', true);
          const info = await new Promise((resolve, reject) => {
            wx.getImageInfo({
              src: imgUrl,
              success: resolve,
              fail: reject
            });
          });

          imageCache.cache[imgUrl] = info;
          this.setData({ glassesImageObj: info });
          if (this.data.photoPath) this.drawTryOn();
          hideLoading();
        } catch (err) {
          loadingManager.showError('图片加载失败，请重试');
        }
      }
    }
  },

  onSelectFrame(e) {
    const idx = Number(e.currentTarget.dataset.idx);
    this.selectFrameByObj(this.data.frames[idx]);
  },

  async choosePhoto() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: async (res) => {
        const path = res.tempFiles[0].tempFilePath;
        this.setData({ photoPath: path });

        try {
          const hideLoading = loadingManager.showLoading('处理图片中...', true);

          // 验证图片格式
          const info = await new Promise((resolve, reject) => {
            wx.getImageInfo({
              src: path,
              success: resolve,
              fail: reject
            });
          });

          // 验证图片尺寸
          if (info.width < 200 || info.height < 200) {
            loadingManager.showError('图片尺寸太小，请选择更大的图片');
            hideLoading();
            return;
          }

          // 限制图片尺寸，避免Canvas过大
          const maxW = 350;
          let scale = maxW / info.width;
          const canvasH = Math.floor(info.height * scale);

          // 如果图片尺寸仍然很大，进一步压缩
          if (canvasH > 500) {
            scale = 500 / info.height;
            this.setData({ canvasW: Math.floor(info.width * scale), canvasH: 500 });
          } else {
            this.setData({ canvasW: maxW, canvasH });
          }

          this.drawTryOn();
          hideLoading();
        } catch (err) {
          loadingManager.showError('图片处理失败，请重试');
        }
      }
    });
  },

  drawTryOn() {
    // 使用节流避免频繁重绘
    if (this.drawTimeout) {
      clearTimeout(this.drawTimeout);
    }

    this.drawTimeout = setTimeout(() => {
      const { photoPath, activeFrame, glassesScale, glassesX, glassesY, canvasW, canvasH, glassesImageObj, selectedEffect } = this.data;
      if (!photoPath) return;

      const ctx = wx.createCanvasContext('tryonCanvas', this);
      ctx.clearRect(0, 0, canvasW, canvasH);

      // 应用滤镜效果
      switch (selectedEffect) {
        case 'brightness':
          ctx.filter = 'brightness(1.2)';
          break;
        case 'contrast':
          ctx.filter = 'contrast(1.2)';
          break;
        case 'blur':
          ctx.filter = 'blur(2px)';
          break;
        default:
          ctx.filter = 'none';
      }

      ctx.drawImage(photoPath, 0, 0, canvasW, canvasH);
      ctx.filter = 'none';

      const imgUrl = activeFrame && (activeFrame.image || activeFrame.tryOnImage);
      if (glassesImageObj && imgUrl) {
        const scale = glassesScale / 100;
        const gw = glassesImageObj.width * scale;
        const gh = glassesImageObj.height * scale;
        const gx = (canvasW - gw) / 2 + glassesX;
        const gy = canvasH * 0.28 + glassesY;  // 默认放脸部眼睛位置
        ctx.drawImage(imgUrl, gx, gy, gw, gh);
      }
      ctx.draw();
    }, 50); // 50ms节流
  },

  showTip(message, duration = 3000) {
    this.setData({ showTips: true, tipMessage: message });
    setTimeout(() => {
      this.setData({ showTips: false, tipMessage: '' });
    }, duration);
  },

  onScaleChange(e) {
    this.setData({ glassesScale: e.detail.value });
    this.drawTryOn();
  },
  onYChange(e) {
    this.setData({ glassesY: e.detail.value });
    this.drawTryOn();
  },
  onXChange(e) {
    this.setData({ glassesX: e.detail.value });
    this.drawTryOn();
  },
  resetAdjust() {
    this.setData({ glassesScale: 100, glassesX: 0, glassesY: 0 });
    this.drawTryOn();
  },

  saveShot() {
    wx.canvasToTempFilePath({
      canvasId: 'tryonCanvas',
      success: (res) => {
        wx.saveImageToPhotosAlbum({
          filePath: res.tempFilePath,
          success: () => wx.showToast({ title: '已保存', icon: 'success' }),
          fail: () => wx.showToast({ title: '保存失败，请授权相册权限', icon: 'none' })
        });
      }
    }, this);
  },

  toggleEffects() {
    this.setData({ showEffects: !this.data.showEffects });
  },

  selectEffect(e) {
    const effect = e.currentTarget.dataset.effect;
    this.setData({ selectedEffect: effect });
    this.drawTryOn();
  },

  onShareAppMessage() {
    return {
      title: `我试戴了${this.data.activeFrame && this.data.activeFrame.name || '一副眼镜'}，快来试试！`,
      path: '/pages/ar-tryon/index'
    };
  }
});
