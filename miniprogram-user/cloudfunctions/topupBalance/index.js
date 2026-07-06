const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('./_shared/constants');
const { nowDateTime, assertStaff } = require('./_shared/utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const { user_id, amount, remark = '' } = event;
  const nAmount = Number(amount || 0);

  if (!user_id || nAmount <= 0) {
    return { success: false, message: '充值参数错误' };
  }

  try {
    // 强制校验调用者必须在 staff 表并具备角色，避免普通用户自行充值
    const staff = await assertStaff(cloud.getWXContext(), ['staff', 'owner', 'manager']);
    const db = cloud.database();
    const _ = db.command;

    const userRes = await db.collection(COLLECTIONS.users).doc(user_id).get();
    const targetUser = userRes.data;
    if (!targetUser) {
      return { success: false, message: '用户不存在' };
    }
    if (staff.role !== 'owner' && targetUser.store_id !== staff.store_id) {
      return { success: false, message: '无权为其他门店客户充值' };
    }

    await db.runTransaction(async (transaction) => {
      await transaction.collection(COLLECTIONS.users).doc(user_id).update({
        data: {
          balance: _.inc(nAmount)
        }
      });

      await transaction.collection(COLLECTIONS.balance_logs).add({
        data: {
          user_id,
          store_id: staff.store_id,
          type: 'topup',
          amount: nAmount,
          remark: remark || '',
          staff_id: staff._id,
          created_at: nowDateTime()
        }
      });
    });

    return {
      success: true,
      message: '充值成功'
    };
  } catch (err) {
    return { success: false, message: '充值失败：' + (err.message || '请重试') };
  }
};
