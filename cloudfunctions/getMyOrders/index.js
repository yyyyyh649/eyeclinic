const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const wxContext = cloud.getWXContext();
  const db = cloud.database();
  const { page = 1, pageSize = 20, status } = event;

  try {
    // 从 openid 推导用户身份
    const userRes = await db.collection(COLLECTIONS.users)
      .where({ openid: wxContext.OPENID })
      .limit(1)
      .get();

    if (!userRes.data.length) {
      return { success: false, message: '用户未注册' };
    }
    const user = userRes.data[0];

    // 构建查询条件
    let where = { user_id: user._id };
    if (status && status !== 'all') {
      where.status = status;
    }

    const skip = (Number(page) - 1) * Number(pageSize);

    const [countRes, listRes] = await Promise.all([
      db.collection(COLLECTIONS.orders).where(where).count(),
      db.collection(COLLECTIONS.orders)
        .where(where)
        .orderBy('order_date', 'desc')
        .skip(skip)
        .limit(Number(pageSize))
        .get()
    ]);

    return {
      success: true,
      list: listRes.data || [],
      total: countRes.total || 0,
      page: Number(page),
      pageSize: Number(pageSize),
      hasMore: skip + (listRes.data || []).length < (countRes.total || 0)
    };
  } catch (err) {
    return { success: false, message: '获取订单失败：' + (err.message || '请重试') };
  }
};
