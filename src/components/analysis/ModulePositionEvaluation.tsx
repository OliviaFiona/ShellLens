import { AlertCircle, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface ModulePositionEvaluationProps {
  data?: {
    userFocus?: string;
    critical: { module: string; status: string; problem: string; consequence: string; isUserConcern?: boolean; userFocusTag?: string; userAssessment?: string }[];
    waste: { module: string; status: string; problem: string; isUserConcern?: boolean; userFocusTag?: string; userAssessment?: string }[];
    excellent: { module: string; status: string; reason: string; isUserConcern?: boolean; userFocusTag?: string; userAssessment?: string }[];
  };
}

export default function ModulePositionEvaluation({ data }: ModulePositionEvaluationProps) {
  if (!data) return null;

  return (
    <Card className="w-full shadow-sm border-slate-200">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-bold flex items-center gap-2">
          <div className="w-1 h-5 bg-primary rounded-full" />
          模块位置评估
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {data.userFocus && (
          <div className="p-3 rounded-lg border border-slate-200 border-l-4 border-l-slate-800 bg-slate-50 text-sm text-slate-700 leading-relaxed">
            <span className="font-semibold text-slate-900 mr-1">用户关切：</span>
            {data.userFocus}
          </div>
        )}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-red-600">
            <AlertCircle size={18} />
            严重错位
          </div>
          <div className="space-y-3">
            {data.critical.map((item, index) => (
              <div key={index} className="p-3 rounded-lg border-l-4 border-red-500 bg-red-50/50 flex flex-col gap-2">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <div className="font-bold text-sm text-slate-900">{item.module}</div>
                    {item.isUserConcern && (
                      <Badge variant="secondary" className="text-[10px] h-5 px-2 bg-[#0f172a] text-white rounded-md font-semibold">
                        {(item.userFocusTag || "用户关切").replace(/[【】]/g, "")}
                      </Badge>
                    )}
                  </div>
                  <Badge variant="outline" className="text-red-600 border-red-200 bg-red-50 shrink-0">{item.status}</Badge>
                </div>
                <div className="text-xs text-slate-600"><span className="font-semibold text-red-700">问题：</span>{item.problem}</div>
                <div className="text-xs leading-4"><span className="font-semibold text-red-700">后果：</span><span className="font-normal" style={{ color: "#45556C" }}>{item.consequence}</span></div>
                {item.userAssessment && (
                  <div className="text-xs leading-relaxed pt-2 mt-1 border-t border-red-100" style={{ color: "#42566E" }}>
                    <span className="font-semibold">关切回答：</span>
                    {item.userAssessment}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-amber-600">
            <AlertTriangle size={18} />
            资源浪费
          </div>
          <div className="space-y-3">
            {data.waste.map((item, index) => (
              <div key={index} className="p-3 rounded-lg border-l-4 border-amber-500 bg-amber-50/50 flex flex-col gap-2">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <div className="font-bold text-sm text-slate-900">{item.module}</div>
                    {item.isUserConcern && (
                      <Badge variant="secondary" className="text-[10px] h-5 px-2 bg-[#0f172a] text-white rounded-md font-semibold">
                        {(item.userFocusTag || "用户关切").replace(/[【】]/g, "")}
                      </Badge>
                    )}
                  </div>
                  <Badge variant="outline" className="text-amber-600 border-amber-200 bg-amber-50 shrink-0">{item.status}</Badge>
                </div>
                <div className="text-xs text-slate-600"><span className="font-semibold text-amber-700">问题：</span>{item.problem}</div>
                {item.userAssessment && (
                  <div className="text-xs leading-relaxed pt-2 mt-1 border-t border-amber-100" style={{ color: "#42566E" }}>
                    <span className="font-semibold">关切回答：</span>
                    {item.userAssessment}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-emerald-600">
            <CheckCircle2 size={18} />
            优秀示范
          </div>
          <div className="space-y-3">
            {data.excellent.map((item, index) => (
              <div key={index} className="p-3 rounded-lg border-l-4 border-emerald-500 bg-emerald-50/50 flex flex-col gap-2">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <div className="font-bold text-sm text-slate-900">{item.module}</div>
                    {item.isUserConcern && (
                      <Badge variant="secondary" className="text-[10px] h-5 px-2 bg-[#0f172a] text-white rounded-md font-semibold">
                        {(item.userFocusTag || "用户关切").replace(/[【】]/g, "")}
                      </Badge>
                    )}
                  </div>
                  <Badge variant="outline" className="text-emerald-600 border-emerald-200 bg-emerald-50 shrink-0">{item.status}</Badge>
                </div>
                <div className="text-xs text-slate-600"><span className="font-semibold text-emerald-700">理由：</span>{item.reason}</div>
                {item.userAssessment && (
                  <div className="text-xs leading-relaxed pt-2 mt-1 border-t border-emerald-100" style={{ color: "#42566E" }}>
                    <span className="font-semibold">关切回答：</span>
                    {item.userAssessment}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
