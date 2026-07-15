const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');
const { nowDateTime, assertStaff } = require('../_shared/utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

async function listStaff(db, operator) {
  const where = {};
  if (operator.role !== 'owner' && operator.store_id) {
    where.store_id = operator.store_id;
  }
  const res = await db.collection(COLLECTIONS.staff)
    .where(where)
    .orderBy('created_at', 'desc')
    .limit(200)
    .get();
  return { success: true, list: res.data || [] };
}

async function addStaff(db, staff, operator) {
  if (!staff || !staff.openid || !staff.name) {
    return { success: false, message: '员工 openid 和姓名不能为空' };
  }

  const openid = staff.openid.trim();
  const existing = await db.collection(COLLECTIONS.staff).where({ openid }).limit(1).get();
  if (existing.data.length) {
    return { success: false, message: '该 openid 已绑定店员' };
  }

  if (staff.role === 'owner' && operator.role !== 'owner') {
    return { success: false, message: '仅店长可添加店长' };
  }

  const role = staff.role === 'owner' ? 'owner' : 'staff';
  const data = {
    openid,
    name: staff.name.trim(),
    phone: (staff.phone || '').trim(),
    role,
    store_id: staff.store_id || operator.store_id || 'store_001',
    status: staff.status !== 0 ? 1 : 0,
    created_at: nowDateTime(),
    updated_at: nowDateTime(),
    created_by: operator._id || ''
  };

  const res = await db.collection(COLLECTIONS.staff).add({ data });
  return { success: true, _id: res._id, message: '添加成功' };
}

async function updateStaff(db, staffId, staff, operator) {
  if (!staffId) {
    return { success: false, message: '员工 ID 不能为空' };
  }

  const target = await db.collection(COLLECTIONS.staff).doc(staffId).get();
  if (!target.data) {
    return { success: false, message: '员工不存在' };
  }

  if (target.data.role === 'owner' && operator.role !== 'owner') {
    return { success: false, message: '仅店长可修改店长信息' };
  }

  const updateData = {
    name: staff.name !== undefined ? staff.name.trim() : target.data.name,
    phone: staff.phone !== undefined ? staff.phone.trim() : target.data.phone,
    role: staff.role !== undefined ? (staff.role === 'owner' ? 'owner' : 'staff') : target.data.role,
    store_id: staff.store_id !== undefined ? staff.store_id : (target.data.store_id || 'store_001'),
    status: staff.status !== undefined ? (staff.status !== 0 ? 1 : 0) : target.data.status,
    updated_at: nowDateTime()
  };

  if (updateData.role === 'owner' && operator.role !== 'owner') {
    return { success: false, message: '仅店长可设置店长角色' };
  }

  await db.collection(COLLECTIONS.staff).doc(staffId).update({ data: updateData });
  return { success: true, message: '更新成功' };
}

async function deleteStaff(db, staffId, operator) {
  if (!staffId) {
    return { success: false, message: '员工 ID 不能为空' };
  }

  const target = await db.collection(COLLECTIONS.staff).doc(staffId).get();
  if (!target.data) {
    return { success: false, message: '员工不存在' };
  }

  if (target.data.role === 'owner' && operator.role !== 'owner') {
    return { success: false, message: '仅店长可删除店长' };
  }

  await db.collection(COLLECTIONS.staff).doc(staffId).remove();
  return { success: true, message: '删除成功' };
}

exports.main = async (event) => {
  try {
    const operator = await assertStaff(cloud.getWXContext(), ['owner']);
    const db = cloud.database();
    const { action } = event;

    switch (action) {
      case 'list':
        return await listStaff(db, operator);
      case 'add':
        return await addStaff(db, event.staff, operator);
      case 'update':
        return await updateStaff(db, event.staffId, event.staff, operator);
      case 'delete':
        return await deleteStaff(db, event.staffId, operator);
      default:
        return { success: false, message: '未知操作' };
    }
  } catch (err) {
    console.error('adminStaff failed:', err);
    return { success: false, message: err.message || '操作失败' };
  }
};
