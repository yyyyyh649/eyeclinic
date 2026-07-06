const { callCloud } = require('../../utils/cloud');

Page({
  data: {
    all: [],
    list: [],
    categories: ['全部'],
    activeCategory: '全部',
    keyword: ''
  },

  async onLoad() {
    const res = await callCloud('listFaq');
    const all = (res.list || []).map(i => ({ ...i, open: false }));
    const categories = ['全部', ...Array.from(new Set(all.map(i => i.category).filter(Boolean)))];
    this.setData({ all, list: all, categories });
  },

  onSearch(e) {
    this.setData({ keyword: e.detail.value || '' });
    this.applyFilter();
  },

  onTab(e) {
    this.setData({ activeCategory: e.currentTarget.dataset.item });
    this.applyFilter();
  },

  toggle(e) {
    const id = e.currentTarget.dataset.id;
    const list = this.data.list.map(i => i._id === id ? { ...i, open: !i.open } : i);
    this.setData({ list });
  },

  applyFilter() {
    const { all, activeCategory, keyword } = this.data;
    const kw = keyword.trim();
    const list = all.filter(item => {
      const catPass = activeCategory === '全部' || item.category === activeCategory;
      const keyPass = !kw || item.question.includes(kw) || item.answer.includes(kw);
      return catPass && keyPass;
    });
    this.setData({ list });
  }
});
