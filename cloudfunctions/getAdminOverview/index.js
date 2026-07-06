const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');
const { nowDateTime, assertStaff } = require('../_shared/utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  try {
    const staff = await assertStaff(cloud.getWXContext());
    const db = cloud.database();
    const _ = db.command;

    const today = new Date().toISOString().split('T')[0];

    // 今日预约数
    const appointmentsRes = await db.collection(COLLECTIONS.appointments)
      .where({
        store_id: staff.store_id || _.exists(true),
        date: today
      })
      .get();

    const appointments = appointmentsRes.data;
    const todayAppointments = appointments.length;

    // 低库存预警（库存 <= 5）
    const lowStockRes = await db.collection(COLLECTIONS.inventory)
      .where({
        store_id: staff.store_id || _.exists(true),
        qty: _.lte(5)
      })
      .get();

    const lowStocks = lowStockRes.data;
    const lowStockCount = lowStocks.length;

    return {
      success: true,
      todayAppointments,
      lowStockCount,
      appointments,
      lowStocks
    };
  } catch (err) {
    console.error('getAdminOverview failed:', err);
    return { success: false, message: '获取概览失败' };
  }
};
