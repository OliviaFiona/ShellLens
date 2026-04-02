import { useState, useEffect, useRef } from "react";
import { Send, Command } from "lucide-react";
import { cn } from "@/lib/utils";

const SUGGESTIONS = [
  "分析详情页卖点",
  "评估视觉排版",
  "优化价格策略文案",
  "检查信任背书模块",
  "提升转化引导建议",
  "分析竞品差异化",
  "检查移动端适配建议",
  "诊断首屏跳出率原因",
  "优化SKU选择逻辑",
  "增强评价模块说服力",
];

interface ChatBoxProps {
  value?: string;
  onChange?: (value: string) => void;
  onCommand?: (command: string) => void;
  className?: string;
}

export default function ChatBox({ value, onChange, onCommand, className }: ChatBoxProps) {
  const [internalInput, setInternalInput] = useState("");
  const [suggestion, setSuggestion] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const input = value !== undefined ? value : internalInput;
  const setInput = (v: string) => {
    if (onChange) onChange(v);
    else setInternalInput(v);
  };

  useEffect(() => {
    if (input.trim()) {
      const match = SUGGESTIONS.find((s) => s.toLowerCase().startsWith(input.toLowerCase()));
      setSuggestion(match || "");
    } else {
      setSuggestion("");
    }
  }, [input]);

  const handleSubmit = () => {
    if (!input.trim() || !onCommand) return;
    onCommand(input.trim());
    // 不清空输入框，文字保留
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Tab" && suggestion) {
      e.preventDefault();
      setInput(suggestion);
    } else if (e.key === "Enter" && input.trim()) {
      handleSubmit();
    }
  };

  const ghostText =
    suggestion && suggestion.toLowerCase().startsWith(input.toLowerCase())
      ? suggestion.slice(input.length)
      : "";

  return (
    <div className={cn("relative w-full max-w-xl mx-auto", className)}>
      <div className="relative group">
        <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-primary transition-colors z-10">
          <Command size={18} />
        </div>

        <div className="relative flex items-center">
          <div
            className="absolute inset-0 pl-12 pr-12 py-4 text-slate-300 pointer-events-none flex items-center whitespace-pre"
            aria-hidden="true"
          >
            <span className="opacity-0">{input}</span>
            <span>{ghostText}</span>
            {ghostText && (
              <span className="ml-2 text-[10px] bg-slate-100 text-slate-400 px-1.5 py-0.5 rounded border border-slate-200 animate-pulse">
                按 Tab 采纳
              </span>
            )}
          </div>

          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="输入指令 (例如: 分析卖点...)"
            className="w-full pl-12 pr-12 py-4 bg-white border-2 border-slate-200 rounded-2xl shadow-sm focus:border-primary focus:ring-4 focus:ring-primary/5 outline-none transition-all text-slate-700 placeholder:text-slate-400 relative z-0 bg-transparent"
          />
        </div>

        <button
          onClick={handleSubmit}
          disabled={!input.trim()}
          className="absolute inset-y-2 right-2 px-4 bg-slate-900 text-white rounded-xl hover:bg-slate-800 disabled:opacity-30 disabled:hover:bg-slate-900 transition-all flex items-center justify-center gap-2 z-10"
        >
          <Send size={16} />
        </button>
      </div>
    </div>
  );
}
