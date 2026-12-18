import type { AboPageModel } from "./view.ts";

export function renderAboPage(model: AboPageModel): string {
  const features = model.features
    .map(
      (feature) => `<li data-feature="${escapeHtml(feature.id)}" data-state="${feature.on ? "on" : "off"}">
        <span class="feature-label">${escapeHtml(feature.label)}</span>
        <span class="feature-state">${feature.on ? "An" : "Aus"}</span>
        <span class="feature-note">${escapeHtml(feature.note)}</span>
      </li>`,
    )
    .join("");

  const households = model.households
    .map((household) => {
      const current = household.current ? ' aria-current="page"' : "";
      return `<a href="/?household=${escapeHtml(household.id)}"${current}>${escapeHtml(household.label)}</a>`;
    })
    .join("");

  const providers = model.providers
    .map((provider) => {
      const action = model.canPreviewPlan
        ? `<form method="post" action="/subscribe">
            <input type="hidden" name="household" value="${escapeHtml(model.householdId)}">
            <input type="hidden" name="provider" value="${escapeHtml(provider.id)}">
            <button type="submit">Vorschau: ${escapeHtml(provider.title)}</button>
          </form>`
        : `<p class="hint">Zuerst die Probe starten.</p>`;
      return `<article data-provider="${escapeHtml(provider.id)}" data-configured="${provider.configured ? "true" : "false"}">
        <h3>${escapeHtml(provider.title)}</h3>
        <p>${escapeHtml(provider.message)}</p>
        ${action}
      </article>`;
    })
    .join("");

  const trialAction = model.showStartTrial
    ? `<form method="post" action="/trial">
        <input type="hidden" name="household" value="${escapeHtml(model.householdId)}">
        <button type="submit">Probe starten</button>
      </form>`
    : "";

  const ad = model.ads
    ? `<aside class="ad" data-ad-slot="household-free">
        <p class="ad-label">Werbung</p>
        <p>Werbung ist für diesen Haushalt an.</p>
      </aside>`
    : "";

  const trialLine = model.trialLine ? `<p>${escapeHtml(model.trialLine)}</p>` : "";
  const planLine = model.planLine ? `<p data-plan="current">${escapeHtml(model.planLine)}</p>` : "";

  return `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Abo · Retteria</title>
  <style>
    :root {
      color-scheme: light dark;
      --bg: #f4efe6;
      --ink: #1e1a16;
      --muted: #5e564c;
      --line: #ddd4c6;
      --card: #fffdf9;
      --accent: #0c6b52;
      --ad: #f3e2c4;
    }
    @media (prefers-color-scheme: dark) {
      :root {
        --bg: #16130f;
        --ink: #f3ecdf;
        --muted: #c9bfb0;
        --line: #3a342c;
        --card: #221e19;
        --accent: #8fd0b4;
        --ad: #3a2e1c;
      }
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--ink);
      font: 1.05rem/1.5 "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif;
    }
    main { max-width: 40rem; margin: 0 auto; padding: 2rem 1.25rem 3rem; }
    .brand {
      margin: 0;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      font-size: 0.78rem;
    }
    .tag { margin: 0.15rem 0 0; color: var(--muted); }
    h1 { font-size: 2.1rem; line-height: 1.15; margin: 1.2rem 0 0.4rem; }
    h2 { font-size: 1.15rem; margin: 2rem 0 0.6rem; }
    h3 { margin: 0 0 0.35rem; font-size: 1.05rem; }
    p { margin: 0.35rem 0; }
    nav { display: flex; gap: 0.75rem; margin: 1rem 0; }
    nav a { color: var(--accent); }
    nav a[aria-current="page"] { font-weight: 700; }
    .summary { font-size: 1.15rem; }
    ul { list-style: none; padding: 0; margin: 0; }
    li {
      display: grid;
      grid-template-columns: 8rem 3rem 1fr;
      gap: 0.5rem;
      padding: 0.55rem 0;
      border-top: 1px solid var(--line);
    }
    @media (max-width: 36rem) {
      li { grid-template-columns: 1fr auto; }
      .feature-note { grid-column: 1 / -1; }
    }
    .feature-note { color: var(--muted); }
    article {
      background: var(--card);
      border: 1px solid var(--line);
      border-radius: 0.75rem;
      padding: 0.9rem 1rem;
      margin: 0.7rem 0;
    }
    button {
      font: inherit;
      background: var(--accent);
      color: #fff;
      border: 0;
      border-radius: 999px;
      padding: 0.55rem 0.95rem;
      margin-top: 0.6rem;
      cursor: pointer;
    }
    @media (prefers-color-scheme: dark) {
      button { color: #10241c; }
    }
    .hint { color: var(--muted); }
    .ad {
      margin-top: 2rem;
      background: var(--ad);
      border-radius: 0.75rem;
      padding: 0.9rem 1rem;
    }
    .ad-label {
      margin: 0;
      font-size: 0.78rem;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }
  </style>
</head>
<body>
  <main data-phase="${escapeHtml(model.phase)}" data-ads="${model.ads ? "on" : "off"}" data-household="${escapeHtml(model.householdId)}">
    <p class="brand">Retteria</p>
    <p class="tag">Rezepte statt Reste</p>
    <h1>Abo</h1>
    <nav>${households}</nav>
    <p class="summary">${escapeHtml(model.headline)}</p>
    <p>${escapeHtml(model.summary)}</p>
    ${trialLine}
    ${planLine}
    ${trialAction}
    <h2>In diesem Haushalt</h2>
    <ul>${features}</ul>
    <h2>Kasse</h2>
    <p class="hint">Monatlich pro Haushalt. App Store, Play Store und Stripe sind Schnittstellen ohne Live-Schlüssel.</p>
    ${providers}
    ${ad}
  </main>
</body>
</html>`;
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
