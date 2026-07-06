const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  try {
    const db = cloud.database();

    const res = await db.collection(COLLECTIONS.faq)
      .orderBy('sort', 'asc')
      .limit(100)
      .get();

    return { success: true, list: res.data };
  } catch (err) {
    console.error('listFaq failed:', err);
    return { success: false, message: '获取FAQ失败' };
  }
};
