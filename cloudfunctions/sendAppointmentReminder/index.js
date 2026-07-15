const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const { appointmentId, type } = event;
  const db = cloud.database();

  try {
    // 获取预约信息
    const appointmentRes = await db.collection(COLLECTIONS.appointments).doc(appointmentId).get();
    if (!appointmentRes.data) {
      return { success: false, message: '预约不存在' };
    }

    const appointment = appointmentRes.data;
    const userRes = await db.collection(COLLECTIONS.users).doc(appointment.user_id).get();
    if (!userRes.data) {
      return { success: false, message: '用户不存在' };
    }

    const user = userRes.data;
    const storeRes = await db.collection(COLLECTIONS.stores).doc(appointment.store_id).get();
    if (!storeRes.data) {
      return { success: false, message: '门店不存在' };
    }

    const store = storeRes.data;

    // 发送模板消息
    const messageData = {
      touser: user.openid,
      template_id: 'appointment_reminder', // 需要在小程序后台配置
      page: '/pages/appointment/detail?id=' + appointmentId,
      data: {
        thing1: {
          value: store.name
        },
        date2: {
          value: appointment.date
        },
        time3: {
          value: appointment.time_slot
        },
        thing4: {
          value: type === 'confirm' ? '已确认' : '即将开始'
        }
      }
    };

    // 调用云函数发送模板消息
    await cloud.callFunction({
      name: 'sendSubscribeMsg',
      data: {
        messageData
      }
    });

    return { success: true, message: '提醒发送成功' };
  } catch (err) {
    return { success: false, message: '提醒发送失败' };
  }
};