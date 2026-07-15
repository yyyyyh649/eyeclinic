const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async () => {
  const db = cloud.database();

  try {
    // 查询可兑换的奖励
    const res = await db.collection(COLLECTIONS.point_rewards)
      .where({ status: 'active' })
      .orderBy('points', 'asc')
      .get();

    return { success: true, list: res.data || [] };
  } catch (err) {
    return { success: false, message: '获取奖励列表失败' };
  }
};