import { useRef, useCallback } from "react";
import { Upload, X, FileText, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { ScrollArea } from "../ui/scroll-area";
import { motion } from "motion/react";

interface PreviewViewProps {
  selectedImage: File;
  previewUrl: string;
  isAnalyzing: boolean;
  analysisFailed: boolean;
  userInput: string;
  onUserInputChange: (value: string) => void;
  onReset: () => void;
  onReupload: (file: File) => void;
  onStartAnalysis: () => void;
}

const formatFileSize = (bytes: number) => {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
};

export default function PreviewView({
  selectedImage, previewUrl, isAnalyzing, analysisFailed, userInput, onUserInputChange, onReset, onReupload, onStartAnalysis,
}: PreviewViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onReupload(file);
  }, [onReupload]);

  return (
    <motion.div
      key="preview-view"
      initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
      className="flex-1 flex flex-col overflow-hidden"
    >
      <div className="p-6 border-b bg-white flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={onReset} className="rounded-full">
            <X size={20} />
          </Button>
          <div>
            <h3 className="font-semibold text-lg">图片预览</h3>
            <p className="text-sm text-muted-foreground">确认图片内容，准备开始分析</p>
          </div>
        </div>
        <Button variant="outline" onClick={() => fileInputRef.current?.click()} className="gap-2">
          <Upload size={16} />
          重新上传
        </Button>
        <input type="file" ref={fileInputRef} className="hidden" accept=".png,.jpg,.jpeg,.webp" onChange={handleFileSelect} />
      </div>

      <div className="flex-1 flex overflow-hidden pb-28">
        <div className="w-80 border-r bg-white p-8 space-y-8 overflow-y-auto">
          <div className="space-y-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">文件信息</h4>
            <Card className="p-4 bg-slate-50/50 border-none shadow-none space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
                  <FileText size={20} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate" title={selectedImage.name}>{selectedImage.name}</p>
                  <p className="text-xs text-muted-foreground">{formatFileSize(selectedImage.size)}</p>
                </div>
              </div>
              {analysisFailed ? (
                <div className="flex items-center gap-2 text-xs text-red-500 font-medium">
                  <AlertCircle size={14} />
                  分析失败，请重试
                </div>
              ) : (
                <div className="flex items-center gap-2 text-xs text-green-600 font-medium">
                  <CheckCircle2 size={14} />
                  文件已就绪
                </div>
              )}
            </Card>
          </div>
          <div className="space-y-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">分析说明</h4>
            <ul className="space-y-3">
              {["AI 将识别页面中的核心卖点", "分析视觉布局与用户注意力流", "评估文案的说服力与逻辑", "提供可落地的优化建议"].map((text, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-slate-600">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary/30 mt-1.5 shrink-0" />
                  {text}
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">用户关切（可编辑）</h4>
            <textarea
              value={userInput}
              onChange={(e) => onUserInputChange(e.target.value)}
              placeholder="例如：请重点分析促销策略是否激进、证书背书是否足够"
              className="w-full min-h-24 resize-y rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
            />
            <p className="text-xs text-slate-500">
              为空时将按默认模板分析；填写后将按你的关切生成个性化洞察。
            </p>
          </div>
        </div>

        <div className="flex-1 bg-slate-100/50 p-8 flex flex-col min-h-0">
          <div className="flex-1 relative rounded-2xl overflow-hidden border shadow-2xl bg-white">
            <ScrollArea className="h-full w-full">
              <div className="p-4 flex justify-center">
                <img src={previewUrl} alt="Preview" className="max-w-full h-auto rounded-lg shadow-sm" referrerPolicy="no-referrer" />
              </div>
            </ScrollArea>
          </div>
        </div>
      </div>

      <div className="fixed bottom-0 left-0 xl:left-[240px] right-0 z-[999] flex justify-center pointer-events-none px-4 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <Button
          size="lg"
          disabled={isAnalyzing}
          onClick={onStartAnalysis}
          className="pointer-events-auto h-14 min-w-[min(100%,20rem)] max-w-md shrink-0 rounded-full px-10 text-lg font-semibold bg-slate-900/95 shadow-[0_8px_30px_rgba(0,0,0,0.18)] backdrop-blur-md border border-white/10 hover:bg-slate-800/95 hover:shadow-[0_10px_36px_rgba(0,0,0,0.22)] disabled:opacity-60"
        >
          {isAnalyzing ? (
            <><Loader2 size={20} className="animate-spin mr-2" />分析中...</>
          ) : analysisFailed ? (
            <><AlertCircle size={20} className="mr-2" />重新分析</>
          ) : "开始分析"}
        </Button>
      </div>
    </motion.div>
  );
}
