const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');
const { assertStaff } = require('../_shared/utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

async function listArchives(db, event) {
  const { keyword, page = 1, pageSize = 20 } = event;
  const skip = (page - 1) * pageSize;
  const _ = db.command;

  const where = {};
  if (event.exam_date) where.exam_date = event.exam_date;

  const res = await db.collection(COLLECTIONS.archives)
    .where(where)
    .orderBy('created_at', 'desc')
    .skip(skip)
    .limit(pageSize)
    .get();

  const archives = res.data || [];
  const userIds = [...new Set(archives.map(a => a.user_id).filter(Boolean))];
  const userMap = {};

  if (userIds.length) {
    const userRes = await db.collection(COLLECTIONS.users)
      .where({ _id: _.in(userIds) })
      .limit(userIds.length)
      .get();
    userRes.data.forEach(u => { userMap[u._id] = u; });
  }

  let list = archives.map(a => ({ ...a, user: userMap[a.user_id] || null }));

  if (keyword) {
    const k = keyword.trim().toLowerCase();
    list = list.filter(item => {
      const user = item.user || {};
      return (user.nickname && user.nickname.toLowerCase().includes(k)) ||
             (user.phone && user.phone.includes(k)) ||
             (item.staff_name && item.staff_name.toLowerCase().includes(k));
    });
  }

  return { success: true, list };
}

exports.main = async (event) => {
  try {
    await assertStaff(cloud.getWXContext());
    const db = cloud.database();
    const { action } = event;

    if (action === 'list' || !action) {
      return await listArchives(db, event);
    }

    return { success: false, message: '未知操作' };
  } catch (err) {
    console.error('adminArchives failed:', err);
    return { success: false, message: err.message || '操作失败' };
  }
};
