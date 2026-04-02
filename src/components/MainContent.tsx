import { useState, useCallback, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { toast } from "sonner";
import {
  createThumbnail, createComparisonRecord, compressImageIfNeeded,
  type HistoryRecord, type AnalysisResult,
} from "../lib/storage";
import { getToken } from "../lib/auth";
import { apiUrl } from "../lib/api";
import UploadView from "./views/UploadView";
import PreviewView from "./views/PreviewView";
import AnalyzingView from "./views/AnalyzingView";
import ResultView from "./views/ResultView";
import ComparisonDrawer from "./ComparisonDrawer";
import ComparisonView from "./ComparisonView";

interface MainContentProps {
  selectedImage: File | null;
  previewUrl: string | null;
  onImageUpload: (file: File) => void;
  onReset: () => void;
  onHistoryUpdate: () => void;
  onNewRecord?: (id: string) => void;
  selectedHistoryId?: string | null;
  selectedRecord?: HistoryRecord;
  onAnalysisStateChange?: (isAnalyzing: boolean) => void;
  history: HistoryRecord[];
}

type ViewState = "UPLOAD" | "PREVIEW" | "ANALYZING" | "RESULT" | "COMPARISON";
const USER_INPUT_TOAST_MAX_LEN = 32;

export default function MainContent({
  selectedImage, previewUrl, onImageUpload, onReset, onHistoryUpdate, onNewRecord, selectedHistoryId, selectedRecord, onAnalysisStateChange, history,
}: MainContentProps) {
  const [viewState, setViewState] = useState<ViewState>("UPLOAD");
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisFailed, setAnalysisFailed] = useState(false);
  const [showComparisonDrawer, setShowComparisonDrawer] = useState(false);
  const [compareRecords, setCompareRecords] = useState<HistoryRecord[]>([]);
  const [userInput, setUserInput] = useState("");
  // Tracks whether selectedImage was set at the time selectedRecord last changed,
  // so the selectedRecord effect can distinguish fresh-analysis from history navigation.
  const selectedImageRef = useRef(selectedImage);
  useEffect(() => { selectedImageRef.current = selectedImage; }, [selectedImage]);

  const summarizeUserInput = useCallback((text: string) => {
    const normalized = text.replace(/\s+/g, " ").trim();
    if (!normalized) return "";
    if (normalized.length <= USER_INPUT_TOAST_MAX_LEN) return normalized;
    return `${normalized.slice(0, USER_INPUT_TOAST_MAX_LEN)}...`;
  }, []);

  useEffect(() => {
    onAnalysisStateChange?.(isAnalyzing);
  }, [isAnalyzing, onAnalysisStateChange]);

  useEffect(() => {
    if (selectedRecord) {
      setAnalysisResult((prev) => {
        const incoming = selectedRecord.analysisResult;
        if (!incoming) return prev;
        const fromRecord = (selectedRecord.userInput || incoming.userInput || "").trim();
        const mergedUserInput = fromRecord || (prev?.userInput || "").trim() || "";
        return { ...incoming, userInput: mergedUserInput };
      });
      setViewState("RESULT");
      const recordUserInput = selectedRecord.userInput || selectedRecord.analysisResult?.userInput || "";
      // If the record has userInput, always use it.
      // If not, only reset userInput when navigating from history (no selectedImage).
      // During a fresh analysis, selectedImage is still set — keep the userInput that
      // handleStartAnalysis already stored so it isn't overwritten with an empty value.
      if (recordUserInput || !selectedImageRef.current) {
        setUserInput(recordUserInput);
      }
    }
  }, [selectedRecord]);

  useEffect(() => {
    if (selectedImage) {
      // Only jump to PREVIEW when there's no history row selected and no pending selection
      // (e.g. right after POST /analyze, selectedHistoryId is set but fetchHistory hasn't returned yet).
      if (!selectedRecord && !selectedHistoryId) {
        setViewState("PREVIEW");
        setAnalysisResult(null);
        setAnalysisFailed(false);
      }
      return;
    }

    if (!selectedRecord) {
      setViewState("UPLOAD");
      setAnalysisResult(null);
      setAnalysisFailed(false);
      setUserInput("");
    }
  }, [selectedImage, selectedRecord, selectedHistoryId]);

  const handleImageUploadWithCompression = useCallback(async (file: File) => {
    const MAX_MB = 10;
    const currentFocus = summarizeUserInput(userInput);

    const applyImage = (uploadedFile: File) => {
      onImageUpload(uploadedFile);
      if (currentFocus) {
        toast.success(`已记住你的指令：${currentFocus}`);
      } else {
        toast.success("图片已上传，进入预览后可继续补充指令");
      }
    };

    if (file.size > MAX_MB * 1024 * 1024) {
      toast.info(`图片超过 ${MAX_MB}MB，正在自动压缩…`);
      try {
        const compressed = await compressImageIfNeeded(file, MAX_MB);
        toast.success("压缩完成，已自动应用");
        applyImage(compressed);
      } catch {
        toast.error("压缩失败，请手动压缩后上传");
      }
    } else {
      applyImage(file);
    }
  }, [onImageUpload, summarizeUserInput, userInput]);

  const handleUserCommand = useCallback((command: string) => {
    setUserInput(command);
    toast.success("已保存指令，请上传详情页图片");
  }, []);

  const handleStartAnalysis = useCallback(async () => {
    if (!selectedImage || isAnalyzing) return;
    const submittedUserInput = userInput.trim();

    setViewState("ANALYZING");
    setIsAnalyzing(true);
    setAnalysisFailed(false);

    const formData = new FormData();
    formData.append("image", selectedImage);
    formData.append("userInput", submittedUserInput);

    try {
      const thumbnail = await createThumbnail(selectedImage);
      formData.append("thumbnail", thumbnail);
    } catch {
      // thumbnail is optional, proceed without it
    }

    try {
      const token = getToken();
      const response = await fetch(apiUrl("/api/analyze"), {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || "分析失败，请稍后重试");
      }
      const result = await response.json();
      const reportId: number | undefined = result.reportId;
      const mergedUserInput = (result.userInput || "").trim() || submittedUserInput;
      setAnalysisResult({ ...result, userInput: mergedUserInput });
      setUserInput(mergedUserInput);
      onNewRecord?.(reportId?.toString() ?? "");

      setViewState("RESULT");
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "分析过程中出现错误";
      toast.error(msg);
      setAnalysisFailed(true);
      setViewState("PREVIEW");
    } finally {
      setIsAnalyzing(false);
    }
  }, [selectedImage, isAnalyzing, onNewRecord, userInput]);

  const handleCompare = useCallback(async (selectedIds: string[]) => {
    const records = selectedIds
      .map((id) => history.find((h) => h.id === id))
      .filter((r): r is HistoryRecord => r !== undefined);
    setCompareRecords(records);
    setShowComparisonDrawer(false);
    setViewState("COMPARISON");

    const names = [
      selectedRecord?.analysisResult?.productName || selectedRecord?.name,
      ...records.map((r) => r.analysisResult?.productName || r.name),
    ].join(" vs ");
    await createComparisonRecord({
      name: `对比：${names}`,
      thumbnail: selectedRecord?.thumbnail || "",
      compareItems: [selectedRecord?.id || "", ...selectedIds],
    });
    onHistoryUpdate();
  }, [history, selectedRecord, onHistoryUpdate]);

  return (
    <main className="flex-1 h-screen flex flex-col bg-slate-50/30 overflow-hidden">
      <AnimatePresence mode="wait">
        {viewState === "UPLOAD" && (
          <motion.div key="upload" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 flex flex-col">
            <UploadView
              onImageUpload={handleImageUploadWithCompression}
              onUserCommand={handleUserCommand}
              userInput={userInput}
              onUserInputChange={setUserInput}
            />
          </motion.div>
        )}

        {viewState === "PREVIEW" && selectedImage && previewUrl && (
          <PreviewView
            selectedImage={selectedImage}
            previewUrl={previewUrl}
            isAnalyzing={isAnalyzing}
            analysisFailed={analysisFailed}
            userInput={userInput}
            onUserInputChange={setUserInput}
            onReset={onReset}
            onReupload={handleImageUploadWithCompression}
            onStartAnalysis={handleStartAnalysis}
          />
        )}

        {viewState === "ANALYZING" && (
          <motion.div key="analyzing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 flex flex-col">
            <AnalyzingView />
          </motion.div>
        )}

        {viewState === "RESULT" && analysisResult && (
          <ResultView
            analysisResult={analysisResult}
            selectedRecord={selectedRecord}
            previewUrl={previewUrl}
            userInput={userInput}
            onBack={() => setViewState(selectedImage ? "PREVIEW" : "UPLOAD")}
            onReset={onReset}
          />
        )}

        {viewState === "COMPARISON" && selectedRecord && (
          <motion.div key="comparison" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 flex flex-col">
            <ComparisonView
              currentRecord={selectedRecord}
              compareRecords={compareRecords}
              onBack={() => { setViewState("RESULT"); setCompareRecords([]); }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <ComparisonDrawer
        open={showComparisonDrawer}
        onClose={() => setShowComparisonDrawer(false)}
        currentRecordId={selectedRecord?.id || ""}
        history={history}
        onCompare={handleCompare}
      />
    </main>
  );
}
