const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('./constants');

function nowDateTime() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/**
 * 根据累计消费计算会员等级
 * 等级编号统一：0=普通 / 1=银卡 / 2=金卡 / 3=钻石
 * @param {number} totalSpent - 累计消费金额
 * @returns {number} 等级编号 0-3
 */
function calcLevel(totalSpent) {
  if (totalSpent >= 8000) return 3;
  if (totalSpent >= 2000) return 2;
  if (totalSpent >= 500) return 1;
  return 0;
}

async function assertStaff(context, allowedRoles = ['staff', 'owner']) {
  const wxContext = cloud.getWXContext();
  const db = cloud.database();
  const res = await db.collection(COLLECTIONS.staff)
    .where({ openid: wxContext.OPENID })
    .limit(1)
    .get();

  if (!res.data.length) {
    throw new Error('无员工权限');
  }

  const staff = res.data[0];
  if (!allowedRoles.includes(staff.role)) {
    throw new Error('角色权限不足');
  }

  return staff;
}

module.exports = {
  nowDateTime,
  calcLevel,
  assertStaff
};
