# 项目结构详细说明

## 项目概述
本项目是一个基于微信小程序的眼镜店管理系统，包含商品展示、AR试戴、会员管理、预约服务等功能。

## 目录结构

```
眼镜店/
├── weixinxiaochengxu/           # 项目根目录
│   ├── cloudfunctions/           # 云函数目录
│   ├── miniprogram-user/        # 小程序代码目录
│   └── 其他配置文件
```

### cloudfunctions/ 目录结构
```
cloudfunctions/
├── addPoints/                   # 积分添加云函数
│   ├── index.js                 # 主函数
│   ├── package.json             # 依赖配置
│   ├── _shared/                 # 共享工具
│   │   ├── constants.js         # 常量定义
│   │   └── utils.js             # 工具函数
│   └── security.js              # 安全中间件
├── login/                       # 登录云函数
├── appointment/                 # 预约云函数
├── notify/                      # 通知云函数
└── ... 其他云函数
```

### miniprogram-user/ 目录结构
```
miniprogram-user/
├── app.js                       # 小程序入口文件
├── app.json                     # 全局配置
├── app.wxss                     # 全局样式
├── project.config.json           # 项目配置
├── pages/                       # 页面目录
│   ├── index/                   # 首页
│   │   ├── index.js             # 页面逻辑
│   │   ├── index.json           # 页面配置
│   │   ├── index.wxml           # 页面结构
│   │   └── index.wxss           # 页面样式
│   ├── login/                  # 登录页
│   ├── products/                # 商品页
│   ├── appointment/             # 预约页
│   ├── admin/                   # 管理后台
│   └── ... 其他页面
├── components/                  # 组件目录
│   └── role-tabbar/             # 角色标签栏组件
├── utils/                       # 工具函数目录
│   ├── cloud.js                 # 云函数调用封装
│   ├── skeleton.js              # 骨架屏
│   ├── imageOptimizer.js        # 图片优化
│   ├── security.js              # 安全工具
│   └── loading.js               # 加载管理
├── config/                      # 配置文件目录
│   └── performance.json          # 性能配置
├── docs/                        # 文档目录
├── tests/                       # 测试目录
└── assets/                      # 静态资源
```

## 核心文件说明

### 配置文件
- **app.json**: 小程序的全局配置，包括页面路径、窗口样式等
- **project.config.json**: 微信开发者工具的项目配置
- **config/performance.json**: 性能优化配置
- **.eslintrc.js**: ESLint代码规范配置
- **CONTRIBUTING.md**: 开发规范指南

### 核心工具
- **utils/cloud.js**: 统一的云函数调用接口，支持缓存和错误处理
- **utils/security.js**: 安全验证工具，提供输入验证和XSS防护
- **utils/imageOptimizer.js**: 图片优化工具，支持预加载和懒加载
- **utils/skeleton.js**: 骨架屏实现，提升用户体验

### 云函数模块
- **login**: 用户登录和信息获取
- **addPoints**: 积分管理
- **appointment**: 预约服务
- **notify**: 消息推送
- **member**: 会员管理

### 页面模块
- **index**: 首页，展示轮播图、快捷入口等
- **products**: 商品展示和详情
- **appointment**: 预约服务
- **admin**: 管理后台
- **profile**: 用户中心

## 开发指南

### 添加新页面
1. 在 app.json 中添加页面路径
2. 创建对应的页面目录和文件
3. 编写页面逻辑、配置、结构和样式

### 添加新云函数
1. 在 cloudfunctions 目录创建新文件夹
2. 创建 index.js 和 package.json
3. 在 _shared 目录添加共享工具（如需要）

### 添加新组件
1. 在 components 目录创建新文件夹
2. 创建组件的四要素文件
3. 在页面中引用组件

### 代码规范
- 使用 ESLint 进行代码检查
- 遵循驼峰命名法
- 函数必须有JSDoc注释
- 保持统一的代码风格

### 部署步骤
1. 安装依赖：npm install
2. 部署云函数：上传所有云函数
3. 编译小程序：微信开发者工具中编译
4. 上传代码：提交到微信后台

## 注意事项
- 云函数需要单独部署
- 敏感数据不要明文存储
- 定期更新依赖版本
- 保持代码注释的更新