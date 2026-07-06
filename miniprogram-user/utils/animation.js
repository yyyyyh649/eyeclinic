// 动画工具 — 适配微信小程序（使用 wx.createAnimation）
class AnimationManager {
  constructor() {
    this.animations = new Map();
  }

  /**
   * 创建微信小程序动画实例
   * @param {number} duration - 持续时间（ms）
   * @param {string} timingFunction - 缓动函数
   * @returns {object} wx.createAnimation 实例
   */
  create(duration = 300, timingFunction = 'ease') {
    return wx.createAnimation({
      duration,
      timingFunction,
      transformOrigin: '50% 50%'
    });
  }

  /**
   * 淡入动画
   * @param {number} duration
   * @returns {object} animation 实例
   */
  fadeIn(duration = 300) {
    const animation = this.create(duration);
    animation.opacity(1).step();
    return animation.export();
  }

  /**
   * 淡出动画
   * @param {number} duration
   * @returns {object} animation 实例
   */
  fadeOut(duration = 300) {
    const animation = this.create(duration);
    animation.opacity(0).step();
    return animation.export();
  }

  /**
   * 从下方滑入
   * @param {number} duration
   * @returns {object} animation 实例
   */
  slideIn(duration = 300) {
    const animation = this.create(duration);
    animation.translateY(0).step();
    return animation.export();
  }

  /**
   * 向下方滑出
   * @param {number} duration
   * @returns {object} animation 实例
   */
  slideOut(duration = 300) {
    const animation = this.create(duration);
    animation.translateY('100%').step();
    return animation.export();
  }

  /**
   * 缩放进入
   * @param {number} duration
   * @returns {object} animation 实例
   */
  scaleIn(duration = 300) {
    const animation = this.create(duration);
    animation.scale(1).step();
    return animation.export();
  }

  /**
   * 缩放退出
   * @param {number} duration
   * @returns {object} animation 实例
   */
  scaleOut(duration = 300) {
    const animation = this.create(duration);
    animation.scale(0).step();
    return animation.export();
  }

  /**
   * 在页面上应用动画到指定 data 字段
   * 用法：this.setData({ animData: animationManager.apply('myAnim', 'fadeIn') })
   * @param {string} key - 动画标识
   * @param {string} type - 动画类型 (fadeIn/fadeOut/slideIn/slideOut/scaleIn/scaleOut)
   * @param {number} duration
   * @returns {object} 可直接赋给 setData 的 animationData
   */
  apply(key, type, duration = 300) {
    const fn = this[type];
    if (typeof fn === 'function') {
      const result = fn.call(this, duration);
      this.animations.set(key, result);
      return result;
    }
    return {};
  }
}

const animationManager = new AnimationManager();

module.exports = animationManager;
