const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');
const { assertStaff } = require('../_shared/utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  try {
    const staff = await assertStaff(cloud.getWXContext());
    const db = cloud.database();
    const _ = db.command;

    // 列出本店客户
    const res = await db.collection(COLLECTIONS.users)
      .where({
        store_id: staff.store_id || _.exists(true)
      })
      .orderBy('created_at', 'desc')
      .limit(100)
      .get();

    const list = res.data.map(u => ({
      _id: u._id,
      nickname: u.nickname || '',
      phone: u.phone || '',
      level: u.level || 0,
      points: u.points || 0,
      balance: u.balance || 0,
      total_spent: u.total_spent || 0,
      store_id: u.store_id,
      created_at: u.created_at
    }));

    return { success: true, list };
  } catch (err) {
    console.error('listCustomers failed:', err);
    return { success: false, message: '获取客户列表失败' };
  }
};
