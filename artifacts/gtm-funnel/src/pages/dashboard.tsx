import { Layout } from "@/components/layout";
import {
  useGetDashboardSummary,
  useGetDashboardFunnelStages,
  useGetRecentActivities,
} from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";

const STAGE_NAMES: Record<string, string> = {
  new: "New",
  contacted: "Contacted",
  replied: "Replied",
  qualified: "Qualified",
  converted: "Won",
  lost: "Lost",
};

export default function Dashboard() {
  const { data: summary, isLoading: sumLoading } = useGetDashboardSummary();
  const { data: stages, isLoading: stagesLoading } = useGetDashboardFunnelStages();
  const { data: activities } = useGetRecentActivities({ limit: 8 });
  const max = Math.max(1, ...(stages ?? []).map((s) => s.count));

  const figures = summary
    ? [
        { label: "Leads", value: summary.totalLeads, note: `${summary.icpQualified} fit the ICP` },
        { label: "Messages sent", value: summary.outreachSent, note: `${summary.positiveReplies} positive replies` },
        { label: "Reply rate", value: `${summary.replyRate}%`, note: "Target 30%" },
        { label: "Partner revenue", value: `$${(summary.totalRevenue / 1000).toFixed(1)}k`, note: `$${summary.affiliateRevenue.toFixed(0)} paid as share` },
      ]
    : [];

  return (
    <Layout>
      <div className="animate-in-fast">
        <p className="eyebrow">Overview</p>
        <h1 className="mt-2 max-w-2xl">
          {summary ? `${summary.totalLeads} leads in play, ${summary.positiveReplies} warm replies.` : "Pipeline"}
        </h1>

        <section className="mt-10 grid grid-cols-2 lg:grid-cols-4 border-y border-foreground divide-x divide-border">
          {sumLoading
            ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 m-3" />)
            : figures.map((f) => (
                <div key={f.label} className="px-5 py-5">
                  <p className="eyebrow">{f.label}</p>
                  <p className="figure text-5xl mt-2">{f.value}</p>
                  <p className="text-xs text-muted-foreground mt-2">{f.note}</p>
                </div>
              ))}
        </section>

        <div className="mt-12 grid gap-12 lg:grid-cols-5">
          <section className="lg:col-span-3">
            <h2 className="text-2xl">The funnel</h2>
            <p className="text-sm text-muted-foreground mt-1">Leads at each stage right now</p>
            <div className="mt-6 space-y-2">
              {stagesLoading ? (
                <Skeleton className="h-64" />
              ) : (
                (stages ?? []).map((s) => (
                  <div key={s.stage} className="grid grid-cols-[6.5rem_1fr_5.5rem] items-center gap-4">
                    <span className="text-sm">{STAGE_NAMES[s.stage] ?? s.stage}</span>
                    <div className="h-9 flex justify-center">
                      <div
                        className={s.stage === "lost" ? "h-full bg-border" : s.stage === "converted" ? "h-full bg-primary" : "h-full bg-foreground"}
                        style={{ width: `${Math.max(2, (s.count / max) * 100)}%` }}
                      />
                    </div>
                    <span className="font-mono text-sm text-right">
                      {s.count} <span className="text-muted-foreground text-xs">{Math.round(s.conversionRate)}%</span>
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="lg:col-span-2">
            <h2 className="text-2xl">Latest</h2>
            <p className="text-sm text-muted-foreground mt-1">What moved recently</p>
            <ol className="mt-6 border-t border-border">
              {(activities ?? []).map((act) => (
                <li key={act.id} className="grid grid-cols-[3.5rem_1fr] gap-3 py-3 border-b border-border">
                  <span className="font-mono text-xs text-muted-foreground pt-0.5">
                    {new Date(act.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </span>
                  <span className="text-sm leading-snug">{act.description}</span>
                </li>
              ))}
              {activities && activities.length === 0 && <li className="py-3 text-sm text-muted-foreground">Nothing yet.</li>}
            </ol>
          </section>
        </div>
      </div>
    </Layout>
  );
}
