const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('./_shared/constants');
const { assertStaff } = require('./_shared/utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const {
    user_id,
    store_id,
    staff_name,
    exam_date,
    left_eye,
    right_eye,
    pd,
    note = ''
  } = event;

  if (!user_id || !store_id || !staff_name || !exam_date || !left_eye || !right_eye || !pd) {
    return { success: false, message: '档案参数不完整' };
  }

  const staff = await assertStaff(cloud.getWXContext(), ['staff', 'manager', 'owner']);
  if (staff.role !== 'owner' && staff.store_id !== store_id) {
    return { success: false, message: '无权录入跨店档案' };
  }

  const db = cloud.database();
  await db.collection(COLLECTIONS.archives).add({
    data: {
      user_id,
      store_id,
      staff_name,
      exam_date,
      left_eye,
      right_eye,
      pd,
      note
    }
  });

  return { success: true };
};
