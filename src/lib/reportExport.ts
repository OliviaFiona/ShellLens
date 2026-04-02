import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import { type AnalysisResult } from "./storage";

const A4_RATIO = 297 / 210;
const SNAPSHOT_SCALE_FLOOR = 2;
const SNAPSHOT_SCALE_CEIL = 3;

export interface ReportExportPayload {
  analysisResult: AnalysisResult;
  productName: string;
  platform: string;
  analysisDate: string;
  userInput?: string;
}

interface SnapshotPage {
  imageDataUrl: string;
  width: number;
  height: number;
}

function sanitizeFileNamePart(value: string) {
  return value
    .trim()
    .replace(/[\\/:*?"<>|]+/g, "_")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function formatFileTime(dateLike: string) {
  const date = new Date(dateLike);
  if (Number.isNaN(date.getTime())) {
    return "unknown-time";
  }
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const hh = String(date.getHours()).padStart(2, "0");
  const min = String(date.getMinutes()).padStart(2, "0");
  const ss = String(date.getSeconds()).padStart(2, "0");
  return `${yyyy}${mm}${dd}-${hh}${min}${ss}`;
}

function triggerDownload(blob: Blob, fileName: string) {
  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
}

function cloneReportNode(reportElement: HTMLElement) {
  const rect = reportElement.getBoundingClientRect();

  const wrapper = document.createElement("div");
  wrapper.style.position = "fixed";
  wrapper.style.left = "-100000px";
  wrapper.style.top = "0";
  wrapper.style.zIndex = "-1";
  wrapper.style.background = "#ffffff";
  wrapper.style.width = `${Math.ceil(rect.width)}px`;

  const cloned = reportElement.cloneNode(true) as HTMLElement;
  cloned.style.width = `${Math.ceil(rect.width)}px`;
  cloned.style.maxWidth = `${Math.ceil(rect.width)}px`;
  cloned.style.margin = "0";

  wrapper.appendChild(cloned);
  document.body.appendChild(wrapper);

  return {
    cloned,
    cleanup: () => {
      wrapper.remove();
    },
  };
}

async function captureReportCanvas(reportElement: HTMLElement) {
  const { cloned, cleanup } = cloneReportNode(reportElement);

  try {
    const deviceScale = typeof window !== "undefined" ? (window.devicePixelRatio || 1) : 1;
    const scale = Math.min(SNAPSHOT_SCALE_CEIL, Math.max(SNAPSHOT_SCALE_FLOOR, deviceScale));

    const canvas = await html2canvas(cloned, {
      backgroundColor: "#ffffff",
      scale,
      useCORS: true,
      logging: false,
    });

    return canvas;
  } finally {
    cleanup();
  }
}

function splitCanvasToA4Pages(canvas: HTMLCanvasElement) {
  const pageHeightPx = Math.max(1, Math.floor(canvas.width * A4_RATIO));
  const pages: SnapshotPage[] = [];

  for (let offsetY = 0; offsetY < canvas.height; offsetY += pageHeightPx) {
    const sliceHeight = Math.min(pageHeightPx, canvas.height - offsetY);
    const pageCanvas = document.createElement("canvas");
    pageCanvas.width = canvas.width;
    pageCanvas.height = sliceHeight;

    const ctx = pageCanvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas context unavailable");
    }

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
    ctx.drawImage(canvas, 0, offsetY, canvas.width, sliceHeight, 0, 0, pageCanvas.width, sliceHeight);

    pages.push({
      imageDataUrl: pageCanvas.toDataURL("image/jpeg", 0.95),
      width: pageCanvas.width,
      height: pageCanvas.height,
    });
  }

  return pages;
}

function buildWordSnapshotHtml(pages: SnapshotPage[]) {
  const pageBlocks = pages
    .map((page, index) => {
      const isLast = index === pages.length - 1;
      return `
      <div class="page${isLast ? "" : " with-break"}">
        <img src="${page.imageDataUrl}" alt="report-page-${index + 1}" />
      </div>`;
    })
    .join("\n");

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    @page {
      size: A4;
      margin: 0;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
    }
    .page {
      width: 210mm;
      margin: 0 auto;
    }
    .page.with-break {
      page-break-after: always;
      break-after: page;
    }
    .page img {
      width: 210mm;
      height: auto;
      display: block;
    }
  </style>
</head>
<body>
${pageBlocks}
</body>
</html>`;
}

async function captureReportPages(reportElement: HTMLElement) {
  const canvas = await captureReportCanvas(reportElement);
  return splitCanvasToA4Pages(canvas);
}

export function buildReportFileBaseName(payload: ReportExportPayload) {
  const product = sanitizeFileNamePart(payload.productName) || "未命名产品";
  const platform = sanitizeFileNamePart(payload.platform) || "未知平台";
  const time = sanitizeFileNamePart(formatFileTime(payload.analysisDate));
  return `${product}_${platform}_${time}`;
}

export async function downloadPdfReport(payload: ReportExportPayload, reportElement: HTMLElement) {
  const fileBaseName = buildReportFileBaseName(payload);
  const fileName = `${fileBaseName}.pdf`;

  const pages = await captureReportPages(reportElement);
  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: "a4",
    compress: true,
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();

  pages.forEach((page, index) => {
    if (index > 0) {
      pdf.addPage();
    }

    const renderHeight = Math.min(pageHeight, (page.height / page.width) * pageWidth);
    pdf.addImage(page.imageDataUrl, "JPEG", 0, 0, pageWidth, renderHeight, undefined, "FAST");
  });

  pdf.save(fileName);
  return fileName;
}

export async function downloadWordReport(payload: ReportExportPayload, reportElement: HTMLElement) {
  const fileBaseName = buildReportFileBaseName(payload);
  const fileName = `${fileBaseName}.doc`;

  const pages = await captureReportPages(reportElement);
  const html = buildWordSnapshotHtml(pages);
  const blob = new Blob([html], { type: "application/msword;charset=utf-8" });

  triggerDownload(blob, fileName);
  return fileName;
}
