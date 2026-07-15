const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async () => {
  try {
    const db = cloud.database();
    const res = await db.collection(COLLECTIONS.prizes)
      .where({ enabled: true })
      .orderBy('sort', 'asc')
      .orderBy('created_at', 'desc')
      .limit(50)
      .get();

    const prizes = (res.data || []).map(p => ({
      ...p,
      stock: p.stock !== undefined ? p.stock : -1
    }));

    return { success: true, list: prizes };
  } catch (err) {
    console.error('listPrizes failed:', err);
    return { success: true, list: [] };
  }
};
