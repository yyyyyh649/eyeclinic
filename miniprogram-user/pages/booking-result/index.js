const { callCloud } = require('../../utils/cloud');
const QRCode = require('../../utils/qrcode');

Page({
  data: {
    appointment: null,
    loading: true,
    queueNo: 0,
    date: '',
    timeSlot: '',
    serviceType: '',
    storeName: '',
    waitCount: 0,
    qrReady: false
  },

  onLoad(options) {
    const { id, queueNo, date, timeSlot, serviceType, storeName } = options;
    this.setData({
      queueNo: queueNo ? decodeURIComponent(queueNo) : 0,
      date: date ? decodeURIComponent(date) : '',
      timeSlot: timeSlot ? decodeURIComponent(timeSlot) : '',
      serviceType: serviceType ? decodeURIComponent(serviceType) : '',
      storeName: storeName ? decodeURIComponent(storeName) : '门店',
      loading: false
    });

    // 生成二维码（内容为预约ID，供店员扫码核销）
    if (id) {
      this.appointmentId = decodeURIComponent(id);
      this.drawQRCode(this.appointmentId);
    }

    // 查询前面等待人数
    if (date && timeSlot) {
      this.loadWaitCount();
    }
  },

  drawQRCode(text) {
    const matrix = QRCode.generate(text);
    if (!matrix) {
      console.warn('QR code generation failed for:', text);
      return;
    }

    const size = matrix.length;
    const query = wx.createSelectorQuery();
    query.select('#qrCanvas').fields({ node: true, size: true }).exec((res) => {
      if (!res[0]) return;
      const canvas = res[0].node;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const dpr = wx.getSystemInfoSync().pixelRatio;
      const pixelSize = 200;
      canvas.width = pixelSize * dpr;
      canvas.height = pixelSize * dpr;
      ctx.scale(dpr, dpr);

      const cellSize = pixelSize / (size + 2); // 留1格边距
      const offset = cellSize;

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, pixelSize, pixelSize);

      ctx.fillStyle = '#000000';
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (matrix[r][c]) {
            ctx.fillRect(offset + c * cellSize, offset + r * cellSize, cellSize, cellSize);
          }
        }
      }

      this.setData({ qrReady: true });
    });
  },

  async loadWaitCount() {
    try {
      const res = await callCloud('listMyAppointments', {}, { useCache: false });
      // 统计同日同时段、排在前面的
      const list = res.list || [];
      const myNo = Number(this.data.queueNo);
      const waitCount = list.filter(item =>
        item.date === this.data.date &&
        item.time_slot === this.data.timeSlot &&
        Number(item.queue_no) < myNo &&
        item.status !== 'completed' &&
        item.status !== 'cancelled'
      ).length;
      this.setData({ waitCount });
    } catch (e) {
      // 静默处理
    }
  },

  goHome() {
    wx.reLaunch({ url: '/pages/index/index' });
  },

  goMyAppointments() {
    wx.redirectTo({ url: '/pages/appointment/index' });
  }
});
