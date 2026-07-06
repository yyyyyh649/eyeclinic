const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

/**
 * 发送订阅消息
 * 用于预约提醒、叫号通知等场景
 */
exports.main = async (event) => {
  const { touser, templateId, page, data } = event;

  if (!touser || !templateId || !data) {
    return { success: false, message: '参数不完整' };
  }

  try {
    const result = await cloud.openapi.subscribeMessage.send({
      touser,
      templateId,
      page: page || '',
      data
    });

    return { success: true, result };
  } catch (err) {
    console.error('sendSubscribeMsg failed:', err);
    // 订阅消息失败不应阻塞主流程，返回软失败
    return { success: false, message: '消息发送失败', errcode: err.errCode };
  }
};
