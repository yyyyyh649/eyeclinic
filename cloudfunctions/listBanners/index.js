const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  try {
    const db = cloud.database();

    const res = await db.collection(COLLECTIONS.banners)
      .where({ enabled: true })
      .orderBy('sort', 'asc')
      .limit(10)
      .get();

    return { success: true, list: res.data };
  } catch (err) {
    console.error('listBanners failed:', err);
    return { success: true, list: [] };
  }
};
