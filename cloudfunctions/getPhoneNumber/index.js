const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const { code } = event;
  if (!code) {
    return { success: false, message: '授权码不能为空' };
  }

  try {
    const res = await cloud.getOpenData({
      list: [code]
    });

    const phoneInfo = res.list[0];
    if (!phoneInfo || !phoneInfo.phoneNumber) {
      return { success: false, message: '手机号获取失败' };
    }

    // 更新用户手机号
    const wxContext = cloud.getWXContext();
    const db = cloud.database();
    const userRes = await db.collection('users')
      .where({ openid: wxContext.OPENID })
      .limit(1)
      .get();

    if (userRes.data.length > 0) {
      await db.collection('users').doc(userRes.data[0]._id).update({
        data: { phone: phoneInfo.phoneNumber }
      });
    }

    return { success: true, phone: phoneInfo.phoneNumber };
  } catch (err) {
    console.error('getPhoneNumber failed:', err);
    return { success: false, message: '手机号获取失败' };
  }
};
