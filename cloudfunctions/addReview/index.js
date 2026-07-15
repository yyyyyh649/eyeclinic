const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const { productId, rating, comment, images } = event;
  const wxContext = cloud.getWXContext();
  const db = cloud.database();
  const _ = db.command;

  // 验证输入
  if (!productId || !rating || rating < 1 || rating > 5) {
    return { success: false, message: '参数错误' };
  }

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
    const userId = user._id;

    // 检查用户是否购买过该商品（兼容 items 里 sku_id / product_id 两种字段名）
    const ordersRes = await db.collection(COLLECTIONS.orders)
      .where({ user_id: userId })
      .limit(100)
      .get();

    const hasPurchased = (ordersRes.data || []).some(order => {
      const items = order.items || [];
      return items.some(item => item.sku_id === productId || item.product_id === productId || item.productId === productId);
    });

    if (!hasPurchased) {
      return { success: false, message: '您需要先购买此商品才能评价' };
    }

    // 检查是否已经评价过
    const existingReview = await db.collection(COLLECTIONS.reviews)
      .where({
        user_id: userId,
        productId
      })
      .limit(1)
      .get();

    if (existingReview.data.length) {
      return { success: false, message: '您已经评价过此商品' };
    }

    // 添加评价
    const reviewData = {
      user_id: userId,
      openid: wxContext.OPENID,
      productId,
      rating: Number(rating),
      comment: comment || '',
      images: images || [],
      createdAt: new Date().toISOString(),
      status: 'published'
    };

    await db.collection(COLLECTIONS.reviews).add({
      data: reviewData
    });

    // 更新商品评分（修正 $inc -> _.inc()）
    await db.collection(COLLECTIONS.inventory)
      .doc(productId)
      .update({
        data: {
          reviewCount: _.inc(1),
          totalRating: _.inc(Number(rating))
        }
      });

    return { success: true, message: '评价成功' };
  } catch (err) {
    return { success: false, message: '评价失败：' + (err.message || '请重试') };
  }
};
