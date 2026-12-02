# 商家注册短信验证码配置

商家注册现在通过云函数 `mall` 的 `sendSmsCode` 发送真实验证码，不再使用固定 `123456`。

## 当前方案：阿里云短信认证（个人实名可用）

1. 登录阿里云，完成个人实名认证。
2. 开通「号码认证服务 → 短信认证」，购买短信认证套餐包。
3. 在「短信认证参数配置」选择系统赠送签名，模板使用登录/注册模板 `100001`。
4. 创建 RAM AccessKey。

云函数读取以下配置；本地调试可放在 `cloudfunctions/mall/aliyun-sms.local.js`，该文件不提交 GitHub：

```js
module.exports = {
  accessKeyId: '你的 AccessKey ID',
  accessKeySecret: '你的 AccessKey Secret',
  signName: '系统赠送签名名称',
  templateCode: '100001',
  regionId: 'cn-hangzhou',
}
```

也可以用环境变量：`ALIYUN_ACCESS_KEY_ID`、`ALIYUN_ACCESS_KEY_SECRET`、`ALIYUN_SMS_SIGN_NAME`、`ALIYUN_SMS_TEMPLATE_CODE`、`ALIYUN_SMS_REGION`。

## 备用：腾讯云短信

需要企业资质申请签名模板，通过 `SMS_SECRET_ID`、`SMS_SECRET_KEY`、`SMS_SDK_APP_ID`、`SMS_SIGN_NAME`、`SMS_TEMPLATE_ID` 配置。

验证码规则：6 位、5 分钟有效、同一手机号 60 秒内不能重复发送、注册成功后即失效。
