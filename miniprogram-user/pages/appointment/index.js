const { callCloud } = require('../../utils/cloud');

// 动态生成时间段（09:00 - 18:00，每小时一段）
function generateTimeSlots() {
  const slots = [];
  for (let h = 9; h < 18; h++) {
    slots.push(`${h.toString().padStart(2, '0')}:00-${(h + 1).toString().padStart(2, '0')}:00`);
  }
  return slots;
}

// 动态生成未来14天日期（跳过周一休息日）
function generateDates() {
  const dates = [];
  const weekNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const now = new Date();
  for (let i = 1; i <= 14; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);
    if (d.getDay() === 1) continue; // 跳过周一
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    dates.push({
      value: `${d.getFullYear()}-${mm}-${dd}`,
      label: `${mm}/${dd} ${weekNames[d.getDay()]}`
    });
  }
  return dates;
}

Page({
  data: {
    stores: getApp().globalData.stores || [],
    services: ['验光', '配镜', '售后调整', '隐形眼镜适配'],
    timeSlots: generateTimeSlots(),
    dates: generateDates(),
    storeIndex: 0,
    serviceIndex: 0,
    timeSlotIndex: 0,
    dateIndex: 0,
    queueNo: 0,
    list: []
  },

  onLoad() {
    this.loadMine();
  },

  onShow() {
    this.loadMine();
  },

  onStoreChange(e) { this.setData({ storeIndex: Number(e.detail.value) }); },
  onServiceChange(e) { this.setData({ serviceIndex: Number(e.detail.value) }); },
  onDateChange(e) { this.setData({ dateIndex: Number(e.detail.value) }); },
  onTimeSlotChange(e) { this.setData({ timeSlotIndex: Number(e.detail.value) }); },

  async createAppointment() {
    const { stores, storeIndex, services, serviceIndex, timeSlots, timeSlotIndex, dates, dateIndex } = this.data;
    const store = stores[storeIndex] || {};
    const date = dates[dateIndex] ? dates[dateIndex].value : '';
    if (!date) {
      wx.showToast({ title: '请选择日期', icon: 'none' });
      return;
    }
    try {
      wx.showLoading({ title: '提交中...' });
      const res = await callCloud('createAppointment', {
        store_id: store.id || store._id,
        date,
        time_slot: timeSlots[timeSlotIndex],
        service_type: services[serviceIndex]
      });
      const queueNo = res.queue_no || res.queueNo || 0;
      const storeName = store.name || '';
      const appointmentId = res.appointment_id || res._id || '';

      // 跳转到预约成功页，显示排队号+二维码
      wx.redirectTo({
        url: `/pages/booking-result/index?id=${encodeURIComponent(appointmentId)}&queueNo=${encodeURIComponent(queueNo)}&date=${encodeURIComponent(date)}&timeSlot=${encodeURIComponent(timeSlots[timeSlotIndex])}&serviceType=${encodeURIComponent(services[serviceIndex])}&storeName=${encodeURIComponent(storeName)}`
      });
    } catch (err) {
      wx.showToast({ title: err.message || '预约失败', icon: 'none' });
    } finally {
      wx.hideLoading();
    }
  },

  async loadMine() {
    try {
      const res = await callCloud('listMyAppointments');
      this.setData({ list: res.list || [] });
    } catch (err) {
      // 静默处理，不影响主流程
    }
  }
});
