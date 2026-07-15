const REQUIRED_FUNCTIONS = [
  'login',
  'getPhoneNumber',
  'createAppointment',
  'listMyAppointments',
  'queueManage',
  'getMyOrders',
  'getArchives',
  'addPoints',
  'topupBalance',
  'redeemPoints',
  'addReview',
  'listReviews',
  'stockIn',
  'stockOut',
  'getSalesReport',
  'sendSubscribeMsg',
  'getAdminOverview',
  'listCustomers',
  'getCustomerDetail',
  'saveArchive',
  'getMemberDetail',
  'listInventory',
  'listStockLogs',
  'listFaq',
  'listProducts',
  'listFrames',
  'listBanners',
  'listCategories',
  'getMyCoupons',
  'systemConfig',
  'lottery',
  'qrcode',
  'verify',
  'staffRecharge',
  'adminStaff',
  'adminRechargeOffer',
  'adminPrize',
  'adminArchives',
  'adminBalanceReport',
  'adminBanner',
  'adminProduct',
  'adminCategory',
  'listPrizes',
  'listRechargeOffers'
];

const OPTIONAL_FUNCTIONS = ['appointment', 'member', 'notify'];

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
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
}

function normalizeError(err) {
  const msg = String((err && (err.errMsg || err.message)) || err || 'unknown error');
  if (msg.includes('FUNCTION_NOT_FOUND') || msg.includes('-501000') || msg.includes('FunctionName parameter could not be found')) {
    return 'FUNCTION_NOT_FOUND';
  }
  if (msg.includes('timeout')) {
    return 'TIMEOUT';
  }
  return msg;
}

Page({
  data: {
    running: false,
    appId: '',
    sdkVersion: '',
    envId: 'your-cloud-env-id',
    openid: '-',
    role: '-',
    results: []
  },

  onLoad() {
    const account = wx.getAccountInfoSync();
    const appId = (account.miniProgram && account.miniProgram.appId) || '';
    const appBaseInfo = wx.getAppBaseInfo ? wx.getAppBaseInfo() : {};
    this.setData({ appId, sdkVersion: appBaseInfo.SDKVersion || '' });
  },

  async runCheck() {
    if (this.data.running) return;
    this.setData({ running: true, results: [] });

    const results = [];

    // 1) login 连通性 + 角色识别
    try {
      const loginRes = await withTimeout(wx.cloud.callFunction({ name: 'login' }), 15000);
      const result = loginRes.result || {};
      const openid = result.openid || '-';
      const role = result.staff ? 'staff' : 'customer';
      this.setData({ openid, role });
      results.push({ name: 'login', ok: true, message: `ok, role=${role}` });
    } catch (err) {
      const reason = normalizeError(err);
      results.push({ name: 'login', ok: false, message: reason });
      this.setData({ openid: '-', role: '-' });
    }

    // 2) 其余函数是否已部署（不做破坏性写入）
    const probeMap = {
      getPhoneNumber: { code: 'invalid_code_for_probe' },
      createAppointment: {},
      listMyAppointments: {},
      queueManage: { action: 'list' },
      getMyOrders: {},
      getArchives: {},
      addPoints: {},
      topupBalance: {},
      redeemPoints: {},
      addReview: {},
      listReviews: {},
      stockIn: {},
      stockOut: {},
      getSalesReport: {},
      sendSubscribeMsg: {},
      getAdminOverview: {},
      listCustomers: {},
      getCustomerDetail: {},
      saveArchive: {},
      getMemberDetail: {},
      listInventory: {},
      listStockLogs: {},
      listFaq: {},
      listProducts: {},
      listFrames: {},
      listBanners: {},
      listCategories: {},
      getMyCoupons: {},
      systemConfig: { action: 'get' },
      lottery: { action: 'checkToday' },
      qrcode: { action: 'generate' },
      verify: { action: 'getRecentVerifyRecords' },
      staffRecharge: { action: 'searchCustomer', phone: '13800138000' },
      adminStaff: { action: 'list' },
      adminRechargeOffer: { action: 'list' },
      adminPrize: { action: 'list' },
      adminArchives: { action: 'list' },
      adminBalanceReport: {},
      adminBanner: { action: 'list' },
      adminProduct: { action: 'list' },
      adminCategory: { action: 'list' },
      listPrizes: {},
      listRechargeOffers: {}
    };

    for (const name of REQUIRED_FUNCTIONS.slice(1)) {
      try {
        await withTimeout(wx.cloud.callFunction({ name, data: probeMap[name] || {} }), 12000);
        results.push({ name, ok: true, message: 'reachable' });
      } catch (err) {
        const reason = normalizeError(err);
        if (reason === 'FUNCTION_NOT_FOUND') {
          results.push({ name, ok: false, message: 'FUNCTION_NOT_FOUND' });
        } else {
          // 参数错误/权限错误都说明函数已部署可达
          results.push({ name, ok: true, message: `reachable (${reason})` });
        }
      }
    }

    // 3) 可选函数（兼容占位）
    for (const name of OPTIONAL_FUNCTIONS) {
      try {
        await withTimeout(wx.cloud.callFunction({ name }), 8000);
        results.push({ name, ok: true, message: 'optional, deployed' });
      } catch (err) {
        const reason = normalizeError(err);
        if (reason === 'FUNCTION_NOT_FOUND') {
          results.push({ name, ok: true, message: 'optional, not deployed' });
        } else {
          results.push({ name, ok: true, message: `optional, deployed (${reason})` });
        }
      }
    }

    this.setData({ running: false, results });
  }
});
