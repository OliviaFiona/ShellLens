import { Sparkles } from "lucide-react";
import { motion } from "motion/react";

export default function AnalyzingView() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 space-y-8">
      <div className="relative">
        <div className="w-24 h-24 rounded-full border-4 border-primary/10 border-t-primary animate-spin" />
        <div className="absolute inset-0 flex items-center justify-center text-primary">
          <Sparkles size={32} className="animate-pulse" />
        </div>
      </div>
      <div className="text-center space-y-2">
        <h3 className="text-2xl font-bold text-slate-900">AI 正在深度分析中</h3>
        <p className="text-muted-foreground">正在识别视觉布局、评估文案逻辑并挖掘转化痛点...</p>
      </div>
      <div className="w-full max-w-xs bg-slate-100 h-1.5 rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: "100%" }}
          transition={{ duration: 15, ease: "linear" }}
          className="h-full bg-primary"
        />
      </div>
    </div>
  );
}
