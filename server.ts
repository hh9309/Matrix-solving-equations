import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Basic Middleware
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true }));

  // Request logger for all API calls
  app.use((req, res, next) => {
    if (req.path.startsWith("/api")) {
      console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    }
    next();
  });

  // --- API ROUTES ---

  // Health Check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // AI Assistant Route
  app.post("/api/ai/analyze", async (req, res) => {
    console.log(`[AI] Processing request. Model: ${req.body.model}`);
    
    // Set JSON content type explicitly early to help debug if it fails later
    res.setHeader("Content-Type", "application/json");

    try {
      const { message, context, apiKey, model: selectedModel } = req.body;
      
      if (!apiKey || apiKey.trim() === "") {
        console.warn("[AI] No API Key provided.");
        return res.status(400).json({ 
          error: "请提供有效的 API Key。本平台不保存您的 Key。" 
        });
      }

      const systemPrompt = `你是“矩阵求解线性方程组实验平台”的 AI 数学助手。
用户当前正在研究一个线性方程组或矩阵。上下文：${JSON.stringify(context || {})}
你的任务是：
1. 解释高斯消元步骤（使用 KaTeX 公式）。
2. 展示对应的初等矩阵 $E$。
3. 解释数学概念并在发现错误时给出引导。
4. 使用 Markdown + KaTeX ($..$ 或 $$..$$)。`;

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
          return res.status(response.status).json({ error: `DeepSeek 接口返回错误 (${response.status}): ${errorText.substring(0, 100)}` });
        }

        const data = (await response.json()) as any;
        return res.json({ text: data.choices[0].message.content });
      } else {
        // Default to Gemini (using the more stable 2.0 Flash model)
        console.log("[AI] Sending to Gemini...");
        const ai = new GoogleGenAI({
          apiKey: apiKey.trim(),
          httpOptions: { headers: { "User-Agent": "aistudio-build" } }
        });

        // Use more stable production-ready identifiers
        const modelName = "gemini-2.0-flash";
        try {
          const result = await ai.models.generateContent({
            model: modelName,
            contents: message,
            config: { systemInstruction: systemPrompt },
          });

          if (!result.text) {
            throw new Error("模型返回了空文本，请检查 API 权限。");
          }

          return res.json({ text: result.text });
        } catch (sdkError: any) {
          console.error("[AI] Gemini API Error:", sdkError);
          
          // Specifically handle Quota/Rate Limit errors (429)
          if (sdkError.message?.includes("quota") || sdkError.message?.includes("429")) {
            return res.status(429).json({ 
              error: "您的 API Key 已达到 Gemini 免费额度上限 (Quota Exceeded)。请稍后再试，或前往 Google AI Studio 检查您的配额状态。" 
            });
          }

          // Fallback to pro if flash somehow fails, though usually flash is more available
          const fallbackModel = "gemini-1.5-flash";
          try {
            const fallback = await ai.models.generateContent({
              model: fallbackModel,
              contents: message,
              config: { systemInstruction: systemPrompt },
            });
            return res.json({ text: fallback.text });
          } catch (fbError: any) {
            throw sdkError; // Throw original error if fallback also fails
          }
        }
      }
    } catch (error: any) {
      console.error("[AI] Route error:", error);
      res.status(500).json({ error: error.message || "内部服务器错误" });
    }
  });

  // Explicitly handle all other /api routes as 404 to block index.html capture
  app.all("/api/*", (req, res) => {
    console.warn(`[API] 404 Not Found: ${req.method} ${req.path}`);
    res.status(404).json({ error: `未找到该 API 路由: ${req.method} ${req.path}` });
  });

  // --- STATIC ASSETS & SPA HANDLERS ---

  if (process.env.NODE_ENV !== "production") {
    console.log("[Server] Starting in development mode...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("[Server] Starting in production mode...");
    // In bundled output dist/server.cjs, dist folder is sibling
    const distPath = path.resolve(process.cwd(), "dist");
    console.log(`[Server] Serving static files from: ${distPath}`);
    
    app.use(express.static(distPath, { index: false }));
    
    app.get("*", (req, res, next) => {
      // Avoid capturing API requests that leaked through (though app.all above should catch them)
      if (req.path.startsWith("/api")) return next();
      
      const indexPath = path.join(distPath, "index.html");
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

