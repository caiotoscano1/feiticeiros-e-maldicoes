import json
from datetime import datetime, timezone
from pathlib import Path

BASE = Path("/home/antigravity/feiticeiros-e-maldicoes")
ARTIFACT_DIR = Path("/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/4eb1a81c-33b6-446a-8d42-e1cf140e4ce2")
ARTIFACT = ARTIFACT_DIR / "feiticeiros_e_maldicoes.html"
META = ARTIFACT_DIR / "feiticeiros_e_maldicoes.html.metadata.json"

css = (BASE / "styles.css").read_text(encoding="utf-8")
cat_data = json.loads((BASE / "catalog_raw.json").read_text(encoding="utf-8"))
compact_cat = dict(cat_data)
compact_cat["techSkills"] = []
catalog_json = json.dumps(compact_cat, ensure_ascii=False, separators=(",", ":"))
engine_js = (BASE / "engine.js").read_text(encoding="utf-8")
app_js = (BASE / "app.js").read_text(encoding="utf-8")

html = f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Feiticeiros & Maldições v2.0 — Ficha Automática</title>
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%23dc2626'/%3E%3Ctext x='16' y='21' text-anchor='middle' font-family='sans-serif' font-weight='900' font-size='13' fill='%23fff'%3EFM%3C/text%3E%3C/svg%3E" />
  <meta name="description" content="Aplicativo web estilo CRIS com ficha 100% automática para Feiticeiros & Maldições (Livro Básico v2.0 + Enciclopédia Amaldiçoada), com escalamento por nível de personagem vs. especialização, todas as propriedades de uniforme/escudo/arma, bônus de kits, pop-up de detalhes, Expansões de Domínio interativas, Invocações completas, votos livres e importação/exportação JSON." />
  <style>
{css}
  </style>
</head>
<body>
  <header class="topbar">
    <div class="topbar-head">
      <div class="brand" style="cursor:pointer" onclick="goHome()" title="Voltar para a tela inicial">
        <span class="brand-mark">F&amp;M v2.0</span>
        <span>Feiticeiros &amp; Maldições</span>
        <span class="brand-sub">— Ficha Automática</span>
      </div>
      <button class="mobile-menu-btn" id="mobileMenuBtn" onclick="toggleMobileMenu()" title="Abrir ações da ficha">☰ Ações</button>
    </div>
    <div class="topbar-actions" id="topbarActions">
      <button onclick="goHome()" title="Tela inicial">Início</button>
      <select id="charSelect" onchange="switchCharacter(this.value)" title="Selecionar ficha"></select>
      <button class="primary" onclick="openWizard()">+ Nova Ficha</button>
      <button class="cyan" onclick="openShareModal()">Compartilhar / JSON</button>
      <button onclick="duplicateCharacter()" title="Duplicar ficha atual">Duplicar</button>
      <button class="danger" onclick="requestDeleteCharacter()" title="Excluir ficha atual">Excluir</button>
      <button class="success" onclick="shortRest()" title="Descanso Curto (2–4h): +½ PE">Desc. Curto</button>
      <button class="success" onclick="longRest()" title="Descanso Longo (8h): PV/PE/Dados de Vida cheios e +½ Integridade">Desc. Longo</button>
      <div class="roll-mode-group" title="Modo global de rolagem d20">
        <button class="roll-mode-btn active" data-mode="normal" onclick="setRollMode('normal')">Normal</button>
        <button class="roll-mode-btn adv" data-mode="adv" onclick="setRollMode('adv')">Vant</button>
        <button class="roll-mode-btn dis" data-mode="dis" onclick="setRollMode('dis')">Desv</button>
      </div>
      <div class="free-dice">
        <input type="text" id="freeDiceInput" placeholder="Ex: 2d8+4" onkeydown="if(event.key==='Enter') rollFreeDice()" />
        <button onclick="rollFreeDice()">🎲 Rolar</button>
      </div>
      <button id="histBtn" onclick="toggleHistoryDrawer()">Histórico (0)</button>
    </div>
  </header>

  <main class="app-shell">
    <section id="homeView"></section>
    <section id="sheetView" style="display:none;">
      <section class="hero-card" id="heroCard"></section>
      <section class="cond-bar" id="condBar"></section>
      <section class="alert-strip" id="alertStrip" style="display:none"></section>
      <nav class="page-nav" id="pageNav"></nav>
      <section id="pageContent"></section>
    </section>
    <section id="overlayView" style="display:none;"></section>
  </main>

  <div class="detail-backdrop" id="detailModalBackdrop" onclick="if(event.target===this) closeDetailModal()">
    <div class="detail-modal" id="detailModal" role="dialog" aria-modal="true"></div>
  </div>

  <input type="file" id="importFile" accept=".json" style="display:none" onchange="importJSON(event)" />

  <aside class="history-drawer" id="historyDrawer">
    <div class="history-head">
      <span>Histórico de Rolagens</span>
      <div style="display:flex; gap:5px;">
        <button class="small" onclick="clearHistory()">Limpar</button>
        <button class="small" onclick="toggleHistoryDrawer()">✕</button>
      </div>
    </div>
    <div class="history-list" id="historyList">
      <div class="muted">Nenhuma rolagem registrada ainda.</div>
    </div>
  </aside>

  <div class="dice-dock" id="diceDock"></div>

  <script>
window.CATALOG = {catalog_json};
window.CATALOG.techSkills = (window.CATALOG.techniques || []).flatMap(function(t) {{
  return (t.skills || []).map(function(s) {{ return Object.assign({{}}, s, {{ category: s.category || t.name }}); }});
}});
  </script>
  <script>
{engine_js}
  </script>
  <script>
{app_js}
  </script>
</body>
</html>
"""

(BASE / "index.html").write_text(html, encoding="utf-8")
ARTIFACT.write_text(html, encoding="utf-8")

META.write_text(json.dumps({
    "summary": "Aplicativo web estilo CRIS (v2.4) para Feiticeiros & Maldições (Livro Básico v2.0 + Enciclopédia Amaldiçoada completa: 29 técnicas incl. Seis Olhos, Cópia, Ilimitado com Infinito/Seis Olhos e Trem do Puro Amor, 285 habilidades, 56 armas incl. Nuvem Brincalhona/Lança Invertida Celeste/Divisora de Almas/Espada do Carrasco, 303 habilidades de especialização, 19 invocações, 8 kits). Inclui escalamento automático por Nível de Personagem vs. Nível de Especialização, todas as 12 propriedades de uniforme (incl. Propulsor, Marcial e Furtivo), grau de uniforme e propriedades de escudo/arma, bônus automáticos de Kits (Armeiro, Cozinheiro e rolagem de Ofício/CDs), pop-up de detalhes ao clicar em qualquer habilidade/arma/item/kit/invocação, Expansões de Domínio interativas (ativar/encerrar, gasto de PE, buffs automáticos, barreira, confronto e exaustão), aba renomeada para Invocações, Multiclasse, votos livres e importação/exportação JSON.",
    "updatedAt": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
    "userFacing": True
}, ensure_ascii=False, indent=2), encoding="utf-8")

print("Built index.html and artifact:", len(html), "bytes")
