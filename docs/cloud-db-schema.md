# Cloud DB Schema（严格字段定义）

## users
- `_id`
- `openid`
- `phone`
- `nickname`
- `avatar`
- `level` (1普通/2银卡/3金卡)
- `points`
- `balance`
- `store_id`
- `created_at`

## archives
- `_id`
- `user_id`
- `store_id`
- `staff_name`
- `exam_date`
- `left_eye` ({sph, cyl, axis})
- `right_eye` ({sph, cyl, axis})
- `pd`
- `note`

## appointments
- `_id`
- `user_id`
- `store_id`
- `date`
- `time_slot`
- `queue_no`
- `service_type`
- `status` (pending/confirmed/done/cancelled)
- `created_at`

## orders
- `_id`
- `user_id`
- `store_id`
- `staff_id`
- `items` ([{sku_id, name, qty, price}])
- `total`
- `pay_method`
- `points_earned`
- `order_date`

## inventory
- `_id`
- `store_id`
- `name`
- `sku_code`
- `category` (frame/lens/eyedrop/other)
- `brand`
- `cost_price`
- `sell_price`
- `stock_qty`
- `low_stock_alert`
- `image`

## stock_logs
- `_id`
- `sku_id`
- `store_id`
- `type` (in/out/adjust)
- `qty`
- `remark`
- `staff_id`
- `created_at`

## staff
- `_id`
- `openid`
- `name`
- `store_id`
- `role` (owner/manager/staff)
- `commission_rate`
- `base_salary`

## faq
- `_id`
- `question`
- `answer`
- `category`
- `sort_order`

## users（补充字段）
- `paymentPassword` SHA256哈希后的6位支付密码（可选）

## lottery_records
- `_id`
- `openid`
- `prizeId`
- `name`
- `icon`
- `isUsed`
- `usedAt`
- `expireAt`
- `createdAt`

## qrcode_tokens
- `_id`
- `openid`
- `token`
- `createdAt`
- `expireAt`

## verify_records
- `_id`
- `customerId`
- `openid`
- `customerName`
- `phone`
- `deductAmount`
- `prizeIds`
- `remark`
- `staffId`
- `staffName`
- `createdAt`

## consume_records
- `_id`
- `customerId`
- `openid`
- `amount`
- `remark`
- `staffId`
- `staffName`
- `createdAt`

## balance_logs（补充字段）
- `amount` 充值本金（分）
- `gift_amount` 赠送金额（分）
- `payment_method` 收款方式
- `staff_id`
- `staff_name`

