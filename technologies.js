(() => {
  const section = document.querySelector("#stack");
  if (!section) return;

  const filters = section.querySelector(".technology-filters");
  const buttons = [...filters.querySelectorAll("[data-filter]")];
  const items = [...section.querySelectorAll(".technology-item")];
  const results = section.querySelector(".technology-results");
  const cards = [...section.querySelectorAll(".technology-card")];
  const detail = section.querySelector("#technology-detail");
  const empty = detail.querySelector(".technology-detail-empty");
  const content = detail.querySelector(".technology-detail-content");
  const status = detail.querySelector(".technology-selection-status");
  const fields = {
    icon: detail.querySelector("#technology-detail-icon"),
    name: detail.querySelector("#technology-detail-name"),
    category: detail.querySelector("#technology-detail-category"),
    role: detail.querySelector("#technology-detail-role"),
    description: detail.querySelector("#technology-detail-description"),
  };
  let selectedCard = null;

  function showTechnology(card, announce = false) {
    if (selectedCard !== card) {
      selectedCard = card;
      cards.forEach((option) => {
        const selected = option === card;
        option.classList.toggle("is-selected", selected);
        option.setAttribute("aria-pressed", String(selected));
      });
      fields.icon.src = card.querySelector("img").getAttribute("src");
      fields.name.textContent = card.dataset.name;
      fields.category.textContent = card.dataset.categoryLabel;
      fields.role.textContent = card.dataset.role;
      fields.description.textContent = card.dataset.description;
      empty.hidden = true;
      content.hidden = false;
    }
    if (announce) status.textContent = card.dataset.name + ": " + card.dataset.description;
  }

  cards.forEach((card) => {
    card.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse" || event.pointerType === "pen") showTechnology(card);
    });
    card.addEventListener("focus", () => showTechnology(card, true));
    card.addEventListener("click", () => {
      showTechnology(card, true);
      // Bring the detail into view when the layout stacks on a small screen.
      if (window.innerWidth <= 740) {
        const rect = detail.getBoundingClientRect();
        if (rect.top >= window.innerHeight || rect.bottom <= 0) {
          detail.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
        }
      }
    });
  });

  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      const category = button.dataset.filter;
      let count = 0;
      items.forEach((item) => {
        const visible = category === "all" || item.dataset.category === category;
        item.hidden = !visible;
        if (visible) count++;
      });
      if (selectedCard?.closest(".technology-item").hidden) {
        selectedCard.classList.remove("is-selected");
        selectedCard.setAttribute("aria-pressed", "false");
        selectedCard = null;
        empty.hidden = false;
        content.hidden = true;
        status.textContent = "";
      }
      buttons.forEach((option) => {
        const selected = option === button;
        option.classList.toggle("is-active", selected);
        option.setAttribute("aria-pressed", String(selected));
      });
      const label = category === "all" ? "" : " · " + button.firstChild.textContent.trim();
      results.textContent = count + " technologies shown" + label;
    });
  });
  filters.hidden = false;

  // ── FASE PIN: teks pergi ke atas, workstation tinggal dan mengecil ─────────
  // Panggung dipaku selama bagian tech stack tergulir. Disimpan di sini karena
  // scroll-motion.js membacanya lewat window untuk menentukan posisi tahan.
  const stageEl = section.querySelector("#technologies-stage");
  const copyEl = section.querySelector("#technologies-copy");
  const dockEl = section.querySelector("#technology-monitor-dock");
  const headingEl = section.querySelector(".technologies-heading");
  if (stageEl && copyEl && dockEl) {
    let pinPending = false;
    function updatePin() {
      pinPending = false;
      const rect = stageEl.getBoundingClientRect();
      const travel = Math.max(1, rect.height - window.innerHeight);
      const pin = Math.min(1, Math.max(0, -rect.top / travel));
      copyEl.style.opacity = String(1 - Math.min(1, pin * 2.4));
      copyEl.style.transform = `translateY(${-pin * 80}px)`;
      if (headingEl) headingEl.style.opacity = String(1 - Math.min(1, pin * 2.4));
      window.keyboardTechPinProgress = pin;
      window.keyboardTechShrink = 0.06 * Math.min(1, Math.max(0, (pin - 0.3) / 0.7));
    }
    function requestPin() {
      if (pinPending) return;
      pinPending = true;
      requestAnimationFrame(updatePin);
    }
    window.addEventListener("scroll", requestPin, { passive: true });
    window.addEventListener("resize", requestPin);
    updatePin();
  }

  // ── RAIL TRAPESIUM + PANEL INFO: CAPABILITIES DI ATAS WORKSTATION ───────────
  // Daftar tech stack sekarang hidup di sebelah kanan workstation sebagai rail
  // trapesium (baris-barisnya menghadap kiri, ke arah PC), dan info tiap tech
  // tampil di panel di atas monitor. Scroll tech stack memilih tech berikutnya
  // sendiri; begitu tech terakhir dipilih, rail lepas dan halaman berikutnya
  // (SELECTED WORKS) yang mengambil alih scroll.
  //
  // Keduanya overlay fixed di <body>, bukan anak dari dock: workstation adalah
  // kanvas fixed, jadi apa pun yang ada di dalam section tidak akan pernah
  // tergambar di atasnya. Posisinya diambil dari rect layar monitor yang
  // dipublikasikan script.js setiap frame.
  const railEl = document.getElementById("tech-rail");
  const hudEl = document.getElementById("hud");
  // Elemen HUD. Kartu tengah dulu #tech-info; sekarang seluruh HUD yang
  // mengikuti tech aktif, jadi rujukannya satu objek.
  const infoEl = hudEl;

  // Warna brand per tech: hanya untuk glow/aksen (border kartu, rail, lampu,
  // kipas PC). Teks tetap memakai token situs supaya kontras tidak rusak.
  const BRAND = {
    "React": "#61dafb", "Next.js": "#9be7ff", "TypeScript": "#4f9cf0",
    "JavaScript": "#f7df1e", "Tailwind CSS": "#38bdf8",
    "Laravel": "#ff4b3e", "Node.js": "#6cc24a", "Express.js": "#b8c4d0",
    "MySQL": "#3fa9c9", "Supabase": "#3ecf8e",
    "Flutter": "#47c5fb", "Dart": "#00c2b2",
    "Git": "#f05033", "GitHub": "#d0d7de", "Postman": "#ff6c37",
    "Laragon": "#9b7bff", "Cloudflare Pages": "#f6821f", "Vercel": "#e6e9ee",
  };

  // Konten HUD. Ditulis per KATEGORI (bukan 18 salinan) lalu ditimpa field
  // khusus untuk tech yang punya cerita sendiri. Teks sengaja kalimat penuh:
  // spesifikasi produk meminta copywriting padat, bukan fragmen.
  const HUD_BY_CATEGORY = {
    frontend: {
      problem:
        "Interfaces rot before they break. A component that renders fast today becomes the slowest screen in the product once data volume and interaction count grow, and the cost shows up as layout thrash and re-render storms nobody can attribute to a file. The fix is not a faster framework — it is a rendering model where state ownership and paint cost are decided before the first commit.",
      points: [
        "Split the tree by ownership: server state stays in a cache layer, form state stays local, and nothing is lifted past the component that renders it, so a keystroke never re-renders a list.",
        "Render the expensive parts by measurement. Anything that can be virtualised or deferred behind interaction gets its own boundary, which keeps the first paint under budget as data grows.",
        "Treat every network response as untrusted input: shapes are narrowed at the boundary, then the typed result propagates inward so the UI never renders a half-parsed payload.",
      ],
      shipped:
        "Shipped as the public surfaces of NGOLAB and the Gesture-Eats kiosk: catalogue, cart, and operator screens that hold under concurrent sessions.",
      overview:
        "The presentation tier of a full-stack system: it owns rendering, interaction state, and the boundary where API responses become typed data. Everything downstream assumes this layer has already validated what it displays.",
      upstream:
        "Typed API responses, cache entries, and user events arrive here as an untrusted stream — raw JSON, query params, and pointer gestures.",
      downstream:
        "A rendered, accessible view plus normalised client state the router, analytics, and the next request can act on.",
      standards:
        "Every component is written to be inside a test the day it ships, and every prop has a declared shape. Layout is owned by CSS tokens, never by inline magic numbers.",
      caps: ["Typed Props", "Server State Cache", "Render Budgets", "Zero Layout Shift"],
      tagline: "Rendering, interaction state, typed boundaries",
    },
    backend: {
      problem:
        "Backends fail at the seams, not in the handler. A route that works in isolation still corrupts data when two requests read, mutate, and write the same record without a transaction, or when retries replay a side effect twice. Reliability is decided by what the request lifecycle guarantees — validation order, transaction scope, and idempotency — not by how clean the controller reads.",
      points: [
        "Validate before touching storage. The request is parsed into a typed contract first, so an invalid payload can never reach a query that assumes it was well-formed.",
        "Keep transactions short and explicit. Writes that must succeed together run inside one unit of work, and anything slow — email, storage, third-party calls — is pushed outside the boundary.",
        "Make side effects replay-safe. Outbound calls carry idempotency keys so a retried request updates state once, and failures return a shape the client can decide on.",
      ],
      shipped:
        "Powers the NGOLAB admin API and the Gesture-Eats order service, including the kiosk's socket channel for live kitchen tickets.",
      overview:
        "The orchestration layer: it authenticates the caller, enforces the business invariant, and decides which persistence engine answers. Its contract is the only thing the outside world is allowed to depend on.",
      upstream:
        "Authenticated requests, webhooks, and scheduled jobs — all untrusted until they pass the schema and permission check at the edge.",
      downstream:
        "A versioned response with stable status codes, plus emitted events and audit rows that other services consume.",
      standards:
        "No handler writes to storage without a validated DTO, a scoped transaction, and a test that proves the failure path rolls back.",
      caps: ["Schema Validation", "Scoped Transactions", "Idempotent Writes", "Typed Errors"],
      tagline: "Contracts, invariants, transactions",
    },
    mobile: {
      problem:
        "Mobile clients are the only tier that runs on a device you do not control. Memory pressure, background suspension, and a network that disappears mid-request all happen on the happy path, so a screen that assumes a live connection silently corrupts local state. The engineering question is what the app does when the frame budget and the socket are both gone.",
      points: [
        "Design for the offline state first. Local persistence is the source of truth on the device, and the network reconciles against it instead of overwriting it.",
        "Keep the frame budget on the UI thread. Expensive parsing, image decode, and sync work move to isolates so a scroll never waits on IO.",
        "Version local schema migrations alongside the API. A device that skipped three releases must upgrade its store without losing queued writes.",
      ],
      shipped:
        "Encodes the same typed contracts as the web clients, which is why the Gesture-Eats kiosk and its operator app stay in sync after a release.",
      overview:
        "The device tier of the system: it keeps a durable local projection of server state, renders it at native frame rates, and survives intermittent connectivity without data loss.",
      upstream:
        "Push payloads, cached API snapshots, and device sensors arrive on a schedule the app does not control.",
      downstream:
        "A rendered native frame, a queued mutation waiting for the next sync window, and telemetry about what the device had to degrade.",
      standards:
        "Every screen renders a loading, empty, error, and stale state before the happy path — and the store is migrated with a test that runs the upgrade path.",
      caps: ["Offline Store", "Isolate Parsing", "Schema Migrations", "Frame Budget"],
      tagline: "Offline-first state, native frame budget",
    },
    tools: {
      problem:
        "Deployment is where confident code meets an unforgiving environment. A build that passes locally can still ship a different bundle than the one reviewed, expire a cache at the wrong moment, or lose the one environment variable nobody documented. Release risk comes from unrepeatable steps, not from the code being wrong.",
      points: [
        "Make the build reproducible. The same commit produces the same artefact, with pinned versions and locked dependency trees, so what was reviewed is what runs.",
        "Version configuration with the code. Secrets stay external, but every non-secret flag ships through the same reviewed path as the source.",
        "Ship behind a reversible step. Every release has a documented rollback, and cache invalidation is explicit rather than a side effect of deploying.",
      ],
      shipped:
        "The delivery path behind NGOLAB, the Gesture-Eats kiosk, and every client preview — reviewed, versioned, and reversible.",
      overview:
        "The delivery tier: it turns a commit into a running artefact, decides what the edge caches, and holds the audit trail that answers what changed and when.",
      upstream:
        "A merged commit, a tagged release, and the environment configuration that belongs to that revision.",
      downstream:
        "A deployed, cache-versioned artefact with a rollback target, plus build metadata recorded against the commit.",
      standards:
        "No manual step in a release path. If a deploy needs a human to remember a command, the pipeline is considered broken.",
      caps: ["Reproducible Builds", "Pinned Versions", "Reversible Deploys", "Cache Versioning"],
      tagline: "Builds, cache strategy, rollback",
    },
  };

  // Penimpaan per tech: tech yang ceritanya tidak bisa diwakili kategorinya.
  const HUD_BY_TECH = {
    TypeScript: {
      problem:
        "Dynamic JavaScript scales fast until ambiguous data shapes cause silent runtime failures. Static typing turns implicit assumptions into compiler-verified contracts across the entire codebase, so a refactor that would have broken a screen at 2 a.m. fails at build time instead.",
    },
    MySQL: {
      problem:
        "Relational integrity is only as strong as the schema that enforces it. Without deliberate indexes and constraint design, a query that takes 12 ms at ten thousand rows becomes a table scan that takes seconds at ten million — and the slowdown surfaces in production, not in review.",
    },
    Supabase: {
      problem:
        "Row-level security is easy to enable and easy to get wrong. A policy that filters reads but not writes leaves an API that looks safe and is not, so the access model has to be expressed as data-layer rules rather than trusted to client code.",
    },
    Postman: {
      problem:
        "An API contract that lives only in documentation drifts within a sprint. Collections that run as assertions turn the contract into a repeatable check, so a breaking change is caught before it reaches a customer rather than after a support ticket.",
    },
    Git: {
      problem:
        "History is the only forensic tool you have during an incident. Branches that mix unrelated changes and commits that describe what instead of why make a rollback a guess, which is why the commit boundary is treated as a review artefact.",
    },
    Vercel: {
      problem:
        "Serverless edges trade cold starts for scale, and the bill follows traffic. Treating every route as an edge function spends latency on work that belongs at build time, so the deployment model has to be chosen per route rather than per project.",
    },
    Laravel: {
      problem:
        "Convention-driven frameworks move quickly until the request lifecycle hides a query. Eager loading, queued jobs, and explicit transactional boundaries are what keep a familiar MVC structure from turning into an N+1 problem under real traffic.",
    },
    Flutter: {
      problem:
        "A single codebase still ships per platform, and the differences are physical: pixel density, gesture regions, and memory ceilings. Widget trees that assume one device profile render correctly on neither, so layout and state have to be device-agnostic from the first screen.",
    },
  };

  // Versi ringkas untuk kolom MY APPROACH: satu kalimat masalah + tiga poin
  // pendek. Versi panjangnya (problem/points/shipped di atas) sengaja disimpan
  // sebagai bahan, tapi tidak lagi ditampilkan.
  const HUD_BRIEF_POINTS = {
    frontend: ["Keep state where it is used", "Virtualise and defer heavy UI", "Validate data at the boundary"],
    backend: ["Validate before touching storage", "Keep transactions short", "Make every retry safe"],
    mobile: ["Design for offline first", "Keep heavy work off the UI thread", "Migrate local data safely"],
    tools: ["Make every build reproducible", "Version config with the code", "Keep every release reversible"],
  };
  const HUD_BRIEF_PROBLEM = {
    frontend: "Interfaces slow down as data and interaction grow.",
    backend: "Concurrent requests and retries can corrupt data.",
    mobile: "The network and memory can disappear mid-task.",
    tools: "Releases break on steps nobody can repeat.",
    TypeScript: "Unclear data shapes cause silent runtime failures.",
    MySQL: "Without the right indexes, queries slow down as tables grow.",
    Supabase: "A policy that filters reads but not writes only looks safe.",
    Postman: "API contracts that live only in docs drift quickly.",
    Git: "Mixed, vague commits turn a rollback into a guess.",
    Vercel: "Edge functions add latency to work that belongs at build time.",
    Laravel: "Convention can hide slow N+1 queries until real traffic.",
    Flutter: "One codebase still has to fit very different devices.",
  };

  // Ringkasan kolom tengah: satu kalimat peran + masuk/keluar dalam satu frasa.
  const HUD_BRIEF_FLOW = {
    frontend: {
      overview: "Renders the interface and turns API responses into typed data.",
      upstream: "API responses, user events", downstream: "Accessible views, typed state",
    },
    backend: {
      overview: "Authenticates callers, enforces the rules, and decides what gets stored.",
      upstream: "Requests, webhooks, jobs", downstream: "Versioned responses, events",
    },
    mobile: {
      overview: "Keeps a local copy of server state and renders it at native speed.",
      upstream: "Push payloads, API snapshots", downstream: "Native frames, queued writes",
    },
    tools: {
      overview: "Turns a commit into a running release, with a way back.",
      upstream: "Merged commits, config", downstream: "Live release, rollback target",
    },
  };

  function hudContentFor(tech) {
    const base = HUD_BY_CATEGORY[tech.categoryKey] || HUD_BY_CATEGORY.frontend;
    const override = HUD_BY_TECH[tech.name] || {};
    return { ...base, ...override };
  }

  // File yang disorot di Explorer (layar tegak); namanya harus ada di explorerRows
  // pada script.js dan isinya cocok dengan potongan kode dari snippetFor.
  const fileByTech = {
    "Laravel": "Project.php",
    "Node.js": "server.ts",
    "MySQL": "query.sql",
    "Supabase": "db.ts",
  };
  const fileByCategory = {
    frontend: "Stack.tsx", backend: "routes.ts", mobile: "stack.dart", tools: "request.js",
  };
  function fileFor(tech) {
    return fileByTech[tech.name] || fileByCategory[tech.categoryKey] || "Stack.tsx";
  }

  // Isi layar monitor mengikuti tech aktif. Sepuluh baris karena kanvas panel
  // hanya muat itu pada ukuran yang masih terbaca (lihat monitorCodeMetrics).
  function snippetFor(tech) {
    // Satu potongan per kategori, plus SQL untuk dua tech database dan JSON
    // untuk Postman. Semua string dilewatkan sebagai array baris.
    const snippets = {
      SQL: [
        'SELECT p.id, p.title, COUNT(s.id) AS shots',
        'FROM projects p',
        'LEFT JOIN shots s ON s.project_id = p.id',
        "WHERE p.owner_id = ? AND p.status = 'live'",
        'GROUP BY p.id, p.title',
        'ORDER BY p.created_at DESC',
        'LIMIT 20;',
        '',
        '-- index: projects(owner_id, created_at)',
      ],
      SUPABASE: [
        'const { data, error } = await db',
        '  .from("projects")',
        '  .select("id, title, stack, url")',
        '  .eq("owner_id", owner)',
        '  .order("created_at", { ascending: false })',
        '  .limit(20);',
        'if (error) throw error;',
        'return data;',
      ],
      LARAVEL: [
        '<?php',
        'namespace App\\Http\\Controllers;',
        'use App\\Models\\Project;',
        'class ProjectController extends Controller',
        '{',
        '  public function index(Request $request)',
        '  {',
        '    return Project::with("shots")',
        '      ->where("owner_id", $request->user()->id)',
        '      ->latest()->paginate(20);',
      ],
      NODE: [
        'import { createServer } from "node:http";',
        'import { readFile } from "node:fs/promises";',
        'const server = createServer(async (req, res) => {',
        '  const rows = await store.list(req.url);',
        '  res.writeHead(200, { "content-type": "application/json" });',
        '  res.end(JSON.stringify({ data: rows }));',
        '});',
        'server.listen(process.env.PORT ?? 3001);',
      ],
      EXPRESS: [
        'import { Router } from "express";',
        'import { z } from "zod";',
        'const route = Router();',
        'route.get("/projects", async (req, res) => {',
        '  const query = schema.parse(req.query);',
        '  const rows = await repo.list(query);',
        '  res.json({ data: rows, total: rows.length });',
        '});',
        'export default route;',
      ],
      FRONTEND: [
        'import { useProjects } from "@/hooks";',
        'import type { Project } from "@/types";',
        '',
        'export function Stack({ owner }: { owner: string }) {',
        '  const { data, isLoading } = useProjects(owner);',
        '  if (isLoading) return <Skeleton />;',
        '  return <Grid items={data ?? []} />;',
        '}',
      ],
      TOOLS: [
        'axios.post("https://api.example.dev/v1/projects", {',
        '  owner: "f4hmii",',
        '  stack: ["react", "express", "mysql"],',
        '  status: "live",',
        '});',
        '',
        '// 201 Created - 42 ms',
      ],
      frontend: [
        'import { useProjects } from "@/hooks";',
        'import type { Project } from "@/types";',
        '',
        'export function Stack({ owner }: { owner: string }) {',
        '  const { data, isLoading } = useProjects(owner);',
        '  if (isLoading) return <Skeleton />;',
        '  return (',
        '    <ul className="grid gap-3 md:grid-cols-2">',
        '      {data?.map((p: Project) => <Card key={p.id} {...p} />)}',
        '    </ul>',
      ],
      backend: [
        'import { Router } from "express";',
        'import { z } from "zod";',
        'const route = Router();',
        'route.get("/projects", async (req, res) => {',
        '  const query = schema.parse(req.query);',
        '  const rows = await repo.list(query);',
        '  res.json({ data: rows, total: rows.length });',
        '});',
        'export default route;',
      ],
      mobile: [
        'class StackView extends StatelessWidget {',
        '  const StackView({super.key, required this.owner});',
        '  final String owner;',
        '  @override',
        '  Widget build(BuildContext context) {',
        '    return FutureBuilder(',
        '      future: api.projects(owner),',
        '      builder: (_, snap) => ProjectGrid(snap.data),',
        '    );',
        '  }',
      ],
      tools: [
        'axios.post("https://api.example.dev/v1/projects", {',
        '  owner: "f4hmii",',
        '  stack: ["react", "express", "mysql"],',
        '  status: "live",',
        '});',
        '',
        '// 201 Created - 42 ms',
        '// x-ratelimit-remaining: 998',
      ],
    };
    // Kode dieja per tech supaya layar monitor tidak pernah menampilkan
    // Express.js saat yang aktif Laravel (atau PHP saat yang aktif Node).
    const byTech = {
      "Laravel": snippets.LARAVEL,
      "Node.js": snippets.NODE,
      "Express.js": snippets.EXPRESS,
      "MySQL": snippets.SQL,
      "Supabase": snippets.SUPABASE,
      "Next.js": snippets.FRONTEND,
      "Postman": snippets.TOOLS,
    };
    if (byTech[tech.name]) return byTech[tech.name];
    return snippets[tech.categoryKey] || snippets.frontend;
  }

  const railWindow = document.getElementById("tech-rail-window");
  const progressFill = document.getElementById("tech-rail-progress-fill");
  const approachFlow = document.getElementById("approach-flow");
  const dustEl = document.querySelector(".tech-dust");
  const ambientEl = document.querySelector(".tech-ambient");
  const linkEl = document.getElementById("tech-link");
  const linkPath = document.getElementById("tech-link-path");
  const linkDot = document.getElementById("tech-link-dot");
  const linkPulse = document.getElementById("tech-link-pulse");

  if (railEl && infoEl) {
    // Dicari saat dipakai, bukan saat modul dievaluasi: field HUD harus ada di
    // DOM sebelum query, dan query yang mengembalikan null membuat kartu kosong
    // tanpa satu pun error di console.
    const HUD_FIELD_IDS = {
      count: "hud-overview-title", step: "hud-step", logo: "hud-logo", cat: "hud-cat",
      name: "hud-name", overview: "hud-overview", problem: "hud-problem",
      points: "hud-points", upstream: "hud-upstream",
      downstream: "hud-downstream", caps: "hud-caps",
      techLabel: "hud-tech-a",
    };
    let infoFields = null;
    function hudFields() {
      if (infoFields) return infoFields;
      const found = {};
      for (const [key, id] of Object.entries(HUD_FIELD_IDS)) found[key] = document.getElementById(id);
      if (Object.values(found).every(Boolean)) infoFields = found;
      return found;
    }

    // Satu sumber data: kartu katalog yang sudah ada di index.html. Rail tidak
    // boleh pernah menyebut tech yang tidak ada di daftar.
    const stack = cards.map((card) => ({
      name: card.dataset.name,
      category: card.dataset.categoryLabel || "",
      categoryKey: card.closest(".technology-item")?.dataset.category || "frontend",
      role: card.dataset.role || "",
      description: card.dataset.description || "",
      image: card.querySelector("img")?.getAttribute("src") || "",
    }));

    // Daftar dibungkus: jendela rolodex memotong 7 baris, daftarnya yang
    // digeser transform (bukan margin) supaya tetap di compositor.
    const railList = document.createElement("div");
    railList.className = "tech-rail-list";
    (railWindow || railEl).append(railList);

    const railRows = stack.map((tech, index) => {
      const row = document.createElement("button");
      row.type = "button";
      row.className = "tech-rail-row";
      row.dataset.index = String(index);
      row.setAttribute("aria-label", `${tech.name}, ${tech.category}`);
      if (tech.image) {
        const img = document.createElement("img");
        img.src = tech.image;
        img.alt = "";
        img.width = 15;
        img.height = 15;
        img.loading = "lazy";
        row.append(img);
      }
      const label = document.createElement("span");
      label.className = "tech-rail-name";
      label.textContent = tech.name;
      const cat = document.createElement("span");
      cat.className = "tech-rail-cat";
      cat.textContent = tech.category;
      // Tagline satu baris, hanya tampil di baris aktif (baris aktif memanjang).
      const tagline = document.createElement("span");
      tagline.className = "tech-rail-tagline";
      tagline.textContent = hudContentFor(tech).tagline || "";
      label.append(tagline);
      row.append(label, cat);
      railList.append(row);
      return row;
    });

    // Jumlah baris yang kebaca di layar: rail tidak boleh lebih tinggi dari
    // ruang yang tersedia di samping monitor.
    // -1, bukan 0: pilihan pertama harus tetap dirender, dan guard di bawah
    // keluar lebih awal kalau indeks awalnya sudah sama.
    let activeIndex = -1;
    let previousIndex = 0;
    let lastLinkPath = "";
    let lockedByUser = false;

    // Ukuran kartu/rail/approach diukur sekali per perubahan isi atau resize.
    const sizes = { cardW: 380, cardH: 120, railH: 250, railLeft: 0, approachH: 0 };
    function measureOverlays() {
      sizes.railH = railEl.offsetHeight || 250;
      sizes.railLeft = railEl.getBoundingClientRect().left;
    }

    function setActive(nextIndex, fromUser) {
      const clamped = Math.min(stack.length - 1, Math.max(0, nextIndex));
      if (fromUser) lockedByUser = true;
      if (clamped === activeIndex && !fromUser) return;
      activeIndex = clamped;
      const tech = stack[clamped];
      railRows.forEach((row, i) => {
        const on = i === clamped;
        row.classList.toggle("is-active", on);
        row.setAttribute("aria-pressed", String(on));
      });
      // Warna brand: satu variabel di <html> dipakai border kartu, glow rail,
      // node arsitektur, partikel, dan lampu/kipas PC di script.js.
      const brand = BRAND[tech.name] || "#46b3a8";
      document.documentElement.style.setProperty("--brand", brand);
      window.keyboardTechAccent = brand;
      // Geser bidikan kamera sedikit per kategori: backend ke tower (kanan),
      // tools ke makropad (kiri), frontend tetap ke layar.
      window.keyboardTechFocusX =
        tech.categoryKey === "backend" ? 0.12
        : tech.categoryKey === "tools" ? -0.12
        : tech.categoryKey === "mobile" ? -0.05
        : 0;

      const fields = hudFields();
      const copy = hudContentFor(tech);
      const setText = (el, value) => { if (el) el.textContent = value; };
      const step = `${String(clamped + 1).padStart(2, "0")} / ${stack.length}`;
      setText(fields.count, step);
      const watermarkEl = document.getElementById("hud-watermark");
      if (watermarkEl) watermarkEl.textContent = String(clamped + 1).padStart(2, "0");
      if (fields.step) fields.step.textContent = step;
      if (fields.logo) fields.logo.src = tech.image;
      setText(fields.cat, tech.category);
      setText(fields.name, tech.name);
      const flow = HUD_BRIEF_FLOW[tech.categoryKey] || HUD_BRIEF_FLOW.frontend;
      setText(fields.overview, flow.overview);
      setText(fields.problem, HUD_BRIEF_PROBLEM[tech.name] || HUD_BRIEF_PROBLEM[tech.categoryKey] || HUD_BRIEF_PROBLEM.frontend);
      setText(fields.upstream, flow.upstream);
      setText(fields.downstream, flow.downstream);
      if (fields.techLabel) fields.techLabel.textContent = tech.name.toUpperCase();
      if (fields.points) fields.points.replaceChildren(
        ...(HUD_BRIEF_POINTS[tech.categoryKey] || HUD_BRIEF_POINTS.frontend).map((text) => {
          const li = document.createElement("li");
          li.textContent = text;
          return li;
        }),
      );
      // Kapabilitas sebagai baris key-value berhairline, bukan kotak grid.
      if (fields.caps) fields.caps.replaceChildren(
        ...copy.caps.map((text, index) => {
          const row = document.createElement("div");
          const dt = document.createElement("dt");
          dt.textContent = text;
          const dd = document.createElement("dd");
          dd.textContent = String(index + 1).padStart(2, "0");
          row.append(dt, dd);
          return row;
        }),
      );

      // Animasi teks kartu, arah mengikuti gulir.
      const dir = clamped < previousIndex ? -1 : 1;
      infoEl.style.setProperty("--dir", String(dir));
      infoEl.classList.remove("is-swap");
      void infoEl.offsetWidth;
      infoEl.classList.add("is-swap");

      // Rolodex: geser daftar supaya baris aktif di tengah jendela 7 baris.
      const rowStep = 36;
      const windowRows = 7;
      const maxShift = Math.max(0, (stack.length - windowRows) * rowStep);
      const shift = Math.min(maxShift, Math.max(0, (clamped - (windowRows - 1) / 2) * rowStep));
      if (railList) railList.style.transform = `translate3d(0, ${-Math.round(shift)}px, 0)`;

      if (progressFill) {
        progressFill.style.height = `${((clamped + 1) / stack.length) * 100}%`;
      }

      // Node arsitektur: sorot kategori tech aktif + garis denyut ke showcase.
      if (approachFlow) {
        // Node arsitektur punya empat kategori yang benar-benar ada di daftar,
        // bukan nama teknis: database adalah tech backend yang menyimpan data.
        const DATABASE = new Set(["MySQL", "Supabase"]);
        const nodeKey = DATABASE.has(tech.name) ? "database" : tech.categoryKey;
        window.keyboardTechNodeKey = nodeKey;
        [...approachFlow.children].forEach((node) => {
          node.classList.toggle("is-active", node.dataset.cat === nodeKey);
        });
      }

      // Isi layar monitor ikut berganti (JSON/SQL/JSX sesuai tech).
      window.keyboardTechScreen = { lines: snippetFor(tech), accent: brand, file: fileFor(tech) };
      window.keyboardTechActiveIndex = clamped;
      previousIndex = clamped;
      // Ukuran kartu berubah karena copywriting tiap tech panjangnya berbeda.
      measureOverlays();
      measureHud();
    }

    railRows.forEach((row, i) => {
      row.addEventListener("click", () => setActive(i, true));
      row.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          setActive(i, true);
        }
      });
      row.addEventListener("pointerenter", (event) => {
        if (event.pointerType === "mouse" || event.pointerType === "pen") setActive(i, true);
      });
      // Fokus keyboard cukup MEMPRATINJAU: rail bisa ditelusuri dengan Tab
      // tanpa mengunci auto-select, jadi Enter-lah yang mengunci.
      row.addEventListener("focus", () => {
        if (!lockedByUser) setActive(i, false);
      });
    });

    // Ukuran zona HUD diukur sekali per perubahan isi/resize, bukan per frame.
    const hudZones = {};
    function measureHud() {
      ["left", "hero", "right", "timeline"].forEach((key) => {
        const el = document.querySelector(`.hud-${key}`);
        if (!el) return;
        const rect = el.getBoundingClientRect();
        hudZones[key] = { h: Math.round(rect.height), w: Math.round(rect.width) };
      });
    }

    setActive(0, false);
    measureHud();

    // Rail disusun mengikuti tinggi monitor: baris aktif selalu sejajar dengan
    // layar, dan rail tidak pernah keluar dari viewport.
    // Tulis style hanya kalau nilainya berubah, dan jangan baca offset* tiap
    // frame: dua hal itu yang menjatuhkan frame rate ke 33 fps saat loop mulai
    // berjalan terus selama bagian ini terlihat.
    const stageBoxEl = document.getElementById("keyboard-stage");
    const styleCache = new WeakMap();
    function setStyle(el, prop, value) {
      let map = styleCache.get(el);
      if (!map) { map = {}; styleCache.set(el, map); }
      if (map[prop] === value) return;
      map[prop] = value;
      el.style[prop] = value;
    }

    // Di atas 900px semua blok HUD duduk di grid CSS (lihat "HUD GRID" di
    // technologies.css); JS hanya mengatur tampil/sembunyi, bukan posisi.
    const hudGrid = window.matchMedia("(min-width: 901px)");
    function placeOverlays(rect, show) {
      const visible = show > 0.02;
      if (hudGrid.matches) {
        const axis = document.getElementById("approach-flow");
        [railEl, axis, document.querySelector(".hud-timeline"), document.querySelector(".hud-left")]
          .forEach((el) => {
            if (!el) return;
            setStyle(el, "top", "");
            setStyle(el, "left", "");
            setStyle(el, "maxHeight", "");
          });
        [hudEl, railEl].forEach((el) => {
          setStyle(el, "opacity", String(show));
          setStyle(el, "visibility", visible ? "visible" : "hidden");
          el.classList.toggle("is-live", visible);
        });
        if (axis) axis.classList.toggle("is-live", visible);
        if (ambientEl) ambientEl.classList.toggle("is-live", visible);
        if (linkEl) linkEl.classList.remove("is-live");
        return;
      }
      const axisEl = document.getElementById("approach-flow");

      if (!rect) {
        // Reduced-motion / WebGL belum siap: posisi jatuh ke CSS, isi tetap ada.
        hudEl.style.removeProperty("--hud-steer");
        hudEl.style.removeProperty("--hud-sway");
        if (linkEl) linkEl.classList.remove("is-live");
        if (dustEl) dustEl.classList.remove("is-live");
        if (ambientEl) ambientEl.classList.remove("is-live");
        hudEl.style.opacity = String(show);
        hudEl.style.visibility = visible ? "visible" : "hidden";
        hudEl.classList.toggle("is-live", visible);
        if (axisEl) {
          // Tanpa rect tidak ada posisi dari panggung; taruh axis di kiri-tengah
          // supaya daftar lapisan tetap terbaca di mode reduced-motion.
          axisEl.style.left = "32px";
          axisEl.style.top = `${Math.round(window.innerHeight / 2 - 40)}px`;
          axisEl.classList.toggle("is-live", visible);
        }
        return;
      }

      const stageRect = stageBoxEl ? stageBoxEl.getBoundingClientRect() : null;
      const stageTop = stageRect ? stageRect.top : 0;
      const stageLeft = stageRect ? stageRect.left : 0;
      const innerH = window.innerHeight;
      const rightH = hudZones.right ? hudZones.right.h : 220;
      const timelineH = hudZones.timeline ? hudZones.timeline.h : 60;

      // Rail rolodex: dipusatkan pada layar monitor, tapi tidak boleh masuk ke
      // zona kanan-atas maupun timeline kanan-bawah.
      const railTopWanted = rect.y + rect.h / 2 - sizes.railH / 2;
      const railMin = rightH + 40;
      const railMax = innerH - sizes.railH - timelineH - 34;
      const railTop = Math.round(Math.max(railMin, Math.min(railMax, railTopWanted)));
      // Saat dilepas, rail sudah digeser transform oleh scroll-motion.js; top-nya
      // dibekukan supaya tidak ikut mengejar monitor dan bergerak dua kali lipat.
      if (!(window.keyboardTechRelease > 0) || !railEl.style.top) setStyle(railEl, "top", `${railTop}px`);

      // Timeline tepat di bawah rolodex.
      const timelineEl = document.querySelector(".hud-timeline");
      if (timelineEl) setStyle(timelineEl, "top", `${Math.round(railTop + sizes.railH + 12)}px`);

      // Kolom kiri berhenti sebelum rail 4 lapisan, jadi teksnya tidak pernah
      // menembus garis penunjuk ke PC.
      // Kolom kiri memakai seluruh tinggi sampai tepi atas panggung; teks yang
      // lebih panjang memudar di ujung (mask), bukan dipotong garis keras.
      const leftEl = document.querySelector(".hud-left");
      if (leftEl && stageRect && axisEl) {
        // Kolom kiri berhenti 16px di atas axis, jadi keduanya tidak pernah
        // bertumpuk di laptop 1280 (terukur sempat 119x97 px).
        const axisTop = axisEl.getBoundingClientRect().top;
        const leftMax = Math.max(240, axisTop - 16 - 14);
        setStyle(leftEl, "maxHeight", `${Math.round(leftMax)}px`);
      }

      // Rail 4 lapisan: mengambang di kiri workstation, di tengah tinggi meja.
      if (axisEl && stageRect) {
        const axisW = axisEl.offsetWidth || 150;
        const axisH = axisEl.offsetHeight || 150;
        // Sela antara kolom teks kiri dan tepi kiri panggung hanya ~10-40 px,
        // jadi axis diletakkan menempel tepi itu dan labelnya dipendekkan CSS.
        const left = Math.round(stageLeft - axisW - 8);
        const top = Math.round(
          Math.max(16, Math.min(innerH - axisH - 16, stageRect.top + stageRect.height / 2 - axisH / 2)),
        );
        setStyle(axisEl, "left", `${left}px`);
        setStyle(axisEl, "top", `${top}px`);
        axisEl.classList.toggle("is-live", visible);
      }

      // Parallax mikro untuk kolom yang tidak menempel panggung.
      const steer = (rect.x + rect.w / 2 - window.innerWidth / 2) / Math.max(1, window.innerWidth);
      const sway = (rect.y + rect.h / 2 - innerH / 2) / Math.max(1, innerH);
      hudEl.style.setProperty("--hud-steer", steer.toFixed(4));
      hudEl.style.setProperty("--hud-sway", sway.toFixed(4));

      hudEl.style.opacity = String(show);
      hudEl.style.visibility = visible ? "visible" : "hidden";
      hudEl.classList.toggle("is-live", visible);
      setStyle(railEl, "opacity", String(show));
      setStyle(railEl, "visibility", visible ? "visible" : "hidden");
      railEl.classList.toggle("is-live", visible);
      if (ambientEl) ambientEl.classList.toggle("is-live", visible);

      // Konektor: dari tepi bawah hero tipografi ke bezel atas monitor.
      if (linkEl && linkPath) {
        const hero = document.querySelector(".hud-hero");
        const heroBox = hero ? hero.getBoundingClientRect() : null;
        const ax = Math.round(rect.x + rect.w / 2);
        const ay = heroBox ? Math.round(heroBox.bottom) : 260;
        const bx = ax;
        const by = Math.round(rect.y);
        const span = Math.max(24, by - ay);
        const d = `M ${ax} ${ay} C ${ax} ${ay + span * 0.55}, ${bx} ${by - span * 0.45}, ${bx} ${by}`;
        if (d !== lastLinkPath) {
          lastLinkPath = d;
          linkPath.setAttribute("d", d);
          if (linkPulse) linkPulse.style.offsetPath = `path("${d}")`;
          if (linkDot) {
            linkDot.setAttribute("cx", String(bx));
            linkDot.setAttribute("cy", String(by));
          }
        }
        linkEl.classList.toggle("is-live", visible);
      }
    }

    // Ikuti monitor setiap frame selama rail terlihat: rect-nya masih di-lerp
    // kamera sesudah scroll berhenti, jadi sekali ukur tidak cukup.
    let followFrame = 0;
    // Reduced motion: scroll-motion.js tidak menghitung pin sama sekali, jadi
    // rail tidak boleh bergantung pada progres itu. Selama bagian tech stack
    // masih di layar, rail tampil penuh di tempat yang sudah ditentukan CSS.
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    function reducedMotionShow() {
      if (!reducedMotion.matches) return null;
      const track = document.getElementById("tech-rail-track");
      if (!track) return 0;
      const rect = track.getBoundingClientRect();
      return rect.top < window.innerHeight && rect.bottom > 0 ? 1 : 0;
    }

    function followOverlays() {
      followFrame += 1;
      const forced = reducedMotionShow();
      if (forced !== null) {
        // Reduced motion: posisi tetap dari CSS, tapi seluruh HUD dan axis tetap
        // harus terlihat — tanpa ini hanya rail yang menyala dan kolom kiri
        // hilang, padahal isinya sama pentingnya.
        const axisEl = document.getElementById("approach-flow");
        railEl.style.left = railEl.style.top = "";
        railEl.style.opacity = String(forced);
        railEl.style.visibility = forced > 0.02 ? "visible" : "hidden";
        railEl.classList.toggle("is-live", forced > 0.02);
        hudEl.style.opacity = String(forced);
        hudEl.style.visibility = forced > 0.02 ? "visible" : "hidden";
        hudEl.classList.toggle("is-live", forced > 0.02);
        if (axisEl) axisEl.classList.toggle("is-live", forced > 0.02);
        if (linkEl) linkEl.classList.remove("is-live");
        // Satu kali pengukuran posisi supaya rail/axis tidak menumpuk teks.
        placeOverlays(window.keyboardMonitorScreenRect || null, forced);
        return;
      }
      const rect = window.keyboardMonitorScreenRect || null;
      const pin = window.keyboardTechPinProgress || 0;
      // Tampil sejak pin sampai HUD tergulir habis ke atas layar bersama PC
      // (pergeserannya ditulis scroll-motion.js); tidak ada fade saat keluar.
      // Dibaca langsung dari track, bukan dari keyboardTechRelease: nilai itu bisa
      // masih milik frame sebelumnya dan membuat HUD tetap tersembunyi saat kembali.
      const track = document.getElementById("tech-rail-track");
      const onScreen = !track || track.getBoundingClientRect().bottom > 0 ? 1 : 0;
      const show = Math.min(1, Math.max(0, (pin - 0.25) / 0.55)) * onScreen;
      placeOverlays(window.keyboardMonitorScreenRect, show);
      // Selama bagian ini terlihat loop tetap jalan: kamera masih bergerak
      // setelah scroll berhenti, dan batas frame membuat konektor serta kartu
      // berhenti mengikuti monitor lalu tertinggal di posisi lama.
      if (show > 0.01) requestAnimationFrame(followOverlays);
      else followFrame = 0;
    }

    // Auto-select: satu langkah scroll = satu tech. Progres dihitung dari travel
    // yang ditambahkan track di bawah dock, jadi tidak ada angka scroll baru
    // yang dikarang di sini.
    const autoSteps = stack.length;
    function updateAutoSelect() {
      const track = document.getElementById("tech-rail-track");
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const travel = Math.max(1, rect.height - window.innerHeight);
      const progress = Math.min(1, Math.max(0, -rect.top / travel));
      const next = Math.min(autoSteps - 1, Math.floor(progress * autoSteps));
      // Kunci klik hanya berlaku selama bagian ini: begitu pengunjung menggulir
      // balik ke awal rail, auto-select aktif lagi supaya tidak mati selamanya.
      if (progress < 0.02 && lockedByUser) {
        lockedByUser = false;
      }
      if (!lockedByUser) setActive(next, false);
      window.keyboardTechRailProgress = progress;

      // Partikel latar bergerak lebih lambat dari scroll (parallax berlapis).
      if (dustEl) {
        dustEl.classList.toggle("is-live", progress > 0.02);
        [...dustEl.children].forEach((el, i) => {
          const depth = 0.35 + i * 0.24;
          el.style.transform = `translate3d(0, ${(-progress * 80 * depth).toFixed(1)}px, 0)`;
        });
      }

      if (!followFrame) requestAnimationFrame(followOverlays);
    }

    window.addEventListener("scroll", updateAutoSelect, { passive: true });
    window.addEventListener("resize", () => {
      measureOverlays();
      measureHud();
      updateAutoSelect();
    });
    updateAutoSelect();
    requestAnimationFrame(followOverlays);
  }

  const links = [...document.querySelectorAll('.nav-link[href^="#"]')];
  const destinations = links.map((link) => document.querySelector(link.getAttribute("href")));
  let pending = false;
  function updateNavigation() {
    pending = false;
    let current = 0;
    destinations.forEach((destination, index) => {
      if (destination && destination.getBoundingClientRect().top <= window.innerHeight * 0.35) {
        current = index;
      }
    });
    links.forEach((link, index) => {
      const active = index === current;
      link.classList.toggle("active", active);
      if (active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  function requestNavigationUpdate() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(updateNavigation);
  }
  window.addEventListener("scroll", requestNavigationUpdate, { passive: true });
  window.addEventListener("resize", requestNavigationUpdate);
  window.addEventListener("load", requestNavigationUpdate);
  updateNavigation();
})();
