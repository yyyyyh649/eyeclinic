const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('./_shared/constants');
const { assertStaff } = require('./_shared/utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const { templateId, date } = event;
  if (!templateId || !date) {
    return { success: false, message: '缺少模板或日期' };
  }

  const db = cloud.database();

  try {
    // 鉴权：仅店员/管理员可触发订阅消息群发
    const staff = await assertStaff(cloud.getWXContext(), ['staff', 'owner', 'manager']);

    const apptRes = await db.collection(COLLECTIONS.appointments)
      .where({ date, status: 'confirmed' })
      .get();

    const list = apptRes.data || [];

    // TODO: 实际发送时需补充用户订阅关系及模板字段映射
    // for (const appt of list) {
    //   await cloud.openapi.subscribeMessage.send({
    //     touser: appt.openid,
    //     templateId,
    //     data: { ... }
    //   });
    // }

    return {
      success: true,
      message: '任务执行完成',
      total: list.length,
      triggeredBy: staff.name || staff._id
    };
  } catch (err) {
    if (err.message === '无员工权限' || err.message === '角色权限不足') {
      return { success: false, message: err.message };
    }
    return { success: false, message: '发送失败：' + (err.message || '请重试') };
  }
};
