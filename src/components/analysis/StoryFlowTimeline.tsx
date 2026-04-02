import { useCallback, useEffect, useRef, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import painPointIcon from "@/assets/story-flow-icons/pain-point.svg";
import solutionIcon from "@/assets/story-flow-icons/solution.svg";
import trustProofIcon from "@/assets/story-flow-icons/trust-proof.svg";
import promoIcon from "@/assets/story-flow-icons/promo.svg";
import comparisonIcon from "@/assets/story-flow-icons/comparison.svg";
import relationSellIcon from "@/assets/story-flow-icons/icon-02.svg";
import scenarioIcon from "@/assets/story-flow-icons/icon-04.svg";
import visualIcon from "@/assets/story-flow-icons/icon-08.svg";
import fallbackIcon from "@/assets/story-flow-icons/icon-03.svg";

interface StoryFlowTimelineProps {
  data?:
    | { userFocus?: string; flowSequence: { module: string; description: string; isUserConcern?: boolean; userAssessment?: string }[] }
    | { module: string; description: string; isUserConcern?: boolean; userAssessment?: string }[];
}

const getIconSrc = (module: string) => {
  if (module.includes("痛点") || module.includes("需求") || module.includes("问题")) return painPointIcon;
  if (module.includes("方案") || module.includes("产品") || module.includes("解决")) return solutionIcon;
  if (module.includes("背书") || module.includes("信任") || module.includes("权威") || module.includes("资质") || module.includes("认证")) return trustProofIcon;
  if (module.includes("转化") || module.includes("促销") || module.includes("逼单") || module.includes("优惠") || module.includes("购买")) return promoIcon;
  if (module.includes("效果") || module.includes("对比") || module.includes("实验")) return comparisonIcon;
  if (module.includes("场景") || module.includes("体验")) return scenarioIcon;
  if (module.includes("关联") || module.includes("加购") || module.includes("搭配") || module.includes("连带")) return relationSellIcon;
  if (module.includes("视觉") || module.includes("首屏") || module.includes("KV") || module.includes("品牌") || module.includes("核心") || module.includes("卖点")) return visualIcon;
  return fallbackIcon;
};

export default function StoryFlowTimeline({ data }: StoryFlowTimelineProps) {
  const [centers, setCenters] = useState<{ x: number; y: number }[]>([]);
  const timelineRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);

  if (!data) return null;
  const flowSequence = Array.isArray(data) ? data : data.flowSequence || [];
  const userFocus = Array.isArray(data) ? "" : (data.userFocus || "");

  const recomputeCenters = useCallback(() => {
    const timelineEl = timelineRef.current;
    if (!timelineEl) return;

    const timelineRect = timelineEl.getBoundingClientRect();
    const nextCenters = flowSequence.map((_, index) => {
      const cardEl = cardRefs.current[index];
      if (!cardEl) return null;
      const cardRect = cardEl.getBoundingClientRect();
      return {
        x: cardRect.left - timelineRect.left + cardRect.width / 2,
        y: cardRect.top - timelineRect.top + cardRect.height / 2,
      };
    }).filter((point): point is { x: number; y: number } => point !== null);

    setCenters(nextCenters);
  }, [flowSequence]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => recomputeCenters());
    const observer = new ResizeObserver(() => recomputeCenters());

    if (timelineRef.current) observer.observe(timelineRef.current);
    cardRefs.current.forEach((cardEl) => {
      if (cardEl) observer.observe(cardEl);
    });

    window.addEventListener("resize", recomputeCenters);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("resize", recomputeCenters);
    };
  }, [recomputeCenters]);

  const buildPath = (from: { x: number; y: number }, to: { x: number; y: number }) => {
    const direction = to.x >= from.x ? 1 : -1;
    const verticalGap = Math.max(60, Math.abs(to.y - from.y));
    const curvature = Math.max(70, Math.abs(to.x - from.x) * 1.25);

    return [
      `M ${from.x} ${from.y}`,
      `C ${from.x + direction * curvature} ${from.y + verticalGap * 0.35},`,
      `${to.x - direction * curvature} ${to.y - verticalGap * 0.35},`,
      `${to.x} ${to.y}`,
    ].join(" ");
  };

  return (
    <Card className="w-full shadow-sm border-slate-200">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-bold flex items-center gap-2 text-slate-900">
          <div className="w-1 h-5 bg-slate-900 rounded-full" />
          故事流时间线
        </CardTitle>
      </CardHeader>
      <CardContent>
        {userFocus && (
          <div className="mb-8 p-4 rounded-xl border border-slate-200 bg-white/80 backdrop-blur-sm text-sm text-slate-600">
            <span className="font-semibold mr-1">用户关切：</span>
            {userFocus}
          </div>
        )}
        <div ref={timelineRef} className="relative py-6">
          <svg className="pointer-events-none absolute inset-0 z-0 h-full w-full" aria-hidden="true">
            <defs>
              <linearGradient id="story-flow-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#e2e8f0" />
                <stop offset="100%" stopColor="#94a3b8" />
              </linearGradient>
            </defs>
            {centers.slice(0, -1).map((from, index) => {
              const to = centers[index + 1];
              if (!to) return null;

              return (
                <path
                  key={`link-${index}`}
                  d={buildPath(from, to)}
                  fill="none"
                  stroke="url(#story-flow-gradient)"
                  strokeWidth="2"
                  strokeDasharray="6,4"
                  className="opacity-90"
                />
              );
            })}
          </svg>
          <div className="relative z-10 space-y-12">
          {flowSequence.map((item, index) => {
            const iconSrc = getIconSrc(item.module);
            const isLeft = index % 2 === 0;
            const stepLabel = `STEP ${String(index + 1).padStart(2, "0")}`;
            return (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.35 }}
                transition={{ duration: 0.45, delay: index * 0.08, ease: "easeOut" }}
                className={cn("flex w-full", isLeft ? "justify-start" : "justify-end")}
              >
                <div
                  ref={(el) => { cardRefs.current[index] = el; }}
                  className={cn(
                    "group relative w-[80%] rounded-2xl border border-slate-200 bg-white/80 p-5 backdrop-blur-sm shadow-sm",
                    "transition-all duration-300 hover:border-slate-300 hover:shadow-lg"
                  )}
                >
                  <div
                    className={cn(
                      "pointer-events-none absolute top-4 h-8 w-8 border-t-2 opacity-20",
                      isLeft ? "left-4 border-l-2 border-slate-400" : "right-4 border-r-2 border-slate-400"
                    )}
                  />
                  <div className="flex items-start gap-4">
                    <div className="mt-1 h-11 w-11 shrink-0 transition-transform duration-300 group-hover:scale-110">
                      <img
                        src={iconSrc}
                        alt={`${item.module} icon`}
                        className="h-full w-full rounded-xl object-cover"
                        loading="lazy"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 text-[11px] uppercase tracking-[0.24em] text-slate-400">{stepLabel}</div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-base font-semibold text-slate-900">{item.module}</h4>
                        {item.isUserConcern && (
                          <span className="inline-flex h-7 items-center rounded-xl bg-slate-900 px-3 text-xs font-semibold tracking-wide text-white shadow-sm">
                            用户关切
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-slate-500">{item.description}</p>
                      {item.userAssessment && (
                        <p
                          className={cn(
                            "mt-2 leading-relaxed",
                            item.isUserConcern ? "text-sm text-slate-500" : "text-xs text-slate-400"
                          )}
                        >
                          <span className="mr-1 font-semibold text-slate-500">
                            {item.isUserConcern ? "用户关切：" : "评估："}
                          </span>
                          {item.userAssessment}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
