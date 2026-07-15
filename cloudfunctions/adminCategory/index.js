const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');
const { assertStaff } = require('../_shared/utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

async function listCategories(db) {
  const res = await db.collection(COLLECTIONS.categories)
    .orderBy('sort', 'asc')
    .orderBy('created_at', 'desc')
    .limit(200)
    .get();
  return { success: true, list: res.data || [] };
}

async function addCategory(db, category) {
  if (!category || !category.name) {
    return { success: false, message: '分类名称不能为空' };
  }
  const data = {
    name: category.name.trim(),
    sort: Number(category.sort) || 0,
    enabled: category.enabled !== false,
    created_at: new Date(),
    updated_at: new Date()
  };
  const res = await db.collection(COLLECTIONS.categories).add({ data });
  return { success: true, _id: res._id, message: '添加成功' };
}

async function updateCategory(db, categoryId, category) {
  if (!categoryId) {
    return { success: false, message: '分类 ID 不能为空' };
  }
  const updateData = {};
  if (category.name !== undefined) updateData.name = category.name.trim();
  if (category.sort !== undefined) updateData.sort = Number(category.sort) || 0;
  if (category.enabled !== undefined) updateData.enabled = category.enabled !== false;
  updateData.updated_at = new Date();

  await db.collection(COLLECTIONS.categories).doc(categoryId).update({ data: updateData });
  return { success: true, message: '更新成功' };
}

async function deleteCategory(db, categoryId) {
  if (!categoryId) {
    return { success: false, message: '分类 ID 不能为空' };
  }
  await db.collection(COLLECTIONS.categories).doc(categoryId).remove();
  return { success: true, message: '删除成功' };
}

exports.main = async (event) => {
  try {
    await assertStaff(cloud.getWXContext());
    const db = cloud.database();
    const { action } = event;

    switch (action) {
      case 'list':
        return await listCategories(db);
      case 'add':
        return await addCategory(db, event.category);
      case 'update':
        return await updateCategory(db, event.categoryId, event.category);
      case 'delete':
        return await deleteCategory(db, event.categoryId);
      default:
        return { success: false, message: '未知操作' };
    }
  } catch (err) {
    console.error('adminCategory failed:', err);
    return { success: false, message: err.message || '操作失败' };
  }
};
