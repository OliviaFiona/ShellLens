import { useState, useEffect, useRef } from "react";
import { Upload, Share2, Download, ChevronLeft, GitCompare, Image } from "lucide-react";
import { Button } from "../ui/button";
import { ScrollArea } from "../ui/scroll-area";
import { Badge } from "../ui/badge";
import { Card } from "../ui/card";
import { Skeleton } from "../ui/skeleton";
import { motion, AnimatePresence } from "motion/react";
import { toast } from "sonner";
import { getToken } from "../../lib/auth";
import { apiUrl } from "../../lib/api";
import { downloadPdfReport, downloadWordReport, type ReportExportPayload } from "../../lib/reportExport";
import CoreDiagnosis from "../analysis/CoreDiagnosis";
import RadarChartAnalysis from "../analysis/RadarChartAnalysis";
import StoryFlowTimeline from "../analysis/StoryFlowTimeline";
import ModulePositionEvaluation from "../analysis/ModulePositionEvaluation";
import OptimizationGuide from "../analysis/OptimizationGuide";
import { type AnalysisResult, type HistoryRecord } from "../../lib/storage";

interface ResultViewProps {
  analysisResult: AnalysisResult;
  selectedRecord?: HistoryRecord;
  previewUrl?: string | null;
  userInput?: string;
  onBack: () => void;
  onReset: () => void;
}

const ResultSkeleton = () => (
  <div className="max-w-4xl mx-auto p-8 space-y-8 pb-32">
    {[1, 2, 3].map(i => (
      <Card key={i} className="p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </Card>
    ))}
  </div>
);

export default function ResultView({ analysisResult, selectedRecord, previewUrl, userInput, onBack, onReset }: ResultViewProps) {
  const [showImageSidebar, setShowImageSidebar] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<"text" | "image">("text");
  const [sidebarWidth, setSidebarWidth] = useState(200);
  const [isResizing, setIsResizing] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareEmail, setShareEmail] = useState("");
  const [shareRole, setShareRole] = useState("editor");
  const [shareError, setShareError] = useState("");
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const downloadMenuRef = useRef<HTMLDivElement>(null);
  const reportContentRef = useRef<HTMLDivElement>(null);
  const imageUrl = previewUrl || selectedRecord?.thumbnail;
  const displayedUserInput = (userInput || "").trim()
    || (selectedRecord?.userInput || "").trim()
    || (analysisResult.userInput || "").trim();

  async function handleShare() {
    setShareError("");
    const reportId = selectedRecord?.reportId;

    if (!reportId) {
      setShareError("此报告尚未保存到服务器，无法分享");
      return;
    }

    const token = getToken();
    const res = await fetch(apiUrl(`/api/reports/${reportId}/share`), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ email: shareEmail, role: shareRole }),
    });

    if (res.ok) {
      setShowShareModal(false);
      setShareEmail("");
      alert("分享成功");
    } else {
      const data = await res.json();
      setShareError(data.error || "分享失败");
    }
  }

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  };

  useEffect(() => {
    if (!isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      const newWidth = window.innerWidth - e.clientX;
      setSidebarWidth(Math.max(150, Math.min(600, newWidth)));
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isResizing]);

  useEffect(() => {
    if (!showDownloadMenu) return;

    const onMouseDown = (event: MouseEvent) => {
      if (downloadMenuRef.current?.contains(event.target as Node)) return;
      setShowDownloadMenu(false);
    };

    document.addEventListener("mousedown", onMouseDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
    };
  }, [showDownloadMenu]);

  const getExportPayload = (): ReportExportPayload => ({
    analysisResult,
    productName: (selectedRecord?.name || analysisResult.productName || "未命名产品").trim() || "未命名产品",
    platform: (selectedRecord?.platform || analysisResult.platform || "未知平台").trim() || "未知平台",
    analysisDate: selectedRecord?.date || new Date().toISOString(),
    userInput: displayedUserInput,
  });

  const logDownload = async () => {
    const reportId = selectedRecord?.reportId;
    const token = getToken();
    if (!reportId || !token) return;
    try {
      await fetch(apiUrl(`/api/reports/${reportId}/log-download`), {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      // Ignore log failures to avoid interrupting download.
    }
  };

  const handleDownload = async (format: "pdf" | "word") => {
    if (isDownloading) return;
    setShowDownloadMenu(false);
    setIsDownloading(true);

    try {
      const payload = getExportPayload();
      if (!reportContentRef.current) {
        throw new Error("Report content not ready");
      }
      const fileName = format === "pdf"
        ? await downloadPdfReport(payload, reportContentRef.current)
        : await downloadWordReport(payload, reportContentRef.current);

      toast.success(`已开始下载：${fileName}`);
      await logDownload();
    } catch {
      toast.error("下载失败，请稍后重试");
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <motion.div
      key="result-view"
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
      className="flex-1 flex flex-col min-h-0 overflow-hidden"
    >
      <div className="p-4 md:p-6 border-b bg-white flex items-center justify-between shrink-0 z-10 shadow-sm gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <Button variant="ghost" size="icon" onClick={onBack} className="rounded-full shrink-0">
            <ChevronLeft size={20} />
          </Button>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-bold text-lg md:text-xl tracking-tight truncate">
                {analysisResult.productName || "分析结果报告"}
              </h3>
              {analysisResult.platform && (
                <Badge variant="secondary" className="bg-slate-100 text-slate-600 border-none shrink-0">
                  {analysisResult.platform}
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground hidden md:block">
              {selectedRecord ? `分析日期：${new Date(selectedRecord.date).toLocaleDateString()}` : "基于 AI 深度洞察的详情页优化建议"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 md:gap-2 shrink-0">
          {imageUrl && (
            <Button
              variant="outline"
              size="sm"
              className="gap-1 md:gap-2 px-2 md:px-3"
              onClick={() => setShowImageSidebar(!showImageSidebar)}
            >
              <Image size={14} />
              <span className="hidden sm:inline">洞察需求</span>
            </Button>
          )}
          <span title="功能正在建设中" className="cursor-not-allowed">
            <Button variant="outline" size="sm" className="gap-1 md:gap-2 px-2 md:px-3 pointer-events-none opacity-50" disabled>
              <GitCompare size={14} />
              <span className="hidden sm:inline">对比</span>
            </Button>
          </span>
          <Button variant="outline" size="sm" className="gap-1 md:gap-2 px-2 md:px-3" onClick={() => setShowShareModal(true)}>
            <Share2 size={14} />
            <span className="hidden sm:inline">分享</span>
          </Button>
          <div className="relative" ref={downloadMenuRef}>
            <Button
              variant="outline"
              size="sm"
              className="gap-1 md:gap-2 px-2 md:px-3"
              onClick={() => setShowDownloadMenu((prev) => !prev)}
              disabled={isDownloading}
            >
              <Download size={14} />
              <span className="hidden sm:inline">{isDownloading ? "下载中..." : "下载"}</span>
            </Button>
            <AnimatePresence>
              {showDownloadMenu && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="absolute right-0 mt-2 w-36 bg-white border border-slate-200 rounded-lg shadow-lg z-50 overflow-hidden"
                >
                  <button
                    className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors"
                    onClick={() => handleDownload("pdf")}
                  >
                    下载 PDF
                  </button>
                  <button
                    className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors border-t border-slate-100"
                    onClick={() => handleDownload("word")}
                  >
                    下载 Word
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <Button size="sm" onClick={onReset} className="gap-1 md:gap-2 px-2 md:px-3">
            <Upload size={14} />
            <span className="hidden sm:inline">新分析</span>
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden flex">
        <div className="flex-1 overflow-hidden">
          <ScrollArea className="h-full w-full">
            <div ref={reportContentRef} className="max-w-4xl mx-auto p-6 md:p-8 space-y-8 pb-32">
              <CoreDiagnosis data={analysisResult.diagnosticCards} />
              <RadarChartAnalysis data={analysisResult.sevenDimensions} />
              <StoryFlowTimeline data={analysisResult.storyFlow} />
              <ModulePositionEvaluation data={analysisResult.positionEvaluation} />
              <OptimizationGuide data={analysisResult.actionGuide} />
            </div>
          </ScrollArea>
        </div>

        <AnimatePresence>
          {showImageSidebar && imageUrl && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: sidebarWidth, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="border-l bg-white overflow-hidden relative flex"
              style={{ width: sidebarWidth }}
            >
              <div
                className="w-1 bg-slate-200 hover:bg-slate-400 cursor-col-resize active:bg-slate-500 transition-colors"
                onMouseDown={handleMouseDown}
              />
              <div className="flex-1 flex flex-col min-h-0">
                {/* Tab 头部 */}
                <div className="flex border-b border-slate-100 shrink-0">
                  <button
                    className={`flex-1 py-2 text-xs font-medium transition-colors ${
                      sidebarTab === "text"
                        ? "text-slate-900 border-b-2 border-slate-900 bg-white"
                        : "text-slate-400 hover:text-slate-600"
                    }`}
                    onClick={() => setSidebarTab("text")}
                  >
                    用户输入
                  </button>
                  <button
                    className={`flex-1 py-2 text-xs font-medium transition-colors ${
                      sidebarTab === "image"
                        ? "text-slate-900 border-b-2 border-slate-900 bg-white"
                        : "text-slate-400 hover:text-slate-600"
                    }`}
                    onClick={() => setSidebarTab("image")}
                  >
                    图片
                  </button>
                </div>
                {/* Tab 内容 */}
                <ScrollArea className="flex-1 h-full">
                  <div className="p-3">
                    {sidebarTab === "text" ? (
                      <textarea
                        readOnly
                        value={displayedUserInput}
                        placeholder="暂无用户输入"
                        className="w-full min-h-[120px] resize-none rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 leading-relaxed focus:outline-none cursor-default select-text"
                      />
                    ) : (
                      <img
                        src={imageUrl}
                        alt="原始详情页"
                        className="w-full h-auto cursor-pointer hover:opacity-90 transition-opacity"
                        referrerPolicy="no-referrer"
                        onClick={() => window.open(imageUrl, "_blank")}
                      />
                    )}
                  </div>
                </ScrollArea>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {showShareModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="p-8">
              <h2 className="text-2xl font-semibold mb-6 text-slate-900">分享报告</h2>
              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-medium mb-2 text-slate-700">用户邮箱</label>
                  <input
                    type="email"
                    value={shareEmail}
                    onChange={(e) => setShareEmail(e.target.value)}
                    placeholder="输入对方邮箱"
                    className="w-full px-4 py-3 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2 text-slate-700">权限级别</label>
                  <select
                    value={shareRole}
                    onChange={(e) => setShareRole(e.target.value)}
                    className="w-full px-4 py-3 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all bg-white"
                  >
                    <option value="admin">Admin（可管理·可下载）</option>
                    <option value="editor">Editor（可下载）</option>
                    <option value="viewer">Viewer（仅查看）</option>
                  </select>
                </div>
                {shareError && <p className="text-red-600 text-sm">{shareError}</p>}
              </div>
            </div>
            <div className="flex border-t border-slate-100">
              <button
                onClick={() => {
                  setShowShareModal(false);
                  setShareError("");
                }}
                className="flex-1 px-6 py-4 text-slate-600 hover:bg-slate-50 transition-colors font-medium"
              >
                取消
              </button>
              <button
                onClick={handleShare}
                className="flex-1 px-6 py-4 bg-slate-900 text-white hover:bg-slate-800 transition-colors font-medium"
              >
                确认分享
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}

export { ResultSkeleton };
