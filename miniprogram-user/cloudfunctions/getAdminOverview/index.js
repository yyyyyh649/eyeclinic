const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('./_shared/constants');
const { assertStaff } = require('./_shared/utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

function formatDate(d) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

exports.main = async () => {
  const staff = await assertStaff(cloud.getWXContext(), ['staff', 'manager', 'owner']);
  const db = cloud.database();
  const date = formatDate(new Date());

  const whereAppt = { date };
  const whereLow = { stock_qty: db.command.lte(5) };
  if (staff.role !== 'owner') {
    whereAppt.store_id = staff.store_id;
    whereLow.store_id = staff.store_id;
  }

  const [apptRes, lowRes] = await Promise.all([
    db.collection(COLLECTIONS.appointments).where(whereAppt).orderBy('time_slot', 'asc').limit(50).get(),
    db.collection(COLLECTIONS.inventory).where(whereLow).orderBy('stock_qty', 'asc').limit(50).get()
  ]);

  return {
    success: true,
    todayAppointments: (apptRes.data || []).length,
    lowStockCount: (lowRes.data || []).length,
    appointments: apptRes.data || [],
    lowStocks: lowRes.data || []
  };
};
