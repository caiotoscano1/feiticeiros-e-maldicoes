import base64
import gzip
import json
import re
from datetime import datetime, timezone
from pathlib import Path

BASE = Path("/home/antigravity/feiticeiros-e-maldicoes")
ARTIFACT_DIR = Path("/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/4eb1a81c-33b6-446a-8d42-e1cf140e4ce2")
ARTIFACT = ARTIFACT_DIR / "feiticeiros_e_maldicoes.html"
META = ARTIFACT_DIR / "feiticeiros_e_maldicoes.html.metadata.json"

def compact_text(txt: str) -> str:
    return "\n".join(line.lstrip(" ") for line in txt.splitlines() if line.strip())

def minify_css(txt: str) -> str:
    # Strip block comments
    txt = re.sub(r"/\*[\s\S]*?\*/", "", txt)
    out = []
    for line in txt.splitlines():
        s = line.strip()
        if not s:
            continue
        # Only collapse structural punctuation when line has no calc() or url(
        if "calc(" not in s and "url(" not in s and "data:" not in s:
            s = re.sub(r"\s*([{};,])\s*", r"\1", s)
            s = re.sub(r":\s+", ":", s)
        out.append(s)
    return "".join(out)

css = minify_css((BASE / "styles.css").read_text(encoding="utf-8"))
cat_data = json.loads((BASE / "catalog_raw.json").read_text(encoding="utf-8"))
compact_cat = dict(cat_data)
compact_cat["techSkills"] = []
catalog_json = json.dumps(compact_cat, ensure_ascii=False, separators=(",", ":"))
catalog_gz_b64 = base64.b64encode(gzip.compress(catalog_json.encode("utf-8"), compresslevel=9)).decode("ascii")

engine_js = compact_text((BASE / "engine.js").read_text(encoding="utf-8"))
app_js = compact_text((BASE / "app.js").read_text(encoding="utf-8"))

html = f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Feiticeiros & Maldições v2.6 — Ficha Automática</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Noto+Sans+JP:wght@700;900&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet" />
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='4' fill='%23e11d48' stroke='%23ffffff' stroke-width='2'/%3E%3Ctext x='16' y='21' text-anchor='middle' font-family='sans-serif' font-weight='900' font-size='14' fill='%23fff'%3E%E5%91%AA%3C/text%3E%3C/svg%3E" />
  <meta name="description" content="Aplicativo web estilo mangá com ficha 100% automática para Feiticeiros & Maldições v2.6 (Livro Básico v2.0 + Enciclopédia Amaldiçoada): Barra de Combate Rápida, Concentrar Aura, Núcleos compartilhados de Corpo Amaldiçoado, todas as escolhas base/origens/clãs, 285 habilidades de técnica automatizadas, Aliados/Companheiros, Aura Elemental, Compra por Pontos travada em 15 e Fichas Nível+." />
  <style>
{css}
  </style>
</head>
<body>
  <header class="topbar">
    <div class="topbar-head">
      <div class="brand" style="cursor:pointer" onclick="goHome()" title="Voltar para a tela inicial">
        <span class="brand-mark">呪 F&amp;M</span>
        <span>Feiticeiros &amp; Maldições</span>
        <span class="brand-sub">v2.6</span>
      </div>
      <button class="mobile-menu-btn" id="mobileMenuBtn" onclick="toggleMobileMenu()" title="Abrir ações da ficha">☰ Ações</button>
    </div>
    <div class="topbar-actions" id="topbarActions">
      <button onclick="goHome()" title="Tela inicial">Início</button>
      <select id="charSelect" onchange="switchCharacter(this.value)" title="Selecionar ficha"></select>
      <button class="primary" onclick="openWizard('lv1')">+ Nova Ficha</button>
      <button class="gold" onclick="openWizard('lvplus')">⚡ Nível+</button>
      <div class="sheet-menu-wrap">
        <button onclick="toggleSheetMenu(event)" title="Ações secundárias da ficha">⚙ Ficha ▾</button>
        <div class="sheet-menu-pop" id="sheetMenuPop">
          <button class="cyan small" onclick="openShareModal(); document.getElementById('sheetMenuPop').classList.remove('open')">Compartilhar / JSON</button>
          <button class="success small" onclick="shortRest(); document.getElementById('sheetMenuPop').classList.remove('open')" title="Descanso Curto (2–4h): +½ PE e reset de recursos curtos">Descanso Curto</button>
          <button class="success small" onclick="longRest(); document.getElementById('sheetMenuPop').classList.remove('open')" title="Descanso Longo (8h): PV/PE/Dados de Vida/cargas cheios e +½ Integridade">Descanso Longo</button>
          <button class="small" onclick="duplicateCharacter(); document.getElementById('sheetMenuPop').classList.remove('open')" title="Duplicar ficha atual">Duplicar Ficha</button>
          <button class="danger small" onclick="requestDeleteCharacter(); document.getElementById('sheetMenuPop').classList.remove('open')" title="Excluir ficha atual">Excluir Ficha</button>
        </div>
      </div>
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
window.__CATALOG_GZ__ = "{catalog_gz_b64}";
window.CATALOG = {{}};
window.__CATALOG_READY__ = (async function() {{
  try {{
    var bin = Uint8Array.from(atob(window.__CATALOG_GZ__), function(c) {{ return c.charCodeAt(0); }});
    var ds = new DecompressionStream('gzip');
    var w = ds.writable.getWriter();
    w.write(bin);
    w.close();
    var txt = await new Response(ds.readable).text();
    window.CATALOG = JSON.parse(txt);
    window.CATALOG.techSkills = (window.CATALOG.techniques || []).flatMap(function(t) {{
      return (t.skills || []).map(function(s) {{ return Object.assign({{}}, s, {{ category: s.category || t.name }}); }});
    }});
    delete window.__CATALOG_GZ__;
  }} catch (e) {{
    console.error('Erro ao descomprimir catálogo:', e);
    window.CATALOG = {{ talents: [], aptitudes: [], specialItems: [], specAbilities: {{}}, weapons: [], conditions: [], anatomies: [], dadivas: [], kits: [], techniques: [], techSkills: [], shikigamiPresets: [], shikigamiActions: [], shikigamiFeatures: [] }};
  }}
}})();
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

html_bytes = len(html.encode("utf-8"))
assert html_bytes < 1_000_000, f"Bundle exceeded 1 MB limit: {html_bytes} bytes"

(BASE / "index.html").write_text(html, encoding="utf-8")
ARTIFACT.write_text(html, encoding="utf-8")

META.write_text(json.dumps({
    "summary": "Versão v2.6 (estética Shōnen Mangá, catálogo comprimido offline gzip+base64): Barra de Combate Rápida adaptada à classe/origem/técnica (Empolgação + Manobras/Finalizadoras, Pontos de Preparo + Artes + Montador de Golpe Especial, Fundamentos/Economia, Reserva/Ativas/Invocação Às, Suporte/Medicina, Ataque Furtivo/Surto, Cargas/Milagres/Jackpot/Kokusen), Concentrar Aura e demais aptidões interativas, Núcleos compartilhados com troca rápida para Corpo Amaldiçoado Mutante, todas as escolhas base/clãs/origens/anatomias/dádivas/equipamentos/treinamentos, automação das 29 reduções de PE/Vigor + passivas + toggles das 285 habilidades de técnica, correção de parciais/toggles/botões de talentos e especializações, e correção do pulo de scroll no mobile.",
    "updatedAt": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
    "userFacing": True
}, ensure_ascii=False, indent=2), encoding="utf-8")

print(f"Built v2.6 index.html and artifact: {html_bytes} UTF-8 bytes ({html_bytes / 1024:.1f} KB) | catalog raw={len(catalog_json.encode('utf-8'))} -> gz64={len(catalog_gz_b64)}")
