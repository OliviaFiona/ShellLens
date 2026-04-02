import { getToken } from "./auth";
import { apiUrl } from "./api";

export interface DiagnosticCard {
  dimension: string;
  score: number;
  comment: string;
}

export interface DimensionScore {
  score: number;
  insight: string;
  isUserConcern?: boolean;
  userFocusTag?: string;
  userAssessment?: string;
  deepDive?: string;
}

export interface StoryFlowItem {
  module: string;
  description: string;
  isUserConcern?: boolean;
  userAssessment?: string;
}

export interface PositionEvaluationItemBase {
  module: string;
  status: string;
  isUserConcern?: boolean;
  userFocusTag?: string;
  userAssessment?: string;
}

export interface AnalysisResult {
  diagnosticCards: DiagnosticCard[];
  sevenDimensions: {
    positioning: DimensionScore;
    price: DimensionScore;
    visual: DimensionScore;
    trust: DimensionScore;
    conversion: DimensionScore;
    service: DimensionScore;
    crossSell: DimensionScore;
  };
  storyFlow: {
    userFocus?: string;
    flowSequence: StoryFlowItem[];
  };
  positionEvaluation: {
    userFocus?: string;
    critical: (PositionEvaluationItemBase & { problem: string; consequence: string })[];
    waste: (PositionEvaluationItemBase & { problem: string })[];
    excellent: (PositionEvaluationItemBase & { reason: string })[];
  };
  actionGuide: { type: string; action: string }[];
  productName: string;
  platform: string;
  userInput?: string;
}

export interface HistoryRecord {
  id: string;
  name: string;
  platform: string;
  date: string;
  thumbnail: string;
  analysisResult: AnalysisResult | null;
  userInput?: string;
  reportId?: number;
  type?: "analysis" | "comparison";
  compareItems?: string[];
}

function mapReportToRecord(r: any): HistoryRecord {
  const analysisResult: AnalysisResult | null = r.analysisResult ?? null;
  const mergedUserInput = typeof r.userInput === "string"
    ? r.userInput
    : (analysisResult?.userInput || "");

  return {
    id: r.id.toString(),
    name: r.title,
    platform: r.platform,
    date: r.created_at,
    thumbnail: r.thumbnail || "",
    analysisResult: analysisResult ? { ...analysisResult, userInput: mergedUserInput } : null,
    userInput: mergedUserInput,
    reportId: r.id,
    type: r.type || "analysis",
    compareItems: r.compareItems,
  };
}

export const fetchHistory = async (): Promise<HistoryRecord[]> => {
  const token = getToken();
  if (!token) return [];
  try {
    const res = await fetch(apiUrl("/api/reports"), {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return [];
    const reports = await res.json();
    return reports.map(mapReportToRecord);
  } catch {
    return [];
  }
};

export const fetchSharedHistory = async (): Promise<HistoryRecord[]> => {
  const token = getToken();
  if (!token) return [];
  try {
    const res = await fetch(apiUrl("/api/reports/shared"), {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return [];
    const reports = await res.json();
    return reports.map(mapReportToRecord);
  } catch {
    return [];
  }
};

export const renameHistory = async (id: string, title: string): Promise<void> => {
  const token = getToken();
  if (!token) return;
  await fetch(apiUrl(`/api/reports/${id}`), {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ title }),
  });
};

export const deleteHistory = async (id: string): Promise<void> => {
  const token = getToken();
  if (!token) return;
  await fetch(apiUrl(`/api/reports/${id}`), {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
};

export const createComparisonRecord = async (data: {
  name: string;
  thumbnail: string;
  compareItems: string[];
}): Promise<HistoryRecord | null> => {
  const token = getToken();
  if (!token) return null;
  try {
    const res = await fetch(apiUrl("/api/reports/compare"), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });
    if (!res.ok) return null;
    const { reportId } = await res.json();
    return {
      id: reportId.toString(),
      name: data.name,
      platform: "对比分析",
      date: new Date().toISOString(),
      thumbnail: data.thumbnail,
      analysisResult: null,
      userInput: "",
      reportId,
      type: "comparison",
      compareItems: data.compareItems,
    };
  } catch {
    return null;
  }
};

export const createThumbnail = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const MAX_WIDTH = 200;
        const scale = MAX_WIDTH / img.width;
        canvas.width = MAX_WIDTH;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext("2d");
        if (!ctx) { reject(new Error("Canvas context unavailable")); return; }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.7));
      };
      img.onerror = reject;
      img.src = e.target?.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

/** 超过 maxMB 时用 canvas 压缩，返回新 File */
export const compressImageIfNeeded = (file: File, maxMB = 10): Promise<File> => {
  return new Promise((resolve, reject) => {
    const maxBytes = maxMB * 1024 * 1024;
    if (file.size <= maxBytes) { resolve(file); return; }

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const ratio = Math.sqrt((maxBytes * 0.8) / file.size);
        canvas.width = Math.floor(img.width * ratio);
        canvas.height = Math.floor(img.height * ratio);
        const ctx = canvas.getContext("2d");
        if (!ctx) { reject(new Error("Canvas context unavailable")); return; }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (blob) => {
            if (!blob) { reject(new Error("Compression failed")); return; }
            resolve(new File([blob], file.name, { type: "image/jpeg" }));
          },
          "image/jpeg",
          0.85
        );
      };
      img.onerror = reject;
      img.src = e.target?.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};
