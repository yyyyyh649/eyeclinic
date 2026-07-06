const { callCloud } = require('../../utils/cloud');

function formatPrice(cents) {
  return (Number(cents || 0) / 100).toFixed(2);
}

Page({
  data: {
    scanResult: null,
    deductAmount: '',
    remark: '',
    recentRecords: []
  },

  onLoad() {
    this.loadRecentRecords();
  },

  startScan() {
    wx.scanCode({
      onlyFromCamera: false,
      scanType: ['qrCode'],
      success: (res) => {
        this.handleScanResult(res.result);
      },
      fail: (err) => {
        if (err.errMsg && err.errMsg.indexOf('cancel') === -1) {
          wx.showToast({ title: '扫码失败', icon: 'none' });
        }
      }
    });
  },

  async handleScanResult(qrData) {
    wx.showLoading({ title: '验证中...' });
    try {
      const res = await callCloud('verify', { action: 'scanVerify', qrData }, false);
      if (res && res.success) {
        const data = res.data;
        this.setData({
          scanResult: {
            customerId: data.customerId,
            customerName: data.customerName,
            phone: data.phone,
            balance: formatPrice(data.balance || 0),
            prizes: (data.prizes || []).map(p => ({ ...p, selected: false }))
          },
          deductAmount: '',
          remark: ''
        });
      } else {
        wx.showToast({ title: res.message || '二维码无效', icon: 'none' });
      }
    } catch (e) {
      wx.showToast({ title: '验证失败', icon: 'none' });
    } finally {
      wx.hideLoading();
    }
  },

  togglePrize(e) {
    const index = e.currentTarget.dataset.index;
    const prizes = this.data.scanResult.prizes;
    prizes[index].selected = !prizes[index].selected;
    this.setData({ 'scanResult.prizes': prizes });
  },

  onAmountInput(e) {
    this.setData({ deductAmount: e.detail.value });
  },

  onRemarkInput(e) {
    this.setData({ remark: e.detail.value });
  },

  clearResult() {
    this.setData({
      scanResult: null,
      deductAmount: '',
      remark: ''
    });
  },

  async confirmVerify() {
    const { scanResult, deductAmount, remark } = this.data;

    const selectedPrizes = scanResult.prizes.filter(p => p.selected);
    const amount = Math.round((parseFloat(deductAmount) || 0) * 100);

    if (selectedPrizes.length === 0 && amount <= 0) {
      wx.showToast({ title: '请选择奖品或输入金额', icon: 'none' });
      return;
    }

    const balanceNum = Math.round(parseFloat(scanResult.balance) * 100);
    if (amount > balanceNum) {
      wx.showToast({ title: '扣除金额超过可用余额', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '处理中...' });
    try {
      const res = await callCloud('verify', {
        action: 'processVerify',
        customerId: scanResult.customerId,
        deductAmount: amount,
        prizeIds: selectedPrizes.map(p => p._id),
        remark
      }, false);

      if (res && res.success) {
        wx.showModal({
          title: '核销成功',
          content: this.buildSuccessMessage(selectedPrizes, amount),
          showCancel: false,
          success: () => {
            this.clearResult();
            this.loadRecentRecords();
          }
        });
      } else {
        wx.showToast({ title: res.message || '核销失败', icon: 'none' });
      }
    } catch (e) {
      wx.showToast({ title: '核销失败', icon: 'none' });
    } finally {
      wx.hideLoading();
    }
  },

  buildSuccessMessage(prizes, amount) {
    let message = '';
    if (prizes.length > 0) {
      message += `已核销奖品：${prizes.map(p => p.name).join('、')}\n`;
    }
    if (amount > 0) {
      message += `已扣除余额：¥${(amount / 100).toFixed(2)}`;
    }
    return message;
  },

  async loadRecentRecords() {
    try {
      const res = await callCloud('verify', { action: 'getRecentVerifyRecords' }, false);
      if (res && res.success) {
        const records = res.data.records || [];
        this.setData({
          recentRecords: records.map(r => ({
            ...r,
            amountText: r.deductAmount ? `¥${(r.deductAmount / 100).toFixed(2)}` : '',
            time: this.formatTime(r.createdAt)
          }))
        });
      }
    } catch (e) {}
  },

  formatTime(dateStr) {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now - date;

    if (diff < 60000) return '刚刚';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`;
    return `${date.getMonth() + 1}/${date.getDate()} ${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;
  }
});
