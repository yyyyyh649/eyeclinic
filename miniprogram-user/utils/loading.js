// 统一加载状态管理
class LoadingManager {
  constructor() {
    this.loadingCount = 0;
    this.loadingQueue = [];
    this.showLoading = this.showLoading.bind(this);
    this.hideLoading = this.hideLoading.bind(this);
  }

  showLoading(title = '加载中...', mask = true) {
    this.loadingCount++;
    if (this.loadingCount === 1) {
      wx.showLoading({ title, mask });
    }
    return this.hideLoading;
  }

  hideLoading() {
    this.loadingCount = Math.max(0, this.loadingCount - 1);
    if (this.loadingCount === 0) {
      wx.hideLoading();
    }
  }

  showToast(title, icon = 'none', duration = 1500) {
    wx.showToast({ title, icon, duration });
  }

  showSuccess(title = '操作成功', duration = 1500) {
    wx.showToast({ title, icon: 'success', duration });
  }

  showError(title = '操作失败', duration = 1500) {
    wx.showToast({ title, icon: 'none', duration });
  }

  showWarning(title, duration = 1500) {
    wx.showToast({ title, icon: 'none', duration });
  }

  showConfirm(title, content, confirmText = '确定', cancelText = '取消') {
    return new Promise((resolve) => {
      wx.showModal({
        title,
        content,
        confirmText,
        cancelText,
        success: (res) => {
          resolve(res.confirm);
        }
      });
    });
  }
}

const loadingManager = new LoadingManager();

module.exports = loadingManager;