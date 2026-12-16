// Shadowrocket 自检与最小验证脚本（不含任何密钥或私密地址）
// 1. Safari 访问 https://oauth2-open.qianwen.com/siri-llm/debug 查看完整自检报告
// 2. Siri 请求 prod-yabuli.qianwen.com/v1/sessions/.../responses 直接返回千问 SSE 测试文本

let finished = false;
function finish(obj) {
  if (finished) return;
  finished = true;
  $done(obj);
}

function getHeader(headers, name) {
  if (!headers || typeof headers !== "object") return "";
  const target = name.toLowerCase();
  for (const k of Object.keys(headers)) {
    if (k.toLowerCase() === target) return String(headers[k]);
  }
  return "";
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
    return "（解析失败：" + String(e) + "）";
  }
}

function replyJson(status, obj) {
  finish({
    response: {
      status,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
      },
      body: JSON.stringify(obj),
    },
  });
}

function replySSE(text, summary) {
  // 不带 Connection: close，避免 HTTP/2 客户端报 PROTOCOL_ERROR
  finish({
    response: {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache",
      },
      body: buildQianwenSSE(text, summary),
    },
  });
}

function renderDebugPage() {
  let storeOk = false;
  let storeVal = "";
  try {
    if (typeof $persistentStore !== "undefined") {
      const w = $persistentStore.write("ok_test", "SiriLLMDebugKey");
      storeVal = String($persistentStore.read("SiriLLMDebugKey"));
      storeOk = Boolean(w) && storeVal === "ok_test";
    }
  } catch (e) {
    storeVal = "ERR:" + String(e);
  }

  const envInfo = {
    version: "debug-v2",
    hasRocket: typeof $rocket !== "undefined",
    hasHttpClient: typeof $httpClient !== "undefined",
    hasNotification: typeof $notification !== "undefined",
    hasPersistentStore: typeof $persistentStore !== "undefined",
    storeOk,
    storeVal,
    argumentType: typeof $argument,
    argumentVal: typeof $argument !== "undefined" ? String($argument) : "",
    requestMethod: $request && $request.method,
  };

  const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>SiriLLM Shadowrocket 自检</title>
<style>
  body { font-family: -apple-system, monospace; padding: 16px; background: #111; color: #eee; font-size: 13px; }
  h2 { margin: 0 0 12px; font-size: 16px; }
  button { padding: 10px 14px; font-size: 14px; border-radius: 8px; border: none; background: #0a84ff; color: #fff; margin-bottom: 12px; }
  pre { white-space: pre-wrap; word-break: break-all; background: #1c1c1e; padding: 12px; border-radius: 8px; line-height: 1.5; }
</style>
</head>
<body>
  <h2>SiriLLM Shadowrocket 自检</h2>
  <button id="copyBtn">复制全部结果</button>
  <pre id="out">正在运行 4 项检测...</pre>
  <script>
    const out = document.getElementById("out");
    const envInfo = ${JSON.stringify(envInfo)};
    const report = { test1_env: envInfo };

    function render() {
      out.textContent = JSON.stringify(report, null, 2);
    }

    document.getElementById("copyBtn").onclick = async () => {
      try {
        await navigator.clipboard.writeText(out.textContent);
        document.getElementById("copyBtn").textContent = "已复制";
      } catch (e) {
        alert("复制失败，请长按下方文本全选复制");
      }
    };

    async function run() {
      render();
      // Test 2: POST + JSON 本地回包（复现面板 /siri-llm/api/state）
      try {
        const r = await fetch("/siri-llm/debug-post", {
          method: "POST",
          cache: "no-store",
          headers: { "Content-Type": "application/json", "X-Siri-Token": "test-token-123" },
          body: JSON.stringify({ ping: "hello" })
        });
        const text = await r.text();
        report.test2_post_json = { status: r.status, contentType: r.headers.get("content-type"), body: text.slice(0, 500) };
      } catch (e) {
        report.test2_post_json = { fetchError: String(e) };
      }
      render();

      // Test 3: POST + SSE 本地回包（复现 Siri 主链路）
      try {
        const r = await fetch("/siri-llm/debug-sse", {
          method: "POST",
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ input: [{ type: "message", message: { role: "user", content: "测试提问" } }] })
        });
        const text = await r.text();
        report.test3_post_sse = {
          status: r.status,
          contentType: r.headers.get("content-type"),
          length: text.length,
          startsWithEvent: text.startsWith("event: session.created"),
          endsWithDone: text.includes("session.response.done")
        };
      } catch (e) {
        report.test3_post_sse = { fetchError: String(e) };
      }
      render();

      // Test 4: $httpClient.post 回调结构检测（发往 OpenAI 无 Key，预期返回 401 JSON）
      try {
        const r = await fetch("/siri-llm/debug-http", { method: "GET", cache: "no-store" });
        const text = await r.text();
        report.test4_httpClient = { status: r.status, body: text.slice(0, 600) };
      } catch (e) {
        report.test4_httpClient = { fetchError: String(e) };
      }
      render();
    }
    run();
  </script>
</body>
</html>`;

  finish({
    response: {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      },
      body: html,
    },
  });
}

function handleDebugHttp() {
  const start = Date.now();
  const timer = setTimeout(() => {
    replyJson(200, { ok: false, stage: "js_timeout_15s", elapsedMs: Date.now() - start });
  }, 15000);

  try {
    $httpClient.post(
      {
        url: "https://api.openai.com/v1/chat/completions",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer test-invalid-key",
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [{ role: "user", content: "hi" }],
        }),
        timeout: 12,
      },
      function (error, response, data) {
        clearTimeout(timer);
        try {
          replyJson(200, {
            ok: true,
            elapsedMs: Date.now() - start,
            error: error ? String(error) : null,
            errorType: typeof error,
            responseType: typeof response,
            responseKeys: response && typeof response === "object" ? Object.keys(response) : null,
            status: response ? response.status : undefined,
            statusCode: response ? response.statusCode : undefined,
            dataType: typeof data,
            dataPreview: String(data || "").slice(0, 250),
          });
        } catch (e) {
          replyJson(200, { ok: false, stage: "callback_catch", err: String(e) });
        }
      }
    );
  } catch (e) {
    clearTimeout(timer);
    replyJson(200, { ok: false, stage: "invoke_catch", err: String(e) });
  }
}

try {
  const url = ($request && $request.url) || "";
  if (url.includes("/siri-llm/debug-post")) {
    replyJson(200, {
      ok: true,
      method: $request && $request.method,
      hasBody: Boolean($request && $request.body),
      body: $request && $request.body ? String($request.body).slice(0, 200) : "",
      headerKeys: $request && $request.headers ? Object.keys($request.headers) : [],
      xSiriToken: getHeader($request && $request.headers, "x-siri-token"),
      secFetchSite: getHeader($request && $request.headers, "sec-fetch-site"),
    });
  } else if (url.includes("/siri-llm/debug-sse")) {
    const q = extractQuestion($request && $request.body);
    replySSE("SSE 自检成功：" + q, "自检");
  } else if (url.includes("/siri-llm/debug-http")) {
    handleDebugHttp();
  } else if (url.includes("/siri-llm/debug")) {
    renderDebugPage();
  } else {
    // Siri 主接口 prod-yabuli.qianwen.com/v1/sessions/.../responses
    const q = extractQuestion($request && $request.body);
    replySSE("Shadowrocket 本地 SSE 回包成功！你问的是：" + q, "链路测试");
  }
} catch (e) {
  replyJson(500, { ok: false, topLevelError: String(e) });
}
