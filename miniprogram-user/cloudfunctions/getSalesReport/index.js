const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('./_shared/constants');
const { assertStaff } = require('./_shared/utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

function getDatePrefix() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function getMonthPrefix() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

exports.main = async (event) => {
  const { scope = 'day' } = event;
  const staff = await assertStaff(cloud.getWXContext(), ['staff', 'owner', 'manager']);
  const db = cloud.database();

  // 从系统配置读取默认佣金率，staff 记录可覆盖
  let defaultCommissionRate = 0.05;
  try {
    const configRes = await db.collection('system_config').doc('main').get();
    if (configRes.data && configRes.data.commission_rate) {
      defaultCommissionRate = Number(configRes.data.commission_rate);
    }
  } catch (e) {
    // 配置不存在时用默认值
  }

  let where = {};
  const prefix = scope === 'month' ? getMonthPrefix() : getDatePrefix();
  where = {
    store_id: staff.role === 'owner' ? db.command.neq('') : staff.store_id,
    order_date: db.RegExp({ regexp: `^${prefix}` })
  };

  const res = await db.collection(COLLECTIONS.orders).where(where).limit(1000).get();
  const list = res.data || [];
  const total = list.reduce((sum, it) => sum + Number(it.total || 0), 0);
  const staffIds = Array.from(new Set(list.map((x) => x.staff_id).filter(Boolean)));

  let staffMap = {};
  if (staffIds.length) {
    const staffRes = await db.collection(COLLECTIONS.staff)
      .where({ _id: db.command.in(staffIds) })
      .get();
    staffMap = (staffRes.data || []).reduce((acc, cur) => {
      acc[cur._id] = cur;
      return acc;
    }, {});
  }

  const commissionByStaff = {};
  list.forEach((order) => {
    const sid = order.staff_id || 'unknown';
    const st = staffMap[sid] || { name: '未知员工' };
    const rate = Number(st.commission_rate || defaultCommissionRate);
    if (!commissionByStaff[sid]) {
      commissionByStaff[sid] = {
        staff_id: sid,
        staff_name: st.name,
        commission_rate: rate,
        sales_total: 0,
        commission_total: 0
      };
    }
    const amount = Number(order.total || 0);
    commissionByStaff[sid].sales_total += amount;
    commissionByStaff[sid].commission_total += amount * rate;
  });

  const commissionList = Object.values(commissionByStaff);

  return {
    success: true,
    scope,
    total,
    count: list.length,
    commission_total: commissionList.reduce((s, x) => s + Number(x.commission_total || 0), 0),
    commission_list: commissionList,
    recent_orders: list.slice(0, 20)
  };
};

