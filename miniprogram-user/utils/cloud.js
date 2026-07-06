/**
 * 云函数调用工具
 * @module utils/cloud
 * @description 提供云函数调用缓存、错误处理等统一接口
 */

// 云函数调用缓存（只缓存 resolved 的结果，不缓存 Promise）
const cloudFunctionCache = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 缓存5分钟
const loadingManager = require('./loading');

/**
 * 调用云函数
 * @param {string} name - 云函数名称
 * @param {object} data - 传递给云函数的数据
 * @param {object} options - 选项 { useCache: true/false }
 * @returns {Promise} 云函数返回结果的Promise
 */
function callCloud(name, data = {}, options = {}) {
  if (!name) {
    return Promise.reject(new Error('云函数名不能为空'));
  }

  const { useCache = true } = options;

  // 生成缓存key
  const cacheKey = JSON.stringify({ name, data });

  // 检查缓存（只返回已 resolved 的结果）
  if (useCache && cloudFunctionCache.has(cacheKey)) {
    const cached = cloudFunctionCache.get(cacheKey);
    if (cached.timestamp && Date.now() - cached.timestamp < CACHE_TTL) {
      return Promise.resolve(cached.result);
    }
    // 缓存过期，清除
    cloudFunctionCache.delete(cacheKey);
  }

  const hideLoading = loadingManager.showLoading('加载中...');

  return wx.cloud.callFunction({
    name,
    data
  }).catch((err) => {
    hideLoading();
    const msg = String((err && (err.errMsg || err.message)) || err || '');
    if (msg.includes('FunctionName parameter could not be found') || msg.includes('-501000') || msg.includes('FUNCTION_NOT_FOUND')) {
      loadingManager.showError(`云函数 ${name} 未部署，请在开发者工具中上传并部署后重试`);
      throw new Error(`云函数 ${name} 未部署，请在开发者工具中上传并部署后重试`);
    }
    loadingManager.showError('网络请求失败，请重试');
    throw err;
  }).then((res) => {
    if (res.result && res.result.success === false) {
      hideLoading();
      loadingManager.showError(res.result.message || '云函数调用失败');
      throw new Error(res.result.message || '云函数调用失败');
    }
    const result = res.result;
    hideLoading();

    // 缓存已 resolved 的结果（不缓存 Promise）
    if (useCache && result && typeof result === 'object') {
      cloudFunctionCache.set(cacheKey, {
        result,
        timestamp: Date.now()
      });
    }

    return result;
  }).catch((err) => {
    // 兜底：确保任何未捕获的异常都关闭 loading
    hideLoading();
    throw err;
  });
}

// 清除缓存
function clearCloudCache() {
  cloudFunctionCache.clear();
}

module.exports = {
  callCloud,
  clearCloudCache,
  loadingManager
};
