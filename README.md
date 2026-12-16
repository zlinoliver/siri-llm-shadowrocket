# Siri LLM · Shadowrocket Edition

Replace Qwen behind Siri on China-mainland iOS with your own LLM — **DeepSeek / Claude / GPT (OpenAI) / Gemini / Grok**, or any OpenAI-compatible relay. Writing Tools and Visual Intelligence are taken over too, each with its own toggle.

How it works: on China-mainland iOS 27.3, Siri's general Q&A goes through Qwen's API. This project uses Shadowrocket's HTTPS decryption to intercept Qwen requests locally on your phone, reroute them to your own model API, and return the answer in Qwen's response format. No self-hosted server needed; your API key stays on your phone.

> Shadowrocket adaptation of siri-llm by baby from [githubdulong/Script](https://github.com/githubdulong/Script/tree/master/BabyBackup/siri-llm) (Surge / Loon / Quantumult X / Stash editions upstream). This repo maintains the Shadowrocket edition. Full tutorial below in Chinese.

**Quick start:** enable HTTPS decryption in Shadowrocket, trust its CA certificate, add `prod-yabuli.qianwen.com, oauth2-open.qianwen.com, yabuli-sh-prod.oss-cn-shanghai.aliyuncs.com` to the decryption hostname list, generate a module with [`editor.html`](editor.html) (pick a provider, paste your API key — it never leaves your browser), import it into Shadowrocket, reconnect, and ask Siri something.

---

# Siri 大模型 · Shadowrocket 版

把国行 iOS Siri 背后的千问，换成你自己的大模型：**DeepSeek / Claude / GPT（OpenAI）/ Gemini / Grok**，也支持 OpenAI 兼容的中转服务。写作工具「撰写」与视觉智能一并接管，每一项都能单独开关。

原理：国行 iOS 27.3 的 Siri 通用问答走千问接口，本项目用 Shadowrocket 的 HTTPS 解密在手机本地拦截千问请求，换成你自己的模型 API 再把回答伪装成千问的响应格式回给 Siri。无需自建服务器，API Key 只存在你的手机上。

> 本项目是 [githubdulong/Script](https://github.com/githubdulong/Script/tree/master/BabyBackup/siri-llm) 中 siri-llm（作者 baby）的 Shadowrocket 适配版。原项目提供 Surge / Loon / Quantumult X / Stash 版，真机验证过 Surge 与 Loon；Shadowrocket 版由本仓库维护。

## 前提

- iPhone 已升级 **iOS 27.3**，国行 Apple 智能已开通，Siri 能用千问正常回答（先在 iOS 设置 → 千问 里登录并启用）。
- 已安装 Shadowrocket，且能正常连接（代理节点可用；用 OpenAI / Claude / Gemini / Grok 时，脚本请求需要能出国，节点规则要覆盖对应 API 域名）。
- 有一家模型服务商的 API Key。DeepSeek 国内直连、最省事；OpenAI 填通用模型名如 `gpt-4o-mini`。

## 安装

### 第 1 步：开启 HTTPS 解密并信任证书

1. Shadowrocket → 配置 → 当前配置右边的 ⓘ → **HTTPS 解密**：打开开关，生成并安装 CA 证书。
2. iOS 设置 → 通用 → VPN 与设备管理：安装 Shadowrocket 描述文件。
3. iOS 设置 → 通用 → 关于本机 → **证书信任设置**：打开 Shadowrocket 根证书的「完全信任」。
4. 在 HTTPS 解密的域名列表里手动添加这三个域名（Shadowrocket 不会自动合并模块声明的域名）：

   ```
   prod-yabuli.qianwen.com, oauth2-open.qianwen.com, yabuli-sh-prod.oss-cn-shanghai.aliyuncs.com
   ```

### 第 2 步：生成并导入模块

Shadowrocket 不支持 Surge 的模块参数模板（`{{{参数}}}` 占位符），所以本仓库提供一个网页生成器，把服务商、Key、模型名填好后生成可直接导入的模块文件：

- 打开仓库里的 [`editor.html`](editor.html)（下载到本地用浏览器打开，或部署到任意静态托管），选服务商、填 API Key 和模型名，点「下载模块文件」。Key 只在浏览器本地处理，不上传任何服务器。
- Shadowrocket → 模块 → + → 从文件导入下载的 `Siri.LLM.shadowrocket.sgmodule`，勾选启用。
- 断开再重连 Shadowrocket，让配置生效。

也可以直接下载仓库里的 [`Siri.LLM.shadowrocket.sgmodule`](Siri.LLM.shadowrocket.sgmodule) 手动编辑：把 `YOUR_DEEPSEEK_KEY_HERE`（共 4 处）换成你的 Key；换服务商时改 `Provider` 和对应的 Key/Model 字段。

### 第 3 步：测试

喊 Siri 问一个通用问题，比如「帮我写一首关于冬天的短诗」。弹出「我需要使用千问处理，要继续吗？」时点「使用千问」——请求发出后会被脚本拦截换成你的模型。

注意：「你用什么模型」这类身份问题 Siri 可能本地就挡回，不走千问接口，不能用来测试。

## 改配置

回到生成器页面重新填、重新下载导入覆盖旧模块即可。原项目的设置面板（iOS 设置 → 千问 → 反馈与申诉）在 Shadowrocket 上因脚本接口差异暂时打不开，请用生成器改配置。

## 排查

- **Siri 没答案**：在 Shadowrocket「数据」→ 代理列表里看有没有 `prod-yabuli.qianwen.com` 记录（Siri 流量是否进来）、有没有你的模型 API 域名记录（如 `api.openai.com`，是否走了代理节点）。Shadowrocket 没有脚本日志入口，本仓库的 `scripts/SiriLLM.request.js` 内置了通知日志：脚本触发和报错会弹系统通知。
- **面板加载失败**：已知问题，见上，用生成器代替。
- **脚本不更新**：Shadowrocket 只接受 HTTPS 脚本地址；改版脚本后删掉旧模块重新导入，并断开重连。

## 安全说明

- API Key 明文保存在模块文件里。模块开了 iCloud 同步的话 Key 会同步到 iCloud，介意请关闭同步。
- 生成器页面请通过 HTTPS 访问或本地打开；HTTP 页面理论上可被中间人篡改窃取 Key。
- 本项目只在你手机本地拦截千问请求，不收集任何数据。

## 许可

MIT。核心脚本来自 [githubdulong/Script](https://github.com/githubdulong/Script) 的 siri-llm（作者 baby，MIT），本仓库做 Shadowrocket 适配与分发。详见 [LICENSE](LICENSE)。
