const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');
const { assertStaff } = require('../_shared/utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  try {
    const staff = await assertStaff(cloud.getWXContext());
    const db = cloud.database();
    const _ = db.command;

    const res = await db.collection(COLLECTIONS.inventory)
      .where({
        store_id: staff.store_id || _.exists(true)
      })
      .orderBy('created_at', 'desc')
      .limit(100)
      .get();

    return { success: true, list: res.data };
  } catch (err) {
    console.error('listInventory failed:', err);
    return { success: false, message: '获取库存列表失败' };
  }
};
