const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('./_shared/constants');
const { assertStaff } = require('./_shared/utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const { user_id } = event;
  if (!user_id) return { success: false, message: '缺少 user_id' };

  const staff = await assertStaff(cloud.getWXContext(), ['staff', 'manager', 'owner']);
  const db = cloud.database();

  const userDoc = await db.collection(COLLECTIONS.users).doc(user_id).get();
  const user = userDoc.data;

  if (!user) return { success: false, message: '用户不存在' };
  if (staff.role !== 'owner' && user.store_id !== staff.store_id) {
    return { success: false, message: '无权查看跨店客户' };
  }

  const [archivesRes, ordersRes, topupsRes] = await Promise.all([
    db.collection(COLLECTIONS.archives).where({ user_id }).orderBy('exam_date', 'desc').limit(20).get(),
    db.collection(COLLECTIONS.orders).where({ user_id }).orderBy('order_date', 'desc').limit(20).get(),
    db.collection(COLLECTIONS.balance_logs)
      .where({ user_id, type: 'topup' })
      .orderBy('created_at', 'desc')
      .limit(50)
      .get()
  ]);

  return {
    success: true,
    user,
    archives: archivesRes.data || [],
    orders: ordersRes.data || [],
    topups: topupsRes.data || []
  };
};
