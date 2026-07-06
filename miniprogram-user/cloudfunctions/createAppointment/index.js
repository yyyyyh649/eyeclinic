const cloud = require('wx-server-sdk');
const { COLLECTIONS, STORE_IDS } = require('./_shared/constants');
const { nowDateTime } = require('./_shared/utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const { store_id, date, time_slot, service_type, notes } = event;
  if (!STORE_IDS.includes(store_id)) {
    return { success: false, message: '门店参数错误' };
  }
  if (!date || !time_slot || !service_type) {
    return { success: false, message: '预约参数不完整' };
  }

  const wxContext = cloud.getWXContext();
  const db = cloud.database();

  try {
    // 先查询用户，获取 user_id
    const userRes = await db.collection(COLLECTIONS.users).where({ openid: wxContext.OPENID }).limit(1).get();
    if (!userRes.data.length) {
      return { success: false, message: '用户未注册' };
    }
    const user = userRes.data[0];

    // 用 user_id 检查是否已预约过相同时间段（appointments 存的是 user_id 而非 openid）
    const existingRes = await db.collection(COLLECTIONS.appointments)
      .where({
        user_id: user._id,
        store_id,
        date,
        time_slot,
        status: 'pending'
      })
      .limit(1)
      .get();

    if (existingRes.data.length) {
      return { success: false, message: '您已预约该时间段，请勿重复预约' };
    }

    const counterId = `${store_id}_${date}_${time_slot}`;

    const result = await db.runTransaction(async (transaction) => {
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

      const addRes = await transaction.collection(COLLECTIONS.appointments).add({
        data: {
          user_id: user._id,
          openid: wxContext.OPENID,
          store_id,
          date,
          time_slot,
          queue_no: next,
          service_type,
          notes: notes || '',
          status: 'pending',
          statusHistory: [
            { status: 'pending', time: nowDateTime(), note: '用户预约' }
          ],
          created_at: nowDateTime()
        }
      });

      return { queue_no: next, appointment_id: addRes._id };
    });

    return {
      success: true,
      queue_no: result.queue_no,
      appointment_id: result.appointment_id
    };
  } catch (err) {
    return { success: false, message: '预约失败：' + (err.message || '请重试') };
  }
};

