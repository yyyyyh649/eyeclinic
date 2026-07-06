// 云函数安全中间件
const cloud = require('wx-server-sdk');

// 通用的输入验证函数
function validateInput(data, schema) {
  if (!data) return { valid: false, message: '数据不能为空' };

  for (const [key, rule] of Object.entries(schema)) {
    const value = data[key];

    // 检查必需字段
    if (rule.required && (value === undefined || value === null || value === '')) {
      return { valid: false, message: `字段 ${key} 不能为空` };
    }

    // 如果字段不是必需的且为空，跳过验证
    if (!rule.required && (value === undefined || value === null || value === '')) {
      continue;
    }

    // 类型验证
    if (rule.type && typeof value !== rule.type) {
      return { valid: false, message: `字段 ${key} 类型必须是 ${rule.type}` };
    }

    // 长度验证
    if (rule.minLength && value.length < rule.minLength) {
      return { valid: false, message: `字段 ${key} 长度不能少于 ${rule.minLength} 个字符` };
    }

    if (rule.maxLength && value.length > rule.maxLength) {
      return { valid: false, message: `字段 ${key} 长度不能超过 ${rule.maxLength} 个字符` };
    }

    // 数值范围验证
    if (rule.min !== undefined && value < rule.min) {
      return { valid: false, message: `字段 ${key} 不能小于 ${rule.min}` };
    }

    if (rule.max !== undefined && value > rule.max) {
      return { valid: false, message: `字段 ${key} 不能大于 ${rule.max}` };
    }

    // 枚举值验证
    if (rule.enum && !rule.enum.includes(value)) {
      return { valid: false, message: `字段 ${key} 必须是以下值之一: ${rule.enum.join(', ')}` };
    }

    // 正则验证
    if (rule.pattern && !rule.pattern.test(value)) {
      return { valid: false, message: `字段 ${key} 格式不正确` };
    }
  }

  return { valid: true };
}

// 权限验证增强
async function enhancedAssertStaff(context, allowedRoles = ['staff'], requiredStoreId = null) {
  const wxContext = cloud.getWXContext();
  const db = cloud.database();

  try {
    const res = await db.collection('staff')
      .where({ openid: wxContext.OPENID })
      .limit(1)
      .get();

    if (!res.data.length) {
      throw new Error('无员工权限');
    }

    const staff = res.data[0];

    // 检查角色权限
    if (!allowedRoles.includes(staff.role)) {
      throw new Error(`角色权限不足，需要: ${allowedRoles.join(' 或 ')}`);
    }

    // 检查门店权限（如果指定了门店ID）
    if (requiredStoreId && staff.store_id && staff.store_id !== requiredStoreId) {
      throw new Error('您没有权限在该门店操作');
    }

    // 检查账号状态
    if (staff.status === 'disabled') {
      throw new Error('账号已被禁用');
    }

    return staff;
  } catch (err) {
    throw err;
  }
}

// SQL注入防护
function sanitizeQuery(query) {
  if (typeof query !== 'string') return query;

  // 移除潜在的SQL注入字符
  return query
    .replace(/'/g, "''")
    .replace(/;/g, '')
    .replace(/--/g, '')
    .replace(/\/\*\//g, '');
}

// 敏感数据处理
function sensitiveDataFilter(data, fieldsToHide) {
  if (!data || typeof data !== 'object') return data;

  const filtered = { ...data };

  fieldsToHide.forEach(field => {
    if (filtered[field]) {
      filtered[field] = '******';
    }
  });

  return filtered;
}

module.exports = {
  validateInput,
  enhancedAssertStaff,
  sanitizeQuery,
  sensitiveDataFilter
};