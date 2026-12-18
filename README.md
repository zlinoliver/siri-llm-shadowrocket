<div align="center">
  <img src="assets/logo.png" width="110" height="110" alt="Siri 大模型 · Shadowrocket 版" />
  <h1>Siri 大模型 · Shadowrocket 版</h1>
  <p>把国行 iOS 27.3 Siri 背后的千问，换成你自己的大模型：<b>GPT / DeepSeek / Claude / Gemini / Grok</b> 及任意 OpenAI 兼容中转</p>
</div>

写作工具「撰写」与视觉智能一并接管，支持在手机本地网页面板里随时切换模型与填写 API Key，无需自建服务器。

> 基于 [githubdulong/Script](https://github.com/githubdulong/Script/tree/master/BabyBackup/siri-llm)（作者 baby）做 Shadowrocket 深度适配，已内置 POST 回包兼容修复，**Siri 问答与可视化设置面板均已真机验证可用**。

---

## 一键导入模块链接

复制下方链接，在 Shadowrocket → **配置 → 模块 → 右上角 +** 粘贴下载并勾选启用：

```text
https://raw.githubusercontent.com/zlinoliver/siri-llm-shadowrocket/main/Siri.LLM.shadowrocket.sgmodule
```

---

## 3 步快速上手

### 前提
- iPhone 已升级 **iOS 27.3**，国行 Apple 智能已开通，且已在 **iOS 设置 → 千问** 中登录启用。
- Shadowrocket 已连接且代理节点可用（使用 OpenAI / Claude / Gemini / Grok 时，代理规则需覆盖对应 API 域名；DeepSeek 可国内直连）。

### 第 1 步：开启 HTTPS 解密并添加域名
1. Shadowrocket → **配置** → 当前配置右侧 **ⓘ** → **HTTPS 解密**：打开开关，生成并安装 CA 证书。
2. iOS **设置 → 通用 → VPN 与设备管理**：安装 Shadowrocket 描述文件。
3. iOS **设置 → 通用 → 关于本机 → 证书信任设置**：打开 Shadowrocket 根证书的 **完全信任**。
4. 在 HTTPS 解密的域名列表里手动添加以下 3 个域名（Shadowrocket 不会自动合并模块声明的 MITM 域名）：

```text
prod-yabuli.qianwen.com, oauth2-open.qianwen.com, yabuli-sh-prod.oss-cn-shanghai.aliyuncs.com
```

### 第 2 步：导入模块并重启 Shadowrocket
1. 复制顶部的模块链接，在 Shadowrocket → **配置 → 模块 → +** 粘贴导入并勾选启用。
2. **断开 Shadowrocket 连接 → 上划彻底杀掉 Shadowrocket 后台 → 重新打开并连接**。

### 第 3 步：打开可视化面板填写 API Key
任选以下两种方式之一打开手机本地配置面板：
- **方式 A**：打开 **iOS 设置 → 千问 → 反馈与申诉**
- **方式 B（推荐，可加 Safari 书签）**：用 iPhone Safari 打开：

```text
https://oauth2-open.qianwen.com/gateway/oauth/banned
```

在面板中：
1. 点 **模型设置**，选择服务商（如 GPT / DeepSeek / Claude / Gemini / Grok / 中转）；
2. 填入你的 API Key 与模型名（例如 OpenAI 填 `gpt-4o-mini`、DeepSeek 填 `deepseek-chat`）并点 **保存**；
3. 点 **测试连接** 确认绿灯通过；
4. 喊 Siri 问一个通用问题（如「帮我写一首关于冬天的短诗」），弹窗时点 **使用千问**，即可使用你的大模型回答。

> 提示：「你用什么模型」这类身份问题 Siri 可能在本地直接挡回，不走千问接口，不能用来测试。

---

## 切换模型与修改配置

随时重新打开设置面板即可切换模型、更换 API Key、修改提示词或单独开关各项功能，保存后立即生效，**无需重新导入模块**。

> 备用方式：如需将固定参数写进离线模块文件，也可使用仓库内的本地生成器 [`editor.html`](editor.html)。

## 常见问题排查

- **Siri 没答案 / 测试连接失败**：先在设置面板点「测试连接」查看具体报错（多为 Key 填错、模型名不可用，或代理规则未覆盖对应 API 域名）；再检查 Shadowrocket「数据」页是否出现 `prod-yabuli.qianwen.com`（命中 `HTTP-REQUEST`）与目标模型 API 域名请求。
- **更新模块后不生效**：Shadowrocket 会强缓存远程脚本。更新后务必**断开连接 → 上划杀掉 Shadowrocket 后台 → 重开连接**。
- **面板打不开 / 提示链接过期**：确认 Shadowrocket 已连接、本模块已勾选，且 `oauth2-open.qianwen.com` 已加入 HTTPS 解密列表，然后重新从入口打开刷新令牌。

## 安全说明

- **面板完全在手机本地运行**：地址栏虽显示 `oauth2-open.qianwen.com`，但请求在离开手机前已被本地脚本拦截，页面与配置接口均在手机本地处理，不会发往千问或任何第三方服务器。
- **API Key 仅本地保存**：通过面板填写的 Key 只存在 Shadowrocket 本地存储（`$persistentStore`）中，仅在调用模型时通过 HTTPS 直连对应服务商官方 API。
- **重要提醒**：请**仅在 Shadowrocket 已连接且本模块已启用时**在面板中填写和保存 Key；若关闭了 Shadowrocket 仍在旧标签页点保存，请求会发往真实的 `oauth2-open.qianwen.com`。

---

## English Summary

**Siri LLM · Shadowrocket Edition** replaces Qwen behind China-mainland iOS 27.3 Siri with your own LLM (**OpenAI / DeepSeek / Claude / Gemini / Grok** or any OpenAI-compatible relay), with Writing Tools and Visual Intelligence supported.

1. Enable **HTTPS Decryption** in Shadowrocket, trust its CA cert in iOS Settings, and add `prod-yabuli.qianwen.com, oauth2-open.qianwen.com, yabuli-sh-prod.oss-cn-shanghai.aliyuncs.com` to the hostname list.
2. Import the module URL above in Shadowrocket (**Config → Modules → +**), enable it, then disconnect, force-quit, and reconnect Shadowrocket.
3. Open `https://oauth2-open.qianwen.com/gateway/oauth/banned` in Safari (or **iOS Settings → 千问 → 反馈与申诉**) to configure your provider and API key locally on-device.

## 许可

MIT。核心脚本来自 [githubdulong/Script](https://github.com/githubdulong/Script) 的 siri-llm（作者 baby，MIT），本仓库维护 Shadowrocket 适配版。详见 [LICENSE](LICENSE)。
