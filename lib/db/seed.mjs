// Fills an empty database with fictional demo data. Safe to re-run: it does nothing if leads exist.
import pg from "pg";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL must be set");
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

const ago = (days) => new Date(Date.now() - days * 86400000);
async function insert(table, row) {
  const keys = Object.keys(row);
  const sql = `insert into ${table} (${keys.join(",")}) values (${keys.map((_, i) => `$${i + 1}`)}) returning id`;
  return (await client.query(sql, Object.values(row))).rows[0].id;
}

const { rows } = await client.query("select count(*)::int as n from leads");
if (rows[0].n > 0) {
  console.log("Leads already exist, skipping seed.");
} else {
  await client.query("begin");
  const people = [
    ["Maya Okafor", "Harbor Freightworks", "VP Sales", "converted", 92, "referral"],
    ["Daniel Reyes", "Quillbase Analytics", "Head of RevOps", "qualified", 88, "linkedin_profile_view"],
    ["Priya Natarajan", "Orchard Billing", "Sales Enablement Lead", "qualified", 81, "post_engagement"],
    ["Tom Lindqvist", "Fieldnote Labs", "Founder", "replied", 77, "cold_email"],
    ["Aisha Bello", "Cedar Row Advisors", "Head of Commercial Lines", "replied", 84, "quiz"],
    ["Chris Vance", "Brightloom Studio", "Head of Sales", "replied", 64, "ads"],
    ["Elena Sorokina", "Mill Creek Software", "CRO", "contacted", 90, "post_engagement"],
    ["Jordan Pike", "Ashford Systems", "Director of Operations", "contacted", 72, "cold_email"],
    ["Sam Whitaker", "Redwood Logistics", "VP Growth", "contacted", 58, "affiliate"],
    ["Nina Castellano", "Pinegate Health", "RevOps Manager", "contacted", 69, "linkedin_profile_view"],
    ["Owen Mbeki", "Tallgrass Robotics", "VP Sales", "new", 86, "post_engagement"],
    ["Hana Kimura", "Slate Harbor Insurance", "Agency Principal", "new", 74, "quiz"],
    ["Luis Ortega", "Copperfield Data", "Sales Manager", "new", 55, "ads"],
    ["Grace Ferreira", "Northwind Ledger", "COO", "new", 67, "cold_email"],
    ["Ben Adler", "Kestrel Security", "Head of Demand Gen", "new", 79, "referral"],
    ["Ruth Alvarez", "Juniper Works", "Founder", "lost", 41, "cold_email"],
  ];
  const ids = [];
  for (const [i, [name, company, title, stage, icp_score, source]] of people.entries()) {
    const email = `${name.split(" ")[0].toLowerCase()}@${company.split(" ")[0].toLowerCase()}.example.com`;
    ids.push(await insert("leads", { name, email, company, title, stage, icp_score, source, created_at: ago(30 - i) }));
  }
  const statuses = ["positive", "positive", "replied", "replied", "positive", "negative", "sent", "sent", "sent", "sent"];
  for (const [i, status] of statuses.entries()) {
    await insert("outreach", {
      lead_id: ids[i],
      type: i % 2 ? "email" : "linkedin",
      message_content: `Hi ${people[i][0].split(" ")[0]}, noticed ${people[i][1]} is growing its sales team. Worth a 15 minute look at how you track pipeline?`,
      status,
      sent_at: ago(14 - i),
      replied_at: status === "sent" ? null : ago(12 - i),
      created_at: ago(14 - i),
    });
  }
  const posts = [
    ["Three signals that tell you an account is ready to talk.", "published", "awareness", 2140, 96, 21, 12],
    ["Your ICP is a hypothesis. Here is how to test it in two weeks.", "published", "consideration", 1630, 71, 14, 6],
    ["What 100 cold calls taught me about the first ten seconds.", "published", "awareness", 3890, 204, 48, 31],
    ["A teardown of a five touch sequence that earns replies.", "scheduled", "consideration", 0, 0, 0, 0],
    ["The checklist to run before you send anything.", "draft", "decision", 0, 0, 0, 0],
  ];
  for (const [i, [content, status, funnel_stage, views, likes, comments, shares]] of posts.entries()) {
    await insert("posts", {
      content, status, funnel_stage, views, likes, comments, shares,
      engagement_rate: views ? +(((likes + comments + shares) / views) * 100).toFixed(2) : 0,
      published_at: status === "published" ? ago(12 - i * 3) : null,
      created_at: ago(15 - i),
    });
  }
  const campaigns = [
    ["Q1 RevOps outbound", "cold_email", "active", 420, 38, 9, 500, 210],
    ["Monthly GTM notes", "newsletter", "active", 180, 31, 6, null, 0],
    ["Webinar follow-up", "cold_email", "completed", 260, 29, 11, 300, 300],
    ["Retargeting test", "ads", "draft", 0, 0, 0, 750, 0],
  ];
  for (const [name, type, status, total_sent, replies, conversions, budget, spend] of campaigns) {
    await insert("campaigns", {
      name, type, status, total_sent, replies, conversions, budget, spend,
      reply_rate: total_sent ? +((replies / total_sent) * 100).toFixed(1) : 0,
      conversion_rate: total_sent ? +((conversions / total_sent) * 100).toFixed(1) : 0,
      start_date: status === "draft" ? null : ago(30),
    });
  }
  const partners = [
    ["Signal & Co", "active", 20, 4200, 7, "SIGNAL20"],
    ["The Pipeline Letter", "active", 25, 2650, 4, "PIPE25"],
    ["Devon Hart", "pending", 20, 0, 0, "DEVON20"],
  ];
  for (const [name, status, revenue_share, total_earned, referrals, referral_code] of partners) {
    await insert("affiliates", { name, email: `${referral_code.toLowerCase()}@partner.example.com`, status, revenue_share, total_earned, referrals, referral_code });
  }
  const events = [
    ["reply_received", "outreach", "Maya Okafor replied: happy to see a demo next week", 0],
    ["lead_updated", "lead", "Daniel Reyes moved to Qualified", 1],
    ["post_published", "post", "Published: What 100 cold calls taught me", 2],
    ["outreach_sent", "outreach", "Sent a LinkedIn note to Elena Sorokina", 3],
    ["campaign_launched", "campaign", "Launched Q1 RevOps outbound", 5],
    ["affiliate_joined", "affiliate", "The Pipeline Letter joined as a partner", 8],
  ];
  for (const [type, entity_type, description, days] of events) {
    await insert("activities", { type, entity_type, entity_id: 1, description, created_at: ago(days) });
  }
  await client.query("commit");
  console.log("Seeded demo data.");
}
await client.end();
