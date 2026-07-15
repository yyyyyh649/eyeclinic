const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');
const { assertStaff } = require('../_shared/utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

async function listBanners(db) {
  const res = await db.collection(COLLECTIONS.banners)
    .orderBy('sort', 'asc')
    .orderBy('created_at', 'desc')
    .limit(200)
    .get();
  return { success: true, list: res.data || [] };
}

async function addBanner(db, banner) {
  if (!banner || !banner.image_url) {
    return { success: false, message: '图片地址不能为空' };
  }
  const data = {
    image_url: banner.image_url.trim(),
    link: (banner.link || '').trim(),
    link_type: banner.link_type || 'none',
    sort: Number(banner.sort) || 0,
    enabled: banner.enabled !== false,
    created_at: new Date(),
    updated_at: new Date()
  };
  const res = await db.collection(COLLECTIONS.banners).add({ data });
  return { success: true, _id: res._id, message: '添加成功' };
}

async function updateBanner(db, bannerId, banner) {
  if (!bannerId) {
    return { success: false, message: 'Banner ID 不能为空' };
  }
  const updateData = {};
  if (banner.image_url !== undefined) updateData.image_url = banner.image_url.trim();
  if (banner.link !== undefined) updateData.link = banner.link.trim();
  if (banner.link_type !== undefined) updateData.link_type = banner.link_type || 'none';
  if (banner.sort !== undefined) updateData.sort = Number(banner.sort) || 0;
  if (banner.enabled !== undefined) updateData.enabled = banner.enabled !== false;
  updateData.updated_at = new Date();

  await db.collection(COLLECTIONS.banners).doc(bannerId).update({ data: updateData });
  return { success: true, message: '更新成功' };
}

async function deleteBanner(db, bannerId) {
  if (!bannerId) {
    return { success: false, message: 'Banner ID 不能为空' };
  }
  await db.collection(COLLECTIONS.banners).doc(bannerId).remove();
  return { success: true, message: '删除成功' };
}

exports.main = async (event) => {
  try {
    await assertStaff(cloud.getWXContext());
    const db = cloud.database();
    const { action } = event;

    switch (action) {
      case 'list':
        return await listBanners(db);
      case 'add':
        return await addBanner(db, event.banner);
      case 'update':
        return await updateBanner(db, event.bannerId, event.banner);
      case 'delete':
        return await deleteBanner(db, event.bannerId);
      default:
        return { success: false, message: '未知操作' };
    }
  } catch (err) {
    console.error('adminBanner failed:', err);
    return { success: false, message: err.message || '操作失败' };
  }
};
