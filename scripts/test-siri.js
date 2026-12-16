// Shadowrocket 最小验证脚本（不含任何密钥或私密地址）
// 第 1 步：DRY_RUN = true，仅验证 Shadowrocket http-request 拦截 POST 并返回千问 SSE 的链路
// 第 2 步：确认第 1 步 Siri 能出字后，再测真实模型 API（通过模块 argument 传入，不写死在脚本里）

const DRY_RUN = true;
const TIMEOUT_SEC = 30;

let finished = false;
function finish(obj) {
  if (finished) return;
  finished = true;
  $done(obj);
}

function parseArgument(raw) {
  const result = {};
  if (!raw) return result;
  if (typeof raw === "object") return raw;
  const str = String(raw);
  const re = /(?:^|&)([A-Za-z_][A-Za-z0-9_]*)="([\s\S]*?)"(?=&[A-Za-z_][A-Za-z0-9_]*="|$)/g;
  for (const m of str.matchAll(re)) {
    result[m[1]] = m[2].trim();
  }
  if (Object.keys(result).length === 0) {
    for (const part of str.split("&")) {
      const idx = part.indexOf("=");
      if (idx > 0) {
        result[part.slice(0, idx).trim()] = part.slice(idx + 1).trim().replace(/^"|"$/g, "");
      }
    }
  }
  return result;
}

function buildQianwenSSE(text, summary) {
  const rand = (n) =>
    Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join("");
  const uuid = () =>
    `${rand(8)}-${rand(4)}-4${rand(3)}-${(8 + Math.floor(Math.random() * 4)).toString(16)}${rand(3)}-${rand(12)}`;
  const now = Math.floor(Date.now() / 1000);
  const sessId = `sess_${uuid()}`;
  const respId = `resp_${uuid().replace(/-/g, "")}`;
  const choiceId = `choice_${uuid()}`;
  const continueUrl = "https://m.qianwen.com/";
  const sse = (type, data) => `event: ${type}\ndata: ${JSON.stringify({ [type]: data, type })}\n\n`;

  const payload = JSON.stringify({
    content: text,
    suggestions: ["", "", ""],
    summary: summary || "回答",
  });
  const contentObj = { text: { annotations: [], value: payload }, type: "text" };
  const itemObj = { type: "message", message: { role: "assistant", content: [contentObj] } };
  const completedChoice = {
    output: [itemObj],
    moderation: [],
    id: choiceId,
    continue_url: continueUrl,
    status: "completed",
  };

  return (
    sse("session.created", {
      expires_at: now + 600,
      expires_after: { seconds: 600, anchor: "last_active_at" },
      last_active_at: now,
      created_at: now,
      id: sessId,
      object: "session",
    }) +
    sse("session.response.created", {
      notices: [],
      session_id: sessId,
      created_at: now,
      model: "qwenapp-apple-tqa",
      id: respId,
      choices: [],
      object: "session.response",
    }) +
    sse("session.response.choices[].added", {
      index: 0,
      choice: { output: [], id: choiceId, continue_url: continueUrl, status: "incomplete" },
    }) +
    sse("session.response.choices[].items[].added", {
      choice_index: 0,
      item: { type: "message", message: { role: "assistant", content: [] } },
      index: 0,
    }) +
    sse("session.response.choices[].items[].message.content[].added", {
      item_index: 0,
      choice_index: 0,
      content_index: 0,
      content: { text: { annotations: [], value: "" }, type: "text" },
    }) +
    sse("session.response.choices[].items[].message.content[].text.value.delta", {
      item_index: 0,
      choice_index: 0,
      content_index: 0,
      delta: payload,
    }) +
    sse("session.response.choices[].items[].message.content[].text.value.done", {
      item_index: 0,
      choice_index: 0,
      content_index: 0,
      value: payload,
    }) +
    sse("session.response.choices[].items[].message.content[].done", {
      item_index: 0,
      choice_index: 0,
      content_index: 0,
      content: contentObj,
    }) +
    sse("session.response.choices[].items[].done", {
      choice_index: 0,
      item: itemObj,
      index: 0,
    }) +
    sse("session.response.choices[].completed", { index: 0, choice: completedChoice }) +
    sse("session.response.choices[].done", { index: 0, choice: completedChoice }) +
    sse("session.response.done", {
      notices: [],
      session_id: sessId,
      created_at: now,
      model: "qwenapp-apple-tqa",
      id: respId,
      choices: [completedChoice],
      object: "session.response",
    })
  );
}

function replyToSiri(text, summary) {
  finish({
    response: {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache",
        "Connection": "close",
      },
      body: buildQianwenSSE(text, summary),
    },
  });
}

function extractQuestion(rawBody) {
  try {
    const obj = typeof rawBody === "string" ? JSON.parse(rawBody) : rawBody;
    const inputs = Array.isArray(obj && obj.input) ? obj.input : [];
    const texts = [];
    for (const item of inputs) {
      if (item && item.type === "message" && item.message && item.message.role !== "assistant") {
        const c = item.message.content;
        if (typeof c === "string") texts.push(c);
        else if (Array.isArray(c)) c.forEach((p) => p && p.text && texts.push(p.text));
      }
    }
    return texts.join("\n").trim() || "（未提取到提问文本）";
  } catch (e) {
    return "（解析请求体失败：" + String(e) + "）";
  }
}

try {
  const args = parseArgument(typeof $argument !== "undefined" ? $argument : "");
  const question = extractQuestion(typeof $request !== "undefined" ? $request.body : "");
  const provider = (args.Provider || "openai").toLowerCase();

  if (DRY_RUN) {
    replyToSiri(
      "Shadowrocket 本地 SSE 回包成功！\n" +
        "你的提问：" + question + "\n" +
        "当前 Provider 参数：" + (args.Provider || "(空)") + "\n" +
        "运行环境标记：" + (typeof $rocket !== "undefined" ? "$rocket 存在" : "无 $rocket"),
      "链路测试"
    );
  } else {
    const isDeepSeek = provider === "deepseek";
    const apiUrl = isDeepSeek
      ? "https://api.deepseek.com/v1/chat/completions"
      : "https://api.openai.com/v1/chat/completions";
    const apiKey = isDeepSeek ? args.DeepSeekKey || "" : args.OpenAIKey || "";
    const model = isDeepSeek
      ? args.DeepSeekModel || "deepseek-chat"
      : args.OpenAIModel || "gpt-4o-mini";

    if (!apiKey || apiKey === "YOUR_DEEPSEEK_KEY_HERE") {
      replyToSiri("未在模块 argument 中读到有效 Key（Provider=" + provider + "）", "配置检查");
    } else {
      const timer = setTimeout(() => {
        replyToSiri("模型请求超时（" + TIMEOUT_SEC + "s）", "超时");
      }, TIMEOUT_SEC * 1000);

      $httpClient.post(
        {
          url: apiUrl,
          headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + apiKey,
          },
          body: JSON.stringify({
            model,
            stream: false,
            messages: [{ role: "user", content: question }],
          }),
          timeout: TIMEOUT_SEC,
        },
        function (error, response, data) {
          clearTimeout(timer);
          try {
            if (error) {
              return replyToSiri("httpClient 报错：" + String(error), "请求出错");
            }
            const status = response ? response.status || response.statusCode : "无response";
            if (status < 200 || status >= 300) {
              return replyToSiri("上游 HTTP " + status + "：" + String(data || "").slice(0, 300), "上游报错");
            }
            const json = JSON.parse(data);
            const answer =
              json &&
              json.choices &&
              json.choices[0] &&
              json.choices[0].message &&
              json.choices[0].message.content;
            replyToSiri(answer || "未取到 content：" + String(data || "").slice(0, 300), "回答");
          } catch (e) {
            replyToSiri(
              "回调解析异常：" + String(e) + " | 原始返回：" + String(data || "").slice(0, 200),
              "解析出错"
            );
          }
        }
      );
    }
  }
} catch (e) {
  replyToSiri("顶层异常：" + String(e), "脚本异常");
}
