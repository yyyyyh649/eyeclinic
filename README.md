# OpticShop 眼镜店会员小程序

<p align="center">
  <img src="docs/assets/logo.png" alt="OpticShop Logo" width="120">
</p>

<p align="center">
  基于微信云开发的眼镜店会员管理与预约系统 | 单项目双角色分流
</p>

<p align="center">
  <a href="#功能特性">功能特性</a> •
  <a href="#项目架构">项目架构</a> •
  <a href="#技术栈">技术栈</a> •
  <a href="#快速部署">快速部署</a> •
  <a href="#docker-部署">Docker 部署</a> •
  <a href="#未来规划">未来规划</a>
</p>

---

## 项目简介

OpticShop 是一款面向眼镜店/眼科诊所的微信小程序，采用「单项目 + 角色分流」架构，顾客端与店员端共用同一套小程序代码，根据用户 openid 是否在 `staff` 集合中自动判断角色，分别进入顾客视图或管理视图。

系统覆盖会员管理、预约叫号、库存管理、销售报表、充值消费、AR 试戴、优惠券、评价、抽奖、二维码付款等核心功能，适合单店或小型连锁眼镜店日常运营使用。

> 支付方式：本项目按业务需求实现为线下现金/扫码充值，**不接微信支付**，零手续费。

---

## 功能特性

### 顾客端

| 模块 | 功能说明 |
|------|----------|
| 微信登录 | 一键授权登录，自动创建用户档案 |
| 手机号绑定 | 通过微信 `getPhoneNumber` 一键获取，零验证码费用 |
| 首页 | 门店入口、快捷导航、Banner 轮播 |
| 商品浏览 | 眼镜架、镜片等商品分类展示 |
| AR 试戴 | 拍照叠加眼镜素材，实时预览佩戴效果 |
| 近视模拟 | 视力模拟体验工具 |
| 预约服务 | 选择门店/日期/时段，生成排队号 |
| 排队叫号 | 预约成功后查看排队号与二维码，等待叫号 |
| 验光档案 | 查看历次验光数据与屈光度变化 |
| 会员中心 | 会员等级、积分、余额、消费记录 |
| 优惠券 | 查看可用优惠券 |
| 每日抽奖 | 签到抽奖，获得奖品/积分 |
| 付款二维码 | 出示会员付款码，店员扫码扣减余额 |
| 我的订单 | 查看消费订单明细 |
| 常见问题 | FAQ 自助问答 |

### 店员/管理端

| 模块 | 功能说明 |
|------|----------|
| 管理概览 | 今日预约、销售额、库存预警、会员数据 |
| 排队叫号 | 今日预约列表、叫号、到店核销、完成服务、过号处理 |
| 客户管理 | 客户列表、详情、充值记录、消费记录 |
| 客户充值 | 快速为客户余额充值（线下收款后录入） |
| 扫码核销 | 扫描顾客付款码/中奖码核销 |
| 库存管理 | 商品入库、出库、库存日志、低库存预警 |
| 财务报表 | 日/月销售统计、员工提成 |
| 管理设置 | 系统配置、员工列表 |
| 系统自检 | 一键检测所有云函数部署状态 |

---

## 项目架构

```
┌─────────────────────────────────────────────────────────────┐
│                      微信小程序前端                          │
│  miniprogram-user/pages/                                      │
│   ├── 顾客视图：index / appointment / member / products ...  │
│   └── 管理视图：admin/overview / admin/queue / admin/finance  │
│                                                               │
│  components/role-tabbar/    动态角色 TabBar                  │
│  utils/                     网络、缓存、安全、二维码工具     │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      微信云开发后端                          │
│  cloudfunctions/                                              │
│   ├── 登录：login / getPhoneNumber                            │
│   ├── 预约：createAppointment / listMyAppointments / queueManage
│   ├── 会员：member / addPoints / redeemPoints / topupBalance │
│   ├── 订单：getMyOrders / getSalesReport                      │
│   ├── 库存：stockIn / stockOut / listInventory               │
│   ├── 营销：lottery / qrcode / verify / staffRecharge        │
│   ├── 商品：listProducts / listCategories / listBanners      │
│   └── 系统：systemConfig / sendSubscribeMsg / notify         │
│                                                               │
│  云数据库：users / staff / appointments / orders / inventory  │
│           archives / stock_logs / faq / coupons / reviews    │
│           balance_logs / points_logs / point_rewards         │
│           lottery_records / qrcode_tokens / verify_records   │
│           consume_records / system_config / stores / banners │
│           categories / appointment_counters                │
└─────────────────────────────────────────────────────────────┘
```

### 角色分流机制

```mermaid
flowchart TD
    A[用户打开小程序] --> B{login 云函数查询 staff 集合}
    B -->|openid 在 staff 中| C[进入管理视图 /pages/admin/overview]
    B -->|openid 不在 staff 中| D[进入顾客视图 /pages/index]
    C --> E[role-tabbar 渲染店员菜单]
    D --> F[role-tabbar 渲染顾客菜单]
```

### 预约到店闭环流程

```mermaid
flowchart LR
    A[顾客预约] --> B[生成排队号与二维码]
    B --> C[到店扫码核销]
    C --> D[店员叫号]
    D --> E[服务完成]
    E --> F[写入消费记录]
```

---

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端框架 | 微信小程序原生框架 |
| 开发语言 | JavaScript / WXML / WXSS / JSON |
| 后端服务 | 微信云开发（云函数 + 云数据库） |
| 数据库 | 云数据库（MongoDB 风格文档数据库） |
| 存储 | 云存储 |
| 二维码 | 内联纯 JavaScript QR Code Model 2 生成器 |
| 缓存 | 内存缓存 + 本地缓存 |
| 开发工具 | 微信开发者工具 |

---

## 功能截图

> 以下截图位置预留，请自行替换为真实截图。

### 顾客端

| 首页 | 预约 | 排队号 | 付款码 |
|------|------|--------|--------|
| ![首页](docs/screenshots/home.png) | ![预约](docs/screenshots/appointment.png) | ![排队号](docs/screenshots/queue.png) | ![付款码](docs/screenshots/payment.png) |

### 店员端

| 概览 | 叫号 | 充值 | 核销 |
|------|------|------|------|
| ![概览](docs/screenshots/admin-overview.png) | ![叫号](docs/screenshots/admin-queue.png) | ![充值](docs/screenshots/admin-recharge.png) | ![核销](docs/screenshots/admin-scanner.png) |

**截图存放路径**：`docs/screenshots/`，建议按上表文件名存放同名图片。

---

## 快速部署

### 环境准备

1. 注册微信小程序（个体工商户已认证，可调用 `getPhoneNumber`）
2. 开通微信云开发
3. 安装 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)
4. 克隆本仓库

```bash
git clone https://github.com/your-github/eyeclinic.git
cd eyeclinic
```

### 配置小程序

1. 用微信开发者工具导入 `miniprogram-user` 目录。
2. 修改 `miniprogram-user/project.config.json`：
   - 将 `appid` 替换为你的小程序 AppID
3. 修改 `miniprogram-user/app.js`：
   - 将 `env` 替换为你的云开发环境 ID

### 创建数据库集合

在云开发控制台 → 数据库中创建以下集合（权限建议见 `docs/cloud-db-schema.md`）：

```
users, staff, appointments, orders, inventory, stock_logs, archives, faq, coupons, reviews,
balance_logs, points_logs, point_rewards, stores, banners, categories, lottery_records,
qrcode_tokens, verify_records, consume_records, system_config, appointment_counters
```

### 导入初始数据

```bash
# 导入 FAQ 初始数据（在云开发控制台导入 JSON 文件）
docs/faq.seed.json
```

### 部署云函数

在微信开发者工具中，右键 `cloudfunctions/` 下的每个云函数文件夹，选择「上传并部署：云端安装依赖」。

建议分批上传，避免卡顿：

```bash
# 第一批：登录相关
login, getPhoneNumber, systemConfig

# 第二批：预约相关
createAppointment, listMyAppointments, appointment, queueManage

# 第三批：会员与营销
member, addPoints, redeemPoints, topupBalance, lottery, qrcode, verify, staffRecharge

# 第四批：商品与订单
listProducts, listFrames, listCategories, listBanners, getMyCoupons, getMyOrders

# 第五批：管理与报表
getAdminOverview, listCustomers, getCustomerDetail, getMemberDetail, getSalesReport, saveArchive, getArchives

# 第六批：库存与通知
stockIn, stockOut, listInventory, listStockLogs, notify, sendSubscribeMsg, sendAppointmentReminder, listReviews, listPointRewards
```

### 添加店员

1. 进入云开发控制台 → 数据库 → `staff` 集合。
2. 添加一条记录，字段如下：

```json
{
  "openid": "你的管理员 openid",
  "name": "管理员",
  "store_id": "store_001",
  "role": "owner",
  "commission_rate": 0.05
}
```

> 你的 openid 可在登录后通过云函数日志或小程序调试器查看。

### 验证部署

进入小程序「自检工具」页面，点击「开始检测」，确认所有云函数均为绿色已部署状态。

---

## Docker 部署

> ⚠️ **重要说明**：微信小程序是运行时托管在微信客户端 + 云开发后端的应用，**无法像传统 Web 应用一样直接 Docker 容器化运行**。这里的 Dockerfile 用于构建一个静态文档/演示站点，方便团队内部查看项目文档、部署说明和演示截图。

### 构建镜像

```bash
docker build -t eyeclinic-docs .
```

### 运行容器

```bash
docker run -d -p 8080:80 --name eyeclinic-docs eyeclinic-docs
```

访问 http://localhost:8080 即可查看项目文档站点。

### 使用 Docker Compose

```bash
docker-compose up -d
```

---

## 目录结构

```
eyeclinic/
├── miniprogram-user/          # 微信小程序前端源码
│   ├── pages/                  # 页面文件
│   ├── components/             # 自定义组件
│   ├── utils/                  # 工具函数
│   ├── cloudfunctions/         # 云函数（指向 ../cloudfunctions）
│   ├── app.js                  # 小程序入口
│   ├── app.json                # 页面路由配置
│   └── project.config.json     # 项目配置
├── cloudfunctions/             # 云函数源码
│   ├── _shared/                # 共享工具与常量
│   ├── login/
│   ├── createAppointment/
│   ├── queueManage/
│   ├── lottery/
│   ├── qrcode/
│   ├── verify/
│   ├── staffRecharge/
│   └── ...
├── docs/                       # 文档与初始数据
│   ├── cloud-db-schema.md      # 数据库集合定义
│   ├── faq.seed.json           # FAQ 初始数据
│   ├── screenshots/            # 功能截图（自行补充）
│   └── assets/                 # Logo 等静态资源
├── Dockerfile                  # 文档站点镜像
├── docker-compose.yml          # Docker Compose 配置
├── .env.example                # 环境变量示例
├── requirements.txt            # 说明文件（无 Python 依赖）
├── LICENSE                     # MIT 许可证
└── README.md                   # 本文件
```

---

## 未来规划

- [ ] 接入微信支付，实现线上余额充值与商品购买
- [ ] 店员注册审核流程（申请 → 管理员审核）
- [ ] 商品 SKU 与详情页优化
- [ ] 每日签到与积分商城完善
- [ ] 多门店权限隔离与数据分权
- [ ] 订阅消息模板配置化
- [ ] 数据导出（Excel/PDF 报表）
- [ ] 服务端单元测试与自动化部署
- [ ] 管理后台 Web 端（H5）
- [ ] 用户体验优化与性能监控

---

## 项目演示视频

> 视频位置预留，请自行上传替换。

| 演示视频 | 链接 |
|----------|------|
| 顾客端演示 | [点击播放](docs/videos/customer-demo.mp4) |
| 店员端演示 | [点击播放](docs/videos/admin-demo.mp4) |

**视频存放路径**：`docs/videos/`，建议按上表文件名存放同名视频。

---

## 贡献指南

欢迎提交 Issue 和 Pull Request。在提交代码前，请确保：

1. 遵循现有代码风格
2. 云函数补充 try/catch 错误处理
3. 新增集合在 `docs/cloud-db-schema.md` 中登记
4. 更新本 README 的功能说明

---

## 许可证

本项目基于 [MIT License](LICENSE) 开源。

---

## 联系方式

- 作者：[Your Name]
- GitHub：[@your-github](https://github.com/your-github)
- 项目地址：https://github.com/your-github/eyeclinic

---

<p align="center">
  Made with 🐱 by WorkBuddy
</p>
