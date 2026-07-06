App({
  globalData: {
    userInfo: null,
    role: 'customer',
    staff: null,
    stores: [
      { id: 'store_001', name: '总店' },
      { id: 'store_002', name: '分店' }
    ],
    banners: []    // 轮播图数据，首次使用时从云函数加载
  },

  onLaunch() {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上基础库');
      return;
    }
    wx.cloud.init({
      env: 'your-cloud-env-id',
      traceUser: true
    });
  },

  callWithTimeout(promise, ms) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('login timeout')), ms);
      promise
        .then((res) => {
          clearTimeout(timer);
          resolve(res);
        })
        .catch((err) => {
          clearTimeout(timer);
          reject(err);
        });
    });
  },

  async ensureRole() {
    if (this._rolePromise) {
      return this._rolePromise;
    }

    this._rolePromise = this.callWithTimeout(wx.cloud.callFunction({ name: 'login' }), 12000)
      .then((res) => {
        const result = res.result || {};
        this.globalData.userInfo = result.user || null;
        this.globalData.staff = result.staff || null;
        this.globalData.role = result.staff ? 'staff' : 'customer';
        return this.globalData.role;
      })
      .catch((err) => {
        console.warn('ensureRole failed:', err && err.message ? err.message : err);
        this.globalData.role = 'customer';
        this.globalData.staff = null;
        return 'customer';
      })
      .finally(() => {
        this._rolePromise = null;
      });

    return this._rolePromise;
  },

  getHomeByRole(role) {
    return role === 'staff' ? '/pages/admin/overview/index' : '/pages/index/index';
  }
});
