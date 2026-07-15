const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');
const { nowDateTime } = require('../_shared/utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const { points, rewardType } = event;
  const nPoints = Number(points || 0);

  if (!rewardType || nPoints <= 0) {
    return { success: false, message: '兑换参数错误' };
  }

  const wxContext = cloud.getWXContext();
  const db = cloud.database();
  const _ = db.command;

  try {
    // 从 openid 推导用户身份，禁止前端传入 userId（安全修复）
    const userRes = await db.collection(COLLECTIONS.users)
      .where({ openid: wxContext.OPENID })
      .limit(1)
      .get();

    if (!userRes.data.length) {
      return { success: false, message: '用户未注册' };
    }
    const user = userRes.data[0];

    // 事务：扣积分 + 写日志，防止竞态
    await db.runTransaction(async (transaction) => {
      const lockedUser = await transaction.collection(COLLECTIONS.users).doc(user._id).get();
      if (!lockedUser.data || lockedUser.data.points < nPoints) {
        throw new Error('积分不足');
      }

      await transaction.collection(COLLECTIONS.users).doc(user._id).update({
        data: {
          points: _.inc(-nPoints)
        }
      });

      await transaction.collection(COLLECTIONS.points_logs).add({
        data: {
          user_id: user._id,
          openid: wxContext.OPENID,
          points: -nPoints,
          type: 'redeem',
          rewardType,
          description: '兑换' + rewardType,
          balance_after: (lockedUser.data.points || 0) - nPoints,
          created_at: nowDateTime()
        }
      });
    });

    return { success: true, message: '兑换成功' };
  } catch (err) {
    if (err.message === '积分不足') {
      return { success: false, message: '积分不足' };
    }
    return { success: false, message: '兑换失败：' + (err.message || '请重试') };
  }
};
