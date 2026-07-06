// 安全工具模块
class SecurityUtils {
  // 输入验证
  static validateInput(input, type = 'string', maxLength = 100) {
    if (!input) return false;

    switch (type) {
      case 'string':
        return typeof input === 'string' && input.length <= maxLength;
      case 'number':
        return !isNaN(input) && input >= 0;
      case 'array':
        return Array.isArray(input) && input.length > 0;
      case 'object':
        return typeof input === 'object' && input !== null;
      default:
        return false;
    }
  }

  // 防止XSS攻击
  static sanitizeInput(input) {
    if (typeof input !== 'string') return input;

    return input
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;')
      .replace(/\//g, '&#x2F;');
  }

  // 简单的数据加密（实际项目中应使用更安全的加密方案）
  static encryptData(data, key = 'default_key') {
    if (!data) return data;

    try {
      const str = JSON.stringify(data);
      // 小程序环境无 btoa，使用 ArrayBuffer + wx.base64ToArrayBuffer 的逆操作
      const buffer = str.split('').map(c => c.charCodeAt(0));
      const arrayBuffer = new Uint8Array(buffer).buffer;
      return wx.arrayBufferToBase64(arrayBuffer);
    } catch (e) {
      return data;
    }
  }

  // 数据解密
  static decryptData(encryptedData, key = 'default_key') {
    if (!encryptedData) return encryptedData;

    try {
      const arrayBuffer = wx.base64ToArrayBuffer(encryptedData);
      const bytes = new Uint8Array(arrayBuffer);
      let str = '';
      for (let i = 0; i < bytes.length; i++) {
        str += String.fromCharCode(bytes[i]);
      }
      return JSON.parse(str);
    } catch (e) {
      return encryptedData;
    }
  }

  // 验证手机号格式
  static validatePhone(phone) {
    const phoneRegex = /^1[3-9]\d{9}$/;
    return phoneRegex.test(phone);
  }

  // 验证邮箱格式
  static validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  // 验证URL格式
  static validateUrl(url) {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }
}

module.exports = SecurityUtils;