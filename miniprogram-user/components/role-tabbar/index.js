Component({
  data: {
    tabs: [],
    currentRoute: ''
  },

  lifetimes: {
    attached() {
      this.refresh();
    }
  },

  pageLifetimes: {
    show() {
      this.refresh();
    }
  },

  methods: {
    async refresh() {
      const app = getApp();
      const role = await app.ensureRole();
      const tabs = role === 'staff'
        ? [
            { text: '概览', pagePath: '/pages/admin/overview/index' },
            { text: '叫号', pagePath: '/pages/admin/queue/index' },
            { text: '核销', pagePath: '/pages/admin/scanner/index' },
            { text: '充值', pagePath: '/pages/admin/recharge/index' },
            { text: '财务', pagePath: '/pages/admin/finance/index' }
          ]
        : [
            { text: '首页', pagePath: '/pages/index/index' },
            { text: '预约', pagePath: '/pages/appointment/index' },
            { text: '会员', pagePath: '/pages/member/index' },
            { text: '问答', pagePath: '/pages/faq/index' },
            { text: '我的', pagePath: '/pages/profile/index' }
          ];

      const pages = getCurrentPages();
      const route = pages.length ? `/${pages[pages.length - 1].route}` : '';
      this.setData({ tabs, currentRoute: route });
    },

    onTap(e) {
      const path = e.currentTarget.dataset.path;
      if (!path || path === this.data.currentRoute) return;
      // 用 navigateTo 保留页面栈，避免 reLaunch 每次重建所有页面
      // 如果栈已有同路径页面则直接 navigateBack，否则 navigateTo
      const pages = getCurrentPages();
      const existing = pages.findIndex(p => `/${p.route}` === path);
      if (existing !== -1) {
        // 返回到已有页面
        const delta = pages.length - 1 - existing;
        if (delta > 0) {
          wx.navigateBack({ delta });
        }
      } else {
        // 导航到新页面，但最多保留3层栈，防止栈溢出
        if (pages.length >= 5) {
          wx.reLaunch({ url: path });
        } else {
          wx.navigateTo({ url: path });
        }
      }
      // 更新当前路由高亮
      this.setData({ currentRoute: path });
    }
  }
});
