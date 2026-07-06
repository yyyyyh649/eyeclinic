const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');
const { nowDateTime, assertStaff } = require('../_shared/utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const { scope = 'day' } = event;

  try {
    const staff = await assertStaff(cloud.getWXContext());
    const db = cloud.database();
    const _ = db.command;

    // 计算时间范围
    const now = new Date();
    let startDate;
    if (scope === 'week') {
      startDate = new Date(now.getTime() - 7 * 86400000);
    } else if (scope === 'month') {
      startDate = new Date(now.getTime() - 30 * 86400000);
    } else {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    }

    const startStr = startDate.toISOString().split('T')[0];

    // 查询订单
    const ordersRes = await db.collection(COLLECTIONS.orders)
      .where({
        store_id: staff.store_id || _.exists(true),
        order_date: _.gte(startStr)
      })
      .orderBy('order_date', 'desc')
      .limit(100)
      .get();

    const orders = ordersRes.data;
    const total = orders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);

    // 简单提成计算（可配置）
    const commission_rate = 0.05;
    const commission_total = Math.round(total * commission_rate * 100) / 100;

    // 按店员统计提成
    const staffMap = {};
    orders.forEach(o => {
      const sid = o.staff_id || 'unknown';
      if (!staffMap[sid]) staffMap[sid] = { staff_id: sid, total: 0, count: 0 };
      staffMap[sid].total += Number(o.total) || 0;
      staffMap[sid].count += 1;
    });

    const commission_list = Object.values(staffMap).map(s => ({
      ...s,
      commission: Math.round(s.total * commission_rate * 100) / 100
    }));

    return {
      success: true,
      total,
      commission_total,
      commission_list,
      recent_orders: orders.slice(0, 20)
    };
  } catch (err) {
    console.error('getSalesReport failed:', err);
    return { success: false, message: '获取报表失败' };
  }
};
