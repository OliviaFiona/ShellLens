import { useState } from "react";
import { Plus, ShoppingBag, Calendar, Trash2, GitCompare, X, ImageIcon, Loader2, LogOut, Pencil, Check } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "./ui/button";
import { ScrollArea } from "./ui/scroll-area";
import { Badge } from "./ui/badge";
import { Separator } from "./ui/separator";
import { type HistoryRecord } from "../lib/storage";
import { clearAuth } from "../lib/auth";
import { cn } from "../lib/utils";
import { motion, AnimatePresence } from "motion/react";

interface SidebarProps {
  onNewAnalysis: () => void;
  history: HistoryRecord[];
  sharedHistory: HistoryRecord[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onShowHistoryList: () => void;
  isAnalyzing?: boolean;
}

const formatDate = (dateStr: string) => {
  const d = new Date(dateStr);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

function SidebarContent({
  onNewAnalysis, history, sharedHistory, selectedId, onSelect, onDelete, onRename, onClose, isAnalyzing,
}: SidebarProps & { onClose?: () => void }) {
  const navigate = useNavigate();
  const [tab, setTab] = useState<"mine" | "shared">("mine");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  const handleLogout = () => {
    clearAuth();
    navigate("/auth");
  };

  const currentHistory = tab === "mine" ? history : sharedHistory;

  return (
    <div className="w-[260px] h-full flex flex-col bg-slate-50/50">
      <div className="p-5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img src="./logo.svg" alt="ShellLens" className="w-6 h-6 rounded-md" />
          <h1 className="font-bold text-base tracking-tight">电商详情页洞察</h1>
        </div>
        {onClose && (
          <button onClick={onClose} className="p-1 rounded-md hover:bg-slate-100 text-slate-400 xl:hidden">
            <X size={18} />
          </button>
        )}
      </div>

      <div className="px-4 mb-5">
        <Button className="w-full justify-start gap-2 shadow-sm" onClick={onNewAnalysis}>
          <Plus size={18} />
          新建分析
        </Button>
      </div>

      <div className="flex-1 flex flex-col min-h-0">
        <div className="px-5 mb-3">
          <div className="flex items-center gap-6 border-b border-slate-200">
            <button
              onClick={() => setTab("mine")}
              className={cn(
                "pb-2 text-sm font-medium border-b-2 transition-colors",
                tab === "mine"
                  ? "border-slate-900 text-slate-900"
                  : "border-slate-300 text-slate-400 hover:text-slate-600"
              )}
            >
              我的报告
            </button>
            <button
              onClick={() => setTab("shared")}
              className={cn(
                "pb-2 text-sm font-medium border-b-2 transition-colors",
                tab === "shared"
                  ? "border-slate-900 text-slate-900"
                  : "border-slate-300 text-slate-400 hover:text-slate-600"
              )}
            >
              分享给我的
            </button>
          </div>
        </div>

        <ScrollArea className="flex-1 px-3">
          <div className="space-y-1 py-2">
            {isAnalyzing && tab === "mine" && (
              <div className="relative">
                <div className="w-full text-left p-3 rounded-xl border border-primary/20 bg-primary/5">
                  <div className="flex items-center gap-2 mb-1">
                    <Loader2 size={12} className="text-primary shrink-0 animate-spin" />
                    <div className="font-medium text-sm truncate text-primary">
                      正在洞察中的产品
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 font-normal bg-primary/10 text-primary border-0">
                      分析中
                    </Badge>
                    <div className="flex items-center gap-1 text-[10px] text-primary/60">
                      <Calendar size={10} />
                      {new Date().toISOString().split("T")[0]}
                    </div>
                  </div>
                </div>
              </div>
            )}
            {!(isAnalyzing && tab === "mine") && currentHistory.length === 0 ? (
              <div className="px-3 py-10 flex flex-col items-center gap-3 text-center">
                <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                  <ImageIcon size={22} />
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {tab === "mine" ? "暂无分析记录" : "暂无分享记录"}<br />
                  {tab === "mine" && "上传图片开始第一次分析"}
                </p>
              </div>
            ) : (
              currentHistory.map((item) => {
                const isEditing = editingId === item.id;
                const handleSaveRename = () => {
                  const trimmed = editingName.trim();
                  if (trimmed && trimmed !== item.name) onRename(item.id, trimmed);
                  setEditingId(null);
                };
                return (
                  <div key={item.id} className="relative group">
                    <button
                      onClick={() => { if (!isEditing) { onSelect(item.id); onClose?.(); } }}
                      className={cn(
                        "w-full text-left p-3 rounded-xl transition-all border border-transparent",
                        selectedId === item.id
                          ? "bg-white shadow-sm border-slate-200 ring-1 ring-primary/10"
                          : "hover:bg-white hover:shadow-sm hover:border-slate-200"
                      )}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        {item.type === "comparison" && <GitCompare size={12} className="text-primary shrink-0" />}
                        {isEditing ? (
                          <div className="flex items-center gap-1 flex-1 min-w-0" onClick={(e) => e.stopPropagation()}>
                            <input
                              autoFocus
                              value={editingName}
                              onChange={(e) => setEditingName(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") handleSaveRename();
                                if (e.key === "Escape") setEditingId(null);
                              }}
                              className="flex-1 min-w-0 text-sm font-medium bg-transparent border-b border-primary outline-none text-slate-800 pr-1"
                            />
                            <button
                              onClick={handleSaveRename}
                              className="shrink-0 p-0.5 rounded text-primary hover:bg-primary/10"
                            >
                              <Check size={13} />
                            </button>
                          </div>
                        ) : (
                          <div className={cn(
                            "font-medium text-sm truncate transition-colors",
                            selectedId === item.id ? "text-primary" : "group-hover:text-primary"
                          )}>
                            {item.name}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center justify-between">
                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 font-normal bg-slate-200/50">
                          {item.platform}
                        </Badge>
                        <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                          <Calendar size={10} />
                          {formatDate(item.date)}
                        </div>
                      </div>
                    </button>
                    {tab === "mine" && !isEditing && (
                      <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                        <button
                          onClick={(e) => { e.stopPropagation(); setEditingId(item.id); setEditingName(item.name); }}
                          className="p-1.5 rounded-md bg-white/80 text-slate-400 hover:text-primary hover:bg-primary/10 shadow-sm border border-slate-100"
                        >
                          <Pencil size={12} />
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); onDelete(item.id); }}
                          className="p-1.5 rounded-md bg-white/80 text-slate-400 hover:text-destructive hover:bg-destructive/10 shadow-sm border border-slate-100"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </ScrollArea>
      </div>

      <Separator />
      <div className="p-4 space-y-2">
        <div className="flex items-center gap-3 p-2 rounded-lg">
          <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-500">
            <ShoppingBag size={16} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">个人中心</p>
            <p className="text-xs text-muted-foreground truncate">免费版用户</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-red-50 text-red-600 transition-colors text-sm"
        >
          <LogOut size={16} />
          退出登录
        </button>
      </div>
    </div>
  );
}

export default function Sidebar(props: SidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden xl:block fixed left-0 top-0 bottom-0 w-[260px] z-[100] border-r overflow-y-auto bg-slate-50/50">
        <SidebarContent {...props} />
      </aside>

      {/* Mobile: top bar with hamburger */}
      <div className="xl:hidden fixed top-0 left-0 right-0 z-40 h-14 bg-white border-b flex items-center px-4 gap-3">
        <button
          onClick={() => setMobileOpen(true)}
          className="p-1 rounded-lg hover:bg-slate-100"
        >
          <img src="./logo.svg" alt="ShellLens" className="w-6 h-6 rounded-md" />
        </button>
        <span className="font-semibold text-sm">电商详情页洞察</span>
        <div className="flex-1" />
        <Button size="sm" onClick={props.onNewAnalysis} className="gap-1.5">
          <Plus size={15} />
          新建分析
        </Button>
      </div>

      {/* Mobile drawer overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="xl:hidden fixed inset-0 z-50 bg-black/50"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: -260 }} animate={{ x: 0 }} exit={{ x: -260 }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="xl:hidden fixed top-0 left-0 z-50 h-full border-r shadow-2xl"
            >
              <SidebarContent {...props} onClose={() => setMobileOpen(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
