const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('./_shared/constants');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async () => {
  const wxContext = cloud.getWXContext();
  const db = cloud.database();

  const userRes = await db.collection(COLLECTIONS.users)
    .where({ openid: wxContext.OPENID })
    .limit(1)
    .get();

  if (!userRes.data.length) {
    return { success: true, list: [] };
  }

  const listRes = await db.collection(COLLECTIONS.archives)
    .where({ user_id: userRes.data[0]._id })
    .orderBy('exam_date', 'desc')
    .get();

  return {
    success: true,
    list: listRes.data || []
  };
};

