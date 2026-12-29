import { useState } from "react";
import { Layout } from "@/components/layout";
import {
  useListOutreach, useCreateOutreach, useUpdateOutreach, useGetOutreachStats,
  useGenerateOutreachMessage, useListLeads,
  getListOutreachQueryKey, getGetOutreachStatsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Plus, Sparkles, Send, MessageSquare, ThumbsUp } from "lucide-react";

type OutreachStatus = "pending" | "sent" | "replied" | "positive" | "negative";
type OutreachType = "linkedin" | "email";

const STATUS_BADGE: Record<OutreachStatus, string> = {
  pending:  "badge-slate",
  sent:     "badge-info",
  replied:  "badge-warning",
  positive: "badge-success",
  negative: "badge-danger",
};

const CHANNEL_ICON: Record<OutreachType, string> = {
  linkedin: "in",
  email: "@",
};

function Avatar({ name }: { name: string }) {
  const initials = name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
  const colors = ["from-indigo-500 to-violet-500","from-emerald-500 to-teal-500","from-amber-500 to-orange-500","from-rose-500 to-pink-500","from-blue-500 to-cyan-500"];
  const idx = name.charCodeAt(0) % colors.length;
  return (
    <div className={`w-8 h-8 rounded-full bg-gradient-to-br ${colors[idx]} flex items-center justify-center text-white text-xs font-bold shrink-0`}>
      {initials}
    </div>
  );
}

type FormData = { leadId: string; type: OutreachType; messageContent: string; aiGenerated: boolean; status: OutreachStatus };
const DEFAULT: FormData = { leadId: "", type: "linkedin", messageContent: "", aiGenerated: false, status: "pending" };

const STATUSES: OutreachStatus[] = ["pending","sent","replied","positive","negative"];

export default function Outreach() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState<FormData>(DEFAULT);
  const [generating, setGenerating] = useState(false);

  const { data: outreach, isLoading } = useListOutreach(statusFilter !== "all" ? { status: statusFilter as OutreachStatus } : {});
  const { data: stats } = useGetOutreachStats();
  const { data: leads } = useListLeads();
  const createOutreach = useCreateOutreach({ mutation: { onSuccess: () => { qc.invalidateQueries({ queryKey: getListOutreachQueryKey() }); qc.invalidateQueries({ queryKey: getGetOutreachStatsQueryKey() }); toast({ title: "Outreach created" }); setDialogOpen(false); setForm(DEFAULT); } } });
  const updateOutreach = useUpdateOutreach({ mutation: { onSuccess: () => { qc.invalidateQueries({ queryKey: getListOutreachQueryKey() }); qc.invalidateQueries({ queryKey: getGetOutreachStatsQueryKey() }); toast({ title: "Status updated" }); } } });
  const generateMessage = useGenerateOutreachMessage();

  const selectedLead = (leads ?? []).find(l => l.id === Number(form.leadId));

  const handleGenerate = async () => {
    if (!selectedLead) return;
    setGenerating(true);
    try {
      const result = await generateMessage.mutateAsync({
        data: { leadName: selectedLead.name, leadTitle: selectedLead.title, company: selectedLead.company, type: form.type }
      });
      setForm(p => ({ ...p, messageContent: result.message, aiGenerated: true }));
    } finally {
      setGenerating(false);
    }
  };

  const statCards = stats ? [
    { label: "Sent", value: stats.totalSent, icon: Send, color: "text-blue-400" },
    { label: "Replied", value: stats.replied, icon: MessageSquare, color: "text-amber-400" },
    { label: "Reply Rate", value: `${stats.replyRate}%`, icon: ThumbsUp, color: "text-emerald-400" },
    { label: "Positive", value: stats.positiveReplies, icon: ThumbsUp, color: "text-violet-400" },
  ] : [];

  return (
    <Layout>
      <div className="space-y-5 animate-in-fast">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Personalized Outreach</h1>
            <p className="text-sm text-muted-foreground mt-0.5">AI-written messages · 30%+ reply rate target</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={o => { setDialogOpen(o); if (!o) setForm(DEFAULT); }}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-2 bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/20">
                <Plus className="w-4 h-4" />New Message
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg bg-card border-border shadow-2xl">
              <DialogHeader><DialogTitle>New Outreach Message</DialogTitle></DialogHeader>
              <div className="grid gap-3 py-2">
                <div className="grid gap-1">
                  <Label className="text-xs text-muted-foreground">Lead</Label>
                  <Select value={form.leadId} onValueChange={v => setForm(p => ({ ...p, leadId: v }))}>
                    <SelectTrigger className="bg-background border-input text-sm"><SelectValue placeholder="Select a lead…" /></SelectTrigger>
                    <SelectContent>
                      {(leads ?? []).map(l => <SelectItem key={l.id} value={String(l.id)}>{l.name} — {l.company}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-1">
                  <Label className="text-xs text-muted-foreground">Channel</Label>
                  <div className="flex gap-2">
                    {(["linkedin","email"] as OutreachType[]).map(t => (
                      <button
                        key={t}
                        onClick={() => setForm(p => ({ ...p, type: t }))}
                        className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-all ${
                          form.type === t
                            ? "bg-primary/10 border-primary/40 text-primary"
                            : "bg-background border-input text-muted-foreground hover:border-border"
                        }`}
                      >
                        {t === "linkedin" ? "LinkedIn DM" : "Email"}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid gap-1">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs text-muted-foreground">Message</Label>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-6 text-xs gap-1.5 border-border hover:border-primary/40 hover:bg-primary/5"
                      onClick={handleGenerate}
                      disabled={!selectedLead || generating}
                    >
                      <Sparkles className="w-3 h-3 text-primary" />
                      {generating ? "Generating…" : "AI Generate"}
                    </Button>
                  </div>
                  <Textarea
                    value={form.messageContent}
                    onChange={e => setForm(p => ({ ...p, messageContent: e.target.value }))}
                    className="bg-background border-input text-sm min-h-32 resize-none"
                    placeholder="Write your message or click AI Generate…"
                  />
                  {form.aiGenerated && (
                    <div className="flex items-center gap-1.5 text-xs text-primary">
                      <Sparkles className="w-3 h-3" /> AI-generated and ready to personalise
                    </div>
                  )}
                </div>
                <div className="grid gap-1">
                  <Label className="text-xs text-muted-foreground">Initial Status</Label>
                  <Select value={form.status} onValueChange={v => setForm(p => ({ ...p, status: v as OutreachStatus }))}>
                    <SelectTrigger className="bg-background border-input text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>{STATUSES.map(s => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <Button
                  onClick={() => createOutreach.mutate({ data: { leadId: Number(form.leadId), type: form.type, messageContent: form.messageContent, aiGenerated: form.aiGenerated, status: form.status } })}
                  disabled={createOutreach.isPending || !form.leadId || !form.messageContent}
                  className="bg-primary hover:bg-primary/90 text-white mt-1"
                >
                  Create Outreach
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats */}
        {statCards.length > 0 && (
          <div className="grid grid-cols-4 gap-3">
            {statCards.map(({ label, value, icon: Icon, color }) => (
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
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40 bg-card border-border text-sm h-9"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {STATUSES.map(s => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}
            </SelectContent>
          </Select>
          {(outreach ?? []).length > 0 && (
            <span className="text-xs text-muted-foreground ml-auto">{(outreach ?? []).length} message{(outreach ?? []).length !== 1 ? "s" : ""}</span>
          )}
        </div>

        {/* Cards */}
        <div className="grid gap-3">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 w-full rounded-xl" />)
            : (outreach ?? []).length === 0
            ? (
                <Card className="bg-card border-border">
                  <CardContent className="py-16 flex flex-col items-center gap-2">
                    <Send className="w-8 h-8 text-muted-foreground/40" />
                    <p className="text-sm text-muted-foreground">No messages yet</p>
                    <p className="text-xs text-muted-foreground/60">Create your first personalised outreach above</p>
                  </CardContent>
                </Card>
              )
            : (outreach ?? []).map(o => (
                <Card key={o.id} className="bg-card border-border card-glow">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <Avatar name={o.leadName} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className="font-semibold text-sm text-foreground">{o.leadName}</span>
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-secondary text-muted-foreground uppercase tracking-wide">
                            {CHANNEL_ICON[o.type as OutreachType]}
                          </span>
                          <Badge className={`text-[11px] border capitalize px-2 py-0.5 ${STATUS_BADGE[o.status as OutreachStatus]}`}>{o.status}</Badge>
                          {o.aiGenerated && (
                            <span className="flex items-center gap-1 text-[11px] text-primary">
                              <Sparkles className="w-2.5 h-2.5" />AI
                            </span>
                          )}
                          <span className="text-[11px] text-muted-foreground/60 ml-auto">
                            {new Date(o.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                          </span>
                        </div>
                        <p className="text-[13px] text-muted-foreground leading-relaxed line-clamp-2">{o.messageContent}</p>
                      </div>
                      <Select value={o.status} onValueChange={v => updateOutreach.mutate({ id: o.id, data: { status: v as OutreachStatus } })}>
                        <SelectTrigger className="w-28 h-8 text-xs bg-secondary border-border shrink-0">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STATUSES.map(s => <SelectItem key={s} value={s} className="text-xs capitalize">{s}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>
              ))}
        </div>
      </div>
    </Layout>
  );
}
