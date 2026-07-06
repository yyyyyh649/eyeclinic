const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('./_shared/constants');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const db = cloud.database();
  const { category, sortType, page = 1, pageSize = 10 } = event;

  // 构建查询条件
  let query = db.collection(COLLECTIONS.inventory);

  // 添加分类筛选
  if (category && category !== 'all') {
    query = query.where({ category });
  }

  // 添加排序
  switch (sortType) {
    case 'price-asc':
      query = query.orderBy('sell_price', 'asc');
      break;
    case 'price-desc':
      query = query.orderBy('sell_price', 'desc');
      break;
    case 'sales':
      query = query.orderBy('salesCount', 'desc');
      break;
    case 'new':
      query = query.orderBy('createdAt', 'desc');
      break;
    default:
      query = query.orderBy('sell_price', 'asc');
  }

  // 添加分页
  const skip = (page - 1) * pageSize;
  query = query.skip(skip).limit(pageSize);

  // 只查询必要的字段，减少数据传输量
  const res = await query.field({
    name: true,
    coverImage: true,
    sell_price: true,
    salesCount: true,
    _id: true
  }).get();

  return { success: true, list: res.data || [] };
};
