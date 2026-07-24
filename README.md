# Jeshwar D — Premium Developer Portfolio

A **production-ready, premium developer portfolio** for Java Full Stack Developer **Jeshwar D**.
Built with HTML5, CSS3 (glassmorphism design system), vanilla JavaScript, Supabase backend, and deployed on Vercel.

---

## 🌐 Live Demo

**[https://jeshward.dev](https://jeshward.dev)**  
Admin Dashboard: `https://jeshward.dev/admin`

---

## ✨ Features

| Feature | Details |
|---|---|
| 🎨 Premium Dark Design | Glassmorphism, Electric Blue accent, Inter font |
| 🚀 8 Portfolio Sections | Hero, About, Skills, Experience, Projects, Certs, Resume, Contact |
| 📊 Analytics Dashboard | Visitor tracking, charts, tables, filters, pagination |
| ✉️ Email System | Supabase Edge Functions + Resend (admin notification + visitor confirmation) |
| 📤 Excel Export | Export visitor/message/download data as .xlsx |
| 🔒 Admin Protection | Supabase Authentication required for `/admin` |
| 📱 Fully Responsive | Mobile-first, works on all screen sizes |
| ♿ Accessible | WCAG 2.1 AA, ARIA labels, keyboard navigation |
| 🔍 SEO Ready | Open Graph, Twitter Card, JSON-LD, sitemap.xml, robots.txt |
| ⚡ Performance | No framework, no build step — loads instantly |
| 🎯 Typing Animation | Pure CSS/JS, no dependencies |
| 📜 Scroll Reveal | Intersection Observer API |

---

## 🏗 Architecture

```
portfolio-website/
├── index.html              # Main portfolio page
├── css/
│   ├── styles.css          # Design system + all section styles
│   └── admin.css           # Admin dashboard styles
├── js/
│   ├── env.js              # Supabase config (set your keys here)
│   ├── analytics.js        # Privacy-first visitor analytics
│   ├── main.js             # Core UI: typing, scroll, form, counters
│   └── admin.js            # Dashboard: auth, charts, tables, export
├── admin/
│   └── index.html          # Admin dashboard (protected)
├── assets/
│   ├── images/             # Profile, hero, project screenshots
│   ├── icons/              # Favicon set, PWA icons
│   └── resume/             # Your resume PDF goes here
├── supabase/
│   ├── schema.sql          # Full PostgreSQL schema + RLS policies
│   └── functions/
│       └── send-contact-email/
│           └── index.ts    # Deno Edge Function (Resend email)
├── vercel.json             # Vercel routing + security headers
├── robots.txt              # SEO crawler directives
├── sitemap.xml             # XML sitemap
├── manifest.json           # PWA manifest
└── .env.example            # Environment variable template
```

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Design | Glassmorphism, CSS Custom Properties, Inter Font |
| Analytics Backend | Supabase (PostgreSQL) |
| Auth | Supabase Auth |
| Email | Supabase Edge Functions + Resend API |
| Charts | Chart.js 4 (CDN) |
| Excel Export | SheetJS / XLSX (CDN) |
| Deployment | Vercel |

---

## 🚀 Quick Start (Local)

No build step needed! Just open the file:

```bash
# Option 1: Open directly in browser
start index.html

# Option 2: Use a local server (recommended for Supabase features)
npx serve .
# OR
python -m http.server 3000
# OR use VS Code Live Server extension
```

---

## ⚙️ Configuration

### Step 1: Fill in `js/env.js`

```javascript
window.SUPABASE_URL      = 'https://YOUR_PROJECT_REF.supabase.co';
window.SUPABASE_ANON_KEY = 'your-anon-key-here';
```

### Step 2: Update personal details in `index.html`

Search and replace:
- `jeshwar@example.com` → your real email
- `github.com/jeshward` → your real GitHub URL
- `linkedin.com/in/jeshward` → your real LinkedIn URL

### Step 3: Add your resume

Place your resume PDF at: `assets/resume/jeshwar-resume.pdf`

### Step 4: Update project GitHub/Demo links

In `index.html`, find each project card and update the `href="#"` links.

---

## 🗄️ Supabase Setup

### 1. Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Note your **Project URL** and **anon key** from Settings → API

### 2. Run the Database Schema

1. Supabase Dashboard → **SQL Editor** → New Query
2. Paste the contents of `supabase/schema.sql`
3. Click **Run**

This creates:
- `sessions` — visitor session tracking
- `page_views` — page view events
- `downloads` — resume download events
- `messages` — contact form submissions
- `analytics_daily` — aggregated daily stats
- Row Level Security policies
- `get_analytics_summary()` function

### 3. Create an Admin User

Supabase Dashboard → **Authentication** → **Users** → **Add User**  
Use this email/password to log in to `/admin`

### 4. Set Up Edge Functions (Email)

```bash
# Install Supabase CLI
npm install -g supabase

# Login
supabase login

# Link to your project
supabase link --project-ref YOUR_PROJECT_REF

# Set secrets
supabase secrets set RESEND_API_KEY=re_your_key_here
supabase secrets set ADMIN_EMAIL=your-email@example.com
supabase secrets set FROM_EMAIL=noreply@yourdomain.com
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Deploy
supabase functions deploy send-contact-email
```

---

## ▲ Vercel Deployment

### Option A: Deploy from GitHub (Recommended)

1. Push this folder to a GitHub repository
2. Go to [vercel.com](https://vercel.com) → New Project → Import from GitHub
3. Select your repository
4. Vercel auto-detects it as a static site — no build command needed
5. Add Environment Variables in Vercel Dashboard (optional for analytics)
6. Click **Deploy**

### Option B: Vercel CLI

```bash
npm install -g vercel
cd portfolio-website
vercel
```

### Environment Variables in Vercel

The `js/env.js` file needs your Supabase keys. For Vercel:

**Option 1:** Set them directly in `js/env.js` (simple, acceptable for public anon key)

**Option 2:** Use Vercel Environment Variables + a build step that injects them (more secure)

---

## 📧 Email System Setup

Uses **Resend** (not EmailJS):
1. Create account at [resend.com](https://resend.com)
2. Get your API key
3. Add your sending domain (or use `@resend.dev` for testing)
4. Set `RESEND_API_KEY` in Supabase secrets

When a visitor submits the contact form:
- Message is stored in Supabase `messages` table
- Admin receives a detailed notification email
- Visitor receives a professional confirmation email

---

## 🔒 Admin Dashboard

**URL:** `/admin` (or `yourdomain.com/admin`)

**Login:** Your Supabase Auth credentials

**Features:**
- Real-time visitor statistics (KPI cards)
- Visitors line chart (30 days)
- Device / Browser / Traffic source charts (Chart.js)
- Visitor table with search, filter, pagination
- Messages inbox with expand/collapse
- Resume download tracker
- Excel export for all data
- Geography breakdown
- Sign out

---

## 🎨 Customization Guide

### Update Colors
Edit CSS variables at the top of `css/styles.css`:
```css
--clr-accent:  #0ea5e9;  /* Electric Blue — change to your accent */
--clr-bg:      #050d1a;  /* Dark background */
```

### Update Project Cards
In `index.html`, find `<!-- Project 1: ... -->` sections and update:
- Project title and description
- Tech stack tags
- GitHub and Live Demo URLs
- Screenshot image

### Replace Images
All images are in `assets/images/`. Replace:
- `profile-avatar.png` → your headshot
- `hero-illustration.png` → your hero visual
- `project-*.png` → real project screenshots

### Update Experience
Find the `<!-- Experience 1 -->` section in `index.html` and update with real company names, dates, and achievements.

---

## ♿ Accessibility

- Semantic HTML5 elements (`<main>`, `<header>`, `<nav>`, `<section>`, `<article>`, `<footer>`)
- ARIA labels on all interactive elements
- `role` attributes on navigation and lists
- Keyboard navigation support (Tab, Enter, Space)
- Focus indicators on all focusable elements
- `aria-live` regions for dynamic content (typing text, form success)
- High contrast color ratios (WCAG AA compliant)
- Screen reader friendly alt text on all images

---

## 🔍 SEO Features

- Descriptive `<title>` tag
- Meta description optimized for search
- Open Graph tags (Facebook/LinkedIn sharing)
- Twitter Card tags
- JSON-LD structured data (Person schema)
- Canonical URL
- Semantic heading hierarchy (single `<h1>`)
- `sitemap.xml`
- `robots.txt`
- `manifest.json` (PWA)

---

## ⚡ Performance Optimizations

- **No framework** — zero JS bundle overhead
- **Deferred scripts** — `defer` attribute on all scripts
- **Lazy images** — `loading="lazy"` on below-fold images
- **Priority image** — `fetchpriority="high"` on hero image
- **Async analytics** — `requestIdleCallback` / `setTimeout` init
- **Non-blocking** — analytics never blocks rendering
- **CSS custom properties** — no runtime theming overhead
- **Intersection Observer** — scroll animations without scroll listeners
- **SendBeacon** — reliable session end tracking without blocking unload
- **Passive listeners** — all scroll/touch listeners are `{ passive: true }`

---

## 🗺 Future Enhancements

- [ ] Dark/Light mode toggle
- [ ] Blog section (Supabase + Markdown)
- [ ] Real-time visitor count via Supabase Realtime
- [ ] Country flag display in analytics
- [ ] Email reply from admin dashboard
- [ ] GitHub activity graph
- [ ] Contact form rate limiting (Edge Function)
- [ ] A/B testing for hero CTAs

---

## 📝 License

MIT — Free to use and customize for your personal portfolio.

---

**Built by [Jeshwar D](https://jeshward.dev) — Java Full Stack Developer**  
*Engineered with precision. Deployed on Vercel. Backed by Supabase.*
