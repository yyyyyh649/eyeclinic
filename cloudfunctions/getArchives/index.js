const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');
const { nowDateTime, assertStaff } = require('../_shared/utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const { user_id } = event;

  try {
    const db = cloud.database();

    if (user_id) {
      // 店员查询指定用户的档案
      try {
        await assertStaff(cloud.getWXContext());
      } catch (e) {
        return { success: false, message: '无权限查看' };
      }

      const res = await db.collection(COLLECTIONS.archives)
        .where({ user_id })
        .orderBy('created_at', 'desc')
        .limit(20)
        .get();

      return { success: true, list: res.data };
    }

    // 用户查自己的档案
    const wxContext = cloud.getWXContext();
    const res = await db.collection(COLLECTIONS.archives)
      .where({ openid: wxContext.OPENID })
      .orderBy('created_at', 'desc')
      .limit(20)
      .get();

    return { success: true, list: res.data };
  } catch (err) {
    console.error('getArchives failed:', err);
    return { success: false, message: '获取档案失败' };
  }
};
