import { useState, useCallback, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import MainContent from "./components/MainContent";
import HistoryListView from "./components/HistoryListView";
import ComparisonView from "./components/ComparisonView";
import { Toaster } from "./components/ui/sonner";
import { fetchHistory, fetchSharedHistory, deleteHistory, renameHistory, createComparisonRecord, type HistoryRecord } from "./lib/storage";

type ViewMode = "main" | "history-list" | "comparison";

export default function App() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [sharedHistory, setSharedHistory] = useState<HistoryRecord[]>([]);
  const [selectedHistoryId, setSelectedHistoryId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("main");
  const [compareRecords, setCompareRecords] = useState<HistoryRecord[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Load history on mount
  useEffect(() => {
    fetchHistory().then(setHistory);
    fetchSharedHistory().then(setSharedHistory);
  }, []);

  // Handle report parameter from URL
  useEffect(() => {
    const reportId = searchParams.get("report");
    if (reportId) {
      setSelectedHistoryId(reportId);
      setSearchParams({});
    }
  }, [searchParams, setSearchParams]);

  const handleImageUpload = useCallback((file: File) => {
    setSelectedImage(file);
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setSelectedHistoryId(null);
  }, []);

  const handleNewAnalysis = useCallback(() => {
    setSelectedImage(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setSelectedHistoryId(null);
  }, [previewUrl]);

  const handleSelectHistory = useCallback((id: string) => {
    setSelectedHistoryId(id);
    setSelectedImage(null);
    setPreviewUrl(null);
    setViewMode("main");
  }, []);

  const handleDeleteHistory = useCallback(async (id: string) => {
    await deleteHistory(id);
    if (selectedHistoryId === id) {
      setSelectedHistoryId(null);
    }
    const records = await fetchHistory();
    setHistory(records);
  }, [selectedHistoryId]);

  const handleRenameHistory = useCallback(async (id: string, name: string) => {
    await renameHistory(id, name);
    setHistory(prev => prev.map(h => h.id === id ? { ...h, name } : h));
  }, []);

  const handleHistoryUpdate = useCallback(async () => {
    const records = await fetchHistory();
    setHistory(records);
    const shared = await fetchSharedHistory();
    setSharedHistory(shared);
  }, []);

  const handleNewRecord = useCallback(async (id: string) => {
    if (id) setSelectedHistoryId(id);
    const records = await fetchHistory();
    setHistory(records);
  }, []);

  const handleShowHistoryList = useCallback(() => {
    setViewMode("history-list");
  }, []);

  const handleCompareFromList = useCallback(async (selectedIds: string[]) => {
    const records = selectedIds.map(id => history.find(h => h.id === id)).filter(Boolean) as HistoryRecord[];
    setCompareRecords(records);
    setViewMode("comparison");

    const compareNames = records.map(r => r.analysisResult?.productName || r.name).join(" vs ");
    await createComparisonRecord({
      name: `对比：${compareNames}`,
      thumbnail: records[0]?.thumbnail || "",
      compareItems: selectedIds,
    });
    const updated = await fetchHistory();
    setHistory(updated);
  }, [history]);

  const handleBackToMain = useCallback(() => {
    setViewMode("main");
    setCompareRecords([]);
  }, []);

  const selectedRecord = [...history, ...sharedHistory].find(h => h.id === selectedHistoryId);

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans selection:bg-primary/20 selection:text-primary">
      <Sidebar
        onNewAnalysis={handleNewAnalysis}
        history={history}
        sharedHistory={sharedHistory}
        selectedId={selectedHistoryId}
        onSelect={handleSelectHistory}
        onDelete={handleDeleteHistory}
        onRename={handleRenameHistory}
        onShowHistoryList={handleShowHistoryList}
        isAnalyzing={isAnalyzing}
      />
      {/* pt-14 on mobile to clear the fixed top bar; ml-[260px] on xl for fixed sidebar */}
      <div className="xl:ml-[260px] flex flex-col min-h-screen pt-14 xl:pt-0">
        {viewMode === "main" && (
          <MainContent
            selectedImage={selectedImage}
            previewUrl={previewUrl}
            onImageUpload={handleImageUpload}
            onReset={handleNewAnalysis}
            onHistoryUpdate={handleHistoryUpdate}
            onNewRecord={handleNewRecord}
            selectedHistoryId={selectedHistoryId}
            selectedRecord={selectedRecord}
            onAnalysisStateChange={setIsAnalyzing}
            history={history}
          />
        )}
        {viewMode === "history-list" && (
          <HistoryListView
            history={history}
            onBack={handleBackToMain}
            onCompare={handleCompareFromList}
          />
        )}
        {viewMode === "comparison" && compareRecords.length > 0 && (
          <ComparisonView
            currentRecord={compareRecords[0]}
            compareRecords={compareRecords.slice(1)}
            onBack={handleBackToMain}
          />
        )}
      </div>
      <Toaster position="top-center" richColors />
    </div>
  );
}
