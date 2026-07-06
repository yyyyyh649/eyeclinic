const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('./_shared/constants');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async () => {
  const wxContext = cloud.getWXContext();
  const db = cloud.database();
  const _ = db.command;

  const userRes = await db.collection(COLLECTIONS.users)
    .where({ openid: wxContext.OPENID })
    .limit(1)
    .get();

  if (!userRes.data.length) {
    return { success: true, list: [] };
  }

  const user = userRes.data[0];
  const listRes = await db.collection(COLLECTIONS.appointments)
    .where({
      user_id: user._id,
      status: _.in(['pending', 'confirmed', 'done', 'cancelled'])
    })
    .orderBy('created_at', 'desc')
    .limit(30)
    .get();

  return { success: true, list: listRes.data || [] };
};
