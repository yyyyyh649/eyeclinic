const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('./_shared/constants');
const { nowDateTime } = require('./_shared/utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async () => {
  const wxContext = cloud.getWXContext();
  const db = cloud.database();

  const staffRes = await db.collection(COLLECTIONS.staff)
    .where({ openid: wxContext.OPENID })
    .limit(1)
    .get();
  const staff = staffRes.data.length ? staffRes.data[0] : null;

  const res = await db.collection(COLLECTIONS.users)
    .where({ openid: wxContext.OPENID })
    .limit(1)
    .get();

  if (res.data.length) {
    const user = res.data[0];
    const userForClient = { ...user };
    const hasPaymentPassword = !!userForClient.paymentPassword;
    delete userForClient.paymentPassword;
    userForClient.hasPaymentPassword = hasPaymentPassword;

    return {
      success: true,
      openid: wxContext.OPENID,
      user: userForClient,
      staff
    };
  }

  const user = {
    openid: wxContext.OPENID,
    phone: '',
    nickname: '',
    avatar: '',
    level: 1,
    points: 0,
    balance: 0,
    store_id: 'store_001',
    hasPaymentPassword: false,
    created_at: nowDateTime()
  };

  const addRes = await db.collection(COLLECTIONS.users).add({ data: user });
  user._id = addRes._id;

  return {
    success: true,
    openid: wxContext.OPENID,
    user,
    staff
  };
};

