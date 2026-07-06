const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');
const { nowDateTime } = require('../_shared/utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

// 安全验证函数
function validateOpenid(openid) {
  if (!openid || typeof openid !== 'string') {
    return false;
  }

  // 防止注入攻击
  if (openid.includes('<') || openid.includes('>') || openid.includes('"') || openid.includes("'")) {
    return false;
  }

  // 微信openid长度限制
  if (openid.length > 28) {
    return false;
  }

  return true;
}

exports.main = async () => {
  const wxContext = cloud.getWXContext();

  // 验证openid安全性
  if (!validateOpenid(wxContext.OPENID)) {
    throw new Error('无效的登录凭证');
  }

  const db = cloud.database();

  try {
    // 并行查询员工和用户信息
    const [staffRes, userRes] = await Promise.all([
      db.collection(COLLECTIONS.staff)
        .where({ openid: wxContext.OPENID })
        .limit(1)
        .get(),
      db.collection(COLLECTIONS.users)
        .where({ openid: wxContext.OPENID })
        .limit(1)
        .get()
    ]);

    const staff = staffRes.data.length ? staffRes.data[0] : null;

    if (userRes.data.length) {
      // 脱敏用户数据，保护隐私
      const user = {
        ...userRes.data[0],
        // 不返回敏感信息
        sensitive_data: undefined
      };

      return {
        success: true,
        openid: wxContext.OPENID,
        user,
        staff
      };
    }

    // 创建新用户时，使用更安全的默认值
    const user = {
      openid: wxContext.OPENID,
      phone: '',
      nickname: '',
      avatar: '',
      level: 0,            // 0=普通会员，统一等级编号
      points: 0,
      balance: 0,
      total_spent: 0,      // 累计消费，用于等级计算
      store_id: 'store_001',
      created_at: nowDateTime(),
      security_version: '1.0',
      last_login: nowDateTime()
    };

    const addRes = await db.collection(COLLECTIONS.users).add({ data: user });

    return {
      success: true,
      openid: wxContext.OPENID,
      user: {
        ...user,
        _id: addRes._id
      },
      staff
    };
  } catch (err) {
    console.error('登录失败:', err);
    throw new Error('登录服务暂时不可用');
  }
};
