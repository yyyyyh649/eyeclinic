const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('./_shared/constants');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async () => {
  const db = cloud.database();

  // 只查询必要的字段，减少数据传输量
  const res = await db.collection(COLLECTIONS.inventory)
    .where({ category: 'frame' })
    .field({
      name: true,
      image: true,
      tryOnImage: true,
      price: true,
      _id: true
    })
    .limit(100)
    .get();

  return { success: true, list: res.data || [] };
};
