import { useState } from "react";
import { Layout } from "@/components/layout";
import {
  useListLeads, useCreateLead, useUpdateLead, useDeleteLead, getListLeadsQueryKey,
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
import { Plus, Trash2, Edit2, ExternalLink, Search, Users } from "lucide-react";

type LeadStage = "new" | "contacted" | "replied" | "qualified" | "converted" | "lost";
type LeadSource = "linkedin_profile_view" | "post_engagement" | "referral" | "cold_email" | "affiliate" | "ads" | "quiz";

const STAGE_BADGE: Record<LeadStage, string> = {
  new:       "badge-slate",
  contacted: "badge-info",
  replied:   "badge-warning",
  qualified: "badge-violet",
  converted: "badge-success",
  lost:      "badge-danger",
};

const ICP_COLOR = (s: number) =>
  s >= 80 ? "text-emerald-400" : s >= 60 ? "text-amber-400" : "text-rose-400";

const ICP_BG = (s: number) =>
  s >= 80 ? "bg-emerald-400/10" : s >= 60 ? "bg-amber-400/10" : "bg-rose-400/10";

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

type FormData = {
  name: string; email: string; company: string; title: string;
  linkedinUrl: string; stage: LeadStage; icpScore: number; source: LeadSource; notes: string;
};
const DEFAULT: FormData = {
  name: "", email: "", company: "", title: "", linkedinUrl: "",
  stage: "new", icpScore: 50, source: "post_engagement", notes: "",
};

const STAGES: LeadStage[] = ["new","contacted","replied","qualified","converted","lost"];
const SOURCES: LeadSource[] = ["linkedin_profile_view","post_engagement","referral","cold_email","affiliate","ads","quiz"];

export default function Leads() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<FormData>(DEFAULT);

  const { data: leads, isLoading } = useListLeads(stageFilter !== "all" ? { stage: stageFilter as LeadStage } : {});
  const createLead = useCreateLead({ mutation: { onSuccess: () => { qc.invalidateQueries({ queryKey: getListLeadsQueryKey() }); toast({ title: "Lead added" }); setDialogOpen(false); setForm(DEFAULT); } } });
  const updateLead = useUpdateLead({ mutation: { onSuccess: () => { qc.invalidateQueries({ queryKey: getListLeadsQueryKey() }); toast({ title: "Lead updated" }); setDialogOpen(false); setEditId(null); setForm(DEFAULT); } } });
  const deleteLead = useDeleteLead({ mutation: { onSuccess: () => { qc.invalidateQueries({ queryKey: getListLeadsQueryKey() }); toast({ title: "Lead removed" }); } } });

  const filtered = (leads ?? []).filter(l =>
    l.name.toLowerCase().includes(search.toLowerCase()) ||
    l.company.toLowerCase().includes(search.toLowerCase()) ||
    l.email.toLowerCase().includes(search.toLowerCase())
  );

  const openEdit = (l: NonNullable<typeof leads>[0]) => {
    setEditId(l.id);
    setForm({ name: l.name, email: l.email, company: l.company, title: l.title, linkedinUrl: l.linkedinUrl ?? "", stage: l.stage as LeadStage, icpScore: l.icpScore, source: l.source as LeadSource, notes: l.notes ?? "" });
    setDialogOpen(true);
  };

  const f = (k: keyof FormData) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(p => ({ ...p, [k]: k === "icpScore" ? Number(e.target.value) : e.target.value }));

  return (
    <Layout>
      <div className="space-y-5 animate-in-fast">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Lead Pipeline</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Signal-based outbound · {filtered.length} prospects tracked
            </p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={o => { setDialogOpen(o); if (!o) { setEditId(null); setForm(DEFAULT); } }}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-2 bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/20">
                <Plus className="w-4 h-4" />Add Lead
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md bg-card border-border shadow-2xl">
              <DialogHeader>
                <DialogTitle className="text-foreground">{editId ? "Edit Lead" : "Add New Lead"}</DialogTitle>
              </DialogHeader>
              <div className="grid gap-3 py-2">
                <div className="grid grid-cols-2 gap-3">
                  {(["name","email"] as const).map(field => (
                    <div key={field} className={`grid gap-1 ${field === "email" ? "" : ""}`}>
                      <Label className="text-xs text-muted-foreground capitalize">{field}</Label>
                      <Input value={form[field]} onChange={f(field)} className="bg-background border-input text-sm" />
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {(["company","title"] as const).map(field => (
                    <div key={field} className="grid gap-1">
                      <Label className="text-xs text-muted-foreground capitalize">{field}</Label>
                      <Input value={form[field]} onChange={f(field)} className="bg-background border-input text-sm" />
                    </div>
                  ))}
                </div>
                <div className="grid gap-1">
                  <Label className="text-xs text-muted-foreground">LinkedIn URL</Label>
                  <Input value={form.linkedinUrl} onChange={f("linkedinUrl")} className="bg-background border-input text-sm" placeholder="https://linkedin.com/in/..." />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="grid gap-1 col-span-1">
                    <Label className="text-xs text-muted-foreground">Stage</Label>
                    <Select value={form.stage} onValueChange={v => setForm(p => ({ ...p, stage: v as LeadStage }))}>
                      <SelectTrigger className="bg-background border-input text-sm"><SelectValue /></SelectTrigger>
                      <SelectContent>{STAGES.map(s => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-1 col-span-1">
                    <Label className="text-xs text-muted-foreground">ICP Score</Label>
                    <Input type="number" min={0} max={100} value={form.icpScore} onChange={f("icpScore")} className="bg-background border-input text-sm" />
                  </div>
                  <div className="grid gap-1 col-span-1">
                    <Label className="text-xs text-muted-foreground">Source</Label>
                    <Select value={form.source} onValueChange={v => setForm(p => ({ ...p, source: v as LeadSource }))}>
                      <SelectTrigger className="bg-background border-input text-sm"><SelectValue /></SelectTrigger>
                      <SelectContent>{SOURCES.map(s => <SelectItem key={s} value={s}>{s.replace(/_/g," ")}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid gap-1">
                  <Label className="text-xs text-muted-foreground">Notes</Label>
                  <Input value={form.notes} onChange={f("notes")} className="bg-background border-input text-sm" placeholder="Optional notes..." />
                </div>
                <Button
                  onClick={() => editId ? updateLead.mutate({ id: editId, data: form }) : createLead.mutate({ data: { ...form, linkedinUrl: form.linkedinUrl || undefined, notes: form.notes || undefined } })}
                  disabled={createLead.isPending || updateLead.isPending}
                  className="bg-primary hover:bg-primary/90 text-white mt-1"
                >
                  {editId ? "Save Changes" : "Add Lead"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Filters */}
        <div className="flex gap-3 items-center">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <Input placeholder="Search name, company, email…" value={search} onChange={e => setSearch(e.target.value)} className="pl-9 bg-card border-border text-sm h-9" />
          </div>
          <Select value={stageFilter} onValueChange={setStageFilter}>
            <SelectTrigger className="w-36 bg-card border-border text-sm h-9"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All stages</SelectItem>
              {STAGES.map(s => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}
            </SelectContent>
          </Select>
          {filtered.length > 0 && (
            <span className="text-xs text-muted-foreground ml-auto">{filtered.length} lead{filtered.length !== 1 ? "s" : ""}</span>
          )}
        </div>

        {/* Table */}
        <Card className="bg-card border-border card-glow overflow-hidden">
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary/30">
                  {["Lead","Title","Stage","ICP","Source","Actions"].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-[11px] text-muted-foreground font-semibold uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading
                  ? Array.from({ length: 6 }).map((_, i) => (
                      <tr key={i} className="border-b border-border/40">
                        {Array.from({ length: 6 }).map((_, j) => <td key={j} className="px-4 py-3.5"><Skeleton className="h-4 w-20" /></td>)}
                      </tr>
                    ))
                  : filtered.length === 0
                  ? (
                      <tr><td colSpan={6} className="px-4 py-16 text-center">
                        <div className="flex flex-col items-center gap-2">
                          <Users className="w-8 h-8 text-muted-foreground/40" />
                          <p className="text-sm text-muted-foreground">No leads found</p>
                          <p className="text-xs text-muted-foreground/60">Add your first lead using the button above</p>
                        </div>
                      </td></tr>
                    )
                  : filtered.map(l => (
                      <tr key={l.id} className="border-b border-border/40 table-row-hover transition-colors">
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            <Avatar name={l.name} />
                            <div>
                              <div className="flex items-center gap-1.5">
                                <p className="font-semibold text-foreground text-sm leading-none">{l.name}</p>
                                {l.linkedinUrl && (
                                  <a href={l.linkedinUrl} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                )}
                              </div>
                              <p className="text-xs text-muted-foreground mt-0.5">{l.email}</p>
                              <p className="text-xs text-muted-foreground/60">{l.company}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-muted-foreground">{l.title}</td>
                        <td className="px-4 py-3.5">
                          <Badge className={`text-[11px] border capitalize px-2 py-0.5 ${STAGE_BADGE[l.stage as LeadStage]}`}>
                            {l.stage}
                          </Badge>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full ${ICP_BG(l.icpScore)}`}>
                            <span className={`font-bold text-sm leading-none ${ICP_COLOR(l.icpScore)}`}>{l.icpScore}</span>
                            <span className="text-[10px] text-muted-foreground">/100</span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-muted-foreground capitalize">{l.source.replace(/_/g," ")}</td>
                        <td className="px-4 py-3.5">
                          <div className="flex gap-1.5">
                            <button
                              onClick={() => openEdit(l)}
                              className="w-7 h-7 rounded-lg bg-secondary hover:bg-accent flex items-center justify-center transition-colors"
                            >
                              <Edit2 className="w-3 h-3 text-muted-foreground" />
                            </button>
                            <button
                              onClick={() => deleteLead.mutate({ id: l.id })}
                              className="w-7 h-7 rounded-lg hover:bg-rose-500/10 flex items-center justify-center transition-colors"
                            >
                              <Trash2 className="w-3 h-3 text-muted-foreground hover:text-rose-400" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
