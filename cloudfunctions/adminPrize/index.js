const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');
const { assertStaff } = require('../_shared/utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

async function listPrizes(db) {
  const res = await db.collection(COLLECTIONS.prizes)
    .orderBy('sort', 'asc')
    .orderBy('created_at', 'desc')
    .limit(200)
    .get();
  return { success: true, list: res.data || [] };
}

async function addPrize(db, prize) {
  if (!prize || !prize.name) {
    return { success: false, message: '奖品名称不能为空' };
  }
  const probability = Number(prize.probability);
  if (isNaN(probability) || probability < 0 || probability > 1) {
    return { success: false, message: '中奖概率需在 0~1 之间' };
  }
  const data = {
    name: prize.name.trim(),
    icon: prize.icon || '🎁',
    probability,
    stock: prize.stock !== undefined ? Number(prize.stock) : -1,
    enabled: prize.enabled !== false,
    sort: Number(prize.sort) || 0,
    created_at: new Date(),
    updated_at: new Date()
  };
  const res = await db.collection(COLLECTIONS.prizes).add({ data });
  return { success: true, _id: res._id, message: '添加成功' };
}

async function updatePrize(db, prizeId, prize) {
  if (!prizeId) {
    return { success: false, message: '奖品 ID 不能为空' };
  }
  const updateData = {};
  if (prize.name !== undefined) updateData.name = prize.name.trim();
  if (prize.icon !== undefined) updateData.icon = prize.icon || '🎁';
  if (prize.probability !== undefined) {
    const probability = Number(prize.probability);
    if (isNaN(probability) || probability < 0 || probability > 1) {
      return { success: false, message: '中奖概率需在 0~1 之间' };
    }
    updateData.probability = probability;
  }
  if (prize.stock !== undefined) updateData.stock = Number(prize.stock);
  if (prize.enabled !== undefined) updateData.enabled = prize.enabled !== false;
  if (prize.sort !== undefined) updateData.sort = Number(prize.sort) || 0;
  updateData.updated_at = new Date();

  await db.collection(COLLECTIONS.prizes).doc(prizeId).update({ data: updateData });
  return { success: true, message: '更新成功' };
}

async function deletePrize(db, prizeId) {
  if (!prizeId) {
    return { success: false, message: '奖品 ID 不能为空' };
  }
  await db.collection(COLLECTIONS.prizes).doc(prizeId).remove();
  return { success: true, message: '删除成功' };
}

exports.main = async (event) => {
  try {
    await assertStaff(cloud.getWXContext());
    const db = cloud.database();
    const { action } = event;

    switch (action) {
      case 'list':
        return await listPrizes(db);
      case 'add':
        return await addPrize(db, event.prize);
      case 'update':
        return await updatePrize(db, event.prizeId, event.prize);
      case 'delete':
        return await deletePrize(db, event.prizeId);
      default:
        return { success: false, message: '未知操作' };
    }
  } catch (err) {
    console.error('adminPrize failed:', err);
    return { success: false, message: err.message || '操作失败' };
  }
};
