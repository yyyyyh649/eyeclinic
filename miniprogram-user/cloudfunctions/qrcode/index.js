const cloud = require('wx-server-sdk');
const crypto = require('crypto');
const { COLLECTIONS } = require('./_shared/constants');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();
const _ = db.command;

// 密码哈希参数（PBKDF2 + 随机盐，sha512，10000 次迭代）
const PBKDF2_ITERATIONS = 10000;
const PBKDF2_KEYLEN = 64;

// 哈希密码，返回 "salt:hash"
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, PBKDF2_ITERATIONS, PBKDF2_KEYLEN, 'sha512').toString('hex');
  return `${salt}:${hash}`;
}

// 验证密码（恒定时间比较，防时序攻击）
function verifyHashedPassword(password, stored) {
  if (!stored || typeof stored !== 'string') return false;
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, hash] = parts;
  const verifyHash = crypto.pbkdf2Sync(password, salt, PBKDF2_ITERATIONS, PBKDF2_KEYLEN, 'sha512').toString('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(verifyHash, 'hex'));
  } catch (e) {
    return false;
  }
}

function generateToken() {
  return crypto.randomBytes(16).toString('hex');
}

exports.main = async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;
  const { action } = event;

  try {
    switch (action) {
      case 'verifyPassword':
        return await verifyPassword(openid, event.password);
      case 'setPassword':
        return await setPassword(openid, event.password);
      case 'generate':
        return await generateQRCode(openid);
      case 'verify':
        return await verifyQRCode(event.qrData);
      default:
        return { success: false, message: '未知操作' };
    }
  } catch (err) {
    console.error('qrcode error:', err);
    return { success: false, message: err.message || '系统错误' };
  }
};

async function verifyPassword(openid, password) {
  if (!password || password.length !== 6) {
    return { success: false, message: '请输入6位密码' };
  }

  const users = await db.collection(COLLECTIONS.users).where({ openid }).limit(1).get();
  if (users.data.length === 0) {
    return { success: false, message: '用户不存在' };
  }

  const user = users.data[0];

  // 首次验证时设置密码（用强哈希），之后用恒定时间比对校验
  if (!user.paymentPassword) {
    const hashedPassword = hashPassword(password);
    await db.collection(COLLECTIONS.users).doc(user._id).update({
      data: { paymentPassword: hashedPassword }
    });
    return { success: true, message: '已设置并验证成功', firstSet: true };
  }

  if (!verifyHashedPassword(password, user.paymentPassword)) {
    return { success: false, message: '密码错误' };
  }

  return { success: true, message: '验证成功' };
}

async function setPassword(openid, password) {
  if (!password || password.length !== 6) {
    return { success: false, message: '请输入6位数字密码' };
  }

  const hashedPassword = hashPassword(password);
  const users = await db.collection(COLLECTIONS.users).where({ openid }).limit(1).get();
  if (users.data.length === 0) {
    return { success: false, message: '用户不存在' };
  }

  await db.collection(COLLECTIONS.users).doc(users.data[0]._id).update({
    data: { paymentPassword: hashedPassword }
  });

  return { success: true, message: '设置成功' };
}

async function generateQRCode(openid) {
  const timestamp = new Date().toISOString();
  const token = generateToken();

  const qrcodeData = JSON.stringify({ openid, timestamp, token });

  await db.collection(COLLECTIONS.qrcode_tokens).add({
    data: {
      openid,
      token,
      createdAt: new Date(),
      expireAt: new Date(Date.now() + 5 * 60 * 1000)
    }
  });

  return {
    success: true,
    data: { qrcodeData }
  };
}

async function verifyQRCode(qrData) {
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
