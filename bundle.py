import base64
import gzip
import json
import re
import subprocess
import tempfile
from datetime import datetime, timezone
from pathlib import Path

BASE = Path("/home/antigravity/feiticeiros-e-maldicoes")
ARTIFACT_DIR = Path("/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/4eb1a81c-33b6-446a-8d42-e1cf140e4ce2")
ARTIFACT = ARTIFACT_DIR / "feiticeiros_e_maldicoes.html"
META = ARTIFACT_DIR / "feiticeiros_e_maldicoes.html.metadata.json"

def _prev_sig_char(out_chars):
    for ch in reversed(out_chars):
        if ch not in " \t\r\n":
            return ch
    return ""

def _prev_word(out_chars):
    i = len(out_chars) - 1
    while i >= 0 and out_chars[i] in " \t\r\n":
        i -= 1
    end = i + 1
    while i >= 0 and (out_chars[i].isalnum() or out_chars[i] in "_$"):
        i -= 1
    return "".join(out_chars[i + 1:end])

_REGEX_KW = {"return", "typeof", "void", "delete", "throw", "case", "in", "instanceof", "new", "of", "yield", "await", "else", "do"}

def minify_js_safe(code: str) -> str:
    """Strip JS comments, blank lines, and leading indentation while preserving strings, nested template literals, and regex literals."""
    n = len(code)
    i = 0
    out = []
    # Stack of template literal brace depths
    tpl_brace_stack = []

    def can_start_regex():
        p = _prev_sig_char(out)
        if not p or p in "(=,[!&|?:;{}~+-*%^<>":
            return True
        w = _prev_word(out)
        return w in _REGEX_KW

    while i < n:
        ch = code[i]
        nxt = code[i + 1] if i + 1 < n else ""

        # Handle template literal body
        if tpl_brace_stack and tpl_brace_stack[-1] == -1:
            if ch == "\\" and i + 1 < n:
                out.append(ch)
                out.append(nxt)
                i += 2
                continue
            if ch == "`":
                out.append(ch)
                tpl_brace_stack.pop()
                i += 1
                continue
            if ch == "$" and nxt == "{":
                out.append("${")
                tpl_brace_stack[-1] = 1
                i += 2
                continue
            out.append(ch)
            i += 1
            continue

        # Template expression closing brace
        if tpl_brace_stack and tpl_brace_stack[-1] > 0:
            if ch == "{":
                tpl_brace_stack[-1] += 1
                out.append(ch)
                i += 1
                continue
            if ch == "}":
                tpl_brace_stack[-1] -= 1
                out.append(ch)
                if tpl_brace_stack[-1] == 0:
                    tpl_brace_stack[-1] = -1
                i += 1
                continue

        # Strings
        if ch in ("'", '"'):
            quote = ch
            out.append(ch)
            i += 1
            while i < n:
                c = code[i]
                out.append(c)
                if c == "\\" and i + 1 < n:
                    i += 1
                    out.append(code[i])
                elif c == quote:
                    i += 1
                    break
                i += 1
            continue

        # Start template literal
        if ch == "`":
            out.append(ch)
            tpl_brace_stack.append(-1)
            i += 1
            continue

        # Comments
        if ch == "/" and nxt == "/":
            i += 2
            while i < n and code[i] != "\n":
                i += 1
            continue
        if ch == "/" and nxt == "*":
            i += 2
            while i + 1 < n and not (code[i] == "*" and code[i + 1] == "/"):
                i += 1
            i += 2
            out.append(" ")
            continue

        # Regex literal
        if ch == "/" and can_start_regex():
            out.append(ch)
            i += 1
            in_cls = False
            while i < n:
                c = code[i]
                out.append(c)
                if c == "\\" and i + 1 < n:
                    i += 1
                    out.append(code[i])
                elif c == "[":
                    in_cls = True
                elif c == "]":
                    in_cls = False
                elif c == "/" and not in_cls:
                    i += 1
                    while i < n and code[i].isalpha():
                        out.append(code[i])
                        i += 1
                    break
                elif c == "\n":
                    i += 1
                    break
                i += 1
            continue

        out.append(ch)
        i += 1

    # Collapse blank lines and leading whitespace only (keeps ASI & template literals intact!)
    raw = "".join(out)
    # Caution: do not strip leading whitespace inside multiline template literals; compact only safe lines
    lines = []
    in_tpl = False
    for line in raw.splitlines():
        if not line.strip():
            continue
        if in_tpl:
            lines.append(line)
        else:
            lines.append(line.lstrip(" \t"))
        # Simple parity check only when no escaped backtick ambiguity
        cleaned = line.replace("\\`", "").replace("\\\\", "")
        if cleaned.count("`") % 2 == 1:
            in_tpl = not in_tpl
    return "\n".join(lines)

def check_js_syntax(label: str, code: str) -> None:
    with tempfile.NamedTemporaryFile("w", suffix=".js", encoding="utf-8", delete=False) as tf:
        tf.write(code)
        tpath = tf.name
    try:
        res = subprocess.run(["node", "--check", tpath], capture_output=True, text=True)
        if res.returncode != 0:
            raise RuntimeError(f"Syntax check failed for {label}:\n{res.stderr}")
    finally:
        Path(tpath).unlink(missing_ok=True)

def minify_css(txt: str) -> str:
    txt = re.sub(r"/\*[\s\S]*?\*/", "", txt)
    out = []
    for line in txt.splitlines():
        s = line.strip()
        if not s:
            continue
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

engine_raw = (BASE / "engine.js").read_text(encoding="utf-8")
app_raw = (BASE / "app.js").read_text(encoding="utf-8")
engine_js = minify_js_safe(engine_raw)
app_js = minify_js_safe(app_raw)

check_js_syntax("engine.js (minified)", engine_js)
check_js_syntax("app.js (minified)", app_js)

engine_gz_b64 = base64.b64encode(gzip.compress(engine_js.encode("utf-8"), compresslevel=9)).decode("ascii")
app_gz_b64 = base64.b64encode(gzip.compress(app_js.encode("utf-8"), compresslevel=9)).decode("ascii")

html = f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Feiticeiros & Maldições v3.2 — Ficha Automática</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Noto+Sans+JP:wght@700;900&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet" />
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='4' fill='%23e11d48' stroke='%23ffffff' stroke-width='2'/%3E%3Ctext x='16' y='21' text-anchor='middle' font-family='sans-serif' font-weight='900' font-size='14' fill='%23fff'%3E%E5%91%AA%3C/text%3E%3C/svg%3E" />
  <meta name="description" content="Aplicativo web estilo mangá (modo escuro e claro) com ficha 100% automática para Feiticeiros & Maldições v3.2: consumo automático de PV/PE Temporários, custo unificado de técnicas no modal de detalhes, trava de nível 20 em multiclasse, evolução completa de núcleos ligados, Descanso Longo em todas as técnicas, limite natural de atributos no pop-up de evolução, integridade da alma em 0, backup/importação seguros e correções de CSS." />
  <script>try{{document.documentElement.dataset.theme=localStorage.getItem('fem_v2_theme')==='light'?'light':'dark';}}catch(e){{document.documentElement.dataset.theme='dark';}}</script>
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
        <span class="brand-sub">v3.2</span>
      </div>
      <div class="topbar-utils">
        <button class="small" onclick="openFoldersOrganizer()" title="Organizar fichas em pastas e subpastas">📁 Pastas</button>
        <button class="small" id="themeToggleBtn" onclick="toggleTheme()" title="Alternar entre Modo Claro e Escuro">☀️ Claro</button>
        <button class="small gold" id="tutorialHubBtn" onclick="openTutorialHub()" title="Central de Guias e Tutoriais">❓ Guia</button>
        <button class="mobile-menu-btn" id="mobileMenuBtn" onclick="toggleMobileMenu()" title="Abrir ferramentas e dados da ficha">☰ Dados</button>
      </div>
    </div>
    <div class="topbar-actions" id="topbarActions">
      <button onclick="goHome()" title="Tela inicial">Início</button>
      <select id="charSelect" onchange="switchCharacter(this.value)" title="Selecionar ficha"></select>
      <button class="primary" onclick="openWizard('lv1')">+ Nova Ficha</button>
      <button class="gold" onclick="openWizard('lvplus')">⚡ Nível+</button>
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
    <section id="organizerView" style="display:none;"></section>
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

  <div class="tutorial-backdrop" id="tutorialBackdrop" onclick="if(event.target===this) closeTutorialPopup()">
    <div class="tutorial-modal" id="tutorialModal" role="dialog" aria-modal="true"></div>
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
window.CATALOG = {{}};
window.__CATALOG_READY__ = (async function() {{
  async function __gunzipB64(b64) {{
    var bin = Uint8Array.from(atob(b64), function(c) {{ return c.charCodeAt(0); }});
    var ds = new DecompressionStream('gzip');
    var w = ds.writable.getWriter();
    w.write(bin);
    w.close();
    return await new Response(ds.readable).text();
  }}
  var catB64 = "{catalog_gz_b64}";
  var engB64 = "{engine_gz_b64}";
  var appB64 = "{app_gz_b64}";
  try {{
    var res = await Promise.all([__gunzipB64(catB64), __gunzipB64(engB64), __gunzipB64(appB64)]);
    window.CATALOG = JSON.parse(res[0]);
    window.CATALOG.techSkills = (window.CATALOG.techniques || []).flatMap(function(t) {{
      return (t.skills || []).map(function(s) {{ return Object.assign({{}}, s, {{ category: s.category || t.name }}); }});
    }});
    window.__CATALOG_READY__ = Promise.resolve();
    var s1 = document.createElement('script');
    s1.textContent = res[1];
    document.body.appendChild(s1);
    var s2 = document.createElement('script');
    s2.textContent = res[2];
    document.body.appendChild(s2);
  }} catch (e) {{
    console.error('Erro ao inicializar aplicativo:', e);
    var hv = document.getElementById('homeView');
    if (hv) {{
      hv.style.display = 'block';
      hv.innerHTML = '<div class="card" style="max-width:560px;margin:40px auto;text-align:center;"><h2>Erro ao carregar a ficha</h2><p class="small-text">Não foi possível descomprimir os módulos locais neste navegador. Tente atualizar a página ou usar um navegador moderno (Chrome, Edge, Safari, Firefox atualizados).</p></div>';
    }}
  }}
}})();
  </script>
</body>
</html>
"""

html_bytes = len(html.encode("utf-8"))
assert html_bytes < 1_000_000, f"Bundle exceeded 1 MB limit: {html_bytes} bytes"

(BASE / "index.html").write_text(html, encoding="utf-8")
ARTIFACT.write_text(html, encoding="utf-8")

META.write_text(json.dumps({
    "summary": "Versão v3.2 (Shōnen Mangá, Modo Escuro & Claro, gzip+base64): correção dos 13 itens da varredura pós-v3.1 — consumo automático de PV Temporário e PE Temporário (spendCharPE + modRes, protegendo núcleos secundários); cálculo unificado de custo de habilidades de técnica no modal de detalhes (O Honrado, Economia, Familiaridade, Seis Olhos, Dominância, Manipulação, extraSkillCost e Vigor); trava de nível total 20 em multiclasse; evolução correta de núcleos ligados com multiclasse e atualização de PV/PE/Integridade/pendências em +1 Nív. Todos; Descanso Longo limpando Domínio/Exaustão em todas as técnicas; limite natural de atributo no pop-up de evolução; Integridade da Alma em 0 preservando moveZero; botões de cura/temp mesmo só com fórmula secundária e no modal de detalhes; escolha4/escolha3 visíveis; backup v3.2 incluindo vínculos e importação segura sem colisão de núcleo/crash vazio; escAttr em rolagem de acerto da técnica; e variáveis CSS corrigidas.",
    "updatedAt": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
    "userFacing": True
}, ensure_ascii=False, indent=2), encoding="utf-8")

print(f"Built v3.2 index.html and artifact: {html_bytes} UTF-8 bytes ({html_bytes / 1024:.1f} KB) | engine gz64={len(engine_gz_b64)} | app gz64={len(app_gz_b64)} | catalog gz64={len(catalog_gz_b64)}")

