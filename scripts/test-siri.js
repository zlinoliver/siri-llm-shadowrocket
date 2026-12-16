// Shadowrocket POST 回包绕过方案 3 合 1 自检脚本（v3，不含任何密钥或私密地址）
// Safari 访问 https://oauth2-open.qianwen.com/siri-llm/debug 一次性验证方案 A / B / C

let finished = false;
function finish(obj) {
  if (finished) return;
  finished = true;
  $done(obj);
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
    return texts.join("\n").trim() || "测试提问";
  } catch (e) {
    return "解析失败：" + String(e);
  }
}

function renderDebugPage() {
  const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>SiriLLM 绕过方案自检 v3</title>
<style>
  body { font-family: -apple-system, monospace; padding: 16px; background: #111; color: #eee; font-size: 13px; }
  h2 { margin: 0 0 12px; font-size: 16px; }
  button { padding: 10px 14px; font-size: 14px; border-radius: 8px; border: none; background: #0a84ff; color: #fff; margin-bottom: 12px; }
  pre { white-space: pre-wrap; word-break: break-all; background: #1c1c1e; padding: 12px; border-radius: 8px; line-height: 1.5; }
</style>
</head>
<body>
  <h2>Shadowrocket POST 绕过方案自检 v3</h2>
  <button id="copyBtn">复制全部结果</button>
  <pre id="out">正在测试方案 A / B / C...</pre>
  <script>
    const out = document.getElementById("out");
    const report = { version: "v3" };
    const render = () => { out.textContent = JSON.stringify(report, null, 2); };

    document.getElementById("copyBtn").onclick = async () => {
      try {
        await navigator.clipboard.writeText(out.textContent);
        document.getElementById("copyBtn").textContent = "已复制";
      } catch (e) {
        alert("请长按下方文本全选复制");
      }
    };

    async function run() {
      render();
      // 方案 A: http-request POST 显式 Content-Length + 置空外层 body
      try {
        const r = await fetch("/siri-llm/test-a", {
          method: "POST",
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ping: "A" })
        });
        const text = await r.text();
        report.planA_contentLength = {
          status: r.status,
          ok: text.includes("workaround-A"),
          body: text.slice(0, 200)
        };
      } catch (e) {
        report.planA_contentLength = { fetchError: String(e) };
      }
      render();

      // 方案 B: http-request POST 返回 303 See Other -> GET /siri-llm/deliver 返回 SSE
      try {
        const r = await fetch("/siri-llm/test-b", {
          method: "POST",
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ input: [{ type: "message", message: { role: "user", content: "方案B测试" } }] })
        });
        const text = await r.text();
        report.planB_303_to_GET = {
          status: r.status,
          finalUrl: r.url,
          contentType: r.headers.get("content-type"),
          length: text.length,
          startsWithEvent: text.startsWith("event: session.created"),
          endsWithDone: text.includes("session.response.done"),
          containsAnswer: text.includes("方案B测试")
        };
      } catch (e) {
        report.planB_303_to_GET = { fetchError: String(e) };
      }
      render();

      // 方案 C: http-request 存 SSE + 放行 -> http-response 替换 status/headers/body 为 SSE
      try {
        const r = await fetch("/siri-llm/test-c", {
          method: "POST",
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ input: [{ type: "message", message: { role: "user", content: "方案C测试" } }] })
        });
        const text = await r.text();
        report.planC_httpResponse = {
          status: r.status,
          contentType: r.headers.get("content-type"),
          length: text.length,
          startsWithEvent: text.startsWith("event: session.created"),
          endsWithDone: text.includes("session.response.done"),
          containsAnswer: text.includes("方案C测试")
        };
      } catch (e) {
        report.planC_httpResponse = { fetchError: String(e) };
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

try {
  const isResponsePhase = typeof $response !== "undefined";
  const url = ($request && $request.url) || "";

  if (isResponsePhase) {
    // 方案 C 的 http-response 阶段：把响应替换成千问 SSE
    const sseBody = $persistentStore.read("SiriLLM_PlanC_SSE") || "";
    finish({
      status: 200,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache",
      },
      body: sseBody || buildQianwenSSE("PlanC 未读到缓存", "异常"),
    });
  } else if (url.includes("/siri-llm/test-a")) {
    // 方案 A
    const bodyStr = JSON.stringify({ ok: true, mode: "workaround-A" });
    finish({
      body: "",
      response: {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Length": String(bodyStr.length),
          "Cache-Control": "no-store",
        },
        body: bodyStr,
      },
    });
  } else if (url.includes("/siri-llm/test-b")) {
    // 方案 B（POST 阶段）：存 SSE，返回 303 See Other 转 GET
    const q = extractQuestion($request && $request.body);
    const sseBody = buildQianwenSSE("方案B 303转GET 成功：" + q, "方案B");
    $persistentStore.write(sseBody, "SiriLLM_PlanB_SSE");
    finish({
      response: {
        status: 303,
        headers: {
          "Location": "https://oauth2-open.qianwen.com/siri-llm/deliver",
          "Cache-Control": "no-store",
        },
        body: "",
      },
    });
  } else if (url.includes("/siri-llm/deliver") || url.includes("/v1/sessions/siri-llm-deliver")) {
    // 方案 B（GET 阶段）：吐出 SSE
    const key = url.includes("prod-yabuli") ? "SiriLLM_Siri_SSE" : "SiriLLM_PlanB_SSE";
    const sseBody = $persistentStore.read(key) || buildQianwenSSE("未读到缓存 SSE", "异常");
    finish({
      response: {
        status: 200,
        headers: {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache",
        },
        body: sseBody,
      },
    });
  } else if (url.includes("/siri-llm/test-c")) {
    // 方案 C（http-request 阶段）：存 SSE 后放行给服务器，再由 http-response 替换
    const q = extractQuestion($request && $request.body);
    const sseBody = buildQianwenSSE("方案C http-response 成功：" + q, "方案C");
    $persistentStore.write(sseBody, "SiriLLM_PlanC_SSE");
    finish({});
  } else if (url.includes("/siri-llm/debug")) {
    renderDebugPage();
  } else {
    // Siri 主接口：先用同域 303 转 GET 试一次
    const q = extractQuestion($request && $request.body);
    const sseBody = buildQianwenSSE("Siri 303转GET 回包成功！你问的是：" + q, "链路测试");
    $persistentStore.write(sseBody, "SiriLLM_Siri_SSE");
    finish({
      response: {
        status: 303,
        headers: {
          "Location": "https://prod-yabuli.qianwen.com/v1/sessions/siri-llm-deliver",
          "Cache-Control": "no-store",
        },
        body: "",
      },
    });
  }
} catch (e) {
  finish({
    response: {
      status: 500,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
      body: "TopError: " + String(e),
    },
  });
}
