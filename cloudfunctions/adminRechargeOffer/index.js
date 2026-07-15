const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');
const { assertStaff } = require('../_shared/utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

async function listOffers(db) {
  const res = await db.collection(COLLECTIONS.recharge_offers)
    .orderBy('sort', 'asc')
    .orderBy('created_at', 'desc')
    .limit(200)
    .get();
  return { success: true, list: res.data || [] };
}

async function addOffer(db, offer) {
  if (!offer || offer.amount === undefined || offer.amount === '') {
    return { success: false, message: '充值金额不能为空' };
  }
  const data = {
    amount: Number(offer.amount) || 0,
    gift: Number(offer.gift) || 0,
    sort: Number(offer.sort) || 0,
    enabled: offer.enabled !== false,
    created_at: new Date(),
    updated_at: new Date()
  };
  const res = await db.collection(COLLECTIONS.recharge_offers).add({ data });
  return { success: true, _id: res._id, message: '添加成功' };
}

async function updateOffer(db, offerId, offer) {
  if (!offerId) {
    return { success: false, message: '优惠 ID 不能为空' };
  }
  const updateData = {};
  if (offer.amount !== undefined) updateData.amount = Number(offer.amount) || 0;
  if (offer.gift !== undefined) updateData.gift = Number(offer.gift) || 0;
  if (offer.sort !== undefined) updateData.sort = Number(offer.sort) || 0;
  if (offer.enabled !== undefined) updateData.enabled = offer.enabled !== false;
  updateData.updated_at = new Date();

  await db.collection(COLLECTIONS.recharge_offers).doc(offerId).update({ data: updateData });
  return { success: true, message: '更新成功' };
}

async function deleteOffer(db, offerId) {
  if (!offerId) {
    return { success: false, message: '优惠 ID 不能为空' };
  }
  await db.collection(COLLECTIONS.recharge_offers).doc(offerId).remove();
  return { success: true, message: '删除成功' };
}

exports.main = async (event) => {
  try {
    await assertStaff(cloud.getWXContext());
    const db = cloud.database();
    const { action } = event;

    switch (action) {
      case 'list':
        return await listOffers(db);
      case 'add':
        return await addOffer(db, event.offer);
      case 'update':
        return await updateOffer(db, event.offerId, event.offer);
      case 'delete':
        return await deleteOffer(db, event.offerId);
      default:
        return { success: false, message: '未知操作' };
    }
  } catch (err) {
    console.error('adminRechargeOffer failed:', err);
    return { success: false, message: err.message || '操作失败' };
  }
};
