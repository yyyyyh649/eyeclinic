const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('./_shared/constants');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async () => {
  const wxContext = cloud.getWXContext();
  const db = cloud.database();

  const userRes = await db.collection(COLLECTIONS.users).where({ openid: wxContext.OPENID }).limit(1).get();
  if (!userRes.data.length) {
    return { success: true, user: null, orders: [], topups: [] };
  }

  const user = userRes.data[0];
  const [ordersRes, topupRes] = await Promise.all([
    db.collection(COLLECTIONS.orders).where({ user_id: user._id }).orderBy('order_date', 'desc').limit(20).get(),
    db.collection(COLLECTIONS.balance_logs)
      .where({ user_id: user._id, type: 'topup' })
      .orderBy('created_at', 'desc')
      .limit(20)
      .get()
  ]);

  return {
    success: true,
    user,
    orders: ordersRes.data || [],
    topups: topupRes.data || []
  };
};
