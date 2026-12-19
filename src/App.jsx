import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import "./App.css";
import { supabase } from "./lib/supabase";
import { getResizedImageUrl } from "./lib/media";
import Dashboard from "./Dashboard.jsx";

// ── SUPABASE CONFIG ────────────────────────────────────────────
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON = import.meta.env.VITE_SUPABASE_ANON;

const sb = async (path, opts = {}) => {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    headers: {
      "apikey": SUPABASE_ANON,
      "Authorization": `Bearer ${SUPABASE_ANON}`,
      "Content-Type": "application/json",
      "Prefer": opts.prefer || "return=representation",
      ...opts.headers,
    },
    ...opts,
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(err);
  }
  const text = await res.text();
  return text ? JSON.parse(text) : [];
};

const invokeFunction = async (name, body, retries = 2) => {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/${name}`, {
        method: "POST",
        headers: {
          "apikey": SUPABASE_ANON,
          "Authorization": `Bearer ${SUPABASE_ANON}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.text();
        throw new Error(err || `Request failed (${res.status})`);
      }

      const text = await res.text();
      return text ? JSON.parse(text) : null;
    } catch (error) {
      lastError = error;
      // Supabase Edge Functions cold-start; wait and retry before giving up.
      if (attempt < retries) {
        await new Promise(resolve => setTimeout(resolve, 1200 * (attempt + 1)));
      }
    }
  }
  throw lastError;
};

const CATS = ["All","Corporate","Commercial","Character","Audiobook","E-Learning","Female","Male","IVR & On Hold","Jingle","Retail"];
const accent = "#FF3D57";
const GENDER_FILTERS = new Set(["Male", "Female"]);
const NAV_ITEMS = [
  { label: "Male Talent", type: "filter", value: "Male" },
  { label: "Female Talent", type: "filter", value: "Female" },
  { label: "Have You Heard?", type: "section", value: "newsletter" },
  { label: "About", type: "section", value: "about" },
  { label: "Studio Links", type: "section", value: "studios" },
];
const RATE_CARD_DOWNLOAD = "/downloads/Voice-over-rate-card_v9-July.pdf";
const RATE_CARD_FILENAME = "Voice-over-rate-card_v9-July.pdf";
const FOOTER_LINKS = ["Male Talent","Female Talent","Have You Heard?","About BrisVO","Studio Links","Rate Card","Disclaimer","Terms"];
const OFFER_ITEMS = [
  ["🎙","Find talent fast","Browse professional voices — filter by style, gender, accent"],
  ["▶","Hear before you hire","Up to 6 demo reels per artist, stream instantly"],
  ["✉","Book with ease","Direct enquiry form on every profile"],
];

const STUDIOS = [
  {
    name: "Rosco Audio",
    description: "Brisbane's premier sound design & VO recording studio (35+ yrs in advertising audio); sound design, VO direction/casting, editing, mixing incl. Dolby.",
    website: "roscoaudio.com.au",
    location: "Tarragindi (37 Barnehurst St)",
    contacts: [
      { email: "rosco@roscoaudio.com.au", phone: "0413 129 777" },
      { email: "sarah@roscoaudio.com.au", phone: "0497 484 062" },
    ],
  },
  {
    name: "Folklore Sound",
    description: "Est. 2012, West End. QLD's first Dolby theatrically-certified studio; Emmy-winning film/TV sound design, ADR, re-recording mix and immersive/Atmos.",
    website: "folkloresound.com",
    location: "314 Montague Rd, West End QLD 4101",
    contacts: [{ phone: "(07) 3180 8819" }],
  },
  {
    name: "3P Studio",
    description: "Award-winning full-service post house in Milton (one of QLD's largest artist-owned facilities); editorial, grade, sound, VFX, animation, with 3 audio suites + record booths. Founder Haley McDonald.",
    website: "3pstudio.com.au",
    location: "Milton (Black St)",
    contacts: [{ note: "Contact via site / @threepstudio" }],
  },
  {
    name: "xoPost",
    description: "New (2025) boutique picture-and-sound post studio by Trelise Blade & Mike Lange (ex-Cutting Edge); offline edit, sound design/mix, colour grade, online finishing.",
    website: "",
    location: "",
    contacts: [{ note: "via campaignbrief.com / badc.com.au, or Mike Lange / Trelise Blade on LinkedIn" }],
  },
  {
    name: "Unison Sound",
    description: "Top-tier TV/film/immersive sound post; design, Foley, ADR, Dolby Atmos. Clients incl. ABC, SBS, Netflix, Disney, Stan. Owner Wes Chew.",
    website: "unisonsound.com.au",
    location: "Suite 4, Level 1, 76 Commercial Rd, Teneriffe QLD 4005",
    contacts: [{ email: "producer@unisonsound.com.au", phone: "+61 2 9383 4478" }],
  },
  {
    name: "The Audio Suite",
    description: "Brisbane sister of the Birmingham (UK) studio; audio post for feature film, high-end TV drama, docos and commercials. Within 30 mins of Brisbane airport.",
    website: "audiosuite.co.uk",
    location: "Brisbane",
    contacts: [{ note: "Enquiry form (covers AU + UK)" }],
  },
  {
    name: "Alchemix Recording Studios",
    description: "Est. 1998, South Brisbane. Acoustically-treated rooms, large live room (6m ceilings); recording, production, mixing, mastering and VO.",
    website: "alchemix.com.au",
    location: "Unit 4/24 Brereton St, South Brisbane QLD 4101",
    contacts: [],
  },
  {
    name: "Underground Audio",
    description: "Nundah music studio run by engineer Chris Brownbill (since 2014); engineering, mixing, production and VO. Day rates from ~$350.",
    website: "undergroundaudio.com.au",
    location: "22 Hamson Terrace, Nundah QLD 4012",
    contacts: [{ phone: "0432 928 089" }],
  },
  {
    name: "Jagger Rocky Studios",
    description: "Podcast recording, rehearsal rooms, voiceover recording with Source Connect, acting and voiceover classes, plus space for event hire.",
    website: "jaggerrocky.com",
    location: "27 Birubi Street, Coorparoo",
    contacts: [{ email: "studio@jaggerrocky.com" }],
  },
  {
    name: "Sounds Like Butter",
    description: "Award-winning Audio Producer.",
    website: "",
    location: "",
    contacts: [{ name: "Stevie Leigh", email: "leigh@soundslikebutter.com", phone: "0407 620 039" }],
  },
];

function StudiosSection() {
  return (
    <section id="studios" className="studios-section anchor-target">
      <div className="studios-section__inner content-shell">
        <div className="section-eyebrow">Studio Links</div>
        <h2 className="studios-section__title">Where Brisbane's voices come to life</h2>
        <p className="studios-section__intro">A curated list of trusted recording, sound design and post-production studios across Brisbane and beyond.</p>
        <div className="studios-grid">
          {STUDIOS.map(studio => (
            <div key={studio.name} className="studio-card">
              <h3 className="studio-card__name">{studio.name}</h3>
              <p className="studio-card__desc">{studio.description}</p>
              <div className="studio-card__meta">
                {studio.website && (
                  <div className="studio-card__row">
                    <span className="studio-card__label">Web</span>
                    <a className="studio-card__link" href={`https://${studio.website}`} target="_blank" rel="noopener noreferrer">{studio.website}</a>
                  </div>
                )}
                {studio.location && (
                  <div className="studio-card__row">
                    <span className="studio-card__label">Visit</span>
                    <span className="studio-card__text">{studio.location}</span>
                  </div>
                )}
                {studio.contacts.map((c, i) => (
                  <div key={i} className="studio-card__row">
                    <span className="studio-card__label">{c.note ? "Info" : "Contact"}</span>
                    <span className="studio-card__text">
                      {c.name && <span className="studio-card__contact-name">{c.name}</span>}
                      {c.name && (c.email || c.phone) && <br />}
                      {c.email && <a className="studio-card__link" href={`mailto:${c.email}`}>{c.email}</a>}
                      {c.email && c.phone && <span className="studio-card__sep"> · </span>}
                      {c.phone && <a className="studio-card__link" href={`tel:${c.phone.replace(/[^+\d]/g, "")}`}>{c.phone}</a>}
                      {c.note}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

function logAuthError(context, error) {
  if (import.meta.env.DEV) {
    console.error(context, error);
  }
}

function buildAuthStatus(tone, message) {
  return { tone, message };
}

function detectRecoveryModeFromLocation() {
  if (typeof window === "undefined") return false;

  const hash = window.location.hash.startsWith("#") ? window.location.hash.slice(1) : window.location.hash;
  const hashParams = new URLSearchParams(hash);
  const searchParams = new URLSearchParams(window.location.search);

  return hashParams.get("type") === "recovery" || searchParams.get("type") === "recovery";
}

function clearRecoveryParamsFromLocation() {
  if (typeof window === "undefined") return;

  const nextUrl = `${window.location.pathname}${window.location.search}`;
  window.history.replaceState({}, document.title, nextUrl);
}

function getAuthRedirectUrl() {
  if (typeof window === "undefined") return undefined;
  return `${window.location.origin}${window.location.pathname}`;
}

function resolveAuthDisplayName(user = {}) {
  const fullName = typeof user?.user_metadata?.full_name === "string" ? user.user_metadata.full_name.trim() : "";

  if (fullName) return fullName;

  const email = typeof user?.email === "string" ? user.email.trim() : "";
  if (!email) return "BrisVO Artist";

  const [localPart] = email.split("@");
  return localPart?.trim() || email;
}

function createArtistSlug(name = "", userId = "") {
  const base = String(name ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  const suffix = String(userId ?? "").slice(0, 8).toLowerCase();

  if (!base) {
    return suffix ? `artist-${suffix}` : "artist";
  }

  return suffix ? `${base}-${suffix}` : base;
}

function AuthStatusMessage({ status }) {
  if (!status?.message) return null;

  return (
    <p
      className={`rounded-2xl border px-4 py-3 text-sm leading-6 ${
        status.tone === "error"
          ? "border-[#ff7a8b]/40 bg-[#2a1117] text-[#ffb1bc]"
          : "border-[#00c48c]/30 bg-[#00c48c]/10 text-[#b6ffe7]"
      }`}
    >
      {status.message}
    </p>
  );
}

function sortDemos(demos = []) {
  return [...demos].sort((left, right) => {
    const sortOrderDelta = (left.sort_order ?? 0) - (right.sort_order ?? 0);
    if (sortOrderDelta !== 0) return sortOrderDelta;
    return (left.id ?? 0) - (right.id ?? 0);
  });
}

function formatDemoDuration(value) {
  const seconds = Number(value);

  if (!Number.isFinite(seconds) || seconds <= 0) {
    return null;
  }

  const wholeSeconds = Math.floor(seconds);
  const minutes = Math.floor(wholeSeconds / 60);
  const remainder = wholeSeconds % 60;
  return `${minutes}:${String(remainder).padStart(2, "0")}`;
}

function normaliseArtistSummary(artist = {}, demoCount = 0, previewDemo = null) {
  return {
    id: artist.id,
    name: artist.name || "",
    photo_url: artist.photo_url || "",
    brand_color: artist.brand_color || "",
    categories: Array.isArray(artist.categories) ? artist.categories : [],
    gender: artist.gender || "",
    demo_count: Math.max(0, Number(demoCount) || 0),
    preview_demo: previewDemo && previewDemo.file_url
      ? { file_url: previewDemo.file_url, name: previewDemo.name || "Demo" }
      : null,
  };
}

function normaliseArtistDetail(artist = {}, fallback = {}) {
  const demos = Array.isArray(artist.demos) ? sortDemos(artist.demos) : [];
  const fallbackCount = Math.max(0, Number(fallback.demo_count) || 0);
  const resolvedDemoCount = Array.isArray(artist.demos) ? demos.length : fallbackCount;

  return {
    ...fallback,
    ...artist,
    categories: Array.isArray(artist.categories)
      ? artist.categories
      : Array.isArray(fallback.categories)
        ? fallback.categories
        : [],
    demos,
    demo_count: resolvedDemoCount,
  };
}

async function fetchPublishedArtistSummaries() {
  const { data: artistRows, error: artistError } = await supabase
    .from("artists")
    .select("id, name, photo_url, brand_color, categories, gender")
    .eq("is_published", true);

  if (artistError) {
    throw artistError;
  }

  const summaries = Array.isArray(artistRows) ? artistRows : [];
  const artistIds = summaries.map(artist => artist.id).filter(Boolean);
  const demosByArtist = new Map();

  if (artistIds.length > 0) {
    const { data: demoRows, error: demoError } = await supabase
      .from("demos")
      .select("id, artist_id, name, file_url, sort_order")
      .in("artist_id", artistIds);

    if (demoError) {
      throw demoError;
    }

    for (const demo of demoRows || []) {
      const list = demosByArtist.get(demo.artist_id) || [];
      list.push(demo);
      demosByArtist.set(demo.artist_id, list);
    }
  }

  return summaries.map(artist => {
    const demos = sortDemos(demosByArtist.get(artist.id) || []);
    return normaliseArtistSummary(artist, demos.length, demos[0] || null);
  });
}

async function fetchPublishedArtistDetail(artistId, fallback = {}) {
  const { data, error } = await supabase
    .from("artists")
    .select("id, name, photo_url, brand_color, categories, gender, bio, demos(*)")
    .eq("id", artistId)
    .eq("is_published", true)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    throw new Error("Artist not found.");
  }

  return normaliseArtistDetail(data, fallback);
}

async function fetchOwnedArtistProfile(userId) {
  const { data, error } = await supabase
    .from("artists")
    .select("*, demos(*)")
    .eq("owner_id", userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data
    ? {
        ...data,
        demos: Array.isArray(data?.demos) ? sortDemos(data.demos) : [],
      }
    : null;
}

async function createStarterArtistProfile(user) {
  const name = resolveAuthDisplayName(user);

  const { data, error } = await supabase
    .from("artists")
    .insert({
      owner_id: user.id,
      name,
      slug: createArtistSlug(name, user.id),
      tagline: null,
      is_published: true,
      is_featured: false,
      sort_order: 999,
      categories: [],
      languages: [],
      bio: null,
      gender: null,
      accent: null,
      photo_url: null,
      photo_thumb_url: null,
      brand_color: null,
    })
    .select("*, demos(*)")
    .single();

  if (error) {
    if (error.code === "23505") {
      return fetchOwnedArtistProfile(user.id);
    }

    throw error;
  }

  return {
    ...data,
    demos: Array.isArray(data?.demos) ? sortDemos(data.demos) : [],
  };
}

function shuffleArtists(items = []) {
  const shuffled = [...items];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }

  return shuffled;
}

// ── HELPERS ────────────────────────────────────────────────────
function Avatar({ name, colour, size=180 }) {
  const initials = name.split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase();
  return (
    <div style={{width:"100%",height:"100%",background:`linear-gradient(145deg,${colour},${colour}cc)`,display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:4}}>
      <div style={{fontSize:size/3,fontWeight:900,color:"rgba(255,255,255,0.9)",fontFamily:"Georgia,serif",lineHeight:1}}>{initials}</div>
      <div style={{fontSize:Math.max(9,size/14),fontWeight:700,color:"rgba(255,255,255,0.5)",letterSpacing:2,textTransform:"uppercase",fontFamily:"Montserrat,sans-serif"}}>{name.split(" ")[0]}</div>
    </div>
  );
}

function AuthField({ id, label, type="text", value, onChange, error, autoComplete, placeholder }) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-[11px] font-semibold uppercase tracking-[0.28em] text-white/72">
        {label}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        placeholder={placeholder}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`block w-full rounded-2xl border px-4 py-3 text-sm text-white transition placeholder:text-white/32 focus:outline-none focus:ring-4 ${
          error
            ? "border-[#ff7a8b] bg-[#2a1117] focus:border-[#ff7a8b] focus:ring-[#ff3d57]/15"
            : "border-white/10 bg-black/28 focus:border-[#ff3d57]/80 focus:ring-[#ff3d57]/12"
        }`}
      />
      {error&&(
        <p id={`${id}-error`} className="text-sm text-[#ff9daa]">
          {error}
        </p>
      )}
    </div>
  );
}

function AuthScene({ eyebrow, title, copy, panelTitle, panelCopy, onBack, backLabel = "Back to Home", children }) {
  const authHighlights = [
    ["Independent talent", "Local voices, direct booking, no generic portal flow."],
    ["Studio ready", "A BrisVO sign-in is built for working artists and working sessions."],
    ["Collective access", "Built for the BrisVO collective and the artists who keep sessions moving."],
  ];

  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-[#050505] text-white">
      {[
        { background: "#FF3D57", left: "8%", top: "-8%" },
        { background: "#7C3AED", left: "72%", top: "8%" },
        { background: "#00C48C", left: "18%", top: "74%" },
      ].map((glow, index)=>(
        <div
          key={index}
          className="pointer-events-none absolute h-72 w-72 rounded-full blur-3xl"
          style={{ ...glow, opacity: 0.22 }}
        />
      ))}
      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl items-center px-6 py-10 sm:px-8 lg:px-12">
        <div className="grid w-full gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(24rem,30rem)] lg:items-center">
          <section className="max-w-2xl">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
              <div className="brand-mark brand-mark--large">
                Bris<span style={{color:accent}}>VO</span>
              </div>
              <button
                type="button"
                onClick={onBack}
                className="site-button site-button--ghost site-button--compact"
              >
                {backLabel}
              </button>
            </div>
            <div className="mb-8">
              <div className="section-eyebrow">{eyebrow}</div>
              <h1 className="max-w-xl text-4xl font-semibold tracking-[-0.04em] text-white sm:text-5xl lg:text-6xl">
                {title}
              </h1>
              <p className="mt-5 max-w-lg text-sm leading-7 text-white/68 sm:text-base">
                {copy}
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              {authHighlights.map(([heading,text])=>(
                <div key={heading} className="rounded-[24px] border border-white/10 bg-white/[0.045] p-4 shadow-[0_18px_40px_rgba(0,0,0,0.22)] backdrop-blur-sm">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#ff93a4]">
                    {heading}
                  </div>
                  <p className="mt-3 text-sm leading-6 text-white/62">{text}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="relative">
            <div className="absolute inset-0 rounded-[30px] bg-[radial-gradient(circle_at_top,_rgba(255,61,87,0.25),transparent_55%)] blur-2xl"/>
            <div className="relative overflow-hidden rounded-[30px] border border-white/12 bg-white/[0.06] p-6 shadow-[0_28px_100px_rgba(0,0,0,0.55)] backdrop-blur-xl sm:p-8">
              <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent"/>
              <div className="absolute -right-16 top-0 h-40 w-40 rounded-full bg-[#FF3D57]/18 blur-3xl"/>
              <div className="relative">
                <div className="text-[10px] font-semibold uppercase tracking-[0.35em] text-[#ff95a5]">
                  {panelTitle}
                </div>
                <p className="mt-4 max-w-md text-sm leading-6 text-white/66">
                  {panelCopy}
                </p>
                <div className="mt-8">{children}</div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

function ArtistLoginView({ onBack, onForgotPassword, onLogin, loginPending }) {
  const [form, setForm] = useState({ email:"", password:"" });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(buildAuthStatus("", ""));

  const updateField = key => e => {
    const value = e.target.value;
    setForm(current => ({ ...current, [key]: value }));
    setErrors(current => (current[key] ? { ...current, [key]: "" } : current));
    setStatus(buildAuthStatus("", ""));
  };

  const handleSubmit = async e => {
    e.preventDefault();
    const nextErrors = {};
    const email = form.email.trim();

    if (!email) nextErrors.email = "Email is required.";
    else if (!EMAIL_RE.test(email)) nextErrors.email = "Enter a valid email address.";

    if (!form.password) nextErrors.password = "Password is required.";
    else if (form.password.length < MIN_PASSWORD_LENGTH) nextErrors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setStatus(buildAuthStatus("success", "Signing you in…"));

    const { error } = await onLogin(email, form.password);

    if (error) {
      setStatus(buildAuthStatus("error", "We couldn't sign you in. Check your email and password, then try again."));
    }
  };

  return (
    <AuthScene
      eyebrow="Artist Login"
      title="Welcome back to the BrisVO collective."
      copy="Sign in to access your artist-side space. The same straightforward BrisVO approach applies here too: professional, local, and easy to work with."
      panelTitle="Artist Sign-In"
      panelCopy="Use your email and password to enter the BrisVO artist area."
      onBack={onBack}
      backLabel="Back to Home"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <AuthField
          id="login-email"
          label="Email"
          type="email"
          value={form.email}
          onChange={updateField("email")}
          autoComplete="email"
          placeholder="artist@brisvo.com.au"
          error={errors.email}
        />
        <AuthField
          id="login-password"
          label="Password"
          type="password"
          value={form.password}
          onChange={updateField("password")}
          autoComplete="current-password"
          placeholder="Enter your password"
          error={errors.password}
        />

        <div className="flex items-center justify-between gap-3 text-sm">
          <button
            type="button"
            onClick={() => onForgotPassword(form.email.trim())}
            className="cursor-pointer bg-transparent p-0 text-white/54 transition hover:text-[#ff93a4]"
          >
            Forgot password?
          </button>
          <span className="text-white/35">Artist access</span>
        </div>

        <button
          type="submit"
          disabled={loginPending}
          className="site-button site-button--primary site-button--full"
          style={{ "--button-color": accent, "--button-shadow": `${accent}44`, opacity: loginPending ? 0.7 : 1 }}
        >
          {loginPending ? "Signing In…" : "Sign In"}
        </button>
      </form>

      <div aria-live="polite" className="mt-5 min-h-6">
        <AuthStatusMessage status={status} />
      </div>

      <p className="mt-6 border-t border-white/10 pt-5 text-sm leading-6 text-white/56">
        Artist access is managed by BrisVO.
      </p>
    </AuthScene>
  );
}

function ArtistForgotPasswordView({ onBack, onSubmit, pending, initialEmail = "" }) {
  const [email, setEmail] = useState(initialEmail);
  const [error, setError] = useState("");
  const [status, setStatus] = useState(buildAuthStatus("", ""));

  useEffect(() => {
    setEmail(initialEmail);
  }, [initialEmail]);

  const handleSubmit = async event => {
    event.preventDefault();
    const nextEmail = email.trim();

    setError("");
    setStatus(buildAuthStatus("", ""));

    if (!nextEmail) {
      setError("Email is required.");
      return;
    }

    if (!EMAIL_RE.test(nextEmail)) {
      setError("Enter a valid email address.");
      return;
    }

    setStatus(buildAuthStatus("success", "Sending reset instructions…"));
    const { error: requestError } = await onSubmit(nextEmail);

    if (requestError) {
      setStatus(buildAuthStatus("error", "We couldn't send password reset instructions right now. Please try again."));
      return;
    }

    setStatus(buildAuthStatus("success", "If that email is linked to a BrisVO artist account, reset instructions are on the way."));
  };

  return (
    <AuthScene
      eyebrow="Password Reset"
      title="Reset your BrisVO password."
      copy="Enter your email and we'll send a secure password reset link back to this BrisVO sign-in flow."
      panelTitle="Forgot Password"
      panelCopy="Use the same email address you sign in with. Reset instructions will only go to the account owner."
      onBack={onBack}
      backLabel="Back to Login"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <AuthField
          id="forgot-password-email"
          label="Email"
          type="email"
          value={email}
          onChange={event => {
            setEmail(event.target.value);
            setError("");
            setStatus(buildAuthStatus("", ""));
          }}
          autoComplete="email"
          placeholder="artist@brisvo.com.au"
          error={error}
        />

        <button
          type="submit"
          disabled={pending}
          className="site-button site-button--primary site-button--full"
          style={{ "--button-color": accent, "--button-shadow": `${accent}44`, opacity: pending ? 0.7 : 1 }}
        >
          {pending ? "Sending…" : "Send Reset Link"}
        </button>
      </form>

      <div aria-live="polite" className="mt-5 min-h-6">
        <AuthStatusMessage status={status} />
      </div>

      <div className="mt-6 border-t border-white/10 pt-5 text-sm text-white/56">
        Remembered it?{" "}
        <button
          type="button"
          onClick={onBack}
          className="cursor-pointer bg-transparent p-0 font-semibold text-[#ff93a4] transition hover:text-white"
        >
          Back to login
        </button>
      </div>
    </AuthScene>
  );
}

function ArtistResetPasswordView({ onBackToLogin, onRequestNewLink, onSubmit, pending, recoveryReady }) {
  const [form, setForm] = useState({ password:"", confirmPassword:"" });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(buildAuthStatus("", ""));
  const [completed, setCompleted] = useState(false);

  const updateField = key => event => {
    const value = event.target.value;
    setForm(current => ({ ...current, [key]: value }));
    setErrors(current => (current[key] ? { ...current, [key]: "" } : current));
    setStatus(buildAuthStatus("", ""));
  };

  const handleSubmit = async event => {
    event.preventDefault();

    if (!recoveryReady) {
      setStatus(buildAuthStatus("error", "This password reset link is no longer available. Request a new one and try again."));
      return;
    }

    const nextErrors = {};

    if (!form.password) nextErrors.password = "Password is required.";
    else if (form.password.length < MIN_PASSWORD_LENGTH) nextErrors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;

    if (!form.confirmPassword) nextErrors.confirmPassword = "Please confirm your password.";
    else if (form.confirmPassword !== form.password) nextErrors.confirmPassword = "Passwords do not match.";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setStatus(buildAuthStatus("success", "Updating your password…"));
    const { error } = await onSubmit(form.password);

    if (error) {
      setStatus(buildAuthStatus("error", "We couldn't update your password right now. Request a new reset link and try again."));
      return;
    }

    setCompleted(true);
    setStatus(buildAuthStatus("success", "Your password has been updated. Sign in with your new password when you're ready."));
    setForm({ password: "", confirmPassword: "" });
    setErrors({});
  };

  return (
    <AuthScene
      eyebrow="Set New Password"
      title="Choose a new password for BrisVO."
      copy="This reset session is temporary. Set your new password now, then return to sign in."
      panelTitle="Reset Password"
      panelCopy="Use at least eight characters and confirm the new password before you continue."
      onBack={onBackToLogin}
      backLabel="Back to Login"
    >
      {recoveryReady ? (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <AuthField
            id="reset-password"
            label="New Password"
            type="password"
            value={form.password}
            onChange={updateField("password")}
            autoComplete="new-password"
            placeholder={`Minimum ${MIN_PASSWORD_LENGTH} characters`}
            error={errors.password}
          />
          <AuthField
            id="reset-confirm-password"
            label="Confirm Password"
            type="password"
            value={form.confirmPassword}
            onChange={updateField("confirmPassword")}
            autoComplete="new-password"
            placeholder="Re-enter your new password"
            error={errors.confirmPassword}
          />

          <button
            type="submit"
            disabled={pending || completed}
            className="site-button site-button--primary site-button--full"
            style={{ "--button-color": accent, "--button-shadow": `${accent}44`, opacity: pending || completed ? 0.7 : 1 }}
          >
            {pending ? "Updating…" : completed ? "Password Updated" : "Update Password"}
          </button>
        </form>
      ) : (
        <div className="rounded-[24px] border border-[#ff7a8b]/30 bg-[#2a1117] px-5 py-4 text-sm leading-6 text-[#ffb1bc]">
          This password reset link is no longer valid. Request a new one to continue.
        </div>
      )}

      <div aria-live="polite" className="mt-5 min-h-6">
        <AuthStatusMessage status={status} />
      </div>

      <div className="mt-6 border-t border-white/10 pt-5 text-sm text-white/56">
        {completed ? "Ready to continue?" : "Need a fresh reset link?"}{" "}
        <button
          type="button"
          onClick={completed ? onBackToLogin : onRequestNewLink}
          className="cursor-pointer bg-transparent p-0 font-semibold text-[#ff93a4] transition hover:text-white"
        >
          {completed ? "Back to login" : "Request another reset email"}
        </button>
      </div>
    </AuthScene>
  );
}

// ── AUDIO PLAYER ──────────────────────────────────────────────
function DemoRow({ demo, colour, activeId, onActivate }) {
  const ref = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pct, setPct] = useState(0);
  const [cur, setCur] = useState("0:00");
  const [dur, setDur] = useState(() => formatDemoDuration(demo.duration_secs));
  const durationLabel = dur || formatDemoDuration(demo.duration_secs);
  const isCurrentDemo = activeId === demo.file_url;
  const isLoading = loading && isCurrentDemo;
  const statusLabel = isLoading
    ? "Loading audio..."
    : playing
      ? `${cur}${durationLabel ? ` / ${durationLabel}` : ""}`
      : durationLabel || "Tap to load";

  useEffect(() => {
    if (activeId !== demo.file_url) {
      ref.current?.pause();
    }
  }, [activeId, demo.file_url]);

  const toggle = () => {
    const a = ref.current;
    if (!a) return;

    if (playing) {
      a.pause();
      setPlaying(false);
      setLoading(false);
      return;
    }

    onActivate(demo.file_url);
    setLoading(true);
    const playPromise = a.play();

    if (playPromise && typeof playPromise.then === "function") {
      playPromise
        .then(() => setPlaying(true))
        .catch(() => {
          setLoading(false);
          setPlaying(false);
        });
      return;
    }

    setPlaying(true);
  };

  return (
    <div style={{border:`2px solid ${colour}33`,borderRadius:10,marginBottom:8,overflow:"hidden",background:"#fff"}}>
      <audio ref={ref} src={demo.file_url} preload="metadata"
        onTimeUpdate={e=>{const a=e.target;setPct(a.duration?(a.currentTime/a.duration)*100:0);setCur(formatDemoDuration(a.currentTime)||"0:00");}}
        onLoadedMetadata={e=>setDur(formatDemoDuration(e.target.duration) || formatDemoDuration(demo.duration_secs))}
        onPlaying={() => { setPlaying(true); setLoading(false); }}
        onWaiting={() => setLoading(true)}
        onPause={()=>{setPlaying(false);setLoading(false);}}
        onError={() => setLoading(false)}
        onEnded={()=>{setPlaying(false);setPct(0);setCur("0:00");}}
      />
      <div style={{display:"flex",alignItems:"center",gap:10,padding:"10px 14px",cursor:isLoading?"progress":"pointer",background:playing||isLoading?colour+"18":"transparent"}} onClick={toggle}>
        <button onClick={e=>{e.stopPropagation();toggle();}}
          style={{width:36,height:36,borderRadius:"50%",background:playing||isLoading?colour:"#f0f0f0",border:"none",cursor:isLoading?"progress":"pointer",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,color:playing||isLoading?"#fff":"#444",flexShrink:0,transition:"all .2s",fontWeight:700}}
          aria-label={isLoading ? `Loading ${demo.name}` : playing ? `Pause ${demo.name}` : `Play ${demo.name}`}>
          {isLoading?"…":playing?(
            <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/></svg>
          ):(
            <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" fill="currentColor"/></svg>
          )}
        </button>
        <div style={{flex:1}}>
          <div style={{fontSize:13,fontWeight:700,color:"#111"}}>{demo.name}</div>
          <div style={{fontSize:11,color:isLoading?colour:"#888",marginTop:2,fontWeight:isLoading?700:400}}>{statusLabel}</div>
        </div>
      </div>
      {(playing||pct>0)&&(
        <div style={{padding:"0 14px 10px"}}>
          <div style={{position:"relative",height:5,background:"#eee",borderRadius:3,cursor:"pointer"}}
            onClick={e=>{const a=ref.current;if(!a?.duration)return;const r=e.currentTarget.getBoundingClientRect();a.currentTime=((e.clientX-r.left)/r.width)*a.duration;}}>
            <div style={{position:"absolute",left:0,top:0,height:"100%",width:`${pct}%`,background:colour,borderRadius:3,transition:"width .1s"}}/>
          </div>
          <div style={{fontSize:10,color:"#aaa",marginTop:4}}>{cur}{durationLabel?` / ${durationLabel}`:""}</div>
        </div>
      )}
    </div>
  );
}

// ── TALENT CARD ────────────────────────────────────────────────
// Image that asks for a resized copy first, then the original upload,
// then falls back to the initials avatar if neither loads.
function ArtistPhoto({ url, width, alt, className, eager = false, fallback }) {
  const resized = getResizedImageUrl(url, width);
  const [src, setSrc] = useState(resized || url);
  const [failed, setFailed] = useState(!url);

  useEffect(() => {
    setSrc(getResizedImageUrl(url, width) || url);
    setFailed(!url);
  }, [url, width]);

  if (failed) return fallback;

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={eager ? "high" : "auto"}
      style={{objectPosition:"top center"}}
      onError={() => {
        if (src !== url) setSrc(url);
        else setFailed(true);
      }}
    />
  );
}

function TalentCard({ talent, onClick, eager = false, previewState = "idle", onPreview }) {
  const colour = talent.brand_color || "#FF3D57";
  const demoCount = Math.max(0, Number(talent.demo_count) || 0);
  const hasPreview = Boolean(talent.preview_demo?.file_url) && typeof onPreview === "function";
  const isPlaying = previewState === "playing";
  const isLoading = previewState === "loading";
  return (
    <div className="talent-card-wrap" style={{ "--talent-color": colour }}>
    <button
      type="button"
      className="talent-card"
      onClick={onClick}
      style={{ "--talent-color": colour, "--talent-shadow": `${colour}55` }}
      aria-label={`Open ${talent.name}'s profile`}
    >
      <div className="talent-card__media">
        <ArtistPhoto
          url={talent.photo_url}
          width={480}
          alt={talent.name}
          className="talent-card__image"
          eager={eager}
          fallback={<Avatar name={talent.name} colour={colour} size={200}/>}
        />
      </div>
      <div className="talent-card__tint"/>
      <div className="talent-card__gradient"/>
      <div className="talent-card__accent"/>
      {demoCount>0&&(
        <div className="talent-card__badge">
          {demoCount} demo{demoCount>1?"s":""}
        </div>
      )}
      <div className={`talent-card__meta${hasPreview ? " talent-card__meta--with-play" : ""}`}>
        <div className="talent-card__name">{talent.name}</div>
        <div className="talent-card__tags">
          {(talent.categories||[]).slice(0,2).map(c=>(
            <span key={c} className="talent-card__tag">{c}</span>
          ))}
        </div>
      </div>
    </button>
    {hasPreview&&(
      <button
        type="button"
        className={`talent-card__play${isPlaying ? " is-playing" : ""}${isLoading ? " is-loading" : ""}`}
        onClick={() => onPreview(talent)}
        aria-label={isPlaying || isLoading ? `Stop ${talent.name}'s demo` : `Play ${talent.name}'s demo`}
        aria-pressed={isPlaying}
      >
        {isLoading ? (
          <span className="talent-card__play-spinner" aria-hidden="true"/>
        ) : isPlaying ? (
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/></svg>
        ) : (
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" fill="currentColor"/></svg>
        )}
      </button>
    )}
    </div>
  );
}

// ── SHARE LINKS ────────────────────────────────────────────────
const ARTIST_QUERY_PARAM = "artist";

function getArtistShareSlug(artist) {
  return createArtistSlug(artist?.name, artist?.id);
}

function getArtistShareUrl(artist) {
  if (typeof window === "undefined") return "";
  const url = new URL(window.location.origin + window.location.pathname);
  url.searchParams.set(ARTIST_QUERY_PARAM, getArtistShareSlug(artist));
  return url.toString();
}

function readArtistParamFromLocation() {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get(ARTIST_QUERY_PARAM) || "";
}

function findArtistByShareParam(artists, param) {
  if (!param) return null;
  const wanted = param.toLowerCase();
  return artists.find(a => getArtistShareSlug(a) === wanted || String(a.id).toLowerCase() === wanted) || null;
}

function syncArtistParamInLocation(artist) {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  if (artist) url.searchParams.set(ARTIST_QUERY_PARAM, getArtistShareSlug(artist));
  else url.searchParams.delete(ARTIST_QUERY_PARAM);
  const next = `${url.pathname}${url.search}${url.hash}`;
  if (next !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
    window.history.replaceState(window.history.state, document.title, next);
  }
}

function isMobileDevice() {
  if (typeof window === "undefined") return false;
  const coarse = window.matchMedia?.("(pointer: coarse)").matches;
  const narrow = window.matchMedia?.("(max-width: 768px)").matches;
  const uaMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "");
  return Boolean(coarse || narrow || uaMobile);
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the legacy method (needed in some in-app browsers)
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "0";
    ta.style.left = "0";
    ta.style.opacity = "0";
    ta.style.fontSize = "16px"; // stops iOS zooming in
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

function ShareButton({ talent, colour }) {
  const [open, setOpen] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [status, setStatus] = useState("");
  const wrapRef = useRef(null);
  const shareUrl = getArtistShareUrl(talent);
  const shareTitle = `${talent.name} | BrisVO`;
  const shareText = `Check out ${talent.name}, Australian voice artist on BrisVO`;
  const u = encodeURIComponent(shareUrl);
  const t = encodeURIComponent(shareText);
  const canNativeShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  // Desktop popover: close when clicking elsewhere
  useEffect(() => {
    if (!open || mobile) return undefined;
    const onDown = e => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open, mobile]);

  // Mobile sheet: close on Escape, stop background scrolling
  useEffect(() => {
    if (!open || !mobile) return undefined;
    const onKey = e => { if (e.key === "Escape") { e.stopPropagation(); setOpen(false); } };
    window.addEventListener("keydown", onKey, true);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, mobile]);

  const flash = msg => {
    setStatus(msg);
    setTimeout(() => setStatus(""), 2200);
  };

  const copyLink = async () => {
    const ok = await copyText(shareUrl);
    if (ok) {
      flash("Link copied!");
      setOpen(false);
    } else {
      window.prompt("Copy this link:", shareUrl);
    }
  };

  const nativeShare = async () => {
    try {
      await navigator.share({ title: shareTitle, text: shareText, url: shareUrl });
      setOpen(false);
    } catch (e) {
      if (e?.name !== "AbortError") {
        // Native share not allowed here — keep the menu open so another option can be picked
        console.warn("Native share failed:", e);
      }
    }
  };

  const handleClick = () => {
    setMobile(isMobileDevice());
    setOpen(o => !o);
  };

  const links = [
    { label: "WhatsApp", href: `https://api.whatsapp.com/send?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}` },
    { label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    ...(mobile ? [{ label: "Text message", href: `sms:?&body=${encodeURIComponent(`${shareText} ${shareUrl}`)}`, sameTab: true }] : []),
    { label: "X / Twitter", href: `https://twitter.com/intent/tweet?url=${u}&text=${t}` },
    { label: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
    { label: "Email", href: `mailto:?subject=${encodeURIComponent(shareTitle)}&body=${encodeURIComponent(`${shareText}\n\n${shareUrl}`)}`, sameTab: true },
  ];

  const items = (
    <>
      {mobile && canNativeShare && (
        <button type="button" role="menuitem" className="share__item share__item--primary" onClick={nativeShare}>
          Share via your phone…
        </button>
      )}
      {links.map(l => (
        <a key={l.label} role="menuitem" className="share__item" href={l.href}
          target={l.sameTab ? undefined : "_blank"} rel="noopener noreferrer"
          onClick={() => setOpen(false)}>
          {l.label}
        </a>
      ))}
      <button type="button" role="menuitem" className="share__item" onClick={copyLink}>
        Copy link
      </button>
    </>
  );

  return (
    <div className="share" ref={wrapRef}>
      <button type="button" className="share__button" onClick={handleClick} aria-haspopup="menu" aria-expanded={open}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/>
        </svg>
        {status || "Share"}
      </button>
      {open && !mobile && (
        <div className="share__menu" role="menu" style={{ "--share-color": colour }}>
          {items}
        </div>
      )}
      {open && mobile && typeof document !== "undefined" && createPortal(
        <div className="share-sheet" onClick={e => e.target === e.currentTarget && setOpen(false)}>
          <div className="share-sheet__panel" role="menu" style={{ "--share-color": colour }}>
            <div className="share-sheet__title">Share {talent.name}</div>
            {items}
            <button type="button" className="share-sheet__cancel" onClick={() => setOpen(false)}>Cancel</button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

// ── TALENT MODAL ──────────────────────────────────────────────
function TalentModal({ talent, onClose, detailLoading = false, detailError = "" }) {
  const [activeDemo, setActiveDemo] = useState(null);
  const [enqForm, setEnqForm] = useState({name:"",email:"",company:"",project_type:"",message:""});
  const [enqSent, setEnqSent] = useState(false);
  const [enqLoading, setEnqLoading] = useState(false);
  const colour = talent.brand_color || "#FF3D57";
  const demos = Array.isArray(talent.demos) ? talent.demos : [];
  const hasResolvedDemos = Array.isArray(talent.demos);
  const demoCount = Math.max(0, Number(talent.demo_count) || demos.length);
  const showDemoSection = detailLoading || Boolean(detailError) || hasResolvedDemos || demoCount > 0;

  useEffect(() => {
    const onKeyDown = e => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const submitEnquiry = async () => {
    if(!enqForm.name||!enqForm.email||!enqForm.message) return;
    setEnqLoading(true);
    try {
      await sb("enquiries", {
        method:"POST",
        body: JSON.stringify({ artist_id: talent.id, sender_name: enqForm.name, sender_email: enqForm.email, sender_company: enqForm.company, project_type: enqForm.project_type, message: enqForm.message }),
        prefer: "return=minimal",
      });
      setEnqSent(true);
    } catch(e) { console.error(e); }
    setEnqLoading(false);
  };

  return (
    <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div
        className="modal-panel modal-form"
        style={{ "--modal-color": colour, "--modal-shadow": `${colour}55`, "--field-focus": colour }}
      >
        <button type="button" className="modal-close" onClick={onClose} style={{borderColor: colour}}>✕</button>
        <div className="modal-header">
          <div className="modal-media">
            <ArtistPhoto
              url={talent.photo_url}
              width={720}
              alt={talent.name}
              className="modal-media__image"
              eager
              fallback={<div className="modal-media__fallback"><Avatar name={talent.name} colour={colour} size={240}/></div>}
            />
            <div className="modal-media__accent"/>
          </div>
          <div className="modal-hero" style={{background:`linear-gradient(135deg,${colour}ee,${colour}aa)`}}>
            <div className="modal-chip-list">
              {(talent.categories||[]).map(c=>(
                <span key={c} className="modal-chip">{c}</span>
              ))}
            </div>
            <h2 className="modal-title">{talent.name}</h2>
            <div className="modal-subtitle">{talent.gender} · Australian Voice Artist</div>
            {demoCount>0&&(
              <div className="modal-demo-pill">
                🎙 {demoCount} demo reel{demoCount>1?"s":""}
              </div>
            )}
            <ShareButton talent={talent} colour={colour}/>
          </div>
        </div>
        <div className="modal-body">
          {showDemoSection&&(
            <div className="modal-section">
              <div className="section-label" style={{color: colour}}>Demo Reels</div>
              {detailLoading?(
                <p className="modal-copy">Loading demo reels…</p>
              ):detailError?(
                <div
                  className="rounded-[18px] border px-4 py-3 text-sm"
                  style={{borderColor:`${colour}33`,background:`${colour}12`,color:"#f8d7dc"}}
                >
                  {detailError}
                </div>
              ):demos.length>0?(
                demos.map((demo, index)=><DemoRow key={demo.id ?? demo.file_url ?? index} demo={demo} colour={colour} activeId={activeDemo} onActivate={setActiveDemo}/>)
              ):(
                <p className="modal-copy">No MP3 demo reels were found for this artist yet.</p>
              )}
            </div>
          )}
          {talent.bio&&(
            <div className="modal-section">
              <div className="section-label" style={{color: colour}}>About</div>
              <p className="modal-copy">{talent.bio}</p>
            </div>
          )}
          <div className="modal-form-section">
            <div className="section-label" style={{color: colour}}>Enquire About This Artist</div>
            {enqSent?(
              <div className="modal-success" style={{background:`${colour}11`,borderColor:`${colour}44`}}>
                <div className="modal-success__icon">✅</div>
                <div className="modal-success__title">Message sent!</div>
                <div className="modal-success__text">We've received your enquiry and will be in touch shortly.</div>
              </div>
            ):(
              <div className="form-grid form-grid--two modal-form-grid">
                {[["Name *","name","text","Your name"],["Email *","email","email","your@email.com"],["Company","company","text","Your company"],["Project Type","project_type","text","e.g. TVC, Radio, Corporate"]].map(([lbl,k,type,ph])=>(
                  <div key={k} className="form-field">
                    <label className="field-label">{lbl}</label>
                    <input
                      type={type}
                      value={enqForm[k]}
                      onChange={e=>setEnqForm(f=>({...f,[k]:e.target.value}))}
                      placeholder={ph}
                      className="field-input"
                    />
                  </div>
                ))}
                <div className="form-field form-span-full">
                  <label className="field-label">Message *</label>
                  <textarea
                    value={enqForm.message}
                    onChange={e=>setEnqForm(f=>({...f,message:e.target.value}))}
                    placeholder="Tell us about your project…"
                    className="field-input field-textarea"
                  />
                </div>
                <div className="form-span-full">
                  <button
                    type="button"
                    onClick={submitEnquiry}
                    disabled={enqLoading}
                    className="site-button site-button--primary site-button--full"
                    style={{ "--button-color": colour, "--button-shadow": `${colour}44`, opacity: enqLoading ? 0.7 : 1 }}
                  >
                    {enqLoading?"Sending…":"Send Enquiry"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── NEWSLETTER ────────────────────────────────────────────────
function NewsletterSection() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    const nextName = name.trim();
    const nextEmail = email.trim();
    if(!nextName||!EMAIL_RE.test(nextEmail)||loading) return;
    setError("");
    setLoading(true);
    try {
      await invokeFunction("newsletter-signup", { name: nextName, email: nextEmail });
      setSubmitted(true);
    } catch (err) {
      console.error(err);
      setError("Something went wrong \u2014 please try again in a moment.");
    }
    setLoading(false);
  };

  return (
    <section id="newsletter" className="newsletter-section anchor-target">
      {["#7C3AED","#FF3D57","#00C48C"].map((c,i)=>(
        <div
          key={i}
          className="newsletter-section__glow"
          style={{background:c,left:i===0?"5%":i===1?"55%":"30%",top:i===0?"-10%":i===1?"20%":"50%"}}
        />
      ))}
      <div className="newsletter-section__inner content-shell content-shell--narrow">
        <div className="section-eyebrow">Stay Connected</div>
        <h3 className="newsletter-section__title">Sign up to our newsletter</h3>
        <p className="newsletter-section__copy">Stay up to date with the latest news, special events, membership opportunities, and promotions.</p>
        {submitted?(
          <div className="newsletter-success">
            <div className="newsletter-success__icon">✅</div>
            <div className="newsletter-success__title">You're on the list!</div>
            <div className="newsletter-success__text">Thanks {name.split(" ")[0]} — we'll be in touch with all things BrisVO.</div>
          </div>
        ):(
          <div className="newsletter-form">
            <div className="form-grid form-grid--two newsletter-form-grid">
              {[["Your Name",name,setName,"text"],["Email Address",email,setEmail,"email"]].map(([ph,val,set,type])=>(
                <input key={ph} type={type} value={val} onChange={e=>set(e.target.value)} placeholder={ph}
                  onKeyDown={e=>e.key==="Enter"&&handleSubmit()}
                  className="field-input field-input--dark"
                />
              ))}
            </div>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading}
              className="site-button site-button--primary site-button--full"
              style={{ "--button-color": accent, "--button-shadow": `${accent}44`, opacity: loading ? 0.7 : 1 }}
            >
              {loading?"Signing up…":"Sign Up"}
            </button>
            <p className="newsletter-form__hint">No spam. Unsubscribe anytime.</p>
            {error && (
              <p className="newsletter-form__error" style={{ color: "#FF6B6B", marginTop: "0.75rem", textAlign: "center" }}>{error}</p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

// ── MAIN APP ──────────────────────────────────────────────────
export default function App() {
  const [artists, setArtists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [preview, setPreview] = useState({ id: null, state: "idle" });
  const previewAudioRef = useRef(null);
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [selectedDetailLoading, setSelectedDetailLoading] = useState(false);
  const [selectedDetailError, setSelectedDetailError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [view, setView] = useState(() => (detectRecoveryModeFromLocation() ? "reset-password" : "home"));
  const [session, setSession] = useState(null);
  const [artistProfile, setArtistProfile] = useState(null);
  const [artistLoading, setArtistLoading] = useState(false);
  const [artistError, setArtistError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [resetRecoveryReady, setResetRecoveryReady] = useState(() => detectRecoveryModeFromLocation());
  const [authEmailPrefill, setAuthEmailPrefill] = useState("");
  const artistDetailCacheRef = useRef(new Map());
  const sessionUser = session?.user ?? null;

  const closeSelectedArtist = () => {
    syncArtistParamInLocation(null);
    setSelected(null);
    setSelectedDetail(null);
    setSelectedDetailLoading(false);
    setSelectedDetailError("");
  };

  // Card demo preview: one shared audio element, so only one card plays at a time.
  const stopPreview = () => {
    const audio = previewAudioRef.current;
    if (audio) {
      audio.onplaying = audio.onwaiting = audio.onended = audio.onerror = null;
      audio.pause();
    }
    setPreview({ id: null, state: "idle" });
  };

  const handlePreview = talent => {
    const fileUrl = talent?.preview_demo?.file_url;
    if (!fileUrl) return;

    if (preview.id === talent.id) {
      stopPreview();
      return;
    }

    let audio = previewAudioRef.current;
    if (!audio) {
      audio = new Audio();
      audio.preload = "none";
      previewAudioRef.current = audio;
    }

    audio.pause();
    const update = state => setPreview(current => (current.id === talent.id ? { id: talent.id, state } : current));
    const reset = () => setPreview(current => (current.id === talent.id ? { id: null, state: "idle" } : current));
    audio.onplaying = () => update("playing");
    audio.onwaiting = () => update("loading");
    audio.onended = reset;
    audio.onerror = reset;
    audio.src = fileUrl;
    setPreview({ id: talent.id, state: "loading" });

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(reset);
    }
  };

  useEffect(() => () => {
    previewAudioRef.current?.pause();
  }, []);

  const handleArtistSelect = artist => {
    stopPreview();
    const cachedDetail = artistDetailCacheRef.current.get(artist.id);

    syncArtistParamInLocation(artist);
    setSelected(artist);
    setSelectedDetail(cachedDetail ? normaliseArtistDetail(cachedDetail, artist) : null);
    setSelectedDetailLoading(!cachedDetail);
    setSelectedDetailError("");
    setMenuOpen(false);
  };

  // Session setup: read the initial Supabase session on mount.
  useEffect(() => {
    let active = true;

    const syncSession = async () => {
      const { data, error } = await supabase.auth.getSession();

      if (error) {
        logAuthError("Session check error:", error);
        return;
      }

      if (!active) return;
      setSession(data.session);

      if (detectRecoveryModeFromLocation()) {
        setResetRecoveryReady(true);
        setView("reset-password");
        return;
      }

      if (!data.session) {
        setView("home");
      }
    };

    syncSession();

    // Auth listener: keep session state in sync with login/logout changes.
    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;

      setSession(nextSession);

      if (event === "PASSWORD_RECOVERY" || detectRecoveryModeFromLocation()) {
        setResetRecoveryReady(true);
        setView("reset-password");
        return;
      }

      if (!nextSession) {
        setView("home");
        setSelected(null);
        setSelectedDetail(null);
        setSelectedDetailLoading(false);
        setSelectedDetailError("");
        setMenuOpen(false);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const handleArtistProfileChange = nextProfile => {
    if (!nextProfile) {
      setArtistProfile(null);
      return;
    }

    const summaryProfile = normaliseArtistSummary(
      nextProfile,
      nextProfile.demos?.length,
      Array.isArray(nextProfile.demos) ? sortDemos(nextProfile.demos)[0] || null : null,
    );
    const normalisedProfile = normaliseArtistDetail(nextProfile, summaryProfile);

    setArtistProfile(normalisedProfile);
    artistDetailCacheRef.current.set(normalisedProfile.id, normalisedProfile);
    setArtists(current => {
      const hasArtist = current.some(artist => artist.id === normalisedProfile.id);

      if (!normalisedProfile.is_published) {
        return current.filter(artist => artist.id !== normalisedProfile.id);
      }

      if (!hasArtist) {
        return [summaryProfile, ...current];
      }

      return current.map(artist =>
        artist.id === normalisedProfile.id
          ? {
              ...artist,
              ...summaryProfile,
            }
          : artist,
      );
    });
    setSelected(current => (
      current?.id === normalisedProfile.id
        ? {
            ...current,
            ...summaryProfile,
          }
        : current
    ));
    setSelectedDetail(current => (current?.id === normalisedProfile.id ? normalisedProfile : current));
  };

  const handleLogin = async (email, password) => {
    setAuthLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        logAuthError("Login error:", error);
        return { data, error };
      }

      setSession(data.session);
      setView("home");
      return { data, error: null };
    } finally {
      setAuthLoading(false);
    }
  };

  const handleForgotPassword = async email => {
    setAuthLoading(true);

    try {
      const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: getAuthRedirectUrl(),
      });

      if (error) {
        logAuthError("Forgot password request failed:", error);
      }

      return { data, error };
    } finally {
      setAuthLoading(false);
    }
  };

  const handleResetPassword = async password => {
    setAuthLoading(true);

    try {
      const { data, error } = await supabase.auth.updateUser({ password });

      if (error) {
        logAuthError("Password reset update failed:", error);
      }

      return { data, error };
    } finally {
      setAuthLoading(false);
    }
  };

  // Logout handler: sign out and return the app to the landing page state.
  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      logAuthError("Logout error:", error);
      return;
    }

    setSession(null);
    setArtistProfile(null);
    setArtistError("");
    setArtistLoading(false);
    setView("home");
    closeSelectedArtist();
    setMenuOpen(false);
    setResetRecoveryReady(false);
    clearRecoveryParamsFromLocation();
  };

  const handleRequestAnotherReset = () => {
    clearRecoveryParamsFromLocation();
    setResetRecoveryReady(false);
    setAuthEmailPrefill(session?.user?.email || authEmailPrefill);
    setView("forgot-password");
  };

  const handleBackToLogin = async () => {
    clearRecoveryParamsFromLocation();
    setResetRecoveryReady(false);

    if (session) {
      const { error } = await supabase.auth.signOut();

      if (error) {
        logAuthError("Reset flow sign out failed:", error);
      }
    }

    setSession(null);
    setView("login");
  };

  useEffect(() => {
    let cancelled = false;

    const initArtists = async () => {
      setLoading(true);
      setLoadError(false);
      try {
        const data = await fetchPublishedArtistSummaries();
        if (!cancelled) {
          setArtists(shuffleArtists(data));
          const sharedArtist = findArtistByShareParam(data, readArtistParamFromLocation());
          if (sharedArtist) handleArtistSelect(sharedArtist);
        }
      } catch(e) {
        if (!cancelled) {
          console.error("Failed to load artists:", e);
          setLoadError(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    initArtists();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);
  // Artist fetch: load the profile row that belongs to the logged-in artist.
  useEffect(() => {
    let cancelled = false;

    const loadArtistProfile = async () => {
      if (!sessionUser?.id) {
        setArtistProfile(null);
        setArtistError("");
        setArtistLoading(false);
        return;
      }

      setArtistLoading(true);
      setArtistError("");

      try {
        let profile = await fetchOwnedArtistProfile(sessionUser.id);

        if (!profile) {
          profile = await createStarterArtistProfile(sessionUser);
        }

        if (cancelled) return;

        handleArtistProfileChange(profile);
        setArtistError("");
      } catch (error) {
        if (!cancelled) {
          console.error("Artist profile fetch error:", error.message);
          setArtistProfile(null);
          setArtistError("We couldn't load your artist profile right now.");
        }
      } finally {
        if (!cancelled) {
          setArtistLoading(false);
        }
      }
    };

    loadArtistProfile();

    return () => {
      cancelled = true;
    };
  }, [sessionUser]);
  useEffect(() => {
    if (!selected?.id) {
      setSelectedDetail(null);
      setSelectedDetailLoading(false);
      setSelectedDetailError("");
      return;
    }

    const cachedDetail = artistDetailCacheRef.current.get(selected.id);

    if (cachedDetail) {
      setSelectedDetail(normaliseArtistDetail(cachedDetail, selected));
      setSelectedDetailLoading(false);
      setSelectedDetailError("");
      return;
    }

    let cancelled = false;

    const loadSelectedArtistDetail = async () => {
      setSelectedDetail(null);
      setSelectedDetailLoading(true);
      setSelectedDetailError("");

      try {
        const detail = await fetchPublishedArtistDetail(selected.id, selected);

        if (cancelled) return;

        artistDetailCacheRef.current.set(selected.id, detail);
        setSelectedDetail(detail);
        setArtists(current =>
          current.map(artist =>
            artist.id === detail.id
              ? {
                  ...artist,
                  ...normaliseArtistSummary(detail, detail.demo_count, detail.demos?.[0] || artist.preview_demo),
                }
              : artist,
          ),
        );
      } catch (error) {
        if (!cancelled) {
          console.error("Failed to load artist detail:", error);
          setSelectedDetailError("We couldn't load this artist's demo reels right now.");
        }
      } finally {
        if (!cancelled) {
          setSelectedDetailLoading(false);
        }
      }
    };

    loadSelectedArtistDetail();

    return () => {
      cancelled = true;
    };
  }, [selected]);
  useEffect(() => {
    document.body.classList.toggle("body-lock", view==="home" && (menuOpen || Boolean(selected)));
    return () => document.body.classList.remove("body-lock");
  }, [menuOpen, selected, view]);
  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = e => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth > 1024) setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
    };
  }, [menuOpen]);

  const filtered = artists.filter(t => {
    const categories = Array.isArray(t.categories) ? t.categories : [];
    const gender = typeof t.gender === "string" ? t.gender.trim().toLowerCase() : "";
    const isGenderFilter = GENDER_FILTERS.has(filter);
    const mc = filter === "All"
      || (isGenderFilter
        ? gender === filter.toLowerCase() || categories.includes(filter)
        : categories.includes(filter));
    const ms = !search || t.name.toLowerCase().includes(search.toLowerCase());
    return mc && ms;
  });

  // Stop a card demo once its card is no longer on screen: filtered out,
  // or the visitor has moved to another view such as Artist Login.
  const previewVisible = view === "home" && !session && filtered.some(t => t.id === preview.id);
  useEffect(() => {
    if (preview.id !== null && !previewVisible) stopPreview();
  }, [preview.id, previewVisible]);
  const scrollToSection = id => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const handleNavSelect = item => {
    setMenuOpen(false);
    if (item.type === "filter") {
      setFilter(item.value);
      setSearch("");
      scrollToSection("artists");
      return;
    }
    scrollToSection(item.value);
  };
  const handleViewSelect = nextView => {
    setView(nextView);
    setMenuOpen(false);
    closeSelectedArtist();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Dashboard conditional rendering: authenticated users go straight to the dashboard.
  if (session && view !== "reset-password") {
    return (
      <Dashboard
        session={session}
        user={session?.user ?? null}
        artistProfile={artistProfile}
        artistLoading={artistLoading}
        artistError={artistError}
        onArtistProfileChange={handleArtistProfileChange}
        onLogout={handleLogout}
      />
    );
  }

  if (view==="login") {
    return (
      <ArtistLoginView
        onBack={()=>handleViewSelect("home")}
        onForgotPassword={email => {
          setAuthEmailPrefill(email);
          handleViewSelect("forgot-password");
        }}
        onLogin={handleLogin}
        loginPending={authLoading}
      />
    );
  }

  if (view==="forgot-password") {
    return (
      <ArtistForgotPasswordView
        onBack={() => handleViewSelect("login")}
        onSubmit={handleForgotPassword}
        pending={authLoading}
        initialEmail={authEmailPrefill}
      />
    );
  }

  if (view==="reset-password") {
    return (
      <ArtistResetPasswordView
        onBackToLogin={handleBackToLogin}
        onRequestNewLink={handleRequestAnotherReset}
        onSubmit={handleResetPassword}
        pending={authLoading}
        recoveryReady={resetRecoveryReady || Boolean(session)}
      />
    );
  }

  return (
    <div className="app-shell">
      <nav className="site-nav">
        <div className="site-nav__bar">
          <div className="site-nav__left">
            <div className="brand-mark brand-mark--medium">Bris<span style={{color:accent}}>VO</span></div>
            <div className="site-nav__links">
              {NAV_ITEMS.map(item=>(
                <button type="button" key={item.label} className="nav-link" onClick={()=>handleNavSelect(item)}>
                  {item.label}
                </button>
              ))}
              <a className="nav-link" href={RATE_CARD_DOWNLOAD} download={RATE_CARD_FILENAME}>
                Rate Card
              </a>
            </div>
          </div>
          <div className="site-nav__actions">
            <div className="site-nav__status">
              <div
                className="site-nav__status-dot"
                style={{
                  background: artists.length>0?"#00C48C":"#FFB400",
                  boxShadow: artists.length>0?"0 0 6px #00C48C":"0 0 6px #FFB400",
                }}
              />
              <span className="site-nav__status-text">{loading?"Loading artists":artists.length>0?`${artists.length} artists live`:"Artists coming soon"}</span>
            </div>
            <button
              type="button"
              onClick={()=>handleViewSelect("login")}
              className="site-button site-button--ghost site-button--compact site-nav__login"
            >
              Artist Login
            </button>
            <button
              type="button"
              className={`site-nav__toggle${menuOpen ? " is-open" : ""}`}
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
              onClick={() => setMenuOpen(open => !open)}
            >
              <span className="sr-only">{menuOpen ? "Close navigation menu" : "Open navigation menu"}</span>
              <span className="site-nav__toggle-line site-nav__toggle-line--top"/>
              <span className="site-nav__toggle-line site-nav__toggle-line--middle"/>
              <span className="site-nav__toggle-line site-nav__toggle-line--bottom"/>
            </button>
          </div>
        </div>
        <div id="mobile-navigation" className={`mobile-nav${menuOpen ? " is-open" : ""}`}>
          <div className="mobile-nav__inner">
            {NAV_ITEMS.map(item=>(
              <button type="button" key={item.label} className="nav-link mobile-nav__link" onClick={()=>handleNavSelect(item)}>
                {item.label}
              </button>
            ))}
            <a
              className="nav-link mobile-nav__link"
              href={RATE_CARD_DOWNLOAD}
              download={RATE_CARD_FILENAME}
              onClick={() => setMenuOpen(false)}
            >
              Rate Card
            </a>
            <div className="mobile-nav__meta">
              <div className="mobile-nav__status">
                <div
                  className="site-nav__status-dot"
                  style={{
                    background: artists.length>0?"#00C48C":"#FFB400",
                    boxShadow: artists.length>0?"0 0 6px #00C48C":"0 0 6px #FFB400",
                  }}
                />
                <span className="site-nav__status-text">{loading?"Loading artists":artists.length>0?`${artists.length} artists live`:"Artists coming soon"}</span>
              </div>
              <button
                type="button"
                onClick={()=>handleViewSelect("login")}
                className="site-button site-button--ghost site-button--compact mobile-nav__login"
              >
                Artist Login
              </button>
            </div>
          </div>
        </div>
      </nav>

      <section className="hero-section">
        {["#FF3D57","#7C3AED","#00C48C","#FF6B1A"].map((c,i)=>(
          <div
            key={i}
            className="hero-section__glow"
            style={{background:c,left:i===0?"3%":i===1?"68%":i===2?"38%":"15%",top:i===0?"-5%":i===1?"-15%":i===2?"35%":"55%"}}
          />
        ))}
        <div className="hero-section__content">
          <div className="section-eyebrow">Brisbane Voice Artists</div>
          <h1 className="hero-section__title">making waves</h1>
          <div className="hero-section__subtitle">since 1996</div>
          <p className="hero-section__copy">Queensland's premier collection of professional voice talent — commercial, corporate, character, and beyond.</p>
        </div>
      </section>

      <div className="filter-bar">
        <div className="filter-bar__inner">
          <div className="filter-bar__tabs">
            {CATS.map(c=>(
              <button
                type="button"
                key={c}
                onClick={()=>setFilter(c)}
                className={`filter-pill${filter===c ? " is-active" : ""}`}
                style={filter===c ? { "--pill-color": accent } : undefined}
              >
                {c}
              </button>
            ))}
          </div>
          <input
            value={search}
            onChange={e=>setSearch(e.target.value)}
            placeholder="Search artists…"
            className="filter-search"
          />
        </div>
      </div>

      <section id="artists" className="artist-grid-section anchor-target">
        <div className="content-shell content-shell--wide">
          {loading?(
            <div className="talent-grid" aria-busy="true" aria-label="Loading artists">
              {Array.from({ length: 12 }, (_, index) => (
                <div key={index} className="talent-card talent-card--skeleton" aria-hidden="true"/>
              ))}
            </div>
          ):loadError?(
            <div className="empty-state">
              <div className="empty-state__title">We couldn't load the artists just now</div>
              <div className="empty-state__text">Check your connection and try again.</div>
              <button type="button" className="empty-state__retry" onClick={()=>setReloadKey(key=>key+1)}>Try again</button>
            </div>
          ):artists.length===0?(
            <div className="empty-state">
              <div className="empty-state__icon">🎙</div>
              <div className="empty-state__title">No artists yet</div>
              <div className="empty-state__text">No published artists are available right now.</div>
            </div>
          ):(
            <div className="talent-grid">
              {filtered.map((t, index)=>(
                <TalentCard
                  key={t.id}
                  talent={t}
                  eager={index < 6}
                  onClick={()=>handleArtistSelect(t)}
                  previewState={preview.id===t.id ? preview.state : "idle"}
                  onPreview={handlePreview}
                />
              ))}
            </div>
          )}
          {!loading&&filtered.length===0&&artists.length>0&&(
            <div className="empty-state empty-state--compact">No artists found.</div>
          )}
        </div>
      </section>

      <section id="about" className="about-section anchor-target">
        <div className="about-section__hero">
          {["#FF3D57","#7C3AED"].map((c,i)=>(
            <div
              key={i}
              className="about-section__glow"
              style={{background:c,left:i===0?"-5%":"60%",top:i===0?"10%":"-20%"}}
            />
          ))}
          <div className="about-section__hero-inner content-shell">
            <div className="section-eyebrow">About BrisVO</div>
            <h2 className="about-section__title">The voices in your head<br/>are close to hand</h2>
          </div>
        </div>
        <div className="about-section__grid content-shell">
          <div>
            <div className="section-label" style={{color: accent}}>Who We Are</div>
            <p className="about-section__lede">BrisVO is not a company nor an agent, but a <strong style={{color:"#fff"}}>collective</strong> — a pool of reliable, accessible, independent voice-over talent of the highest calibre.</p>
            <p className="about-section__copy">The initiative was established in 1996 to highlight the best of Brisbane-based voice talent and become the go-to place to assist the people who hire us. We strive not only to foster excellence in our industry, but make finding, quoting and booking talent as simple as possible.</p>
            <p className="about-section__copy">As local, professional voice-over artists, we are very proud of what we do. Let us know how BrisVO can help you bring your ideas to life.</p>
          </div>
          <div>
            <div className="section-label" style={{color: accent}}>What We Offer</div>
            <p className="about-section__copy">All BrisVO talent can accept your brief, analyse your script, respond to direction and come up with the goods — without wasting valuable studio time, letting you get on with the job.</p>
            <p className="about-section__quote" style={{borderLeftColor: accent}}>"We'd love to speak for you, giving voice to your client's project in a professional manner that will leave both you &amp; your client delighted with the result."</p>
            <div className="about-section__offers">
              {OFFER_ITEMS.map(([icon,title,desc])=>(
                <div key={title} className="about-section__offer">
                  <span className="about-section__offer-icon">{icon}</span>
                  <div>
                    <div className="about-section__offer-title">{title}</div>
                    <div className="about-section__offer-text">{desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <StudiosSection/>

      <NewsletterSection/>

      <footer id="footer" className="site-footer anchor-target">
        <div className="site-footer__inner content-shell">
          <div className="brand-mark brand-mark--small">Bris<span style={{color:accent}}>VO</span></div>
          <div className="site-footer__links">
            {FOOTER_LINKS.map(label=>(
              label === "Rate Card" ? (
                <a key={label} className="footer-link footer-link--download" href={RATE_CARD_DOWNLOAD} download={RATE_CARD_FILENAME}>
                  {label}
                </a>
              ) : (
                <span key={label} className="footer-link">{label}</span>
              )
            ))}
          </div>
          <p className="site-footer__copy">©2025 BrisVO. All rights reserved.</p>
        </div>
      </footer>

      {selected&&(
        <TalentModal
          talent={selectedDetail || selected}
          onClose={closeSelectedArtist}
          detailLoading={selectedDetailLoading}
          detailError={selectedDetailError}
        />
      )}
    </div>
  );
}
