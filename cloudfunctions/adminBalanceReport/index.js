const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');
const { assertStaff } = require('../_shared/utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

function formatDate(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function getStartStr(scope) {
  const now = new Date();
  if (scope === 'day') return formatDate(now);
  if (scope === 'week') return formatDate(new Date(now.getTime() - 6 * 86400000));
  if (scope === 'month') return formatDate(new Date(now.getFullYear(), now.getMonth(), 1));
  return '';
}

exports.main = async (event) => {
  const { scope = 'day' } = event;

  try {
    const staff = await assertStaff(cloud.getWXContext());
    const db = cloud.database();
    const _ = db.command;

    const storeWhere = { store_id: staff.store_id || _.exists(true) };

    const usersRes = await db.collection(COLLECTIONS.users)
      .where(storeWhere)
      .limit(1000)
      .get();

    const users = usersRes.data || [];
    let totalBalance = 0;
    let positiveBalanceCount = 0;
    let zeroBalanceCount = 0;
    const customerBalances = [];

    users.forEach(u => {
      const balance = Number(u.balance) || 0;
      totalBalance += balance;
      if (balance > 0) positiveBalanceCount += 1;
      else zeroBalanceCount += 1;
      customerBalances.push({
        _id: u._id,
        nickname: u.nickname || '',
        phone: u.phone || '',
        balance
      });
    });

    customerBalances.sort((a, b) => b.balance - a.balance);

    const startStr = getStartStr(scope);
    const logWhere = {
      store_id: staff.store_id || _.exists(true),
      type: 'topup'
    };
    if (startStr) logWhere.created_at = _.gte(startStr);

    const logsRes = await db.collection(COLLECTIONS.balance_logs)
      .where(logWhere)
      .orderBy('created_at', 'desc')
      .limit(200)
      .get();

    const logs = logsRes.data || [];
    const topupTotal = logs.reduce((sum, log) => sum + (Number(log.amount) || 0), 0);
    const topupCount = logs.length;

    const recentTopups = logs.slice(0, 20).map(log => ({
      _id: log._id,
      amount: log.amount || 0,
      remark: log.remark || '',
      created_at: log.created_at || '',
      customer: customerBalances.find(c => c._id === log.user_id) || null
    }));

    return {
      success: true,
      scope,
      summary: {
        totalBalance,
        customerCount: users.length,
        positiveBalanceCount,
        zeroBalanceCount,
        topupTotal,
        topupCount
      },
      topCustomers: customerBalances.slice(0, 10),
      recentTopups
    };
  } catch (err) {
    console.error('adminBalanceReport failed:', err);
    return { success: false, message: '获取余额报表失败' };
  }
};
