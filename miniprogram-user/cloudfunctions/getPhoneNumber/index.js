const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('./_shared/constants');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const { code } = event;
  if (!code) {
    return { success: false, message: '缺少手机号 code' };
  }

  const wxContext = cloud.getWXContext();
  const db = cloud.database();

  try {
    const phoneRes = await cloud.openapi.phonenumber.getPhoneNumber({ code });
    const phone = phoneRes.phoneInfo && phoneRes.phoneInfo.phoneNumber;

    if (!phone) {
      return { success: false, message: '获取手机号失败' };
    }

    await db.collection(COLLECTIONS.users)
      .where({ openid: wxContext.OPENID })
      .update({ data: { phone } });

    return { success: true, phone };
  } catch (err) {
    return { success: false, message: '获取手机号失败：' + (err.message || '请重试') };
  }
};
