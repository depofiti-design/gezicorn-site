// Search Console tek sayfa sorgu dökümü (gsc-report.js ile aynı kimlik).
// Kullanım: node gsc-query.mjs <sayfa-parçası> [gün=28]
import { readFileSync, existsSync } from 'node:fs';
import { createSign } from 'node:crypto';

const SITE = process.env.GSC_SITE || 'sc-domain:gezicorn.com';
const sa = JSON.parse(process.env.GSC_SA_KEY || readFileSync(new URL('./gsc-sa.local.json', import.meta.url), 'utf8'));
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
const now = Math.floor(Date.now() / 1000);
const head = b64({ alg: 'RS256', typ: 'JWT' });
const body = b64({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/webmasters.readonly', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 });
const sig = createSign('RSA-SHA256').update(`${head}.${body}`).sign(sa.private_key, 'base64url');
const T = (await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${head}.${body}.${sig}` })).json()).access_token;

const [frag, days = 28] = process.argv.slice(2);
const iso = (d) => d.toISOString().slice(0, 10);
const res = await (await fetch(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(SITE)}/searchAnalytics/query`, {
  method: 'POST', headers: { authorization: `Bearer ${T}`, 'content-type': 'application/json' },
  body: JSON.stringify({ startDate: iso(new Date(Date.now() - (+days + 3) * 864e5)), endDate: iso(new Date(Date.now() - 3 * 864e5)), dimensions: ['query'], rowLimit: 60,
    dimensionFilterGroups: [{ filters: [{ dimension: 'page', operator: 'contains', expression: frag }] }] }),
})).json();
if (res.error) throw new Error(JSON.stringify(res.error));
for (const x of (res.rows || []).sort((a, b) => b.impressions - a.impressions)) console.log(x.impressions, x.clicks, x.position.toFixed(1), x.keys[0]);
