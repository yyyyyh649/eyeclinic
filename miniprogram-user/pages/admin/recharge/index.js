const { callCloud } = require('../../utils/cloud');

function formatPrice(cents) {
  return (Number(cents || 0) / 100).toFixed(2);
}

function isValidPhone(phone) {
  return /^1[3-9]\d{9}$/.test(phone);
}

Page({
  data: {
    searchPhone: '',
    customer: null,
    packages: [
      { id: 1, amount: 200, gift: 0, total: 200 },
      { id: 2, amount: 500, gift: 100, total: 600 },
      { id: 3, amount: 1000, gift: 250, total: 1250 },
      { id: 4, amount: 2000, gift: 600, total: 2600 }
    ],
    selectedPackage: -1,
    customAmount: '',
    rechargeAmount: '0.00',
    giftAmount: '0.00',
    totalAmount: '0.00',
    paymentMethod: 'cash',
    remark: ''
  },

  onLoad(options) {
    if (options.customerId) {
      this.loadCustomer(options.customerId);
    }
  },

  async loadCustomer(customerId) {
    wx.showLoading({ title: '加载中...' });
    try {
      const res = await callCloud('staffRecharge', { action: 'getCustomerById', customerId }, false);
      if (res && res.success) {
        const customer = res.data.customer;
        this.setData({
          customer: {
            ...customer,
            balance: formatPrice(customer.balance || 0)
          }
        });
      }
    } catch (e) {
      wx.showToast({ title: '加载失败', icon: 'none' });
    } finally {
      wx.hideLoading();
    }
  },

  onPhoneInput(e) {
    this.setData({ searchPhone: e.detail.value });
  },

  async searchCustomer() {
    const { searchPhone } = this.data;
    if (!isValidPhone(searchPhone)) {
      wx.showToast({ title: '请输入正确的手机号', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '搜索中...' });
    try {
      const res = await callCloud('staffRecharge', { action: 'searchCustomer', phone: searchPhone }, false);
      if (res && res.success && res.data.customer) {
        const customer = res.data.customer;
        this.setData({
          customer: {
            ...customer,
            balance: formatPrice(customer.balance || 0)
          }
        });
      } else {
        wx.showToast({ title: '未找到该客户', icon: 'none' });
      }
    } catch (e) {
      wx.showToast({ title: '搜索失败', icon: 'none' });
    } finally {
      wx.hideLoading();
    }
  },

  selectPackage(e) {
    const index = e.currentTarget.dataset.index;
    const pkg = this.data.packages[index];

    this.setData({
      selectedPackage: index,
      customAmount: '',
      rechargeAmount: pkg.amount.toFixed(2),
      giftAmount: pkg.gift.toFixed(2),
      totalAmount: pkg.total.toFixed(2)
    });
  },

  onAmountInput(e) {
    const amount = parseFloat(e.detail.value) || 0;
    const gift = this.calculateGift(amount);

    this.setData({
      customAmount: e.detail.value,
      rechargeAmount: amount.toFixed(2),
      giftAmount: gift.toFixed(2),
      totalAmount: (amount + gift).toFixed(2)
    });
  },

  onAmountFocus() {
    this.setData({ selectedPackage: -1 });
  },

  calculateGift(amount) {
    if (amount >= 2000) return 600;
    if (amount >= 1000) return 250;
    if (amount >= 500) return 100;
    return 0;
  },

  selectPayment(e) {
    this.setData({ paymentMethod: e.currentTarget.dataset.method });
  },

  onRemarkInput(e) {
    this.setData({ remark: e.detail.value });
  },

  confirmRecharge() {
    const { customer, rechargeAmount, giftAmount, totalAmount } = this.data;

    if (!customer) {
      wx.showToast({ title: '请先选择客户', icon: 'none' });
      return;
    }

    const amount = parseFloat(rechargeAmount);
    if (amount <= 0) {
      wx.showToast({ title: '请选择或输入充值金额', icon: 'none' });
      return;
    }

    wx.showModal({
      title: '确认充值',
      content: `客户：${customer.nickName || customer.phone}\n充值：¥${rechargeAmount}\n赠送：¥${giftAmount}\n到账：¥${totalAmount}`,
      success: (res) => {
        if (res.confirm) {
          this.doRecharge();
        }
      }
    });
  },

  async doRecharge() {
    const { customer, rechargeAmount, giftAmount, totalAmount, paymentMethod, remark } = this.data;

    wx.showLoading({ title: '充值中...' });
    try {
      const res = await callCloud('staffRecharge', {
        action: 'recharge',
        customerId: customer._id,
        rechargeAmount: Math.round(parseFloat(rechargeAmount) * 100),
        giftAmount: Math.round(parseFloat(giftAmount) * 100),
        totalAmount: Math.round(parseFloat(totalAmount) * 100),
        paymentMethod,
        remark
      }, false);

      if (res && res.success) {
        wx.showModal({
          title: '充值成功',
          content: `已为客户充值¥${totalAmount}`,
          showCancel: false,
          success: () => {
            this.setData({
              customer: null,
              searchPhone: '',
              selectedPackage: -1,
              customAmount: '',
              rechargeAmount: '0.00',
              giftAmount: '0.00',
              totalAmount: '0.00',
              remark: ''
            });
          }
        });
      } else {
        wx.showToast({ title: res.message || '充值失败', icon: 'none' });
      }
    } catch (e) {
      wx.showToast({ title: '充值失败', icon: 'none' });
    } finally {
      wx.hideLoading();
    }
  }
});
