const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('./_shared/constants');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async () => {
  const db = cloud.database();
  const res = await db.collection(COLLECTIONS.faq).orderBy('sort_order', 'asc').limit(200).get();
  return { success: true, list: res.data || [] };
};
