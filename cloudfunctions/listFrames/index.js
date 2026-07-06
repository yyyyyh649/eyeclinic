const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  try {
    const db = cloud.database();

    // 获取支持试戴的镜框（tryOn=true 或有 tryOnImage 字段）
    const res = await db.collection(COLLECTIONS.products)
      .where({
        category_id: 'frames',
        try_on: true
      })
      .limit(20)
      .get();

    return { success: true, list: res.data };
  } catch (err) {
    console.error('listFrames failed:', err);
    // 降级：尝试获取所有镜架类商品
    try {
      const db = cloud.database();
      const res = await db.collection(COLLECTIONS.products)
        .where({ category_id: 'frames' })
        .limit(20)
        .get();
      return { success: true, list: res.data };
    } catch (e) {
      return { success: false, message: '获取镜框列表失败' };
    }
  }
};
