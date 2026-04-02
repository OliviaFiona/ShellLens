import { useState } from "react";
import { ArrowLeft, GitCompare } from "lucide-react";
import { Button } from "./ui/button";
import { ScrollArea } from "./ui/scroll-area";
import { Badge } from "./ui/badge";
import { Checkbox } from "./ui/checkbox";
import { type HistoryRecord } from "../lib/storage";
import { motion, AnimatePresence } from "motion/react";

interface HistoryListViewProps {
  history: HistoryRecord[];
  onBack: () => void;
  onCompare: (selectedIds: string[]) => void;
}

export default function HistoryListView({ history, onBack, onCompare }: HistoryListViewProps) {
  const [compareMode, setCompareMode] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const MAX_SELECTION = 4;

  const analysisRecords = history.filter(h => h.type !== "comparison");

  const handleToggle = (id: string) => {
    setSelected(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleStartCompare = () => {
    if (selected.length >= 2) {
      onCompare(selected);
      setSelected([]);
      setCompareMode(false);
    }
  };

  const handleCancel = () => {
    setSelected([]);
    setCompareMode(false);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <div className="p-6 border-b bg-white flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={onBack} className="rounded-full">
            <ArrowLeft size={20} />
          </Button>
          <div>
            <h3 className="font-bold text-xl">历史记录</h3>
            <p className="text-sm text-muted-foreground">共 {analysisRecords.length} 条分析记录</p>
          </div>
        </div>
        <span title="功能正在建设中" className="cursor-not-allowed">
          <Button variant="outline" className="gap-2 pointer-events-none opacity-50" disabled>
            <GitCompare size={16} />
            对比模式
          </Button>
        </span>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-8 grid grid-cols-3 gap-6 pb-32">
          {analysisRecords.map(record => {
            const isSelected = selected.includes(record.id);
            const isDisabled = !isSelected && selected.length >= MAX_SELECTION;

            return (
              <div
                key={record.id}
                className={`relative rounded-xl border overflow-hidden transition-all ${
                  isSelected ? "ring-2 ring-primary border-primary" : "border-slate-200 hover:border-slate-300"
                } ${isDisabled ? "opacity-50" : ""}`}
                onClick={() => compareMode && !isDisabled && handleToggle(record.id)}
              >
                {compareMode && (
                  <div className="absolute top-3 left-3 z-10">
                    <Checkbox checked={isSelected} disabled={isDisabled} />
                  </div>
                )}
                <div className="aspect-video bg-slate-100 overflow-hidden">
                  {record.thumbnail && (
                    <img src={record.thumbnail} alt="" className="w-full h-full object-cover" />
                  )}
                </div>
                <div className="p-4 space-y-2">
                  <div className="font-medium text-sm truncate">{record.name}</div>
                  <div className="flex items-center justify-between">
                    <Badge variant="secondary" className="text-xs">{record.platform}</Badge>
                    <span className="text-xs text-muted-foreground">
                      {new Date(record.date).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </ScrollArea>

      <AnimatePresence>
        {compareMode && selected.length > 0 && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-0 left-[240px] right-0 p-6 bg-white border-t shadow-2xl"
          >
            <div className="max-w-4xl mx-auto flex items-center justify-between">
              <div className="text-sm">
                已选择 <span className="font-bold text-primary">{selected.length}</span> 条记录
                {selected.length < 2 && <span className="text-muted-foreground ml-2">（至少选择2条）</span>}
              </div>
              <div className="flex gap-3">
                <Button variant="outline" onClick={handleCancel}>取消</Button>
                <Button
                  disabled={selected.length < 2}
                  onClick={handleStartCompare}
                  className="gap-2"
                >
                  <GitCompare size={16} />
                  开始对比
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
