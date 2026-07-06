const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  try {
    const wxContext = cloud.getWXContext();
    const db = cloud.database();

    // 先获取用户ID
    const userRes = await db.collection(COLLECTIONS.users)
      .where({ openid: wxContext.OPENID })
      .limit(1)
      .get();

    if (userRes.data.length === 0) {
      return { success: true, list: [] };
    }

    const userId = userRes.data[0]._id;

    // 查询该用户的优惠券
    const res = await db.collection(COLLECTIONS.coupons)
      .where({ user_id: userId })
      .orderBy('created_at', 'desc')
      .limit(50)
      .get();

    return { success: true, list: res.data };
  } catch (err) {
    console.error('getMyCoupons failed:', err);
    return { success: false, message: '获取优惠券失败' };
  }
};
