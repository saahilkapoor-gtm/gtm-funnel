import { useState } from "react";
import { Layout } from "@/components/layout";
import {
  useListCampaigns, useCreateCampaign, useUpdateCampaign, useDeleteCampaign,
  useGetCampaignPerformance,
  getListCampaignsQueryKey, getGetCampaignPerformanceQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, Mail, Megaphone, BarChart3, TrendingUp, ArrowUpRight } from "lucide-react";

type CampaignStatus = "active" | "paused" | "completed" | "draft";
type CampaignType = "cold_email" | "newsletter" | "ads";

const STATUS_BADGE: Record<CampaignStatus, string> = {
  draft:     "badge-slate",
  active:    "badge-success",
  paused:    "badge-warning",
  completed: "badge-info",
};
const TYPE_ICON: Record<CampaignType, React.ElementType> = {
  cold_email: Mail, newsletter: Megaphone, ads: BarChart3,
};
const TYPE_COLOR: Record<CampaignType, string> = {
  cold_email: "text-blue-400", newsletter: "text-violet-400", ads: "text-amber-400",
};

type FormData = { name: string; type: CampaignType; status: CampaignStatus; budget: string };
const DEFAULT: FormData = { name: "", type: "cold_email", status: "draft", budget: "" };

export default function Campaigns() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [typeFilter, setTypeFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState<FormData>(DEFAULT);

  const { data: campaigns, isLoading } = useListCampaigns(typeFilter !== "all" ? { type: typeFilter as CampaignType } : {});
  const { data: perf } = useGetCampaignPerformance();

  const createCampaign = useCreateCampaign({ mutation: { onSuccess: () => { qc.invalidateQueries({ queryKey: getListCampaignsQueryKey() }); qc.invalidateQueries({ queryKey: getGetCampaignPerformanceQueryKey() }); toast({ title: "Campaign created" }); setDialogOpen(false); setForm(DEFAULT); } } });
  const updateCampaign = useUpdateCampaign({ mutation: { onSuccess: () => { qc.invalidateQueries({ queryKey: getListCampaignsQueryKey() }); qc.invalidateQueries({ queryKey: getGetCampaignPerformanceQueryKey() }); toast({ title: "Campaign updated" }); } } });
  const deleteCampaign = useDeleteCampaign({ mutation: { onSuccess: () => { qc.invalidateQueries({ queryKey: getListCampaignsQueryKey() }); toast({ title: "Campaign deleted" }); } } });

  return (
    <Layout>
      <div className="space-y-5 animate-in-fast">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Campaigns</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Cold email · Newsletter · Ads — unified view</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={o => { setDialogOpen(o); if (!o) setForm(DEFAULT); }}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-2 bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/20">
                <Plus className="w-4 h-4" />New Campaign
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md bg-card border-border shadow-2xl">
              <DialogHeader><DialogTitle>New Campaign</DialogTitle></DialogHeader>
              <div className="grid gap-3 py-2">
                <div className="grid gap-1">
                  <Label className="text-xs text-muted-foreground">Campaign Name</Label>
                  <Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} className="bg-background border-input text-sm" placeholder="Q3 Cold Outreach — VP Marketing" />
                </div>
                <div className="grid gap-1">
                  <Label className="text-xs text-muted-foreground">Type</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["cold_email","newsletter","ads"] as CampaignType[]).map(t => {
                      const Icon = TYPE_ICON[t];
                      return (
                        <button
                          key={t}
                          onClick={() => setForm(p => ({ ...p, type: t }))}
                          className={`flex flex-col items-center gap-1.5 p-2.5 rounded-lg border text-xs font-medium transition-all ${
                            form.type === t ? "bg-primary/10 border-primary/40 text-primary" : "bg-background border-input text-muted-foreground hover:border-border"
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          <span>{t.replace(/_/g," ")}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="grid gap-1">
                    <Label className="text-xs text-muted-foreground">Status</Label>
                    <Select value={form.status} onValueChange={v => setForm(p => ({ ...p, status: v as CampaignStatus }))}>
                      <SelectTrigger className="bg-background border-input text-sm"><SelectValue /></SelectTrigger>
                      <SelectContent>{(["draft","active","paused","completed"] as CampaignStatus[]).map(s => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-1">
                    <Label className="text-xs text-muted-foreground">Budget ($)</Label>
                    <Input type="number" value={form.budget} onChange={e => setForm(p => ({ ...p, budget: e.target.value }))} className="bg-background border-input text-sm" placeholder="Optional" />
                  </div>
                </div>
                <Button onClick={() => createCampaign.mutate({ data: { name: form.name, type: form.type, status: form.status, budget: form.budget ? Number(form.budget) : undefined } })} disabled={createCampaign.isPending || !form.name} className="bg-primary hover:bg-primary/90 text-white mt-1">
                  Create Campaign
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Performance summary */}
        {perf && (
          <div className="grid grid-cols-4 gap-3">
            {[
              { label: "Total Sent", value: perf.totalSent.toLocaleString(), icon: Mail, color: "text-blue-400", trend: true },
              { label: "Total Replies", value: perf.totalReplies.toLocaleString(), icon: TrendingUp, color: "text-emerald-400", trend: true },
              { label: "Avg Reply Rate", value: `${perf.avgReplyRate}%`, icon: BarChart3, color: "text-violet-400", trend: true },
              { label: "Conversions", value: perf.totalConversions, icon: ArrowUpRight, color: "text-amber-400", trend: true },
            ].map(({ label, value, icon: Icon, color }) => (
              <Card key={label} className="bg-card border-border card-glow">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl icon-gradient flex items-center justify-center shrink-0">
                    <Icon className={`w-4 h-4 ${color}`} />
                  </div>
                  <div>
                    <p className="text-xl font-bold text-foreground leading-none">{value}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Filter */}
        <div className="flex gap-3 items-center">
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-36 bg-card border-border text-sm h-9"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              <SelectItem value="cold_email">Cold Email</SelectItem>
              <SelectItem value="newsletter">Newsletter</SelectItem>
              <SelectItem value="ads">Ads</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        <Card className="bg-card border-border card-glow overflow-hidden">
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary/30">
                  {["Campaign","Type","Status","Sent","Reply Rate","Conv. Rate","Budget","Actions"].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-[11px] text-muted-foreground font-semibold uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading
                  ? Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i} className="border-b border-border/40">
                        {Array.from({ length: 8 }).map((_, j) => <td key={j} className="px-4 py-3.5"><Skeleton className="h-4 w-16" /></td>)}
                      </tr>
                    ))
                  : (campaigns ?? []).length === 0
                  ? <tr><td colSpan={8} className="px-4 py-16 text-center text-muted-foreground text-sm">No campaigns yet.</td></tr>
                  : (campaigns ?? []).map(c => {
                      const Icon = TYPE_ICON[c.type as CampaignType];
                      const iconColor = TYPE_COLOR[c.type as CampaignType];
                      const replyPct = Math.min(100, c.replyRate);
                      return (
                        <tr key={c.id} className="border-b border-border/40 table-row-hover transition-colors">
                          <td className="px-4 py-3.5">
                            <p className="font-semibold text-foreground text-sm truncate max-w-[180px]">{c.name}</p>
                          </td>
                          <td className="px-4 py-3.5">
                            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                              <Icon className={`w-3.5 h-3.5 ${iconColor}`} />
                              <span className="capitalize">{c.type.replace(/_/g," ")}</span>
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            <Badge className={`text-[11px] border capitalize px-2 py-0.5 ${STATUS_BADGE[c.status as CampaignStatus]}`}>{c.status}</Badge>
                          </td>
                          <td className="px-4 py-3.5 text-sm font-medium text-foreground">{c.totalSent.toLocaleString()}</td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-2">
                              <div className="w-14 h-1.5 bg-secondary rounded-full overflow-hidden">
                                <div className="h-full rounded-full" style={{ width: `${replyPct}%`, background: "linear-gradient(90deg,#6366f1,#8b5cf6)" }} />
                              </div>
                              <span className="text-xs font-semibold text-foreground">{c.replyRate}%</span>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-sm text-foreground">{c.conversionRate}%</td>
                          <td className="px-4 py-3.5 text-xs text-muted-foreground">{c.budget ? `$${c.budget.toLocaleString()}` : "—"}</td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-1.5">
                              <Select value={c.status} onValueChange={v => updateCampaign.mutate({ id: c.id, data: { status: v as CampaignStatus } })}>
                                <SelectTrigger className="w-24 h-7 text-xs bg-secondary border-border"><SelectValue /></SelectTrigger>
                                <SelectContent>{(["draft","active","paused","completed"] as CampaignStatus[]).map(s => <SelectItem key={s} value={s} className="text-xs capitalize">{s}</SelectItem>)}</SelectContent>
                              </Select>
                              <button onClick={() => deleteCampaign.mutate({ id: c.id })} className="w-7 h-7 rounded-lg hover:bg-rose-500/10 flex items-center justify-center transition-colors">
                                <Trash2 className="w-3 h-3 text-muted-foreground hover:text-rose-400" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
