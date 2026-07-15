const cloud = require('wx-server-sdk');
const { COLLECTIONS } = require('../_shared/constants');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();
const _ = db.command;

const PRIZES = [
  { id: 1, name: '全场8折券', icon: '🎫', probability: 0.1 },
  { id: 2, name: '免费清洗', icon: '🧹', probability: 0.25 },
  { id: 3, name: '眼镜布', icon: '🧴', probability: 0.25 },
  { id: 4, name: '眼镜盒', icon: '📦', probability: 0.15 },
  { id: 5, name: '10积分', icon: '⭐', probability: 0.15 },
  { id: 6, name: '谢谢参与', icon: '🙏', probability: 0.1 }
];

function nowDateTime() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

exports.main = async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;
  const { action } = event;

  try {
    switch (action) {
      case 'draw':
        return await draw(openid);
      case 'checkToday':
        return await checkTodayLottery(openid);
      case 'getMyPrizes':
        return await getMyPrizes(openid);
      case 'usePrize':
        return await usePrize(openid, event.prizeId);
      default:
        return { success: false, message: '未知操作' };
    }
  } catch (err) {
    console.error('lottery error:', err);
    return { success: false, message: err.message || '系统错误' };
  }
};

async function draw(openid) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const records = await db.collection(COLLECTIONS.lottery_records).where({
    openid,
    createdAt: _.gte(today)
  }).get();

  if (records.data.length > 0) {
    return { success: false, message: '今日已抽奖' };
  }

  const random = Math.random();
  let cumulative = 0;
  let selectedPrize = PRIZES[PRIZES.length - 1];
  let prizeIndex = PRIZES.length - 1;

  for (let i = 0; i < PRIZES.length; i++) {
    cumulative += PRIZES[i].probability;
    if (random <= cumulative) {
      selectedPrize = PRIZES[i];
      prizeIndex = i;
      break;
    }
  }

  const expireAt = new Date();
  expireAt.setDate(expireAt.getDate() + 3);

  const prizeRecord = {
    openid,
    prizeId: selectedPrize.id,
    name: selectedPrize.name,
    icon: selectedPrize.icon,
    isUsed: false,
    expireAt,
    createdAt: new Date(),
    created_at: nowDateTime()
  };

  await db.collection(COLLECTIONS.lottery_records).add({ data: prizeRecord });

  if (selectedPrize.id === 5) {
    await db.collection(COLLECTIONS.users).where({ openid }).update({
      data: { points: _.inc(10) }
    });
    await db.collection(COLLECTIONS.points_logs).add({
      data: {
        openid,
        user_id: (await db.collection(COLLECTIONS.users).where({ openid }).limit(1).get()).data[0]._id,
        change: 10,
        type: 'lottery',
        remark: '每日抽奖获得',
        created_at: nowDateTime()
      }
    });
  }

  return {
    success: true,
    data: { prizeIndex, prize: selectedPrize }
  };
}

async function checkTodayLottery(openid) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const records = await db.collection(COLLECTIONS.lottery_records).where({
    openid,
    createdAt: _.gte(today)
  }).get();

  return {
    success: true,
    data: { hasDrawn: records.data.length > 0 }
  };
}

async function getMyPrizes(openid) {
  const records = await db.collection(COLLECTIONS.lottery_records)
    .where({ openid })
    .orderBy('createdAt', 'desc')
    .limit(50)
    .get();

  return {
    success: true,
    data: { prizes: records.data || [] }
  };
}

async function usePrize(openid, prizeId) {
  const prizes = await db.collection(COLLECTIONS.lottery_records).where({
    _id: prizeId,
    openid
  }).get();

  if (prizes.data.length === 0) {
    return { success: false, message: '奖品不存在' };
  }

  const prize = prizes.data[0];

  if (prize.isUsed) {
    return { success: false, message: '奖品已使用' };
  }

  if (new Date(prize.expireAt) < new Date()) {
    return { success: false, message: '奖品已过期' };
  }

  await db.collection(COLLECTIONS.lottery_records).doc(prizeId).update({
    data: {
      isUsed: true,
      usedAt: new Date()
    }
  });

  return { success: true, message: '核销成功' };
}
