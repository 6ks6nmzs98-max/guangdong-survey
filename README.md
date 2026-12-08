# 说说你心中的广东

一份面向公众的广东主题匿名调查问卷，覆盖城市印象、饮食、文化、旅行偏好和开放建议。页面针对手机扫码填写设计，提交结果通过 FormSubmit 发送到指定邮箱。

## 页面

- `index.html`：调查问卷主页面。
- `poster.html`：A4 二维码扫码海报。
- `qr.png`：正式问卷地址二维码。
- `assets/`：样式、脚本、问卷数据、图片与许可说明。

## 本地运行

```powershell
npm.cmd install
npm.cmd run serve
```

打开 `http://127.0.0.1:4173/`。

## 测试

```powershell
npm.cmd test
npm.cmd run test:e2e
```

浏览器测试使用本机 Chrome，不额外下载浏览器。

## 表单投递

问卷答案发送至：

`2232240171@qq.com`

FormSubmit 首次收到提交时会向该邮箱发送激活邮件。邮箱所有者需要点击邮件中的激活链接，之后的提交才会正常转发。

如果 FormSubmit 暂时不可用，页面会保留全部答案，并提供“用邮箱发送答案”“重新提交”和“复制答案”三个入口，不会直接丢弃填写内容。

## 更新二维码

```powershell
node scripts/generate-qr.mjs https://example.github.io/guangdong-survey/
```

将命令中的示例地址替换为正式 GitHub Pages 地址。脚本会同时更新 `qr.png` 和 `site-config.json`。

## 隐私

问卷不收集姓名、电话、身份证号或其他可识别个人身份的信息。浏览器草稿只保存在填写者本机，提交后答案发送给问卷发起者，不在公开页面展示。

## 图片来源

首屏照片来自 Wikimedia Commons，作者与许可信息见 `assets/ATTRIBUTIONS.md`。
