const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  try {
    const wxContext = cloud.getWXContext();
    const db = cloud.database();

    // 获取用户信息
    const userRes = await db.collection(COLLECTIONS.users)
      .where({ openid: wxContext.OPENID })
      .limit(1)
      .get();

    if (userRes.data.length === 0) {
      return { success: false, message: '用户不存在' };
    }

    const user = userRes.data[0];

    // 获取优惠券数量
    const couponsRes = await db.collection(COLLECTIONS.coupons)
      .where({ user_id: user._id, used: false })
      .count();

    // 获取最近订单
    const ordersRes = await db.collection(COLLECTIONS.orders)
      .where({ user_id: user._id })
      .orderBy('order_date', 'desc')
      .limit(5)
      .get();

    // 获取最近充值
    const topupsRes = await db.collection(COLLECTIONS.balance_logs)
      .where({ user_id: user._id })
      .orderBy('created_at', 'desc')
      .limit(5)
      .get();

    return {
      success: true,
      user,
      couponCount: couponsRes.total,
      orders: ordersRes.data,
      topups: topupsRes.data
    };
  } catch (err) {
    console.error('getMemberDetail failed:', err);
    return { success: false, message: '获取会员信息失败' };
  }
};
