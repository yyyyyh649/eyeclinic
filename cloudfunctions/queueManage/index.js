const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');
const { nowDateTime, assertStaff } = require('../_shared/utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

// 状态流转：pending(待确认) → checked_in(已到店) → serving(服务中) → completed(已完成)
//                                                            → skipped(过号)
//                                            → cancelled(已取消)

const STATUS_TEXT = {
  pending: '待确认',
  checked_in: '已到店',
  serving: '服务中',
  completed: '已完成',
  cancelled: '已取消',
  skipped: '过号'
};

exports.main = async (event) => {
  const { action } = event;

  try {
    switch (action) {
      case 'list':
        return await handleList(event);
      case 'checkin':
        return await handleCheckin(event);
      case 'call':
        return await handleCall(event);
      case 'complete':
        return await handleComplete(event);
      case 'skip':
        return await handleSkip(event);
      default:
        return { success: false, message: '未知操作: ' + action };
    }
  } catch (err) {
    // assertStaff 抛出的错误直接返回
    if (err.message === '无员工权限' || err.message === '角色权限不足') {
      return { success: false, message: err.message };
    }
    return { success: false, message: '操作失败：' + (err.message || '请重试') };
  }
};

// 查询今日排队列表
async function handleList(event) {
  const staff = await assertStaff(cloud.getWXContext());
  const db = cloud.database();
  const { store_id, date, status } = event;

  const targetStore = store_id || staff.store_id;
  const today = date || new Date().toISOString().slice(0, 10);

  let query = db.collection(COLLECTIONS.appointments)
    .where({ store_id: targetStore, date: today });

  // 如果指定了状态过滤
  if (status && status !== 'all') {
    query = db.collection(COLLECTIONS.appointments)
      .where({ store_id: targetStore, date: today, status });
  }

  const res = await query
    .orderBy('time_slot', 'asc')
    .orderBy('queue_no', 'asc')
    .limit(100)
    .get();

  // 统计各状态人数
  const stats = { pending: 0, checked_in: 0, serving: 0, completed: 0, skipped: 0, cancelled: 0 };
  (res.data || []).forEach(item => {
    if (stats.hasOwnProperty(item.status)) {
      stats[item.status]++;
    }
  });

  // 当前正在服务的号
  const serving = (res.data || []).filter(item => item.status === 'serving');

  return {
    success: true,
    list: (res.data || []).map(item => ({
      ...item,
      statusText: STATUS_TEXT[item.status] || item.status
    })),
    stats,
    currentServing: serving.length ? serving[0] : null
  };
}

// 扫码核销 - 用户到店，pending → checked_in
async function handleCheckin(event) {
  const staff = await assertStaff(cloud.getWXContext());
  const db = cloud.database();
  const _ = db.command;
  const { appointmentId } = event;

  if (!appointmentId) {
    return { success: false, message: '缺少预约ID' };
  }

  const res = await db.collection(COLLECTIONS.appointments).doc(appointmentId).get();
  if (!res.data) {
    return { success: false, message: '预约不存在' };
  }

  const appointment = res.data;
  if (appointment.status !== 'pending') {
    return { success: false, message: '该预约状态无法核销（当前：' + (STATUS_TEXT[appointment.status] || appointment.status) + '）' };
  }

  await db.collection(COLLECTIONS.appointments).doc(appointmentId).update({
    data: {
      status: 'checked_in',
      checkin_time: nowDateTime(),
      checkin_staff_id: staff._id,
      statusHistory: _.push({
        status: 'checked_in',
        time: nowDateTime(),
        note: '扫码到店核销',
        staffId: staff._id
      })
    }
  });

  return { success: true, message: '核销成功，用户已到店', appointment };
}

// 叫号 - checked_in → serving
async function handleCall(event) {
  const staff = await assertStaff(cloud.getWXContext());
  const db = cloud.database();
  const _ = db.command;
  const { appointmentId } = event;

  if (!appointmentId) {
    return { success: false, message: '缺少预约ID' };
  }

  const res = await db.collection(COLLECTIONS.appointments).doc(appointmentId).get();
  if (!res.data) {
    return { success: false, message: '预约不存在' };
  }

  const appointment = res.data;
  if (appointment.status !== 'checked_in' && appointment.status !== 'skipped') {
    return { success: false, message: '只能叫已到店或过号的用户（当前：' + (STATUS_TEXT[appointment.status] || appointment.status) + '）' };
  }

  await db.collection(COLLECTIONS.appointments).doc(appointmentId).update({
    data: {
      status: 'serving',
      called_time: nowDateTime(),
      served_staff_id: staff._id,
      statusHistory: _.push({
        status: 'serving',
        time: nowDateTime(),
        note: '叫号开始服务',
        staffId: staff._id
      })
    }
  });

  return { success: true, message: '叫号成功', appointment };
}

// 完成服务 - serving → completed
async function handleComplete(event) {
  const staff = await assertStaff(cloud.getWXContext());
  const db = cloud.database();
  const _ = db.command;
  const { appointmentId } = event;

  if (!appointmentId) {
    return { success: false, message: '缺少预约ID' };
  }

  const res = await db.collection(COLLECTIONS.appointments).doc(appointmentId).get();
  if (!res.data) {
    return { success: false, message: '预约不存在' };
  }

  const appointment = res.data;
  if (appointment.status !== 'serving') {
    return { success: false, message: '只能完成服务中的预约（当前：' + (STATUS_TEXT[appointment.status] || appointment.status) + '）' };
  }

  await db.collection(COLLECTIONS.appointments).doc(appointmentId).update({
    data: {
      status: 'completed',
      completed_time: nowDateTime(),
      statusHistory: _.push({
        status: 'completed',
        time: nowDateTime(),
        note: '服务完成',
        staffId: staff._id
      })
    }
  });

  return { success: true, message: '服务已完成', appointment };
}

// 过号 - checked_in → skipped
async function handleSkip(event) {
  const staff = await assertStaff(cloud.getWXContext());
  const db = cloud.database();
  const _ = db.command;
  const { appointmentId } = event;

  if (!appointmentId) {
    return { success: false, message: '缺少预约ID' };
  }

  const res = await db.collection(COLLECTIONS.appointments).doc(appointmentId).get();
  if (!res.data) {
    return { success: false, message: '预约不存在' };
  }

  const appointment = res.data;
  if (appointment.status !== 'checked_in') {
    return { success: false, message: '只能将已到店的用户标记过号（当前：' + (STATUS_TEXT[appointment.status] || appointment.status) + '）' };
  }

  await db.collection(COLLECTIONS.appointments).doc(appointmentId).update({
    data: {
      status: 'skipped',
      skipped_time: nowDateTime(),
      statusHistory: _.push({
        status: 'skipped',
        time: nowDateTime(),
        note: '用户过号',
        staffId: staff._id
      })
    }
  });

  return { success: true, message: '已标记过号', appointment };
}
