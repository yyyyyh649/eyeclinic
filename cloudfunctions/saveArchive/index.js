const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');
const { nowDateTime, assertStaff } = require('../_shared/utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const { user_id, store_id, staff_name, exam_date, left_eye, right_eye, pd, note } = event;

  if (!user_id || !exam_date || !pd) {
    return { success: false, message: '缺少必填字段（user_id, exam_date, pd）' };
  }

  try {
    const staff = await assertStaff(cloud.getWXContext());
    const db = cloud.database();

    await db.collection(COLLECTIONS.archives).add({
      data: {
        user_id,
        store_id: store_id || staff.store_id,
        staff_name: staff_name || staff.name || '店员',
        exam_date,
        left_eye: left_eye || {},
        right_eye: right_eye || {},
        pd,
        note: note || '',
        openid: '',  // 后续可补
        created_at: nowDateTime()
      }
    });

    return { success: true, message: '档案保存成功' };
  } catch (err) {
    console.error('saveArchive failed:', err);
    return { success: false, message: '保存档案失败' };
  }
};
