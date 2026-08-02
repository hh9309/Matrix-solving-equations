var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_express = __toESM(require("express"), 1);
var import_path = __toESM(require("path"), 1);
var import_vite = require("vite");
var import_genai = require("@google/genai");
var import_dotenv = __toESM(require("dotenv"), 1);
import_dotenv.default.config();
async function startServer() {
  const app = (0, import_express.default)();
  const PORT = 3e3;
  app.use(import_express.default.json({ limit: "1mb" }));
  app.use(import_express.default.urlencoded({ extended: true }));
  app.use((req, res, next) => {
    if (req.path.startsWith("/api")) {
      console.log(`[${(/* @__PURE__ */ new Date()).toISOString()}] ${req.method} ${req.path}`);
    }
    next();
  });
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: (/* @__PURE__ */ new Date()).toISOString() });
  });
  app.post("/api/ai/analyze", async (req, res) => {
    console.log(`[AI] Processing request. Model: ${req.body.model}`);
    res.setHeader("Content-Type", "application/json");
    try {
      const { message, context, apiKey, model: selectedModel } = req.body;
      if (!apiKey || apiKey.trim() === "") {
        console.warn("[AI] No API Key provided.");
        return res.status(400).json({
          error: "\u8BF7\u63D0\u4F9B\u6709\u6548\u7684 API Key\u3002\u672C\u5E73\u53F0\u4E0D\u4FDD\u5B58\u60A8\u7684 Key\u3002"
        });
      }
      const systemPrompt = `\u4F60\u662F\u201C\u77E9\u9635\u6C42\u89E3\u7EBF\u6027\u65B9\u7A0B\u7EC4\u5B9E\u9A8C\u5E73\u53F0\u201D\u7684 AI \u6570\u5B66\u52A9\u624B\u3002
\u7528\u6237\u5F53\u524D\u6B63\u5728\u7814\u7A76\u4E00\u4E2A\u7EBF\u6027\u65B9\u7A0B\u7EC4\u6216\u77E9\u9635\u3002\u4E0A\u4E0B\u6587\uFF1A${JSON.stringify(context || {})}
\u4F60\u7684\u4EFB\u52A1\u662F\uFF1A
1. \u89E3\u91CA\u9AD8\u65AF\u6D88\u5143\u6B65\u9AA4\uFF08\u4F7F\u7528 KaTeX \u516C\u5F0F\uFF09\u3002
2. \u5C55\u793A\u5BF9\u5E94\u7684\u521D\u7B49\u77E9\u9635 $E$\u3002
3. \u89E3\u91CA\u6570\u5B66\u6982\u5FF5\u5E76\u5728\u53D1\u73B0\u9519\u8BEF\u65F6\u7ED9\u51FA\u5F15\u5BFC\u3002
4. \u4F7F\u7528 Markdown + KaTeX ($..$ \u6216 $$..$$)\u3002`;
      if (selectedModel === "deepseek") {
        console.log("[AI] Sending to DeepSeek...");
        const response = await fetch("https://api.deepseek.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${apiKey.trim()}`
          },
          body: JSON.stringify({
            model: "deepseek-v4-pro",
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: message }
            ]
          })
        });
        if (!response.ok) {
          const errorText = await response.text();
          console.error(`[DeepSeek] API Error (${response.status}):`, errorText);
          return res.status(response.status).json({ error: `DeepSeek \u63A5\u53E3\u8FD4\u56DE\u9519\u8BEF (${response.status}): ${errorText.substring(0, 100)}` });
        }
        const data = await response.json();
        return res.json({ text: data.choices[0].message.content });
      } else {
        console.log("[AI] Sending to Gemini...");
        const ai = new import_genai.GoogleGenAI({
          apiKey: apiKey.trim(),
          httpOptions: { headers: { "User-Agent": "aistudio-build" } }
        });
        const modelName = "gemini-2.0-flash";
        try {
          const result = await ai.models.generateContent({
            model: modelName,
            contents: message,
            config: { systemInstruction: systemPrompt }
          });
          if (!result.text) {
            throw new Error("\u6A21\u578B\u8FD4\u56DE\u4E86\u7A7A\u6587\u672C\uFF0C\u8BF7\u68C0\u67E5 API \u6743\u9650\u3002");
          }
          return res.json({ text: result.text });
        } catch (sdkError) {
          console.error("[AI] Gemini API Error:", sdkError);
          if (sdkError.message?.includes("quota") || sdkError.message?.includes("429")) {
            return res.status(429).json({
              error: "\u60A8\u7684 API Key \u5DF2\u8FBE\u5230 Gemini \u514D\u8D39\u989D\u5EA6\u4E0A\u9650 (Quota Exceeded)\u3002\u8BF7\u7A0D\u540E\u518D\u8BD5\uFF0C\u6216\u524D\u5F80 Google AI Studio \u68C0\u67E5\u60A8\u7684\u914D\u989D\u72B6\u6001\u3002"
            });
          }
          const fallbackModel = "gemini-1.5-flash";
          try {
            const fallback = await ai.models.generateContent({
              model: fallbackModel,
              contents: message,
              config: { systemInstruction: systemPrompt }
            });
            return res.json({ text: fallback.text });
          } catch (fbError) {
            throw sdkError;
          }
        }
      }
    } catch (error) {
      console.error("[AI] Route error:", error);
      res.status(500).json({ error: error.message || "\u5185\u90E8\u670D\u52A1\u5668\u9519\u8BEF" });
    }
  });
  app.all("/api/*", (req, res) => {
    console.warn(`[API] 404 Not Found: ${req.method} ${req.path}`);
    res.status(404).json({ error: `\u672A\u627E\u5230\u8BE5 API \u8DEF\u7531: ${req.method} ${req.path}` });
  });
  if (process.env.NODE_ENV !== "production") {
    console.log("[Server] Starting in development mode...");
    const vite = await (0, import_vite.createServer)({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    console.log("[Server] Starting in production mode...");
    const distPath = import_path.default.resolve(process.cwd(), "dist");
    console.log(`[Server] Serving static files from: ${distPath}`);
    app.use(import_express.default.static(distPath, { index: false }));
    app.get("*", (req, res, next) => {
      if (req.path.startsWith("/api")) return next();
      const indexPath = import_path.default.join(distPath, "index.html");
      res.sendFile(indexPath, (err) => {
        if (err) {
          console.error(`[Server] Error sending index.html: ${err.message}`);
          res.status(500).send("Index.html not found");
        }
      });
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Server] Listening on http://0.0.0.0:${PORT}`);
  });
}
startServer().catch((err) => {
  console.error("[Server] Startup CRITICAL ERROR:", err);
  process.exit(1);
});
//# sourceMappingURL=server.cjs.map
