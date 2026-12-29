import { useState } from "react";
import { Layout } from "@/components/layout";
import {
  useListPosts, useCreatePost, useUpdatePost, useDeletePost, getListPostsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, Eye, ThumbsUp, MessageSquare, Share2, TrendingUp, PenTool, Edit2 } from "lucide-react";

type PostStatus = "draft" | "scheduled" | "published";
type FunnelStage = "awareness" | "consideration" | "decision";

const STATUS_BADGE: Record<PostStatus, string> = {
  draft:     "badge-slate",
  scheduled: "badge-warning",
  published: "badge-success",
};
const STAGE_BADGE: Record<FunnelStage, string> = {
  awareness:     "badge-info",
  consideration: "badge-violet",
  decision:      "badge-violet",
};

type FormData = { content: string; status: PostStatus; funnelStage: FunnelStage; scheduledAt: string };
const DEFAULT: FormData = { content: "", status: "draft", funnelStage: "awareness", scheduledAt: "" };

export default function Content() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<FormData>(DEFAULT);

  const { data: posts, isLoading } = useListPosts(statusFilter !== "all" ? { status: statusFilter as PostStatus } : {});
  const createPost = useCreatePost({ mutation: { onSuccess: () => { qc.invalidateQueries({ queryKey: getListPostsQueryKey() }); toast({ title: "Post created" }); setDialogOpen(false); setForm(DEFAULT); } } });
  const updatePost = useUpdatePost({ mutation: { onSuccess: () => { qc.invalidateQueries({ queryKey: getListPostsQueryKey() }); toast({ title: "Post updated" }); setDialogOpen(false); setEditId(null); setForm(DEFAULT); } } });
  const deletePost = useDeletePost({ mutation: { onSuccess: () => { qc.invalidateQueries({ queryKey: getListPostsQueryKey() }); toast({ title: "Post deleted" }); } } });

  const published = (posts ?? []).filter(p => p.status === "published");
  const totalViews = published.reduce((s, p) => s + p.views, 0);
  const totalLikes = published.reduce((s, p) => s + p.likes, 0);
  const avgEng = published.length > 0
    ? (published.reduce((s, p) => s + p.engagementRate, 0) / published.length).toFixed(1)
    : "0";

  const openEdit = (p: NonNullable<typeof posts>[0]) => {
    setEditId(p.id);
    setForm({ content: p.content, status: p.status as PostStatus, funnelStage: p.funnelStage as FunnelStage, scheduledAt: p.scheduledAt ?? "" });
    setDialogOpen(true);
  };

  const handleSave = () => {
    const payload = { ...form, scheduledAt: form.scheduledAt || undefined };
    editId ? updatePost.mutate({ id: editId, data: payload }) : createPost.mutate({ data: payload });
  };

  return (
    <Layout>
      <div className="space-y-5 animate-in-fast">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Content Machine</h1>
            <p className="text-sm text-muted-foreground mt-0.5">LinkedIn posts · 6–7× per week · all funnel stages</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={o => { setDialogOpen(o); if (!o) { setEditId(null); setForm(DEFAULT); } }}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-2 bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/20">
                <Plus className="w-4 h-4" />New Post
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg bg-card border-border shadow-2xl">
              <DialogHeader><DialogTitle>{editId ? "Edit Post" : "New LinkedIn Post"}</DialogTitle></DialogHeader>
              <div className="grid gap-3 py-2">
                <div className="grid gap-1">
                  <Label className="text-xs text-muted-foreground">Content</Label>
                  <Textarea
                    value={form.content}
                    onChange={e => setForm(p => ({ ...p, content: e.target.value }))}
                    className="bg-background border-input text-sm min-h-36 resize-none"
                    placeholder="Write your LinkedIn post here…"
                  />
                  <p className="text-[11px] text-muted-foreground text-right">{form.content.length} chars</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="grid gap-1">
                    <Label className="text-xs text-muted-foreground">Status</Label>
                    <Select value={form.status} onValueChange={v => setForm(p => ({ ...p, status: v as PostStatus }))}>
                      <SelectTrigger className="bg-background border-input text-sm"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {(["draft","scheduled","published"] as PostStatus[]).map(s => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-1">
                    <Label className="text-xs text-muted-foreground">Funnel Stage</Label>
                    <Select value={form.funnelStage} onValueChange={v => setForm(p => ({ ...p, funnelStage: v as FunnelStage }))}>
                      <SelectTrigger className="bg-background border-input text-sm"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {(["awareness","consideration","decision"] as FunnelStage[]).map(s => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                {form.status === "scheduled" && (
                  <div className="grid gap-1">
                    <Label className="text-xs text-muted-foreground">Schedule Date & Time</Label>
                    <Input type="datetime-local" value={form.scheduledAt} onChange={e => setForm(p => ({ ...p, scheduledAt: e.target.value }))} className="bg-background border-input text-sm" />
                  </div>
                )}
                <Button onClick={handleSave} disabled={createPost.isPending || updatePost.isPending || !form.content} className="bg-primary hover:bg-primary/90 text-white mt-1">
                  {editId ? "Save Changes" : "Create Post"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: "Total Views", value: totalViews.toLocaleString(), icon: Eye, color: "text-blue-400" },
            { label: "Total Likes", value: totalLikes.toLocaleString(), icon: ThumbsUp, color: "text-rose-400" },
            { label: "Published", value: published.length, icon: Share2, color: "text-emerald-400" },
            { label: "Avg Engagement", value: `${avgEng}%`, icon: TrendingUp, color: "text-violet-400" },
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

        {/* Filter */}
        <div className="flex gap-3 items-center">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-36 bg-card border-border text-sm h-9"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All posts</SelectItem>
              {(["draft","scheduled","published"] as PostStatus[]).map(s => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}
            </SelectContent>
          </Select>
          {(posts ?? []).length > 0 && (
            <span className="text-xs text-muted-foreground ml-auto">{(posts ?? []).length} post{(posts ?? []).length !== 1 ? "s" : ""}</span>
          )}
        </div>

        {/* Post cards */}
        <div className="grid gap-3">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-36 w-full rounded-xl" />)
            : (posts ?? []).length === 0
            ? (
                <Card className="bg-card border-border">
                  <CardContent className="py-16 flex flex-col items-center gap-2">
                    <PenTool className="w-8 h-8 text-muted-foreground/40" />
                    <p className="text-sm text-muted-foreground">No posts yet</p>
                    <p className="text-xs text-muted-foreground/60">Create your first LinkedIn post above</p>
                  </CardContent>
                </Card>
              )
            : (posts ?? []).map(p => (
                <Card key={p.id} className="bg-card border-border card-glow group">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap gap-1.5 mb-2">
                          <Badge className={`text-[11px] border capitalize px-2 py-0.5 ${STATUS_BADGE[p.status as PostStatus]}`}>{p.status}</Badge>
                          <Badge className={`text-[11px] border capitalize px-2 py-0.5 ${STAGE_BADGE[p.funnelStage as FunnelStage]}`}>{p.funnelStage}</Badge>
                          {p.scheduledAt && (
                            <span className="text-[11px] text-muted-foreground">
                              📅 {new Date(p.scheduledAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-foreground leading-relaxed line-clamp-2">{p.content}</p>
                        {p.status === "published" && (
                          <div className="flex flex-wrap gap-4 mt-3 pt-3 border-t border-border/40">
                            {[
                              { icon: Eye, val: p.views.toLocaleString(), color: "text-blue-400" },
                              { icon: ThumbsUp, val: p.likes.toLocaleString(), color: "text-rose-400" },
                              { icon: MessageSquare, val: p.comments.toLocaleString(), color: "text-amber-400" },
                              { icon: Share2, val: p.shares.toLocaleString(), color: "text-emerald-400" },
                            ].map(({ icon: Icon, val, color }) => (
                              <span key={val} className="flex items-center gap-1 text-xs text-muted-foreground">
                                <Icon className={`w-3 h-3 ${color}`} />{val}
                              </span>
                            ))}
                            <span className="text-xs font-semibold text-primary ml-auto">{p.engagementRate}% engagement</span>
                          </div>
                        )}
                      </div>
                      <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                        <button onClick={() => openEdit(p)} className="w-7 h-7 rounded-lg bg-secondary hover:bg-accent flex items-center justify-center transition-colors">
                          <Edit2 className="w-3 h-3 text-muted-foreground" />
                        </button>
                        <button onClick={() => deletePost.mutate({ id: p.id })} className="w-7 h-7 rounded-lg hover:bg-rose-500/10 flex items-center justify-center transition-colors">
                          <Trash2 className="w-3 h-3 text-muted-foreground hover:text-rose-400" />
                        </button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
        </div>
      </div>
    </Layout>
  );
}
