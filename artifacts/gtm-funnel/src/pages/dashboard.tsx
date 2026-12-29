import { Layout } from "@/components/layout";
import {
  useGetDashboardSummary,
  useGetDashboardFunnelStages,
  useGetRecentActivities,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell, CartesianGrid,
} from "recharts";
import {
  Users, Send, MessageSquare, TrendingUp, DollarSign,
  Megaphone, FileText, Share2, ArrowUpRight,
} from "lucide-react";

/* ─── Stat Card ─── */
interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ElementType;
  sub?: string;
  trend?: string;
  color?: string;
}
function StatCard({ label, value, icon: Icon, sub, trend, color = "indigo" }: StatCardProps) {
  const gradients: Record<string, string> = {
    indigo: "from-indigo-500/20 to-violet-500/20 border-indigo-500/20",
    emerald: "from-emerald-500/20 to-teal-500/20 border-emerald-500/20",
    amber: "from-amber-500/20 to-orange-500/20 border-amber-500/20",
    violet: "from-violet-500/20 to-purple-500/20 border-violet-500/20",
    blue: "from-blue-500/20 to-cyan-500/20 border-blue-500/20",
    rose: "from-rose-500/20 to-pink-500/20 border-rose-500/20",
  };
  const iconColors: Record<string, string> = {
    indigo: "text-indigo-400",
    emerald: "text-emerald-400",
    amber: "text-amber-400",
    violet: "text-violet-400",
    blue: "text-blue-400",
    rose: "text-rose-400",
  };
  return (
    <Card className={`stat-card bg-gradient-to-br ${gradients[color]} border backdrop-blur-sm card-glow`}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between mb-3">
          <div className={`w-9 h-9 rounded-xl icon-gradient flex items-center justify-center`}>
            <Icon className={`w-4 h-4 ${iconColors[color]}`} />
          </div>
          {trend && (
            <div className="flex items-center gap-1 text-emerald-400 text-xs font-semibold">
              <ArrowUpRight className="w-3 h-3" />
              {trend}
            </div>
          )}
        </div>
        <p className="text-2xl font-bold text-foreground tracking-tight">{value}</p>
        <p className="text-xs font-medium text-muted-foreground mt-1">{label}</p>
        {sub && <p className="text-[11px] text-muted-foreground/70 mt-0.5">{sub}</p>}
      </CardContent>
    </Card>
  );
}

/* ─── Stage colours ─── */
const STAGE_COLORS = ["#6366f1","#8b5cf6","#a78bfa","#60a5fa","#34d399","#fbbf24"];

/* ─── Activity icon map ─── */
const ACT_MAP: Record<string, { emoji: string; cls: string }> = {
  lead_created:     { emoji: "👤", cls: "badge-success" },
  lead_updated:     { emoji: "✏️", cls: "badge-info" },
  outreach_sent:    { emoji: "📤", cls: "badge-info" },
  reply_received:   { emoji: "💬", cls: "badge-violet" },
  campaign_launched:{ emoji: "🚀", cls: "badge-warning" },
  affiliate_joined: { emoji: "🤝", cls: "badge-success" },
  post_published:   { emoji: "📝", cls: "badge-slate" },
};

/* ─── Custom Tooltip ─── */
const ChartTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-border rounded-xl px-3 py-2 shadow-lg text-xs">
      <p className="text-muted-foreground mb-1 font-medium">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color }} className="font-semibold">
          {p.value} {p.name}
        </p>
      ))}
    </div>
  );
};

export default function Dashboard() {
  const { data: summary, isLoading: sumLoading } = useGetDashboardSummary();
  const { data: stages, isLoading: stagesLoading } = useGetDashboardFunnelStages();
  const { data: activities, isLoading: actLoading } = useGetRecentActivities({ limit: 8 });

  const stats = summary
    ? [
        { label: "Total Leads", value: summary.totalLeads, icon: Users, sub: `${summary.icpQualified} ICP qualified`, trend: "+12%", color: "indigo" },
        { label: "Outreach Sent", value: summary.outreachSent, icon: Send, sub: "All channels", trend: "+5%", color: "blue" },
        { label: "Reply Rate", value: `${summary.replyRate}%`, icon: TrendingUp, sub: "Target: 30%", trend: "+3%", color: "emerald" },
        { label: "Positive Replies", value: summary.positiveReplies, icon: MessageSquare, sub: "Warm pipeline", trend: "+2", color: "violet" },
        { label: "Active Campaigns", value: summary.activeCampaigns, icon: Megaphone, sub: "Running now", color: "amber" },
        { label: "Posts Published", value: summary.postsPublished, icon: FileText, sub: `${summary.avgEngagement}% avg engagement`, color: "blue" },
        { label: "Pipeline Revenue", value: `$${(summary.totalRevenue / 1000).toFixed(0)}k`, icon: DollarSign, sub: "Estimated value", trend: "+18%", color: "emerald" },
        { label: "Affiliate Rev", value: `$${summary.affiliateRevenue.toFixed(0)}`, icon: Share2, sub: "Via partners", trend: "+8%", color: "violet" },
      ]
    : [];

  return (
    <Layout>
      <div className="space-y-6 animate-in-fast">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">
            Good morning 👋
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Here's your GTM funnel at a glance — all 7 stages, live data.
          </p>
        </div>

        {/* Stat Grid */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          {sumLoading
            ? Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)
            : stats.map((s) => <StatCard key={s.label} {...s} />)}
        </div>

        {/* Charts row */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          {/* Funnel bar chart — spans 3 cols */}
          <Card className="lg:col-span-3 bg-card border-border card-glow">
            <CardHeader className="pb-1 pt-4 px-5">
              <CardTitle className="text-sm font-semibold text-foreground">Funnel Stage Breakdown</CardTitle>
              <p className="text-xs text-muted-foreground">Leads per stage right now</p>
            </CardHeader>
            <CardContent className="px-2 pb-4">
              {stagesLoading ? (
                <Skeleton className="h-52 w-full" />
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart
                    data={stages}
                    layout="vertical"
                    margin={{ left: 0, right: 24, top: 4, bottom: 4 }}
                  >
                    <CartesianGrid horizontal={false} stroke="hsl(216 34% 13%)" strokeDasharray="3 3" />
                    <XAxis
                      type="number"
                      tick={{ fontSize: 11, fill: "#4b5563" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="label"
                      tick={{ fontSize: 11, fill: "#6b7280" }}
                      width={145}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(99,102,241,0.05)" }} />
                    <Bar dataKey="count" radius={[0, 6, 6, 0]} maxBarSize={20}>
                      {(stages ?? []).map((_, i) => (
                        <Cell key={i} fill={STAGE_COLORS[i % STAGE_COLORS.length]} fillOpacity={0.9} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Activity feed — spans 2 cols */}
          <Card className="lg:col-span-2 bg-card border-border card-glow flex flex-col">
            <CardHeader className="pb-1 pt-4 px-5 shrink-0">
              <CardTitle className="text-sm font-semibold text-foreground">Recent Activity</CardTitle>
              <p className="text-xs text-muted-foreground">Latest funnel events</p>
            </CardHeader>
            <CardContent className="flex-1 px-4 pb-4 overflow-y-auto space-y-1">
              {actLoading
                ? Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="flex gap-2 py-1.5 items-center">
                      <Skeleton className="w-6 h-6 rounded-lg shrink-0" />
                      <Skeleton className="h-3 flex-1" />
                    </div>
                  ))
                : (activities ?? []).map((act) => {
                    const meta = ACT_MAP[act.type] ?? { emoji: "•", cls: "badge-slate" };
                    return (
                      <div key={act.id} className="flex items-start gap-3 py-2 border-b border-border/40 last:border-0">
                        <div className="w-7 h-7 rounded-lg bg-secondary flex items-center justify-center shrink-0 text-sm">
                          {meta.emoji}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[12px] text-foreground leading-snug line-clamp-2">
                            {act.description}
                          </p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            {new Date(act.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                          </p>
                        </div>
                        <Badge className={`text-[10px] border shrink-0 px-1.5 capitalize ${meta.cls}`}>
                          {act.entityType}
                        </Badge>
                      </div>
                    );
                  })}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
