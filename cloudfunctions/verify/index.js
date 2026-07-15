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
      case 'scanVerify':
        return await scanVerify(event.qrData);
      case 'processVerify':
        return await processVerify(event, await assertStaff(context));
      case 'getRecentVerifyRecords':
        return await getRecentVerifyRecords(await assertStaff(context));
      default:
        return { success: false, message: '未知操作' };
    }
  } catch (err) {
    console.error('verify error:', err);
    return { success: false, message: err.message || '系统错误' };
  }
};

async function scanVerify(qrData) {
  try {
    const data = JSON.parse(qrData);
    const { openid, timestamp, token } = data;

    const qrTime = new Date(timestamp);
    const now = new Date();
    const diff = (now - qrTime) / 1000 / 60;

    if (diff > 5) {
      return { success: false, message: '二维码已过期' };
    }

    const tokens = await db.collection(COLLECTIONS.qrcode_tokens).where({
      openid,
      token
    }).get();

    if (tokens.data.length === 0) {
      return { success: false, message: '无效的二维码' };
    }

    const users = await db.collection(COLLECTIONS.users).where({ openid }).limit(1).get();
    if (users.data.length === 0) {
      return { success: false, message: '用户不存在' };
    }

    const user = users.data[0];

    const prizes = await db.collection(COLLECTIONS.lottery_records).where({
      openid,
      isUsed: false,
      expireAt: _.gt(new Date())
    }).get();

    return {
      success: true,
      data: {
        customerId: user._id,
        customerName: user.nickName || user.name,
        phone: user.phone,
        balance: user.balance || 0,
        prizes: prizes.data || []
      }
    };
  } catch (err) {
    return { success: false, message: '无效的二维码' };
  }
}

async function processVerify(event, staff) {
  const { customerId, deductAmount, prizeIds, remark } = event;

  if (!customerId) {
    return { success: false, message: '缺少客户ID' };
  }

  const userRes = await db.collection(COLLECTIONS.users).doc(customerId).get();
  if (!userRes.data) {
    return { success: false, message: '客户不存在' };
  }

  const amount = Number(deductAmount) || 0;
  const pids = Array.isArray(prizeIds) ? prizeIds : [];

  if (amount <= 0 && pids.length === 0) {
    return { success: false, message: '请选择奖品或输入金额' };
  }

  if (amount > 0 && (userRes.data.balance || 0) < amount) {
    return { success: false, message: '余额不足' };
  }

  await db.runTransaction(async (transaction) => {
    if (amount > 0) {
      await transaction.collection(COLLECTIONS.users).doc(customerId).update({
        data: { balance: _.inc(-amount) }
      });

      await transaction.collection(COLLECTIONS.consume_records).add({
        data: {
          customerId,
          openid: userRes.data.openid,
          amount,
          remark: remark || '',
          staffId: staff._id,
          staffName: staff.name || '',
          createdAt: new Date(),
          created_at: nowDateTime()
        }
      });

      await transaction.collection(COLLECTIONS.balance_logs).add({
        data: {
          user_id: customerId,
          openid: userRes.data.openid,
          change: -amount,
          type: 'consume',
          remark: remark || '扫码核销扣款',
          staff_id: staff._id,
          staff_name: staff.name || '',
          created_at: nowDateTime()
        }
      });
    }

    for (const prizeId of pids) {
      await transaction.collection(COLLECTIONS.lottery_records).doc(prizeId).update({
        data: {
          isUsed: true,
          usedAt: new Date()
        }
      });
    }

    await transaction.collection(COLLECTIONS.verify_records).add({
      data: {
        customerId,
        openid: userRes.data.openid,
        customerName: userRes.data.nickName || userRes.data.name,
        phone: userRes.data.phone,
        deductAmount: amount,
        prizeIds: pids,
        remark: remark || '',
        staffId: staff._id,
        staffName: staff.name || '',
        createdAt: new Date(),
        created_at: nowDateTime()
      }
    });
  });

  return { success: true, message: '核销成功' };
}

async function getRecentVerifyRecords(staff) {
  const records = await db.collection(COLLECTIONS.verify_records)
    .where({ staffId: staff._id })
    .orderBy('createdAt', 'desc')
    .limit(20)
    .get();

  return {
    success: true,
    data: { records: records.data || [] }
  };
}
