import { useState, useRef, useEffect } from "react";
import { Send, Bot, User, Sparkles, Loader2, RotateCcw, Settings, X, Check } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";
import { cn } from "../lib/utils";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface Props {
  context: any;
}

export default function AIChat({ context }: Props) {
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: "您好！我是您的 AI 数学助手。我已经分析了当前的矩阵状态。您可以问我关于求解步骤的解释、相关数学概念，或者让我诊断当前的计算情况。" }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [tempApiKey, setTempApiKey] = useState("");
  const [model, setModel] = useState<"gemini" | "deepseek">("gemini");
  const [isConfigured, setIsConfigured] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const handleActivate = () => {
    if (!tempApiKey.trim()) return;
    setApiKey(tempApiKey.trim());
    setIsConfigured(true);
    setShowSettings(false);
    setMessages(prev => [...prev, { 
      role: "assistant", 
      content: `✅ **AI 引擎已激活！**\n\n您已配置了 ${model === "gemini" ? "Gemini 2.0 Flash" : "DeepSeek-V4-Pro"} 模型。现在您可以开始针对当前的矩阵求解过程向我提问了。` 
    }]);
  };

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    if (!isConfigured || !apiKey) {
      setMessages(prev => [...prev, { role: "assistant", content: "⚠️ 请先点击右上角设置按钮，手动输入 API Key 并确认配置以激活 AI 终端。" }]);
      setShowSettings(true);
      return;
    }

    const userMsgText = input.trim();
    setInput("");
    setMessages(prev => [...prev, { role: "user", content: userMsgText }]);
    setLoading(true);

    try {
      const systemPrompt = `你是“矩阵求解线性方程组实验平台”的 AI 数学助手。
用户当前正在研究一个线性方程组或矩阵。上下文：${JSON.stringify(context || {})}
你的任务是：
1. 解释高斯消元步骤（使用 KaTeX 公式）。
2. 展示对应的初等矩阵 $E$。
3. 解释数学概念并在发现错误时给出引导。
4. 使用 Markdown + KaTeX ($..$ 或 $$..$$)。`;

      let aiResponseTextResult = "";

      if (model === "deepseek") {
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
              { role: "user", content: userMsgText }
            ]
          })
        });

        if (!response.ok) {
          const errText = await response.text();
          throw new Error(`DeepSeek API 错误 (${response.status}): ${errText.substring(0, 100)}`);
        }
        const data = await response.json();
        aiResponseTextResult = data.choices[0].message.content;
      } else {
        // Direct Client-Side Gemini Call
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey.trim()}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: userMsgText }] }],
            systemInstruction: { parts: [{ text: systemPrompt }] }
          })
        });

        if (!response.ok) {
          const err = await response.json();
          throw new Error(`Gemini API 错误: ${err.error?.message || response.statusText}`);
        }
        const data = await response.json();
        if (data.candidates && data.candidates[0]?.content?.parts?.[0]?.text) {
          aiResponseTextResult = data.candidates[0].content.parts[0].text;
        } else {
          throw new Error("Gemini 未能生成有效回复，请检查配额或网络。");
        }
      }

      setMessages(prev => [...prev, { role: "assistant", content: aiResponseTextResult }]);
    } catch (error: any) {
      console.error("AI Client Call Error:", error);
      setMessages(prev => [...prev, { 
        role: "assistant", 
        content: `❌ **调用失败**\n\n原因：${error.message}\n\n**提示：** GitHub Pages 等静态环境需要直接调用 API。请确保您的 API Key 有效，且网络环境允许连接到 API 服务器。` 
      }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white border-l border-slate-200 relative">
      <div className="bg-slate-50 p-4 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]"></div>
          <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">AI 认知辅助终端</h3>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setMessages([messages[0]])}
            className="text-slate-300 hover:text-slate-500 transition-colors"
            title="清空聊天"
          >
            <RotateCcw size={14} />
          </button>
          <button 
            onClick={() => setShowSettings(!showSettings)}
            className={cn("text-slate-300 hover:text-slate-500 transition-colors", showSettings && "text-blue-500")}
            title="模型设置"
          >
            <Settings size={14} />
          </button>
        </div>
      </div>

      {/* Settings Panel */}
      {showSettings && (
        <div className="absolute top-[49px] left-0 w-full max-h-[calc(100%-49px)] bg-white border-b border-slate-200 z-50 p-4 shadow-lg animate-in slide-in-from-top duration-200 overflow-y-auto custom-scrollbar">
           <div className="flex items-center justify-between mb-4">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">配置中心</span>
              <button onClick={() => setShowSettings(false)} className="text-slate-400 hover:text-slate-600">
                <X size={14} />
              </button>
           </div>

           <div className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-semibold text-slate-500">第一步：手动输入 API Key</label>
                  {isConfigured && <span className="text-[9px] text-green-500 flex items-center gap-0.5"><Check size={8} /> 已激活</span>}
                </div>
                <input 
                  type="password"
                  value={tempApiKey}
                  onChange={(e) => {
                    setTempApiKey(e.target.value);
                    setIsConfigured(false);
                  }}
                  placeholder="手动输入 Key (部署后自行输入)"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-[10px] outline-none focus:ring-1 focus:ring-blue-400 font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold text-slate-500">第二步：选择大模型</label>
                <div className="grid grid-cols-2 gap-2">
                  <button 
                    disabled={!tempApiKey.trim()}
                    onClick={() => {
                      setModel("gemini");
                      setIsConfigured(false);
                    }}
                    className={cn(
                      "flex flex-col items-center gap-1 p-2.5 rounded-lg border text-[10px] transition-all",
                      !tempApiKey.trim() ? "opacity-30 cursor-not-allowed grayscale" : (model === "gemini" ? "bg-blue-50 border-blue-200 text-blue-600 ring-1 ring-blue-100" : "bg-white border-slate-100 hover:border-slate-300")
                    )}
                  >
                    <span className="font-bold">Gemini 2.0 Flash</span>
                  </button>
                  <button 
                    disabled={!tempApiKey.trim()}
                    onClick={() => {
                      setModel("deepseek");
                      setIsConfigured(false);
                    }}
                    className={cn(
                      "flex flex-col items-center gap-1 p-2.5 rounded-lg border text-[10px] transition-all",
                      !tempApiKey.trim() ? "opacity-30 cursor-not-allowed grayscale" : (model === "deepseek" ? "bg-slate-800 border-slate-700 text-white ring-1 ring-slate-600" : "bg-white border-slate-100 hover:border-slate-300")
                    )}
                  >
                    <span className="font-bold">DeepSeek-V4-Pro</span>
                  </button>
                </div>
              </div>

                <div className="flex gap-2 pt-2">
                  <button 
                    onClick={() => {
                      setApiKey("");
                      setTempApiKey("");
                      setIsConfigured(false);
                    }}
                    className="flex-1 py-2 bg-slate-100 text-slate-600 rounded-lg text-[10px] font-bold hover:bg-slate-200 transition-all"
                  >
                    清除配置
                  </button>
                  <button 
                    onClick={handleActivate}
                    disabled={!tempApiKey.trim()}
                    className={cn(
                      "flex-[2] py-2 rounded-lg text-[10px] font-bold transition-all shadow-sm flex items-center justify-center gap-2",
                      tempApiKey.trim() ? "bg-blue-600 text-white hover:bg-blue-700 active:scale-95" : "bg-slate-100 text-slate-400 cursor-not-allowed"
                    )}
                  >
                    <Sparkles size={12} />
                    确认并激活 AI 终端
                  </button>
                </div>
              <p className="text-[9px] text-slate-400 text-center leading-relaxed italic">
                * 您的 API Key 仅在浏览器本地使用，不会持久保存在服务器
              </p>
           </div>
        </div>
      )}

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
        {messages.map((msg, i) => (
          <div 
            key={i} 
            className={cn(
              "flex gap-3",
              msg.role === "user" ? "flex-row-reverse" : ""
            )}
          >
            <div className={cn(
              "w-8 h-8 rounded-full flex items-center justify-center shrink-0 border",
              msg.role === "assistant" ? "bg-blue-50 border-blue-100 text-blue-600" : "bg-slate-800 border-slate-700 text-white"
            )}>
              {msg.role === "assistant" ? <Bot size={16} /> : <User size={16} />}
            </div>
            
            <div className={cn(
              "max-w-[90%] rounded-2xl p-4 text-[11px] leading-relaxed",
              msg.role === "assistant" ? "bg-slate-50 text-slate-700 border border-slate-100" : "bg-blue-600 text-white shadow-sm"
            )}>
              <div className="prose prose-xs max-w-none prose-slate chat-markdown">
                <ReactMarkdown
                  remarkPlugins={[remarkMath]}
                  rehypePlugins={[rehypeKatex]}
                >
                  {msg.content}
                </ReactMarkdown>
              </div>
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex gap-3">
             <div className="w-8 h-8 rounded-full bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center animate-pulse">
                <Bot size={16} />
             </div>
             <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
                <Loader2 size={16} className="animate-spin text-blue-600" />
             </div>
          </div>
        )}
      </div>

      <div className="p-4 bg-slate-50/50 border-t border-slate-100">
        <form 
          onSubmit={(e) => { e.preventDefault(); handleSend(); }}
          className="relative"
        >
          <input 
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
            placeholder="询问矩阵性质、消元原理..."
            className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2 text-[11px] focus:ring-1 focus:ring-blue-400 outline-none transition-all pr-12 shadow-sm"
          />
          <button 
            type="submit"
            disabled={!input.trim() || loading}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-slate-800 text-white rounded-lg hover:bg-slate-700 disabled:opacity-30 transition-all"
          >
            <Send size={14} />
          </button>
        </form>
      </div>
    </div>
  );
}
