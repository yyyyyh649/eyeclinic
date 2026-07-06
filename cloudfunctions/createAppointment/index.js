const cloud = require('wx-server-sdk');
const { COLLECTIONS, STORE_IDS } = require('../_shared/constants');
const { nowDateTime } = require('../_shared/utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const { store_id, date, time_slot, service_type } = event;
  if (!STORE_IDS.includes(store_id)) {
    return { success: false, message: '门店参数错误' };
  }
  if (!date || !time_slot || !service_type) {
    return { success: false, message: '预约参数不完整' };
  }

  const wxContext = cloud.getWXContext();
  const db = cloud.database();

  const userRes = await db.collection(COLLECTIONS.users).where({ openid: wxContext.OPENID }).limit(1).get();
  if (!userRes.data.length) {
    return { success: false, message: '用户未注册' };
  }

  const user = userRes.data[0];
  const counterId = `${store_id}_${date}_${time_slot}`;

  const queue_no = await db.runTransaction(async (transaction) => {
    const counterDoc = await transaction.collection(COLLECTIONS.appointment_counters).doc(counterId).get().catch(() => null);

    let next = 1;
    if (!counterDoc || !counterDoc.data) {
      await transaction.collection(COLLECTIONS.appointment_counters).doc(counterId).set({
        data: { _id: counterId, queue_no: 1, created_at: nowDateTime() }
      });
    } else {
      next = Number(counterDoc.data.queue_no || 0) + 1;
      await transaction.collection(COLLECTIONS.appointment_counters).doc(counterId).update({ data: { queue_no: next } });
    }

    await transaction.collection(COLLECTIONS.appointments).add({
      data: {
        user_id: user._id,
        store_id,
        date,
        time_slot,
        queue_no: next,
        service_type,
        status: 'pending',
        created_at: nowDateTime()
      }
    });

    return next;
  });

  return {
    success: true,
    queue_no
  };
};
