import { useState } from "react";
import { X, GitCompare } from "lucide-react";
import { Button } from "./ui/button";
import { Checkbox } from "./ui/checkbox";
import { ScrollArea } from "./ui/scroll-area";
import { type HistoryRecord } from "../lib/storage";

interface ComparisonDrawerProps {
  open: boolean;
  onClose: () => void;
  currentRecordId: string;
  history: HistoryRecord[];
  onCompare: (selectedIds: string[]) => void;
}

export default function ComparisonDrawer({ open, onClose, currentRecordId, history, onCompare }: ComparisonDrawerProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const MAX_SELECTION = 3;

  const availableRecords = history.filter(h => h.id !== currentRecordId && h.type !== "comparison");

  const handleToggle = (id: string) => {
    setSelected(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleCompare = () => {
    if (selected.length > 0) {
      onCompare(selected);
      setSelected([]);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="ml-auto w-[400px] bg-white shadow-2xl flex flex-col relative">
        <div className="p-6 border-b flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold">选择对比对象</h3>
            <p className="text-sm text-muted-foreground">最多选择 {MAX_SELECTION} 条记录</p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X size={20} />
          </Button>
        </div>

        <ScrollArea className="flex-1">
          <div className="p-4 space-y-2">
            {availableRecords.map(record => {
              const isSelected = selected.includes(record.id);
              const isDisabled = !isSelected && selected.length >= MAX_SELECTION;

              return (
                <div
                  key={record.id}
                  className={`p-4 border rounded-lg flex items-start gap-3 transition-colors ${
                    isSelected ? "border-primary bg-primary/5" : "border-slate-200 hover:border-slate-300"
                  } ${isDisabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
                  onClick={() => !isDisabled && handleToggle(record.id)}
                >
                  <Checkbox checked={isSelected} disabled={isDisabled} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-medium text-sm truncate">{record.name}</p>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {new Date(record.date).toLocaleDateString()}
                    </p>
                  </div>
                  {record.thumbnail && (
                    <img src={record.thumbnail} alt="" className="w-12 h-12 rounded object-cover" />
                  )}
                </div>
              );
            })}
          </div>
        </ScrollArea>

        <div className="p-4 border-t">
          <Button
            className="w-full gap-2"
            disabled={selected.length === 0}
            onClick={handleCompare}
          >
            <GitCompare size={16} />
            开始对比 ({selected.length})
          </Button>
        </div>
      </div>
    </div>
  );
}
