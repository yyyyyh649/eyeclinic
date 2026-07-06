const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');
const { nowDateTime, calcLevel, assertStaff } = require('../_shared/utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

// 输入验证函数
function validateOrderData(data) {
  if (!data || typeof data !== 'object') {
    return { valid: false, message: '订单数据格式错误' };
  }

  // 验证user_id格式
  if (!data.user_id || typeof data.user_id !== 'string' || data.user_id.length < 10) {
    return { valid: false, message: '用户ID格式错误' };
  }

  // 验证store_id格式
  if (!data.store_id || typeof data.store_id !== 'string') {
    return { valid: false, message: '门店ID不能为空' };
  }

  // 验证items数组
  if (!Array.isArray(data.items) || data.items.length === 0) {
    return { valid: false, message: '订单商品不能为空' };
  }

  // 验证每个商品
  for (let i = 0; i < data.items.length; i++) {
    const item = data.items[i];
    if (!item || typeof item !== 'object') {
      return { valid: false, message: '商品信息格式错误' };
    }
    if (!item.product_id || typeof item.product_id !== 'string') {
      return { valid: false, message: '商品ID格式错误' };
    }
    if (typeof item.quantity !== 'number' || item.quantity <= 0) {
      return { valid: false, message: '商品数量必须大于0' };
    }
    if (typeof item.price !== 'number' || item.price < 0) {
      return { valid: false, message: '商品价格不能为负数' };
    }
  }

  // 验证金额
  if (typeof data.total !== 'number' || data.total < 0) {
    return { valid: false, message: '订单金额不能为负数' };
  }

  // 验证支付方式
  const validPaymentMethods = ['cash', 'wechat', 'alipay', 'balance'];
  if (data.pay_method && !validPaymentMethods.includes(data.pay_method)) {
    return { valid: false, message: '支付方式无效' };
  }

  return { valid: true };
}

exports.main = async (event) => {
  try {
    // 输入验证
    const validation = validateOrderData(event);
    if (!validation.valid) {
      return { success: false, message: validation.message };
    }

    const { user_id, store_id, staff_id, items = [], total = 0, pay_method = 'cash' } = event;

    // 权限验证
    const staff = await assertStaff(cloud.getWXContext(), ['staff', 'owner', 'manager']);

    // 验证员工是否有权限在该门店操作
    if (staff.store_id && staff.store_id !== store_id) {
      return { success: false, message: '您没有权限在该门店操作' };
    }

    const db = cloud.database();
    const points_earned = Math.floor(Number(total || 0));

    // 执行事务
    await db.runTransaction(async (transaction) => {
      // 记录订单
      await transaction.collection(COLLECTIONS.orders).add({
        data: {
          user_id,
          store_id,
          staff_id: staff_id || staff._id,
          items,
          total: Number(total || 0),
          pay_method,
          points_earned,
          order_date: nowDateTime(),
          // 添加安全审计字段
          created_by: staff._id,
          security_version: '1.0'
        }
      });

      // 查询用户信息
      const userDoc = await transaction.collection(COLLECTIONS.users).doc(user_id).get();
      if (!userDoc.data) {
        throw new Error('用户不存在');
      }

      const oldPoints = Number((userDoc.data && userDoc.data.points) || 0);
      const newPoints = oldPoints + points_earned;
      // 等级基于累计消费，不是积分
      const prevSpent = Number((userDoc.data && userDoc.data.total_spent) || 0);
      const newSpent = prevSpent + Number(total || 0);
      const newLevel = calcLevel(newSpent);

      // 更新用户积分、等级和累计消费
      await transaction.collection(COLLECTIONS.users).doc(user_id).update({
        data: {
          points: newPoints,
          level: newLevel,
          total_spent: newSpent,
          updated_at: nowDateTime()
        }
      });

      // 记录积分变动
      await transaction.collection(COLLECTIONS.points_logs).add({
        data: {
          user_id,
          points: points_earned,
          type: 'earn',
          source: 'order',
          created_at: nowDateTime()
        }
      });
    });

    // 返回成功结果
    return { success: true, points_earned, message: '积分添加成功' };
  } catch (err) {
    console.error('添加积分失败:', err);
    return { success: false, message: '积分添加失败，请稍后重试' };
  }
};
