const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async () => {
  try {
    const db = cloud.database();
    const res = await db.collection(COLLECTIONS.recharge_offers)
      .where({ enabled: true })
      .orderBy('sort', 'asc')
      .orderBy('created_at', 'desc')
      .limit(50)
      .get();

    return { success: true, list: res.data || [] };
  } catch (err) {
    console.error('listRechargeOffers failed:', err);
    return { success: true, list: [] };
  }
};
