import { Star } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

interface CoreDiagnosisProps {
  data?: {
    dimension: string;
    score: number;
    comment: string;
  }[];
}

export default function CoreDiagnosis({ data }: CoreDiagnosisProps) {
  if (!data) return null;
  
  return (
    <Card className="w-full shadow-sm border-slate-200">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-bold flex items-center gap-2">
          <div className="w-1 h-5 bg-primary rounded-full" />
          核心诊断
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="divide-y divide-slate-100">
          {data.map((item, index) => (
            <div key={index} className="py-4 first:pt-0 last:pb-0 flex flex-col md:flex-row md:items-center gap-4">
              <div className="w-32 font-semibold text-slate-700">{item.dimension}</div>
              <div className="flex items-center gap-1 text-amber-400">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    size={16}
                    fill={i < item.score ? "currentColor" : "none"}
                    className={i < item.score ? "" : "text-slate-200"}
                  />
                ))}
              </div>
              <div className="flex-1 text-sm text-slate-600 italic">
                "{item.comment}"
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
