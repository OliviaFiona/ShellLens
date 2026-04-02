import { useState } from "react";
import { ChevronLeft, Download } from "lucide-react";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { ScrollArea } from "./ui/scroll-area";
import CoreDiagnosis from "./analysis/CoreDiagnosis";
import RadarChartAnalysis from "./analysis/RadarChartAnalysis";
import StoryFlowTimeline from "./analysis/StoryFlowTimeline";
import ModulePositionEvaluation from "./analysis/ModulePositionEvaluation";
import OptimizationGuide from "./analysis/OptimizationGuide";
import { type HistoryRecord } from "../lib/storage";
import { cn } from "../lib/utils";

interface ComparisonViewProps {
  currentRecord: HistoryRecord;
  compareRecords: HistoryRecord[];
  onBack: () => void;
}

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444"];

const SECTIONS = ["核心诊断", "七维雷达", "故事流", "模块评估", "优化指南"] as const;
type Section = typeof SECTIONS[number];

export default function ComparisonView({ currentRecord, compareRecords, onBack }: ComparisonViewProps) {
  const allRecords = [currentRecord, ...compareRecords];
  const [activeTab, setActiveTab] = useState<Section>("核心诊断");
  const cols = allRecords.length;

  const gridStyle = { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` };

  const renderSection = (section: Section) => {
    switch (section) {
      case "核心诊断":
        return (
          <div className="grid gap-4" style={gridStyle}>
            {allRecords.map((r, idx) => (
              <div key={r.id}>
                <p className="mb-2 text-sm font-medium" style={{ color: COLORS[idx] }}>{r.analysisResult?.productName || r.name}</p>
                <CoreDiagnosis data={r.analysisResult?.diagnosticCards || []} />
              </div>
            ))}
          </div>
        );
      case "七维雷达":
        return (
          <RadarChartAnalysis
            data={currentRecord.analysisResult?.sevenDimensions}
            compareData={compareRecords.map((r, idx) => ({
              data: r.analysisResult?.sevenDimensions,
              name: r.analysisResult?.productName || r.name,
              color: COLORS[idx + 1],
            }))}
          />
        );
      case "故事流":
        return (
          <div className="grid gap-6" style={gridStyle}>
            {allRecords.map((r, idx) => (
              <div key={r.id}>
                <p className="mb-3 text-sm font-medium" style={{ color: COLORS[idx] }}>{r.analysisResult?.productName || r.name}</p>
                <StoryFlowTimeline data={r.analysisResult?.storyFlow || { flowSequence: [] }} />
              </div>
            ))}
          </div>
        );
      case "模块评估":
        return (
          <div className="grid gap-4" style={gridStyle}>
            {allRecords.map((r, idx) => (
              <div key={r.id}>
                <p className="mb-2 text-sm font-medium" style={{ color: COLORS[idx] }}>{r.analysisResult?.productName || r.name}</p>
                <ModulePositionEvaluation data={r.analysisResult?.positionEvaluation || { userFocus: "", critical: [], waste: [], excellent: [] }} />
              </div>
            ))}
          </div>
        );
      case "优化指南":
        return (
          <div className="grid gap-4" style={gridStyle}>
            {allRecords.map((r, idx) => (
              <div key={r.id}>
                <p className="mb-2 text-sm font-medium" style={{ color: COLORS[idx] }}>{r.analysisResult?.productName || r.name}</p>
                <OptimizationGuide data={r.analysisResult?.actionGuide || []} />
              </div>
            ))}
          </div>
        );
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      {/* Header */}
      <div className="p-4 md:p-6 border-b bg-white flex items-center justify-between shrink-0 shadow-sm gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Button variant="ghost" size="icon" onClick={onBack} className="rounded-full shrink-0">
            <ChevronLeft size={20} />
          </Button>
          <div className="min-w-0">
            <h3 className="font-bold text-lg md:text-xl">对比分析</h3>
            <div className="flex flex-wrap items-center gap-1.5 mt-1">
              {allRecords.map((r, idx) => (
                <span
                  key={r.id}
                  className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border"
                  style={{ backgroundColor: COLORS[idx] + "18", color: COLORS[idx], borderColor: COLORS[idx] + "60" }}
                >
                  {r.analysisResult?.productName || r.name}
                </span>
              ))}
            </div>
          </div>
        </div>
        <Button variant="outline" size="sm" className="gap-2 shrink-0">
          <Download size={14} />
          <span className="hidden sm:inline">下载报告</span>
        </Button>
      </div>

      {/* Tab bar — always visible, scroll on small screens */}
      <div className="bg-white border-b px-4 overflow-x-auto shrink-0">
        <div className="flex gap-0 min-w-max">
          {SECTIONS.map((s) => (
            <button
              key={s}
              onClick={() => setActiveTab(s)}
              className={cn(
                "px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap",
                activeTab === s
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-slate-700"
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <ScrollArea className="flex-1">
        <div className="max-w-7xl mx-auto p-4 md:p-8 pb-16">
          {renderSection(activeTab)}
        </div>
      </ScrollArea>
    </div>
  );
}
