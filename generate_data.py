import json
import re
from pathlib import Path

SCRATCH = Path("/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/4eb1a81c-33b6-446a-8d42-e1cf140e4ce2/scratch")
OUT_DIR = Path("/home/antigravity/feiticeiros-e-maldicoes")
OUT_DIR.mkdir(parents=True, exist_ok=True)

def clean_pages(txt):
    out = []
    for line in txt.splitlines():
        s = line.strip()
        if s.startswith("=== PAGE") or s == "Um sistema por Setsugiri." or re.fullmatch(r"\d+", s):
            continue
        out.append(line)
    return "\n".join(out)

# 1. TALENTS
tal_txt = (SCRATCH / "sec_talentos.txt").read_text()
p192 = tal_txt.find("=== PAGE 192 ===")
talents = []
for cat, chunk in [("Geral", tal_txt[:p192]), ("Origem", tal_txt[p192:])]:
    cleaned = clean_pages(chunk)
    cleaned = re.sub(r"(?m)^(TALENTOS|TALENTOS GERAIS|TALENTOS DE ORIGEM)\s*$", "", cleaned)
    cleaned = cleaned.replace(
        "deles possui pré-requisitos que devem ser atendidos. \nAdepto de Combate",
        "deles possui pré-requisitos que devem ser atendidos.\n\nAdepto de Combate",
    )
    blocks = [b.strip() for b in re.split(r"\n\s*\n", cleaned) if b.strip()]
    for b in blocks:
        blines = [x.strip() for x in b.splitlines() if x.strip()]
        if not blines:
            continue
        if blines[0].startswith("Talentos podem") or blines[0].startswith("Certos talentos"):
            continue
        if len(blines) >= 2 and len(blines[0]) < 45 and not blines[0].endswith((".", ":")):
            talents.append({"name": blines[0], "category": cat, "prereq": "", "desc": " ".join(blines[1:])})
        elif talents:
            talents[-1]["desc"] += " " + " ".join(blines)

for t in talents:
    t["desc"] = re.sub(r"\s+", " ", t["desc"]).replace("Pré- Requisito", "Pré-Requisito").strip()
    m = re.search(r"\[Pré-Requisitos?:\s*([^\]]+)\]", t["desc"])
    if m:
        t["prereq"] = m.group(1).strip()

# Attach mechanical automation rules to Talents
TALENT_AUTOMATION = {
    "Adepto de Combate": {
        "choiceType": "choiceList",
        "choiceLabel": "Estilo de Combate",
        "choices": [
            "Estilo Defensivo",
            "Estilo do Arremessador",
            "Estilo do Duelista",
            "Estilo do Interceptador",
            "Estilo do Protetor",
            "Estilo Distante",
            "Estilo Duplo",
            "Estilo Massivo",
        ],
        "effects": [{"type": "combatStyle", "target": "$choice"}]
    },
    "Artesão Amaldiçoado": {
        "choiceType": "choiceList",
        "choiceLabel": "Perícia (Maestria ou Especialista)",
        "choices": ["Ofício (Ferreiro)", "Feitiçaria"],
        "effects": [{"type": "skillUpgrade", "target": "$choice"}]
    },
    "Incremento de Atributo": {
        "repeatable": True,
        "choiceType": "attribute",
        "choiceLabel": "Atributo (+2, supera limite natural)",
        "effects": [{"type": "attr", "target": "$choice", "value": 2, "raiseCap": True}]
    },
    "Mestre das Armas": {
        "choiceType": "choiceList",
        "choiceLabel": "Atributo (+1)",
        "choices": ["for", "des"],
        "effects": [{"type": "attr", "target": "$choice", "value": 1}]
    },
    "Mestre Defensivo": {
        "choiceType": "choiceList",
        "choiceLabel": "Atributo (+1)",
        "choices": ["for", "con"],
        "effects": [{"type": "attr", "target": "$choice", "value": 1}]
    },
    "Mestre dos Chicotes": {
        "effects": [{"type": "weaponGroupBonus", "group": "Chicote", "hit": 0, "dmg": 4}]
    },
    "Mestre do Arremesso": {
        "effects": [
            {"type": "weaponGroupBonus", "group": "arremesso", "hit": 2, "dmg": 3},
            {"type": "weaponGroupDice", "group": "arremesso", "value": 1}
        ]
    },
    "Técnicas de Arremesso": {
        "effects": [{"type": "weaponGroupBonus", "group": "arremesso", "hit": 2, "dmg": 3}]
    },
    "Técnicas de Empunhadura Dupla": {
        "effects": [{"type": "dualWieldCA", "value": 1}]
    },
    "Resiliência Melhorada": {
        "choiceType": "skillTR",
        "choiceLabel": "Perícia de TR (Maestria/Especialista e +1 atributo)",
        "choices": ["Astúcia", "Fortitude", "Reflexos", "Vontade"],
        "effects": [{"type": "skillUpgradeAndAttr", "target": "$choice", "value": 1}]
    },
    "Tempestade de Ideias": {
        "choiceType": "attrAndTwoSkillsAndDouble",
        "choiceLabel": "1 Atributo (+1), 2 Perícias (Maestria) e 1 Maestria em Dobro (exceto Luta/Pontaria)",
        "effects": [
            {"type": "attr", "target": "$choice", "value": 1},
            {"type": "skillUpgrade", "target": "$choice2"},
            {"type": "skillUpgrade", "target": "$choice3"},
            {"type": "skillDoubleMaestria", "target": "$choice4"}
        ]
    },
    "Especialista em Concussão": {
        "choiceType": "choiceList",
        "choiceLabel": "Atributo (+1)",
        "choices": ["for", "con"],
        "effects": [
            {"type": "attr", "target": "$choice", "value": 1},
            {"type": "weaponTypeDieStep", "target": "Impacto", "value": 1}
        ]
    },
    "Especialista em Cortes": {
        "choiceType": "choiceList",
        "choiceLabel": "Atributo (+1)",
        "choices": ["for", "des"],
        "effects": [
            {"type": "attr", "target": "$choice", "value": 1},
            {"type": "weaponTypeDieStep", "target": "Cortante", "value": 1}
        ]
    },
    "Especialista em Perfuração": {
        "choiceType": "choiceList",
        "choiceLabel": "Atributo (+1)",
        "choices": ["for", "des"],
        "effects": [
            {"type": "attr", "target": "$choice", "value": 1},
            {"type": "weaponTypeDieStep", "target": "Perfurante", "value": 1}
        ]
    },
    "Atenção Infalível": {
        "effects": [{"type": "derived", "target": "atencao", "value": 5}]
    },
    "Técnicas de Reação Rápida": {
        "effects": [{"type": "derived", "target": "iniciativa", "value": 5}]
    },
    "Técnicas de Esquiva": {
        "mode": "action",
        "effects": [
            {"type": "derived", "target": "ca", "value": 2},
            {"type": "skillBonus", "target": "Reflexos", "value": 2}
        ]
    },
    "Técnicas de Mobilidade": {
        "effects": [{"type": "derived", "target": "movimento", "value": 3}]
    },
    "Alma Inquebrável": {
        "effects": [
            {"type": "skillBonus", "target": "Integridade", "value": 5},
            {"type": "soulRDHalfLevel"}
        ]
    },
    "Robustez Aprimorada": {
        "effects": [{"type": "pvPerLevel", "value": 2}]
    },
    "Maldição de Bolso": {
        "effects": [{"type": "derived", "target": "espacosMax", "value": 8}]
    },
    "Técnicas de Ocultamento": {
        "effects": [{"type": "skillDoubleMaestria", "target": "Furtividade"}]
    },
    "Segredos do Artesão da Alma": {
        "effects": [
            {"type": "skillDoubleMaestria", "target": "Integridade"},
            {"type": "soulRD", "value": 5}
        ]
    },
    "Aptidão Desenvolvida": {
        "repeatable": True,
        "choiceType": "aptitude",
        "choiceLabel": "Aptidão (+1 Nível)",
        "effects": [{"type": "aptitudeLevel", "target": "$choice", "value": 1}]
    },
    "Afinidade com Técnica": {
        "effects": [
            {"type": "maxTechSkillsHalfMaestria", "value": 1},
            {"type": "freeTechSkillsLevel10", "low": 1, "high": 2}
        ]
    },
    "Ideias Originais": {
        "effects": [{"type": "freeTechSkillsLevel10", "low": 1, "high": 2}]
    },
    "Conhecimentos Sigilosos": {
        "effects": [{"type": "clanSkillsUpgrade"}]
    },
    "Manual de Técnica": {
        "effects": [
            {"type": "maxTechSkills", "value": 2},
            {"type": "freeTechSkills", "value": 1}
        ]
    },
    "Quebra de Limites": {
        "choiceType": "twoAttributes",
        "choiceLabel": "2 Atributos (+1 cada e +2 limite; pode escolher o mesmo para +2/+2)",
        "allowSame": True,
        "effects": [
            {"type": "attr", "target": "$choice1", "value": 1, "capIncrease": 2},
            {"type": "attr", "target": "$choice2", "value": 1, "capIncrease": 2}
        ]
    },
    "Físico Aperfeiçoado": {
        "choiceType": "twoSkills",
        "choiceLabel": "2 Perícias (+2 cada)",
        "effects": [
            {"type": "skillBonus", "target": "$choice1", "value": 2},
            {"type": "skillBonus", "target": "$choice2", "value": 2}
        ]
    },
    "Núcleos Reforçados": {
        "effects": [{"type": "derived", "target": "integridadeMax", "value": 15}]
    },
    "Mestre da Criação": {
        "choiceType": "twoSkills",
        "choiceLabel": "2 Perícias de Ofício (+3 cada)",
        "effects": [
            {"type": "skillBonus", "target": "$choice1", "value": 3},
            {"type": "skillBonus", "target": "$choice2", "value": 3}
        ]
    },
    "Noção e Preparação": {
        "effects": [{"type": "nocaoPreparacao"}]
    },
    "Feiticeiro Companheiro": {
        "repeatable": True,
        "choiceType": "allyType",
        "choiceLabel": "Tipo de Aliado (Iniciante 1–5, Veterano 6–10, Mestre 11+)",
        "choices": ["Analista", "Assassino", "Auxiliar", "Combatente", "Disparador", "Elementalista", "Especialista", "Médico", "Protetor"],
        "effects": [{"type": "grantAlly", "tierScale": "1_6_11", "target": "$choice"}]
    },
    "Técnicas Defensivas de Escudo": {
        "effects": [{"type": "shieldDefensiveTech"}]
    },
    "Núcleos Especializados": {
        "choiceType": "threeSkillsAndImmunity",
        "choiceLabel": "3 Perícias dos Núcleos (2× Maestria) + 1 Imunidade de Dano",
        "choices": ["Cortante", "Perfurante", "Impacto", "Ácido", "Chocante", "Congelante", "Força", "Necrótico", "Psíquico", "Queimante", "Radiante", "Venenoso"],
        "effects": [
            {"type": "skillDoubleMaestria", "target": "$choice1"},
            {"type": "skillDoubleMaestria", "target": "$choice2"},
            {"type": "skillDoubleMaestria", "target": "$choice3"},
            {"type": "grantImmunity", "target": "$choice4"}
        ]
    },
    # v2.6 Toggle & Action Talents
    "Atirador Preciso": {
        "mode": "toggle",
        "defaultInactive": True,
        "effects": [{"type": "rangedPowerAttack"}]
    },
    "Arremessos Debilitantes": {
        "mode": "toggle",
        "defaultInactive": True,
        "effects": [{"type": "weaponGroupBonus", "group": "arremesso", "hit": -5, "dmg": 0}]
    },
    "Correr e Atirar": {
        "mode": "toggle",
        "defaultInactive": True,
        "effects": [{"type": "correrEAtirar"}]
    },
    "Técnicas de Imobilização": {
        "mode": "toggle",
        "defaultInactive": True,
        "effects": [{"type": "imobilizacaoDice"}]
    },
    "Investida Aprimorada": {
        "mode": "toggle",
        "defaultInactive": True,
        "effects": [{"type": "investidaAprimorada"}]
    },
    "Favorecido pela Sorte": {"mode": "action", "effects": [{"type": "note", "value": "3 pontos de sorte / descanso longo"}]},
    "Discurso Motivador": {"mode": "action", "effects": [{"type": "note", "value": "PV temp. = 2×Nív. + CAR×⌈M/2⌉"}]},
    "Técnicas Agressivas de Escudo": {"mode": "action", "effects": [{"type": "note", "value": "Ação bônus: FOR d4 + FOR impacto"}]},
    "Determinado a Viver": {"mode": "action", "effects": [{"type": "note", "value": "1×/dia: fica com 1 PV"}]},
    "Reposição Sanguínea": {"mode": "action", "effects": [{"type": "note", "value": "Cura Vigor Maldito 2d10"}]},
    "Regeneração Maior": {"mode": "action", "effects": [{"type": "note", "value": "PV temp. pós-descanso longo"}]},
    "Expansão de Reserva": {"mode": "action", "effects": [{"type": "note", "value": "Ação livre + ⌊M/2⌋ PE temp."}]},
    "Familiaridade com Técnica": {
        "effects": [{"type": "familiaridadeTecnica"}]
    },
    "Estudo Amaldiçoado": {
        "repeatable": True,
        "effects": [{"type": "note", "value": "+1 Aptidão Amaldiçoada"}]
    }
}

for t in talents:
    if t["name"] in TALENT_AUTOMATION:
        t["auto"] = TALENT_AUTOMATION[t["name"]]

# 2. APTITUDES
apt_txt = (SCRATCH / "sec_aptidoes.txt").read_text()
# Insert blank lines before known single-newline aptitude titles
SINGLE_TITLES = [
    "Aura Macabra", "Aura Lacerante", "Concentrar Aura", "Leitura Rápida de Energia",
    "Canalizar em Golpe", "Canalização Avançada", "Cobrir-se", "Cobertura Avançada",
    "Projetar Energia", "Projeção Avançada", "Expansão de Domínio Completa",
    "Barreira Imediata", "Cura Amplificada"
]
for st in SINGLE_TITLES:
    apt_txt = re.sub(rf"(?m)^({re.escape(st)})\s*$", r"\n\1", apt_txt)

apt_cats = [
    ("Aura", "APTIDÕES DE AURA", "APTIDÕES DE CONTROLE E LEITURA"),
    ("Controle e Leitura", "APTIDÕES DE CONTROLE E LEITURA", "APTIDÕES DE DOMÍNIO"),
    ("Domínio", "APTIDÕES DE DOMÍNIO", "REGRAS SOBRE DOMÍNIOS"),
    ("Barreira", "APTIDÕES DE BARREIRA", "REGRAS SOBRE BARREIRAS"),
    ("Energia Reversa", "APTIDÕES DE ENERGIA REVERSA", "APTIDÕES ESPECIAIS"),
    ("Especial", "APTIDÕES ESPECIAIS", "=== PAGE 220 ==="),
]
aptitudes = []
for cat, start_m, end_m in apt_cats:
    s = apt_txt.find(start_m)
    e = apt_txt.find(end_m, s)
    chunk = clean_pages(apt_txt[s + len(start_m):e])
    blocks = [b.strip() for b in re.split(r"\n\s*\n", chunk) if b.strip()]
    for b in blocks:
        blines = [x.strip() for x in b.splitlines() if x.strip()]
        if not blines:
            continue
        if cat == "Especial":
            m = re.match(r"^([A-ZÀ-Ú][^•\[\.]{2,42}?)\s*(\[(?:Pré-)?Requisito.*)$", blines[0])
            if m:
                aptitudes.append({"name": m.group(1).strip(), "category": cat, "prereq": "", "desc": m.group(2) + " " + " ".join(blines[1:])})
                continue
        if (len(blines) >= 2 and len(blines[0]) < 42 and not blines[0].endswith((".", ",", ":", ";"))
                and not blines[0].startswith(("•", "[", "◦", "▪")) and "Nível de Aptidão" not in blines[0]):
            aptitudes.append({"name": blines[0], "category": cat, "prereq": "", "desc": " ".join(blines[1:])})
        elif aptitudes:
            aptitudes[-1]["desc"] += " " + " ".join(blines)

for a in aptitudes:
    a["desc"] = re.sub(r"\s+", " ", a["desc"]).replace("Pré- Requisito", "Pré-Requisito").strip()
    m = re.search(r"\[(?:Pré-)?Requisitos?:\s*([^\]]+)\]", a["desc"])
    if m:
        a["prereq"] = m.group(1).strip()

_ELEMENTS = ["Ácido", "Chocante", "Congelante", "Força", "Necrótico", "Psíquico", "Queimante", "Radiante", "Venenoso"]
APTITUDE_AUTO = {
    "Aura Elemental": {
        "mode": "toggle",
        "choiceType": "choiceList",
        "choiceLabel": "Elemento da Aura Elemental",
        "choices": _ELEMENTS,
        "effects": [{"type": "auraElemental", "target": "$choice"}]
    },
    "Aura Elemental Aprimorada": {
        "mode": "passive",
        "effects": [{"type": "auraElementalAprimorada"}]
    },
    "Aura Maciça": {
        "mode": "passive",
        "effects": [{"type": "caAddOnePlusApt", "target": "energia"}]
    },
    "Aura Controlada": {
        "mode": "passive",
        "effects": [{"type": "skillBonus", "target": "Furtividade", "value": 3}]
    },
    "Aura Reforçada": {
        "mode": "passive",
        "effects": [{"type": "rdFisicaTwiceApt", "target": "energia"}]
    },
    "Aura Excessiva": {
        "mode": "toggle",
        "defaultInactive": True,
        "effects": [{"type": "auraExcessiva"}]
    },
    "Aura Movediça": {
        "mode": "passive",
        "effects": [{"type": "rdRangedTwiceApt", "target": "energia"}]
    },
    "Aura Impenetrável": {
        "mode": "toggle",
        "defaultInactive": True,
        "effects": [{"type": "resistPhysical"}]
    },
    "Casulo de Energia": {
        "mode": "toggle",
        "defaultInactive": True,
        "effects": [{"type": "immunePhysical"}]
    },
    "Afinidade Ampliada": {
        "mode": "passive",
        "choiceType": "choiceList",
        "choiceLabel": "Elemento da Afinidade (+1 + Apt. Energia no dano)",
        "choices": _ELEMENTS,
        "effects": [{"type": "afinidadeAmpliada", "target": "$choice"}]
    },
    "Absorção Elemental": {
        "mode": "toggle",
        "defaultInactive": True,
        "effects": [{"type": "absorcaoElemental"}]
    },
    "Concentrar Aura": {
        "mode": "toggle",
        "effects": [{"type": "concentrarAura"}]
    },
    "Transferência de Aura": {
        "mode": "toggle",
        "defaultInactive": True,
        "effects": [{"type": "transferenciaAura"}]
    },
    "Aura de Contenção": {
        "mode": "action",
        "effects": [{"type": "auraContencao"}]
    },
    "Aura Embaçada": {
        "mode": "toggle",
        "defaultInactive": True,
        "effects": [{"type": "note", "value": "10% chance erro (1 em 1d10)"}]
    },
    "Aura do Comandante": {
        "mode": "toggle",
        "defaultInactive": True,
        "effects": [{"type": "note", "value": "+1+Apt. Energia p/ aliados ≤4,5m"}]
    },
    "Expandir Aura": {
        "mode": "toggle",
        "defaultInactive": True,
        "effects": [{"type": "note", "value": "Dobra alcance da aura (2 PE / 1 sust.)"}]
    },
    "Domínio Simples": {
        "mode": "toggle",
        "defaultInactive": True,
        "effects": [{"type": "note", "value": "Anula acerto garantido (4 PE / 3 sust.)"}]
    },
    "Amplificação de Domínio": {
        "mode": "toggle",
        "defaultInactive": True,
        "effects": [{"type": "note", "value": "50% anular técnicas (1–2 em 1d4, 4 PE/rod)"}]
    },
    "Leitura Rápida de Energia": {
        "mode": "passive",
        "effects": [{"type": "caAddApt", "target": "controle"}]
    },
    "Raio Negro": {
        "mode": "passive",
        "effects": [
            {"type": "aptitudeLevel", "target": "energia", "value": 1},
            {"type": "addLevelDerived", "target": "peMax"},
            {"type": "critExtraDice", "value": 1}
        ]
    },
    "Abençoado pelas Faíscas Negras": {
        "mode": "toggle",
        "defaultInactive": True,
        "effects": [{"type": "allHitBonus", "value": 3}]
    },
    "Aura Lacerante": {"mode": "action", "effects": []},
    "Aura Drenadora": {"mode": "action", "effects": []},
    "Aura Anuladora": {"mode": "action", "effects": []},
    "Aura Redirecionadora": {"mode": "action", "effects": []},
    "Aura Macabra": {"mode": "action", "effects": []},
    "Aura Chamativa": {"mode": "action", "effects": []},
    "Aura Inofensiva": {"mode": "action", "effects": []},
    "Enganação Projetada": {"mode": "action", "effects": []},
    "Golpe com Aura": {"mode": "action", "effects": []},
    "Canalizar em Golpe": {"mode": "action", "effects": []},
    "Canalização Avançada": {"mode": "action", "effects": []},
    "Canalização Máxima": {"mode": "action", "effects": []},
    "Cobrir-se": {"mode": "action", "effects": []},
    "Cobertura Avançada": {"mode": "action", "effects": []},
    "Projetar Energia": {"mode": "action", "effects": []},
    "Projeção Avançada": {"mode": "action", "effects": []},
    "Projeção Máxima": {"mode": "action", "effects": []},
    "Projeção Dividida": {"mode": "action", "effects": []},
    "Punho Divergente": {"mode": "action", "effects": []},
    "Estímulo Muscular": {"mode": "action", "effects": []},
    "Estímulo Muscular Avançado": {"mode": "action", "effects": []},
    "Anular Técnica": {"mode": "action", "effects": []},
    "Espaço em Batalha": {"mode": "toggle", "defaultInactive": True, "effects": []},
    "Dominância Absoluta": {"mode": "toggle", "defaultInactive": True, "effects": []},
    "Técnicas de Barreira": {"mode": "action", "effects": []},
    "Paredes Resistentes": {"mode": "action", "effects": []},
    "Barreira Rápida": {"mode": "action", "effects": []},
    "Barreira Imediata": {"mode": "action", "effects": []},
    "Cortina": {"mode": "action", "effects": []},
    "Energia Reversa": {"mode": "action", "effects": []},
    "Liberação de Energia Reversa": {"mode": "action", "effects": []},
    "Cura Amplificada": {"mode": "action", "effects": []},
    "Cura em Grupo": {"mode": "action", "effects": []},
    "Canalizar Energia Reversa": {"mode": "action", "effects": []},
    "Fluxo Constante": {"mode": "action", "effects": []},
    "Regeneração Aprimorada": {"mode": "action", "effects": []},
    "Técnica Esotérica: Cesta Oca de Vime": {"mode": "toggle", "defaultInactive": True, "effects": []},
    "Emoção da Pétala Decadente": {"mode": "toggle", "defaultInactive": True, "effects": []},
}
for a in aptitudes:
    if a["name"] in APTITUDE_AUTO:
        a["auto"] = APTITUDE_AUTO[a["name"]]

# 3. SPECIAL ITEMS
eq_txt = (SCRATCH / "sec_equip.txt").read_text()
special_items = []
for cost, start_m, end_m in [
    (1, "ITENS ESPECIAIS DE CUSTO 1", "ITENS ESPECIAIS DE CUSTO 2"),
    (2, "ITENS ESPECIAIS DE CUSTO 2", "ITENS ESPECIAIS DE CUSTO 3"),
    (3, "ITENS ESPECIAIS DE CUSTO 3", "ITENS ESPECIAIS DE CUSTO 4"),
    (4, "ITENS ESPECIAIS DE CUSTO 4", "=== PAGE 164 ==="),
]:
    s = eq_txt.find(start_m)
    e = eq_txt.find(end_m, s)
    chunk = clean_pages(eq_txt[s + len(start_m):e])
    flat = re.sub(r"\s+", " ", chunk).strip()
    for p in [x.strip() for x in flat.split("•") if x.strip()]:
        m = re.match(r"^([^\[]+?)\s*\[([^\]]+)\]\.\s*(.+)$", p)
        if m:
            name = m.group(1).strip()
            cat = m.group(2).strip()
            desc = m.group(3).strip()
            it = {"name": name, "cat": cat, "cost": cost, "spaces": 1, "desc": desc}
            special_items.append(it)

ITEM_AUTO = {
    "Chaveiro Canalizador": [{"type": "derived", "target": "cdBonus", "value": 1}],
    "Amuleto do Vislumbre": [{"type": "skillBonus", "target": "Percepção", "value": 3}],
    "Bracelete do Vigor": [{"type": "derived", "target": "pvMax", "value": 10}],
    "Bracelete do Vigor Superior": [{"type": "derived", "target": "pvMax", "value": 15}],
    "Anéis do Conhecimento": [{"type": "attr", "target": "sab", "value": 2, "raiseCap": True}],
    "Bracelete da Força": [{"type": "attr", "target": "for", "value": 2, "raiseCap": True}],
    "Cinturão do Inabalável": [{"type": "attr", "target": "con", "value": 2, "raiseCap": True}],
    "Faixas Céleres": [{"type": "attr", "target": "des", "value": 2, "raiseCap": True}],
    "Ornamento Fascinante": [{"type": "attr", "target": "car", "value": 2, "raiseCap": True}],
    "Pingente do Intelecto": [{"type": "attr", "target": "int", "value": 2, "raiseCap": True}],
    "Pulseira Magistral": [{"type": "skillGrantMaestria", "target": "$choice"}],
    "Pulseira Primacial": [{"type": "skillGrantEspecialista", "target": "$choice"}],
}
ITEM_CHOICE = {
    "Pulseira Magistral": {"choiceType": "skill", "choiceLabel": "Perícia (concede Maestria enquanto equipada)"},
    "Pulseira Primacial": {"choiceType": "skill", "choiceLabel": "Perícia (concede Especialista enquanto equipada)"},
}
ITEM_CONSUMABLE = {
    "Pérola Carregada": {"kind": "pe", "value": 3, "label": "+3 PE"},
    "Conjunto de Pérolas Carregadas": {"kind": "pe", "value": 6, "label": "+6 PE"},
    "Terço de Pérolas Carregadas": {"kind": "pe", "value": 10, "label": "+10 PE"},
    "Mix Energético Pequeno": {"kind": "vigor", "value": 3, "label": "+3 Vigor"},
    "Mix Energético Médio": {"kind": "vigor", "value": 6, "label": "+6 Vigor"},
    "Mix Energético Grande": {"kind": "vigor", "value": 10, "label": "+10 Vigor"},
    "Símbolo de Vida": {"kind": "pvRoll", "dice": "4d6+4", "label": "4d6+4 PV"},
    "Símbolo de Vida Florescente": {"kind": "pvRoll", "dice": "6d8+12", "label": "6d8+12 PV"},
    "Pote de Espírito Curandeiro": {"kind": "pvRoll", "dice": "3d8+6", "label": "3d8+6 PV"},
    "Pote de Espírito Curandeiro Elevado": {"kind": "pvRoll", "dice": "4d12+12", "label": "4d12+12 PV"},
    "Pote de Espírito Curandeiro Transcendido": {"kind": "pvRoll", "dice": "8d12+24", "label": "8d12+24 PV"},
}
for it in special_items:
    if it["name"] in ITEM_AUTO:
        it["effects"] = ITEM_AUTO[it["name"]]
    if it["name"] in ITEM_CHOICE:
        it["auto"] = ITEM_CHOICE[it["name"]]
    if it["name"] in ITEM_CONSUMABLE:
        it["consumable"] = ITEM_CONSUMABLE[it["name"]]

# 4. SPECIALIZATION ABILITIES
sp_txt = (SCRATCH / "sec_specs.txt").read_text()
ranges = [
    ("Lutador", "HABILIDADES DO LUTADOR", "MANOBRAS FINALIZADORAS"),
    ("Especialista em Combate", "HABILIDADES DO ESPECIALISTA EM COMBATE", "ASSUMIR POSTURA"),
    ("Especialista em Técnica", "HABILIDADES DO ESPECIALISTA EM TÉCNICAS", "=== PAGE 96 ==="),
    ("Controlador", "HABILIDADES DO CONTROLADOR", "=== PAGE 108 ==="),
    ("Suporte", "HABILIDADES DO SUPORTE", "=== PAGE 121 ==="),
    ("Restringido", "HABILIDADES DO RESTRINGIDO", "ESTILO MARCIAL"),
]
spec_abilities = {}
for spec, s_m, e_m in ranges:
    s = sp_txt.find(s_m)
    e = sp_txt.find(e_m, s)
    chunk = clean_pages(sp_txt[s + len(s_m):e])
    flat = re.sub(r"\s+", " ", chunk).strip()
    abs_list = []
    for p in [x.strip() for x in flat.split("•") if x.strip()]:
        if p.startswith("No 2° nível") or p.startswith("A partir do"):
            continue
        m = re.match(r"^([^\.]{3,55})\.\s*(.+)$", p)
        if m:
            name = m.group(1).strip()
            desc = m.group(2).strip()
            pr = ""
            pm = re.search(r"\[(?:Pré-)?Requisitos?:\s*([^\]]+)\]|Pré-[Rr]equisito:\s*([^\]\.]+)", desc)
            if pm:
                pr = (pm.group(1) or pm.group(2)).strip()
            abs_list.append({"name": name, "prereq": pr, "desc": desc})
    spec_abilities[spec] = abs_list

# Add automatic effects for passive specialization abilities
SPEC_AUTO = {
    # Lutador
    "Caminho da Mão Vazia": [{"type": "unarmedFlatAddMaestria"}],
    "Corpo Calejado": [
        {"type": "caAddAttrMod", "target": "con"},
        {"type": "pvAddSpecLevel", "spec": "Lutador"},
    ],
    "Punhos Letais": [{"type": "unarmedCritBonus", "value": 1}],
    "Corpo Supremo": [
        {"type": "derived", "target": "movimento", "value": 3},
        {"type": "derived", "target": "ca", "value": 4},
        {"type": "corpoSupremoRD", "target": "$choice"},
        {"type": "attrCap", "target": "for", "value": 4},
        {"type": "attrCap", "target": "des", "value": 4},
        {"type": "attrCap", "target": "con", "value": 4},
    ],
    "Alma Quieta": [{"type": "grantImmunity", "target": "Condenado, Enfeitiçado e Fragilizado (Alma Quieta)"}],
    "Corpo Sincronizado": [{"type": "grantImmunity", "target": "Caído, Exposto e Incapacitado (Corpo Sincronizado)"}],
    "Mente em Paz": [{"type": "grantImmunity", "target": "Amedrontado, Atordoado e Confuso (Mente em Paz)"}],
    "Fúria da Vingança": [{"type": "furiaVinganca"}],
    "Brutalidade Sanguinária": [{"type": "brutalidadeSanguinaria"}],
    "Dedicação em Arma": [{"type": "note", "value": "Marque até 3 armas dedicadas (+1 passo e Marciais)"}],
    "Armas Absolutas": [{"type": "armasAbsolutas"}],
    "Crítico Potente": [{"type": "critExtraDice", "value": 1}],
    "Postura da Devastação": [{"type": "posturaDevastacao"}],
    "Mira Destrutiva": [{"type": "allHitBonus", "value": -10}],
    "Nova Habilidade": [{"type": "freeTechSkills", "value": 1}],
    "Resistência Elemental": [{"type": "note", "value": "Escolha 2 elementos na aba Habilidades"}],
    "Melhoria de Controlador": [{"type": "controladorMelhoria", "target": "$choice"}],
    "Crítico Brutal": [{"type": "shikiGlobalCritDice", "value": 2}],
    "Letalidade Cirúrgica": [{"type": "letalidadeCirurgica"}],
    "Inimigo Comum": [{"type": "inimigoComum"}],
    "Mente Limpa": [{"type": "grantImmunity", "target": "Amedrontado, Cego, Enfeitiçado e Surdo (Mente Limpa)"}],
    "Perceber o Ar": [{"type": "grantImmunity", "target": "Dano de Queda (Perceber o Ar)"}],
    "Barreira Inamovível": [{"type": "grantImmunity", "target": "Movido à força / Agarrado (Barreira Inamovível)"}],
    "Desenvolver Ideias": [{"type": "freeMartialTechs", "value": 2}],
    "Adrenalina Intensificadora": [{"type": "adrenalinaIntensificadora"}],
    "Defesa Marcial": [{"type": "caAddMaestriaIfMartial"}],
    "Músculos Desenvolvidos": [{"type": "caAddAttrLimitedByLevel", "target": "for"}],
    "Corpo Fechado": [{"type": "derived", "target": "ca", "value": 2}],
    "Vitalidade Inabalável": [{"type": "pvPerLevel", "value": 2}],
    # Especialista em Combate
    "Acervo Amplo": [{"type": "extraCombatStyleSlot", "value": 1}],
    "Guarda Estudada": [{"type": "caAddAttrLimitedByLevel", "target": "sab"}],
    "Mente Oculta": [{"type": "skillAddAttrMod", "target": "Furtividade", "attr": "sab"}],
    "Especialista em Escudos": [{"type": "shieldCAToTR"}],
    "Crítico Melhorado": [{"type": "critBonus", "value": 1}],
    "Crítico Aperfeiçoado": [{"type": "critBonusSetMin", "value": 2}],
    "Golpes Potentes": [{"type": "dmgDieStep", "value": 1, "requireWeaponMaestria": True}],
    "Arremessos Potentes": [{"type": "weaponGroupDieStep", "group": "arremesso", "value": 1}],
    "Manejo Especial": [{"type": "globalWeaponProp", "target": "$choice"}],
    "Manejo Único": [{"type": "globalWeaponProp", "target": "$choice"}],
    "Presença Suprimida": [{"type": "skillBonusScale4", "target": "Furtividade", "base": 2}],
    "Extensão do Corpo": [{"type": "weaponAllBonus", "hit": 2, "dmg": 2}],
    # Especialista em Técnica
    "Energia Inacabável": [{"type": "addHalfSpecLevelDerived", "spec": "Especialista em Técnica", "target": "peMax"}],
    "Reforço Amaldiçoado": [{"type": "derivedLevel10", "target": "cdBonus", "low": 1, "high": 2}],
    "Expansão dos Fundamentos": [{"type": "extraFundamentoSlot", "low": 1, "high": 2}],
    "Físico Amaldiçoado": [{"type": "pvAddAttrTotal", "target": "$choice"}],
    "Revestimento Constante": [{"type": "rdAddAttrMod", "target": "$choice"}],
    "Sentidos Aguçados": [{"type": "sentidosAgucados", "target": "$choice"}],
    "Olhar Preciso": [{"type": "techHitScale4", "base": 2}],
    # Posturas de Combate (pp. 81)
    "Postura do Sol": [
        {"type": "allHitBonus", "value": 2},
        {"type": "dmgDice", "value": 1},
        {"type": "derived", "target": "ca", "value": -4},
    ],
    "Postura da Lua": [
        {"type": "derived", "target": "ca", "value": 3},
        {"type": "allHitBonus", "value": -4},
    ],
    "Postura da Terra": [
        {"type": "skillAddMaestria", "target": "Fortitude"},
    ],
    "Postura do Céu": [
        {"type": "allSkills", "value": 2},
    ],
    # Suporte
    "Mobilidade Avançada": [{"type": "derived", "target": "movimento", "value": 3}],
    "Pré-Análise": [{"type": "derived", "target": "atencao", "value": 5}],
    "Pronto para Agir": [{"type": "iniciativaAddAttrMod", "target": "car"}],
    "Físico Controlado": [{"type": "pvReplaceConAttrCap4", "target": "$choice"}],
    "Purificação da Alma": [{"type": "purificacaoAlma"}],
    # Restringido
    "Manejo Superior": [{"type": "dmgDieStep", "value": 1}],
    "Corpo de Aço": [{"type": "pvAddAttrTotal", "target": "con"}],
    "Respeito Celeste": [{"type": "extraDadivaSlot", "value": 1}],
    "Versatilidade": [{"type": "allSkillsLevel10", "low": 1, "high": 2}],
    "Ápice Corporal Humano": [
        {"type": "derived", "target": "vigorBonus", "value": 4},
        {"type": "skillBonus", "target": "Luta", "value": 2},
        {"type": "attr", "target": "$choice1", "value": 4, "capIncrease": 4},
        {"type": "attr", "target": "$choice2", "value": 4, "capIncrease": 4},
    ],
    # v2.5 Sweep additions — Lutador
    "Aptidões de Luta": [{"type": "aptitudeLevel", "target": "$choice", "value": 1}],
    "Finta Melhorada": [{"type": "skillReplaceAttrIfHigher", "target": "Enganação", "attr": "des"}],
    "Ignorar Dor": [{"type": "ignorarDor"}],
    "Fluxo": [{"type": "fluxoEmpolgacao"}],
    "Brutalidade": [{"type": "estadoBrutalidade"}],
    # Especialista em Combate
    "Aptidões de Combate": [{"type": "aptitudeLevel", "target": "$choice", "value": 1}],
    "Espírito de Luta": [{"type": "espiritoDeLuta", "target": "$choice"}],
    "Erguer Guarda": [{"type": "erguerGuarda"}],
    "Preparação Rápida": [{"type": "preparacaoRapida"}],
    # Especialista em Técnica
    "Movimentos Imprevisíveis": [{"type": "caAddAttrLimitedByLevel", "target": "$choice"}],
    ("Especialista em Técnica", "Reação Rápida"): [{"type": "iniciativaAddAttrMod", "target": "$choice"}],
    "Habilidades Refinadas": [{"type": "cdAddHalfMaestria"}],
    "Energia Focalizada": [{"type": "skillAddAttrMod", "target": "$choice1", "attr": "$choice2"}],
    "Elevar Aptidão": [{"type": "aptitudeLevel", "target": "$choice", "value": 1}],
    "Especialização": [
        {"type": "skillGrantEspecialista", "target": "$choice1"},
        {"type": "skillGrantEspecialista", "target": "$choice2"},
        {"type": "skillGrantEspecialista", "target": "$choice3"},
    ],
    "Combate Amaldiçoado": [{"type": "combateAmaldicoado"}],
    # Controlador
    "Companheiro Amaldiçoado Avançado": [{"type": "grantAlly", "tierScale": "1_6_12", "target": "$choice"}],
    "Aptidões de Controle": [{"type": "aptitudeLevel", "target": "$choice", "value": 1}],
    "Invocações Resistentes": [{"type": "shikiGlobalPVMaestria5"}],
    "Invocações Móveis": [{"type": "shikiGlobalMovScale5"}],
    "Crítico Aprimorado": [{"type": "shikiGlobalCrit", "value": 1}],
    "Guarda Viva": [{"type": "guardaViva"}],
    "Rede de Detecção": [{"type": "redeDeteccao"}],
    # Suporte
    "Otimização de Espaço": [{"type": "addMaestriaDerived", "target": "espacosMax"}],
    "Expandir Repertório": [{"type": "expandirRepertorio"}],
    # Restringido
    "Maldição Companheira": [{"type": "grantAlly", "tierScale": "1_6_11", "restricted": True, "target": "$choice"}],
    "Punhos Destruidores": [{"type": "punhosDestruidores"}],
    "Força Imparável": [
        {"type": "skillGrantMaestria", "target": "$choice1"},
        {"type": "skillGrantEspecialista", "target": "$choice2"},
    ],
    "Surto de Adrenalina": [{"type": "surtoAdrenalina"}],
    "Adrenalina Absoluta": [{"type": "adrenalinaAbsoluta"}],
    "Ataque Inconsequente": [{"type": "ataqueInconsequente"}],
    "Foco no Inimigo": [{"type": "focoNoInimigo"}],
    "Caçador de Feiticeiros": [{"type": "cacadorFeiticeiros"}],
}
_WEAPON_PROP_CHOICES = [
    "Adaptada", "Amplificadora", "Balanceada", "Canalizadora", "Catalisadora",
    "Certeira", "Destruidora", "Discreta", "Fidedigna", "Imponente",
    "Infalível", "Otimizada", "Potente", "Precisa"
]
_ALLY_TYPES = ["Analista", "Assassino", "Auxiliar", "Combatente", "Disparador", "Elementalista", "Especialista", "Médico", "Protetor"]
_DEFAULT_INACTIVE_SPECS = {
    "Postura do Sol", "Postura da Lua", "Postura da Terra", "Postura do Dragão",
    "Postura da Fortuna", "Postura da Devastação", "Postura da Tempestade", "Postura do Céu",
    "Brutalidade", "Espírito de Luta", "Erguer Guarda",
    "Surto de Adrenalina", "Adrenalina Absoluta", "Ataque Inconsequente",
    "Foco no Inimigo", "Caçador de Feiticeiros",
    "Fúria da Vingança", "Armas Absolutas", "Mira Destrutiva",
    "Letalidade Cirúrgica", "Inimigo Comum", "Adrenalina Intensificadora"
}
_SPEC_ACTION_NAMES = {
    "Sobrevivente", "Puxar um Ar", "Golpe da Mão Aberta", "Eliminar e Continuar",
    "Voadora", "Ataque Extra", "Surto de Ação", "Explosão Defensiva",
    "Sacrifício pela Energia", "Protetor", "Cobrir Aliado", "Ainda de Pé",
    "Resiliência pela Adrenalina", "Descarga Reanimadora", "Disparada Trovejante",
    "Precisão Forçada", "Invocação Às", "Reação Rápida", "Retaliação",
    "Presença Ameaçadora", "Manobra Finalizadora: Quebra Crânio", "Manobra Finalizadora: Ataque Circular",
    "Manobra Finalizadora: Punho Certeiro"
}
SPEC_CHOICE = {
    "Ápice Corporal Humano": {
        "choiceType": "twoPhysicalAttrs",
        "choiceLabel": "2 Atributos Físicos (+4 e +4 limite natural cada)",
        "choices": ["for", "des", "con"],
    },
    "Manejo Especial": {
        "choiceType": "choiceList",
        "choiceLabel": "Propriedade Amaldiçoada aplicada a todas as armas",
        "choices": _WEAPON_PROP_CHOICES,
    },
    "Manejo Único": {
        "choiceType": "choiceList",
        "choiceLabel": "Propriedade Amaldiçoada aplicada a todas as armas",
        "choices": _WEAPON_PROP_CHOICES,
    },
    "Físico Amaldiçoado": {
        "choiceType": "choiceList",
        "choiceLabel": "Atributo (+valor total nos PV máximos)",
        "choices": ["int", "sab"],
    },
    "Revestimento Constante": {
        "choiceType": "choiceList",
        "choiceLabel": "Atributo (+modificador na RD)",
        "choices": ["int", "sab"],
    },
    "Sentidos Aguçados": {
        "choiceType": "choiceList",
        "choiceLabel": "Atributo (+½ modificador em Atenção e Percepção)",
        "choices": ["int", "sab"],
    },
    "Físico Controlado": {
        "choiceType": "choiceList",
        "choiceLabel": "Atributo para substituir CON nos PV (máx +4)",
        "choices": ["car", "sab"],
    },
    "Aptidões de Luta": {
        "repeatable": True,
        "choiceType": "choiceList",
        "choiceLabel": "Aptidão (+1 Nível)",
        "choices": ["energia", "controle"],
    },
    "Aptidões de Combate": {
        "repeatable": True,
        "choiceType": "choiceList",
        "choiceLabel": "Aptidão (+1 Nível)",
        "choices": ["energia", "controle"],
    },
    "Espírito de Luta": {
        "choiceType": "choiceList",
        "choiceLabel": "Perícia (+2 ao ativar, +5 com Espírito Incansável)",
        "choices": ["Luta", "Pontaria"],
    },
    "Movimentos Imprevisíveis": {
        "choiceType": "choiceList",
        "choiceLabel": "Atributo (+mod na CA, máx Nível de Personagem)",
        "choices": ["int", "sab"],
    },
    ("Especialista em Técnica", "Reação Rápida"): {
        "choiceType": "choiceList",
        "choiceLabel": "Atributo (+mod na Iniciativa)",
        "choices": ["int", "sab"],
    },
    "Energia Focalizada": {
        "choiceType": "trAndIntSab",
        "choiceLabel": "TR + Atributo (INT ou SAB)",
        "choices": ["Fortitude", "Reflexos", "Astúcia", "Vontade"],
    },
    "Elevar Aptidão": {
        "repeatable": True,
        "choiceType": "aptitude",
        "choiceLabel": "Aptidão (+1 Nível)",
    },
    "Especialização": {
        "choiceType": "threeSkills",
        "choiceLabel": "3 Perícias (Especialista)",
    },
    "Companheiro Amaldiçoado Avançado": {
        "choiceType": "allyType",
        "choiceLabel": "Tipo de Aliado (Iniciante 1–5, Veterano 6–11, Mestre 12+)",
        "choices": _ALLY_TYPES,
    },
    "Aptidões de Controle": {
        "repeatable": True,
        "choiceType": "choiceList",
        "choiceLabel": "Aptidão (+1 Nível)",
        "choices": ["energia", "controle", "barreira"],
    },
    "Expandir Repertório": {
        "choiceType": "note",
        "choiceLabel": "Configure as Maestrias (= Bônus de Maestria) e +2 na aba Habilidades",
    },
    "Corpo Supremo": {
        "choiceType": "choiceList",
        "choiceLabel": "Tipo de Dano Extra com RD = Nível (além dos físicos)",
        "choices": ["Ácido", "Chocante", "Congelante", "Força", "Necrótico", "Psíquico", "Queimante", "Radiante", "Venenoso"],
    },
    "Assumir Postura": {
        "choiceType": "choiceList",
        "choiceLabel": "Postura de Combate Aprendida",
        "choices": ["Postura do Sol", "Postura da Lua", "Postura da Terra", "Postura do Dragão", "Postura da Fortuna", "Postura da Devastação", "Postura da Tempestade", "Postura do Céu"],
    },
    "Aprender Postura": {
        "repeatable": True,
        "choiceType": "choiceList",
        "choiceLabel": "Postura de Combate Adicional",
        "choices": ["Postura do Sol", "Postura da Lua", "Postura da Terra", "Postura do Dragão", "Postura da Fortuna", "Postura da Devastação", "Postura da Tempestade", "Postura do Céu"],
    },
    "Artes do Combate – Técnicas de Avanço": {
        "choiceType": "choiceList",
        "choiceLabel": "Arte de Combate (Avanço)",
        "choices": ["Avanço Bumerangue", "Sombra Descendente"],
    },
    "Artes do Combate – Técnicas da Força": {
        "choiceType": "choiceList",
        "choiceLabel": "Arte de Combate (Força)",
        "choices": ["Nuvens Espirais", "Onda do Dragão"],
    },
    "Artes do Combate – Técnicas de Saque": {
        "choiceType": "choiceList",
        "choiceLabel": "Arte de Combate (Saque)",
        "choices": ["Saque Devastador", "Saque Trovão"],
    },
    "Grupo Favorito": {
        "choiceType": "choiceList",
        "choiceLabel": "Grupo de Armas Favorito (libera efeito crítico)",
        "choices": ["Arco", "Bastão", "Besta", "Chicote", "Dardo", "Espada", "Faca", "Haste", "Machado", "Martelo", "Pugilato", "Tiro"],
    },
    "Melhoria de Controlador": {
        "repeatable": True,
        "choiceType": "choiceList",
        "choiceLabel": "Melhoria de Controlador",
        "choices": ["Agressividade", "Resistência", "Mobilidade", "Precisão"],
    },
    "Maldição Companheira": {
        "choiceType": "allyType",
        "choiceLabel": "Tipo de Aliado (Iniciante 1–5, Veterano 6–10, Mestre 11+)",
        "choices": ["Assassino", "Combatente", "Disparador", "Elementalista", "Médico", "Protetor"],
    },
    "Força Imparável": {
        "choiceType": "twoTRSkills",
        "choiceLabel": "1 TR (Maestria) + 1 TR (Especialista)",
        "choices": ["Fortitude", "Reflexos", "Astúcia", "Vontade"],
    },
}

# Cut-off specialization abilities (Livro Básico v2.0 pp. 67, 81-82, 108-109)
EXTRA_SPEC_ABILITIES = {
    "Lutador": [
        {"name": "Manobra Finalizadora: Ataque Circular", "prereq": "Manobras Finalizadoras, Empolgação 5", "desc": "Após resolver o dano do primeiro ataque, realiza um ataque adicional contra toda criatura dentro de 3 metros de você. Retorna ao nível de empolgação 1."},
        {"name": "Manobra Finalizadora: Punho Certeiro", "prereq": "Manobras Finalizadoras, Empolgação 5", "desc": "Sua próxima rolagem de ataque automaticamente tem o seu resultado tratado como um 20. Retorna ao nível de empolgação 1."},
        {"name": "Manobra Finalizadora: Quebra Crânio", "prereq": "Manobras Finalizadoras, Empolgação 5", "desc": "Seu próximo ataque causa 2d10 de dano adicional (+1d10 nos níveis 6, 12 e 18). O alvo faz TR de Fortitude ou fica Atordoado até o começo do seu próximo turno. Retorna ao nível de empolgação 1."},
    ],
    "Especialista em Combate": [
        {"name": "Postura do Sol", "prereq": "Assumir Postura", "desc": "Foca na ofensiva, sacrificando defesa. Todos os ataques recebem +2 para acertar e causam +1 dado de dano, mas sua CA diminui em 4. Dura 1 min (ação bônus)."},
        {"name": "Postura da Lua", "prereq": "Assumir Postura", "desc": "Foca na defesa. Recebe +3 na CA, usa Disparar ou Desengajar como ação livre e pode usar reação para reduzir um dano em seu nível de personagem. Ataques sofrem -4 no acerto e não somam bônus de atributo no dano."},
        {"name": "Postura da Terra", "prereq": "Assumir Postura", "desc": "Foca em resistência. Não pode ser movido à força, soma seu bônus de maestria em Fortitude e ganha PV temporários iguais ao seu nível de personagem no começo do seu turno."},
        {"name": "Postura do Dragão", "prereq": "Assumir Postura", "desc": "Sempre que realizar um ataque, toda criatura dentro de 1,5m do alvo faz TR de Fortitude ou recebe metade do dano que o alvo recebeu."},
        {"name": "Postura da Fortuna", "prereq": "Assumir Postura", "desc": "Sempre que rodar um d20 e o resultado for igual ou menor ao seu bônus de maestria, pode rolar novamente e ficar com o maior resultado."},
        {"name": "Postura da Devastação", "prereq": "Assumir Postura, Nível 6", "desc": "Para cada golpe acertado contra o mesmo alvo, recebe +1 no acerto e ignora 2 de RD. Trocar de alvo zera o acúmulo."},
        {"name": "Postura da Tempestade", "prereq": "Assumir Postura, Nível 10", "desc": "Ao acertar um ataque, alvo faz TR Fortitude ou cai (Caído). Em alvo já caído, repetir falha deixa Imóvel até o começo do seu turno."},
        {"name": "Postura do Céu", "prereq": "Assumir Postura, Nível 12", "desc": "Alcance de ataques dobrado, +2 Pontos de Preparo temporários no começo de todo turno e +2 em todas as rolagens de perícia."},
        {"name": "Artes do Combate: Avanço Bumerangue", "prereq": "Técnicas de Avanço", "desc": "Ação comum, 3 Pontos de Preparo: salta até 6m contra um inimigo, ataca e retorna ao ponto de partida sem ataques de oportunidade. Durante o retorno pode gastar +2 preparo para ataque de arremesso."},
        {"name": "Artes do Combate: Sombra Descendente", "prereq": "Técnicas de Avanço", "desc": "Ação comum, 3 Pontos de Preparo: avança até 6m, ataca e se ergue 3m no ar. Pode gastar +2 preparo para atacar o mesmo alvo novamente e descer à frente dele ou em até 3m."},
        {"name": "Artes do Combate: Nuvens Espirais", "prereq": "Técnicas da Força", "desc": "Ação completa: sequência de até 3 golpes (2 Pontos de Preparo cada). Cada ataque empurra 1,5m (você acompanha) e causa +2d10 de dano de força adicional."},
        {"name": "Artes do Combate: Onda do Dragão", "prereq": "Técnicas da Força", "desc": "Ação comum, 5 Pontos de Preparo: ataque com vantagem; ao acertar, alvo faz TR Fortitude ou é empurrado 6m, sofre +5d12 de dano de força adicional e o ataque ignora RD."},
        {"name": "Artes do Combate: Saque Devastador", "prereq": "Técnicas de Saque", "desc": "Ação bônus prepara saque. Reação (6 Pontos de Preparo) ao ser atacado: faz ataque oposto; se vencer, anula ataque inimigo e causa +4d10 de dano adicional ignorando RD (se perder, causa dano comum)."},
        {"name": "Artes do Combate: Saque Trovão", "prereq": "Técnicas de Saque", "desc": "Ação completa, 6 Pontos de Preparo: move distância igual ao seu movimento e realiza um ataque contra toda criatura pela qual passar."},
    ],
    "Controlador": [
        {"name": "Melhoria de Controlador: Agressividade", "prereq": "Melhoria de Controlador", "desc": "Dano de cada ataque da invocação marcada causa +1d6 adicional (Nív 4: +3; Nív 8: +1d6; Nív 12: +3; Nív 18: +1d6). Aplica-se a invocações = Bônus de Maestria."},
        {"name": "Melhoria de Controlador: Resistência", "prereq": "Melhoria de Controlador", "desc": "CA da invocação +2 (Nív 4: +2 RD geral; Nív 8: +1 CA; Nív 12: +3 RD geral; Nív 18: +2 CA). Aplica-se a invocações = Bônus de Maestria."},
        {"name": "Melhoria de Controlador: Mobilidade", "prereq": "Melhoria de Controlador", "desc": "Movimento da invocação +3m (níveis 4, 8, 12 e 16: +1,5m cada). Aplica-se a invocações = Bônus de Maestria."},
        {"name": "Melhoria de Controlador: Precisão", "prereq": "Melhoria de Controlador", "desc": "+2 em ataques ou CD da invocação (Nív 4: rerola 1×/cena; Nív 8: +1; Nív 12: rerola 1×/rodada; Nív 18: +2). Aplica-se a invocações = Bônus de Maestria."},
        {"name": "Concentrar Poder", "prereq": "", "desc": "Enquanto apenas 1 invocação marcada estiver em campo, recebe buffs por nível de personagem: Inicial (+1 dado dano/cura, +10 PV, +2 CA); Nív 6 (+1 ação simples livre, +1 dado +4, +15 PV, +2 CA/TR); Nív 12 (+1 simples e +1 complexa, +2 dados +6, +30 PV, +4 CA/TR); Nív 18 (+1 simples e +1 complexa, +2 dados +10, +50 PV, +6 CA/TR)."},
    ],
}
for _sp, _extra_list in EXTRA_SPEC_ABILITIES.items():
    if _sp in spec_abilities:
        _existing = {a["name"] for a in spec_abilities[_sp]}
        for _ea in _extra_list:
            if _ea["name"] not in _existing:
                spec_abilities[_sp].append(dict(_ea))

for spec, lst in spec_abilities.items():
    for a in lst:
        if (spec, a["name"]) in SPEC_AUTO:
            a["effects"] = SPEC_AUTO[(spec, a["name"])]
        elif a["name"] in SPEC_AUTO:
            a["effects"] = SPEC_AUTO[a["name"]]
        if (spec, a["name"]) in SPEC_CHOICE:
            a["auto"] = SPEC_CHOICE[(spec, a["name"])]
        elif a["name"] in SPEC_CHOICE:
            a["auto"] = SPEC_CHOICE[a["name"]]
        if a["name"] in _DEFAULT_INACTIVE_SPECS:
            a["defaultInactive"] = True
            a["mode"] = "toggle"
        elif a["name"] in _SPEC_ACTION_NAMES:
            a["mode"] = "action"
        elif a.get("effects"):
            a["mode"] = "passive"

# 5. WEAPONS (Simple & Martial from pages 143-144)
WEAPONS = [
    # Simples Corpo a Corpo
    {"name": "Adaga", "cat": "Simples", "dmg": "1d4", "crit": 18, "props": "A|F|L|M [6/18]", "type": "Perfurante", "group": "Faca", "cost": 1, "attr": "des"},
    {"name": "Bastão", "cat": "Simples", "dmg": "1d6/1d8", "crit": 20, "props": "M|V", "type": "Impacto", "group": "Bastão", "cost": 1, "attr": "for"},
    {"name": "Clava", "cat": "Simples", "dmg": "1d8/1d10", "crit": 20, "props": "V", "type": "Impacto", "group": "Bastão", "cost": 1, "attr": "for"},
    {"name": "Espada Curta", "cat": "Simples", "dmg": "1d6", "crit": 19, "props": "F|L|M", "type": "Cortante", "group": "Espada", "cost": 1, "attr": "des"},
    {"name": "Faixas", "cat": "Simples", "dmg": "Desarmado", "crit": 20, "props": "L|M|Especial", "type": "Impacto", "group": "Pugilato", "cost": 1, "attr": "for"},
    {"name": "Foice", "cat": "Simples", "dmg": "1d6", "crit": 19, "props": "F|L|M", "type": "Cortante", "group": "Haste", "cost": 1, "attr": "des"},
    {"name": "Lança", "cat": "Simples", "dmg": "1d6/1d8", "crit": 19, "props": "A|E|V [6/18]", "type": "Perfurante", "group": "Haste", "cost": 1, "attr": "for"},
    {"name": "Leque", "cat": "Simples", "dmg": "1d4", "crit": 18, "props": "F|L|Especial", "type": "Impacto", "group": "-", "cost": 1, "attr": "des"},
    {"name": "Machado", "cat": "Simples", "dmg": "1d8/1d10", "crit": 20, "props": "V", "type": "Cortante", "group": "Machado", "cost": 1, "attr": "for"},
    {"name": "Mangual", "cat": "Simples", "dmg": "1d8", "crit": 20, "props": "-", "type": "Impacto", "group": "Chicote", "cost": 1, "attr": "for"},
    {"name": "Manopla", "cat": "Simples", "dmg": "Desarmado+1", "crit": 19, "props": "L|M|Especial", "type": "Impacto", "group": "Pugilato", "cost": 1, "attr": "for"},
    {"name": "Martelo", "cat": "Simples", "dmg": "1d8/1d10", "crit": 20, "props": "V", "type": "Impacto", "group": "Martelo", "cost": 1, "attr": "for"},
    {"name": "Tridente", "cat": "Simples", "dmg": "1d6/1d8", "crit": 19, "props": "A|E|V [6/18]", "type": "Perfurante", "group": "Haste", "cost": 1, "attr": "for"},
    # Simples Distância / Arremesso
    {"name": "Arco Curto", "cat": "Simples (Distância)", "dmg": "1d6", "crit": 20, "props": "D [24/96]", "type": "Perfurante", "group": "Arco", "cost": 1, "attr": "des", "ranged": True},
    {"name": "Besta Leve", "cat": "Simples (Distância)", "dmg": "1d8", "crit": 19, "props": "R|L [24/96]", "type": "Perfurante", "group": "Besta", "cost": 1, "attr": "des", "ranged": True},
    {"name": "Pistola", "cat": "Simples (Distância)", "dmg": "2d6", "crit": 19, "props": "R [30/90]", "type": "Perfurante", "group": "Tiro", "cost": 2, "attr": "des", "ranged": True},
    {"name": "Azagaia", "cat": "Simples (Arremesso)", "dmg": "1d6", "crit": 20, "props": "L [12/30]", "type": "Perfurante", "group": "Dardo", "cost": 1, "attr": "for", "ranged": True},
    {"name": "Dardo", "cat": "Simples (Arremesso)", "dmg": "1d4", "crit": 18, "props": "L [12/30]", "type": "Perfurante", "group": "Dardo", "cost": 1, "attr": "des", "ranged": True},
    # Marciais
    {"name": "Adaga de Aparar", "cat": "Marcial", "dmg": "1d4", "crit": 18, "props": "F|L|M|Especial", "type": "Perfurante", "group": "Faca", "cost": 1, "attr": "des"},
    {"name": "Adagas Duplas", "cat": "Marcial", "dmg": "2d4", "crit": 18, "props": "D|F|M|Especial", "type": "Perfurante", "group": "Faca", "cost": 2, "attr": "des"},
    {"name": "Alabarda", "cat": "Marcial", "dmg": "1d10", "crit": 20, "props": "D|E|P", "type": "Cortante", "group": "Haste", "cost": 2, "attr": "for"},
    {"name": "Chicote", "cat": "Marcial", "dmg": "1d6", "crit": 19, "props": "E|F", "type": "Cortante", "group": "Chicote", "cost": 1, "attr": "des"},
    {"name": "Chicote de Corrente", "cat": "Marcial", "dmg": "1d8", "crit": 20, "props": "E|Especial", "type": "Impacto", "group": "Chicote", "cost": 1, "attr": "for"},
    {"name": "Chicote Espinhento", "cat": "Marcial", "dmg": "1d4+1d4", "crit": 19, "props": "E|F|Especial", "type": "Cort./Perf.", "group": "Chicote", "cost": 2, "attr": "des"},
    {"name": "Clava Pesada", "cat": "Marcial", "dmg": "2d6", "crit": 20, "props": "D|P", "type": "Impacto", "group": "Bastão", "cost": 2, "attr": "for"},
    {"name": "Corrente de Aço", "cat": "Marcial", "dmg": "2d4", "crit": 20, "props": "E", "type": "Impacto", "group": "Chicote", "cost": 1, "attr": "for"},
    {"name": "Espada de Gancho", "cat": "Marcial", "dmg": "1d6", "crit": 19, "props": "F|L|M|Especial", "type": "Cortante", "group": "Espada", "cost": 1, "attr": "des"},
    {"name": "Espada Longa", "cat": "Marcial", "dmg": "1d8/1d10", "crit": 20, "props": "V", "type": "Cortante", "group": "Espada", "cost": 1, "attr": "for"},
    {"name": "Espada Grande", "cat": "Marcial", "dmg": "1d12", "crit": 20, "props": "D|P", "type": "Cortante", "group": "Espada", "cost": 2, "attr": "for"},
    {"name": "Espada Colossal", "cat": "Marcial", "dmg": "2d8", "crit": 20, "props": "D|P|Especial", "type": "Cortante", "group": "Espada", "cost": 3, "attr": "for"},
    {"name": "Foice Grande", "cat": "Marcial", "dmg": "1d10/1d12", "crit": 20, "props": "V", "type": "Cortante", "group": "Haste", "cost": 2, "attr": "for"},
    {"name": "Kusarigama", "cat": "Marcial", "dmg": "1d6/1d6", "crit": 19, "props": "Especial", "type": "Especial", "group": "Haste", "cost": 2, "attr": "des"},
    {"name": "Lança Grande", "cat": "Marcial", "dmg": "1d12", "crit": 20, "props": "D|E|Especial", "type": "Perfurante", "group": "Haste", "cost": 2, "attr": "for"},
    {"name": "Machado Grande", "cat": "Marcial", "dmg": "1d12", "crit": 20, "props": "D|P", "type": "Cortante", "group": "Machado", "cost": 2, "attr": "for"},
    {"name": "Martelo Grande", "cat": "Marcial", "dmg": "1d12", "crit": 20, "props": "D|P", "type": "Impacto", "group": "Martelo", "cost": 2, "attr": "for"},
    {"name": "Nunchaku", "cat": "Marcial", "dmg": "1d6", "crit": 19, "props": "E|F|M", "type": "Impacto", "group": "Bastão", "cost": 1, "attr": "des"},
    {"name": "Nunchaku Pesado", "cat": "Marcial", "dmg": "2d6", "crit": 19, "props": "D|E|P|M", "type": "Impacto", "group": "Bastão", "cost": 2, "attr": "for"},
    {"name": "Rapieira", "cat": "Marcial", "dmg": "1d8", "crit": 19, "props": "F", "type": "Perfurante", "group": "Espada", "cost": 1, "attr": "des"},
    {"name": "Soco Inglês", "cat": "Marcial", "dmg": "Desarmado+2", "crit": 20, "props": "D|M|Especial", "type": "Impacto", "group": "Pugilato", "cost": 2, "attr": "for"},
    {"name": "Arco Longo", "cat": "Marcial (Distância)", "dmg": "1d8", "crit": 20, "props": "D|P [30/120]", "type": "Perfurante", "group": "Arco", "cost": 1, "attr": "des", "ranged": True},
    {"name": "Besta Pesada", "cat": "Marcial (Distância)", "dmg": "1d12", "crit": 19, "props": "R|D|P [45/180]", "type": "Perfurante", "group": "Besta", "cost": 2, "attr": "des", "ranged": True},
    {"name": "Canhão de Mão", "cat": "Marcial (Distância)", "dmg": "2d10", "crit": 20, "props": "R|D|P|Especial [30/90]", "type": "Perfurante", "group": "Tiro", "cost": 3, "attr": "des", "ranged": True},
    {"name": "Escopeta", "cat": "Marcial (Distância)", "dmg": "2d8", "crit": 20, "props": "R|D|Especial [9/18]", "type": "Perfurante", "group": "Tiro", "cost": 3, "attr": "des", "ranged": True},
    {"name": "Metralhadora", "cat": "Marcial (Distância)", "dmg": "1d10", "crit": 19, "props": "R|D|Especial [30/90]", "type": "Perfurante", "group": "Tiro", "cost": 3, "attr": "des", "ranged": True},
    {"name": "Rifle", "cat": "Marcial (Distância)", "dmg": "2d8", "crit": 19, "props": "R|D [60/180]", "type": "Perfurante", "group": "Tiro", "cost": 2, "attr": "des", "ranged": True},
    {"name": "Rifle de Precisão", "cat": "Marcial (Distância)", "dmg": "2d10", "crit": 19, "props": "R|D|P [180/360]", "type": "Perfurante", "group": "Tiro", "cost": 3, "attr": "des", "ranged": True},
    {"name": "Chakram", "cat": "Marcial (Arremesso)", "dmg": "2d4", "crit": 20, "props": "L|Especial [18/36]", "type": "Cortante", "group": "Faca", "cost": 1, "attr": "des", "ranged": True},
    {"name": "Kunai", "cat": "Marcial (Arremesso)", "dmg": "1d6", "crit": 19, "props": "L [12/30]", "type": "Perfurante", "group": "Dardo", "cost": 1, "attr": "des", "ranged": True},
    {"name": "Rede", "cat": "Marcial (Arremesso)", "dmg": "-", "crit": 20, "props": "Especial [9/27]", "type": "-", "group": "-", "cost": 2, "attr": "des", "ranged": True},
    {"name": "Shuriken", "cat": "Marcial (Arremesso)", "dmg": "1d4", "crit": 18, "props": "L [12/30]", "type": "Cortante", "group": "Dardo", "cost": 1, "attr": "des", "ranged": True},
]

# 6. CONDITIONS
CONDITIONS = [
    {"name": "Abalado", "desc": "Sofre -2 em testes de perícia. Se ficar abalado novamente, fica amedrontado.", "effects": [{"type": "allSkills", "value": -2}]},
    {"name": "Agarrado", "desc": "Desprevenido (-5 CA e Reflexos) e imóvel (0m).", "effects": [{"type": "derived", "target": "ca", "value": -5}, {"type": "skillBonus", "target": "Reflexos", "value": -5}, {"type": "setMoveZero"}]},
    {"name": "Amedrontado", "desc": "Sofre -5 em testes de perícia e não pode se aproximar da fonte de medo.", "effects": [{"type": "allSkills", "value": -5}]},
    {"name": "Atordoado", "desc": "Desprevenido (-5 CA e Reflexos) e incapacitado.", "effects": [{"type": "derived", "target": "ca", "value": -5}, {"type": "skillBonus", "target": "Reflexos", "value": -5}]},
    {"name": "Caído", "desc": "-5 em ataques corpo-a-corpo, -5 CA corpo-a-corpo (+5 à distância), movimento 4,5m.", "effects": []},
    {"name": "Cego", "desc": "Desprevenido (-5 CA/Reflexos) e lento, -5 em perícias de FOR/DES.", "effects": [{"type": "derived", "target": "ca", "value": -5}, {"type": "skillBonus", "target": "Reflexos", "value": -5}]},
    {"name": "Condenado", "desc": "Custo em energia/vigor de todas as habilidades aumentado em +1.", "effects": [{"type": "derived", "target": "extraSkillCost", "value": 1}]},
    {"name": "Desorientado", "desc": "Incapaz de utilizar reações.", "effects": []},
    {"name": "Desprevenido", "desc": "Sofre -5 na CA e em Reflexos.", "effects": [{"type": "derived", "target": "ca", "value": -5}, {"type": "skillBonus", "target": "Reflexos", "value": -5}]},
    {"name": "Enjoado", "desc": "Só pode realizar ação comum ou se movimentar por rodada.", "effects": []},
    {"name": "Enredado", "desc": "Deslocamento reduzido à metade, -2 na CA e em rolagens de ataque.", "effects": [{"type": "derived", "target": "ca", "value": -2}]},
    {"name": "Envenenado", "desc": "Sofre -4 em ataques e testes de habilidade.", "effects": [{"type": "allSkills", "value": -4}]},
    {"name": "Exposto", "desc": "Ataques contra a criatura recebem +4 e dano extra igual ao nível do atacante.", "effects": []},
    {"name": "Fragilizado", "desc": "Incapaz de receber resistência a dano de qualquer fonte.", "effects": []},
    {"name": "Imóvel", "desc": "Movimento se torna 0.", "effects": [{"type": "setMoveZero"}]},
    {"name": "Incapacitado", "desc": "Não pode realizar ações ou reações; perde concentração.", "effects": []},
    {"name": "Inconsciente", "desc": "Imóvel, incapacitado, caído, falha automática em TR e -10 CA.", "effects": [{"type": "derived", "target": "ca", "value": -10}, {"type": "setMoveZero"}]},
    {"name": "Invisível", "desc": "+10 em Furtividade; alvos ficam desprevenidos.", "effects": [{"type": "skillBonus", "target": "Furtividade", "value": 10}]},
    {"name": "Lento", "desc": "Movimento reduzido à metade; sem Disparar.", "effects": [{"type": "halveMove"}]},
    {"name": "Paralisado", "desc": "Imóvel, incapacitado, -10 CA; ataques recebidos são críticos.", "effects": [{"type": "derived", "target": "ca", "value": -10}, {"type": "setMoveZero"}]},
    {"name": "Sangramento", "desc": "TR de Fortitude no início do turno para evitar dano/encerrar.", "effects": []},
    {"name": "Surdo", "desc": "Falha em testes de audição e -5 em Iniciativa.", "effects": [{"type": "derived", "target": "iniciativa", "value": -5}]}
]

# 7. CARACTERÍSTICAS DE ANATOMIA (Feto Amaldiçoado Híbrido, pp. 37-38)
ANATOMIES = [
    {"name": "Alma Maldita", "desc": "Ao sofrer dano na alma, atacante faz TR Vontade (CD 12 + Maestria + ½Nív + CON) ou dano é anulado (2x/dia; 3 nív 6, 4 nív 12, 5 nív 18).", "effects": []},
    {"name": "Anatomia Incompreensível", "desc": "25% de chance (1 em 1d4) de ignorar dano extra de crítico ou furtivo (50% no nív 10).", "effects": []},
    {"name": "Arma Natural", "desc": "Arma natural FOR ou DES causando 1d6 (1d8 nív 6, 1d10 nív 12, 2d6 nív 18) cortante, impacto ou perfurante.", "effects": [{"type": "armaNatural"}]},
    {"name": "Capacidade de Voo", "desc": "Ação livre, 1 PE: 9m de movimento de voo por 1 rodada.", "effects": []},
    {"name": "Carapaça Mutante", "desc": "RD contra danos físicos igual ao Bônus de Maestria; no nível 10 imunidade a 1 dano físico.", "effects": [{"type": "rdFisicaMaestria"}, {"type": "carapacaLv10Immunity"}]},
    {"name": "Corpo Especializado", "desc": "Escolha 1 perícia: +2 nela (+1 nos níveis 10 e 20).", "choiceType": "skill", "effects": [{"type": "skillBonusLevel10_20", "target": "$choice", "base": 2}]},
    {"name": "Desenvolvimento Exagerado", "desc": "Conta como 1 categoria de tamanho acima e +1 PV máximo por nível.", "effects": [{"type": "pvPerLevel", "value": 1}]},
    {"name": "Devorador de Energia", "desc": "Ao passar em TR contra técnica/aptidão, ganha 1 PE temp (máx = Maestria/cena).", "effects": []},
    {"name": "Instinto Sanguinário", "desc": "+Maestria na Iniciativa; em combate +Maestria em Atenção e +1,5m movimento.", "effects": [{"type": "addMaestriaDerived", "target": "iniciativa"}, {"type": "addMaestriaDerived", "target": "atencao"}, {"type": "derived", "target": "movimento", "value": 1.5}]},
    {"name": "Membros Extras (Braços)", "desc": "+2 em Atletismo, Acrobacia e Prestidigitação; pode usar arma 2 mãos + escudo.", "effects": [{"type": "skillBonus", "target": "Atletismo", "value": 2}, {"type": "skillBonus", "target": "Acrobacia", "value": 2}, {"type": "skillBonus", "target": "Prestidigitação", "value": 2}]},
    {"name": "Membros Extras (Pernas)", "desc": "+3m de movimento e ignora terreno difícil.", "effects": [{"type": "derived", "target": "movimento", "value": 3}]},
    {"name": "Olhos Sombrios", "desc": "Ignora escuridão; Maestria em Percepção +2 (+1 a cada 4 níveis).", "effects": [{"type": "skillGrantMaestria", "target": "Percepção"}, {"type": "skillBonusScale4", "target": "Percepção", "base": 2}]},
    {"name": "Presença Nefasta", "desc": "Inimigos que o veem pela 1ª vez fazem TR Vontade (CD 12 + Maestria + ½Nív + Atrib. Técnica) ou ficam amedrontados por 3 rodadas.", "effects": []},
    {"name": "Sangue Tóxico", "desc": "Ao sofrer ataque corpo-a-corpo, atacante recebe dano venenoso = CON (2×CON no nív 10).", "effects": []},
]

# 8. DÁDIVAS DO CÉU (Restringido, pp. 135-136)
DADIVAS = [
    {"name": "Agilidade Exímia", "desc": "+1d4 em testes de perícia ou TR usando Destreza, +3m movimento e ignora terreno difícil.", "effects": [{"type": "derived", "target": "movimento", "value": 3}]},
    {"name": "Físico Robusto", "desc": "RD contra todo dano igual a ½ nível de personagem e +1d4 em testes/TR de Constituição.", "effects": [{"type": "addHalfLevelDerived", "target": "rd"}]},
    {"name": "Força Devastadora", "desc": "+1 dado de dano em críticos e +1d4 em perícias usando Força.", "effects": [{"type": "critExtraDice", "value": 1}]},
    {"name": "Indulgente a Feitiçaria", "desc": "RD 6 e +1 TR Vontade contra técnicas (nív 10: RD 10; nív 15: RD 12 e +2 em Vontade, Fortitude e Reflexos).", "effects": [{"type": "indulgenteFeiticaria"}]},
    {"name": "Mente Afiada", "desc": "Maestria em 3 perícias adicionais, Especialista em 1 perícia e +1d4 em testes/TR de Inteligência.", "choiceType": "fourSkills", "choiceLabel": "3 Perícias (Maestria) + 1 Perícia (Especialista)", "effects": [{"type": "skillGrantMaestria", "target": "$choice1"}, {"type": "skillGrantMaestria", "target": "$choice2"}, {"type": "skillGrantMaestria", "target": "$choice3"}, {"type": "skillGrantEspecialista", "target": "$choice4"}]},
    {"name": "Percepção Aguçada", "desc": "+⌊Nível/2⌋ na Atenção, +3 em Percepção e +1d4 em testes/TR de Sabedoria.", "effects": [{"type": "addHalfLevelDerived", "target": "atencao"}, {"type": "skillBonus", "target": "Percepção", "value": 3}]},
    {"name": "Reposição Sanguinária", "desc": "Ao morrer um inimigo ferido por você, recupera 3 Pontos de Vigor (máx valor inicial do combate).", "effects": []},
    {"name": "Semblante Cativante", "desc": "Rolagens de Carisma abaixo de 9 no dado viram 10; Especialista em 1 perícia de CAR; +1d4 em perícias de Carisma.", "choiceType": "choiceList", "choiceLabel": "Perícia de CAR (Especialista)", "choices": ["Persuasão", "Enganação", "Intimidação", "Performance"], "effects": [{"type": "skillGrantEspecialista", "target": "$choice"}]},
    {"name": "Vigor Infindável", "desc": "A cada 2 níveis, +1 ponto de vigor máximo adicional e +2 PV máximos adicionais.", "effects": [{"type": "per2LevelsDerived", "target": "vigorBonus", "value": 1}, {"type": "per2LevelsDerived", "target": "pvMax", "value": 2}]},
]

# 9. KITS DE FERRAMENTAS (pp. 164-167)
KITS = [
    {
        "name": "Ferramentas de Alfaiate",
        "skill": "Ofício (Alfaiate)",
        "oficio": "Ofício (Alfaiate)",
        "craftCds": [15, 25, 35, 50],
        "craftType": "Acessório",
        "buffKind": "craft",
        "desc": "Cria Acessórios especiais em interlúdios (CD 15/25/35/50 por custo 1–4; máx 1/interlúdio até nív 9, 2 a partir do nív 10). Limite de custo por nível: 1–5 (C1), 6–10 (C1–2), 11–15 (C1–3), 16–20 (C1–4)."
    },
    {
        "name": "Ferramentas de Alquimia",
        "skill": "Ofício (Alquimia)",
        "oficio": "Ofício (Alquimia)",
        "craftCds": [15, 20, 25, 35],
        "craftType": "Mistura/Veneno",
        "buffKind": "craft",
        "desc": "Cria Misturas e venenos em interlúdios (CD 15/20/25/35 por custo 1–4; sem limite de quantidade). Limite de custo por nível: 1–5 (C1), 6–10 (C1–2), 11–15 (C1–3), 16–20 (C1–4)."
    },
    {
        "name": "Ferramentas de Armeiro",
        "skill": "Ofício (Armeiro)",
        "oficio": "Ofício (Armeiro)",
        "craftCds": None,
        "craftType": "Melhoria Descanso",
        "buffKind": "armeiro",
        "desc": "Em descanso curto melhora equipamentos = Maestria (2× no descanso longo): arma recebe +Maestria do armeiro no dano; escudo recebe +Maestria do armeiro na CA (dura até o próximo descanso)."
    },
    {
        "name": "Ferramentas de Canalizador",
        "skill": "Ofício (Canalizador)",
        "oficio": "Ofício (Canalizador)",
        "craftCds": [15, 20, 25, 35],
        "craftType": "Item Espiritual",
        "buffKind": "craft",
        "desc": "Cria itens Espirituais em interlúdios (CD 15/20/25/35 por custo 1–4; sem limite de quantidade). Limite de custo por nível: 1–5 (C1), 6–10 (C1–2), 11–15 (C1–3), 16–20 (C1–4)."
    },
    {
        "name": "Ferramentas de Cozinheiro",
        "skill": "Ofício (Cozinheiro)",
        "oficio": "Ofício (Cozinheiro)",
        "craftCds": None,
        "craftType": "Refeição Especial",
        "buffKind": "cozinheiro",
        "desc": "Prepara refeições em descanso (⌊Maestria/2⌋ props no curto; Maestria no longo): Cativante (+5×M Alma temp), Energética (+2×M PE temp), Leve (+1,5m×⌊M/2⌋ Mov), Nutritiva (2d3 em 2×M TRs), Picante (+⌊M/2⌋ acerto), Reforçada (+M CA), Refrescante (M vantagens em perícia), Revigorante (+5×M PV temp)."
    },
    {
        "name": "Ferramentas de Entalhador",
        "skill": "Ofício (Entalhador)",
        "oficio": "Ofício (Entalhador)",
        "craftCds": [15, 20, 25, 35],
        "craftType": "Talismã",
        "buffKind": "craft",
        "desc": "Cria Talismãs em interlúdios (CD 15/20/25/35 por custo 1–4; sem limite de quantidade). Limite de custo por nível: 1–5 (C1), 6–10 (C1–2), 11–15 (C1–3), 16–20 (C1–4)."
    },
    {
        "name": "Ferramentas de Ferreiro",
        "skill": "Ofício (Ferreiro)",
        "oficio": "Ofício (Ferreiro)",
        "craftCds": [15, 20, 25, 30],
        "craftType": "Arma/Escudo/Ferramenta",
        "buffKind": "craft",
        "desc": "Cria armas e escudos comuns (CD 15/20/25/30 por custo 1–4) e, com Feitiçaria, forja/aprimora ferramentas amaldiçoadas (4º Grau CD 15, 3º CD 20, 2º CD 25, 1º CD 30, Especial CD 40)."
    },
    {
        "name": "Ferramentas de Médico",
        "skill": "Ofício (Médico)",
        "oficio": "Ofício (Médico)",
        "craftCds": [15, 25, 25, 35],
        "craftType": "Medicina/Antídoto",
        "buffKind": "craft",
        "desc": "Cria Medicinas e antídotos em interlúdios (CD 15/25/25/35 por custo 1–4; sem limite de quantidade). Limite de custo por nível: 1–5 (C1), 6–10 (C1–2), 11–15 (C1–3), 16–20 (C1–4)."
    },
]

# 10. ENCICLOPÉDIA AMALDIÇOADA + LIVRO BÁSICO v2.0 (Técnicas, Grau Especial, Aptidões, Invocações)
import pymupdf

ENC_PDF = SCRATCH / "enciclopedia.pdf"
enc_doc = pymupdf.open(str(ENC_PDF))
enc_toc = enc_doc.get_toc()
enc_pages = [""] + [p.get_text("text") for p in enc_doc]

def clean_enc_line(s):
    s = s.strip()
    if not s or s == "Um sistema por Setsugiri." or re.fullmatch(r"\d+", s):
        return ""
    return s

def clean_enc_text(t):
    lines = [clean_enc_line(l) for l in t.splitlines()]
    text = " ".join(l for l in lines if l)
    return re.sub(r"\s+", " ", text).strip()

def title_pt(s):
    small = {"de", "da", "do", "das", "dos", "e", "em", "a", "o", "as", "os", "no", "na", "para", "com", "por"}
    s = re.sub(r"\s+", " ", s).strip()
    if not s.isupper():
        return s
    parts = s.split(" ")
    out = []
    for i, w in enumerate(parts):
        wl = w.lower()
        if i > 0 and wl in small:
            out.append(wl)
        elif ":" in w and len(w) > 1:
            out.append(":".join(p.capitalize() for p in w.split(":")))
        elif "-" in w:
            out.append("-".join(p.capitalize() for p in w.split("-")))
        else:
            out.append(w.capitalize())
    return " ".join(out)

TECH_KEY_DEFAULTS = {
    "Ilimitado": ("int", "Feitiçaria"),
    "Dez Sombras": ("sab", "Feitiçaria"),
    "Manipulação Sanguínea (Kamo)": ("con", "Feitiçaria"),
    "Manipulação Sanguínea (Choso)": ("con", "Feitiçaria"),
    "Fala Amaldiçoada": ("car", "Feitiçaria"),
    "Projeção": ("des", "Acrobacia"),
    "Proporções": ("for", "Luta"),
    "Cólera das Estrelas": ("for", "Luta"),
    "Boneco de Palha": ("int", "Feitiçaria"),
    "Boogie Woogie": ("for", "Luta"),
    "Criatura Mística Âmbar": ("des", "Luta"),
    "Santuário": ("for", "Feitiçaria"),
    "Sentença Mortal": ("int", "Feitiçaria"),
    "Trem do Puro Amor": ("car", "Luta"),
    "Love Redenzvous": ("car", "Feitiçaria"),
    "Milagres": ("sab", "Feitiçaria"),
    "Manipulação de Pássaros Negros": ("sab", "Feitiçaria"),
    "Manipulação de Maldições": ("car", "Feitiçaria"),
    "Manipulação de Fantoches": ("int", "Feitiçaria"),
    "Nulificação de Técnicas": ("sab", "Feitiçaria"),
}

SKILL_HEAD_RE = re.compile(
    r"^(.+?)\s{2,}((?:Habilidade\s+(?:de\s+Técnica|Passiva)|Fenômeno|Técnica\s+Marcial(?:\s+Passiva)?|Liberação\s+Máxima|Técnica\s+Máxima|Reversão|Extensão).*)$",
    re.I,
)
DOMAIN_HEAD_RE = re.compile(r"^EXPANSÃO DE DOMÍNIO\s*:\s*(.+)$", re.I)
INV_HEAD_RE = re.compile(r"^Invocação\s*:\s*(.+)$", re.I)
SECTION_BREAK_RE = re.compile(
    r"^(?:HABILIDADES\s+(?:DE\s+TÉCNICA|PASSIVAS|ADICIONAIS)|TÉCNICAS\s+MARCIAIS|INDICADORES\s+DE\s+EFEITOS|LISTA\s+DE\s+INVOCAÇÕES|CONSIDERAÇÕES|VERSÕES\s+DA\s+RIKA|SEIS\s+OLHOS|ESTADO\s+DE\s+JACKPOT)",
    re.I,
)

def parse_skill_dmg(desc):
    # Pick first real damage/heal dice formula (ignore d20 expectativa/testes)
    for m in re.finditer(r"(?:causa(?:ndo)?|recebendo|sofre(?:ndo)?|cura(?:ndo)?|recupera(?:ndo)?|dano\s+(?:de\s+|igual\s+a\s+)?|com\s+)\s*(\d+d(?:4|6|8|10|12)(?:\s*\+\s*\d+)?)", desc, re.I):
        return re.sub(r"\s+", "", m.group(1))
    m2 = re.search(r"\b(\d+d(?:4|6|8|10|12)(?:\s*\+\s*\d+)?)\s*(?:de\s+dano|pontos?\s+de\s+vida|de\s+cura)", desc, re.I)
    if m2:
        return re.sub(r"\s+", "", m2.group(1))
    return ""

def parse_skill_block(name, badge, block_lines, category):
    lv_m = re.search(r"N[íi]vel\s*(\d)", badge, re.I)
    is_maxima = bool(re.search(r"M[áa]xima", badge, re.I)) and not lv_m
    level = 5 if is_maxima else (int(lv_m.group(1)) if lv_m else 1)
    is_passiva = bool(re.search(r"Passiva", badge, re.I))
    is_marcial = bool(re.search(r"Marcial", badge, re.I))

    action = "Passiva" if is_passiva else "Comum"
    rng = "Pessoal" if is_passiva else "-"
    area = "-"
    cost_override = None
    body_lines = []

    for ln in block_lines:
        if re.match(r"^Conjura[çc][ãa]o\s*:", ln, re.I):
            action = re.sub(r"^Conjura[çc][ãa]o\s*:\s*", "", ln, flags=re.I).strip()
        elif re.match(r"^Alcance\s*:", ln, re.I):
            rng = re.sub(r"^Alcance\s*:\s*", "", ln, flags=re.I).strip()
        elif re.match(r"^[ÁA]rea\s*:", ln, re.I):
            area = re.sub(r"^[ÁA]rea\s*:\s*", "", ln, flags=re.I).strip()
        elif re.match(r"^Alvo\s*:", ln, re.I):
            if area == "-":
                area = re.sub(r"^Alvo\s*:\s*", "", ln, flags=re.I).strip()
        elif re.match(r"^Dura[çc][ãa]o\s*:", ln, re.I):
            continue
        elif re.match(r"^Custo\s*:", ln, re.I):
            cm = re.search(r"(\d+)", ln)
            if cm:
                cost_override = int(cm.group(1))
        else:
            body_lines.append(ln)

    desc = re.sub(r"\s+", " ", " ".join(body_lines)).strip()
    prereq = ""
    pm = re.search(r"\[(Requer[^\]]+|Pr[ée]-Requisitos?:\s*[^\]]+)\]", desc, re.I)
    if pm:
        prereq = pm.group(1).strip()

    dmg = parse_skill_dmg(desc)
    if is_maxima:
        stype = "Técnica Máxima"
    elif is_passiva:
        stype = "Passiva"
    elif is_marcial:
        stype = "Técnica Marcial"
    elif dmg:
        stype = "Dano"
    else:
        stype = "Auxiliar"

    return {
        "name": title_pt(name),
        "category": category,
        "level": level,
        "type": stype,
        "action": action,
        "range": rng,
        "area": area,
        "dmg": dmg,
        "costOverride": cost_override,
        "prereq": prereq,
        "desc": desc,
        "effects": [],
    }

def parse_invocation_block(raw_header, lines, source_tech):
    # Extract name & grade from header like "Invocação: Elefante Máximo [3° Grau]" or "Rika [Custo 5PE]"
    clean_h = re.sub(r"^Invoca[çc][ãa]o\s*:\s*", "", raw_header, flags=re.I).strip()
    name = re.sub(r"\s*\[.*$", "", clean_h).strip()
    grade_m = re.search(r"(\d)[°º]\s*Grau|Grau\s+Especial", raw_header, re.I)
    if grade_m:
        grade = "Grau Especial" if "especial" in grade_m.group(0).lower() else f"{grade_m.group(1)}º Grau"
    else:
        grade = "4º Grau"

    full_text = "\n".join(lines)
    cost_m = re.search(r"Custo\s*(\d+)\s*PE", raw_header + "\n" + "\n".join(lines[:4]), re.I)
    cost = int(cost_m.group(1)) if cost_m else 2
    if "Rika" in name:
        name = f"Rika (Custo {cost} PE)"
        if cost >= 12:
            grade = "Grau Especial"
        elif cost >= 10:
            grade = "1º Grau"
        elif cost >= 8:
            grade = "2º Grau"
        elif cost >= 5:
            grade = "3º Grau"
        else:
            grade = "4º Grau"

    # Stats
    attrs = {"for": 8, "des": 8, "con": 8, "int": 8, "sab": 8, "car": 8}
    attr_m = re.search(
        r"For[çc]a\s*(\d+)\s*Destreza\s*(\d+)\s*Constitui[çc][ãa]o\s*(\d+)\s*Intelig[êe]ncia\s*(\d+)\s*Sabedoria\s*(\d+)\s*Carisma\s*(\d+)",
        full_text,
        re.I,
    )
    if attr_m:
        for i, k in enumerate(["for", "des", "con", "int", "sab", "car"]):
            attrs[k] = int(attr_m.group(i + 1))

    # Split into Ações, Características, Perícias
    actions_list = []
    features_list = []
    skills = []
    mode = None
    cur_bullet = None

    def flush_bullet():
        nonlocal cur_bullet
        if not cur_bullet or not mode:
            cur_bullet = None
            return
        text = re.sub(r"\s+", " ", " ".join(cur_bullet)).strip()
        cur_bullet = None
        if mode == "skills":
            valid_sk = {
                "Acrobacia", "Atletismo", "Astúcia", "Enganação", "Feitiçaria", "Fortitude",
                "Furtividade", "História", "Integridade", "Intimidação", "Intuição",
                "Investigação", "Luta", "Medicina", "Ocultismo", "Percepção", "Performance",
                "Persuasão", "Pontaria", "Prestidigitação", "Reflexos", "Religião", "Tecnologia", "Vontade",
            }
            for sm in re.finditer(r"([A-Za-zÀ-ú]+(?:\s+[A-Za-zÀ-ú]+)?)\s*\+\d+", text):
                skn = sm.group(1).strip()
                if skn == "Reflexo":
                    skn = "Reflexos"
                if skn in valid_sk and skn not in skills:
                    skills.append(skn)
            return
        bm = re.match(r"^([^\.\[]+?)(?:\s*\[([^\]]+)\])?\.\s*(.+)$", text)
        if not bm:
            return
        bname = bm.group(1).strip()
        btag = (bm.group(2) or "").strip()
        bdesc = bm.group(3).strip()
        if mode == "actions":
            dmg_m = re.search(r"(?:causa|recebendo|sofre(?:ndo)?|curando[^.\n]{0,55}?em|recuperando|em)\s*(\d+d(?:4|6|8|10|12)(?:\s*\+\s*\d+)?)", bdesc, re.I)
            hit_m = re.search(r"\+(\d+)\s+para\s+acertar", bdesc, re.I)
            rng_m = re.search(r"Alcance\s*(?:de\s*)?([\d,]+\s*metros?)", bdesc, re.I)
            dmg_raw = re.sub(r"\s+", "", dmg_m.group(1)) if dmg_m else ""
            base_dice = dmg_raw.split("+")[0] if dmg_raw else ""
            type_m = re.search(r"de dano\s+(?:de\s+)?([a-zà-ú]+)", bdesc, re.I)
            is_heal = bool(re.search(r"cur[ae]|curando|recuperando|pontos de vida|energia reversa", f"{bname} {bdesc}", re.I)) and not re.search(r"de dano", bdesc, re.I)
            dtype = "Cura" if is_heal else (type_m.group(1).capitalize() if type_m else "Impacto")
            save_m = re.search(r"teste de resist[êe]ncia de\s+(Fortitude|Reflexos|Vontade|Ast[úu]cia)", bdesc, re.I)
            save_attr = save_m.group(1).capitalize() if save_m else ""
            if save_attr == "Astucia":
                save_attr = "Astúcia"
            is_area = bool(re.search(r"toda criatura|cada criatura|todas as criaturas|em [áa]rea|em linha|cone", bdesc, re.I))
            best_attr = "car" if is_heal else ("for" if attrs["for"] >= attrs["des"] else "des")
            if is_heal and base_dice:
                scale_profile = "healArea" if is_area else "healSingle"
            elif save_m and base_dice:
                scale_profile = "trArea" if is_area else "trSingle"
            elif hit_m and base_dice:
                scale_profile = "atkArea" if is_area else "atkSingle"
            else:
                scale_profile = ""
            actions_list.append({
                "name": bname,
                "actionType": btag or "Complexa",
                "range": rng_m.group(1) if rng_m else "1,5m",
                "dmg": base_dice,
                "dmgType": dtype,
                "attr": best_attr,
                "skill": "Luta" if hit_m else "",
                "saveAttr": save_attr,
                "scaleProfile": scale_profile,
                "desc": bdesc,
                "effects": [],
                "active": True,
                "isCustom": False,
                "manualDmgOverride": "",
            })
        elif mode == "features":
            features_list.append({
                "name": bname,
                "desc": bdesc,
                "effects": [],
                "active": True,
                "isCustom": False,
            })

    for ln in lines:
        if re.match(r"^A[çc][õo]es\s*:?\s*$", ln, re.I):
            flush_bullet(); mode = "actions"; continue
        if re.match(r"^Caracter[íi]sticas\s*:?\s*$", ln, re.I):
            flush_bullet(); mode = "features"; continue
        if re.match(r"^Per[íi]cias\s*:?\s*$", ln, re.I):
            flush_bullet(); mode = "skills"; continue
        if ln.startswith("•"):
            flush_bullet()
            cur_bullet = [ln.lstrip("•").strip()]
        elif mode == "skills":
            if re.search(r"\+\d+", ln):
                cur_bullet = (cur_bullet or []) + [ln]
            else:
                flush_bullet(); mode = None
        elif cur_bullet is not None:
            # Stop trailing lore paragraph on pages like Totalidade/Agito/Rika
            if mode == "features" and not re.search(r"^(?:A|O|Os|As|Um|Uma|Sempre|Enquanto|Caso|No|Na|Todo|Toda|Quando|Para|Ao|Cada|Em|Este|Esta|Ele|Ela|\d)", ln) and len(cur_bullet) > 1 and ln.endswith("."):
                cur_bullet.append(ln)
            else:
                cur_bullet.append(ln)
    flush_bullet()

    ca_attr = "con" if any("Defesa Alternativa (Constituição)" in f["name"] for f in features_list) else "des"
    mov_attr = "for" if any("Movimento Alternativo (Força)" in f["name"] for f in features_list) else "des"

    # Extract grade bonus diff (e.g. Rika's extra cost / Mahoraga's Robustez)
    pv_ref_m = re.search(r"Pontos de Vida\s*:\s*(\d+)", full_text, re.I)
    pv_ref = int(pv_ref_m.group(1)) if pv_ref_m else None
    g_map = {
        "4º Grau": (5, 2, 2), "3º Grau": (10, 3, 4),
        "2º Grau": (15, 4, 6), "1º Grau": (20, 5, 8), "Grau Especial": (30, 6, 12),
    }
    gb, gm, gcost = g_map.get(grade, (5, 2, 2))
    raw_pv = max(5, int(round((gb + attrs["con"] * gm) / 5.0) * 5))
    pv_bonus = (pv_ref - raw_pv) if pv_ref else 0
    # Avoid double-counting Robustez if Robustez feature is present and parsed in computeShikigami
    has_rob = any(re.search(r"robustez", f["name"], re.I) for f in features_list)
    if has_rob:
        pv_bonus = 0

    return {
        "name": name,
        "source": source_tech,
        "kind": "Shikigami",
        "grade": grade,
        "cost": cost,
        "extraCost": max(0, cost - gcost),
        "attrs": attrs,
        "skills": skills,
        "caAttr": ca_attr,
        "movAttr": mov_attr,
        "pvBonus": pv_bonus,
        "caBonus": 0,
        "movBonus": 0,
        "rdBonus": 0,
        "actionsList": actions_list,
        "featuresList": features_list,
    }

# Parse all 26 Galeria de Técnicas da Obra (pp. 10-204)
tech_toc = [t for t in enc_toc if t[0] == 2 and 10 <= t[2] <= 204]
techniques = []
tech_skills = []
shikigami_presets = []

for i, (_, toc_name, start_p) in enumerate(tech_toc):
    end_p = (tech_toc[i + 1][2] - 1) if i + 1 < len(tech_toc) else 204
    raw_lines = []
    for p in range(start_p, end_p + 1):
        for ln in enc_pages[p].splitlines():
            cl = clean_enc_line(ln)
            if cl:
                raw_lines.append(cl)

    # First line is usually "TITLE – USER"
    subtitle = ""
    if raw_lines:
        hm = re.search(r"[–—-]\s*(.+)$", raw_lines[0])
        if hm:
            subtitle = hm.group(1).strip().title() if hm.group(1).isupper() else hm.group(1).strip()

    # Extract Funcionamento Básico, skills, domains, invocations
    basic_lines = []
    in_basic = False
    cur_skill = None
    cur_domain = None
    cur_inv = None
    t_skills = []
    t_domains = []
    t_inv_names = []

    def flush_all():
        global cur_skill, cur_domain, cur_inv, in_basic
        if cur_skill:
            sk = parse_skill_block(cur_skill[0], cur_skill[1], cur_skill[2], toc_name)
            t_skills.append(sk)
            tech_skills.append(sk)
            cur_skill = None
        if cur_domain:
            dtext = re.sub(r"\s+", " ", " ".join(cur_domain[1])).strip()
            t_domains.append({"name": title_pt(cur_domain[0]), "desc": dtext})
            cur_domain = None
        if cur_inv:
            inv = parse_invocation_block(cur_inv[0], cur_inv[1], toc_name)
            shikigami_presets.append(inv)
            t_inv_names.append(inv["name"])
            cur_inv = None

    for ln in raw_lines:
        # Check Invocation header
        im = INV_HEAD_RE.match(ln)
        if im:
            flush_all(); in_basic = False
            cur_inv = (ln, [])
            continue
        # Check Domain header
        dm = DOMAIN_HEAD_RE.match(ln)
        if dm:
            flush_all(); in_basic = False
            cur_domain = (dm.group(1).strip(), [])
            continue
        # Check Skill header
        sm = SKILL_HEAD_RE.match(ln)
        if sm and len(sm.group(1).strip()) <= 60:
            flush_all(); in_basic = False
            cur_skill = (sm.group(1).strip(), sm.group(2).strip(), [])
            continue
        # Check Funcionamento Básico
        if re.match(r"^FUNCIONAMENTO B[ÁA]SICO\s*$", ln, re.I):
            flush_all(); in_basic = True
            continue
        # Section dividers flush current item
        if SECTION_BREAK_RE.match(ln):
            flush_all(); in_basic = False
            continue

        if cur_skill is not None:
            cur_skill[2].append(ln)
        elif cur_domain is not None:
            cur_domain[1].append(ln)
        elif cur_inv is not None:
            cur_inv[1].append(ln)
        elif in_basic:
            basic_lines.append(ln)

    flush_all()
    key_attr, key_skill = TECH_KEY_DEFAULTS.get(toc_name, ("int", "Feitiçaria"))
    dom_name = t_domains[0]["name"] if t_domains else ""
    dom_desc = "\n\n".join(f"{d['name']}: {d['desc']}" for d in t_domains)
    dom_type = "Completa"
    dom_cost_override = None
    dom_presets = {}
    if dom_name:
        dd_low = dom_desc.lower()
        if "[incompleta]" in dd_low:
            dom_type = "Incompleta"
        elif "[sem barreiras]" in dd_low:
            dom_type = "Sem Barreiras"
        elif "não-letal" in dd_low or "nao-letal" in dd_low or toc_name in ("Sentença Mortal", "Trem do Puro Amor"):
            dom_type = "Completa"
        elif "letal" in dd_low or "acerto garantido" in dd_low:
            dom_type = "Completa (Acerto Garantido)"
        if toc_name in ("Sentença Mortal", "Trem do Puro Amor"):
            dom_cost_override = 10
        if dom_name == "Caixão da Montanha de Ferro":
            dom_presets = {"ampDmg": True, "ampIgnoreRD": True, "envDmg": True}
        elif dom_name == "Santuário Malevolente":
            dom_presets = {"ampIgnoreRD": True}

    basic_desc = re.sub(r"\s+", " ", " ".join(basic_lines)).strip()
    if not basic_desc:
        basic_desc = f"Técnica canônica ({toc_name}) extraída da Enciclopédia Amaldiçoada."

    # Enrich techniques with missing core/passive/activation entries from Enciclopédia Amaldiçoada
    if toc_name == "Ilimitado":
        seis_olhos_text = (
            " Seis Olhos (Enciclopédia pp. 85–86): traço ocular passivo do Clã Gojo. "
            "Vendado: imune a Cego/Desprevenido, ignora escuridão, +½ Nível de Personagem em Feitiçaria e Percepção, "
            "reduz gastos de PE em ⌊Apt. Energia/2⌋ (mín. 1), ação bônus Ler Técnica e +1 nível de aptidão nos níveis 1, 5 e 15. "
            "Descoberto: +Nível de Personagem em Feitiçaria e Percepção, reduz gastos de PE em Apt. Energia, Ler Técnica ação livre, "
            "1 fadiga/rodada (4 fadiga = 1 exaustão)."
        )
        basic_desc = (basic_desc + seis_olhos_text).strip()
        il_extra = [
            {
                "name": "Infinito (Estado Neutro)", "category": "Ilimitado", "level": 0, "type": "Passiva",
                "action": "Passiva", "range": "Pessoal", "area": "-", "dmg": "", "costOverride": 0, "prereq": "",
                "desc": "Proteção constante do Ilimitado (Enciclopédia p. 87): +2 na CA e +2 de RD contra todos os tipos (exceto alma). Nos níveis de personagem 5, 9, 13 e 17 aumenta em +2 (+4, +6, +8, +10). Também anula completamente ataques = Maestria/descanso e de ameaças com ND ≤ ½ nível.",
                "effects": [{"type": "infinitoScale"}],
            },
            {
                "name": "Seis Olhos (Vendado)", "category": "Ilimitado", "level": 0, "type": "Passiva",
                "action": "Passiva", "range": "Pessoal", "area": "-", "dmg": "", "costOverride": 0, "prereq": "Clã Gojo",
                "desc": "Benefícios constantes dos Seis Olhos com venda/óculos (Enciclopédia p. 85): imune a Cego e Desprevenido, ignora escuridão, +½ nível de personagem em Feitiçaria e Percepção, reduz custo de PE em ⌊Apt. Energia/2⌋ (mín. 1 PE), Ler Técnica como ação bônus e +1 nível de aptidão nos níveis 1, 5 e 15.",
                "effects": [
                    {"type": "skillAddHalfLevel", "target": "Feitiçaria"},
                    {"type": "skillAddHalfLevel", "target": "Percepção"},
                ],
            },
            {
                "name": "Seis Olhos (Descoberto)", "category": "Ilimitado", "level": 0, "type": "Auxiliar",
                "action": "Livre", "range": "Pessoal", "area": "-", "dmg": "", "costOverride": 0, "prereq": "Clã Gojo",
                "desc": "Ative ao remover a venda (Enciclopédia p. 86): soma nível de personagem inteiro em Feitiçaria e Percepção, reduz gasto de PE em Apt. Energia inteiro (mín. 1 PE) e Ler Técnica 1×/rodada como ação livre. Gera 1 ponto de fadiga/rodada em combate (4 fadiga = 1 nível de exaustão).",
                "effects": [
                    {"type": "skillAddLevel", "target": "Feitiçaria"},
                    {"type": "skillAddLevel", "target": "Percepção"},
                ],
            },
        ]
        t_skills.extend(il_extra)
        tech_skills.extend(il_extra)
    elif toc_name == "Cópia":
        copia_extra = [
            {
                "name": "Manifestar Rika", "category": "Cópia", "level": 0, "type": "Auxiliar",
                "action": "Ação Bônus", "range": "9m", "area": "-", "dmg": "", "costOverride": 0, "prereq": "",
                "desc": "Invoca a manifestação de Rika (Enciclopédia pp. 37, 40–43) pagando o custo em PE da versão correspondente ao seu Bônus de Maestria (2, 5, 8, 10 ou 12 PE). Importe a ficha pronta de Rika na aba Invocações.",
                "effects": [],
            },
            {
                "name": "Copiar Técnica", "category": "Cópia", "level": 0, "type": "Auxiliar",
                "action": "Ação Bônus / Reação", "range": "Pessoal", "area": "-", "dmg": "", "costOverride": 0, "prereq": "Rika invocada (após Mordida)",
                "desc": "Após Rika acertar um ataque de Mordida no alvo, copia 1 habilidade de técnica de nível acessível (ou Ação/Característica de inimigo). Mantém 1 habilidade copiada por vez, ou memoriza respeitando seu limite (Enciclopédia pp. 38–39).",
                "effects": [],
            },
            {
                "name": "Armazém Amaldiçoado (Rika)", "category": "Cópia", "level": 0, "type": "Passiva",
                "action": "Passiva", "range": "Pessoal", "area": "-", "dmg": "", "costOverride": 0, "prereq": "",
                "desc": "Rika armazena itens e ferramentas amaldiçoadas com limite de espaços igual ao modificador de Força dela. Retirar um item é uma ação bônus, mesmo sem Rika invocada (Enciclopédia p. 37).",
                "effects": [],
            },
            {
                "name": "Repor Energia (Rika)", "category": "Cópia", "level": 4, "type": "Auxiliar",
                "action": "Ação Comum", "range": "Toque", "area": "-", "dmg": "", "costOverride": 0, "prereq": "Maestria +5 / Rika ativa",
                "desc": "1× por descanso longo, Rika repõe a energia do portador recuperando PE igual a metade do nível de personagem (Maestria +5) ou ao nível inteiro de personagem (Maestria +6) (Enciclopédia pp. 42–43).",
                "effects": [],
            },
        ]
        t_skills.extend(copia_extra)
        tech_skills.extend(copia_extra)
    elif toc_name == "Criatura Mística Âmbar":
        cma_extra = [
            {
                "name": "Ativação de Técnica: Criatura Mística Âmbar", "category": "Criatura Mística Âmbar", "level": 1, "type": "Auxiliar",
                "action": "Ação Livre", "range": "Pessoal", "area": "-", "dmg": "", "costOverride": 0, "prereq": "",
                "desc": "Ativa fenômenos conhecidos da Criatura Mística Âmbar pagando a soma do custo em PE de todos os fenômenos escolhidos. Ao encerrar a ativação, recebe 1 nível de exaustão por fenômeno ativado (Enciclopédia p. 50).",
                "effects": [],
            },
        ]
        t_skills.extend(cma_extra)
        tech_skills.extend(cma_extra)
        for sk in t_skills:
            if sk["name"] == "Visão Raio-X":
                sk["effects"] = [
                    {"type": "skillBonus", "target": "Percepção", "value": 10},
                    {"type": "skillBonus", "target": "Reflexos", "value": 4},
                    {"type": "allHitBonus", "value": 4},
                ]
            elif sk["name"] == "Ativação Intracerebral":
                sk["effects"] = [
                    {"type": "attr", "target": "des", "value": 6, "raiseCap": True},
                ]
    elif toc_name == "Trem do Puro Amor":
        tpa_extra = [
            {
                "name": "Indicador: Efeitos Consecutivos", "category": "Trem do Puro Amor", "level": 1, "type": "Auxiliar",
                "action": "Ação Comum", "range": "12m", "area": "-", "dmg": "", "costOverride": 2, "prereq": "",
                "desc": "Manifesta um efeito consecutivo de pachinko. Dentro da expansão de domínio, role 1d20 para gerar expectativa (1–10 verde +1, 11–16 vermelho +2, 17–19 dourado +4, 20 arco-íris jackpot). 4 efeitos consecutivos seguidos garantem o jackpot no próximo evento (Enciclopédia pp. 201–203).",
                "effects": [],
            },
            {
                "name": "Evento Riichi (1d100 + Expectativa)", "category": "Trem do Puro Amor", "level": 0, "type": "Auxiliar",
                "action": "Ação Bônus", "range": "Domínio", "area": "-", "dmg": "", "costOverride": 0, "prereq": "Aposta Mortal Indolente ativa",
                "desc": "Role 1d100 (+5 por ponto de expectativa): 1–45 Bilhete Único (1 rerolagem), 46–70 Disputa por Assentos (2 rerolagens), 71–89 Emergência no Trem Expresso (3), 90+ Último Trem de Sexta-Feira (4). Ao final da rodada role 3d6: três números iguais ativam o Jackpot (Enciclopédia pp. 201–202).",
                "effects": [],
            },
            {
                "name": "Estado de Jackpot", "category": "Trem do Puro Amor", "level": 0, "type": "Passiva",
                "action": "Passiva", "range": "Pessoal", "area": "-", "dmg": "", "costOverride": 0, "prereq": "Jackpot obtido",
                "desc": "Dura 5 rodadas (Enciclopédia p. 204): seus PE voltam ao máximo no início de cada turno (e ao encerrar); concede Energia Reversa, Fluxo Constante (1×/turno sem reação) e Regeneração Aprimorada (+2 no máx. de ER gasta). Ao terminar, pode expandir o domínio novamente sem restrição.",
                "effects": [],
            },
        ]
        t_skills.extend(tpa_extra)
        tech_skills.extend(tpa_extra)
    elif toc_name == "Manipulação de Fantoches":
        rest_text = (
            " Restrição Congênita (Enciclopédia p. 107): FOR, DES e CON limitados a 4 (desvantagem em perícias físicas); "
            "INT e SAB +4 (limite natural 30); máximo de PE multiplicado por 1,5×."
        )
        basic_desc = (basic_desc + rest_text).strip()
        mf_extra = [
            {
                "name": "Restrição Congênita (Mechamaru)", "category": "Manipulação de Fantoches", "level": 0, "type": "Passiva",
                "action": "Passiva", "range": "Pessoal", "area": "-", "dmg": "", "costOverride": 0, "prereq": "",
                "desc": "Seus atributos físicos (FOR, DES, CON) ficam limitados a 4 (desvantagem em perícias físicas). INT e SAB aumentam em +4 (limite natural 30) e seu máximo de PE é multiplicado por 1,5× (Enciclopédia p. 107).",
                "effects": [
                    {"type": "attrMaxCap", "target": "for", "value": 4},
                    {"type": "attrMaxCap", "target": "des", "value": 4},
                    {"type": "attrMaxCap", "target": "con", "value": 4},
                    {"type": "attr", "target": "int", "value": 4, "capTarget": 30},
                    {"type": "attr", "target": "sab", "value": 4, "capTarget": 30},
                    {"type": "peMultiplier", "value": 1.5},
                    {"type": "physicalSkillsDisadvantage"},
                ],
            },
        ]
        t_skills.extend(mf_extra)
        tech_skills.extend(mf_extra)

    techniques.append({
        "name": toc_name,
        "source": f"Enciclopédia Amaldiçoada{f' — {subtitle}' if subtitle else ''} (pp. {start_p}–{end_p})",
        "keyAttr": key_attr,
        "skill": key_skill,
        "basicDesc": basic_desc,
        "domainName": dom_name,
        "domainType": dom_type,
        "domainCostOverride": dom_cost_override,
        "domainPresets": dom_presets,
        "domainDesc": dom_desc,
        "invocations": t_inv_names,
        "skills": t_skills,
    })

# Standalone Seis Olhos (Clã Gojo) — Enciclopédia pp. 85–86 & Livro Básico v2.0 p. 44
SEIS_OLHOS_SKILLS = [
    {
        "name": "Seis Olhos (Vendado)", "category": "Seis Olhos (Clã Gojo)", "level": 0, "type": "Passiva",
        "action": "Passiva", "range": "Pessoal", "area": "-", "dmg": "", "costOverride": 0, "prereq": "Clã Gojo",
        "desc": "Benefícios constantes dos Seis Olhos com venda/óculos (Enciclopédia p. 85): imune a Cego e Desprevenido, ignora escuridão, +½ nível de personagem em Feitiçaria e Percepção, reduz custo de PE em ⌊Apt. Energia/2⌋ (mín. 1 PE), Ler Técnica como ação bônus e +1 nível de aptidão nos níveis 1, 5 e 15.",
        "effects": [
            {"type": "skillAddHalfLevel", "target": "Feitiçaria"},
            {"type": "skillAddHalfLevel", "target": "Percepção"},
        ],
    },
    {
        "name": "Seis Olhos (Descoberto)", "category": "Seis Olhos (Clã Gojo)", "level": 0, "type": "Auxiliar",
        "action": "Livre", "range": "Pessoal", "area": "-", "dmg": "", "costOverride": 0, "prereq": "Clã Gojo",
        "desc": "Ative ao remover a venda (Enciclopédia p. 86): soma nível de personagem inteiro em Feitiçaria e Percepção, reduz gasto de PE em Apt. Energia inteiro (mín. 1 PE) e Ler Técnica 1×/rodada como ação livre. Gera 1 ponto de fadiga/rodada em combate (4 fadiga = 1 nível de exaustão).",
        "effects": [
            {"type": "skillAddLevel", "target": "Feitiçaria"},
            {"type": "skillAddLevel", "target": "Percepção"},
        ],
    },
    {
        "name": "Ler Técnica", "category": "Seis Olhos (Clã Gojo)", "level": 0, "type": "Auxiliar",
        "action": "Ação Bônus", "range": "Visão", "area": "Uma criatura", "dmg": "", "costOverride": 0, "prereq": "Seis Olhos",
        "desc": "Teste de Feitiçaria ou Percepção (CD 10 + ND ou nível da criatura). Em sucesso, revela o funcionamento básico, conceitos da técnica e propriedades da aura do alvo (Enciclopédia p. 86).",
        "effects": [],
    },
]
tech_skills.extend(SEIS_OLHOS_SKILLS)
techniques.append({
    "name": "Seis Olhos (Clã Gojo)",
    "source": "Enciclopédia Amaldiçoada (pp. 85–86) & Livro Básico v2.0 (p. 44)",
    "keyAttr": "int",
    "skill": "Feitiçaria",
    "basicDesc": "Raro jujutsu ocular do Clã Gojo. Imune a Cego e Desprevenido, visão telescópica sem penalidade por escuridão, bônus de nível em Feitiçaria e Percepção, redução drástica no gasto de PE baseada na Aptidão em Energia e +1 nível de aptidão adicional nos níveis 1, 5 e 15.",
    "domainName": "",
    "domainType": "Completa",
    "domainCostOverride": None,
    "domainPresets": {},
    "domainDesc": "",
    "invocations": [],
    "skills": SEIS_OLHOS_SKILLS,
})

# Add Arsenal Marcial (Enciclopédia pp. 206-207 + Livro Básico pp. 263-264)
ARSENAL_CAT = "Arsenal Marcial (Restringido)"
arsenal_skills = []
cur_ar = None
for p in (206, 207):
    for raw_ln in enc_pages[p].splitlines():
        ln = clean_enc_line(raw_ln)
        if not ln:
            continue
        sm = SKILL_HEAD_RE.match(ln)
        if sm:
            if cur_ar:
                sk = parse_skill_block(cur_ar[0], cur_ar[1], cur_ar[2], ARSENAL_CAT)
                arsenal_skills.append(sk)
                tech_skills.append(sk)
            cur_ar = (sm.group(1).strip(), sm.group(2).strip(), [])
        elif SECTION_BREAK_RE.match(ln):
            if cur_ar:
                sk = parse_skill_block(cur_ar[0], cur_ar[1], cur_ar[2], ARSENAL_CAT)
                arsenal_skills.append(sk)
                tech_skills.append(sk)
                cur_ar = None
        elif cur_ar is not None:
            cur_ar[2].append(ln)
if cur_ar:
    sk = parse_skill_block(cur_ar[0], cur_ar[1], cur_ar[2], ARSENAL_CAT)
    arsenal_skills.append(sk)
    tech_skills.append(sk)

LIVRO_MARCIAL_SKILLS = [
    {"name": "Golpe Abalador", "category": ARSENAL_CAT, "level": 1, "type": "Técnica Marcial", "action": "Comum", "range": "Corpo-a-corpo", "area": "-", "dmg": "+4", "costOverride": 2, "prereq": "", "desc": "Ataque com arma recebendo +1 no acerto e +4 no dano. Ao acertar, alvo faz TR Fortitude ou é derrubado.", "effects": []},
    {"name": "Golpe Duplo", "category": ARSENAL_CAT, "level": 2, "type": "Técnica Marcial", "action": "Comum", "range": "Corpo-a-corpo", "area": "-", "dmg": "+8", "costOverride": 5, "prereq": "", "desc": "Dois ataques com arma recebendo +2 no acerto e +8 no dano. Ao acertar, TR Reflexos ou fica desorientado e desprevenido por 1 rodada.", "effects": []},
    {"name": "Investida Incapacitante", "category": ARSENAL_CAT, "level": 3, "type": "Técnica Marcial", "action": "Completa", "range": "6m", "area": "-", "dmg": "+12", "costOverride": 8, "prereq": "", "desc": "Investida até 6m e três ataques (+3 acerto, +12 dano). 1 acerto: TR Fortitude (Lento 2 rodadas). 2 acertos: TR Fortitude (Incapacitado 1 rodada).", "effects": []},
    {"name": "Condenação Absoluta", "category": ARSENAL_CAT, "level": 4, "type": "Técnica Marcial", "action": "Completa", "range": "Corpo-a-corpo", "area": "-", "dmg": "+8", "costOverride": 12, "prereq": "", "desc": "Quatro golpes (+2 acerto, +8 dano cada). Falhas sequenciais em TR Fortitude: 1º Desorientado (4 rod), 2º Condenado (3 rod), 3º Exposto (2 rod), 4º Incapacitado (1 rod).", "effects": []},
]
arsenal_skills.extend(LIVRO_MARCIAL_SKILLS)
tech_skills.extend(LIVRO_MARCIAL_SKILLS)

techniques.append({
    "name": ARSENAL_CAT,
    "source": "Enciclopédia Amaldiçoada (pp. 206–207) & Livro Básico v2.0 (pp. 263–264)",
    "keyAttr": "for",
    "skill": "Luta",
    "basicDesc": "Técnicas marciais focadas em combate físico, manobras e superação corporal — utilizáveis por Restringidos (com Pontos de Vigor) ou lutadores.",
    "domainName": "",
    "domainType": "Completa",
    "domainCostOverride": None,
    "domainPresets": {},
    "domainDesc": "",
    "invocations": [],
    "skills": arsenal_skills,
})

# Keep Novo Estilo da Sombra (Livro Básico v2.0, pp. 40, 270)
SOMBRA_SKILLS = [
    {"name": "Técnica de Saque Batto", "category": "Novo Estilo da Sombra", "level": 0, "type": "Auxiliar", "action": "Reação", "range": "Domínio Simples", "area": "-", "dmg": "", "costOverride": 0, "prereq": "", "desc": "Quando uma criatura entra no espaço do seu domínio simples, realiza um ataque imediato automático com vantagem (sem consumir reação). Desfaz se sair do lugar.", "effects": []},
    {"name": "Iai: Lua Noturna", "category": "Novo Estilo da Sombra", "level": 1, "type": "Auxiliar", "action": "Completa", "range": "4,5m", "area": "-", "dmg": "", "costOverride": 2, "prereq": "", "desc": "Defensiva (1 PE): rola ataque + Maestria contra ataques à distância para defletir. Ofensiva (2 PE/ataque): expande domínio até 4,5m e faz ataques iguais à Maestria.", "effects": []},
    {"name": "Lua Nebulosa", "category": "Novo Estilo da Sombra", "level": 1, "type": "Auxiliar", "action": "Bônus", "range": "Pessoal", "area": "-", "dmg": "", "costOverride": 1, "prereq": "", "desc": "Caso use uma espada de lâmina quebrada, gasta PE igual ao custo dela para formar uma lâmina de energia que causa dano de força.", "effects": []},
]
tech_skills.extend(SOMBRA_SKILLS)
techniques.append({
    "name": "Novo Estilo da Sombra",
    "source": "Livro Básico v2.0 (pp. 40, 270)",
    "keyAttr": "des",
    "skill": "Luta",
    "basicDesc": "Você se versou no Domínio Simples e na sua customização através do Novo Estilo da Sombra. Sempre que utilizar Domínio Simples você pode imbuí-lo com uma Técnica de Estilo.",
    "domainName": "",
    "domainType": "Completa",
    "domainCostOverride": None,
    "domainPresets": {},
    "domainDesc": "",
    "invocations": [],
    "skills": SOMBRA_SKILLS,
})

# Add Ferramentas Amaldiçoadas de Grau Especial (Livro Básico v2.0 pp. 180-182 + Enciclopédia pp. 189, 209-210)
WEAPONS.extend([
    {
        "name": "Nuvem Brincalhona", "cat": "Grau Especial", "dmg": "2d6", "crit": 19,
        "props": "D|E|P|M|Grau Especial", "type": "Impacto", "group": "Bastão", "cost": 4, "attr": "for",
        "cursedProps": ["Destruidora", "Fidedigna", "Infalível", "Penetrante", "Potente"],
        "desc": "Nunchaku pesado de três seções de grau especial (Livro Básico p. 180). Potência Incomparável: todo ataque causa dados de dano adicionais iguais a metade do modificador de Força do portador (e recebe Potente).",
    },
    {
        "name": "Lança Invertida Celeste", "cat": "Grau Especial", "dmg": "1d4", "crit": 18,
        "props": "A|F|L|M|Grau Especial", "type": "Perfurante", "group": "Faca", "cost": 4, "attr": "des",
        "cursedProps": ["Certeira", "Fidedigna", "Infalível", "Otimizada"],
        "desc": "Adaga exótica de lâmina dividida de grau especial (Livro Básico p. 181). Negação de Técnica: ataques ignoram proteção de técnicas (como o Infinito) e anulam efeitos sustentados/duradouros/concentrados; reação anula técnica no alcance.",
    },
    {
        "name": "Katana Divisora de Almas", "cat": "Grau Especial", "dmg": "1d8/1d10", "crit": 20,
        "props": "V|Grau Especial", "type": "Cortante", "group": "Espada", "cost": 4, "attr": "for",
        "cursedProps": ["Destruidora", "Fidedigna", "Infalível", "Potente"],
        "desc": "Espada longa de grau especial (Livro Básico p. 182). Dilacerar Alma: se enxergar o traçado da alma, causa 2d8 + FOR/DES de dano na alma (ou ataques comuns reduzem imunidade a resistência e ignoram resistência).",
    },
    {
        "name": "Espada do Carrasco", "cat": "Grau Especial", "dmg": "1d8/1d10", "crit": 20,
        "props": "V|Especial", "type": "Cortante", "group": "Espada", "cost": 4, "attr": "for",
        "cursedProps": [],
        "desc": "Arma exclusiva da Pena de Morte de Sentença Mortal (Enciclopédia p. 189). Ao acertar, role 1d10 (1–5 braços, 6–9 pernas, 10 torso/cabeça; 20 natural = torso/cabeça). Torso/cabeça mata imediatamente; membro exige reação para amputar e escapar da morte.",
    },
    {
        "name": "Lâmina da Totalidade", "cat": "Grau Especial", "dmg": "1d8/1d10", "crit": 20,
        "props": "V|Grau Especial", "type": "Elemental", "group": "Espada", "cost": 4, "attr": "for",
        "cursedProps": ["Certeira", "Harmonizada", "Longa", "Sintonizada"],
        "desc": "Espada longa de grau especial (Enciclopédia p. 209). Totalidade Elemental: a cada ataque, pode escolher qualquer tipo de dano elemental (atualiza também Sintonizada).",
    },
    {
        "name": "Véu da Noite", "cat": "Grau Especial", "dmg": "1d4", "crit": 18,
        "props": "A|F|L|M|Grau Especial", "type": "Perfurante", "group": "Faca", "cost": 4, "attr": "des",
        "cursedProps": ["Certeira", "Discreta", "Fidedigna", "Infalível"],
        "desc": "Adaga completamente negra de grau especial (Enciclopédia p. 209). Véu Noturno: ação bônus para tornar-se invisível por 1 minuto (1x até a próxima noite).",
    },
])
special_items.extend([
    {
        "name": "Égida do Vigia", "cat": "Escudo (Grau Especial)", "cost": 4, "spaces": 2,
        "desc": "Escudo pesado de grau especial (Enciclopédia p. 210) com isolante (2x) e reforçado. Proteção Vigilante: ação bônus expande aura em 4,5m concedendo a RD do escudo contra qualquer dano.",
        "effects": [{"type": "derived", "target": "ca", "value": 2}],
    },
    {
        "name": "Couraça do Guardião", "cat": "Uniforme (Grau Especial)", "cost": 4, "spaces": 3,
        "desc": "Armadura massiva de grau especial (Enciclopédia p. 210) com armadura de espinhos, blindada e resiliente. Ligação Protetiva: reduz pela metade e redireciona para você o dano de 1 alvo ligado.",
        "effects": [{"type": "derived", "target": "ca", "value": 2}],
    },
    {
        "name": "Manto Célere", "cat": "Uniforme (Grau Especial)", "cost": 4, "spaces": 1,
        "desc": "Armadura ágil de grau especial (Enciclopédia p. 210) com distorciva, furtiva e propulsora. Agilidade Superior: concede uma reação adicional por rodada.",
        "effects": [{"type": "derived", "target": "iniciativa", "value": 2}],
    },
])

# Add 3 extra Aptidões Amaldiçoadas (Enciclopédia pp. 211-213)
aptitudes.extend([
    {
        "name": "Técnica Esotérica: Cesta Oca de Vime", "category": "Domínio", "prereq": "Nível 4",
        "desc": "Reação a uma Expansão de Domínio (6 PE, sustenta 2 PE/rodada): cria barreira contra efeito de acerto garantido de domínios completos (Enciclopédia p. 211).",
    },
    {
        "name": "Emoção da Pétala Decadente", "category": "Domínio", "prereq": "Nível 6, Cobrir-se e Nível de Aptidão em Controle e Leitura 3",
        "desc": "Reação ou ação bônus: cobre-se de energia; ao sofrer acerto garantido de expansão, paga PE = 2×nível da habilidade para anular o ataque (Enciclopédia p. 212).",
    },
    {
        "name": "Quebra de Limite", "category": "Adicional", "prereq": "Nível 6",
        "desc": "Regra Opcional (Limite de Energia): o máximo de energia gasto por turno aumenta em um valor igual ao seu bônus de maestria (Enciclopédia p. 213).",
    },
])

# Parse Guia Avançado de Invocações (pp. 215-217)
def parse_bullet_list(page_nums):
    text = "\n".join(enc_pages[p] for p in page_nums)
    items = []
    cur = None
    for raw in text.splitlines():
        ln = clean_enc_line(raw)
        if not ln or re.match(r"^(?:LISTA DE |Estas s[ãa]o as |Como (?:visto|as caracter)|Sinta-se livre|Esta se[çc][ãa]o|As caracter)", ln, re.I):
            continue
        if ln.startswith("•"):
            if cur:
                items.append(re.sub(r"\s+", " ", " ".join(cur)).strip())
            cur = [ln.lstrip("•").strip()]
        elif cur is not None:
            cur.append(ln)
    if cur:
        items.append(re.sub(r"\s+", " ", " ".join(cur)).strip())
    return items

SHIKI_ACTION_PROFILES = {
    "Preparar Ataque": ("buffDmg", ""),
    "Focar em Precisão": ("buffHit", ""),
    "Levantar Guarda": ("buffCa", ""),
    "Mordida": ("atkSingle", ""),
    "Empurrar e Cortar": ("atkSingle", ""),
    "Acompanhar Golpe": ("atkSingle", ""),
    "Provocação": ("", "Vontade"),
}
shikigami_actions = []
for raw in parse_bullet_list([215]):
    bm = re.match(r"^([^\.\[]+?)(?:\s*\[([^\]]+)\])?\.\s*(.+)$", raw)
    if not bm:
        continue
    bname, btag, bdesc = bm.group(1).strip(), (bm.group(2) or "Simples").strip(), bm.group(3).strip()
    dmg = parse_skill_dmg(bdesc)
    hit_m = re.search(r"rolagem de (Luta|Pontaria|Feitiçaria)", bdesc, re.I)
    sp, sa = SHIKI_ACTION_PROFILES.get(bname, ("", ""))
    shikigami_actions.append({
        "name": bname,
        "actionType": btag,
        "range": "1,5m" if "1,5" in bdesc else ("3m" if "3 metros" in bdesc else ("9m" if "9 metros" in bdesc else "Corpo-a-corpo")),
        "dmg": dmg.split("+")[0] if dmg else "",
        "dmgType": "Cortante" if "cortante" in bdesc.lower() else ("Perfurante" if "perfurante" in bdesc.lower() else "Impacto"),
        "attr": "for",
        "skill": hit_m.group(1) if hit_m else "",
        "saveAttr": sa,
        "scaleProfile": sp,
        "desc": bdesc,
        "effects": [],
    })

SHIKI_FEAT_SCALE = {
    "Atento": {"type": "derived", "target": "atencao", "values": [2, 4, 6, 8, 10]},
    "Carapaça/Armadura": {"type": "derived", "target": "rd", "values": [2, 4, 6, 8, 12]},
    "Defensor": {"type": "derived", "target": "ca", "values": [2, 4, 6, 8, 12]},
    "Destruidor": {"type": "critDice", "values": [1, 1, 1, 1, 1]},
    "Furtivo": {"type": "skillBonus", "target": "Furtividade", "values": [2, 4, 6, 8, 10]},
    "Móvel": {"type": "derived", "target": "movimento", "values": [3, 4.5, 6, 7.5, 9]},
    "Robustez": {"type": "derived", "target": "pvMax", "values": [5, 10, 15, 25, 40]},
}

shikigami_features = []
for raw in parse_bullet_list([216, 217]):
    bm = re.match(r"^([^\.]+?)\.\s*(.+)$", raw)
    if not bm:
        continue
    bname, bdesc = bm.group(1).strip(), bm.group(2).strip()
    shikigami_features.append({
        "name": bname,
        "desc": bdesc,
        "gradeScale": SHIKI_FEAT_SCALE.get(bname),
        "effects": [],
    })

# 11b. v2.6 Automated effects, modes & defaultInactive for Technique Skills
TECH_SKILL_AUTO = {
    # --- 29 PE / Vigor Max Reductions + Passives ---
    ("Santuário", "Destruição Máxima"): {"mode": "passive", "effects": [{"type": "derived", "target": "peMax", "value": -2}]},
    ("Santuário", "Desmantelar Imperceptível"): {"mode": "passive", "effects": [{"type": "derived", "target": "peMax", "value": -4}, {"type": "note", "value": "+3 acerto em Desmantelar"}]},
    ("Santuário", "Corte Ampliado"): {"mode": "passive", "effects": [{"type": "derived", "target": "peMax", "value": -6}]},
    ("Santuário", "Corte Rápido"): {"mode": "passive", "effects": [{"type": "derived", "target": "peMax", "value": -6}]},
    ("Santuário", "Cortes Verdadeiros"): {"mode": "passive", "effects": [{"type": "derived", "target": "peMax", "value": -8}]},
    ("Projeção", "Movimento em 24 Quadros"): {"mode": "passive", "effects": [{"type": "derived", "target": "movimento", "value": 3}]},
    ("Projeção", "Reflexos Apurados"): {"mode": "passive", "effects": [{"type": "skillBonus", "target": "Reflexos", "value": 2}]},
    ("Projeção", "Movimentação Superior"): {"mode": "passive", "effects": [{"type": "derived", "target": "peMax", "value": -4}]},
    ("Projeção", "Movimento Ilegíveis"): {"mode": "passive", "effects": [{"type": "derived", "target": "peMax", "value": -6}, {"type": "derived", "target": "cdBonus", "value": 3}]},
    ("Projeção", "Tempo de Reação Acelerado"): {"mode": "passive", "effects": [{"type": "derived", "target": "peMax", "value": -6}]},
    ("Transfiguração Inerte", "Transfiguração Aprimorada"): {"mode": "passive", "effects": [{"type": "derived", "target": "peMax", "value": -2}, {"type": "toqueTier", "value": 1}]},
    ("Transfiguração Inerte", "Transfiguração Devastadora"): {"mode": "passive", "effects": [{"type": "derived", "target": "peMax", "value": -6}, {"type": "toqueTier", "value": 2}]},
    ("Transfiguração Inerte", "Transfiguração Máxima"): {"mode": "passive", "effects": [{"type": "derived", "target": "peMax", "value": -10}, {"type": "toqueTier", "value": 3}]},
    ("Arsenal Marcial (Restringido)", "Estado de Atenção"): {"mode": "passive", "effects": [{"type": "derived", "target": "vigorBonus", "value": -2}, {"type": "skillBonus", "target": "Percepção", "value": 2}, {"type": "skillBonus", "target": "Reflexos", "value": 2}]},
    ("Arsenal Marcial (Restringido)", "Corpo de Ferro"): {"mode": "passive", "effects": [{"type": "derived", "target": "vigorBonus", "value": -4}, {"type": "derived", "target": "rd", "value": 4}]},
    ("Chamas do Desastre", "Revestimento Abrasador"): {"mode": "passive", "effects": [{"type": "grantResistance", "target": "Resistência: Congelante (Revestimento Abrasador)"}]},
    ("Chamas do Desastre", "Aura de Calor"): {"mode": "passive", "effects": [{"type": "derived", "target": "peMax", "value": -2}]},
    ("Chamas do Desastre", "Fogo Verdadeiro"): {"mode": "passive", "effects": [{"type": "derived", "target": "peMax", "value": -4}]},
    ("Cólera das Estrelas", "Punho Imparável"): {"mode": "passive", "effects": [{"type": "derived", "target": "peMax", "value": -4}]},
    ("Criatura Mística Âmbar", "Aprimoramento de Cargas"): {"mode": "passive", "effects": [{"type": "derived", "target": "peMax", "value": -2}]},
    ("Criatura Mística Âmbar", "Destruição Inevitável"): {"mode": "passive", "effects": [{"type": "derived", "target": "peMax", "value": -4}]},
    ("Ilimitado", "Voar"): {"mode": "passive", "effects": [{"type": "derived", "target": "peMax", "value": -2}, {"type": "grantNote", "value": "Voo 9m"}]},
    ("Love Redenzvous", "Agilidade com Estrelas"): {"mode": "passive", "effects": [{"type": "derived", "target": "peMax", "value": -2}]},
    ("Love Redenzvous", "Marcas Ocultas"): {"mode": "passive", "effects": [{"type": "derived", "target": "peMax", "value": -2}]},
    ("Manipulação Sanguínea (Kamo)", "Fluxo Contido"): {"mode": "passive", "effects": [{"type": "grantImmunity", "target": "Sangramento (Fluxo Contido)"}]},
    ("Manipulação Sanguínea (Kamo)", "Ciclagem Sanguínea"): {"mode": "passive", "effects": [{"type": "derived", "target": "peMax", "value": -4}]},
    ("Manipulação Sanguínea (Choso)", "Conversão de Sangue"): {"mode": "passive", "effects": [{"type": "grantImmunity", "target": "Sangramento (Conversão de Sangue)"}]},
    ("Manipulação Sanguínea (Choso)", "Correção de Trajetória"): {"mode": "passive", "effects": [{"type": "derived", "target": "peMax", "value": -2}]},
    ("Milagres", "Milagre da Sorte"): {"mode": "passive", "effects": [{"type": "grantNote", "value": "Concede Favorecido pela Sorte (3/3)"}]},
    ("Milagres", "Milagroso"): {"mode": "passive", "effects": [{"type": "derived", "target": "peMax", "value": -10}]},
    ("Nulificação de Técnicas", "Graciosidade Angelical"): {"mode": "passive", "effects": [{"type": "grantNote", "value": "Voo +3m • Vantagem Persuasão/Performance"}]},
    ("Nulificação de Técnicas", "Armadura Sacra"): {"mode": "passive", "effects": [{"type": "derived", "target": "peMax", "value": -2}, {"type": "grantResistance", "target": "RD 4 vs Energia Amaldiçoada (Armadura Sacra)"}]},
    ("Nulificação de Técnicas", "Rejeitar o Pecado"): {"mode": "passive", "effects": [{"type": "derived", "target": "peMax", "value": -2}, {"type": "grantResistance", "target": "+2 TR vs Energia Amaldiçoada (Rejeitar o Pecado)"}]},
    ("Proporções", "Divisão Rápida"): {"mode": "passive", "effects": [{"type": "derived", "target": "peMax", "value": -4}]},
    ("Proporções", "Letalidade Proporcional"): {"mode": "passive", "effects": [{"type": "derived", "target": "peMax", "value": -4}]},
    ("Sentença Mortal", "Controle Superior"): {"mode": "passive", "effects": [{"type": "derived", "target": "peMax", "value": -4}]},
    ("Dez Sombras", "Estoque das Sombras"): {"mode": "passive", "effects": [{"type": "derived", "target": "espacosMax", "value": 5}]},
    # --- Seis Olhos cost reduction & immunities ---
    ("Ilimitado", "Seis Olhos (Vendado)"): {"mode": "passive", "effects": [{"type": "skillAddHalfLevel", "target": "Feitiçaria"}, {"type": "skillAddHalfLevel", "target": "Percepção"}, {"type": "seisOlhosCostRed"}, {"type": "grantImmunity", "target": "Cego e Desprevenido (Seis Olhos)"}]},
    ("Ilimitado", "Seis Olhos (Descoberto)"): {"mode": "passive", "effects": [{"type": "skillAddLevel", "target": "Feitiçaria"}, {"type": "skillAddLevel", "target": "Percepção"}, {"type": "seisOlhosCostRed"}, {"type": "grantImmunity", "target": "Cego e Desprevenido (Seis Olhos)"}]},
    ("Seis Olhos (Clã Gojo)", "Seis Olhos (Vendado)"): {"mode": "passive", "effects": [{"type": "skillAddHalfLevel", "target": "Feitiçaria"}, {"type": "skillAddHalfLevel", "target": "Percepção"}, {"type": "seisOlhosCostRed"}, {"type": "grantImmunity", "target": "Cego e Desprevenido (Seis Olhos)"}]},
    ("Seis Olhos (Clã Gojo)", "Seis Olhos (Descoberto)"): {"mode": "passive", "effects": [{"type": "skillAddLevel", "target": "Feitiçaria"}, {"type": "skillAddLevel", "target": "Percepção"}, {"type": "seisOlhosCostRed"}, {"type": "grantImmunity", "target": "Cego e Desprevenido (Seis Olhos)"}]},
    # --- Sustained / Transformation Toggle Tech Skills ---
    ("Manipulação Sanguínea (Kamo)", "Fluxo das Escamas Vermelhas"): {"mode": "toggle", "defaultInactive": True, "effects": [{"type": "attr", "target": "for", "value": 2}, {"type": "attr", "target": "des", "value": 2}, {"type": "derived", "target": "movimento", "value": 3}, {"type": "skillBonus", "target": "Reflexos", "value": 4}]},
    ("Manipulação Sanguínea (Choso)", "Fluxo das Escamas Vermelhas"): {"mode": "toggle", "defaultInactive": True, "effects": [{"type": "attr", "target": "for", "value": 2}, {"type": "attr", "target": "des", "value": 2}, {"type": "derived", "target": "movimento", "value": 3}, {"type": "skillBonus", "target": "Reflexos", "value": 4}]},
    ("Manipulação Sanguínea (Choso)", "Fluxo das Escamas Vermelhas: Empilhar"): {"mode": "toggle", "defaultInactive": True, "effects": [{"type": "attr", "target": "for", "value": 2}, {"type": "attr", "target": "des", "value": 2}, {"type": "derived", "target": "movimento", "value": 4.5}, {"type": "skillBonus", "target": "Reflexos", "value": 7}]},
    ("Manipulação Sanguínea (Kamo)", "Cobrir com Sangue"): {"mode": "toggle", "defaultInactive": True, "effects": [{"type": "extraDmgDice", "value": "1d10"}]},
    ("Manipulação Sanguínea (Choso)", "Punhos Sangrentos"): {"mode": "toggle", "defaultInactive": True, "effects": [{"type": "unarmedDice", "value": 1}]},
    ("Cólera das Estrelas", "Punho Pesado"): {"mode": "toggle", "defaultInactive": True, "effects": [{"type": "meleeDice", "value": 1}]},
    ("Cólera das Estrelas", "Punho Pesado: Amplificação Tripla"): {"mode": "toggle", "defaultInactive": True, "effects": [{"type": "meleeDice", "value": 3}]},
    ("Chamas do Desastre", "Toque Queimante"): {"mode": "toggle", "defaultInactive": True, "effects": [{"type": "meleeExtraDie", "value": "1d10 Queimante"}]},
    ("Formação de Gelo", "Revestimento de Gelo"): {"mode": "toggle", "defaultInactive": True, "effects": [{"type": "revestimentoGelo"}]},
    ("Plantas do Desastre", "Revestimento de Espinhos"): {"mode": "toggle", "defaultInactive": True, "effects": [{"type": "revestimentoEspinhos"}]},
    ("Nulificação de Técnicas", "Arma Celeste"): {"mode": "toggle", "defaultInactive": True, "effects": [{"type": "weaponExtraDie", "value": "1d10 Radiante"}]},
    ("Manipulação de Fantoches", "Modo de Lâmina"): {"mode": "toggle", "defaultInactive": True, "effects": [{"type": "unarmedOverride", "dmg": "1d6", "dmgType": "Cortante"}]},
    ("Manipulação de Fantoches", "Escudo Definitivo"): {"mode": "toggle", "defaultInactive": True, "sustainCost": 1, "reactionDmg": "2d6", "reactionDmgType": "Perfurante", "effects": [{"type": "derived", "target": "ca", "value": 2}]},
    ("Manipulação de Fantoches", "Giro Definitivo"): {"requiresSkill": "Modo de Lâmina", "effects": []},
    ("Manipulação de Fantoches", "Modo: Albatroz"): {"mode": "toggle", "defaultInactive": True, "sustainCost": 2, "effects": [{"type": "albatrozMode"}]},
    ("Manipulação de Fantoches", "Canhão Definitivo"): {"requiresSkill": "Modo: Albatroz", "effects": []},
    ("Projeção", "Acúmulo de Velocidade"): {"mode": "toggle", "defaultInactive": True, "effects": [{"type": "acumuloVelocidade"}]},
    ("Proporções", "Proporção Destruidora"): {"mode": "toggle", "defaultInactive": True, "effects": [{"type": "allHitBonus", "value": -4}, {"type": "extraDmgDice", "value": "2d6"}]},
    ("Proporções", "Proporção Letal"): {"mode": "toggle", "defaultInactive": True, "effects": [{"type": "allHitBonus", "value": -6}, {"type": "extraDmgDice", "value": "3d8"}]},
    ("Transfiguração Inerte", "Pernas de Animal"): {"mode": "toggle", "defaultInactive": True, "effects": [{"type": "derived", "target": "movimento", "value": 3}]},
    ("Transfiguração Inerte", "Braços de Espinho"): {"mode": "toggle", "defaultInactive": True, "effects": [{"type": "unarmedOverride", "dmg": "1d6", "dmgType": "Perfurante"}]},
    ("Transfiguração Inerte", "Lâminas Corporais"): {"mode": "toggle", "defaultInactive": True, "effects": [{"type": "unarmedOverride", "dmg": "2d6", "dmgType": "Cortante"}]},
    ("Transfiguração Inerte", "Criar Asas"): {"mode": "toggle", "defaultInactive": True, "effects": [{"type": "grantNote", "value": "Voo = Movimento"}]},
    ("Transfiguração Inerte", "Regeneração Absoluta"): {"mode": "toggle", "defaultInactive": True, "effects": [{"type": "grantResistance", "target": "Resistência: Todo dano exceto alma (Regeneração Absoluta)"}]},
    ("Ilimitado", "Amplificação do Infinito"): {"mode": "toggle", "defaultInactive": True, "effects": [{"type": "doubleInfinito"}]},
    ("Trem do Puro Amor", "Estado de Jackpot"): {"mode": "toggle", "defaultInactive": True, "effects": [{"type": "jackpotActive"}]},
}
_matched_ts = set()
for _t in techniques:
    for _sk in _t.get("skills", []):
        _key = (_t["name"], _sk["name"])
        if _key in TECH_SKILL_AUTO:
            _cfg = TECH_SKILL_AUTO[_key]
            _sk["effects"] = list(_cfg["effects"])
            if _cfg.get("mode"):
                _sk["mode"] = _cfg["mode"]
            if _cfg.get("defaultInactive"):
                _sk["defaultInactive"] = True
            for _meta in ("sustainCost", "reactionDmg", "reactionDmgType", "requiresSkill"):
                if _meta in _cfg:
                    _sk[_meta] = _cfg[_meta]
            _matched_ts.add(_key)
_unmatched_ts = set(TECH_SKILL_AUTO.keys()) - _matched_ts
if _unmatched_ts:
    print("WARNING unmatched TECH_SKILL_AUTO:", sorted(_unmatched_ts))
else:
    print(f"TECH_SKILL_AUTO matched all {len(_matched_ts)} entries!")

bundle = {
    "talents": talents,
    "aptitudes": aptitudes,
    "specialItems": special_items,
    "specAbilities": spec_abilities,
    "weapons": WEAPONS,
    "conditions": CONDITIONS,
    "anatomies": ANATOMIES,
    "dadivas": DADIVAS,
    "kits": KITS,
    "techniques": techniques,
    "techSkills": tech_skills,
    "shikigamiPresets": shikigami_presets,
    "shikigamiActions": shikigami_actions,
    "shikigamiFeatures": shikigami_features,
}

print(
    f"Summary -> Talents: {len(talents)}, Aptitudes: {len(aptitudes)}, "
    f"Items: {len(special_items)}, Weapons: {len(WEAPONS)}, "
    f"SpecAbilities: {sum(len(v) for v in spec_abilities.values())}, "
    f"Anatomies: {len(ANATOMIES)}, Dadivas: {len(DADIVAS)}, Kits: {len(KITS)}, "
    f"Techniques: {len(techniques)}, TechSkills: {len(tech_skills)}, "
    f"ShikigamiPresets: {len(shikigami_presets)}, ShikiActions: {len(shikigami_actions)}, "
    f"ShikiFeatures: {len(shikigami_features)}"
)
(OUT_DIR / "catalog_raw.json").write_text(json.dumps(bundle, ensure_ascii=False, indent=2))
