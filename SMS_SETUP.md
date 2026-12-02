# 商家注册短信验证码配置

商家注册现在调用云函数 `mall` 的 `sendSmsCode` 真实发送验证码，不再使用固定 `123456`。需要在云函数 `mall` 的环境变量中配置腾讯云短信：

| 环境变量 | 说明 |
| --- | --- |
| `SMS_SECRET_ID` | 腾讯云 API SecretId |
| `SMS_SECRET_KEY` | 腾讯云 API SecretKey |
| `SMS_SDK_APP_ID` | 短信控制台应用 SdkAppId（1400 开头） |
| `SMS_SIGN_NAME` | 已审核通过的短信签名 |
| `SMS_TEMPLATE_ID` | 已审核通过的验证码模板 ID |
| `SMS_REGION` | 可选，默认 `ap-guangzhou` |

模板变量使用一个占位符，例如：`您的验证码为：{1}，5 分钟内有效。`

配置路径：微信开发者工具 → 云开发控制台 → 云函数 → `mall` → 配置 → 环境变量。配置后重新部署 `mall`。

验证码规则：6 位数字、5 分钟过期、同一手机号 60 秒内不能重复发送、注册成功后立即删除验证码。
