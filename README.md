# Siri LLM · Shadowrocket Edition

Replace Qwen behind Siri on China-mainland iOS with your own LLM — **DeepSeek / Claude / GPT (OpenAI) / Gemini / Grok**, or any OpenAI-compatible relay / custom provider. Writing Tools and Visual Intelligence are taken over too, each with its own toggle.

How it works: on China-mainland iOS 27.3, Siri's general Q&A goes through Qwen's API. This project uses Shadowrocket's HTTPS decryption to intercept Qwen requests locally on your phone, reroute them to your own model API, and return the answer in Qwen's SSE response format. No self-hosted server needed; your API key stays locally on your phone.

> Shadowrocket adaptation of siri-llm by baby from [githubdulong/Script](https://github.com/githubdulong/Script/tree/master/BabyBackup/siri-llm) (Surge / Loon / Quantumult X / Stash editions upstream). This repo maintains the Shadowrocket edition with native workarounds for Shadowrocket's `http-request` POST response handling (`303 → GET`) so both Siri and the built-in Settings Panel work out of the box. Full tutorial below in Chinese.

**Quick start:** enable HTTPS decryption in Shadowrocket, trust its CA certificate, add `prod-yabuli.qianwen.com, oauth2-open.qianwen.com, yabuli-sh-prod.oss-cn-shanghai.aliyuncs.com` to the decryption hostname list, import [`Siri.LLM.shadowrocket.sgmodule`](https://raw.githubusercontent.com/zlinoliver/siri-llm-shadowrocket/main/Siri.LLM.shadowrocket.sgmodule) by URL, restart Shadowrocket, then open `iOS Settings → 千问 → 反馈与申诉` (or visit `https://oauth2-open.qianwen.com/gateway/oauth/banned` in Safari) to pick your model and save your API key.

---

# Siri 大模型 · Shadowrocket 版

把国行 iOS Siri 背后的千问，换成你自己的大模型：**DeepSeek / Claude / GPT（OpenAI）/ Gemini / Grok**，也支持 OpenAI 兼容中转和自定义服务商。写作工具「撰写」与视觉智能一并接管，每一项都能单独开关。

原理：国行 iOS 27.3 的 Siri 通用问答走千问接口，本项目用 Shadowrocket 的 HTTPS 解密在手机本地拦截千问请求，换成你自己的模型 API 再把回答伪装成千问的 SSE 响应格式回给 Siri。无需自建服务器，设置面板也完全运行在手机本地，API Key 只存在你的手机里。

> 本项目是 [githubdulong/Script](https://github.com/githubdulong/Script/tree/master/BabyBackup/siri-llm) 中 siri-llm（作者 baby）的 Shadowrocket 适配版。针对 Shadowrocket `http-request` 拦截 POST 回包的兼容差异，本仓库内置了同域 `303 → GET` 适配层，**Siri 问答与可视化设置面板均已在真机验证可用**。

## 前提

- iPhone 已升级 **iOS 27.3**，国行 Apple 智能已开通，Siri 能用千问正常回答（先在 iOS 设置 → 千问 里登录并启用）。
- 已安装 Shadowrocket，且能正常连接（用 OpenAI / Claude / Gemini / Grok 时，代理节点规则需覆盖对应 API 域名）。
- 有一家模型服务商的 API Key。DeepSeek 国内直连最省事；OpenAI 可填通用模型名如 `gpt-4o-mini`。

## 安装（3 步）

### 第 1 步：开启 HTTPS 解密并信任证书

1. Shadowrocket → **配置** → 当前配置右边的 **ⓘ** → **HTTPS 解密**：打开开关，生成并安装 CA 证书。
2. iOS **设置 → 通用 → VPN 与设备管理**：安装 Shadowrocket 描述文件。
3. iOS **设置 → 通用 → 关于本机 → 证书信任设置**：打开 Shadowrocket 根证书的「完全信任」。
4. 在 HTTPS 解密的域名列表里手动添加这三个域名（Shadowrocket 不会自动合并模块声明的域名）：

   ```
   prod-yabuli.qianwen.com, oauth2-open.qianwen.com, yabuli-sh-prod.oss-cn-shanghai.aliyuncs.com
   ```

### 第 2 步：导入模块（直接填链接，无需改文件）

1. Shadowrocket → **配置 → 模块 → 右上角 +**，粘贴下面的模块链接下载并勾选启用：

   ```
   https://raw.githubusercontent.com/zlinoliver/siri-llm-shadowrocket/main/Siri.LLM.shadowrocket.sgmodule
   ```

2. **断开 Shadowrocket 连接 → 上划彻底杀掉 Shadowrocket 后台 → 重新打开并连接**，确保脚本加载生效。

### 第 3 步：在可视化面板里配置模型与 API Key

打开配置面板（以下两种入口完全相同，任选其一）：

- **入口 A**：打开 **iOS 设置 → 千问 → 反馈与申诉**；
- **入口 B**（推荐，可加入 Safari 书签或主屏幕）：直接用 Safari 打开 `https://oauth2-open.qianwen.com/gateway/oauth/banned`。

在面板里：
1. 选择服务商（**GPT / DeepSeek / Claude / Gemini / Grok / 中转 / 自定义服务商**）；
2. 填入 API Key 和模型名（例如 OpenAI 选 `gpt-4o-mini`、DeepSeek 选 `deepseek-chat`）；
3. 点 **保存**，再点 **测试连接** 确认通过；
4. 喊 Siri 问一个通用问题（例如「帮我写一首关于冬天的短诗」），弹框时点 **使用千问**，即可看到由你自己的模型生成的回答。

> 注意：「你用什么模型」这类身份问题 Siri 可能在本地直接挡回，不走千问接口，不能用来测试。

## 切换模型 / 改配置

随时重新打开上述设置面板即可切换模型、修改 API Key、调整提示词或单独开关各项功能，保存后立即生效，**无需重新导入模块**。

> 备用方式：如果你希望把固定参数直接写进模块文件离线分发，也可以使用仓库里的本地网页生成器 [`editor.html`](editor.html)。

## 排查

- **Siri 没答案 / 测试连接失败**：先在设置面板点「测试连接」看具体报错（通常是 Key 填错、模型名不可用，或代理节点规则没覆盖 `api.openai.com` 等域名）；再看 Shadowrocket「数据」页里是否出现了 `prod-yabuli.qianwen.com`（命中 `HTTP-REQUEST`）和模型 API 域名的请求。
- **更新模块或脚本后不生效**：Shadowrocket 会强缓存远程脚本。更新模块后请**断开 VPN → 上划杀掉 Shadowrocket 后台 → 重新打开连接**。
- **面板打不开 / 提示链接过期**：确认 Shadowrocket 已连接且本模块已勾选，且 `oauth2-open.qianwen.com` 已加入 HTTPS 解密列表，然后重新从入口打开即可刷新临时令牌。

## 安全说明

- **面板完全在手机本地运行**：地址栏虽显示 `oauth2-open.qianwen.com`，但请求在离开手机前就被 Shadowrocket 本地脚本拦截，HTML 和配置接口全部由手机本地处理，不会发往千问或第三方服务器。
- **API Key 本地存储**：通过设置面板保存的 Key 只存在你手机 Shadowrocket 的本地存储（`$persistentStore`）中，仅在调用模型时通过 HTTPS 直连对应服务商官方 API。
- **重要提醒**：请**仅在 Shadowrocket 已连接且本模块已启用时**在设置面板里填写和保存 Key；若关闭了 Shadowrocket 仍在旧标签页点击保存，请求会发往真实的 `oauth2-open.qianwen.com`。

## 许可

MIT。核心脚本来自 [githubdulong/Script](https://github.com/githubdulong/Script) 的 siri-llm（作者 baby，MIT），本仓库做 Shadowrocket 适配与分发。详见 [LICENSE](LICENSE)。
