const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');
const { assertStaff } = require('../_shared/utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

async function listProducts(db, event) {
  const { keyword } = event;
  let query = db.collection(COLLECTIONS.products)
    .orderBy('sort', 'asc')
    .orderBy('created_at', 'desc')
    .limit(200);

  if (keyword && keyword.trim()) {
    const k = keyword.trim();
    const _ = db.command;
    query = db.collection(COLLECTIONS.products)
      .where(_.or([
        { name: db.RegExp({ regexp: k, options: 'i' }) },
        { subtitle: db.RegExp({ regexp: k, options: 'i' }) }
      ]))
      .orderBy('sort', 'asc')
      .orderBy('created_at', 'desc')
      .limit(200);
  }

  const res = await query.get();
  return { success: true, list: res.data || [] };
}

async function addProduct(db, product) {
  if (!product || !product.name) {
    return { success: false, message: '商品名称不能为空' };
  }
  const data = {
    name: product.name.trim(),
    coverImage: (product.coverImage || '').trim(),
    subtitle: (product.subtitle || '').trim(),
    category_id: product.category_id || '',
    price: Number(product.price) || 0,
    sales: Number(product.sales) || 0,
    sort: Number(product.sort) || 0,
    status: product.status === 'off' ? 'off' : 'on',
    created_at: new Date(),
    updated_at: new Date()
  };
  const res = await db.collection(COLLECTIONS.products).add({ data });
  return { success: true, _id: res._id, message: '添加成功' };
}

async function updateProduct(db, productId, product) {
  if (!productId) {
    return { success: false, message: '商品 ID 不能为空' };
  }
  const updateData = {};
  if (product.name !== undefined) updateData.name = product.name.trim();
  if (product.coverImage !== undefined) updateData.coverImage = product.coverImage.trim();
  if (product.subtitle !== undefined) updateData.subtitle = product.subtitle.trim();
  if (product.category_id !== undefined) updateData.category_id = product.category_id || '';
  if (product.price !== undefined) updateData.price = Number(product.price) || 0;
  if (product.sales !== undefined) updateData.sales = Number(product.sales) || 0;
  if (product.sort !== undefined) updateData.sort = Number(product.sort) || 0;
  if (product.status !== undefined) updateData.status = product.status === 'off' ? 'off' : 'on';
  updateData.updated_at = new Date();

  await db.collection(COLLECTIONS.products).doc(productId).update({ data: updateData });
  return { success: true, message: '更新成功' };
}

async function deleteProduct(db, productId) {
  if (!productId) {
    return { success: false, message: '商品 ID 不能为空' };
  }
  await db.collection(COLLECTIONS.products).doc(productId).remove();
  return { success: true, message: '删除成功' };
}

exports.main = async (event) => {
  try {
    await assertStaff(cloud.getWXContext());
    const db = cloud.database();
    const { action } = event;

    switch (action) {
      case 'list':
        return await listProducts(db, event);
      case 'add':
        return await addProduct(db, event.product);
      case 'update':
        return await updateProduct(db, event.productId, event.product);
      case 'delete':
        return await deleteProduct(db, event.productId);
      default:
        return { success: false, message: '未知操作' };
    }
  } catch (err) {
    console.error('adminProduct failed:', err);
    return { success: false, message: err.message || '操作失败' };
  }
};
