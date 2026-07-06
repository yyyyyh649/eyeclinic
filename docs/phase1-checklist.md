# 第一阶段联调检查清单

- [ ] 用户端登录：点击 `open-type=getPhoneNumber` 可完成注册并写入手机号
- [ ] 首页：可读取会员等级、积分、余额
- [ ] 预约：创建后显示 `第 N 号`
- [ ] 档案：可按 `user_id` 倒序显示
- [ ] 管理端客户页：可对用户执行充值
- [ ] `topupBalance`：普通用户调用必须失败
- [ ] 概览页：今日预约数量、低库存数量可显示

## 建议的云数据库索引
- `users`: `openid` 唯一索引
- `appointments`: `store_id + date + time_slot`
- `archives`: `user_id + exam_date`
- `inventory`: `store_id + category + stock_qty`
- `staff`: `openid` 唯一索引
