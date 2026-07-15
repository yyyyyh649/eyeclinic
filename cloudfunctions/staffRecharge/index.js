const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();
const _ = db.command;

function nowDateTime() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

async function assertStaff(context) {
  const wxContext = cloud.getWXContext();
  const res = await db.collection(COLLECTIONS.staff)
    .where({ openid: wxContext.OPENID })
    .limit(1)
    .get();
  if (!res.data.length) {
    throw new Error('无店员权限');
  }
  return res.data[0];
}

exports.main = async (event, context) => {
  const { action } = event;

  try {
    switch (action) {
      case 'searchCustomer':
        return await searchCustomer(event.phone);
      case 'getCustomerById':
        return await getCustomerById(event.customerId);
      case 'recharge':
        return await rechargeCustomer(event, await assertStaff(context));
      default:
        return { success: false, message: '未知操作' };
    }
  } catch (err) {
    console.error('staffRecharge error:', err);
    return { success: false, message: err.message || '系统错误' };
  }
};

async function searchCustomer(phone) {
  if (!phone || phone.length !== 11) {
    return { success: false, message: '请输入正确的手机号' };
  }

  const users = await db.collection(COLLECTIONS.users)
    .where({ phone })
    .limit(1)
    .get();

  if (users.data.length === 0) {
    return { success: true, data: { customer: null } };
  }

  return {
    success: true,
    data: { customer: users.data[0] }
  };
}

async function getCustomerById(customerId) {
  const user = await db.collection(COLLECTIONS.users).doc(customerId).get();
  return {
    success: true,
    data: { customer: user.data }
  };
}

async function rechargeCustomer(event, staff) {
  const { customerId, rechargeAmount, giftAmount, totalAmount, paymentMethod, remark } = event;

  if (!customerId) {
    return { success: false, message: '缺少客户ID' };
  }

  const amount = Number(rechargeAmount) || 0;
  const gift = Number(giftAmount) || 0;
  const total = Number(totalAmount) || (amount + gift);

  if (amount <= 0 && gift <= 0) {
    return { success: false, message: '充值金额必须大于0' };
  }

  const userRes = await db.collection(COLLECTIONS.users).doc(customerId).get();
  if (!userRes.data) {
    return { success: false, message: '客户不存在' };
  }

  await db.runTransaction(async (transaction) => {
    await transaction.collection(COLLECTIONS.users).doc(customerId).update({
      data: { balance: _.inc(total) }
    });

    await transaction.collection(COLLECTIONS.balance_logs).add({
      data: {
        user_id: customerId,
        openid: userRes.data.openid,
        change: total,
        amount,
        gift_amount: gift,
        type: 'recharge',
        payment_method: paymentMethod || 'cash',
        remark: remark || '店员充值',
        staff_id: staff._id,
        staff_name: staff.name || '',
        created_at: nowDateTime()
      }
    });
  });

  return { success: true, message: '充值成功' };
}
