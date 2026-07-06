# 开发规范指南

## 代码规范

### JavaScript规范
1. **缩进**：使用2个空格
2. **引号**：使用单引号
3. **分号**：语句末尾必须加分号
4. **命名**：采用驼峰命名法
5. **注释**：
   - 文件头部必须有模块说明
   - 函数必须有JSDoc注释
   - 复杂逻辑需要添加注释

### HTML/WXML规范
1. **缩进**：使用2个空格
2. **属性**：使用双引号
3. **命名**：采用kebab-case命名法
4. **注释**：使用 <!-- --> 形式

### WXSS规范
1. **缩进**：使用2个空格
2. **命名**：采用kebab-case命名法
3. **注释**：使用 /* */ 形式

## 文件组织

### 页面文件
```
pages/
  ├── index/
  │   ├── index.js      - 页面逻辑
  │   ├── index.json    - 页面配置
  │   ├── index.wxml    - 页面结构
  │   └── index.wxss    - 页面样式
  └── ...
```

### 组件文件
```
components/
  └── role-tabbar/
      ├── index.js      - 组件逻辑
      ├── index.json    - 组件配置
      ├── index.wxml    - 组件结构
      └── index.wxss    - 组件样式
```

### 云函数文件
```
cloudfunctions/
  └── login/
      ├── index.js      - 云函数逻辑
      ├── package.json  - 云函数依赖
      └── _shared/      - 共享工具
          ├── constants.js
          └── utils.js
```

## Git提交规范

### 提交信息格式
```
<type>(<scope>): <subject>

<body>

<footer>
```

### Type类型
- feat: 新功能
- fix: 修复bug
- docs: 文档更新
- style: 代码格式调整
- refactor: 重构
- test: 测试
- chore: 构建过程或辅助工具的变动

### 示例
```
feat(index): 添加AR试戴功能

- 实现AR眼镜试戴
- 添加相机权限检测
- 优化加载体验

# closes #123
```

## 性能优化建议

### 前端优化
1. **图片优化**：使用imageOptimizer工具
2. **懒加载**：非关键资源延迟加载
3. **缓存策略**：合理使用缓存
4. **骨架屏**：提升加载体验

### 云函数优化
1. **错误处理**：统一的错误处理机制
2. **输入验证**：防止恶意输入
3. **事务处理**：保证数据一致性
4. **日志记录**：便于调试

## 安全注意事项

1. **输入验证**：所有用户输入必须验证
2. **权限控制**：基于角色的访问控制
3. **数据脱敏**：敏感数据不返回给前端
4. **SQL注入防护**：使用参数化查询

## 开发流程

1. **创建分支**：feature/功能名 或 fix/问题描述
2. **开发功能**：按照规范编写代码
3. **代码审查**：通过PR进行代码审查
4. **合并主干**：确认无误后合并到主干

## 常用命令

```bash
# 安装依赖
npm install

# 云函数调试
cloud callFunction --name login

# 代码检查
npm run lint

# 提交代码
git commit -m "feat: 添加新功能"

# 推送代码
git push origin feature/xxx
```