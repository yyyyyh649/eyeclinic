const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('./_shared/constants');
const { nowDateTime, calcLevel, assertStaff } = require('./_shared/utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const { user_id, store_id, staff_id, items = [], total = 0, pay_method = 'cash' } = event;
  if (!user_id || !store_id || !Array.isArray(items)) {
    return { success: false, message: '订单参数错误' };
  }

  try {
    await assertStaff(cloud.getWXContext(), ['staff', 'owner', 'manager']);
    const db = cloud.database();

    const points_earned = Math.floor(Number(total || 0));

    await db.runTransaction(async (transaction) => {
      await transaction.collection(COLLECTIONS.orders).add({
        data: {
          user_id,
          store_id,
          staff_id: staff_id || '',
          items,
          total: Number(total || 0),
          pay_method,
          points_earned,
          order_date: nowDateTime()
        }
      });

      const userDoc = await transaction.collection(COLLECTIONS.users).doc(user_id).get();
      const oldPoints = Number((userDoc.data && userDoc.data.points) || 0);
      const newPoints = oldPoints + points_earned;
      const newLevel = calcLevel(newPoints);

      await transaction.collection(COLLECTIONS.users).doc(user_id).update({
        data: {
          points: newPoints,
          level: newLevel
        }
      });
    });

    return { success: true, points_earned };
  } catch (err) {
    return { success: false, message: '创建订单失败：' + (err.message || '请重试') };
  }
};
