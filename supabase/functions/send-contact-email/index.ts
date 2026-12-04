// ============================================================
// Supabase Edge Function: send-contact-email
// Uses Resend API to send notification + confirmation emails
//
// Deploy: supabase functions deploy send-contact-email
// ============================================================

// @ts-ignore — Resolved by Supabase Edge Runtime (Deno)
import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
// @ts-ignore — Resolved by Supabase Edge Runtime (Deno)
import { createClient } from 'npm:@supabase/supabase-js@2';

interface DenoRuntime {
  env: { get(key: string): string | undefined };
  serve(handler: (req: Request) => Response | Promise<Response>): void;
}

const deno = (globalThis as unknown as { Deno: DenoRuntime }).Deno;

const corsHeaders = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

deno.serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const payload = await req.json();
    const { name, email, subject, message, visitor_id, metadata } = payload;

    if (!name || !email || !subject || !message) {
      return new Response(JSON.stringify({ error: 'Missing required fields' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const RESEND_API_KEY = deno.env.get('RESEND_API_KEY');
    const ADMIN_EMAIL    = deno.env.get('ADMIN_EMAIL') || 'd.jeshwar24@gmail.com';
    const FROM_EMAIL     = deno.env.get('FROM_EMAIL')  || 'onboarding@resend.dev';

    if (!RESEND_API_KEY) {
      console.error('RESEND_API_KEY not set');
      return new Response(JSON.stringify({ error: 'Email service not configured' }), {
        status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // ── Notification email to admin ────────────────────────────────────────
    const adminEmail = {
      from:    `Portfolio Contact <${FROM_EMAIL}>`,
      to:      [ADMIN_EMAIL],
      subject: `[Portfolio] New Message: ${subject}`,
      html: `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><style>
  body { font-family: Inter, sans-serif; background: #050d1a; color: #e2e8f0; margin: 0; padding: 0; }
  .wrap { max-width: 600px; margin: 0 auto; padding: 2rem; }
  .card { background: #0d1b33; border: 1px solid rgba(14,165,233,0.2); border-radius: 16px; padding: 2rem; }
  .header { border-bottom: 1px solid rgba(14,165,233,0.15); padding-bottom: 1.5rem; margin-bottom: 1.5rem; }
  .logo { font-size: 1.5rem; font-weight: 800; color: #f1f5f9; font-family: monospace; }
  .logo span { color: #0ea5e9; }
  .badge { display: inline-block; background: rgba(14,165,233,0.1); border: 1px solid rgba(14,165,233,0.3); color: #38bdf8; padding: 4px 12px; border-radius: 999px; font-size: 0.75rem; font-weight: 600; }
  h2 { color: #f1f5f9; font-size: 1.25rem; margin: 0 0 1rem; }
  .field { margin-bottom: 1rem; }
  .label { font-size: 0.75rem; font-weight: 600; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.25rem; }
  .value { color: #e2e8f0; font-size: 0.9rem; }
  .message-box { background: #112040; border: 1px solid rgba(14,165,233,0.1); border-radius: 8px; padding: 1rem; color: #94a3b8; line-height: 1.7; }
  .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-top: 1.5rem; padding-top: 1.5rem; border-top: 1px solid rgba(14,165,233,0.1); }
  .meta-item { font-size: 0.8rem; }
  .reply-btn { display: inline-block; background: linear-gradient(135deg, #0ea5e9, #6366f1); color: white; text-decoration: none; padding: 0.75rem 1.5rem; border-radius: 8px; font-weight: 700; margin-top: 1.5rem; }
  .footer { text-align: center; color: #64748b; font-size: 0.75rem; margin-top: 1.5rem; }
</style></head>
<body>
<div class="wrap">
  <div class="card">
    <div class="header">
      <div class="logo"><span>&lt;</span>JD<span>/&gt;</span> Portfolio</div>
      <div class="badge" style="margin-top:0.5rem">New Contact Message</div>
    </div>
    <h2>Someone reached out through your portfolio!</h2>
    <div class="field">
      <div class="label">From</div>
      <div class="value">${escHtml(name)} &lt;${escHtml(email)}&gt;</div>
    </div>
    <div class="field">
      <div class="label">Subject</div>
      <div class="value">${escHtml(subject)}</div>
    </div>
    <div class="field">
      <div class="label">Message</div>
      <div class="message-box">${escHtml(message).replace(/\n/g, '<br>')}</div>
    </div>
    <a href="mailto:${escHtml(email)}?subject=Re: ${encodeURIComponent(subject)}" class="reply-btn">✉ Reply to ${escHtml(name)}</a>
    ${metadata ? `
    <div class="meta-grid">
      <div class="meta-item"><div class="label">Country</div><div class="value">${metadata.country || '—'}</div></div>
      <div class="meta-item"><div class="label">Browser</div><div class="value">${metadata.browser || '—'}</div></div>
      <div class="meta-item"><div class="label">Device</div><div class="value">${metadata.device || '—'}</div></div>
      <div class="meta-item"><div class="label">Traffic Source</div><div class="value">${metadata.source || 'Direct'}</div></div>
      <div class="meta-item"><div class="label">Session Duration</div><div class="value">${metadata.duration || '—'}</div></div>
      <div class="meta-item"><div class="label">Resume Downloaded</div><div class="value">${metadata.resumeDownloaded ? 'Yes' : 'No'}</div></div>
    </div>` : ''}
  </div>
  <div class="footer">This message was sent via your portfolio contact form at jeshward.dev</div>
</div>
</body></html>`,
    };

    // ── Confirmation email to visitor ──────────────────────────────────────
    const visitorEmail = {
      from:    `Jeshwar D <${FROM_EMAIL}>`,
      to:      [email],
      subject: `Thanks for reaching out, ${name.split(' ')[0]}! — Jeshwar D`,
      html: `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><style>
  body { font-family: Inter, sans-serif; background: #050d1a; color: #e2e8f0; margin: 0; padding: 0; }
  .wrap { max-width: 600px; margin: 0 auto; padding: 2rem; }
  .card { background: #0d1b33; border: 1px solid rgba(14,165,233,0.2); border-radius: 16px; padding: 2rem; }
  .logo { font-size: 1.5rem; font-weight: 800; color: #f1f5f9; font-family: monospace; margin-bottom: 1.5rem; }
  .logo span { color: #0ea5e9; }
  h2 { color: #f1f5f9; font-size: 1.25rem; margin: 0 0 1rem; }
  p { color: #94a3b8; line-height: 1.8; margin-bottom: 1rem; }
  .highlight { color: #38bdf8; font-weight: 600; }
  .msg-recap { background: #112040; border-left: 3px solid #0ea5e9; padding: 1rem; border-radius: 0 8px 8px 0; margin: 1.5rem 0; color: #64748b; font-style: italic; }
  .links { display: flex; gap: 1rem; margin-top: 1.5rem; }
  .link-btn { display: inline-block; padding: 0.625rem 1.25rem; border-radius: 8px; font-weight: 600; font-size: 0.875rem; text-decoration: none; }
  .link-primary { background: linear-gradient(135deg, #0ea5e9, #6366f1); color: white; }
  .link-outline { border: 1px solid rgba(14,165,233,0.3); color: #38bdf8; }
  .footer { text-align: center; color: #64748b; font-size: 0.75rem; margin-top: 1.5rem; border-top: 1px solid rgba(14,165,233,0.1); padding-top: 1rem; }
</style></head>
<body>
<div class="wrap">
  <div class="card">
    <div class="logo"><span>&lt;</span>JD<span>/&gt;</span></div>
    <h2>Hi ${escHtml(name.split(' ')[0])}, I got your message! 👋</h2>
    <p>Thank you for reaching out through my portfolio. I've received your message and will get back to you <span class="highlight">within 24 hours</span>.</p>
    <div class="msg-recap">
      <strong style="color:#94a3b8">Your message:</strong><br>
      "${escHtml(subject)}"
    </div>
    <p>In the meantime, feel free to explore my GitHub for code samples or connect with me on LinkedIn.</p>
    <div class="links">
      <a href="https://github.com/jeshward" class="link-btn link-primary">⌥ GitHub</a>
      <a href="https://linkedin.com/in/jeshward" class="link-btn link-outline">💼 LinkedIn</a>
    </div>
  </div>
  <div class="footer">
    Jeshwar D — Java Full Stack Developer<br>
    This is an automated confirmation. You can reply to this email directly.
  </div>
</div>
</body></html>`,
    };

    // ── Send both emails via Resend ────────────────────────────────────────
    const [adminRes, visitorRes] = await Promise.allSettled([
      fetch('https://api.resend.com/emails', {
        method:  'POST',
        headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body:    JSON.stringify(adminEmail),
      }),
      fetch('https://api.resend.com/emails', {
        method:  'POST',
        headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body:    JSON.stringify(visitorEmail),
      }),
    ]);

    const adminOk = adminRes.status === 'fulfilled' && adminRes.value.ok;
    const visitorOk = visitorRes.status === 'fulfilled' && visitorRes.value.ok;

    if (!adminOk) {
      const detail = adminRes.status === 'fulfilled' ? await adminRes.value.text() : adminRes.reason;
      console.error('[send-contact-email] Admin email failed:', detail);
    }
    if (!visitorOk) {
      const detail = visitorRes.status === 'fulfilled' ? await visitorRes.value.text() : visitorRes.reason;
      console.warn('[send-contact-email] Visitor email failed:', detail);
    }

    // Update message record to mark emails as sent
    const sbUrl = deno.env.get('SUPABASE_URL');
    const sbKey = deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (sbUrl && sbKey && payload.message_id) {
      const sb = createClient(sbUrl, sbKey);
      await sb.from('messages').update({
        email_sent: adminOk,
        reply_sent: visitorOk,
      }).eq('id', payload.message_id);
    }

    return new Response(
      JSON.stringify({ success: true, admin_email_sent: adminOk, visitor_email_sent: visitorOk }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('[send-contact-email]', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

function escHtml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
