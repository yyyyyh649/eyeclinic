const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const { category, sortType = 'default', page = 1, pageSize = 10 } = event;

  try {
    const db = cloud.database();
    const _ = db.command;

    // 构建查询条件
    const where = { status: _.neq('off') };
    if (category && category !== 'all') {
      where.category_id = category;
    }

    // 排序
    let orderBy = 'created_at';
    let orderDir = 'desc';
    if (sortType === 'sales') { orderBy = 'sales'; orderDir = 'desc'; }
    else if (sortType === 'price-asc') { orderBy = 'price'; orderDir = 'asc'; }
    else if (sortType === 'price-desc') { orderBy = 'price'; orderDir = 'desc'; }

    const skip = (page - 1) * pageSize;
    const res = await db.collection(COLLECTIONS.products)
      .where(where)
      .orderBy(orderBy, orderDir)
      .skip(skip)
      .limit(pageSize)
      .get();

    return { success: true, list: res.data };
  } catch (err) {
    console.error('listProducts failed:', err);
    return { success: false, message: '获取商品列表失败' };
  }
};
