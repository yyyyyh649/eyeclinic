const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('./_shared/constants');
const { nowDateTime, assertStaff } = require('./_shared/utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const { sku_id, qty, remark = '' } = event;
  const nQty = Number(qty || 0);
  if (!sku_id || nQty <= 0) {
    return { success: false, message: '出库参数错误' };
  }

  try {
    const staff = await assertStaff(cloud.getWXContext(), ['staff', 'owner', 'manager']);
    const db = cloud.database();
    const _ = db.command;

    const itemRes = await db.collection(COLLECTIONS.inventory).doc(sku_id).get();
    const current = Number((itemRes.data && itemRes.data.stock_qty) || 0);
    if (current < nQty) {
      return { success: false, message: '库存不足' };
    }

    await db.runTransaction(async (transaction) => {
      await transaction.collection(COLLECTIONS.inventory).doc(sku_id).update({
        data: { stock_qty: _.inc(-nQty) }
      });

      await transaction.collection(COLLECTIONS.stock_logs).add({
        data: {
          sku_id,
          store_id: staff.store_id,
          type: 'out',
          qty: nQty,
          remark,
          staff_id: staff._id,
          created_at: nowDateTime()
        }
      });
    });

    return { success: true, message: '出库成功' };
  } catch (err) {
    return { success: false, message: '出库失败：' + (err.message || '请重试') };
  }
};
