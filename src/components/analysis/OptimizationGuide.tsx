import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface OptimizationGuideProps {
  data?: {
    type: string;
    action: string;
  }[];
}

export default function OptimizationGuide({ data }: OptimizationGuideProps) {
  if (!data) return null;

  const getBadgeColor = (type: string) => {
    if (type.includes("剪切")) return "bg-red-100 text-red-700 border-red-200";
    if (type.includes("重写")) return "bg-blue-100 text-blue-700 border-blue-200";
    if (type.includes("视觉")) return "bg-amber-100 text-amber-700 border-amber-200";
    return "bg-slate-100 text-slate-700 border-slate-200";
  };

  return (
    <Card className="w-full shadow-sm border-slate-200">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-bold flex items-center gap-2">
          <div className="w-1 h-5 bg-primary rounded-full" />
          优化行动指南
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {data.map((item, index) => (
            <div key={index} className="flex items-start gap-4 p-4 rounded-xl border border-slate-100 bg-white hover:shadow-md transition-shadow group">
              <div className="flex items-center justify-center w-6 h-6 rounded-full bg-slate-100 text-slate-500 text-xs font-bold shrink-0">
                {index + 1}
              </div>
              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className={`text-[10px] px-1.5 py-0 h-4 font-bold ${getBadgeColor(item.type)}`}>
                    {item.type}
                  </Badge>
                  <p className="text-sm text-slate-700 leading-relaxed font-medium">
                    {item.action}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <div className="w-5 h-5 rounded border border-slate-300 flex items-center justify-center text-slate-300">
                  <div className="w-3 h-3 rounded-sm bg-transparent" />
                </div>
                <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">已完成</span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
