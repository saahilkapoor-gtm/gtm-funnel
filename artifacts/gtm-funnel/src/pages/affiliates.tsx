import { useState } from "react";
import { Layout } from "@/components/layout";
import {
  useListAffiliates, useCreateAffiliate, useUpdateAffiliate,
  useGetAffiliateSummary,
  getListAffiliatesQueryKey, getGetAffiliateSummaryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Plus, DollarSign, Users, TrendingUp, Copy, Trophy, Share2 } from "lucide-react";

type AffiliateStatus = "active" | "inactive" | "pending";

const STATUS_BADGE: Record<AffiliateStatus, string> = {
  active:   "badge-success",
  inactive: "badge-slate",
  pending:  "badge-warning",
};

function Avatar({ name }: { name: string }) {
  const initials = name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
  const colors = ["from-indigo-500 to-violet-500","from-emerald-500 to-teal-500","from-amber-500 to-orange-500","from-rose-500 to-pink-500","from-blue-500 to-cyan-500"];
  const idx = name.charCodeAt(0) % colors.length;
  return (
    <div className={`w-9 h-9 rounded-full bg-gradient-to-br ${colors[idx]} flex items-center justify-center text-white text-sm font-bold shrink-0`}>
      {initials}
    </div>
  );
}

const MEDAL = ["🥇","🥈","🥉"];

type FormData = { name: string; email: string; revenueShare: number; lifetimePayout: boolean };
const DEFAULT: FormData = { name: "", email: "", revenueShare: 20, lifetimePayout: false };

export default function Affiliates() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState<FormData>(DEFAULT);

  const { data: affiliates, isLoading } = useListAffiliates();
  const { data: summary } = useGetAffiliateSummary();
  const createAffiliate = useCreateAffiliate({ mutation: { onSuccess: () => { qc.invalidateQueries({ queryKey: getListAffiliatesQueryKey() }); qc.invalidateQueries({ queryKey: getGetAffiliateSummaryQueryKey() }); toast({ title: "Affiliate added" }); setDialogOpen(false); setForm(DEFAULT); } } });
  const updateAffiliate = useUpdateAffiliate({ mutation: { onSuccess: () => { qc.invalidateQueries({ queryKey: getListAffiliatesQueryKey() }); qc.invalidateQueries({ queryKey: getGetAffiliateSummaryQueryKey() }); toast({ title: "Affiliate updated" }); } } });

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast({ title: `Copied ${code}` });
  };

  const maxRevenue = summary?.topAffiliates[0]?.totalEarned ?? 1;

  return (
    <Layout>
      <div className="space-y-5 animate-in-fast">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Affiliate Program</h1>
            <p className="text-sm text-muted-foreground mt-0.5">20% rev share · lifetime payout · zero overhead</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={o => { setDialogOpen(o); if (!o) setForm(DEFAULT); }}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-2 bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/20">
                <Plus className="w-4 h-4" />Add Partner
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md bg-card border-border shadow-2xl">
              <DialogHeader><DialogTitle>Add Affiliate Partner</DialogTitle></DialogHeader>
              <div className="grid gap-3 py-2">
                <div className="grid grid-cols-2 gap-3">
                  <div className="grid gap-1">
                    <Label className="text-xs text-muted-foreground">Full Name</Label>
                    <Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} className="bg-background border-input text-sm" />
                  </div>
                  <div className="grid gap-1">
                    <Label className="text-xs text-muted-foreground">Email</Label>
                    <Input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} className="bg-background border-input text-sm" />
                  </div>
                </div>
                <div className="grid gap-1">
                  <Label className="text-xs text-muted-foreground">Revenue Share (%)</Label>
                  <Input type="number" min={1} max={50} value={form.revenueShare} onChange={e => setForm(p => ({ ...p, revenueShare: Number(e.target.value) }))} className="bg-background border-input text-sm" />
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-secondary">
                  <div>
                    <p className="text-sm font-medium text-foreground">Lifetime Payout</p>
                    <p className="text-xs text-muted-foreground">Partner earns forever, not just first purchase</p>
                  </div>
                  <Switch checked={form.lifetimePayout} onCheckedChange={v => setForm(p => ({ ...p, lifetimePayout: v }))} />
                </div>
                <Button onClick={() => createAffiliate.mutate({ data: form })} disabled={createAffiliate.isPending || !form.name || !form.email} className="bg-primary hover:bg-primary/90 text-white mt-1">
                  Add Partner
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats */}
        {summary && (
          <div className="grid grid-cols-4 gap-3">
            {[
              { label: "Total Partners", value: summary.totalAffiliates, icon: Users, color: "text-blue-400" },
              { label: "Active Partners", value: summary.activeAffiliates, icon: TrendingUp, color: "text-emerald-400" },
              { label: "Total Revenue", value: `$${summary.totalRevenue.toLocaleString()}`, icon: DollarSign, color: "text-emerald-400" },
              { label: "Avg Rev Share", value: `${summary.avgRevenueShare}%`, icon: Share2, color: "text-violet-400" },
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

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Leaderboard */}
          {summary && summary.topAffiliates.length > 0 && (
            <Card className="bg-card border-border card-glow">
              <CardHeader className="pb-2 pt-4 px-5">
                <div className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  <CardTitle className="text-sm font-semibold text-foreground">Top Partners</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="px-5 pb-4 space-y-3">
                {summary.topAffiliates.map((a, i) => (
                  <div key={a.id} className="flex items-center gap-3">
                    <span className="text-base w-5 shrink-0">{MEDAL[i] ?? `${i + 1}`}</span>
                    <Avatar name={a.name} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">{a.name}</p>
                      <div className="h-1.5 bg-secondary rounded-full mt-1 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${(a.totalEarned / maxRevenue) * 100}%`, background: "linear-gradient(90deg,#6366f1,#8b5cf6)" }}
                        />
                      </div>
                    </div>
                    <span className="text-sm font-bold text-emerald-400 shrink-0">${a.totalEarned.toLocaleString()}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Full table */}
          <Card className="lg:col-span-2 bg-card border-border card-glow overflow-hidden">
            <CardContent className="p-0">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-secondary/30">
                    {["Partner","Share","Refs","Earned","Type","Code","Status",""].map(h => (
                      <th key={h} className="text-left px-4 py-3 text-[11px] text-muted-foreground font-semibold uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {isLoading
                    ? Array.from({ length: 4 }).map((_, i) => (
                        <tr key={i} className="border-b border-border/40">
                          {Array.from({ length: 8 }).map((_, j) => <td key={j} className="px-4 py-3"><Skeleton className="h-4 w-12" /></td>)}
                        </tr>
                      ))
                    : (affiliates ?? []).length === 0
                    ? <tr><td colSpan={8} className="px-4 py-12 text-center text-muted-foreground text-sm">No affiliates yet.</td></tr>
                    : (affiliates ?? []).map(a => (
                        <tr key={a.id} className="border-b border-border/40 table-row-hover transition-colors">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2.5">
                              <Avatar name={a.name} />
                              <div>
                                <p className="font-semibold text-foreground text-sm leading-none">{a.name}</p>
                                <p className="text-[11px] text-muted-foreground mt-0.5">{a.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-sm font-semibold text-foreground">{a.revenueShare}%</td>
                          <td className="px-4 py-3 text-sm text-foreground">{a.referrals}</td>
                          <td className="px-4 py-3 text-sm font-bold text-emerald-400">${a.totalEarned.toLocaleString()}</td>
                          <td className="px-4 py-3">
                            <Badge className={`text-[11px] border px-2 py-0.5 ${a.lifetimePayout ? "badge-violet" : "badge-slate"}`}>
                              {a.lifetimePayout ? "Lifetime" : "Standard"}
                            </Badge>
                          </td>
                          <td className="px-4 py-3">
                            <button
                              onClick={() => copyCode(a.referralCode)}
                              className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground hover:text-primary transition-colors group"
                            >
                              {a.referralCode}
                              <Copy className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </button>
                          </td>
                          <td className="px-4 py-3">
                            <Select value={a.status} onValueChange={v => updateAffiliate.mutate({ id: a.id, data: { status: v as AffiliateStatus } })}>
                              <SelectTrigger className="w-24 h-7 text-xs bg-secondary border-border"><SelectValue /></SelectTrigger>
                              <SelectContent>{(["active","inactive","pending"] as AffiliateStatus[]).map(s => <SelectItem key={s} value={s} className="text-xs capitalize">{s}</SelectItem>)}</SelectContent>
                            </Select>
                          </td>
                          <td className="px-4 py-3">
                            <Badge className={`text-[11px] border capitalize px-2 py-0.5 ${STATUS_BADGE[a.status as AffiliateStatus]}`}>{a.status}</Badge>
                          </td>
                        </tr>
                      ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
