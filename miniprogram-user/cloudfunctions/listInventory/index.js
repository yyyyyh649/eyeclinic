const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('./_shared/constants');
const { assertStaff } = require('./_shared/utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async () => {
  const staff = await assertStaff(cloud.getWXContext(), ['staff', 'manager', 'owner']);
  const db = cloud.database();

  const where = staff.role === 'owner' ? {} : { store_id: staff.store_id };
  const res = await db.collection(COLLECTIONS.inventory)
    .where(where)
    .orderBy('stock_qty', 'asc')
    .limit(200)
    .get();

  return { success: true, list: res.data || [] };
};
