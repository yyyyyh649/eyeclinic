const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');
const { assertStaff } = require('../_shared/utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const { user_id } = event;
  if (!user_id) {
    return { success: false, message: 'user_id 不能为空' };
  }

  try {
    await assertStaff(cloud.getWXContext());
    const db = cloud.database();

    // 获取用户信息
    const userRes = await db.collection(COLLECTIONS.users).doc(user_id).get();
    const user = userRes.data;

    // 获取用户档案
    const archivesRes = await db.collection(COLLECTIONS.archives)
      .where({ user_id })
      .orderBy('created_at', 'desc')
      .limit(10)
      .get();

    // 获取用户订单
    const ordersRes = await db.collection(COLLECTIONS.orders)
      .where({ user_id })
      .orderBy('order_date', 'desc')
      .limit(10)
      .get();

    // 获取用户预约
    const appointmentsRes = await db.collection(COLLECTIONS.appointments)
      .where({ user_id })
      .orderBy('created_at', 'desc')
      .limit(10)
      .get();

    return {
      success: true,
      user,
      archives: archivesRes.data,
      orders: ordersRes.data,
      appointments: appointmentsRes.data
    };
  } catch (err) {
    console.error('getCustomerDetail failed:', err);
    return { success: false, message: '获取客户详情失败' };
  }
};
