// 骨架屏组件
class Skeleton {
  constructor() {
    this.skeletons = new Map();
  }

  // 添加骨架屏
  add(page, skeleton) {
    this.skeletons.set(page, skeleton);
  }

  // 获取骨架屏
  get(page) {
    return this.skeletons.get(page);
  }

  // 移除骨架屏
  remove(page) {
    this.skeletons.delete(page);
  }
}

const skeleton = new Skeleton();

module.exports = skeleton;