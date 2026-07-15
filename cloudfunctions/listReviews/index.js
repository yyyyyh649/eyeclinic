const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const { productId, page = 1, pageSize = 10 } = event;
  const db = cloud.database();

  try {
    // 查询评价列表
    const res = await db.collection(COLLECTIONS.reviews)
      .where({
        productId,
        status: 'published'
      })
      .orderBy('createdAt', 'desc')
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .get();

    // 计算平均评分
    const totalRating = await db.collection(COLLECTIONS.reviews)
      .where({
        productId,
        status: 'published'
      })
      .field({
        rating: true
      })
      .get()
      .then(res => res.data.reduce((sum, item) => sum + item.rating, 0));

    const count = await db.collection(COLLECTIONS.reviews)
      .where({
        productId,
        status: 'published'
      })
      .count()
      .then(res => res.total);

    const averageRating = count > 0 ? (totalRating / count).toFixed(1) : 0;

    return {
      success: true,
      list: res.data || [],
      averageRating,
      totalCount: count,
      page,
      pageSize
    };
  } catch (err) {
    return { success: false, message: '获取评价失败' };
  }
};