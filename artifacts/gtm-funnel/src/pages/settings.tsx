import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Linkedin, Mail, Zap, Slack, Check, Lock, ExternalLink } from "lucide-react";

type Integration = {
  name: string;
  description: string;
  icon: React.ElementType;
  status: "connected" | "not_connected" | "coming_soon";
  accent: string;
  fields?: { label: string; placeholder: string; type?: string }[];
};

const INTEGRATIONS: Integration[] = [
  {
    name: "LinkedIn",
    description: "Track profile views, post engagement, and sync lead signals directly from LinkedIn.",
    icon: Linkedin,
    status: "not_connected",
    accent: "text-blue-400 bg-blue-400/10 border-blue-400/20",
    fields: [
      { label: "Client ID", placeholder: "LinkedIn App Client ID" },
      { label: "Client Secret", placeholder: "LinkedIn App Client Secret", type: "password" },
    ],
  },
  {
    name: "Email Platform",
    description: "Connect Instantly, Apollo, or Smartlead to sync campaign stats and reply tracking.",
    icon: Mail,
    status: "not_connected",
    accent: "text-violet-400 bg-violet-400/10 border-violet-400/20",
    fields: [
      { label: "API Key", placeholder: "Your email platform API key", type: "password" },
      { label: "Webhook URL", placeholder: "https://yourdomain.com/webhook" },
    ],
  },
  {
    name: "Zapier / Make",
    description: "Automate workflows between GTM Funnel and 3,000+ apps without code.",
    icon: Zap,
    status: "coming_soon",
    accent: "text-amber-400 bg-amber-400/10 border-amber-400/20",
  },
  {
    name: "Slack",
    description: "Get ICP alerts, deal notifications, and funnel updates in your Slack channels.",
    icon: Slack,
    status: "coming_soon",
    accent: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20",
  },
];

const STATUS_CONF = {
  connected:     { label: "Connected", cls: "badge-success" },
  not_connected: { label: "Not Connected", cls: "badge-slate" },
  coming_soon:   { label: "Coming Soon", cls: "badge-warning" },
};

export default function Settings() {
  return (
    <Layout>
      <div className="space-y-8 max-w-2xl animate-in-fast">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Connect your tools and configure your funnel.</p>
        </div>

        {/* Integrations */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Integrations</h2>
          </div>
          <div className="space-y-3">
            {INTEGRATIONS.map((ig) => {
              const Icon = ig.icon;
              const sc = STATUS_CONF[ig.status];
              return (
                <Card key={ig.name} className="bg-card border-border card-glow overflow-hidden">
                  <CardContent className="p-5">
                    <div className="flex items-start gap-4">
                      <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${ig.accent}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <p className="font-semibold text-foreground text-sm">{ig.name}</p>
                          <Badge className={`text-[11px] border px-2 py-0.5 ${sc.cls}`}>{sc.label}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed">{ig.description}</p>
                      </div>
                    </div>

                    {ig.fields && ig.status !== "coming_soon" && (
                      <div className="mt-4 space-y-3 pt-4 border-t border-border">
                        <div className="grid grid-cols-2 gap-3">
                          {ig.fields.map(field => (
                            <div key={field.label} className="grid gap-1">
                              <Label className="text-xs text-muted-foreground">{field.label}</Label>
                              <Input
                                type={field.type ?? "text"}
                                placeholder={field.placeholder}
                                className="bg-background border-input text-sm"
                              />
                            </div>
                          ))}
                        </div>
                        <Button size="sm" className="gap-2 bg-primary hover:bg-primary/90 text-white">
                          <Check className="w-3.5 h-3.5" />
                          Connect {ig.name}
                        </Button>
                      </div>
                    )}

                    {ig.status === "coming_soon" && (
                      <div className="mt-3 pt-3 border-t border-border">
                        <p className="text-xs text-muted-foreground/60 flex items-center gap-1.5">
                          <Lock className="w-3 h-3" />
                          Integration coming soon — join the waitlist to be notified
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        <Separator className="bg-border" />

        {/* Funnel config */}
        <section>
          <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3">Funnel Configuration</h2>
          <Card className="bg-card border-border card-glow">
            <CardContent className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-1.5">
                  <Label className="text-xs text-muted-foreground">Your Name / Brand</Label>
                  <Input placeholder="e.g. Zayd Syed" className="bg-background border-input text-sm" />
                </div>
                <div className="grid gap-1.5">
                  <Label className="text-xs text-muted-foreground">Company</Label>
                  <Input placeholder="e.g. TechFlow Inc." className="bg-background border-input text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-1.5">
                  <Label className="text-xs text-muted-foreground">ICP Minimum Score</Label>
                  <Input type="number" defaultValue={70} min={0} max={100} className="bg-background border-input text-sm" />
                  <p className="text-[11px] text-muted-foreground">Leads above this are flagged as ICP-qualified.</p>
                </div>
                <div className="grid gap-1.5">
                  <Label className="text-xs text-muted-foreground">Reply Rate Target (%)</Label>
                  <Input type="number" defaultValue={30} min={0} max={100} className="bg-background border-input text-sm" />
                  <p className="text-[11px] text-muted-foreground">Used to calculate performance vs. target.</p>
                </div>
              </div>
              <Button size="sm" className="gap-2 bg-primary hover:bg-primary/90 text-white">
                <Check className="w-3.5 h-3.5" />
                Save Configuration
              </Button>
            </CardContent>
          </Card>
        </section>
      </div>
    </Layout>
  );
}
