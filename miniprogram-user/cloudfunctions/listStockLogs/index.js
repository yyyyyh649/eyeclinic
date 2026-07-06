const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('./_shared/constants');
const { assertStaff } = require('./_shared/utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async () => {
  const staff = await assertStaff(cloud.getWXContext(), ['staff', 'manager', 'owner']);
  const db = cloud.database();

  const where = staff.role === 'owner' ? {} : { store_id: staff.store_id };
  const res = await db.collection(COLLECTIONS.stock_logs)
    .where(where)
    .orderBy('created_at', 'desc')
    .limit(100)
    .get();

  return { success: true, list: res.data || [] };
};
