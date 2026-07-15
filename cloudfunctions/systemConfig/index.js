const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');
const { nowDateTime, assertStaff } = require('../_shared/utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

// 系统配置存储在 system_config 集合，单文档 _id: 'main'
const CONFIG_DOC_ID = 'main';

exports.main = async (event) => {
  const db = cloud.database();

  try {
    const staff = await assertStaff(cloud.getWXContext(), ['staff', 'owner', 'manager']);

    switch (event.action) {
      case 'get':
        return await handleGet(db);
      case 'update':
        return await handleUpdate(db, staff, event);
      case 'listStaff':
        return await handleListStaff(db, staff);
      default:
        return { success: false, message: '未知操作: ' + event.action };
    }
  } catch (err) {
    if (err.message === '无员工权限' || err.message === '角色权限不足') {
      return { success: false, message: err.message };
    }
    return { success: false, message: '操作失败：' + (err.message || '请重试') };
  }
};

// 获取系统配置
async function handleGet(db) {
  const res = await db.collection(COLLECTIONS.system_config || 'system_config').doc(CONFIG_DOC_ID).get().catch(() => null);

  if (!res || !res.data) {
    // 返回默认配置
    return {
      success: true,
      config: {
        store_name: '',
        store_address: '',
        commission_rate: 0.05,
        low_stock_threshold: 5,
        business_hours: '09:00-21:00'
      }
    };
  }

  return { success: true, config: res.data };
}

// 更新系统配置
async function handleUpdate(db, staff, event) {
  const { config } = event;
  if (!config || typeof config !== 'object') {
    return { success: false, message: '配置参数错误' };
  }

  // 白名单字段，防止篡改 _id 等
  const allowedFields = ['store_name', 'store_address', 'commission_rate', 'low_stock_threshold', 'business_hours', 'contact_phone'];
  const updateData = {};
  allowedFields.forEach(field => {
    if (config.hasOwnProperty(field)) {
      updateData[field] = config[field];
    }
  });
  updateData.updated_at = nowDateTime();
  updateData.updated_by = staff._id;

  await db.collection(COLLECTIONS.system_config || 'system_config').doc(CONFIG_DOC_ID).set({
    data: {
      _id: CONFIG_DOC_ID,
      ...updateData,
      created_at: nowDateTime()
    }
  }).catch(async () => {
    // doc 已存在则 update
    await db.collection(COLLECTIONS.system_config || 'system_config').doc(CONFIG_DOC_ID).update({ data: updateData });
  });

  return { success: true, message: '保存成功' };
}

// 查询员工列表
async function handleListStaff(db, staff) {
  // 普通员工只能看本店，owner/manager 可看全部
  let query = {};
  if (staff.role === 'staff' && staff.store_id) {
    query.store_id = staff.store_id;
  }

  const res = await db.collection(COLLECTIONS.staff)
    .where(query)
    .limit(100)
    .get();

  // 脱敏：不返回密码等敏感字段
  const list = (res.data || []).map(item => {
    const { password, ...safe } = item;
    return safe;
  });

  return { success: true, list };
}
