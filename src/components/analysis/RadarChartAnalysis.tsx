import { useState } from "react";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip } from "recharts";
import { ChevronDown, ChevronUp, Lightbulb } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { type DimensionScore } from "../../lib/storage";

interface SevenDimensions {
  positioning: DimensionScore;
  price: DimensionScore;
  visual: DimensionScore;
  trust: DimensionScore;
  conversion: DimensionScore;
  service: DimensionScore;
  crossSell: DimensionScore;
}

interface CompareItem {
  data: SevenDimensions;
  name: string;
  color: string;
}

interface RadarChartAnalysisProps {
  data?: SevenDimensions;
  compareData?: CompareItem[];
}

interface RadarEntry {
  subject: string;
  A: number;
  fullMark: number;
  [key: string]: number | string;
}

const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-lg p-3 text-xs">
      <p className="font-semibold text-slate-800 mb-2">{label}</p>
      {payload.map((entry, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
          <span className="text-slate-600">{entry.name}：</span>
          <span className="font-bold" style={{ color: entry.color }}>{entry.value} 分</span>
        </div>
      ))}
    </div>
  );
};

export default function RadarChartAnalysis({ data, compareData }: RadarChartAnalysisProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  if (!data) return null;

  const radarData: RadarEntry[] = [
    { subject: "产品定位", A: data.positioning.score, fullMark: 100 },
    { subject: "价格促销", A: data.price.score, fullMark: 100 },
    { subject: "视觉叙事", A: data.visual.score, fullMark: 100 },
    { subject: "信任体系", A: data.trust.score, fullMark: 100 },
    { subject: "转化路径", A: data.conversion.score, fullMark: 100 },
    { subject: "售后策略", A: data.service.score, fullMark: 100 },
    { subject: "关联销售", A: data.crossSell.score, fullMark: 100 },
  ];

  const dimensionKeys: (keyof SevenDimensions)[] = ["positioning", "price", "visual", "trust", "conversion", "service", "crossSell"];
  if (compareData) {
    compareData.forEach((item, idx) => {
      if (item.data) {
        dimensionKeys.forEach((key, di) => {
          radarData[di][`B${idx}`] = item.data[key]?.score ?? 0;
        });
      }
    });
  }

  const insights = [
    { dimension: "产品定位", source: data.positioning },
    { dimension: "价格促销", source: data.price },
    { dimension: "视觉叙事", source: data.visual },
    { dimension: "信任体系", source: data.trust },
    { dimension: "转化路径", source: data.conversion },
    { dimension: "售后策略", source: data.service },
    { dimension: "关联销售", source: data.crossSell },
  ];

  return (
    <Card className="w-full shadow-sm border-slate-200">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-bold flex items-center gap-2">
          <div className="w-1 h-5 bg-primary rounded-full" />
          7维深度洞察
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
              <PolarGrid stroke="#e2e8f0" />
              <PolarAngleAxis dataKey="subject" tick={{ fill: "#64748b", fontSize: 12 }} />
              <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Radar name="当前" dataKey="A" stroke="#0f172a" fill="#0f172a" fillOpacity={0.1} />
              {compareData?.map((item, idx) => (
                <Radar key={idx} name={item.name} dataKey={`B${idx}`} stroke={item.color} fill={item.color} fillOpacity={0.1} />
              ))}
            </RadarChart>
          </ResponsiveContainer>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <Lightbulb size={16} className="text-amber-500" />
              深度解析
            </div>
            <Button variant="ghost" size="sm" onClick={() => setIsExpanded(!isExpanded)} className="text-xs text-muted-foreground hover:text-primary">
              {isExpanded ? "收起全部" : "展开全部"}
              {isExpanded ? <ChevronUp size={14} className="ml-1" /> : <ChevronDown size={14} className="ml-1" />}
            </Button>
          </div>
          <div className={`grid grid-cols-1 md:grid-cols-2 gap-4 transition-[max-height,opacity] duration-500 ease-in-out overflow-hidden ${isExpanded ? "max-h-[9999px] opacity-100" : "max-h-0 opacity-0"}`}>
            {insights.map((item, i) => (
              <div key={i} className="p-3 rounded-lg bg-slate-50 border border-slate-100 space-y-2 hover:shadow-md hover:border-slate-200 hover:bg-white transition-all group cursor-default">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold text-slate-900">{item.dimension}</div>
                  {(item.source.isUserConcern || item.source.userFocusTag) && (
                    <Badge variant="secondary" className="text-[10px] h-6 px-3 bg-[#0f172a] text-white rounded-lg font-semibold">
                      {(item.source.userFocusTag || "用户关切").replace(/[【】]/g, "")}
                    </Badge>
                  )}
                </div>
                {item.source.userAssessment && (
                  <p className="text-xs text-primary/90 leading-relaxed">
                    <span className="font-semibold">用户关切：</span>
                    {item.source.userAssessment}
                  </p>
                )}
                <p className="text-xs text-slate-600 leading-relaxed">{item.source.insight}</p>
                {item.source.deepDive && (
                  <p className="text-xs text-slate-700 leading-relaxed border-t border-slate-200 pt-2">
                    <span className="font-semibold">深入阐述：</span>
                    {item.source.deepDive}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
