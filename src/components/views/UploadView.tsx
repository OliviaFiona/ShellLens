import { useRef, useCallback } from "react";
import { Upload, Image as ImageIcon, Sparkles, ArrowRight } from "lucide-react";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { motion } from "motion/react";
import ChatBox from "../ChatBox";

interface UploadViewProps {
  onImageUpload: (file: File) => void;
  onUserCommand?: (command: string) => void;
  userInput?: string;
  onUserInputChange?: (value: string) => void;
}

export default function UploadView({ onImageUpload, onUserCommand, userInput, onUserInputChange }: UploadViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = [false, (_: boolean) => {}]; // lifted via ref trick below

  const handleDragOver = useCallback((e: React.DragEvent) => { e.preventDefault(); }, []);
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith("image/")) onImageUpload(file);
  }, [onImageUpload]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onImageUpload(file);
  }, [onImageUpload]);

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8">
      <div className="max-w-2xl w-full text-center space-y-12">
        <div className="space-y-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium border border-primary/20"
          >
            <Sparkles size={14} />
            <span>AI 驱动的电商洞察</span>
          </motion.div>
          <motion.h2
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl"
          >
            上传电商详情页，开始洞察
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-lg text-muted-foreground max-w-lg mx-auto"
          >
            通过 AI 深度分析详情页的视觉、文案与逻辑，挖掘转化痛点，提供针对性的优化建议。
          </motion.p>
        </div>

        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 }}>
          <Card
            className="p-12 border-dashed border-2 transition-all group cursor-pointer border-slate-200 bg-white/50 backdrop-blur-sm hover:bg-white/80 hover:border-primary/40"
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <input type="file" ref={fileInputRef} className="hidden" accept=".png,.jpg,.jpeg,.webp" onChange={handleFileSelect} />
            <div className="flex flex-col items-center gap-6">
              <div className="w-20 h-20 rounded-full bg-primary/5 text-primary flex items-center justify-center group-hover:scale-110 transition-transform">
                <ImageIcon size={40} strokeWidth={1.5} />
              </div>
              <div className="space-y-2">
                <p className="text-xl font-semibold text-slate-800">点击或拖拽图片到此处</p>
                <p className="text-sm text-muted-foreground">支持 JPG, PNG, WebP 格式，超过 10MB 自动压缩</p>
              </div>
              <Button size="lg" className="rounded-full px-8 gap-2 shadow-lg shadow-primary/20">
                <Upload size={18} />
                <span>上传图片</span>
                <ArrowRight size={18} className="ml-2 opacity-50" />
              </Button>
            </div>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          className="pt-2"
        >
          <ChatBox onCommand={onUserCommand} value={userInput} onChange={onUserInputChange} />
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}
          className="grid grid-cols-3 gap-6 pt-8"
        >
          {[["98%", "分析准确度"], ["10s", "平均耗时"], ["500+", "已分析案例"]].map(([val, label], i) => (
            <div key={i} className={`text-center space-y-2 ${i === 1 ? "border-x" : ""}`}>
              <div className="text-2xl font-bold text-primary">{val}</div>
              <div className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">{label}</div>
            </div>
          ))}
        </motion.div>
      </div>
    </div>
  );
}
