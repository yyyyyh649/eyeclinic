const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('./constants');

function nowDateTime() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function calcLevel(points) {
  if (points >= 2000) return 3;
  if (points >= 500) return 2;
  return 1;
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

  // 检查账号状态
  if (staff.status === 0 || staff.status === 'disabled') {
    throw new Error('账号已被禁用');
  }

  return staff;
}

// 基于 schema 的输入验证（从顶层 security.js 合并）
function validateInput(data, schema) {
  if (!data) return { valid: false, message: '数据不能为空' };

  for (const [key, rule] of Object.entries(schema)) {
    const value = data[key];

    if (rule.required && (value === undefined || value === null || value === '')) {
      return { valid: false, message: `字段 ${key} 不能为空` };
    }

    if (!rule.required && (value === undefined || value === null || value === '')) {
      continue;
    }

    if (rule.type && typeof value !== rule.type) {
      return { valid: false, message: `字段 ${key} 类型必须是 ${rule.type}` };
    }

    if (rule.min !== undefined && value < rule.min) {
      return { valid: false, message: `字段 ${key} 不能小于 ${rule.min}` };
    }

    if (rule.max !== undefined && value > rule.max) {
      return { valid: false, message: `字段 ${key} 不能大于 ${rule.max}` };
    }

    if (rule.enum && !rule.enum.includes(value)) {
      return { valid: false, message: `字段 ${key} 必须是以下值之一: ${rule.enum.join(', ')}` };
    }
  }

  return { valid: true };
}

module.exports = {
  nowDateTime,
  calcLevel,
  assertStaff,
  validateInput
};
