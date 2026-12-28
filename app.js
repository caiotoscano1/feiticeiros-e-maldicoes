// Interface CRIS-inspired — Feiticeiros & Maldições (Livro Básico v2.0)

const STORAGE_KEY = 'fem_v2_1_characters';
const LEGACY_STORAGE_KEY = 'fem_v2_characters';
let characters = [];
let currentId = null;
let viewMode = 'home'; // 'home' | 'sheet' | 'overlay'
let previousView = 'home';
let activePage = 'combate';
let globalRollMode = 'normal'; // 'normal' | 'adv' | 'dis'
let diceHistory = [];
let toastTimer = null;
let compFilter = '';
let compTab = 'talents';

// Safe HTML escaping
function esc(str) {
  return String(str ?? '').replace(/[&<>"']/g, s => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[s]));
}
function escAttr(str) {
  return String(str ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\r?\n/g, ' ')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ---------------- SPEC LABEL & STORAGE MIGRATION ----------------
function formatSpecLabel(ch) {
  if (!ch) return '';
  if (Array.isArray(ch.multiclass) && ch.multiclass.length > 0) {
    const pLv = Math.max(1, parseInt(ch.primarySpecLevel || 1, 10));
    const parts = [`${ch.spec} ${pLv}`];
    ch.multiclass.forEach(m => {
      if (m && m.spec) parts.push(`${m.spec} ${Math.max(1, parseInt(m.level || 1, 10))}`);
    });
    return parts.join(' / ');
  }
  return ch.spec || '';
}

function normalizeCharacter(ch) {
  const base = createDefaultCharacter({});
  const safeCh = (ch && typeof ch === 'object') ? ch : {};
  const merged = { ...base, ...safeCh };
  ch = safeCh;
  if (!ORIGINS[merged.origin]) merged.origin = 'Inato';
  if (!SPECS[merged.spec]) merged.spec = 'Especialista em Técnica';
  merged.multiclass = Array.isArray(ch.multiclass)
    ? ch.multiclass.filter(m => m && m.spec).map(m => ({ spec: m.spec, level: Math.max(1, parseInt(m.level || 1, 10)) }))
    : [];
  merged.primarySpecLevel = ch.primarySpecLevel ? Math.max(1, parseInt(ch.primarySpecLevel, 10)) : null;
  if (merged.multiclass.length > 0 && !merged.primarySpecLevel) {
    const secSum = merged.multiclass.reduce((a, m) => a + m.level, 0);
    merged.primarySpecLevel = Math.max(1, parseInt(ch.level || 1, 10) - secSum);
  }
  merged.rdManual = parseInt(ch.rdManual || 0, 10) || 0;
  merged.pvManual = parseInt(ch.pvManual || 0, 10) || 0;
  merged.peManual = parseInt(ch.peManual || 0, 10) || 0;
  merged.originChoices = { ...base.originChoices, ...(ch.originChoices || {}) };
  if (!Array.isArray(merged.originChoices.combatStyles) || !merged.originChoices.combatStyles.length) {
    merged.originChoices.combatStyles = merged.originChoices.combatStyle
      ? [merged.originChoices.combatStyle]
      : ['Estilo do Duelista'];
  }
  merged.originChoices.fundamentos = Array.isArray(ch.originChoices?.fundamentos) ? ch.originChoices.fundamentos : [];
  merged.originChoices.controladorApogeu = ch.originChoices?.controladorApogeu || '';
  merged.originChoices.pick4 = { ...base.originChoices.pick4, ...(ch.originChoices?.pick4 || {}) };
  merged.originChoices.pick2 = { ...base.originChoices.pick2, ...(ch.originChoices?.pick2 || {}) };
  merged.originChoices.restringidoPlus = { ...base.originChoices.restringidoPlus, ...(ch.originChoices?.restringidoPlus || {}) };
  merged.originChoices.anatomies = Array.isArray(ch.originChoices?.anatomies)
    ? ch.originChoices.anatomies.map(a => typeof a === 'string' ? { name: a, choice: '', active: true } : a)
    : [];
  merged.originChoices.dadivas = Array.isArray(ch.originChoices?.dadivas)
    ? ch.originChoices.dadivas.map(d => typeof d === 'string' ? { name: d, active: true } : d)
    : [];
  merged.originChoices.derivadoCapUps = Array.isArray(ch.originChoices?.derivadoCapUps) ? ch.originChoices.derivadoCapUps : [];
  merged.baseAttrs = { ...base.baseAttrs, ...(ch.baseAttrs || {}) };
  merged.levelAttrUps = { ...base.levelAttrUps, ...(ch.levelAttrUps || {}) };
  merged.manualAttrBonus = { ...base.manualAttrBonus, ...(ch.manualAttrBonus || {}) };
  merged.deathSaves = { success: [false, false, false], fail: [false, false, false], ...(ch.deathSaves || {}) };
  merged.hitDiceSpent = { d12: 0, d10: 0, d8: 0, ...(ch.hitDiceSpent || {}) };
  merged.aptitudeLevels = { ...base.aptitudeLevels, ...(ch.aptitudeLevels || {}) };
  merged.technique = { ...base.technique, ...(ch.technique || {}) };
  merged.technique.skills = Array.isArray(ch.technique?.skills)
    ? ch.technique.skills.map(sk => ({ ...sk, manualDmgOverride: sk.manualDmgOverride || '' }))
    : [];
  merged.technique.domainEffects = Array.isArray(ch.technique?.domainEffects) ? ch.technique.domainEffects : [];
  merged.technique.domainExtraDesc = ch.technique?.domainExtraDesc || '';
  merged.uniform = { ...base.uniform, ...(ch.uniform || {}) };
  merged.uniform.grade = merged.uniform.grade || 'comum';
  merged.uniform.props = Array.isArray(ch.uniform?.props) ? ch.uniform.props : [];
  merged.shield = { ...base.shield, ...(ch.shield || {}) };
  merged.shield.props = Array.isArray(ch.shield?.props) ? ch.shield.props : [];
  merged.kits = Array.isArray(ch.kits) ? ch.kits : [];
  merged.kitBuffs = {
    armeiroWeapon: false,
    armeiroShield: false,
    armeiroMaestria: 0,
    cookMaestria: 0,
    ...(ch.kitBuffs || {}),
    mealProps: Array.isArray(ch.kitBuffs?.mealProps) ? ch.kitBuffs.mealProps : []
  };
  merged.weapons = Array.isArray(ch.weapons)
    ? ch.weapons.map(w => ({
        grade: 'comum',
        addMaestriaToDmg: false,
        hasMaestria: true,
        dmgAttr: 'same',
        ...w,
        dmgAttr: w.dmgAttr || 'same',
        customBonusDice: parseInt(w.customBonusDice || 0, 10) || 0,
        manualDmgOverride: w.manualDmgOverride || ''
      }))
    : [];
  const hasAnyUnarmed = merged.weapons.some(w => w && (w.id === 'w_unarmed' || String(w.dmg || '').startsWith('Desarmado') || w.group === 'Pugilato'));
  if (!hasAnyUnarmed) {
    merged.weapons.unshift({
      id: 'w_unarmed',
      name: 'Ataque Desarmado (Punhos)',
      cat: 'Simples',
      group: 'Pugilato',
      dmg: 'Desarmado',
      crit: 20,
      type: 'Impacto',
      props: 'Desarmado',
      attr: 'auto',
      dmgAttr: 'same',
      skill: 'Luta',
      grade: 'comum',
      ranged: false,
      hasMaestria: true,
      addMaestriaToDmg: false,
      cursedProps: [],
      equipped: true,
      spaces: 0,
      customBonusHit: 0,
      customBonusDmg: 0,
      customBonusDice: 0,
      manualDmgOverride: ''
    });
  }
  merged.inventory = Array.isArray(ch.inventory) ? ch.inventory : [];
  merged.talents = Array.isArray(ch.talents) ? ch.talents : [];
  merged.specAbilities = Array.isArray(ch.specAbilities) ? ch.specAbilities : [];
  merged.aptitudes = Array.isArray(ch.aptitudes) ? ch.aptitudes : [];
  const rawInvocList = Array.isArray(ch.shikigamis) ? ch.shikigamis : (Array.isArray(ch.invocacoes) ? ch.invocacoes : []);
  merged.shikigamis = rawInvocList.map(sh => ({
        kind: 'Invocação',
        intermediary: '',
        caAttr: 'des',
        movAttr: 'des',
        pvBonus: 0,
        caBonus: 0,
        movBonus: 0,
        rdBonus: 0,
        extraCost: 0,
        customBonusHit: 0,
        customBonusDmg: 0,
        customBonusDice: 0,
        actions: '',
        ...sh,
        isCapturedCurse: !!sh.isCapturedCurse,
        preserveStats: !!sh.preserveStats,
        customCa: sh.customCa !== undefined ? sh.customCa : null,
        customMov: sh.customMov !== undefined ? sh.customMov : null,
        curseTechniqueName: sh.curseTechniqueName || '',
        curseTechniqueSkills: Array.isArray(sh.curseTechniqueSkills) ? sh.curseTechniqueSkills : [],
        attrs: { for: 10, des: 10, con: 10, int: 6, sab: 10, car: 6, ...(sh.attrs || {}) },
        skills: Array.isArray(sh.skills) ? sh.skills : [],
        actionsList: Array.isArray(sh.actionsList)
          ? sh.actionsList.map(a => ({ ...a, manualDmgOverride: a.manualDmgOverride || '', customBonusDice: parseInt(a.customBonusDice || 0, 10) || 0 }))
          : [],
        featuresList: Array.isArray(sh.featuresList) ? sh.featuresList : []
      }));
  merged.votos = Array.isArray(ch.votos) ? ch.votos : [];
  merged.votos.forEach(v => {
    if (!Array.isArray(v.effects)) {
      v.effects = (v.autoMod && v.autoMod.type && v.autoMod.type !== 'none') ? [{ ...v.autoMod }] : [];
    }
  });
  merged.activeConditions = Array.isArray(ch.activeConditions) ? ch.activeConditions : [];
  merged.allies = Array.isArray(ch.allies) ? ch.allies : [];
  merged.auraConfig = { active: true, element: '', ...(ch.auraConfig || {}) };
  merged.empolgacao = clamp(parseInt(ch.empolgacao || 1, 10) || 1, 1, 5);
  merged.nearbyShikis = clamp(parseInt(ch.nearbyShikis || 0, 10) || 0, 0, 10);
  // v2.6/v2.8/v2.9 originChoices nested normalization
  const bOc = base.originChoices;
  const cOc = ch.originChoices || {};
  merged.originChoices.pick3 = { ...bOc.pick3, ...(cOc.pick3 || {}) };
  merged.originChoices.lutManobras = Array.isArray(cOc.lutManobras) ? cOc.lutManobras : [];
  merged.originChoices.artesAprendidas = Array.isArray(cOc.artesAprendidas) ? cOc.artesAprendidas : [];
  merged.originChoices.golpeElementalTypes = Array.isArray(cOc.golpeElementalTypes) ? cOc.golpeElementalTypes : [];
  merged.originChoices.libertacaoResist = cOc.libertacaoResist || '';
  merged.originChoices.empenhoSkills = {
    lv3: Array.isArray(cOc.empenhoSkills?.lv3) ? [...cOc.empenhoSkills.lv3, '', '', ''].slice(0, 3) : ['', '', ''],
    lv13: Array.isArray(cOc.empenhoSkills?.lv13) ? [...cOc.empenhoSkills.lv13, '', ''].slice(0, 2) : ['', ''],
    lv17: Array.isArray(cOc.empenhoSkills?.lv17) ? [...cOc.empenhoSkills.lv17, '', ''].slice(0, 2) : ['', '']
  };
  merged.originChoices.clanSkillsMode = cOc.clanSkillsMode === 'one' ? 'one' : 'two';
  merged.originChoices.clanSkillsPicked = Array.isArray(cOc.clanSkillsPicked) ? cOc.clanSkillsPicked : [];
  merged.originChoices.inumakiSkill = cOc.inumakiSkill || 'Persuasão';
  merged.originChoices.dedicatedWeapons = Array.isArray(cOc.dedicatedWeapons) ? cOc.dedicatedWeapons : [];
  merged.originChoices.combateTechWeapons = Array.isArray(cOc.combateTechWeapons) ? cOc.combateTechWeapons : [];
  merged.originChoices.adrenalinaAtletismo = clamp(parseInt(cOc.adrenalinaAtletismo ?? 2, 10) || 0, 0, 4);
  merged.originChoices.corpoSupremoResist = cOc.corpoSupremoResist || '';
  merged.originChoices.carapacaImmunity = cOc.carapacaImmunity || '';
  merged.originChoices.armaNaturalAttr = cOc.armaNaturalAttr === 'des' ? 'des' : 'for';
  merged.originChoices.armaNaturalType = cOc.armaNaturalType || 'Cortante';
  merged.originChoices.expandirSkills = Array.isArray(cOc.expandirSkills) ? cOc.expandirSkills : [];
  merged.originChoices.expandirPlus2 = cOc.expandirPlus2 || '';
  merged.originChoices.taticasDefResist = cOc.taticasDefResist || '';
  merged.originChoices.resistenciaElemPicks = Array.isArray(cOc.resistenciaElemPicks) ? [...cOc.resistenciaElemPicks, '', ''].slice(0, 2) : ['', ''];
  merged.originChoices.dominanciaSkill = cOc.dominanciaSkill || '';
  merged.originChoices.manipulacaoSkills = Array.isArray(cOc.manipulacaoSkills) ? [...cOc.manipulacaoSkills, '', '', ''].slice(0, 3) : ['', '', ''];
  merged.originChoices.nivelPerfeitoLv = cOc.nivelPerfeitoLv ?? '';
  merged.originChoices.habilidadeFavorita = cOc.habilidadeFavorita || '';
  merged.originChoices.grupoFavorito = cOc.grupoFavorito || '';
  merged.originChoices.inovarEstilo = cOc.inovarEstilo || '';
  merged.originChoices.novoEstiloCount = parseInt(cOc.novoEstiloCount || 0, 10) || 0;
  merged.originChoices.trainingTargets = { ...bOc.trainingTargets, ...(cOc.trainingTargets || {}) };
  merged.originChoices.maldicaoExtraInvocSlots = Math.max(0, parseInt(cOc.maldicaoExtraInvocSlots || 0, 10) || 0);
  merged.originChoices.uzumakiExtractedTechs = Array.isArray(cOc.uzumakiExtractedTechs) ? cOc.uzumakiExtractedTechs.filter(Boolean) : [];
  merged.originChoices.maldicaoModeOverride = cOc.maldicaoModeOverride === true ? true : cOc.maldicaoModeOverride === false ? false : null;
  merged.trainings = ch.trainings && typeof ch.trainings === 'object' ? ch.trainings : {};
  // Migrate repeatable training instances cleanly
  const rawTI = cOc.trainingInstances || {};
  let tiManejo = Array.isArray(rawTI.manejo_arma) ? rawTI.manejo_arma.filter(Boolean).map(inst => ({
    id: inst.id || ('tma_' + Math.random().toString(36).slice(2, 7)),
    weaponId: inst.weaponId || '',
    weaponName: inst.weaponName || '',
    steps: [0,1,2,3,4].map(i => !!inst.steps?.[i]),
    freeCursedProp: inst.freeCursedProp || ''
  })) : [];
  if (!tiManejo.length && (merged.originChoices.trainingTargets.manejoArma || (merged.trainings.manejo_arma || []).some(Boolean))) {
    const legName = merged.originChoices.trainingTargets.manejoArma || '';
    const legW = merged.weapons.find(wx => wx && (wx.id === legName || normalizePt(wx.name || '') === normalizePt(legName)));
    tiManejo = [{
      id: 'tma_0',
      weaponId: legW ? legW.id : '',
      weaponName: legW ? legW.name : legName,
      steps: [0,1,2,3,4].map(i => !!merged.trainings.manejo_arma?.[i]),
      freeCursedProp: merged.originChoices.trainingTargets.manejoFreeProp || ''
    }];
  }
  let tiPericia = Array.isArray(rawTI.pericia) ? rawTI.pericia.filter(Boolean).map(inst => ({
    id: inst.id || ('tper_' + Math.random().toString(36).slice(2, 7)),
    skill: inst.skill || '',
    steps: [0,1,2,3,4].map(i => !!inst.steps?.[i])
  })) : [];
  if (!tiPericia.length && (merged.originChoices.trainingTargets.pericia || (merged.trainings.pericia || []).some(Boolean))) {
    tiPericia = [{
      id: 'tper_0',
      skill: merged.originChoices.trainingTargets.pericia || '',
      steps: [0,1,2,3,4].map(i => !!merged.trainings.pericia?.[i])
    }];
  }
  merged.originChoices.trainingInstances = { manejo_arma: tiManejo, pericia: tiPericia };
  merged.originChoices.uniformResilienteType = cOc.uniformResilienteType || '';
  merged.originChoices.shieldIsolanteElem = cOc.shieldIsolanteElem || '';
  // v2.6 combat resources & aura suppression & linked nuclei & v2.8/v2.9 extensions
  const cr = ch.combatResources || {};
  merged.combatResources = {
    ...base.combatResources,
    ...cr,
    cargas: { ...(cr.cargas || {}) },
    stacks: { ...base.combatResources.stacks, ...(cr.stacks || {}) },
    preparedTechs: Array.isArray(cr.preparedTechs) ? [...cr.preparedTechs, '', ''].slice(0, 2) : ['', '']
  };
  merged.concentrarAuraDisabled = Array.isArray(ch.concentrarAuraDisabled) ? ch.concentrarAuraDisabled : [];
  merged.transferredAura = { name: '', active: false, ...(ch.transferredAura || {}) };
  merged.activeFundamentos = Array.isArray(ch.activeFundamentos) ? ch.activeFundamentos : [];
  merged.aptSpend = { canalizar: 1, cobrir: 1, projetar: 1, er: 1, ...(ch.aptSpend || {}) };
  merged.nucleusGroup = { groupId: '', role: 'primary', label: 'Núcleo Primário', status: 'active', ...(ch.nucleusGroup || {}) };
  merged.puppetLink = { masterId: '', role: '', ...(ch.puppetLink || {}) };
  merged.sharedRev = Math.max(0, parseInt(ch.sharedRev || 0, 10) || 0);
  merged.unarmedLiteralRule = !!ch.unarmedLiteralRule;
  merged.skillsInitialized = ch.skillsInitialized !== undefined ? !!ch.skillsInitialized : true;
  merged.skillAttrOverrides = (ch.skillAttrOverrides && typeof ch.skillAttrOverrides === 'object') ? { ...ch.skillAttrOverrides } : {};
  merged.lutaAttr = ch.lutaAttr || 'auto';
  merged.soulCriticalEffect = ch.soulCriticalEffect || 'none';
  merged.extraTechniques = Array.isArray(ch.extraTechniques) ? ch.extraTechniques.filter(Boolean).map(et => ({ ...et, domainEffects: Array.isArray(et.domainEffects) ? et.domainEffects : [] })) : [];
  merged.activeTechniqueId = ch.activeTechniqueId || 'primary';
  if (merged.activeTechniqueId !== 'primary' && !merged.extraTechniques.some(et => et.id === merged.activeTechniqueId)) merged.activeTechniqueId = 'primary';
  merged.activeConditions = Array.isArray(ch.activeConditions) ? ch.activeConditions : [];
  merged.customConditions = Array.isArray(ch.customConditions)
    ? ch.customConditions.filter(cc => cc && typeof cc === 'object' && cc.name).map(cc => ({
        id: String(cc.id || ('cc_' + Math.random().toString(36).slice(2, 8))),
        name: String(cc.name),
        desc: String(cc.desc || ''),
        color: ['crimson', 'gold', 'cyan', 'green'].includes(cc.color) ? cc.color : 'crimson',
        hasStacks: !!cc.hasStacks,
        maxStacks: Math.max(1, parseInt(cc.maxStacks || 5, 10) || 5),
        stackMode: cc.stackMode === 'replace' ? 'replace' : 'cumulative',
        effects: Array.isArray(cc.effects) ? cc.effects.filter(Boolean).map(e => ({ ...e })) : [],
        grantConditions: Array.isArray(cc.grantConditions) ? cc.grantConditions.filter(Boolean).map(String) : [],
        stackTiers: Array.isArray(cc.stackTiers) ? cc.stackTiers.filter(Boolean).map(t => ({
          minStacks: Math.max(1, parseInt(t.minStacks || 1, 10) || 1),
          effects: Array.isArray(t.effects) ? t.effects.filter(Boolean).map(e => ({ ...e })) : [],
          grantConditions: Array.isArray(t.grantConditions) ? t.grantConditions.filter(Boolean).map(String) : []
        })) : []
      }))
    : [];
  merged.conditionStacks = (ch.conditionStacks && typeof ch.conditionStacks === 'object') ? { ...ch.conditionStacks } : {};
  merged.storedWeaponPe = (ch.storedWeaponPe && typeof ch.storedWeaponPe === 'object') ? { ...ch.storedWeaponPe } : {};
  merged.weaponElementTune = (ch.weaponElementTune && typeof ch.weaponElementTune === 'object') ? { ...ch.weaponElementTune } : {};
  merged.pendingLevelClaims = Array.isArray(ch.pendingLevelClaims) ? ch.pendingLevelClaims.filter(Boolean) : [];
  merged.appearance = { ...base.appearance, ...(ch.appearance || {}) };
  merged.customSkillNames = { ...base.customSkillNames, ...(ch.customSkillNames || {}) };
  merged.skills = ch.skills || {};
  merged.skillOutros = ch.skillOutros || {};
  merged.folderId = ch.folderId ? String(ch.folderId) : null;
  merged.roleTag = ch.roleTag ? String(ch.roleTag) : '';
  merged.pinned = !!ch.pinned;
  return merged;
}

function loadCharacters() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      characters = Array.isArray(parsed)
        ? parsed.filter(ch => ch && typeof ch === 'object').map(ch => {
            try { return normalizeCharacter(ch); } catch { return null; }
          }).filter(Boolean)
        : [];
    } else {
      // Migrate only real user-created sheets from legacy storage, skipping old example sheet
      const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacyRaw) {
        const legacy = JSON.parse(legacyRaw);
        characters = Array.isArray(legacy)
          ? legacy.filter(ch => ch && typeof ch === 'object' && ch.name && ch.name !== 'Satoru (Exemplo Nív 1)').map(ch => {
              try { return normalizeCharacter(ch); } catch { return null; }
            }).filter(Boolean)
          : [];
        if (characters.length) saveCharacters();
      } else {
        characters = [];
      }
    }
  } catch {
    characters = [];
  }
  if (typeof reconcileAllSharedGroups === 'function') reconcileAllSharedGroups();
  if (characters.length > 0) {
    currentId = characters[0].id;
    viewMode = 'sheet';
  } else {
    currentId = null;
    viewMode = 'home';
  }
}

const FOLDERS_STORAGE_KEY = 'fem_v2_1_folders';
const FOLDER_COLORS = ['default', 'crimson', 'cyan', 'gold', 'green'];
const ROLE_TAGS = ['', 'Jogador', 'NPC', 'Vilão', 'Aliado', 'Maldição'];
let folders = [];
let organizerFilter = 'all'; // 'all' | 'pinned' | 'root' | <folderId>
let organizerRoleFilter = '';
let organizerSort = 'pinned'; // 'pinned' | 'level' | 'name'
let folderSearchQuery = '';
let folderRenamingId = null;
let folderAddingSubTo = null;
let showNewRootFolderForm = false;
let wizardTargetFolderId = null;
let shikiExtraSkillsOpen = {};


function saveFolders() {
  try {
    localStorage.setItem(FOLDERS_STORAGE_KEY, JSON.stringify(folders));
  } catch {
    // ignore storage quota errors
  }
}

let _isSyncingShared = false;

function _cloneDeep(val) {
  if (val === undefined) return undefined;
  return JSON.parse(JSON.stringify(val));
}

function getSharedGroupSets(c) {
  const sets = [];
  if (!c) return sets;
  const gid = c.nucleusGroup?.groupId;
  if (gid) {
    const nPeers = characters.filter(ch => ch && ch.nucleusGroup?.groupId === gid);
    if (nPeers.length >= 2) {
      sets.push({ kind: 'nucleus', label: 'Núcleos (Corpo Amaldiçoado)', peers: nPeers });
    }
  }
  const masterId = c.puppetLink?.masterId;
  if (masterId) {
    const master = characters.find(ch => ch && ch.id === masterId);
    if (master) {
      const puppets = characters.filter(ch => ch && ch.puppetLink?.masterId === master.id);
      sets.push({ kind: 'puppet', label: `Mestre ${master.name}`, master, puppets, peers: [master, ...puppets] });
    }
  } else {
    const puppets = characters.filter(ch => ch && ch.puppetLink?.masterId === c.id);
    if (puppets.length > 0) {
      sets.push({ kind: 'puppet', label: `Fantoche(s) de ${c.name}`, master: c, puppets, peers: [c, ...puppets] });
    }
  }
  return sets;
}

function copySharedBlocks(from, to, kind) {
  if (!from || !to || from.id === to.id) return;
  // 1) Perfil Amaldiçoado 100% completo (Técnicas, Domínio, Aptidões, Níveis, Auras, Gastos e Votos)
  to.technique = _cloneDeep(from.technique || createDefaultCharacter({}).technique);
  to.extraTechniques = _cloneDeep(Array.isArray(from.extraTechniques) ? from.extraTechniques : []);
  to.activeTechniqueId = from.activeTechniqueId || 'primary';
  if (to.activeTechniqueId !== 'primary' && !to.extraTechniques.some(et => et && et.id === to.activeTechniqueId)) {
    to.activeTechniqueId = 'primary';
  }
  to.aptitudeLevels = _cloneDeep(from.aptitudeLevels || { energia: 0, controle: 0, barreira: 0, dominio: 0, reversa: 0 });
  to.aptitudes = _cloneDeep(Array.isArray(from.aptitudes) ? from.aptitudes : []);
  to.auraConfig = _cloneDeep(from.auraConfig || { active: true, element: '' });
  to.concentrarAuraDisabled = _cloneDeep(Array.isArray(from.concentrarAuraDisabled) ? from.concentrarAuraDisabled : []);
  to.transferredAura = _cloneDeep(from.transferredAura || { name: '', active: false });
  to.aptSpend = _cloneDeep(from.aptSpend || { canalizar: 1, cobrir: 1, projetar: 1, er: 1 });
  to.votos = _cloneDeep(Array.isArray(from.votos) ? from.votos : []);
  // 2) Aliados 100% compartilhados (manuais + registros de aliados automáticos)
  to.allies = _cloneDeep(Array.isArray(from.allies) ? from.allies : []);
  // 3) Treinamentos completos (todas as 11 trilhas + alvos + instâncias repetíveis)
  to.trainings = _cloneDeep(from.trainings && typeof from.trainings === 'object' ? from.trainings : {});
  to.originChoices = to.originChoices || {};
  const fOc = from.originChoices || {};
  to.originChoices.trainingTargets = _cloneDeep(fOc.trainingTargets || { manejoArma: '', pericia: '', compreensaoApt: '', potFisicoA: 'for', potFisicoB: 'des' });
  to.originChoices.trainingInstances = _cloneDeep(fOc.trainingInstances || { manejo_arma: [], pericia: [] });
  // 4) Inventário & Arsenal completos (incl. v3.0 storedWeaponPe & weaponElementTune)
  to.inventory = _cloneDeep(Array.isArray(from.inventory) ? from.inventory : []);
  to.weapons = _cloneDeep(Array.isArray(from.weapons) ? from.weapons : []);
  to.storedWeaponPe = _cloneDeep(from.storedWeaponPe && typeof from.storedWeaponPe === 'object' ? from.storedWeaponPe : {});
  to.weaponElementTune = _cloneDeep(from.weaponElementTune && typeof from.weaponElementTune === 'object' ? from.weaponElementTune : {});
  to.uniform = _cloneDeep(from.uniform || { modId: 'comum', props: [], name: 'Uniforme Escolar Jujutsu' });
  to.shield = _cloneDeep(from.shield || { id: 'nenhum', props: [] });
  to.kits = _cloneDeep(Array.isArray(from.kits) ? from.kits : []);
  to.kitBuffs = _cloneDeep(from.kitBuffs || { armeiroWeapon: false, armeiroShield: false, armeiroMaestria: 0, cookMaestria: 0, mealProps: [] });
  // 5) Invocações completas (incluindo maldições capturadas, PV atual, em campo e Uzumaki)
  to.shikigamis = _cloneDeep(Array.isArray(from.shikigamis) ? from.shikigamis : []);
  to.originChoices.maldicaoExtraInvocSlots = Math.max(0, parseInt(fOc.maldicaoExtraInvocSlots || 0, 10) || 0);
  to.originChoices.uzumakiExtractedTechs = _cloneDeep(Array.isArray(fOc.uzumakiExtractedTechs) ? fOc.uzumakiExtractedTechs : []);
  to.originChoices.maldicaoModeOverride = fOc.maldicaoModeOverride === true ? true : fOc.maldicaoModeOverride === false ? false : null;

  // Campos específicos por tipo de vínculo
  if (kind === 'puppet') {
    to.peCur = from.peCur;
    to.peTemp = from.peTemp || 0;
  } else if (kind === 'nucleus') {
    to.integridadeCur = from.integridadeCur;
    to.integridadeTemp = from.integridadeTemp || 0;
    to.soulCriticalEffect = from.soulCriticalEffect || 'none';
  }
}

function propagateSharedGroupState(src, opts = {}) {
  if (!src || _isSyncingShared) return;
  const { bumpRev = true, doSave = false } = (typeof opts === 'boolean') ? { doSave: opts, bumpRev: true } : opts;
  const sets = getSharedGroupSets(src);
  if (!sets.length) return;
  _isSyncingShared = true;
  try {
    const visited = new Set([src.id]);
    const queue = [{ node: src, kind: null }];
    let maxRev = Number(src.sharedRev) || 0;
    sets.forEach(s => s.peers.forEach(p => { maxRev = Math.max(maxRev, Number(p.sharedRev) || 0); }));
    const nextRev = bumpRev ? (maxRev + 1) : maxRev;
    src.sharedRev = nextRev;
    while (queue.length) {
      const { node } = queue.shift();
      const nodeSets = getSharedGroupSets(node);
      for (const s of nodeSets) {
        for (const peer of s.peers) {
          if (!peer || visited.has(peer.id)) continue;
          visited.add(peer.id);
          copySharedBlocks(src, peer, s.kind);
          peer.sharedRev = nextRev;
          queue.push({ node: peer, kind: s.kind });
        }
      }
    }
  } finally {
    _isSyncingShared = false;
  }
  if (doSave) saveCharacters({ skipSync: true });
}

function pullLatestSharedGroupState(target) {
  if (!target || _isSyncingShared) return false;
  const sets = getSharedGroupSets(target);
  if (!sets.length) return false;
  let pulled = false;
  _isSyncingShared = true;
  try {
    for (const s of sets) {
      let best = target;
      let bestRev = Number(target.sharedRev) || 0;
      for (const peer of s.peers) {
        if (!peer) continue;
        const r = Number(peer.sharedRev) || 0;
        if (r > bestRev) {
          bestRev = r;
          best = peer;
        }
      }
      if (best.id !== target.id && bestRev > (Number(target.sharedRev) || 0)) {
        copySharedBlocks(best, target, s.kind);
        target.sharedRev = bestRev;
        pulled = true;
      }
    }
  } finally {
    _isSyncingShared = false;
  }
  return pulled;
}

function reconcileAllSharedGroups() {
  const seenGroups = new Set();
  characters.forEach(ch => {
    if (!ch) return;
    getSharedGroupSets(ch).forEach(s => {
      const key = s.kind + ':' + s.peers.map(p => p.id).sort().join(',');
      if (seenGroups.has(key)) return;
      seenGroups.add(key);
      // Choose highest sharedRev; tie-break prefers primary nucleus or puppet master
      let best = s.peers[0];
      s.peers.forEach(p => {
        const pr = Number(p.sharedRev) || 0;
        const br = Number(best.sharedRev) || 0;
        if (pr > br) best = p;
        else if (pr === br) {
          const pPri = (s.kind === 'nucleus' && p.nucleusGroup?.role === 'primary') || (s.kind === 'puppet' && s.master && p.id === s.master.id);
          const bPri = (s.kind === 'nucleus' && best.nucleusGroup?.role === 'primary') || (s.kind === 'puppet' && s.master && best.id === s.master.id);
          if (pPri && !bPri) best = p;
        }
      });
      const rev = Math.max(1, Number(best.sharedRev) || 0);
      best.sharedRev = rev;
      s.peers.forEach(p => {
        if (p.id !== best.id) {
          copySharedBlocks(best, p, s.kind);
          p.sharedRev = rev;
        }
      });
    });
  });
}

function activateCharacterById(targetId, opts = {}) {
  if (!targetId) return false;
  const target = characters.find(ch => ch && ch.id === targetId);
  if (!target) return false;
  const oldChar = currentChar();
  if (oldChar && oldChar.id !== targetId && !opts.skipOldSync) {
    propagateSharedGroupState(oldChar, { bumpRev: true, doSave: false });
  }
  currentId = targetId;
  pullLatestSharedGroupState(target);
  saveCharacters({ skipSync: true });
  viewMode = opts.viewMode || 'sheet';
  renderApp({ preserveScroll: !!opts.preserveScroll });
  if (!opts.preserveScroll) window.scrollTo(0, 0);
  return true;
}

function renderSharedSyncBanner(c, areaLabel) {
  const sets = getSharedGroupSets(c);
  if (!sets.length) return '';
  const labels = sets.map(s => `${esc(s.label)} (${s.peers.length} fichas)`).join(' • ');
  return `<div class="shared-sync-banner" title="Perfil Amaldiçoado (Técnicas, Aptidões, Auras, Domínio, Votos), Aliados, Treinamentos, Inventário, Armas, Uniforme, Escudo, Kits e Invocações são 100% sincronizados automaticamente.">🔗 <b>${esc(areaLabel)}</b> sincronizado 100% com ${labels}</div>`;
}

function saveCharacters(opts = {}) {
  try {
    if (!opts.skipSync && !_isSyncingShared && viewMode !== 'home' && viewMode !== 'organizer') {
      const cur = currentChar();
      if (cur && getSharedGroupSets(cur).length) {
        propagateSharedGroupState(cur, { bumpRev: true, doSave: false });
      }
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(characters));
  } catch {
    // ignore storage quota errors
  }
}

function currentChar() {
  if (!characters.length) return null;
  return characters.find(c => c.id === currentId) || characters[0];
}
function computeSheetFull(c) {
  if (!c) return null;
  const nb = typeof getSharedNucleusBonuses === 'function' ? getSharedNucleusBonuses(c) : null;
  const pc = typeof getSharedPuppetContext === 'function' ? getSharedPuppetContext(c) : null;
  return computeSheet(c, nb, pc);
}

// ---------------- VIEW SWITCHING (IN-FLOW FULL-SIZE OVERLAY + ORGANIZER) ----------------
function syncViewVisibility() {
  const homeEl = document.getElementById('homeView');
  const orgEl = document.getElementById('organizerView');
  const sheetEl = document.getElementById('sheetView');
  const ovEl = document.getElementById('overlayView');
  const topbarActions = document.getElementById('topbarActions');
  const mobileBtn = document.getElementById('mobileMenuBtn');

  const hasChars = characters.length > 0;
  if (homeEl) homeEl.style.display = viewMode === 'home' ? 'block' : 'none';
  if (orgEl) orgEl.style.display = viewMode === 'organizer' ? 'block' : 'none';
  if (sheetEl) sheetEl.style.display = (viewMode === 'sheet' && hasChars) ? 'block' : 'none';
  if (ovEl) ovEl.style.display = viewMode === 'overlay' ? 'block' : 'none';

  // Hide busy sheet-toolbar actions on empty home screen or organizer (global utils live in topbar-head!)
  const showSheetBar = hasChars && viewMode === 'sheet';
  if (topbarActions) {
    topbarActions.style.visibility = showSheetBar ? 'visible' : 'hidden';
    topbarActions.style.display = showSheetBar ? '' : 'none';
  }
  if (mobileBtn) mobileBtn.style.display = showSheetBar ? '' : 'none';
}

let savedSheetScrollY = 0;

function openOverlay(html, opts = {}) {
  const wasOverlay = viewMode === 'overlay';
  const prevY = window.scrollY || document.documentElement?.scrollTop || 0;
  if (!wasOverlay) {
    savedSheetScrollY = prevY;
    previousView = viewMode;
  }
  viewMode = 'overlay';
  const ov = document.getElementById('overlayView');
  if (ov) ov.innerHTML = html;
  syncViewVisibility();
  document.getElementById('topbarActions')?.classList.remove('mobile-open');
  if (!wasOverlay || opts.scrollTop) {
    window.scrollTo(0, 0);
  } else {
    window.scrollTo(0, prevY);
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => window.scrollTo(0, prevY));
  }
}

function closeOverlay(opts = {}) {
  const targetY = opts.scrollTop ? 0 : savedSheetScrollY;
  if (previousView === 'organizer') {
    viewMode = 'organizer';
    renderApp({ preserveScroll: false });
    window.scrollTo(0, targetY);
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => window.scrollTo(0, targetY));
    return;
  }
  if (!characters.length) {
    viewMode = 'home';
    renderApp({ preserveScroll: false });
    window.scrollTo(0, 0);
    return;
  }
  viewMode = previousView === 'home' ? 'home' : 'sheet';
  renderApp({ preserveScroll: false });
  window.scrollTo(0, targetY);
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => window.scrollTo(0, targetY));
}

function goHome() {
  viewMode = 'home';
  renderApp({ preserveScroll: false });
  window.scrollTo(0, 0);
}

function toggleMobileMenu() {
  document.getElementById('topbarActions')?.classList.toggle('mobile-open');
}

function openConfirmOverlay(title, message, onConfirmCode) {
  openOverlay(`
    <div class="overlay-view" style="max-width:560px; margin:20px auto; min-height:auto;">
      <div class="overlay-header">
        <h2>${esc(title)}</h2>
        <button class="small" onclick="closeOverlay()">Cancelar ✕</button>
      </div>
      <div class="overlay-body">
        <p class="muted" style="font-size:0.92rem; margin:0 0 18px;">${esc(message)}</p>
        <div class="overlay-footer" style="margin-top:0; border-top:none; padding-top:0;">
          <button onclick="closeOverlay()">Cancelar</button>
          <button class="danger" onclick="${onConfirmCode}">Confirmar</button>
        </div>
      </div>
    </div>
  `);
}

// ---------------- DICE & TOAST ENGINE ----------------
function setRollMode(mode) {
  globalRollMode = mode;
  renderTopbarState();
}

function rollExpression(label, expr, modeOverride = null, rollOpts = {}) {
  let mode = modeOverride || globalRollMode || 'normal';
  const clean = String(expr || '').replace(/\s+/g, '');
  if (!clean) return;
  const rOpts = (rollOpts && typeof rollOpts === 'object') ? rollOpts : {};
  const minFloor = parseInt(rOpts.minD20Floor || 0, 10) || 0;
  const rerollBelow = parseInt(rOpts.rerollBelow || 0, 10) || 0;
  const critThreshold = parseInt(rOpts.critThreshold || 20, 10) || 20;
  const extraTags = [];
  let soulDisadvNote = '';
  if (modeOverride === null && /d20/i.test(clean) && typeof currentChar === 'function') {
    const _c = currentChar();
    if (_c && _c.soulCriticalEffect === 'disadvantage' && _c.origin !== 'Fantoche Definitivo') {
      const _cur = parseInt(_c.integridadeCur ?? 100, 10);
      if (_cur <= 10) {
        mode = 'dis';
        soulDisadvNote = ' • Desv. Alma ≤10';
      }
    }
  }
  const tokens = clean.match(/[+-]?[^+-]+/g);
  if (!tokens) {
    showNoticeToast(label, 'Fórmula inválida: ' + expr, 'error');
    return;
  }

  let total = 0;
  const parts = [];
  let hasNat20 = false;
  let critRoll = 0;
  let hasNat1 = false;
  let usedMode = 'normal';

  const rollOneD20 = () => {
    let r = Math.floor(Math.random() * 20) + 1;
    let note = '';
    if (rerollBelow > 0 && r < rerollBelow) {
      const r2 = Math.floor(Math.random() * 20) + 1;
      note = `(${r}↻${r2})`;
      extraTags.push(`Rerolou ${r}→${r2}`);
      r = r2;
    }
    if (minFloor > 0 && r < (rOpts.floorTriggerBelow || minFloor)) {
      note += `${note ? '' : r}→${minFloor}`;
      extraTags.push(`Semblante ${r}→${minFloor}`);
      r = minFloor;
    }
    return { val: r, txt: note || String(r) };
  };

  for (const tok of tokens) {
    const sign = tok.startsWith('-') ? -1 : 1;
    const body = tok.replace(/^[+-]/, '');
    const dm = body.match(/^(\d*)d(\d+)$/i);
    if (dm) {
      const count = clamp(dm[1] ? parseInt(dm[1], 10) : 1, 1, 50);
      const sides = clamp(parseInt(dm[2], 10), 2, 1000);
      if (count === 1 && sides === 20 && mode !== 'normal') {
        usedMode = mode;
        const r1 = rollOneD20();
        const r2 = rollOneD20();
        const picked = mode === 'adv' ? Math.max(r1.val, r2.val) : Math.min(r1.val, r2.val);
        if (picked >= critThreshold) {
          hasNat20 = true;
          critRoll = Math.max(critRoll, picked);
          if (critThreshold < 20) extraTags.push(`Crit ${critThreshold}+!`);
        }
        if (picked === 1) hasNat1 = true;
        total += sign * picked;
        parts.push(`${sign < 0 ? '-' : ''}[${r1.txt}, ${r2.txt} → ${picked}]`);
      } else if (count === 1 && sides === 20) {
        const r1 = rollOneD20();
        if (r1.val >= critThreshold) {
          hasNat20 = true;
          critRoll = Math.max(critRoll, r1.val);
          if (critThreshold < 20) extraTags.push(`Crit ${critThreshold}+!`);
        }
        if (r1.val === 1) hasNat1 = true;
        total += sign * r1.val;
        parts.push(`${sign < 0 ? '-' : ''}[${r1.txt}]`);
      } else {
        const rolls = Array.from({ length: count }, () => Math.floor(Math.random() * sides) + 1);
        const sum = rolls.reduce((a, b) => a + b, 0);
        total += sign * sum;
        parts.push(`${sign < 0 ? '-' : ''}[${rolls.join(', ')}]`);
      }
    } else if (/^\d+$/.test(body)) {
      const n = parseInt(body, 10);
      total += sign * n;
      parts.push(`${sign < 0 ? '-' : '+'}${n}`);
    } else {
      showNoticeToast(label, 'Fórmula inválida: ' + expr, 'error');
      return;
    }
  }

  const detail = parts.join(' ');
  const tagTxt = extraTags.length ? ` • ${extraTags.join(' • ')}` : '';
  const entry = {
    time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    label: label + soulDisadvNote + tagTxt, expr, total, detail, hasNat20, critRoll, hasNat1, mode: usedMode
  };
  diceHistory.unshift(entry);
  if (diceHistory.length > 25) diceHistory.pop();
  renderTopbarState();
  renderHistoryDrawer();
  showDiceToast(entry);
  return total;
}

function showDiceToast(entry) {
  const dock = document.getElementById('diceDock');
  const cls = entry.hasNat20 ? 'crit-toast' : entry.hasNat1 ? 'fail-toast' : '';
  const modeTag = entry.mode === 'adv' ? ' • Vantagem' : entry.mode === 'dis' ? ' • Desvantagem' : '';
  const critTag = entry.hasNat20
    ? ` <span class="crit-nat20">CRÍTICO (${entry.critRoll || 20})!</span>`
    : entry.hasNat1
      ? ' <span class="crit-nat1">DESASTRE (1)!</span>'
      : '';
  dock.innerHTML = `
    <div class="dice-toast ${cls}">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
        <strong style="font-size:0.85rem;">${esc(entry.label)}</strong>
        <button class="small" onclick="document.getElementById('diceDock').innerHTML=''">✕</button>
      </div>
      <div class="small-text">${esc(entry.expr)}${modeTag}${critTag}</div>
      <div style="display:flex; align-items:baseline; gap:8px; margin-top:4px;">
        <span class="num" style="font-size:1.55rem; font-weight:900; color:var(--text-cyan);">${entry.total}</span>
        <span class="small-text">${esc(entry.detail)}</span>
      </div>
    </div>
  `;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { dock.innerHTML = ''; }, 5800);
}

function showNoticeToast(title, message, kind = 'info') {
  const dock = document.getElementById('diceDock');
  const border = kind === 'error' ? 'var(--danger)' : kind === 'success' ? 'var(--green)' : 'var(--gold)';
  dock.innerHTML = `
    <div class="dice-toast" style="border-color:${border};">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
        <strong style="font-size:0.85rem;">${esc(title)}</strong>
        <button class="small" onclick="document.getElementById('diceDock').innerHTML=''">✕</button>
      </div>
      <div class="muted" style="margin-top:3px;">${esc(message)}</div>
    </div>
  `;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { dock.innerHTML = ''; }, 4500);
}

function rollFreeDice() {
  const el = document.getElementById('freeDiceInput');
  const val = el?.value.trim();
  if (!val) return;
  rollExpression('Rolagem Livre', val);
}

function toggleHistoryDrawer() {
  const el = document.getElementById('historyDrawer');
  el.classList.toggle('open');
  if (el.classList.contains('open')) renderHistoryDrawer();
}

function renderHistoryDrawer() {
  const list = document.getElementById('historyList');
  if (!list) return;
  if (!diceHistory.length) {
    list.innerHTML = '<div class="muted">Nenhuma rolagem registrada ainda.</div>';
    return;
  }
  list.innerHTML = diceHistory.map(e => `
    <div class="history-item">
      <div style="display:flex; justify-content:space-between; font-size:0.75rem; color:var(--muted);">
        <span><b>${esc(e.label)}</b></span>
        <span>${e.time}</span>
      </div>
      <div style="display:flex; justify-content:space-between; align-items:baseline; margin-top:2px;">
        <span class="small-text">${esc(e.expr)} ${esc(e.detail)}</span>
        <strong class="num" style="font-size:1.1rem; color:${e.hasNat20 ? 'var(--text-green)' : e.hasNat1 ? 'var(--text-crimson)' : 'var(--text-cyan)'};">${e.total}</strong>
      </div>
    </div>
  `).join('');
}

function clearHistory() {
  diceHistory = [];
  renderTopbarState();
  renderHistoryDrawer();
}

// ---------------- PREREQUISITE CHECKER ----------------
function checkPrereq(prereqStr, char, calc, specContext = null) {
  if (!prereqStr) return { ok: true, reason: '' };
  const missing = [];
  const p = prereqStr;
  const specLvM = p.match(/Nível\s+(\d+)\s+de\s+(Lutador|Especialista em Combate|Especialista em Técnica|Controlador|Suporte|Restringido)/i);
  if (specLvM) {
    const reqSpLv = parseInt(specLvM[1], 10);
    const spCanon = Object.keys(SPECS).find(k => normalizePt(k) === normalizePt(specLvM[2])) || specLvM[2];
    if ((calc.specLevels?.[spCanon] || 0) < reqSpLv) missing.push(`Nível ${reqSpLv} de ${spCanon}`);
  } else {
    const lvM = p.match(/Nível\s+(\d+)/i);
    if (lvM && calc.level < parseInt(lvM[1], 10)) missing.push(`Nível ${lvM[1]}`);
  }
  const origM = p.match(/Origem\s+([A-Za-zÀ-ú\s]+?)(?:,|e\s+Nível|$)/i);
  if (origM) {
    const reqOrig = origM[1].trim();
    if (!char.origin.toLowerCase().includes(reqOrig.toLowerCase())) missing.push(`Origem ${reqOrig}`);
  }
  const map = { força: 'for', destreza: 'des', constituição: 'con', inteligência: 'int', sabedoria: 'sab', carisma: 'car' };
  const orAttrM = p.match(/(Força|Destreza|Constituição|Inteligência|Sabedoria|Carisma)\s+ou\s+(Força|Destreza|Constituição|Inteligência|Sabedoria|Carisma)\s+(\d+)/i);
  if (orAttrM) {
    const k1 = map[orAttrM[1].toLowerCase()];
    const k2 = map[orAttrM[2].toLowerCase()];
    const req = parseInt(orAttrM[3], 10);
    if (calc.attrs[k1].total < req && calc.attrs[k2].total < req) missing.push(`${orAttrM[1]} ou ${orAttrM[2]} ${req}`);
  } else {
    const singleAttrRegex = /(Força|Destreza|Constituição|Inteligência|Sabedoria|Carisma)\s+(\d+)/gi;
    let m;
    while ((m = singleAttrRegex.exec(p)) !== null) {
      const k = map[m[1].toLowerCase()];
      const req = parseInt(m[2], 10);
      if (calc.attrs[k].total < req) missing.push(`${m[1]} ${req}`);
    }
  }
  const aptMap = [
    ['Energia Reversa', 'reversa'],
    ['Controle e Leitura', 'controle'],
    ['Domínio', 'dominio'],
    ['Barreira', 'barreira'],
    ['Energia', 'energia']
  ];
  for (const [label, key] of aptMap) {
    const am = p.match(new RegExp(`Aptidão em ${label}\\s+(\\d+)`, 'i'));
    if (am && calc.aptLevels[key] < parseInt(am[1], 10)) missing.push(`Aptidão ${label} ${am[1]}`);
  }
  const skM = p.match(/Maestria em\s+([A-Za-zÀ-ú]+)/i);
  if (skM) {
    const skName = skM[1].trim();
    const sk = Object.values(calc.skills).find(s => s.rawName.toLowerCase() === skName.toLowerCase());
    if (sk && sk.state === 'none') missing.push(`Maestria em ${sk.rawName}`);
  }
  return { ok: missing.length === 0, reason: missing.join(', ') };
}

// ---------------- RENDER MASTER ----------------
function renderTopbarState() {
  document.querySelectorAll('.roll-mode-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mode === globalRollMode);
  });
  const histBtn = document.getElementById('histBtn');
  if (histBtn) histBtn.textContent = `Histórico (${diceHistory.length})`;
}

function renderHomeView() {
  const savedHtml = characters.length ? `
    <div class="home-saved-list">
      <div class="manga-section-tag" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <span>記録 • SUAS FICHAS SALVAS (${characters.length})</span>
        <button class="small cyan" onclick="openFoldersOrganizer()">📁 Organizar em Pastas (${folders.length})</button>
      </div>
      <div class="home-dossier-grid">
        ${characters.map(ch => {
          const fPath = ch.folderId ? getFolderPath(ch.folderId) : '';
          return `
          <div class="dossier-card" onclick="openCharacter('${esc(ch.id)}')">
            <div class="dossier-top">
              <span class="dossier-grade">${esc(ch.grade || '4º Grau')}</span>
              <span class="dossier-lv">NÍV ${ch.level}</span>
            </div>
            <div class="dossier-name">${esc(ch.name)}</div>
            <div class="dossier-meta">${esc(ch.origin)} • ${esc(formatSpecLabel(ch))}</div>
            ${fPath ? `<div class="small-text" style="color:var(--cyan); margin-bottom:4px;">📁 ${esc(fPath)}</div>` : ''}
            <div class="dossier-cta">Abrir Ficha →</div>
          </div>`;
        }).join('')}
      </div>
    </div>
  ` : '';

  document.getElementById('homeView').innerHTML = `
    <div class="home-screen">
      <div class="home-card">
        <div class="home-kanji-bg" aria-hidden="true">呪術師録</div>
        <div class="home-cover-body">
          <div class="home-stamp-row">
            <span class="home-mark">呪 F&amp;M v3.4</span>
            <span class="home-chapter-tag">LIVRO BÁSICO v2.0 + ENCICLOPÉDIA</span>
          </div>
          <h1>Feiticeiros<br/>&amp; Maldições</h1>
          <p>Ficha 100% automática com estética de mangá (modo escuro e claro). Crie no <b>Nível 1</b>, use <b>Fichas Nível+</b>, organize tudo em <b>pastas e subpastas</b> ou ative o <b>Guia</b> passo a passo.</p>
          <div class="home-actions">
            <button class="primary home-btn-main" onclick="openWizard('lv1')">+ Nova Ficha (Nív. 1)</button>
            <button class="gold home-btn-main" onclick="openWizard('lvplus')">⚡ Fichas Nível+</button>
            <button class="cyan" onclick="openImportOnlyScreen()">Importar Ficha / JSON</button>
            <button onclick="openFoldersOrganizer()">📁 Organizar Fichas</button>
          </div>
        </div>
        ${savedHtml}
      </div>
    </div>
  `;
}

function openCharacter(id) {
  activateCharacterById(id, { preserveScroll: false });
}

function renderApp(opts = {}) {
  const preserveScroll = opts.preserveScroll !== false && (viewMode === 'sheet' || viewMode === 'organizer');
  const prevY = preserveScroll ? (window.scrollY || document.documentElement?.scrollTop || 0) : 0;
  const navBefore = preserveScroll ? document.getElementById('pageNav') : null;
  const prevNavX = navBefore ? navBefore.scrollLeft : 0;

  if (typeof syncThemeButtons === 'function') syncThemeButtons();
  renderHomeView();
  if (viewMode === 'organizer') {
    if (typeof renderOrganizerView === 'function') renderOrganizerView();
    syncViewVisibility();
    saveCharacters({ skipSync: true });
    if (typeof saveFolders === 'function') saveFolders();
    if (preserveScroll) {
      const restore = () => window.scrollTo(0, prevY);
      restore();
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(restore);
    }
    return;
  }
  if (!characters.length) {
    currentId = null;
    if (viewMode !== 'overlay') viewMode = 'home';
    syncViewVisibility();
    saveCharacters({ skipSync: true });
    return;
  }

  if (viewMode === 'home') {
    syncViewVisibility();
    saveCharacters({ skipSync: true });
    return;
  }

  if (viewMode === 'overlay') {
    syncViewVisibility();
    saveCharacters();
    return;
  }

  const c = currentChar();
  if (typeof pullLatestSharedGroupState === 'function') pullLatestSharedGroupState(c);
  const nucBon = typeof getSharedNucleusBonuses === 'function' ? getSharedNucleusBonuses(c) : null;
  const pupCtx = typeof getSharedPuppetContext === 'function' ? getSharedPuppetContext(c) : null;
  const calc = computeSheet(c, nucBon, pupCtx);

  c.pvCur = clamp(c.pvCur ?? calc.pvMax, 0, calc.pvMax);
  c.peCur = clamp(c.peCur ?? calc.peMax, 0, calc.peMax);
  c.integridadeCur = clamp(c.integridadeCur ?? calc.integridadeMax, 0, calc.integridadeMax);

  const sel = document.getElementById('charSelect');
  if (sel) {
    const groups = new Map();
    characters.forEach(ch => {
      const label = (ch.folderId && typeof getFolderPath === 'function' && getFolderPath(ch.folderId)) || 'Sem Pasta';
      if (!groups.has(label)) groups.set(label, []);
      groups.get(label).push(ch);
    });
    if (groups.size > 1 || !groups.has('Sem Pasta')) {
      sel.innerHTML = Array.from(groups.entries()).sort((a, b) => a[0].localeCompare(b[0], 'pt-BR')).map(([gLabel, list]) =>
        `<optgroup label="📁 ${esc(gLabel)}">${list.map(ch =>
          `<option value="${esc(ch.id)}" ${ch.id === c.id ? 'selected' : ''}>${ch.pinned ? '📌 ' : ''}${esc(ch.name)} (Nív ${ch.level} • ${esc(formatSpecLabel(ch))})</option>`
        ).join('')}</optgroup>`
      ).join('');
    } else {
      sel.innerHTML = characters.map(ch =>
        `<option value="${esc(ch.id)}" ${ch.id === c.id ? 'selected' : ''}>${ch.pinned ? '📌 ' : ''}${esc(ch.name)} (Nív ${ch.level} • ${esc(formatSpecLabel(ch))})</option>`
      ).join('');
    }
  }

  renderTopbarState();
  renderHero(c, calc);
  renderConditionsBar(c, calc);
  renderAlerts(calc);
  renderNavTabs(c, calc);
  renderActivePage(c, calc);
  syncViewVisibility();
  saveCharacters();

  if (preserveScroll) {
    const restore = () => {
      const navAfter = document.getElementById('pageNav');
      if (navAfter) navAfter.scrollLeft = prevNavX;
      window.scrollTo(0, prevY);
    };
    restore();
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(restore);
  }
  if (!opts.skipFeatureTutorials && typeof checkDynamicFeatureTutorials === 'function') checkDynamicFeatureTutorials(c, calc);
}

function renderHero(c, calc) {
  const pvPct = calc.pvMax ? Math.min(100, (c.pvCur / calc.pvMax) * 100) : 0;
  const pePct = calc.peMax ? Math.min(100, (c.peCur / calc.peMax) * 100) : 0;
  const intPct = calc.integridadeMax ? Math.min(100, (c.integridadeCur / calc.integridadeMax) * 100) : 0;
  const peLabel = calc.isRestringido ? 'Pontos de Vigor' : 'Pontos de Energia (PE)';
  const peClass = calc.isRestringido ? 'fill-vigor' : 'fill-pe';
  const hasMulti = Array.isArray(c.multiclass) && c.multiclass.length > 0;
  const specLabel = formatSpecLabel(c);
  const pvTitle = (calc.derivedSources?.pvMax || []).join(' | ');
  const peTitle = (calc.derivedSources?.peMax || []).join(' | ');
  const levelFieldHtml = hasMulti ? `
      <div class="field multi-hero-field">
        <label style="display:flex; align-items:center; justify-content:space-between; gap:6px; flex-wrap:wrap;">
          <span>Nível Total <b>${calc.level}</b> • Maestria ${fmtSign(calc.maestria)}${(c.pendingLevelClaims?.length || 0) ? ` <span class="pill gold pending-hero-pill" onclick="openNextPendingClaim()" title="Reivindicar pendências de nível">🔔 ${c.pendingLevelClaims.length}</span>` : ''}</span>
          <button class="small cyan" style="padding:1px 7px; font-size:0.68rem;" onclick="openMulticlassScreen()">+ Classe</button>
        </label>
        <div class="multi-hero-box">
          ${[{ spName: c.spec, spLv: calc.specLevels?.[c.spec] || parseInt(c.primarySpecLevel || 1, 10), mcIdx: -1 },
             ...(c.multiclass || []).map((m, mi) => ({ spName: m.spec, spLv: Math.max(1, parseInt(m.level || 1, 10)), mcIdx: mi }))
            ].map(({ spName, spLv, mcIdx }) => {
              const shortSp = spName.replace('Especialista em ', 'Esp. ');
              const spDef = SPECS[spName];
              const tip = spDef ? `+${spDef.pvLv}+CON PV / +${spDef.peLv} ${spDef.isVigor ? 'Vigor' : 'PE'}${spDef.addTechAttrToPE ? ' (+Téc. 1×)' : ''} • ${spDef.hitDie}` : '';
              return `<span class="multi-hero-chip" title="${esc(tip)}">
                <span class="mc-name">${esc(shortSp)}${mcIdx === -1 ? ' ★' : ''}</span>
                <button class="small" onclick="adjustSpecLevel('${escAttr(spName)}', -1)" title="Reduzir 1 nível de ${esc(spName)}">-</button>
                <b class="num">${spLv}</b>
                <button class="small cyan" onclick="adjustSpecLevel('${escAttr(spName)}', 1)" title="Subir 1 nível de ${esc(spName)}">+</button>
                ${mcIdx >= 0 ? `<button class="small danger" style="padding:0 4px;" onclick="removeMulticlass(${mcIdx})" title="Remover ${esc(spName)}">✕</button>` : ''}
              </span>`;
            }).join('')}
        </div>
      </div>` : `
      <div class="field">
        <label>Nível • Maestria ${fmtSign(calc.maestria)}${(c.pendingLevelClaims?.length || 0) ? ` <span class="pill gold pending-hero-pill" onclick="openNextPendingClaim()" title="Reivindicar pendências de nível">🔔 ${c.pendingLevelClaims.length}</span>` : ''}</label>
        <div class="lv-stepper-wrap">
          <button class="small" onclick="stepCharLevel(-1)" title="Diminuir 1 nível">-</button>
          <input type="number" min="1" max="20" value="${calc.level}" onchange="setTotalOrPrimaryLevel(this.value)" />
          <button class="small primary" onclick="stepCharLevel(1)" title="Subir 1 nível e reivindicar ganhos">+</button>
        </div>
      </div>`;

  document.getElementById('heroCard').innerHTML = `
    <div class="identity-grid">
      <div class="field id-span-2">
        <label>Nome do Personagem</label>
        <input type="text" value="${esc(c.name)}" oninput="setFieldLive('name', this.value)" />
      </div>
      ${levelFieldHtml}
      <div class="field">
        <label>Origem</label>
        <select onchange="changeOrigin(this.value)">
          ${Object.keys(ORIGINS).map(o => `<option value="${esc(o)}" ${c.origin === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label>Especialização${hasMulti ? ' (Principal)' : ''}</label>
        <select onchange="changeSpec(this.value)">
          ${Object.keys(SPECS).map(s => `<option value="${esc(s)}" ${c.spec === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}
        </select>
        ${!hasMulti ? `<div class="small-text" style="color:var(--text-cyan-soft); margin-top:2px; cursor:pointer;" onclick="openMulticlassScreen()">+ Adicionar Multiclasse</div>` : ''}
      </div>
      <div class="field">
        <label>Grau</label>
        <select onchange="setField('grade', this.value)">
          ${['4º Grau', '3º Grau', '2º Grau', '1º Grau', 'Grau Especial'].map(g => `<option ${c.grade === g ? 'selected' : ''}>${g}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label>Jogador</label>
        <input type="text" value="${esc(c.player || '')}" oninput="setFieldLive('player', this.value)" placeholder="Nome" />
      </div>
      <div class="field">
        <label>Campanha</label>
        <input type="text" value="${esc(c.campaign || '')}" oninput="setFieldLive('campaign', this.value)" placeholder="Campanha" />
      </div>
      <div class="field">
        <label>XP (Próx: ${calc.nextLevelXP.toLocaleString('pt-BR')})</label>
        <input type="number" min="0" value="${c.xp || 0}" onchange="setField('xp', Math.max(0,+this.value||0))" />
      </div>
    </div>

    <div class="bars-col">
      <div class="res-box" title="${esc(pvTitle)}">
        <div class="res-head">
          <span style="color:var(--text-crimson);">Pontos de Vida (PV)</span>
          <span><b>${c.pvCur}</b> / ${calc.pvMax}${c.pvTemp ? ` <span class="pill green">+${c.pvTemp} temp</span>` : ''}</span>
        </div>
        <div class="res-track"><div class="res-fill fill-pv" style="width:${pvPct}%"></div></div>
        <div class="res-btns">
          <div class="res-btns-left">
            <button class="small" onclick="modRes('pvCur', -10)">-10</button>
            <button class="small" onclick="modRes('pvCur', -5)">-5</button>
            <button class="small" onclick="modRes('pvCur', -1)">-1</button>
            <button class="small" onclick="modRes('pvCur', 1)">+1</button>
            <button class="small" onclick="modRes('pvCur', 5)">+5</button>
            <button class="small" onclick="modRes('pvCur', 10)">+10</button>
            <button class="small cyan" onclick="fullRes('pvCur', ${calc.pvMax})">Cheio</button>
          </div>
          <div class="res-temp">Temp: <input type="number" min="0" value="${c.pvTemp || 0}" onchange="setField('pvTemp', Math.max(0,+this.value||0))" /></div>
        </div>
      </div>

      <div class="res-box" title="${esc(peTitle)}">
        <div class="res-head">
          <span style="color:${calc.isRestringido ? 'var(--text-green)' : 'var(--text-cyan-soft)'};">${peLabel}</span>
          <span><b>${c.peCur}</b> / ${calc.peMax}${c.peTemp ? ` <span class="pill cyan">+${c.peTemp} temp</span>` : ''}</span>
        </div>
        <div class="res-track"><div class="res-fill ${peClass}" style="width:${pePct}%"></div></div>
        <div class="res-btns">
          <div class="res-btns-left">
            <button class="small" onclick="modRes('peCur', -5)">-5</button>
            <button class="small" onclick="modRes('peCur', -2)">-2</button>
            <button class="small" onclick="modRes('peCur', -1)">-1</button>
            <button class="small" onclick="modRes('peCur', 1)">+1</button>
            <button class="small" onclick="modRes('peCur', 2)">+2</button>
            <button class="small" onclick="modRes('peCur', 5)">+5</button>
            <button class="small cyan" onclick="fullRes('peCur', ${calc.peMax})">Cheio</button>
          </div>
          <div class="res-temp">Temp: <input type="number" min="0" value="${c.peTemp || 0}" onchange="setField('peTemp', Math.max(0,+this.value||0))" /></div>
        </div>
      </div>

      <div class="res-box">
        <div class="res-head" style="flex-wrap:wrap; gap:4px;">
          <span style="color:var(--text-gold);">Integridade da Alma
            ${calc.soulState ? `<span class="pill ${calc.soulState.immune ? 'cyan' : calc.soulState.tier === 'intact' ? 'green' : calc.soulState.tier === 'shaken' ? 'gold' : 'crimson'}" style="font-size:0.65rem; padding:1px 6px; margin-left:4px;">${esc(calc.soulState.label)}</span>` : ''}
            ${calc.rdAlma ? `<span class="pill gold" style="font-size:0.65rem; padding:1px 5px;">RD ${calc.rdAlma}</span>` : ''}
          </span>
          <span><b>${c.integridadeCur}</b> / ${calc.integridadeMax}${c.integridadeTemp ? ` <span class="pill gold">+${c.integridadeTemp} temp</span>` : ''}</span>
        </div>
        <div class="res-track"><div class="res-fill fill-soul" style="width:${intPct}%"></div></div>
        <div class="res-btns">
          <div class="res-btns-left">
            <button class="small danger" onclick="openSoulDamageModal()" title="Rolar TR de Integridade, aplicar RD Alma e consumir Temp">💥 Dano na Alma</button>
            <button class="small" onclick="modRes('integridadeCur', -5)">-5</button>
            <button class="small" onclick="modRes('integridadeCur', 5)">+5</button>
            <button class="small cyan" onclick="fullRes('integridadeCur', ${calc.integridadeMax})">Cheio</button>
          </div>
          <div class="res-temp">Temp: <input type="number" min="0" value="${c.integridadeTemp || 0}" onchange="setField('integridadeTemp', Math.max(0,+this.value||0))" /></div>
        </div>
        ${!calc.soulState?.immune && calc.soulState?.cur <= 10 ? `
          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-top:5px; font-size:0.74rem;">
            <span style="color:var(--text-crimson-soft); font-weight:800;">Efeito ≤10 (LB p. 330):</span>
            <select style="width:auto; padding:2px 6px;" onchange="setField('soulCriticalEffect', this.value)">
              <option value="none" ${(c.soulCriticalEffect || 'none') === 'none' ? 'selected' : ''}>Nenhum escolhido</option>
              <option value="moveZero" ${c.soulCriticalEffect === 'moveZero' ? 'selected' : ''}>Movimento 0m</option>
              <option value="disadvantage" ${c.soulCriticalEffect === 'disadvantage' ? 'selected' : ''}>Desvantagem em todas rolagens</option>
            </select>
          </div>
        ` : ''}
      </div>
    </div>

    <div class="quick-stats">
      <div class="q-stat" title="10 + Uniforme(${calc.ca.uniform}) + Escudo(${calc.ca.shield}) + DES(${fmtSign(calc.ca.dex)}) + Auto/Outros(${fmtSign(calc.ca.extra)})">
        <div class="q-val cyan">${calc.ca.total}</div>
        <div class="q-lbl">Defesa (CA)</div>
        <div class="q-sub">Penalidade: ${calc.ca.penalty}${calc.rd ? ` • RD: ${calc.rd}` : ''}</div>
      </div>
      <div class="q-stat clickable" onclick="rollExpression('Iniciativa', '1d20${fmtSign(calc.iniciativa)}')" title="Clique para rolar Iniciativa">
        <div class="q-val">${fmtSign(calc.iniciativa)}</div>
        <div class="q-lbl">Iniciativa 🎲</div>
        <div class="q-sub">DES ${fmtSign(calc.attrs.des.mod)}</div>
      </div>
      <div class="q-stat">
        <div class="q-val">${calc.atencao}</div>
        <div class="q-lbl">Atenção</div>
        <div class="q-sub">10 + Percepção</div>
      </div>
      <div class="q-stat">
        <div class="q-val">${calc.movimento}m</div>
        <div class="q-lbl">Movimento</div>
        <div class="q-sub">Base + Bônus</div>
      </div>
      <div class="q-stat">
        <div class="q-val crimson">${calc.tech.cd}</div>
        <div class="q-lbl">CD Técnica</div>
        <div class="q-sub">Acerto ${fmtSign(calc.tech.attackBonus)}</div>
      </div>
      <div class="q-stat">
        <div class="q-val gold">${calc.specCD}</div>
        <div class="q-lbl">CD Espec.</div>
        <div class="q-sub">${(c.specCDAttr || 'int').toUpperCase()}</div>
      </div>
    </div>
    ${calc.domain?.active ? `
      <div class="domain-banner">
        <div style="display:flex; flex-wrap:wrap; align-items:center; gap:6px; min-width:0;">
          <strong style="color:var(--text-crimson-soft);">⚡ DOMÍNIO ATIVO: ${esc(calc.domain.name || calc.domain.type)}</strong>
          <span class="pill crimson">Rodada ${calc.domain.round}/${calc.domain.duration}</span>
          ${calc.domain.ampCD ? `<span class="pill cyan">+${calc.domain.tables.ampCD} CD</span>` : ''}
          ${calc.domain.ampDmg ? `<span class="pill gold">+${calc.domain.tables.ampDmg.dice}d +${calc.domain.tables.ampDmg.flat} Téc.</span>` : ''}
          ${calc.domain.ampIgnoreRD ? `<span class="pill">${esc(calc.domain.tables.ampIgnoreRD)}</span>` : ''}
        </div>
        <div class="btn-pair">
          <button class="small cyan" onclick="advanceDomainRound()">Próx. Rodada</button>
          ${calc.domain.envDmg ? `<button class="small gold" onclick="rollDomainEnvDamage()">Dano Amb. 🎲</button>` : ''}
          <button class="small" onclick="rollDomainClash()">Confronto 🎲</button>
          <button class="small danger" onclick="deactivateDomain()">Encerrar Domínio</button>
        </div>
      </div>
    ` : (calc.domain?.burnout > 0 ? `
      <div class="burnout-banner">
        <div style="display:flex; flex-wrap:wrap; align-items:center; gap:6px;">
          <strong style="color:var(--text-gold-soft);">🔥 Exaustão de Técnica${(c.extraTechniques || []).length && calc.domain.burnoutTechName ? ` (${esc(calc.domain.burnoutTechName)})` : ''}: ${calc.domain.burnout} turno(s)</strong>
          <span class="small-text">Técnica travada após encerramento da expansão (LB p. 211).</span>
        </div>
        <div class="btn-pair">
          <button class="small" onclick="stepDomainBurnout(-1)">-1 Turno</button>
          <button class="small cyan" onclick="healDomainBurnout()">Curar (-4 PE / 2 ER)</button>
        </div>
      </div>
    ` : '')}
    ${(calc.rd || calc.rdFisicaExtra || calc.rdRangedExtra || calc.rdAlma || (calc.resistances || []).length || (calc.immunities || []).length) ? `
      <div class="resist-strip">
        <span class="small-text" style="font-weight:800; text-transform:uppercase; letter-spacing:0.5px;">Defesas, Resist. &amp; Imun.:</span>
        ${calc.rd ? `<span class="pill">RD Geral: ${calc.rd}</span>` : ''}
        ${calc.rdFisicaExtra ? `<span class="pill cyan">RD Física: ${calc.rdFisica}</span>` : ''}
        ${calc.rdRangedExtra ? `<span class="pill cyan">RD Dist.: ${calc.rdRanged}</span>` : ''}
        ${calc.rdAlma ? `<span class="pill gold">RD Alma: ${calc.rdAlma}</span>` : ''}
        ${(calc.resistances || []).map(r => `<span class="pill green">${esc(r)}</span>`).join('')}
        ${(calc.immunities || []).map(im => `<span class="pill gold">Imune: ${esc(im)}</span>`).join('')}
      </div>
    ` : ''}
    <div class="sheet-action-bar">
      <div class="sheet-action-group">
        <button class="small" onclick="openFoldersOrganizer(${c.folderId ? `'${esc(c.folderId)}'` : `'all'`})" title="Organizar esta ficha em pastas e subpastas">
          📁 ${esc((c.folderId && typeof getFolderPath === 'function' && getFolderPath(c.folderId)) || 'Sem Pasta')}
        </button>
        <select class="sheet-role-sel" onchange="setCharacterRoleTag('${esc(c.id)}', this.value)" title="Papel / etiqueta da ficha">
          ${ROLE_TAGS.map(rt => `<option value="${esc(rt)}" ${(c.roleTag || '') === rt ? 'selected' : ''}>${rt ? `🏷️ ${esc(rt)}` : 'Etiqueta: Nenhuma'}</option>`).join('')}
        </select>
      </div>
      <div class="sheet-action-group">
        <button class="small success" onclick="shortRest()" title="Descanso Curto (2–4h): +½ PE e reset de recursos curtos">☕ Desc. Curto</button>
        <button class="small success" onclick="longRest()" title="Descanso Longo (8h): PV/PE/Dados/cargas cheios e +½ Integridade">🏕️ Desc. Longo</button>
        <button class="small cyan" onclick="openShareModal()" title="Compartilhar, exportar ou importar JSON">📤 Exportar / JSON</button>
        <button class="small" onclick="duplicateCharacter()" title="Duplicar esta ficha">📋 Duplicar</button>
        <button class="small danger" onclick="requestDeleteCharacter()" title="Excluir esta ficha">🗑️ Excluir</button>
      </div>
    </div>
  `;
}

function renderConditionsBar(c, calc) {
  const active = c.activeConditions || [];
  const conds = window.CATALOG?.conditions || [];
  const customConds = Array.isArray(c.customConditions) ? c.customConditions : [];
  const inheritedMap = calc?.conditionInfo?.inheritedMap || {};
  const stacksMap = c.conditionStacks || {};

  const officialHtml = conds.map((cd, i) => {
    const isDirect = active.includes(cd.name);
    const inhFrom = inheritedMap[cd.name] || [];
    const isInh = !isDirect && inhFrom.length > 0;
    const isOn = isDirect || isInh;
    const tip = `${cd.desc || ''}${inhFrom.length ? `\nConcedida por: ${inhFrom.join(', ')}` : ''}`;
    return `<span class="cond-chip ${isOn ? 'active' : ''} ${isInh ? 'inherited' : ''}" onclick="toggleConditionIdx(${i})" title="${esc(tip)}">${esc(cd.name)}${isInh ? ` <small class="cond-inh-tag">← ${esc(inhFrom[0])}</small>` : ''}</span>`;
  }).join('');

  const customHtml = customConds.map((cc, ci) => {
    const key = cc.id || cc.name;
    const inhFrom = inheritedMap[key] || inheritedMap[cc.name] || [];
    const curStacks = cc.hasStacks ? clamp(parseInt(stacksMap[cc.id] ?? stacksMap[cc.name] ?? 0, 10) || 0, 0, Math.max(1, parseInt(cc.maxStacks || 5, 10) || 5)) : 0;
    const isDirect = cc.hasStacks ? curStacks > 0 : (active.includes(key) || active.includes(cc.name));
    const isInh = !isDirect && inhFrom.length > 0;
    const isOn = isDirect || isInh;
    const colorCls = ['crimson', 'gold', 'cyan', 'green'].includes(cc.color) ? cc.color : 'crimson';
    const customNameById = Object.fromEntries(customConds.map(x => [x.id, x.name]));
    const tierSummary = cc.hasStacks && Array.isArray(cc.stackTiers) && cc.stackTiers.length
      ? cc.stackTiers.map(t => `×${t.minStacks}: ${[...(t.effects || []).map(formatEffectBadge), ...(t.grantConditions || []).map(g => customNameById[g] || g)].filter(Boolean).join(', ') || '—'}`).join(' | ')
      : '';
    const tip = `${cc.desc || 'Condição personalizada'}${tierSummary ? `\nPatamares: ${tierSummary}` : ''}${inhFrom.length ? `\nConcedida por: ${inhFrom.join(', ')}` : ''}`;
    if (cc.hasStacks) {
      return `<span class="cond-chip custom ${colorCls} ${isOn ? 'active' : ''} ${isInh ? 'inherited' : ''}" title="${esc(tip)}">
        <span class="cond-custom-name" onclick="stepConditionStack('${escAttr(cc.id)}', 1)">${esc(cc.name)}</span>
        <span class="cond-stack-ctrl">
          <button type="button" class="cond-stk-btn" onclick="event.stopPropagation(); stepConditionStack('${escAttr(cc.id)}', -1)" title="Diminuir stack">−</button>
          <b class="num">×${isInh && curStacks === 0 ? 1 : curStacks}</b>
          <button type="button" class="cond-stk-btn" onclick="event.stopPropagation(); stepConditionStack('${escAttr(cc.id)}', 1)" title="Aumentar stack">+</button>
        </span>
        <button type="button" class="cond-edit-btn" onclick="event.stopPropagation(); openConditionEditor(${ci})" title="Editar condição">✎</button>
      </span>`;
    }
    return `<span class="cond-chip custom ${colorCls} ${isOn ? 'active' : ''} ${isInh ? 'inherited' : ''}" onclick="toggleCustomCondition('${escAttr(cc.id)}')" title="${esc(tip)}">
      <span>${esc(cc.name)}${isInh ? ` <small class="cond-inh-tag">← ${esc(inhFrom[0])}</small>` : ''}</span>
      <button type="button" class="cond-edit-btn" onclick="event.stopPropagation(); openConditionEditor(${ci})" title="Editar condição">✎</button>
    </span>`;
  }).join('');

  document.getElementById('condBar').innerHTML = `
    <span class="small-text" style="font-weight:700; margin-right:4px;">Condições Ativas:</span>
    ${officialHtml}
    ${customHtml ? `<span class="cond-sep">|</span>${customHtml}` : ''}
    <button class="small cyan cond-add-btn" onclick="openConditionEditor(null)" title="Criar condição personalizada (com suporte a stacks e condições em cascata)">+ Criar Condição</button>
  `;
}

// ---------------- CUSTOM CONDITIONS (STACKS + CASCADE) EDITOR (v3.0) ----------------
let condEdState = null;

function _condEffTypeOptions(ef) {
  const isD = ef.type === 'derived';
  const cur = isD ? ef.target : ef.type;
  const opts = [
    ['allSkills', '± Todas as Perícias'],
    ['skillBonus', '± Perícia Específica'],
    ['physSkillsPenalty', '± Perícias FOR/DES'],
    ['allHitBonus', '± Acerto (Todos Ataques)'],
    ['meleeHitBonus', '± Acerto Corpo-a-Corpo'],
    ['allDmgBonus', '± Dano Fixo (Todos)'],
    ['dmgDice', '± Dados de Dano'],
    ['extraDmgDice', '+ Dano Extra (ex: 1d6)'],
    ['ca', '± Defesa (CA)'],
    ['rd', '± Redução de Dano (RD)'],
    ['disableRD', 'Flag: Zerar RD (Fragilizado)'],
    ['movimento', '± Movimento (m)'],
    ['halveMove', 'Flag: ½ Movimento (Lento)'],
    ['capMove', 'Flag: Movimento Máx. (m)'],
    ['setMoveZero', 'Flag: Movimento = 0m (Imóvel)'],
    ['iniciativa', '± Iniciativa'],
    ['atencao', '± Atenção'],
    ['cdBonus', '± CD Técnica/Espec.'],
    ['techHitBonus', '± Acerto de Técnica'],
    ['extraSkillCost', '+ Custo PE/Vigor p/ Habilidade'],
    ['physicalSkillsDisadvantage', 'Flag: Desvant. Perícias Físicas'],
    ['attr', '± Atributo (FOR..CAR)'],
    ['pvMax', '± PV Máximo'],
    ['peMax', '± PE Máximo'],
    ['vigorBonus', '± Vigor Máximo'],
    ['critBonus', '± Margem de Crítico'],
    ['grantResistance', 'Nota: Resistência'],
    ['grantImmunity', 'Nota: Imunidade'],
    ['grantNote', 'Nota Livre']
  ];
  return opts.map(([k, l]) => `<option value="${k}" ${cur === k ? 'selected' : ''}>${l}</option>`).join('');
}

function _buildCondEffObjFromType(v, prev = {}) {
  const derivedKeys = ['ca', 'rd', 'pvMax', 'peMax', 'vigorBonus', 'movimento', 'iniciativa', 'atencao', 'cdBonus', 'techHitBonus', 'extraSkillCost'];
  if (derivedKeys.includes(v)) return { type: 'derived', target: v, value: (typeof prev.value === 'number' ? prev.value : -2), autoDetected: false };
  if (['setMoveZero', 'halveMove', 'disableRD', 'physicalSkillsDisadvantage'].includes(v)) return { type: v, autoDetected: false };
  if (v === 'capMove') return { type: 'capMove', value: 4.5, autoDetected: false };
  if (v === 'attr') return { type: 'attr', target: 'for', value: -2, raiseCap: false, autoDetected: false };
  if (v === 'skillBonus') return { type: 'skillBonus', target: 'Reflexos', value: -2, autoDetected: false };
  if (v === 'extraDmgDice') return { type: 'extraDmgDice', value: '1d6', autoDetected: false };
  if (['grantResistance', 'grantImmunity'].includes(v)) return { type: v, target: 'Queimante', autoDetected: false };
  if (v === 'grantNote') return { type: 'grantNote', value: 'Efeito especial', autoDetected: false };
  return { type: v, value: (typeof prev.value === 'number' ? prev.value : -2), autoDetected: false };
}

function _renderCondEffRowHtml(ef, pathPrefix, i) {
  const isFlag = ['setMoveZero', 'halveMove', 'disableRD', 'physicalSkillsDisadvantage'].includes(ef.type);
  const isText = ['extraDmgDice', 'grantNote'].includes(ef.type);
  const isTgtText = ['grantResistance', 'grantImmunity'].includes(ef.type);
  return `<div class="effect-builder-row">
    ${ef.autoDetected ? '<span class="pill cyan">Auto</span>' : '<span class="pill">Manual</span>'}
    <select onchange="${pathPrefix}SetEff(${i}, 'type', this.value)">${_condEffTypeOptions(ef)}</select>
    ${ef.type === 'attr' ? `<select onchange="${pathPrefix}SetEff(${i}, 'target', this.value)">${ATTRS.map(a => `<option value="${a.key}" ${ef.target === a.key ? 'selected' : ''}>${a.name}</option>`).join('')}</select>` : ''}
    ${ef.type === 'skillBonus' ? `<select onchange="${pathPrefix}SetEff(${i}, 'target', this.value)">${SKILLS_DEF.map(s => `<option value="${s.name}" ${ef.target === s.name ? 'selected' : ''}>${s.name}</option>`).join('')}</select>` : ''}
    ${isTgtText ? `<input type="text" placeholder="Ex: Queimante" value="${esc(ef.target || '')}" onchange="${pathPrefix}SetEff(${i}, 'target', this.value.trim())" />` : ''}
    ${isText ? `<input type="text" placeholder="${ef.type === 'extraDmgDice' ? 'Ex: 1d6' : 'Texto curto'}" value="${esc(ef.value ?? '')}" onchange="${pathPrefix}SetEff(${i}, 'value', this.value.trim())" />` : (!isFlag && !isTgtText ? `<input type="number" step="0.5" value="${ef.value ?? 0}" onchange="${pathPrefix}SetEff(${i}, 'value', parseFloat(this.value)||0)" />` : '')}
    <button class="small danger" style="flex:0 0 auto;" onclick="${pathPrefix}RemoveEff(${i})">✕</button>
  </div>`;
}

function _getAllConditionChoices(excludeId = null) {
  const c = currentChar();
  const out = [];
  (window.CATALOG?.conditions || []).forEach(cd => {
    if (cd && cd.name) out.push({ key: cd.name, label: cd.name, custom: false });
  });
  (c?.customConditions || []).forEach(cc => {
    if (cc && cc.name && cc.id !== excludeId) out.push({ key: cc.id, label: `${cc.name} (Custom)`, custom: true });
  });
  return out;
}

function openConditionEditor(idx = null) {
  const c = currentChar();
  if (!c) return;
  const isNew = idx === null || idx === undefined;
  const prev = !isNew ? c.customConditions?.[idx] : null;
  condEdState = {
    isNew,
    editIndex: isNew ? null : idx,
    id: prev?.id || ('cc_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5)),
    name: prev?.name || '',
    desc: prev?.desc || '',
    color: prev?.color || 'crimson',
    hasStacks: !!prev?.hasStacks,
    maxStacks: Math.max(1, parseInt(prev?.maxStacks || 5, 10) || 5),
    stackMode: prev?.stackMode === 'replace' ? 'replace' : 'cumulative',
    effects: JSON.parse(JSON.stringify(prev?.effects || [])),
    grantConditions: [...(prev?.grantConditions || [])],
    stackTiers: JSON.parse(JSON.stringify(prev?.stackTiers || [{ minStacks: 1, effects: [], grantConditions: [] }, { minStacks: 2, effects: [], grantConditions: [] }]))
  };
  renderConditionEditor();
}

function condEdSetField(field, val) {
  if (!condEdState) return;
  const nmEl = document.getElementById('condEdName');
  if (nmEl) condEdState.name = nmEl.value;
  condEdState[field] = val;
  if (field === 'hasStacks' || field === 'stackMode' || field === 'color') renderConditionEditor();
}
function condEdAutoDetect(val) {
  if (!condEdState) return;
  condEdState.desc = val;
  const detected = parsePortugueseModifiers(val);
  const manual = (condEdState.effects || []).filter(ef => !ef.autoDetected);
  const kOf = ef => `${ef.type}:${ef.target || ''}`;
  const mKeys = new Set(manual.map(kOf));
  condEdState.effects = [...manual, ...detected.filter(d => !mKeys.has(kOf(d)))];
  const box = document.getElementById('condEdBaseEffBox');
  if (box) box.innerHTML = condEdState.effects.map((ef, i) => _renderCondEffRowHtml(ef, 'condEd', i)).join('') || '<div class="small-text">Nenhum modificador base configurado.</div>';
  const strip = document.getElementById('condEdDetected');
  if (strip) strip.innerHTML = detected.length ? detected.map(d => `<span class="pill cyan">${esc(formatEffectBadge(d))}</span>`).join(' ') : '<span class="small-text">Nenhum modificador automático detectado no texto.</span>';
}
function condEdAddEff() { condEdState.effects.push({ type: 'allSkills', value: -2, autoDetected: false }); renderConditionEditor(); }
function condEdSetEff(i, k, v) {
  const ef = condEdState.effects[i];
  if (!ef) return;
  if (k === 'type') condEdState.effects[i] = _buildCondEffObjFromType(v, ef);
  else { ef[k] = v; ef.autoDetected = false; }
  renderConditionEditor();
}
function condEdRemoveEff(i) { condEdState.effects.splice(i, 1); renderConditionEditor(); }
function condEdToggleGrant(key) {
  const pos = condEdState.grantConditions.indexOf(key);
  if (pos >= 0) condEdState.grantConditions.splice(pos, 1);
  else condEdState.grantConditions.push(key);
  renderConditionEditor();
}
function condEdAddTier() {
  const maxPrev = condEdState.stackTiers.reduce((m, t) => Math.max(m, parseInt(t.minStacks || 0, 10) || 0), 0);
  condEdState.stackTiers.push({ minStacks: maxPrev + 1, effects: [], grantConditions: [] });
  renderConditionEditor();
}
function condEdRemoveTier(ti) { condEdState.stackTiers.splice(ti, 1); renderConditionEditor(); }
function condEdSetTierMin(ti, v, doRender = false) {
  if (!condEdState?.stackTiers?.[ti]) return;
  const n = Math.max(1, parseInt(v || 1, 10) || 1);
  condEdState.stackTiers[ti].minStacks = n;
  const card = document.querySelectorAll('.cond-tier-card')?.[ti];
  if (card) card.querySelectorAll('.pill.gold').forEach(p => { if (/^×\d+$/.test(p.textContent)) p.textContent = `×${n}`; });
  if (doRender) renderConditionEditor();
}
function condEdAddTierEff(ti) { condEdState.stackTiers[ti].effects.push({ type: 'allSkills', value: -2, autoDetected: false }); renderConditionEditor(); }
function condEdSetTierEff(ti, i, k, v) {
  const tier = condEdState.stackTiers[ti];
  if (!tier || !tier.effects[i]) return;
  if (k === 'type') tier.effects[i] = _buildCondEffObjFromType(v, tier.effects[i]);
  else { tier.effects[i][k] = v; tier.effects[i].autoDetected = false; }
  renderConditionEditor();
}
function condEdRemoveTierEff(ti, i) { condEdState.stackTiers[ti]?.effects.splice(i, 1); renderConditionEditor(); }
function condEdToggleTierGrant(ti, key) {
  const tier = condEdState.stackTiers[ti];
  if (!tier) return;
  tier.grantConditions = Array.isArray(tier.grantConditions) ? tier.grantConditions : [];
  const pos = tier.grantConditions.indexOf(key);
  if (pos >= 0) tier.grantConditions.splice(pos, 1);
  else tier.grantConditions.push(key);
  renderConditionEditor();
}

function renderConditionEditor() {
  const st = condEdState;
  if (!st) return;
  const allChoices = _getAllConditionChoices(st.id);
  const detected = parsePortugueseModifiers(st.desc);
  const tiersHtml = st.hasStacks ? `
    <div class="item-box" style="margin-top:10px; border-color:rgba(245,158,11,0.45);">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:8px;">
        <div>
          <b>Patamares por Stacks</b>
          <div class="small-text">Configure efeitos e condições concedidas ao atingir 1×, 2×, 3× acúmulos.</div>
        </div>
        <div style="display:flex; gap:6px; align-items:center;">
          <select style="width:auto;" onchange="condEdSetField('stackMode', this.value)">
            <option value="cumulative" ${st.stackMode !== 'replace' ? 'selected' : ''}>Acumulativo (soma todos os patamares)</option>
            <option value="replace" ${st.stackMode === 'replace' ? 'selected' : ''}>Substitutivo (só o maior patamar)</option>
          </select>
          <button class="small gold" onclick="condEdAddTier()">+ Patamar</button>
        </div>
      </div>
      ${st.stackTiers.map((tier, ti) => `
        <div class="cond-tier-card">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:6px;">
            <span style="display:inline-flex; align-items:center; gap:6px;">
              <b>A partir de</b>
              <input type="number" min="1" max="99" style="width:62px;" value="${tier.minStacks || 1}" oninput="condEdSetTierMin(${ti}, this.value, false)" onchange="condEdSetTierMin(${ti}, this.value, true)" />
              <b>stack(s)</b>
            </span>
            <div style="display:flex; gap:4px;">
              <button class="small cyan" onclick="condEdAddTierEff(${ti})">+ Modificador</button>
              <button class="small danger" onclick="condEdRemoveTier(${ti})">✕</button>
            </div>
          </div>
          <div style="display:flex; flex-direction:column; gap:5px; margin-bottom:6px;">
            ${(tier.effects || []).map((ef, ei) => {
              const isFlag = ['setMoveZero', 'halveMove', 'disableRD', 'physicalSkillsDisadvantage'].includes(ef.type);
              const isText = ['extraDmgDice', 'grantNote'].includes(ef.type);
              const isTgtText = ['grantResistance', 'grantImmunity'].includes(ef.type);
              return `<div class="effect-builder-row">
                <span class="pill gold">×${tier.minStacks || 1}</span>
                <select onchange="condEdSetTierEff(${ti}, ${ei}, 'type', this.value)">${_condEffTypeOptions(ef)}</select>
                ${ef.type === 'attr' ? `<select onchange="condEdSetTierEff(${ti}, ${ei}, 'target', this.value)">${ATTRS.map(a => `<option value="${a.key}" ${ef.target === a.key ? 'selected' : ''}>${a.name}</option>`).join('')}</select>` : ''}
                ${ef.type === 'skillBonus' ? `<select onchange="condEdSetTierEff(${ti}, ${ei}, 'target', this.value)">${SKILLS_DEF.map(s => `<option value="${s.name}" ${ef.target === s.name ? 'selected' : ''}>${s.name}</option>`).join('')}</select>` : ''}
                ${isTgtText ? `<input type="text" value="${esc(ef.target || '')}" onchange="condEdSetTierEff(${ti}, ${ei}, 'target', this.value.trim())" />` : ''}
                ${isText ? `<input type="text" value="${esc(ef.value ?? '')}" onchange="condEdSetTierEff(${ti}, ${ei}, 'value', this.value.trim())" />` : (!isFlag && !isTgtText ? `<input type="number" step="0.5" value="${ef.value ?? 0}" onchange="condEdSetTierEff(${ti}, ${ei}, 'value', parseFloat(this.value)||0)" />` : '')}
                <button class="small danger" onclick="condEdRemoveTierEff(${ti}, ${ei})">✕</button>
              </div>`;
            }).join('') || '<div class="small-text">Sem modificadores numéricos neste patamar.</div>'}
          </div>
          <div class="small-text" style="margin-bottom:4px; font-weight:700;">Concede Condições neste patamar (cascata segura):</div>
          <div class="cond-grant-chips">
            ${allChoices.map(ch => {
              const on = (tier.grantConditions || []).includes(ch.key);
              return `<span class="cond-chip ${on ? 'active' : ''}" onclick="condEdToggleTierGrant(${ti}, '${escAttr(ch.key)}')">${esc(ch.label)}</span>`;
            }).join('')}
          </div>
        </div>
      `).join('')}
    </div>
  ` : '';

  openOverlay(`
    <div class="overlay-view" style="max-width:780px; margin:0 auto;">
      <div class="overlay-header">
        <h2>${st.isNew ? '✨ Criar Condição Personalizada' : `✎ Editar Condição: ${esc(st.name)}`}</h2>
        <button class="small" onclick="closeOverlay()">Cancelar ✕</button>
      </div>
      <div class="overlay-body">
        <div class="grid-3" style="margin-bottom:10px;">
          <div class="field" style="grid-column: span 2;">
            <label>Nome da Condição</label>
            <input type="text" id="condEdName" value="${esc(st.name)}" oninput="condEdState.name=this.value" placeholder="Ex: Desespero, Maldição Sangrenta..." />
          </div>
          <div class="field">
            <label>Cor do Chip</label>
            <select onchange="condEdSetField('color', this.value)">
              <option value="crimson" ${st.color === 'crimson' ? 'selected' : ''}>Vermelho (Debuff)</option>
              <option value="gold" ${st.color === 'gold' ? 'selected' : ''}>Dourado (Alerta)</option>
              <option value="cyan" ${st.color === 'cyan' ? 'selected' : ''}>Ciano (Especial)</option>
              <option value="green" ${st.color === 'green' ? 'selected' : ''}>Verde (Buff)</option>
            </select>
          </div>
        </div>
        <div class="field" style="margin-bottom:10px;">
          <label>Descrição (detecção automática de debuffs/buffs em português!)</label>
          <textarea style="min-height:76px;" oninput="condEdAutoDetect(this.value)" placeholder="Ex: -2 em todas as perícias, metade do movimento, sem RD...">${esc(st.desc)}</textarea>
          <div id="condEdDetected" class="effect-badges" style="margin-top:6px;">
            ${detected.length ? detected.map(d => `<span class="pill cyan">${esc(formatEffectBadge(d))}</span>`).join(' ') : '<span class="small-text">Dica: escreva "-2 em todas as perícias", "-5 na CA", "imóvel", "sem RD" ou adicione manualmente abaixo.</span>'}
          </div>
        </div>
        <div class="item-box" style="margin-bottom:10px;">
          <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px;">
            <label style="display:inline-flex; align-items:center; gap:7px; font-weight:700; cursor:pointer;">
              <input type="checkbox" ${st.hasStacks ? 'checked' : ''} onchange="condEdSetField('hasStacks', this.checked)" />
              Usar Stacks (acúmulos: ×1, ×2, ×3...)
            </label>
            ${st.hasStacks ? `<label style="display:inline-flex; align-items:center; gap:6px; font-size:0.82rem;">Máx. Stacks: <input type="number" min="1" max="99" style="width:60px;" value="${st.maxStacks}" oninput="condEdSetField('maxStacks', Math.max(1, parseInt(this.value||5,10)||5))" /></label>` : ''}
          </div>
        </div>
        <div class="item-box">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
            <b>Modificadores Base ${st.hasStacks ? '(sempre ativos com ≥1 stack)' : ''}</b>
            <button class="small cyan" onclick="condEdAddEff()">+ Modificador Base</button>
          </div>
          <div id="condEdBaseEffBox" style="display:flex; flex-direction:column; gap:5px;">
            ${st.effects.map((ef, i) => _renderCondEffRowHtml(ef, 'condEd', i)).join('') || '<div class="small-text">Nenhum modificador base configurado.</div>'}
          </div>
          <div class="small-text" style="margin:8px 0 4px; font-weight:700;">Concede Condições (Base — cascata segura sem loop):</div>
          <div class="cond-grant-chips">
            ${allChoices.map(ch => {
              const on = st.grantConditions.includes(ch.key);
              return `<span class="cond-chip ${on ? 'active' : ''}" onclick="condEdToggleGrant('${escAttr(ch.key)}')">${esc(ch.label)}</span>`;
            }).join('')}
          </div>
        </div>
        ${tiersHtml}
        <div class="overlay-footer" style="justify-content:space-between; flex-wrap:wrap; gap:8px;">
          <div>${!st.isNew ? `<button class="danger" onclick="deleteCustomCondition(${st.editIndex})">🗑️ Excluir Condição</button>` : ''}</div>
          <div class="btn-pair">
            <button onclick="closeOverlay()">Cancelar</button>
            <button class="primary" onclick="saveConditionEditor()">Salvar Condição ✓</button>
          </div>
        </div>
      </div>
    </div>
  `);
}

function saveConditionEditor() {
  const c = currentChar();
  const st = condEdState;
  if (!c || !st) return;
  const name = String(st.name || '').trim();
  if (!name) { showNoticeToast('Nome obrigatório', 'Dê um nome para a condição personalizada.', 'error'); return; }
  c.customConditions = Array.isArray(c.customConditions) ? c.customConditions : [];
  const obj = {
    id: st.id,
    name,
    desc: String(st.desc || '').trim(),
    color: st.color || 'crimson',
    hasStacks: !!st.hasStacks,
    maxStacks: Math.max(1, parseInt(st.maxStacks || 5, 10) || 5),
    stackMode: st.stackMode === 'replace' ? 'replace' : 'cumulative',
    effects: JSON.parse(JSON.stringify(st.effects || [])),
    grantConditions: [...(st.grantConditions || [])],
    stackTiers: st.hasStacks
      ? JSON.parse(JSON.stringify(st.stackTiers || [])).sort((a, b) => (parseInt(a.minStacks || 1, 10) || 1) - (parseInt(b.minStacks || 1, 10) || 1))
      : []
  };
  if (st.isNew) c.customConditions.push(obj);
  else c.customConditions[st.editIndex] = obj;
  condEdState = null;
  closeOverlay();
  renderApp();
  showNoticeToast('Condição salva!', `${name} pronta na barra de Condições.`, 'success');
}

function deleteCustomCondition(idx) {
  const c = currentChar();
  const cc = c?.customConditions?.[idx];
  if (!cc) return;
  openConfirmOverlay('Excluir Condição', `Remover a condição personalizada "${cc.name}"?`, `doDeleteCustomCondition(${idx})`);
}
function doDeleteCustomCondition(idx) {
  const c = currentChar();
  const cc = c?.customConditions?.[idx];
  if (!cc) return;
  c.customConditions.splice(idx, 1);
  c.activeConditions = (c.activeConditions || []).filter(k => k !== cc.id && k !== cc.name);
  if (c.conditionStacks) { delete c.conditionStacks[cc.id]; delete c.conditionStacks[cc.name]; }
  c.customConditions.forEach(other => {
    other.grantConditions = (other.grantConditions || []).filter(k => k !== cc.id && k !== cc.name);
    (other.stackTiers || []).forEach(t => { t.grantConditions = (t.grantConditions || []).filter(k => k !== cc.id && k !== cc.name); });
  });
  closeOverlay();
  renderApp();
}
function toggleCustomCondition(id) {
  const c = currentChar();
  if (!c) return;
  c.activeConditions = Array.isArray(c.activeConditions) ? c.activeConditions : [];
  const pos = c.activeConditions.indexOf(id);
  if (pos >= 0) c.activeConditions.splice(pos, 1);
  else c.activeConditions.push(id);
  renderApp();
}
function stepConditionStack(id, delta) {
  const c = currentChar();
  if (!c) return;
  const cc = (c.customConditions || []).find(x => x && x.id === id);
  if (!cc) return;
  c.conditionStacks = (c.conditionStacks && typeof c.conditionStacks === 'object') ? c.conditionStacks : {};
  const maxS = Math.max(1, parseInt(cc.maxStacks || 5, 10) || 5);
  const next = clamp((parseInt(c.conditionStacks[id] || 0, 10) || 0) + delta, 0, maxS);
  c.conditionStacks[id] = next;
  if (next === 0) {
    c.activeConditions = (c.activeConditions || []).filter(k => k !== id && k !== cc.name);
  }
  renderApp();
}

function renderAlerts(calc) {
  const box = document.getElementById('alertStrip');
  if (!calc.alerts.length) {
    box.style.display = 'none';
    return;
  }
  box.style.display = 'flex';
  box.innerHTML = calc.alerts.map(a => `<span>⚠️ ${esc(a)}</span>`).join('');
}

function resolveClaimTab(cl) {
  const raw = cl?.targetTab || cl?.tab || 'habilidades';
  return raw === 'aptidoes' ? 'tecnica' : raw;
}

function renderNavTabs(c, calc) {
  const claims = Array.isArray(c.pendingLevelClaims) ? c.pendingLevelClaims : [];
  const countFor = (tabId) => claims.filter(cl => resolveClaimTab(cl) === tabId).length;
  const tabs = [
    { id: 'combate', kanji: '戦闘', label: 'Combate' },
    { id: 'pericias', kanji: '技能', label: 'Perícias', badge: Object.values(calc.skills).filter(s => s.state !== 'none').length },
    { id: 'habilidades', kanji: '天与', label: 'Habilidades & Aliados', badge: (c.talents?.length || 0) + (c.specAbilities?.length || 0) },
    { id: 'tecnica', kanji: '術式', label: 'Perfil Amaldiçoado', badge: c.technique?.skills?.length || 0 },
    { id: 'inventario', kanji: '呪具', label: 'Arsenal & Itens', badge: `${calc.espacosUsed}/${calc.espacosMax}` },
    { id: 'shikigamis', kanji: '式神', label: 'Invocações', badge: c.shikigamis?.length || 0 },
    { id: 'treinamentos', kanji: '修行', label: 'Treinamentos' },
    { id: 'votos', kanji: '縛り', label: 'Votos', badge: `${calc.activeVotosCount}`, extraCls: 'votos-tab' },
    { id: 'historia', kanji: '記録', label: 'História' },
    { id: 'compendio', kanji: '図鑑', label: 'Compêndio' }
  ];
  document.getElementById('pageNav').innerHTML = tabs.map(t => {
    const pCnt = countFor(t.id);
    return `<button class="nav-tab ${t.extraCls || ''} ${activePage === t.id ? 'active' : ''}" onclick="switchPage('${t.id}')">
      <span class="tab-kanji" aria-hidden="true">${t.kanji}</span>
      <span>${esc(t.label)}</span>
      ${t.badge !== undefined ? `<span class="badge">${esc(String(t.badge))}</span>` : ''}
      ${pCnt > 0 ? `<span class="badge pending-badge" title="${pCnt} pendência(s) de nível">🔔 ${pCnt}</span>` : ''}
    </button>`;
  }).join('');
}

function switchPage(id) {
  activePage = id;
  const tabKey = `tab_${id}`;
  const showTabFirst = typeof tutorialState !== 'undefined' && tutorialState.enabled && !tutorialState.dismissedAll && !tutorialState.seen[tabKey];
  renderApp({ skipFeatureTutorials: showTabFirst });
  if (typeof maybeShowTutorial === 'function') maybeShowTutorial(tabKey);
}

function renderPendingBannerForTab(c, tabId) {
  const list = (c.pendingLevelClaims || []).filter(cl => resolveClaimTab(cl) === tabId);
  if (!list.length) return '';
  return `<div class="pending-claims-banner">
    <div class="pending-claims-head"><strong>🔔 Pendências de Nível nesta aba (${list.length})</strong></div>
    <div class="pending-claims-list">
      ${list.map(cl => `
        <div class="pending-claim-row">
          <span class="small-text"><b>Nív. ${cl.level}:</b> ${esc(cl.title)}</span>
          <div class="btn-pair">
            <button class="small gold" onclick="claimPendingById('${esc(cl.id)}')">Reivindicar</button>
            <button class="small" onclick="dismissPendingById('${esc(cl.id)}')" title="Dispensar pendência">✕</button>
          </div>
        </div>
      `).join('')}
    </div>
  </div>`;
}

function renderActivePage(c, calc) {
  const el = document.getElementById('pageContent');
  const pBanner = renderPendingBannerForTab(c, activePage);
  if (activePage === 'combate') el.innerHTML = pBanner + renderPageCombate(c, calc);
  else if (activePage === 'pericias') el.innerHTML = pBanner + renderPagePericias(c, calc);
  else if (activePage === 'habilidades') el.innerHTML = pBanner + renderPageHabilidades(c, calc);
  else if (activePage === 'tecnica') el.innerHTML = pBanner + renderPageTecnica(c, calc);
  else if (activePage === 'inventario') el.innerHTML = pBanner + renderPageInventario(c, calc);
  else if (activePage === 'shikigamis') el.innerHTML = pBanner + renderPageShikigamis(c, calc);
  else if (activePage === 'treinamentos') el.innerHTML = pBanner + renderPageTreinamentos(c);
  else if (activePage === 'votos') el.innerHTML = pBanner + renderPageVotos(c, calc);
  else if (activePage === 'historia') el.innerHTML = pBanner + renderPageHistoria(c);
  else if (activePage === 'compendio') el.innerHTML = renderPageCompendio();
}

function renderEffectBadges(effs) {
  const badges = (effs || []).map(formatEffectBadge).filter(Boolean);
  if (!badges.length) return '';
  return `<div class="effect-badges">${badges.map(b => `<span class="pill green">${esc(b)}</span>`).join('')}</div>`;
}

// ---------------- PAGE 1: COMBATE & ATRIBUTOS ----------------
function renderPageCombate(c, calc) {
  const lvPtsLeft = calc.levelAttrBudget - calc.levelAttrSpent;
  const attrsHtml = ATTRS.map(a => {
    const at = calc.attrs[a.key];
    return `
      <div class="attr-card">
        <div class="small-text" style="font-weight:800; letter-spacing:0.55px;">${a.name.toUpperCase()}</div>
        <div class="attr-mod-btn" onclick="rollAttr('${a.key}')" title="Clique para rolar ${a.name}">${fmtSign(at.mod)}</div>
        <div class="num" style="font-size:1.05rem; font-weight:800;">Total: ${at.total} <span class="small-text">(Ref. Lim ${at.cap})</span></div>
        <div class="attr-inputs">
          <div class="field" style="width:48px"><label>Base</label><input type="number" min="1" value="${at.base}" onchange="setBaseAttr('${a.key}', +this.value)" /></div>
          <div class="field" style="width:48px"><label>Nív</label><input type="number" min="0" value="${at.levelBonus}" onchange="setLevelAttrUp('${a.key}', +this.value)" /></div>
          <div class="field" style="width:48px"><label>Ext</label><input type="number" value="${at.manualBonus}" onchange="setManualAttr('${a.key}', +this.value)" /></div>
        </div>
        <div class="attr-breakdown" title="${esc(at.sources.join(' | '))}">${esc(at.sources.slice(0, 3).join(' • '))}${at.sources.length > 3 ? '…' : ''}</div>
      </div>
    `;
  }).join('');

  const hasUnarmed = (c.weapons || []).some(w => String(w.dmg || '').startsWith('Desarmado') || w.group === 'Pugilato');
  const weaponsRows = (c.weapons || []).map((w, idx) => {
    const r = computeWeaponRoll(w, c, calc);
    const hitTip = `Acerto (${r.skillUsed}): ${(r.hitBreakdown || []).join(' • ')}`;
    const dmgTip = [`Auto: ${r.autoDmgFormula}`, ...(r.dmgBreakdown || []), ...r.breakdown].filter(Boolean).join(' • ');
    const allCursedProps = [...(w.cursedProps || [])];
    if (r.manejoInfo?.freeCursedProp && !allCursedProps.includes(r.manejoInfo.freeCursedProp)) allCursedProps.push(r.manejoInfo.freeCursedProp);
    const cursedPills = allCursedProps.map(p => `<span class="pill cyan" style="font-size:0.65rem; padding:1px 5px;">${esc(p)}${p === r.manejoInfo?.freeCursedProp ? ' ★' : ''}</span>`).join(' ');
    const gradeDef = typeof WEAPON_GRADES !== 'undefined' && w.grade && w.grade !== 'comum' ? WEAPON_GRADES.find(g => g.id === w.grade) : null;
    const hitAttrShort = r.attrKey.toUpperCase();
    const dmgAttrShort = (r.dmgAttrKey || r.attrKey).toUpperCase();
    const isHitCustom = w.attr && w.attr !== 'auto';
    const isDmgCustom = !!r.hasCustomDmgAttr;
    const dmgHtml = r.dmgFormula === '-' ? '-' : `
      <div style="display:flex; gap:4px; align-items:center; flex-wrap:wrap;">
        <button class="small" onclick="rollWeaponDamage(${idx}, false)" title="${esc(dmgTip)}">${esc(r.dmgFormula)}${r.secondaryDmgFormula ? ' (1M)' : ''}</button>
        <button class="small crimson" onclick="rollWeaponCrit(${idx})" title="Crítico: ${esc(r.critDmgFormula)} (dobra dados, não fixos — LB p. 326)">💥 ${esc(r.critDmgFormula)}</button>
        ${r.secondaryDmgFormula ? `<button class="small" onclick="rollWeaponDamage(${idx}, true)" title="Duas mãos • ${esc(dmgTip)}">${esc(r.secondaryDmgFormula)} (2M)</button>` : ''}
        <button class="quick-attr-btn ${isDmgCustom ? 'custom' : ''}" onclick="openQuickAttrPopover(event, 'weaponDmg', ${idx})" title="Atributo do bônus de dano (clique para escolher ou use ⇄)">+${dmgAttrShort}</button>
        <button class="quick-attr-swap" onclick="quickToggleWeaponAttr(${idx}, 'dmg')" title="Trocar rápido FOR ↔ DES no dano">⇄</button>
        ${r.isManual ? `<span class="pill gold" style="font-size:0.62rem; padding:1px 5px;" title="Auto seria: ${esc(r.autoDmgFormula)}">Manual</span>` : ''}
        ${r.soulBladeDmg ? `<button class="small gold" style="padding:1px 5px; font-size:0.68rem;" onclick="rollExpression('${escAttr(w.name)} (Dano na Alma)', '${escAttr(r.soulBladeDmg)}', 'normal')" title="Katana Divisora de Almas: dano adicional direto na Alma">☠️ Alma ${esc(r.soulBladeDmg)}</button>` : ''}
        ${r.hasArmazenadora ? (() => {
          const stPe = clamp(parseInt(c.storedWeaponPe?.[w.id] || 0, 10) || 0, 0, 5);
          return `<span class="prop-chip-wrap" title="Armazenadora: 0–5 PE armazenados na arma"><span class="small-text">🔋 ${stPe}/5</span><button class="small" style="padding:1px 5px;" onclick="stepWeaponStoredPe('${escAttr(w.id)}', -1)">−</button><button class="small cyan" style="padding:1px 5px;" onclick="stepWeaponStoredPe('${escAttr(w.id)}', 1)">+</button></span>`;
        })() : ''}
        ${r.hasElementTune ? `<select style="width:auto; padding:1px 4px; font-size:0.68rem;" onchange="setWeaponElementTune('${escAttr(w.id)}', this.value)" title="Sintonia elemental da arma">
          <option value="">— Elemento —</option>
          ${['Chocante','Congelante','Queimante','Ácido','Cortante','Perfurante','Impacto','Força','Necrótico','Venenoso','Psíquico','Radiante'].map(el => `<option value="${el}" ${(c.weaponElementTune?.[w.id] || '') === el ? 'selected' : ''}>${el}</option>`).join('')}
        </select>` : ''}
        ${r.hasVeuDaNoite ? `<button class="small" style="padding:1px 5px; font-size:0.68rem;" onclick="useQuickAccessoryAction('veu_noite')" title="Véu da Noite: ficar Invisível (1×/noite)">Véu (Invisível)</button>` : ''}
        ${(r.propsEffective || []).includes('Afiada') ? `<button class="small crimson" style="padding:1px 5px; font-size:0.68rem;" onclick="rollExpression('${escAttr(w.name)} (Sangramento Afiada)', '${calc.maestria || 2}d6', 'normal')" title="Afiada: sangramento no crítico (Maestria d6)">🩸 Sangr. ${calc.maestria || 2}d6</button>` : ''}
      </div>
    `;
    return `
      <tr>
        <td>
          <b class="detail-link" onclick="openDetailModal('weapon', ${idx})">${esc(w.name)} <span class="info-dot">ⓘ</span></b>
          ${w.equipped ? '<span class="pill cyan">Eq.</span>' : ''}
          ${gradeDef ? ` <span class="pill gold" style="font-size:0.62rem; padding:1px 5px;">${esc(gradeDef.name.split(' (')[0])}</span>` : ''}
          ${!r.hasMaestria ? ' <span class="pill">Sem M.</span>' : ''}
          ${r.grantedMaestriaByManejo ? ' <span class="pill green" style="font-size:0.6rem; padding:0 4px;" title="Maestria concedida pelo Manejo de Arma (1ª etapa)">M★</span>' : ''}
          ${r.manejoInfo?.hasStep4Crit ? ' <span class="pill gold" style="font-size:0.6rem; padding:0 4px;" title="Manejo 4ª etapa: acesso ao efeito crítico do grupo">Crit✓</span>' : ''}
        </td>
        <td>
          <div style="display:flex; gap:3px; align-items:center; flex-wrap:wrap;">
            <button class="small cyan" onclick="rollWeaponAttack(${idx})" title="${esc(hitTip)}">1d20${fmtSign(r.hitBonus)}</button>
            <button class="quick-attr-btn ${isHitCustom ? 'custom' : ''}" onclick="openQuickAttrPopover(event, 'weaponHit', ${idx})" title="Escolher atributo de ataque">${hitAttrShort}</button>
            <button class="quick-attr-swap" onclick="quickToggleWeaponAttr(${idx}, 'hit')" title="Trocar rápido FOR ↔ DES no acerto">⇄</button>
            ${r.manejoInfo?.hasStep2D10 ? `<button class="small gold" style="padding:1px 5px; font-size:0.68rem;" onclick="rollWeaponManejoD10(${idx})" title="Manejo de Arma (2ª etapa): 1×/rodada soma +1d10 no ataque">+1d10</button>` : ''}
          </div>
        </td>
        <td>${dmgHtml}</td>
        <td class="num">${r.crit}${r.critExtraDice ? ` <span class="pill gold" style="font-size:0.6rem; padding:0 4px;">+${r.critExtraDice}d</span>` : ''}</td>
        <td>${esc(r.effectiveType || w.type || '-')}</td>
        <td class="small-text">${esc(w.props || '-')}${cursedPills ? `<div style="margin-top:2px; display:flex; gap:2px; flex-wrap:wrap;">${cursedPills}</div>` : ''}</td>
        <td><button class="small" onclick="openWeaponEditor(${idx})" title="Editar arma / Grau / Dano Manual">✏️</button></td>
      </tr>
    `;
  }).join('');

  const wb = calc.weaponBonuses || {};
  const wbSummary = [
    wb.allDice ? `${fmtSign(wb.allDice)} dado(s) dano (geral)` : '',
    wb.weaponDice ? `${fmtSign(wb.weaponDice)} dado(s) arma` : '',
    wb.techDmgDice ? `${fmtSign(wb.techDmgDice)} dado(s) técnica` : '',
    wb.techDmgFlat ? `${fmtSign(wb.techDmgFlat)} dano fixo téc.` : '',
    wb.unarmedDice ? `${fmtSign(wb.unarmedDice)} dado(s) desarmado` : '',
    wb.dieSteps ? `${fmtSign(wb.dieSteps)} passo(s) dado` : '',
    wb.extraDiceTerms?.length ? `+${wb.extraDiceTerms.join(' +')} extra` : '',
    wb.allDmg ? `${fmtSign(wb.allDmg)} dano fixo` : '',
    wb.allHit ? `${fmtSign(wb.allHit)} acerto` : '',
    wb.critBonus ? `Crit ${fmtSign(-wb.critBonus)}` : ''
  ].filter(Boolean);

  // Aura Elemental bar (when owned or Criatura Mística Âmbar)
  const auraBarHtml = calc.aura?.owned ? `
    <div class="combat-strip ${calc.aura.active ? 'aura-on' : ''}">
      <div style="display:flex; flex-wrap:wrap; align-items:center; gap:7px; flex:1; min-width:0;">
        <button class="small ${calc.aura.active ? 'success' : ''}" onclick="toggleAuraElemental()">${calc.aura.active ? '⚡ Aura Ativa' : 'Aura Desativada'}</button>
        <select style="width:auto; min-width:130px; padding:4px 8px;" onchange="setAuraElement(this.value)" title="Elemento da Aura Elemental">
          ${AURA_ELEMENTS.map(el => `<option value="${esc(el)}" ${calc.aura.element === el ? 'selected' : ''}>${esc(el)}</option>`).join('')}
        </select>
        ${calc.aura.aprimorada && calc.aura.active ? `<span class="pill gold">+${esc(calc.aura.bonusDie)} ${esc(calc.aura.element)}</span>` : ''}
        ${calc.aura.aprimorada && calc.aura.active ? `<span class="pill green">Resist.: ${esc(calc.aura.element)}</span>` : ''}
        ${calc.aura.absorcaoDice ? `<span class="pill cyan">Absorção: +${esc(calc.aura.absorcaoDice)}</span>` : ''}
      </div>
    </div>
  ` : '';

  // Toggleable combat stances / states owned by the character
  const stanceRx = /^(Postura\s+|Brutalidade$|Espírito de Luta$|Erguer Guarda$|Surto de Adrenalina$|Adrenalina Absoluta$|Ataque Inconsequente$|Foco no Inimigo$|Caçador de Feiticeiros$)/i;
  const aptStateRx = /^(Aura Impenetrável|Casulo de Energia|Aura Excessiva|Absorção Elemental|Abençoado pelas Faíscas Negras)$/i;
  const stanceChips = [];
  (c.specAbilities || []).forEach((sa, si) => {
    if (sa && stanceRx.test(sa.name)) {
      const isOn = sa.active !== false;
      stanceChips.push(`<span class="cond-chip ${isOn ? 'prop-on' : ''}" onclick="toggleItemActive('specAbility', ${si})" title="${esc(sa.desc || '')}">${isOn ? '✓ ' : ''}${esc(sa.name)}</span>`);
    }
  });
  (c.aptitudes || []).forEach((ap, ai) => {
    if (ap && aptStateRx.test(ap.name)) {
      const isOn = ap.active !== false;
      stanceChips.push(`<span class="cond-chip ${isOn ? 'prop-on' : ''}" onclick="toggleItemActive('aptitude', ${ai})" title="${esc(ap.desc || '')}">${isOn ? '✓ ' : ''}${esc(ap.name)}</span>`);
    }
  });
  const hasLutador = (calc.ownedSpecs || []).includes('Lutador');
  const hasNearbyShikiAb = (c.specAbilities || []).some(sa => sa && /^(Guarda Viva|Rede de Detecção)$/i.test(sa.name));
  const empDie = getEmpolgacaoDie(c);
  const tf = calc.trainingCombatFlags || {};
  const hasMald = !!calc.maldicaoManip?.active;
  const hasAnyTrainingBtn = tf.controleStep2 || tf.controleComplete || tf.potFisicoComplete || tf.lutaComplete || tf.lutaStep2 || (tf.trainedSkillsPerks || []).length > 0;
  const statesBarHtml = (stanceChips.length || hasLutador || hasNearbyShikiAb || hasMald || hasAnyTrainingBtn) ? `
    <div class="combat-strip">
      <div style="display:flex; flex-wrap:wrap; align-items:center; gap:6px; flex:1;">
        ${hasLutador ? `
          <span class="prop-chip-wrap" style="gap:3px;">
            <span class="small-text"><b>Empolgação:</b></span>
            <button class="small" style="padding:2px 6px;" onclick="setEmpolgacao(${(c.empolgacao || 1) - 1})">-</button>
            <span class="pill crimson">${c.empolgacao || 1}</span>
            <button class="small" style="padding:2px 6px;" onclick="setEmpolgacao(${(c.empolgacao || 1) + 1})">+</button>
            ${empDie ? `<button class="small gold" onclick="rollEmpolgacaoDie()">🎲 ${empDie}</button>` : ''}
          </span>
        ` : ''}
        ${hasNearbyShikiAb ? `
          <span class="prop-chip-wrap" style="gap:3px;">
            <span class="small-text"><b>Inv. ≤3m:</b></span>
            <button class="small" style="padding:2px 6px;" onclick="setNearbyShikis(${(c.nearbyShikis || 0) - 1})">-</button>
            <span class="pill cyan">${c.nearbyShikis || 0}</span>
            <button class="small" style="padding:2px 6px;" onclick="setNearbyShikis(${(c.nearbyShikis || 0) + 1})">+</button>
          </span>
        ` : ''}
        ${hasMald ? `
          <button class="small cyan" onclick="openMaldicaoEmergencialModal()">🌀 Emergencial</button>
          <button class="small gold" onclick="openMaldicaoBatchSummonModal('explosiva')">⚡ Explosiva</button>
          <button class="small crimson" onclick="openUzumakiModal()">🌑 Uzumaki</button>
        ` : ''}
        ${tf.controleStep2 ? `<button class="small cyan" onclick="useTrainingQuickAction('controle_temp')" title="Controle de Energia (2ª): +1d4+1 PE temporários ao iniciar combate">+1d4+1 PE Temp</button>` : ''}
        ${tf.controleComplete ? `<button class="small gold" onclick="useTrainingQuickAction('controle_round')" title="Controle de Energia (Completo): recupera ⌊Maestria/2⌋ PE no início da rodada">+${Math.floor(calc.maestria / 2)} PE/rod.</button>` : ''}
        ${tf.potFisicoComplete ? `<button class="small gold" onclick="useTrainingQuickAction('vigor_round')" title="Potencial Físico (Completo): recupera ⌊Maestria/2⌋ Vigor no início da rodada">+${Math.floor(calc.maestria / 2)} Vigor/rod.</button>` : ''}
        ${tf.lutaStep2 ? `<span class="pill cyan" title="Treino de Luta (2ª)">+2 Agarr./Derr./Emp.</span>` : ''}
        ${tf.lutaComplete ? `<span class="pill gold" title="Treino de Luta (Completo): 1×/rodada vantagem em Luta">Vant. Luta (1×/rod)</span>` : ''}
        ${(tf.trainedSkillsPerks || []).map(p => `<span class="pill" title="${p.step2Adv ? 'Vantagem 2×/descanso ' : ''}${p.step4Auto ? 'Sucesso auto 1×/cena ' : ''}${p.completeReroll5 ? 'Rerola <5 no d20' : ''}">🎯 ${esc(p.skill)}</span>`).join('')}
        ${stanceChips.join('')}
      </div>
    </div>
  ` : '';

  // Compact Allies & Companions panel on Combate
  const alliesCombatHtml = (calc.allies || []).length ? `
    <div class="card">
      <div class="card-title">
        <span>Aliados &amp; Companheiros (${calc.allies.length})</span>
        <div class="btn-pair">
          <span class="pill cyan" title="Limite pelo Grau (habilidades ignoram)">Ref. Grau: ${calc.allyGradeLimit}</span>
          <button class="small" onclick="switchPage('habilidades')">Gerenciar</button>
        </div>
      </div>
      <div class="ally-combat-grid">
        ${calc.allies.map((al, ai) => `
          <div class="item-box ${al.active ? 'active-box' : 'inactive-item'}" style="margin:0; padding:8px;">
            <div class="item-top" style="margin-bottom:3px;">
              <div>
                <b class="detail-link" onclick="openDetailModal('ally', ${ai})">${esc(al.name)} <span class="info-dot">ⓘ</span></b>
                <span class="pill cyan">${esc(al.type)}</span>
                <span class="pill gold">${esc(al.tierLabel)}</span>
              </div>
              <button class="small ${al.active ? 'success' : ''}" onclick="toggleAllyActive('${esc(al.id)}')">${al.active ? 'Ativo' : 'Off'}</button>
            </div>
            <div class="small-text">${esc(al.summary)}</div>
            ${al.active && al.actionFormula ? `
              <div style="margin-top:6px;">
                <button class="small ${al.actionKind === 'heal' ? 'success' : 'primary'}" onclick="useAllyActiveAbility(${ai})">🎲 ${esc(al.actionLabel)}${al.peCost ? ` (-${al.peCost} ${calc.isRestringido ? 'Vigor' : 'PE'})` : ''}</button>
              </div>
            ` : ''}
          </div>
        `).join('')}
      </div>
    </div>
  ` : '';

  return `
    <div class="grid-main">
      <div style="display:flex; flex-direction:column; gap:14px;">
        <div class="card">
          <div class="card-title">
            <span>Atributos</span>
            <span class="pill ${lvPtsLeft >= 0 ? 'cyan' : 'gold'}">Pts Nível: ${calc.levelAttrSpent} / Ref. ${calc.levelAttrBudget}</span>
          </div>
          <div class="attrs-grid">${attrsHtml}</div>
          <div class="small-text" style="margin-top:8px;">Ref.: a cada 4 níveis você ganha +2 pontos de atributo (p. 52). Clique no modificador para rolar.</div>
        </div>

        <div class="card">
          <div class="card-title">Classe de Armadura &amp; Derivados</div>
          <div class="grid-2" style="gap:8px; margin-bottom:10px;">
            <div class="item-box" style="margin:0">
              <div class="small-text" style="font-weight:700; margin-bottom:4px;">Breakdown CA (${calc.ca.total}) • RD: <b>${calc.rd}</b></div>
              <div class="muted" style="font-size:0.76rem; line-height:1.5;">
                Natural: 10<br/>Uniforme: +${calc.ca.uniform}<br/>Escudo: +${calc.ca.shield}<br/>
                Destreza: ${fmtSign(calc.ca.dex)}<br/>Auto/Talentos: ${fmtSign(calc.ca.extra - parseInt(c.caExtraManual || 0, 10))}<br/>
                <b>RD Geral:</b> ${calc.rd}${calc.rdFisicaExtra ? ` • <b>Fís.:</b> ${calc.rdFisica}` : ''}${calc.rdRangedExtra ? ` • <b>Dist.:</b> ${calc.rdRanged}` : ''}${calc.rdAlma ? ` • <b>Alma:</b> ${calc.rdAlma}` : ''}
              </div>
            </div>
            <div style="display:flex; flex-direction:column; gap:6px;">
              <div class="field"><label>CA Outros (Manual)</label><input type="number" value="${c.caExtraManual || 0}" onchange="setField('caExtraManual', +this.value||0)" /></div>
              <div class="field"><label>RD Outros (Manual)</label><input type="number" value="${c.rdManual || 0}" onchange="setField('rdManual', +this.value||0)" /></div>
              <div class="field"><label>Iniciativa Outros</label><input type="number" value="${c.iniciativaManual || 0}" onchange="setField('iniciativaManual', +this.value||0)" /></div>
              <div class="field"><label>Movimento Outros (m)</label><input type="number" step="1.5" value="${c.movimentoManual || 0}" onchange="setField('movimentoManual', +this.value||0)" /></div>
            </div>
          </div>

          <div class="item-box" style="margin:0 0 10px;">
            <div class="small-text" style="font-weight:700; margin-bottom:5px;">Progressão de PV (${calc.pvMax}) &amp; ${calc.isRestringido ? 'Vigor' : 'PE'} (${calc.peMax})</div>
            <div class="muted" style="font-size:0.74rem; line-height:1.45; margin-bottom:7px;">
              <b>PV:</b> ${esc((calc.derivedSources.pvMax || []).join(' • ') || `${calc.pvMax}`)}<br/>
              <b>${calc.isRestringido ? 'Vigor' : 'PE'}:</b> ${esc((calc.derivedSources.peMax || []).join(' • ') || `${calc.peMax}`)}
            </div>
            <div class="grid-2" style="gap:6px;">
              <div class="field"><label>PV Outros (Manual)</label><input type="number" value="${c.pvManual || 0}" onchange="setField('pvManual', +this.value||0)" /></div>
              <div class="field"><label>${calc.isRestringido ? 'Vigor' : 'PE'} Outros (Manual)</label><input type="number" value="${c.peManual || 0}" onchange="setField('peManual', +this.value||0)" /></div>
            </div>
          </div>

          <div class="grid-2" style="gap:8px;">
            <div class="item-box" style="margin:0">
              <div class="small-text" style="font-weight:700; margin-bottom:6px;">Testes de Morte</div>
              <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
                <span class="small-text">Sucessos:</span>
                <span>${[0, 1, 2].map(i => `<input type="checkbox" ${c.deathSaves?.success?.[i] ? 'checked' : ''} onchange="toggleDeathSave('success',${i})" />`).join(' ')}</span>
              </div>
              <div style="display:flex; justify-content:space-between;">
                <span class="small-text">Fracassos:</span>
                <span>${[0, 1, 2].map(i => `<input type="checkbox" ${c.deathSaves?.fail?.[i] ? 'checked' : ''} onchange="toggleDeathSave('fail',${i})" />`).join(' ')}</span>
              </div>
              ${calc.trainingRollPerks?.resistenciaIgnoreDeath ? (() => {
                const rdLeft = getCargaLeft(c, 'resist_death', 1);
                return `<div style="margin-top:6px;"><button class="small ${rdLeft > 0 ? 'gold' : ''}" style="width:100%; font-size:0.68rem; padding:3px 6px;" onclick="toggleResistDeathIgnore()" title="Treino de Resistência (Completo): 1×/cena ignora a 1ª falha em Teste de Morte">${rdLeft > 0 ? '🛡️ 1×/cena: Ignorar 1ª Falha (Treino Resist.)' : '✓ 1ª Falha já ignorada nesta cena'}</button></div>`;
              })() : ''}
            </div>
            <div class="item-box" style="margin:0">
              <div class="small-text" style="font-weight:700; margin-bottom:6px;">Dados de Vida</div>
              ${['d12', 'd10', 'd8'].map(d => {
                const max = calc.hitDice[d];
                const spent = c.hitDiceSpent?.[d] || 0;
                const avail = Math.max(0, max - spent);
                return `<div style="display:flex; justify-content:space-between; align-items:center; font-size:0.78rem; margin-bottom:3px;">
                  <span><b>${d}</b>: ${avail}/${max}</span>
                  ${max > 0 ? `<button class="small" onclick="spendHitDie('${d}')">Rolar 1${d}</button>` : '<span class="small-text">—</span>'}
                </div>`;
              }).join('')}
            </div>
          </div>
        </div>
      </div>

      <div style="display:flex; flex-direction:column; gap:14px;">
        <div class="card">
          <div class="card-title" style="flex-wrap:wrap; gap:6px;">
            <span>Registro Rápido de Armas &amp; Ataques</span>
            <div class="btn-pair">
              <button class="small cyan" onclick="openCatalogModal('weapons')">+ Do Livro</button>
              <button class="small primary" onclick="openWeaponEditor(null)">+ Criar Arma</button>
              ${!hasUnarmed ? `<button class="small" onclick="addUnarmedWeapon()">+ Punhos</button>` : ''}
              <button class="small" onclick="switchPage('inventario')">Gerenciar Arsenal</button>
            </div>
          </div>
          ${renderQuickCombatBar(c, calc)}
          ${wbSummary.length ? `<div class="item-box" style="margin:0 0 8px; padding:6px 10px; border-color:rgba(16,185,129,0.4);"><div class="small-text"><b style="color:var(--text-green);">Bônus Ativos de Combate:</b> ${esc(wbSummary.join(' • '))}${wb.sources?.length ? ` <span style="opacity:0.8;">(${esc(wb.sources.join(' | '))})</span>` : ''}</div></div>` : ''}
          <div style="overflow-x:auto;">
            <table class="data-table">
              <thead><tr><th>Arma</th><th>Acerto</th><th>Dano</th><th>Crit</th><th>Tipo</th><th>Propriedades</th><th></th></tr></thead>
              <tbody>${weaponsRows}${calc.shieldAttack ? (() => {
                const sa = calc.shieldAttack;
                return `<tr class="virtual-weapon-row"><td><b>🛡️ Ataque com Escudo (${esc(sa.name)})</b> <span class="pill gold">${esc(sa.propLabel)}</span></td><td><button class="small cyan" onclick="rollExpression('Ataque com Escudo (${escAttr(sa.name)})', '1d20${fmtSign(sa.hitBonus)}')">1d20${fmtSign(sa.hitBonus)}</button></td><td><div style="display:flex; gap:4px; align-items:center; flex-wrap:wrap;"><button class="small" onclick="rollExpression('Escudo (${escAttr(sa.name)} — Dano)', '${escAttr(sa.dmgFormula)}', 'normal')">${esc(sa.dmgFormula)}</button><button class="small crimson" onclick="rollExpression('Escudo (${escAttr(sa.name)} — Crítico)', '${escAttr(sa.critDmgFormula)}', 'normal')">💥 ${esc(sa.critDmgFormula)}</button></div></td><td class="num">20</td><td>Impacto</td><td class="small-text">LB p. 176 (${esc(sa.propLabel)})</td><td></td></tr>`;
              })() : ''}${calc.albatrozActive ? (() => {
                const albSkill = c.originChoices?.albatrozSkill === 'Feitiçaria' ? 'Feitiçaria' : 'Pontaria';
                const albAttr = albSkill === 'Feitiçaria' ? (c.technique?.keyAttr || 'int') : 'des';
                const albHit = (calc.skills[albSkill]?.total || 0) + (calc.weaponBonuses?.allHit || 0);
                const albFlat = (calc.attrs[albAttr]?.mod || 0) + (calc.weaponBonuses?.allDmg || 0);
                const albDmg = `3d10${albFlat ? fmtSign(albFlat) : ''}`;
                const albCrit = `6d10${albFlat ? fmtSign(albFlat) : ''}`;
                return `<tr class="virtual-weapon-row"><td><b>Canhão Imbuído (Modo: Albatroz)</b> <span class="pill crimson">Ativo</span></td><td><div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;"><button class="small cyan" onclick="rollExpression('Canhão Imbuído (${albSkill})', '1d20${fmtSign(albHit)}')">1d20${fmtSign(albHit)}</button><select style="width:auto;padding:2px 4px;font-size:0.7rem;" onchange="setOriginChoicePath('albatrozSkill', this.value)"><option value="Pontaria" ${albSkill==='Pontaria'?'selected':''}>Pontaria</option><option value="Feitiçaria" ${albSkill==='Feitiçaria'?'selected':''}>Feitiçaria</option></select></div></td><td><div style="display:flex;gap:4px;flex-wrap:wrap;"><button class="small" onclick="rollExpression('Canhão Imbuído (Dano)', '${albDmg}', 'normal')">${albDmg}</button><button class="small crimson" onclick="rollExpression('Canhão Imbuído (Crítico)', '${albCrit}', 'normal')">💥 ${albCrit}</button></div></td><td class="num">20</td><td>Perfurante</td><td class="small-text">Canhão de Mão +2 nív. (30/90m, 3m raio)</td><td><button class="small" onclick="sustainTechSkill('Modo: Albatroz', 2)" title="Sustentar 2 PE/rodada">-2 PE</button></td></tr>`;
              })() : ''}${calc.armaNatural ? `<tr><td><b>Arma Natural (Anatomia)</b> <span class="pill gold">Auto</span></td><td><button class="small cyan" onclick="rollExpression('Arma Natural (Acerto)','1d20${fmtSign((calc.skills['Luta']?.total||0))}')">1d20${fmtSign((calc.skills['Luta']?.total||0))}</button></td><td><button class="small" onclick="rollExpression('Arma Natural (Dano)','${calc.armaNatural.dmg}${fmtSign(calc.attrs[calc.armaNatural.attr]?.mod||0)}','normal')">${calc.armaNatural.dmg}${fmtSign(calc.attrs[calc.armaNatural.attr]?.mod||0)}</button></td><td class="num">20</td><td>${esc(calc.armaNatural.type)}</td><td class="small-text">Anatomia (${calc.armaNatural.attr.toUpperCase()})</td><td></td></tr>` : ''}${!weaponsRows && !calc.armaNatural && !calc.albatrozActive && !calc.shieldAttack ? '<tr><td colspan="7" class="muted">Nenhuma arma cadastrada. Adicione acima ou em Inventário &amp; Arsenal.</td></tr>' : ''}</tbody>
            </table>
          </div>
          ${!wbSummary.length && wb.sources?.length ? `<div class="small-text" style="margin-top:6px;"><b>Bônus automáticos de combate:</b> ${esc(wb.sources.join(' • '))}</div>` : ''}
        </div>

        ${alliesCombatHtml}

        <div class="card">
          <div class="card-title">Testes de Resistência &amp; Perícias Principais</div>
          <div class="skills-cols">
            ${['Fortitude', 'Reflexos', 'Vontade', 'Astúcia', 'Luta', 'Pontaria', 'Feitiçaria', 'Percepção'].map(name => renderSkillRow(calc.skills[name])).join('')}
          </div>
        </div>

        <div class="card">
          <div class="card-title">Maestrias &amp; Características Gerais</div>
          <div class="grid-2">
            <div class="field"><label>Maestrias (Armas, Escudos, Kits)</label><textarea oninput="setFieldLive('maestriasNote', this.value)">${esc(c.maestriasNote || calc.specDef.equipMaestrias)}</textarea></div>
            <div class="field"><label>Características &amp; Anotações de Combate</label><textarea oninput="setFieldLive('caracteristicasNote', this.value)" placeholder="Resistências, sentidos, passivas...">${esc(c.caracteristicasNote || '')}</textarea></div>
          </div>
        </div>
      </div>
    </div>
  `;
}

// ---------------- PAGE 2: PERÍCIAS ----------------
function renderSkillRow(sk) {
  const c = currentChar();
  const idx = SKILLS_DEF.findIndex(s => s.name === sk.rawName);
  const badge = sk.state === 'especialista' ? 'E' : sk.state === 'maestria' ? 'T' : '—';
  const cls = sk.state === 'especialista' ? 'especialista' : sk.state === 'maestria' ? 'maestria' : '';
  const isLuta = sk.rawName === 'Luta';
  const isMental = sk.attr === 'int' || sk.attr === 'sab';
  const masterSkills = (typeof getSharedPuppetContext === 'function') ? getSharedPuppetContext(c)?.mentalSkills : null;
  const masterBonus = (isMental && masterSkills && masterSkills[sk.rawName] !== undefined) ? masterSkills[sk.rawName] : null;
  const attrShort = (sk.attrLabel || sk.attr.toUpperCase());
  return `
    <div class="skill-row ${sk.isTR ? 'tr-skill' : ''}" title="${esc(sk.sources.join(' | '))}">
      <div class="skill-left">
        <button class="small skill-state-btn ${cls}" onclick="cycleSkillStateIdx(${idx})" title="Alternar: Não Treinado → T (Maestria) → E (Especialista)">${badge}</button>
        <div style="min-width:0;">
          <div style="font-size:0.83rem; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
            ${esc(sk.name)} ${sk.isTR ? '<span class="pill crimson" style="font-size:0.6rem; padding:1px 5px;">TR</span>' : ''}${sk.disadvantage ? ' <span class="pill gold" style="font-size:0.58rem; padding:0 4px;" title="Desvantagem (Restrição Congênita)">DESV.</span>' : ''}
          </div>
          <div class="small-text" style="display:flex; align-items:center; gap:3px; flex-wrap:wrap;">
            <button class="quick-attr-btn ${sk.isAttrCustom ? 'custom' : ''}" onclick="openQuickAttrPopover(event, 'skill', ${idx})" title="Trocar atributo base desta perícia (padrão: ${(sk.defaultAttr || sk.attr).toUpperCase()})">${esc(attrShort)}</button>
            <span>(${fmtSign(sk.attrMod)}) • ½Nív +${sk.halfLevel}${sk.autoB ? ` • Auto ${fmtSign(sk.autoB)}` : ''}${sk.pen ? ` • Pen ${sk.pen}` : ''}</span>
          </div>
        </div>
      </div>
      <div class="skill-right">
        ${isLuta ? `<button class="quick-attr-swap luta-swap" onclick="toggleLutaQuickAttr()" title="Alternar rápido FOR ↔ DES em Luta (1 clique)">${sk.attr.toUpperCase()} ⇄</button>` : ''}
        ${masterBonus !== null ? `<button class="small cyan" style="padding:2px 5px; font-size:0.68rem;" onclick="rollWithMasterSkill('${escAttr(sk.rawName)}')" title="Visão compartilhada: rolar usando ${sk.name} do Mestre (${fmtSign(masterBonus)})">👁️ ${fmtSign(masterBonus)}</button>` : ''}
        <input class="skill-outros" type="number" value="${sk.outros}" title="Bônus Manual / Outros" onchange="setSkillOutrosIdx(${idx}, +this.value||0)" />
        <div class="skill-roll" onclick="rollSkillIdx(${idx})">${fmtSign(sk.total)}</div>
      </div>
    </div>
  `;
}

// ---------------- QUICK 1-CLICK ATTRIBUTE SWAP & POPOVER + TRAINING ACTIONS ----------------
function closeQuickAttrPopover() {
  const el = document.getElementById('quickAttrPopover');
  if (el) el.remove();
}
function toggleLutaQuickAttr() {
  const c = currentChar();
  if (!c) return;
  const calc = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c));
  const curAttr = calc.skills?.['Luta']?.attr || 'for';
  const nextAttr = curAttr === 'des' ? 'for' : 'des';
  c.skillAttrOverrides = c.skillAttrOverrides || {};
  c.skillAttrOverrides['Luta'] = nextAttr;
  c.lutaAttr = nextAttr;
  renderApp();
}
function setSkillAttrOverride(skillIdx, attrKey) {
  const c = currentChar();
  const skDef = SKILLS_DEF[skillIdx];
  if (!c || !skDef) return;
  c.skillAttrOverrides = c.skillAttrOverrides || {};
  if (!attrKey || attrKey === 'default') {
    delete c.skillAttrOverrides[skDef.name];
    if (skDef.name === 'Luta') c.lutaAttr = 'auto';
  } else {
    c.skillAttrOverrides[skDef.name] = attrKey;
    if (skDef.name === 'Luta') c.lutaAttr = (attrKey === 'for' || attrKey === 'des') ? attrKey : 'auto';
  }
  closeQuickAttrPopover();
  renderApp();
}
function quickToggleWeaponAttr(wIdx, target = 'hit') {
  const c = currentChar();
  const w = c?.weapons?.[wIdx];
  if (!c || !w) return;
  const calc = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c));
  const r = computeWeaponRoll(w, c, calc);
  if (target === 'dmg') {
    const cur = r.dmgAttrKey || r.attrKey || 'for';
    w.dmgAttr = cur === 'des' ? 'for' : 'des';
  } else {
    const cur = r.attrKey || 'for';
    w.attr = cur === 'des' ? 'for' : 'des';
  }
  closeQuickAttrPopover();
  renderApp();
}
function setWeaponQuickAttr(wIdx, target, attrKey) {
  const c = currentChar();
  const w = c?.weapons?.[wIdx];
  if (!w) return;
  if (target === 'dmg') w.dmgAttr = (!attrKey || attrKey === 'same') ? 'same' : attrKey;
  else w.attr = (!attrKey || attrKey === 'auto') ? 'auto' : attrKey;
  closeQuickAttrPopover();
  renderApp();
}
function openQuickAttrPopover(ev, kind, idx) {
  if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
  const existing = document.getElementById('quickAttrPopover');
  if (existing && existing.dataset.key === `${kind}:${idx}`) { closeQuickAttrPopover(); return; }
  closeQuickAttrPopover();
  const c = currentChar();
  if (!c) return;
  const calc = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c));
  let curVal = '';
  let resetLabel = '↺ Padrão';
  let resetAttr = 'default';
  let titleTxt = 'Atributo';
  let onPick = (ak) => '';
  if (kind === 'skill') {
    const skDef = SKILLS_DEF[idx];
    if (!skDef) return;
    curVal = c.skillAttrOverrides?.[skDef.name] || '';
    resetLabel = `↺ Padrão (${skDef.attr.toUpperCase()})`;
    resetAttr = 'default';
    titleTxt = skDef.name;
    onPick = (ak) => `setSkillAttrOverride(${idx}, '${ak}')`;
  } else if (kind === 'weaponHit') {
    const w = c.weapons?.[idx];
    if (!w) return;
    curVal = w.attr || 'auto';
    resetLabel = '↺ Auto (FOR/DES)';
    resetAttr = 'auto';
    titleTxt = `${w.name} — Acerto`;
    onPick = (ak) => `setWeaponQuickAttr(${idx}, 'hit', '${ak}')`;
  } else if (kind === 'weaponDmg') {
    const w = c.weapons?.[idx];
    if (!w) return;
    curVal = w.dmgAttr || 'same';
    resetLabel = '↺ = Acerto';
    resetAttr = 'same';
    titleTxt = `${w.name} — Dano`;
    onPick = (ak) => `setWeaponQuickAttr(${idx}, 'dmg', '${ak}')`;
  }
  const pop = document.createElement('div');
  pop.id = 'quickAttrPopover';
  pop.className = 'quick-attr-popover';
  pop.dataset.key = `${kind}:${idx}`;
  pop.innerHTML = `
    <div class="qap-head"><span>${esc(titleTxt)}</span><button class="small" style="padding:0 5px;" onclick="closeQuickAttrPopover()">✕</button></div>
    <div class="qap-grid">
      ${ATTRS.map(a => {
        const mod = calc.attrs[a.key]?.mod ?? 0;
        const active = curVal === a.key;
        return `<button class="small ${active ? 'primary' : ''}" onclick="${onPick(a.key)}">${a.short} <span>${fmtSign(mod)}</span></button>`;
      }).join('')}
    </div>
    <button class="small" style="width:100%; margin-top:5px;" onclick="${onPick(resetAttr)}">${esc(resetLabel)}</button>
  `;
  document.body.appendChild(pop);
  const rect = ev?.currentTarget?.getBoundingClientRect?.() || { left: 16, bottom: 80, top: 60 };
  const vw = window.innerWidth || 1024;
  const vh = window.innerHeight || 768;
  const pw = Math.min(230, vw - 16);
  pop.style.width = `${pw}px`;
  const left = clamp(rect.left, 8, Math.max(8, vw - pw - 8));
  const estH = 145;
  const top = (rect.bottom + estH > vh - 8 && rect.top > estH + 8) ? (rect.top - estH - 4) : Math.min(vh - estH - 8, rect.bottom + 4);
  pop.style.left = `${left}px`;
  pop.style.top = `${Math.max(8, top)}px`;
  setTimeout(() => {
    const onDocClick = (e) => {
      if (!pop.contains(e.target)) { closeQuickAttrPopover(); document.removeEventListener('click', onDocClick); }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') { closeQuickAttrPopover(); document.removeEventListener('keydown', onKey); }
    };
    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onKey);
  }, 0);
}
function rollWeaponManejoD10(idx) {
  const c = currentChar();
  const w = c?.weapons?.[idx];
  if (!w) return;
  const calc = computeSheetFull(c);
  const r = computeWeaponRoll(w, c, calc);
  rollExpression(`${w.name} — Manejo (+1d10)`, `1d20${fmtSign(r.hitBonus)}+1d10`, null, { critThreshold: r.crit || 20 });
}
function useTrainingQuickAction(action) {
  const c = currentChar();
  const calc = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c));
  if (action === 'controle_temp') {
    const gained = rollExpression('Controle de Energia (2ª) — PE Temp', '1d4+1', 'normal') || 2;
    c.peTemp = (parseInt(c.peTemp || 0, 10) || 0) + gained;
    renderApp();
    showNoticeToast('PE Temporários!', `+${gained} PE temp (Controle de Energia).`, 'success');
  } else if (action === 'controle_round') {
    const rec = Math.floor(calc.maestria / 2);
    c.peCur = clamp((c.peCur || 0) + rec, 0, calc.peMax);
    renderApp();
    showNoticeToast('Controle de Energia!', `+${rec} PE recuperado(s) no início da rodada.`, 'success');
  } else if (action === 'vigor_round') {
    const rec = Math.floor(calc.maestria / 2);
    c.peCur = clamp((c.peCur || 0) + rec, 0, calc.peMax);
    renderApp();
    showNoticeToast('Potencial Físico!', `+${rec} Vigor recuperado(s) no início da rodada.`, 'success');
  }
}

// ---------------- UNIVERSAL SKILL PICKER MODAL (v2.9) ----------------
let skillPickerState = null;

function openSkillPickerModal(opts = {}) {
  const c = currentChar();
  if (!c) return;
  skillPickerState = {
    title: opts.title || 'Escolher / Melhorar Perícia',
    desc: opts.desc || 'Selecione as perícias desejadas.',
    mode: opts.mode || 'upgrade', // 'maestria' | 'especialista' | 'upgrade' | 'any'
    count: Math.max(1, parseInt(opts.count || 1, 10) || 1),
    allowedSkills: Array.isArray(opts.allowedSkills) ? opts.allowedSkills : null,
    excludeSkills: Array.isArray(opts.excludeSkills) ? opts.excludeSkills : [],
    allowDefer: opts.allowDefer !== false,
    pendingId: opts.pendingId || null,
    picked: [],
    search: '',
    onApply: typeof opts.onApply === 'function' ? opts.onApply : null,
    onReturnCancel: typeof opts.onReturnCancel === 'function' ? opts.onReturnCancel : null
  };
  renderSkillPickerModal();
}

function getEligiblePickerSkills(c, st) {
  return SKILLS_DEF.filter(sd => {
    if (st.allowedSkills && !st.allowedSkills.includes(sd.name)) return false;
    if (st.excludeSkills && st.excludeSkills.includes(sd.name)) return false;
    const cur = c.skills?.[sd.name] || 'none';
    if (st.mode === 'maestria') return cur === 'none';
    if (st.mode === 'especialista') return cur === 'maestria' && !sd.noEspec;
    if (st.mode === 'upgrade') return cur === 'none' || (cur === 'maestria' && !sd.noEspec);
    return true;
  });
}

function toggleSkillPickerChoice(skName) {
  if (!skillPickerState) return;
  const pos = skillPickerState.picked.indexOf(skName);
  if (pos >= 0) skillPickerState.picked.splice(pos, 1);
  else if (skillPickerState.picked.length < skillPickerState.count) skillPickerState.picked.push(skName);
  else if (skillPickerState.count === 1) skillPickerState.picked = [skName];
  renderSkillPickerModal();
}

function cancelSkillPickerModal() {
  const cb = skillPickerState?.onReturnCancel;
  skillPickerState = null;
  if (cb) cb();
  else closeOverlay();
}

function deferSkillPickerModal() {
  const c = currentChar();
  const st = skillPickerState;
  if (c && st) {
    c.pendingLevelClaims = Array.isArray(c.pendingLevelClaims) ? c.pendingLevelClaims : [];
    const pid = st.pendingId || ('skp_' + Date.now());
    if (!c.pendingLevelClaims.some(x => x && x.id === pid)) {
      c.pendingLevelClaims.push({
        id: pid,
        level: c.level || 1,
        kind: 'skillGrant',
        mode: st.mode,
        count: st.count,
        allowedSkills: st.allowedSkills,
        excludeSkills: st.excludeSkills,
        title: st.title,
        desc: st.desc,
        targetTab: 'pericias'
      });
    }
    saveCharacters();
  }
  skillPickerState = null;
  closeOverlay();
  renderApp();
  showNoticeToast('Salvo em Perícias!', 'Você pode concluir esta escolha pelo alerta 🔔 na aba Perícias.', 'info');
}

function confirmSkillPickerModal() {
  const c = currentChar();
  const st = skillPickerState;
  if (!c || !st) return;
  if (st.picked.length < st.count) {
    showNoticeToast('Seleção incompleta', `Escolha ${st.count} perícia(s) antes de confirmar.`, 'info');
    return;
  }
  c.skills = c.skills || {};
  if (st.mode !== 'any') {
    st.picked.forEach(skName => {
      const sd = SKILLS_DEF.find(s => s.name === skName);
      const cur = c.skills[skName] || 'none';
      if (st.mode === 'maestria') c.skills[skName] = cur === 'especialista' ? 'especialista' : 'maestria';
      else if (st.mode === 'especialista') { if (!sd?.noEspec) c.skills[skName] = 'especialista'; }
      else if (st.mode === 'upgrade') {
        if (cur === 'none') c.skills[skName] = 'maestria';
        else if (cur === 'maestria' && !sd?.noEspec) c.skills[skName] = 'especialista';
      }
    });
  }
  const cb = st.onApply;
  const pickedCopy = [...st.picked];
  const pid = st.pendingId;
  skillPickerState = null;
  if (pid) _removePendingById(c, pid);
  if (cb) {
    cb(pickedCopy);
    return;
  }
  saveCharacters();
  closeOverlay();
  renderApp();
  showNoticeToast('Perícia(s) atualizada(s)!', pickedCopy.join(', '), 'success');
}

function renderSkillPickerModal() {
  const c = currentChar();
  const st = skillPickerState;
  if (!c || !st) return;
  const calc = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c));
  const eligible = getEligiblePickerSkills(c, st);
  const q = normalizePt(st.search || '');
  const filtered = eligible.filter(sd => !q || normalizePt(sd.name).includes(q));
  const modeLabel = st.mode === 'especialista' ? 'Evoluir para Especialista (E)' : st.mode === 'maestria' ? 'Nova Maestria (T)' : st.mode === 'upgrade' ? 'Aprender (T) ou Evoluir (E)' : 'Selecionar';
  const done = st.picked.length >= st.count;
  openOverlay(`
    <div class="overlay-view" style="max-width:720px; margin:0 auto;">
      <div class="overlay-header">
        <h2>🎯 ${esc(st.title)}</h2>
        <button class="small" onclick="cancelSkillPickerModal()">Cancelar ✕</button>
      </div>
      <div class="overlay-body">
        <p class="small-text" style="margin-top:0;">${esc(st.desc)}</p>
        <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-bottom:10px;">
          <span class="pill cyan">${esc(modeLabel)}</span>
          <span class="pill ${done ? 'green' : 'gold'}">Selecionadas: ${st.picked.length} / ${st.count}</span>
          <input type="text" style="flex:1 1 180px;" placeholder="Filtrar perícia..." value="${esc(st.search)}" oninput="skillPickerState.search=this.value; renderSkillPickerModal();" />
        </div>
        <div class="skill-chip-grid">
          ${filtered.map(sd => {
            const cur = c.skills?.[sd.name] || 'none';
            const sel = st.picked.includes(sd.name);
            const stLbl = cur === 'especialista' ? 'E' : cur === 'maestria' ? 'T' : '—';
            const tot = calc.skills?.[sd.name]?.total ?? 0;
            return `<button type="button" class="skill-chip ${sel ? 'selected' : ''}" onclick="toggleSkillPickerChoice('${escAttr(sd.name)}')">
              <span class="sc-badge ${cur}">${stLbl}</span>
              <span class="sc-name">${esc(sd.editableName ? (c.customSkillNames?.[sd.slotKey] || sd.name) : sd.name)}</span>
              <span class="small-text">${sd.attr.toUpperCase()} ${fmtSign(tot)}</span>
            </button>`;
          }).join('') || '<div class="muted">Nenhuma perícia elegível encontrada.</div>'}
        </div>
        <div class="overlay-footer">
          <button onclick="cancelSkillPickerModal()">Cancelar</button>
          ${st.allowDefer ? `<button class="gold" onclick="deferSkillPickerModal()">⏳ Pegar depois</button>` : ''}
          <button class="primary" ${done ? '' : 'disabled'} onclick="confirmSkillPickerModal()">Confirmar (${st.picked.length}/${st.count}) ✓</button>
        </div>
      </div>
    </div>
  `);
}

function renderPagePericias(c, calc) {
  return `
    <div class="card">
      <div class="card-title" style="flex-wrap:wrap; gap:6px;">
        <span>Todas as Perícias (28 Perícias da Ficha v2.0)</span>
        <div class="btn-pair">
          <button class="small gold" onclick="openSkillPickerModal({ title: 'Aprender / Melhorar Perícia', desc: 'Escolha uma perícia para ganhar Maestria (T) ou evoluir para Especialista (E).', mode: 'upgrade', count: 1, allowDefer: false })">🎯 Aprender / Melhorar</button>
          <span class="small-text">Mod + ⌊Nív/2⌋ (+${calc.halfLevel}) + T (+${calc.maestria}) + E (+${Math.floor(calc.maestria / 2)})</span>
        </div>
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:10px; margin-bottom:12px; align-items:center;">
        <span class="pill crimson">Especialização: ${esc(calc.specDef.fixedSkills.join(', '))} (${esc(calc.specDef.skillChoicesHint)})</span>
        <button class="small cyan" onclick="applySpecSkills()">Aplicar Maestrias Fixas</button>
        <div style="display:flex; align-items:center; gap:6px; margin-left:auto; flex-wrap:wrap;">
          <span class="small-text">Perícias extras (p. 305):</span>
          <select style="width:auto;" onchange="setField('skillExtraSourceAttr', this.value)">
            <option value="int" ${c.skillExtraSourceAttr !== 'sab' ? 'selected' : ''}>INT (${fmtSign(calc.attrs.int.mod)})</option>
            <option value="sab" ${c.skillExtraSourceAttr === 'sab' ? 'selected' : ''}>SAB (${fmtSign(calc.attrs.sab.mod)})</option>
          </select>
          <span class="pill green">+${calc.extraSkillsFromAttr} maestrias livres</span>
        </div>
      </div>
      <div class="skills-cols">${Object.values(calc.skills).map(renderSkillRow).join('')}</div>
      <div style="margin-top:14px;" class="grid-3">
        <div class="field"><label>Nome do Ofício 2</label><input type="text" value="${esc(c.customSkillNames?.oficio2 || 'Ofício (Ferreiro)')}" oninput="setCustomSkillName('oficio2', this.value)" /></div>
        <div class="field"><label>Nome do Ofício 3</label><input type="text" value="${esc(c.customSkillNames?.oficio3 || 'Ofício (Canalizador)')}" oninput="setCustomSkillName('oficio3', this.value)" /></div>
        <div class="field"><label>Nome do Ofício 4</label><input type="text" value="${esc(c.customSkillNames?.oficio4 || 'Ofício (Alquimista)')}" oninput="setCustomSkillName('oficio4', this.value)" /></div>
      </div>
    </div>
  `;
}

// ---------------- PAGE 3: HABILIDADES & TALENTOS ----------------
function renderPageHabilidades(c, calc) {
  const origDef = ORIGINS[c.origin] || ORIGINS['Inato'];
  const oc = c.originChoices || {};

  let origConfigHtml = `<p class="muted" style="margin-top:0">${esc(origDef.summary)}</p>`;
  if (origDef.attrMode === 'pick2and1') {
    origConfigHtml += `
      <div class="grid-2" style="margin-bottom:8px;">
        <div class="field"><label>Bônus +2 em:</label><select onchange="setOriginChoice('attrPlus2', this.value)">${ATTRS.map(a => `<option value="${a.key}" ${oc.attrPlus2 === a.key ? 'selected' : ''}>${a.name}</option>`).join('')}</select></div>
        <div class="field"><label>Bônus +1 em:</label><select onchange="setOriginChoice('attrPlus1', this.value)">${ATTRS.map(a => `<option value="${a.key}" ${oc.attrPlus1 === a.key ? 'selected' : ''}>${a.name}</option>`).join('')}</select></div>
      </div>
    `;
  } else if (origDef.attrMode === 'clan') {
    const clanDef = CLANS[c.clan] || CLANS['Clã Gojo'];
    const pair = clanDef.attrPair || ATTRS.map(a => a.key);
    origConfigHtml += `
      <div class="grid-3" style="margin-bottom:8px;">
        <div class="field"><label>Clã Herdado</label><select onchange="setField('clan', this.value)">${Object.keys(CLANS).map(cl => `<option ${c.clan === cl ? 'selected' : ''}>${cl}</option>`).join('')}</select></div>
        <div class="field"><label>Bônus +2 Clã</label><select onchange="setOriginChoice('attrPlus2', this.value)">${pair.map(k => `<option value="${k}" ${oc.attrPlus2 === k ? 'selected' : ''}>${k.toUpperCase()}</option>`).join('')}</select></div>
        ${!clanDef.attrPair
          ? `<div class="field"><label>Bônus +1 Clã</label><select onchange="setOriginChoice('attrPlus1', this.value)">${ATTRS.map(a => `<option value="${a.key}" ${oc.attrPlus1 === a.key ? 'selected' : ''}>${a.name}</option>`).join('')}</select></div>`
          : `<div class="field"><label>Bônus +1 Clã</label><input type="text" disabled value="${(pair.find(x => x !== (oc.attrPlus2 || pair[0])) || '').toUpperCase()}" /></div>`}
      </div>
      <div class="small-text">${esc(clanDef.desc)}</div>
    `;
  } else if (origDef.attrMode === 'restringido') {
    origConfigHtml += `
      <div class="grid-3" style="margin-bottom:8px;">
        <div class="field"><label>+Extra FOR (Ref. 0–2)</label><input type="number" min="0" value="${oc.restringidoPlus?.for ?? 1}" onchange="setRestringidoPlus('for', +this.value)" /></div>
        <div class="field"><label>+Extra DES (Ref. 0–2)</label><input type="number" min="0" value="${oc.restringidoPlus?.des ?? 1}" onchange="setRestringidoPlus('des', +this.value)" /></div>
        <div class="field"><label>+Extra CON (Ref. 0–2)</label><input type="number" min="0" value="${oc.restringidoPlus?.con ?? 0}" onchange="setRestringidoPlus('con', +this.value)" /></div>
      </div>
    `;
  } else if (origDef.attrMode === 'pick4') {
    const used = ATTRS.reduce((s, a) => s + (oc.pick4?.[a.key] || 0), 0);
    origConfigHtml += `
      <div class="small-text" style="margin-bottom:6px;">Ref. do livro: 4 pontos (máx +3 no mesmo atributo) — Usados: <b>${used}</b> / Ref. 4</div>
      <div class="grid-3" style="gap:6px; margin-bottom:8px;">
        ${ATTRS.map(a => `<div class="field"><label>${a.short}</label><input type="number" min="0" value="${oc.pick4?.[a.key] || 0}" onchange="setPickMap('pick4', '${a.key}', Math.max(0,+this.value||0))" /></div>`).join('')}
      </div>
      <div class="item-box" style="margin:6px 0 0;"><div class="small-text"><b>Empenho Implacável (p. 39):</b> Nív 1: +1 talento/aptidão • Nív 3: +1 em 3 perícias • Nív 6/15/19: +1 hab. espec. • Nív 10/19: +1 talento/aptidão • Nív 13: +2 em 2 perícias • Nív 17: +3 em 2 perícias.</div></div>
    `;
  } else if (origDef.attrMode === 'pick2' || origDef.attrMode === 'pick3') {
    const mapKey = origDef.attrMode;
    const maxPts = mapKey === 'pick3' ? 3 : 2;
    const used = ATTRS.reduce((s, a) => s + (oc[mapKey]?.[a.key] || 0), 0);
    origConfigHtml += `
      <div class="small-text" style="margin-bottom:6px;">Ref. do livro: ${maxPts} pontos entre seus atributos — Usados: <b>${used}</b> / Ref. ${maxPts}</div>
      <div class="grid-3" style="gap:6px;">
        ${ATTRS.map(a => `<div class="field"><label>${a.short}</label><input type="number" min="0" value="${oc[mapKey]?.[a.key] || 0}" onchange="setPickMap('${mapKey}', '${a.key}', Math.max(0,+this.value||0))" /></div>`).join('')}
      </div>
    `;
  }

  if (c.origin === 'Derivado') {
    const maxUps = Math.floor(calc.level / 4);
    const curUps = oc.derivadoCapUps || [];
    origConfigHtml += `
      <div class="item-box" style="margin-top:8px;">
        <div class="small-text" style="margin-bottom:6px;"><b>Desenvolvimento Inesperado:</b> +2 no limite natural a cada 4 níveis (Ref. ${curUps.length}/${maxUps})</div>
        <div style="display:flex; flex-wrap:wrap; gap:5px; align-items:center;">
          ${curUps.map((k, i) => `<span class="pill cyan" style="cursor:pointer;" onclick="removeDerivadoCap(${i})">${k.toUpperCase()} (+2 Lim) ✕</span>`).join('')}
          <select style="width:auto;" onchange="if(this.value){addDerivadoCap(this.value); this.value='';}"><option value="">+ Aumentar limite...</option>${ATTRS.map(a => `<option value="${a.key}">${a.name}</option>`).join('')}</select>
        </div>
      </div>
    `;
  }
  if (c.origin === 'Feto Amaldiçoado Híbrido') {
    const list = oc.anatomies || [];
    origConfigHtml += `
      <div class="item-box" style="margin-top:8px;">
        <div class="item-top">
          <span class="small-text"><b>Características de Anatomia (Ref. ${list.length}/${calc.maxAnatomies})</b></span>
          <div class="btn-pair">
            <button class="small cyan" onclick="openCatalogModal('anatomies')">+ Do Livro</button>
            <button class="small primary" onclick="openUniversalEditor('anatomy', null)">+ Criar</button>
          </div>
        </div>
        ${list.map((an, i) => {
          const effs = resolveItemEffects('anatomy', an, c.spec);
          const isOn = an.active !== false;
          return `
            <div class="item-box ${isOn ? '' : 'inactive-item'}" style="margin:6px 0 0; padding:8px;">
              <div class="item-top" style="margin-bottom:2px;">
                <strong class="detail-link" onclick="openDetailModal('anatomy', ${i})">${esc(an.name)} <span class="info-dot">ⓘ</span></strong>${an.choice ? ` <span class="pill cyan">${esc(an.choice)}</span>` : ''}
                <div class="btn-pair">
                  ${effs.length ? `<button class="small ${isOn ? 'success' : ''}" onclick="toggleItemActive('anatomy', ${i})">${isOn ? 'Ativo' : 'Inativo'}</button>` : ''}
                  <button class="small" onclick="openUniversalEditor('anatomy', ${i})">Editar</button>
                  <button class="small danger" onclick="removeAnatomy(${i})">✕</button>
                </div>
              </div>
              ${renderEffectBadges(effs)}
            </div>
          `;
        }).join('') || '<div class="small-text">Nenhuma selecionada.</div>'}
      </div>
    `;
  }
  if (c.origin === 'Restringido') {
    const list = oc.dadivas || [];
    origConfigHtml += `
      <div class="item-box" style="margin-top:8px;">
        <div class="item-top">
          <span class="small-text"><b>Dádivas do Céu (Ref. ${list.length}/${calc.maxDadivas})</b> — ref. nív 4, 8, 12, 16, 20</span>
          <div class="btn-pair">
            <button class="small cyan" onclick="openCatalogModal('dadivas')">+ Do Livro</button>
            <button class="small primary" onclick="openUniversalEditor('dadiva', null)">+ Criar</button>
          </div>
        </div>
        ${list.map((d, i) => {
          const effs = resolveItemEffects('dadiva', d, c.spec);
          const isOn = d.active !== false;
          return `
            <div class="item-box ${isOn ? '' : 'inactive-item'}" style="margin:6px 0 0; padding:8px;">
              <div class="item-top" style="margin-bottom:2px;">
                <strong class="detail-link" onclick="openDetailModal('dadiva', ${i})">${esc(d.name)} <span class="info-dot">ⓘ</span></strong>
                <div class="btn-pair">
                  ${effs.length ? `<button class="small ${isOn ? 'success' : ''}" onclick="toggleItemActive('dadiva', ${i})">${isOn ? 'Ativo' : 'Inativo'}</button>` : ''}
                  <button class="small" onclick="openUniversalEditor('dadiva', ${i})">Editar</button>
                  <button class="small danger" onclick="removeDadiva(${i})">✕</button>
                </div>
              </div>
              ${renderEffectBadges(effs)}
            </div>
          `;
        }).join('') || '<div class="small-text">Nenhuma Dádiva do Céu selecionada ainda.</div>'}
      </div>
    `;
  }

  const ownedSpecs = calc.ownedSpecs || [c.spec];
  const specLevels = calc.specLevels || { [c.spec]: calc.level };
  const hasMulti = Array.isArray(c.multiclass) && c.multiclass.length > 0;
  const unionCdAttrs = [];
  ownedSpecs.forEach(spName => {
    (SPECS[spName]?.cdAttrs || []).forEach(k => { if (!unionCdAttrs.includes(k)) unionCdAttrs.push(k); });
  });
  if (!unionCdAttrs.length) unionCdAttrs.push('int');

  const spProg = calc.specProgression || {};
  let specExtraHtml = '';
  if (ownedSpecs.includes('Especialista em Combate')) {
    const combLv = specLevels['Especialista em Combate'] || 1;
    const styleSlotsRef = Math.max(1, spProg.combatStyleSlots || 1);
    const savedStyles = Array.isArray(oc.combatStyles) && oc.combatStyles.length
      ? oc.combatStyles
      : (oc.combatStyle ? [oc.combatStyle] : ['']);
    const slotCount = Math.max(styleSlotsRef, savedStyles.length);
    const slotLabels = (i) => {
      if (i === 0) return '1º Estilo (Nív 1)';
      if (i === 1) return '2º Estilo (Nív 6)';
      if (i === 2) return '3º Estilo (Nív 12)';
      return `${i + 1}º Estilo (Extra)`;
    };
    const stylesSelectHtml = Array.from({ length: slotCount }, (_, i) => {
      const curVal = savedStyles[i] || '';
      const defIdx = COMBAT_STYLES_DEF.findIndex(s => s.name === curVal);
      const def = defIdx >= 0 ? COMBAT_STYLES_DEF[defIdx] : null;
      const badgeTxt = def ? def.badge(spProg.styleScale || 0) : '';
      return `
        <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; margin-top:5px;">
          <span class="small-text" style="min-width:118px;"><b>${slotLabels(i)}:</b></span>
          <select style="flex:1; min-width:160px;" onchange="setCombatStyleSlot(${i}, this.value)">
            <option value="">— Escolher Estilo —</option>
            ${COMBAT_STYLES_DEF.map(s => `<option value="${esc(s.name)}" ${curVal === s.name ? 'selected' : ''}>${esc(s.name)} (${esc(s.badge(spProg.styleScale || 0))})</option>`).join('')}
          </select>
          ${badgeTxt ? `<span class="pill green" style="cursor:pointer;" onclick="openDetailModal('combatStyle', ${defIdx})" title="Clique para ver detalhes">${esc(badgeTxt)} ⓘ</span>` : ''}
          ${i >= styleSlotsRef ? `<button class="small danger" onclick="removeCombatStyleSlot(${i})" title="Remover estilo extra">✕</button>` : ''}
        </div>
      `;
    }).join('');
    specExtraHtml += `
      <div class="item-box" style="margin:8px 0 0;">
        <div class="item-top" style="margin-bottom:4px;">
          <span class="small-text"><b>Estilos de Combate (Esp. Combate ${combLv} • escala Nív. Pers. ${calc.level})</b> • Ref. ${styleSlotsRef} slot(s)</span>
          <button class="small cyan" onclick="addExtraCombatStyle()">+ Estilo Extra</button>
        </div>
        ${stylesSelectHtml}
        <div class="small-text" style="margin-top:6px;"><b>Arte do Combate:</b> Pontos de Preparo <b>${spProg.preparoMax || 0}</b> (Nív. Esp. Combate + M) • Execução Silenciosa <b>+${esc(spProg.execSilenciosaDice || '1d8')}</b> (Nív. Pers.)</div>
      </div>
    `;
  }
  if (ownedSpecs.includes('Especialista em Técnica')) {
    const tecLv = specLevels['Especialista em Técnica'] || 1;
    const fundList = Array.isArray(oc.fundamentos) ? oc.fundamentos : [];
    specExtraHtml += `
      <div class="item-box" style="margin:8px 0 0;">
        <div class="small-text" style="margin-bottom:4px;"><b>Domínio dos Fundamentos (Esp. Técnica ${tecLv})</b> • Selecionadas: <b>${fundList.length}</b> / Ref. ${spProg.fundamentoSlots || 2}</div>
        <div style="display:flex; flex-wrap:wrap; gap:5px; margin-bottom:8px;">
          ${FUNDAMENTOS_DEF.map((f, fi) => {
            const isOn = fundList.includes(f.name);
            return `<span class="prop-chip-wrap"><span class="cond-chip ${isOn ? 'active' : ''}" onclick="toggleFundamento('${escAttr(f.name)}')" title="${esc(f.cost + ' • ' + f.desc)}">${esc(f.name)} (${esc(f.cost)})</span><span class="info-dot" onclick="openDetailModal('fundamento', ${fi})" title="Ver detalhes">ⓘ</span></span>`;
          }).join('')}
        </div>
        <div class="field"><label>Foco Amaldiçoado (Ref. Nív 10)</label>
          <select onchange="setOriginChoice('focoAmaldicoado', this.value)"><option value="">Nenhum</option>${['Destruição', 'Economia', 'Refino'].map(s => `<option ${oc.focoAmaldicoado === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
        </div>
        ${tecLv >= 20 ? `<div class="small-text" style="margin-top:5px;"><span class="pill gold">O Honrado Ativo</span> +5 CD, +5 Acerto Téc. e ½ custo em habilidades Nív 1–3.</div>` : ''}
      </div>
    `;
  }
  if (ownedSpecs.includes('Lutador')) {
    const lutLv = specLevels['Lutador'] || 1;
    specExtraHtml += `
      <div class="item-box" style="margin:8px 0 0;">
        <div class="small-text"><b>Progressão Lutador (${lutLv} • Nív. Pers. ${calc.level}):</b> Desarmado <b>${esc(spProg.lutUnarmedDie || '1d6')}</b> • Reflexo Evasivo (Nív. Lutador): <b>RD ${lutLv >= 2 ? Math.floor(lutLv / 2) : 0}</b> • Manobras: Ref. <b>${spProg.lutManobras || 2}</b></div>
      </div>
    `;
  }
  if (ownedSpecs.includes('Controlador')) {
    const ctrlLv = specLevels['Controlador'] || 1;
    specExtraHtml += `
      <div class="item-box" style="margin:8px 0 0;">
        <div class="small-text" style="margin-bottom:6px;"><b>Progressão Controlador (${ctrlLv}):</b> Ativas: <b>${spProg.ctrlActiveMax || 2}</b> • Comandos/ação: <b>${spProg.ctrlCmdMax || 1}</b> • Grau Efetivo (Multiclasse): <b>Nív ${spProg.ctrlEffectiveLv || ctrlLv}</b></div>
        <div class="field"><label>Apogeu (Ref. Nív 10)</label>
          <select onchange="setOriginChoice('controladorApogeu', this.value)"><option value="">Nenhum</option>${['Controle Concentrado', 'Controle Disperso', 'Controle Sintonizado'].map(s => `<option ${oc.controladorApogeu === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
        </div>
      </div>
    `;
  }
  if (ownedSpecs.includes('Suporte')) {
    const supLv = specLevels['Suporte'] || 1;
    specExtraHtml += `
      <div class="item-box" style="margin:8px 0 0; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <div class="small-text"><b>Progressão Suporte (${supLv} • Nív. Pers. ${calc.level}):</b> Cura <b>${esc(spProg.supHealFormula || '2d6')}</b>${spProg.supInspBonus ? ` • Presença Inspiradora <b>+${spProg.supInspBonus}</b>` : ''}${spProg.supMedInfalivelUses ? ` • Med. Infalível <b>${spProg.supMedInfalivelUses}×</b>` : ''}</div>
        <button class="small success" onclick="rollSuporteHealFree()">Rolar Cura 🎲</button>
      </div>
    `;
  }
  if (ownedSpecs.includes('Restringido')) {
    const restLv = specLevels['Restringido'] || 1;
    specExtraHtml += `
      <div class="item-box" style="margin:8px 0 0;">
        <div class="field"><label>Atributo Extra na CA (Restrito pelos Céus — máx Nív. Pers. ${calc.level})</label>
          <select onchange="setOriginChoice('restringidoCAAttr', this.value)"><option value="con" ${oc.restringidoCAAttr === 'con' ? 'selected' : ''}>Constituição</option><option value="for" ${oc.restringidoCAAttr === 'for' ? 'selected' : ''}>Força</option></select>
        </div>
        <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap; margin-top:6px;">
          ${spProg.restSneakDice ? `<button class="small crimson" onclick="rollExpression('Ataque Furtivo', '${esc(spProg.restSneakDice)}', 'normal')">Ataque Furtivo ${esc(spProg.restSneakDice)} 🎲</button>` : '<span class="small-text">Ataque Furtivo libera no Nív 2.</span>'}
          ${restLv >= 10 ? `<span class="pill gold">Restrição Definitiva: +1 passo dado &amp; +3m mov</span>` : ''}
        </div>
      </div>
    `;
  }

  const fmtSpecGain = (spDef) => spDef
    ? `+${spDef.pvLv}+CON PV / +${spDef.peLv} ${spDef.isVigor ? 'Vigor' : 'PE'}${spDef.addTechAttrToPE ? ' (+Téc.)' : ''} • ${spDef.hitDie}`
    : '';
  const multiclassHtml = `
    <div class="item-box" style="margin-bottom:8px;">
      <div class="item-top" style="margin-bottom:6px;">
        <span class="small-text"><b>Especialização Principal &amp; Multiclasse</b> (Nív Total: <b>${calc.level}</b>)</span>
        <button class="small primary" onclick="openMulticlassScreen()">+ Adicionar Multiclasse</button>
      </div>
      <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap; margin-bottom:${hasMulti ? '6px' : '0'};">
        <select style="flex:1; min-width:160px;" onchange="changeSpec(this.value)">
          ${Object.keys(SPECS).map(s => `<option value="${esc(s)}" ${c.spec === s ? 'selected' : ''}>${esc(s)} (Principal)</option>`).join('')}
        </select>
        <div style="display:flex; align-items:center; gap:3px;">
          <button class="small" onclick="adjustSpecLevel('${esc(c.spec)}', -1)" title="-1 nível em ${esc(c.spec)}">-</button>
          <input type="number" min="1" style="width:50px; padding:4px; text-align:center;" value="${hasMulti ? (specLevels[c.spec] || 1) : calc.level}" onchange="${hasMulti ? 'setPrimarySpecLevel(this.value)' : 'setTotalOrPrimaryLevel(this.value)'}" />
          <button class="small cyan" onclick="adjustSpecLevel('${esc(c.spec)}', 1)" title="+1 nível em ${esc(c.spec)}">+</button>
        </div>
        <span class="pill">${fmtSpecGain(SPECS[c.spec])}</span>
      </div>
      ${(c.multiclass || []).map((mc, mi) => {
        const spDef = SPECS[mc.spec];
        return `
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap; padding-top:6px; border-top:1px solid var(--border-subtle);">
            <div style="flex:1; min-width:140px;">
              <b>${esc(mc.spec)}</b>
              ${spDef ? `<span class="pill" style="margin-left:4px;">${fmtSpecGain(spDef)}</span>` : ''}
            </div>
            <div style="display:flex; align-items:center; gap:3px;">
              <button class="small" onclick="adjustSpecLevel('${esc(mc.spec)}', -1)" title="-1 nível em ${esc(mc.spec)}">-</button>
              <input type="number" min="1" style="width:50px; padding:4px; text-align:center;" value="${mc.level || 1}" onchange="setMulticlassLevel(${mi}, this.value)" />
              <button class="small cyan" onclick="adjustSpecLevel('${esc(mc.spec)}', 1)" title="+1 nível em ${esc(mc.spec)}">+</button>
            </div>
            <button class="small danger" onclick="removeMulticlass(${mi})" title="Remover multiclasse">✕</button>
          </div>
        `;
      }).join('')}
      ${hasMulti ? `<div class="small-text" style="margin-top:6px;">Multiclasse (p. 53): clique em <b>+</b> na classe desejada para subir PV, PE e Dados de Vida daquela classe específica (mod. de atributo de técnica soma apenas 1×, p. 52).</div>` : ''}
    </div>
  `;

  const baseSpecHtml = ownedSpecs.map(spName => {
    const spDef = SPECS[spName];
    if (!spDef) return '';
    const spLv = specLevels[spName] || 1;
    const header = ownedSpecs.length > 1
      ? `<div class="small-text" style="font-weight:800; color:var(--text-cyan-soft); margin:8px 0 4px;">${esc(spName)} (Nível ${spLv})</div>`
      : '';
    const rows = spDef.baseAbilities.map((ba, baIdx) => {
      const unlocked = spLv >= ba.minLv;
      return `
        <div class="item-box">
          <div class="item-top"><strong class="detail-link" onclick="openDetailModal('baseAbility', '${esc(spName)}', ${baIdx})">${esc(ba.name)} <span class="info-dot">ⓘ</span></strong><span class="pill ${unlocked ? 'green' : 'cyan'}">${unlocked ? `Nível ${ba.minLv} ✓` : `Ref. Nível ${ba.minLv}`}</span></div>
          <div class="muted">${esc(ba.desc)}</div>
        </div>
      `;
    }).join('');
    return header + rows;
  }).join('');

  const myTalentsHtml = (c.talents || []).map((t, idx) => {
    const effs = resolveItemEffects('talent', t, c.spec);
    const isOn = t.active !== false;
    const cat = (window.CATALOG?.talents || []).find(x => x.name === t.name);
    const choiceSummary = [t.choice, t.choice2, t.choice3, t.choice4].filter(Boolean).map(x => String(x).toUpperCase()).join(' • ');
    return `
      <div class="item-box ${isOn && effs.length ? 'active-box' : ''} ${isOn ? '' : 'inactive-item'}">
        <div class="item-top">
          <div>
            <strong class="detail-link" onclick="openDetailModal('talent', ${idx})">${esc(t.name)} <span class="info-dot">ⓘ</span></strong>
            ${choiceSummary ? `<span class="pill cyan">${esc(choiceSummary)}</span>` : ''}
            ${t.isCustom ? '<span class="pill gold">Criado</span>' : ''}
          </div>
          <div class="btn-pair">
            ${t.resourceActionMode && (t.actionFormula || t.secondaryTempFormula) ? (() => {
              const rm = t.resourceActionMode;
              const cls = rm === 'pvTemp' ? 'gold' : rm === 'peTemp' ? 'cyan' : 'success';
              const lbl = rm === 'peTemp' ? '⚡ +PE Temp' : rm === 'pvTemp' ? '🛡️ +PV Temp' : rm === 'heal' ? '💚 Curar' : '💚🛡️ Curar+Temp';
              return `<button class="small ${cls}" onclick="useCustomResourceItem('talent', ${idx})">${lbl} ${esc(t.actionFormula || t.secondaryTempFormula)}</button>`;
            })() : ''}
            ${effs.length ? `<button class="small ${isOn ? 'success' : ''}" onclick="toggleItemActive('talent', ${idx})">${isOn ? 'Ativo ✓' : 'Inativo'}</button>` : ''}
            <button class="small" onclick="openUniversalEditor('talent', ${idx})">Editar</button>
            <button class="small danger" onclick="removeTalent(${idx})">✕</button>
          </div>
        </div>
        <div class="muted">${esc(t.desc || cat?.desc || '')}</div>
        ${renderEffectBadges(effs)}
      </div>
    `;
  }).join('') || '<p class="muted">Nenhum talento adicionado. Escolha do livro ou crie o seu — os aprimoramentos são aplicados automaticamente na ficha!</p>';

  const mySpecAbsHtml = (c.specAbilities || []).map((sa, idx) => {
    const effs = resolveItemEffects('specAbility', sa, sa.spec || c.spec);
    const isOn = sa.active !== false;
    const choiceSummary = [sa.choice, sa.choice2, sa.choice3].filter(Boolean).map(x => String(x).toUpperCase()).join(' • ');
    return `
      <div class="item-box ${isOn && effs.length ? 'active-box' : ''} ${isOn ? '' : 'inactive-item'}">
        <div class="item-top">
          <div>
            <strong class="detail-link" onclick="openDetailModal('specAbility', ${idx})">${esc(sa.name)} <span class="info-dot">ⓘ</span></strong>
            ${sa.spec && sa.spec !== c.spec ? `<span class="pill">${esc(sa.spec)}</span>` : ''}
            ${choiceSummary ? `<span class="pill cyan">${esc(choiceSummary)}</span>` : ''}
            ${sa.isCustom ? '<span class="pill gold">Criada</span>' : ''}
          </div>
          <div class="btn-pair">
            ${sa.resourceActionMode && (sa.actionFormula || sa.secondaryTempFormula) ? (() => {
              const rm = sa.resourceActionMode;
              const cls = rm === 'pvTemp' ? 'gold' : rm === 'peTemp' ? 'cyan' : 'success';
              const lbl = rm === 'peTemp' ? '⚡ +PE Temp' : rm === 'pvTemp' ? '🛡️ +PV Temp' : rm === 'heal' ? '💚 Curar' : '💚🛡️ Curar+Temp';
              return `<button class="small ${cls}" onclick="useCustomResourceItem('specAbility', ${idx})">${lbl} ${esc(sa.actionFormula || sa.secondaryTempFormula)}</button>`;
            })() : ((sa.cost && sa.cost !== '-') || (sa.maxUses || 0) > 0 || /^(Sobrevivente|Puxar um Ar|Golpe da Mão Aberta|Eliminar e Continuar|Voadora|Ataque Extra|Surto de Ação|Explosão Defensiva|Sacrifício pela Energia|Protetor|Cobrir Aliado|Descarga Reanimadora|Ainda de Pé|Resiliência pela Adrenalina|Disparada Trovejante|Precisão Forçada)$/.test(sa.name) ? `<button class="small gold" onclick="useSpecAction(${idx})">⚡ Usar</button>` : '')}
            ${effs.length ? `<button class="small ${isOn ? 'success' : ''}" onclick="toggleItemActive('specAbility', ${idx})">${isOn ? 'Ativo ✓' : 'Inativo'}</button>` : ''}
            <button class="small" onclick="openUniversalEditor('specAbility', ${idx})">Editar</button>
            <button class="small danger" onclick="removeSpecAb(${idx})">✕</button>
          </div>
        </div>
        <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; margin-bottom:5px;">
          <span class="small-text">Usos:</span>
          <input type="number" style="width:46px; padding:3px;" value="${sa.curUses ?? 0}" onchange="updateSpecAb(${idx}, 'curUses', +this.value)" />
          <span>/</span>
          <input type="number" style="width:46px; padding:3px;" value="${sa.maxUses ?? 0}" onchange="updateSpecAb(${idx}, 'maxUses', +this.value)" />
          <span class="small-text">Custo:</span>
          <input type="text" style="width:54px; padding:3px;" value="${esc(sa.cost || '-')}" onchange="updateSpecAb(${idx}, 'cost', this.value)" />
        </div>
        <div class="muted">${esc(sa.desc || '')}</div>
        ${renderEffectBadges(effs)}
      </div>
    `;
  }).join('') || '<p class="muted">Nenhuma habilidade de especialização adicionada.</p>';

  const alliesCardHtml = `
    ${renderSharedSyncBanner(c, 'Aliados')}
    <div class="card" style="margin-bottom:14px;">
      <div class="card-title">
        <span>Aliados &amp; Feiticeiros Companheiros (${(calc.allies || []).length})</span>
        <div class="btn-pair">
          <span class="pill cyan" title="Limite pelo Grau (habilidades ignoram)">Ref. Grau (${esc(c.grade)}): ${calc.allyGradeLimit}</span>
          <button class="small primary" onclick="addManualAlly()">+ Adicionar Aliado</button>
        </div>
      </div>
      ${(calc.allies || []).length ? `
        <div class="grid-2" style="gap:10px;">
          ${calc.allies.map((al, ai) => {
            const availSkills = SKILLS_DEF.map(s => s.name).filter(sn => al.type !== 'Auxiliar' || (sn !== 'Luta' && sn !== 'Pontaria'));
            const slotCnt = al.skillCount || al.specCount || 0;
            return `
              <div class="item-box ${al.active ? 'active-box' : 'inactive-item'}" style="margin:0;">
                <div class="item-top" style="margin-bottom:6px;">
                  <div>
                    <strong class="detail-link" onclick="openDetailModal('ally', ${ai})">${esc(al.name)} <span class="info-dot">ⓘ</span></strong>
                    <span class="pill">${esc(al.sourceLabel)}</span>
                    <span class="pill gold">${esc(al.tierLabel)}</span>
                  </div>
                  <div class="btn-pair">
                    <button class="small ${al.active ? 'success' : ''}" onclick="toggleAllyActive('${esc(al.id)}')">${al.active ? 'Ativo ✓' : 'Ausente'}</button>
                    ${!al.isAuto ? `<button class="small danger" onclick="removeAlly('${esc(al.id)}')">✕</button>` : ''}
                  </div>
                </div>
                <div class="grid-3" style="gap:6px; margin-bottom:6px;">
                  <div class="field"><label>Nome</label><input type="text" value="${esc(al.name)}" oninput="setAllyFieldLive('${esc(al.id)}', 'name', this.value)" /></div>
                  <div class="field"><label>Tipo de Aliado</label>
                    <select onchange="setAllyField('${esc(al.id)}', 'type', this.value)">
                      ${(al.allowedTypes || Object.keys(ALLY_TYPES_DEF)).map(tp => `<option value="${esc(tp)}" ${al.type === tp ? 'selected' : ''}>${esc(tp)}</option>`).join('')}
                    </select>
                  </div>
                  <div class="field"><label>Nível do Aliado</label>
                    <select onchange="setAllyField('${esc(al.id)}', 'tierMode', this.value)">
                      <option value="auto" ${al.tierMode === 'auto' ? 'selected' : ''}>Automático (${esc(al.tierLabel)})</option>
                      <option value="iniciante" ${al.tierMode === 'iniciante' ? 'selected' : ''}>Iniciante</option>
                      <option value="veterano" ${al.tierMode === 'veterano' ? 'selected' : ''}>Veterano</option>
                      <option value="mestre" ${al.tierMode === 'mestre' ? 'selected' : ''}>Mestre</option>
                    </select>
                  </div>
                </div>
                ${al.type === 'Elementalista' ? `
                  <div class="field" style="max-width:200px; margin-bottom:6px;">
                    <label>Elemento</label>
                    <select onchange="setAllyField('${esc(al.id)}', 'element', this.value)">
                      ${AURA_ELEMENTS.map(el => `<option value="${esc(el)}" ${al.element === el ? 'selected' : ''}>${esc(el)}</option>`).join('')}
                    </select>
                  </div>
                ` : ''}
                ${slotCnt > 0 ? `
                  <div class="grid-3" style="gap:6px; margin-bottom:6px;">
                    ${Array.from({ length: slotCnt }, (_, si) => `
                      <div class="field"><label>${al.type === 'Auxiliar' ? `Perícia ${si + 1} (+${al.tier === 'mestre' ? 4 : 2})` : `Especialista ${si + 1}`}</label>
                        <select onchange="setAllySkillSlot('${esc(al.id)}', ${si}, this.value)">
                          ${availSkills.map(sn => `<option value="${esc(sn)}" ${(al.skills?.[si] || availSkills[si]) === sn ? 'selected' : ''}>${esc(sn)}</option>`).join('')}
                        </select>
                      </div>
                    `).join('')}
                  </div>
                ` : ''}
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
                  <span class="small-text"><b>Efeito:</b> ${esc(al.summary)}</span>
                  ${al.active && al.actionFormula ? `<button class="small ${al.actionKind === 'heal' ? 'success' : 'primary'}" onclick="useAllyActiveAbility(${ai})">🎲 ${esc(al.actionLabel)}</button>` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      ` : '<p class="muted" style="margin:0;">Nenhum aliado ainda. Adicione o talento <b>Feiticeiro Companheiro</b>, a habilidade <b>Companheiro Amaldiçoado Avançado</b> / <b>Maldição Companheira</b>, ou clique em <b>+ Adicionar Aliado</b>!</p>'}
    </div>
  `;

  return `
    <div class="grid-2" style="margin-bottom:14px;">
      <div class="card">
        <div class="card-title">Origem &amp; Clã (${esc(c.origin)})</div>
        ${origConfigHtml}
        ${renderV26OriginChoicesHtml(c, calc)}
      </div>
      <div class="card">
        <div class="card-title">Especializações &amp; Multiclasse</div>
        ${multiclassHtml}
        <div class="field" style="margin-bottom:8px;">
          <label>Atributo para CD da Especialização</label>
          <select onchange="setField('specCDAttr', this.value)">${unionCdAttrs.map(k => `<option value="${k}" ${(c.specCDAttr || unionCdAttrs[0]) === k ? 'selected' : ''}>${k.toUpperCase()}</option>`).join('')}</select>
        </div>
        ${specExtraHtml}
        ${renderV26SpecExtraHtml(c, calc)}
        ${calc.combatStylesActive.length ? `<div class="small-text" style="margin-top:8px;"><b>Estilos ativos:</b> ${esc(calc.combatStylesActive.join(', '))}</div>` : ''}
        <div class="small-text" style="margin-top:6px;"><b>Maestrias (${esc(c.spec)}):</b> ${esc(calc.specDef.equipMaestrias)}</div>
      </div>
    </div>

    ${alliesCardHtml}

    <div class="grid-2">
      <div class="card">
        <div class="card-title">
          <span>Talentos (${c.talents?.length || 0})</span>
          <div class="btn-pair">
            <button class="small cyan" onclick="openCatalogModal('talents')">+ Do Livro</button>
            <button class="small primary" onclick="openUniversalEditor('talent', null)">+ Criar Talento</button>
          </div>
        </div>
        ${myTalentsHtml}
      </div>

      <div class="card">
        <div class="card-title">
          <span>Habilidades de Especialização (${c.specAbilities?.length || 0})</span>
          <div class="btn-pair">
            <button class="small cyan" onclick="openCatalogModal('specAbilities')">+ Do Livro</button>
            <button class="small primary" onclick="openUniversalEditor('specAbility', null)">+ Criar Habilidade</button>
          </div>
        </div>
        ${mySpecAbsHtml}
        <div class="card-title" style="margin-top:14px;">Habilidades Base (Por Especialização)</div>
        ${baseSpecHtml}
      </div>
    </div>
  `;
}

// ---------------- PAGE 4: PERFIL AMALDIÇOADO ----------------
const TECH_COST_BY_LV = { 0: 0, 1: 2, 2: 5, 3: 8, 4: 12, 5: 20 };
const TECH_DMG_TR = { 0: '1d10', 1: '3d8', 2: '7d8', 3: '12d8', 4: '14d10', 5: '18d12' };
const TECH_DMG_ATK = { 0: '1d10', 1: '4d8', 2: '8d8', 3: '14d8', 4: '16d10', 5: '20d12' };
const TECH_DMG_AREA = { 0: '1d6', 1: '2d8', 2: '4d8', 3: '5d12', 4: '10d10', 5: '12d12' };
const TECH_RANGE_BY_LV = { 0: '9m', 1: '12m', 2: '18m', 3: '24m', 4: '30m', 5: '48m' };
const TECH_AREA_BY_LV = { 0: '-', 1: '4,5m', 2: '6m', 3: '9m', 4: '12m', 5: '18m' };

function computeTechSkillEffectiveCost(sk, c, calc) {
  const lv = sk?.level ?? 0;
  const hasOverride = sk?.costOverride !== null && sk?.costOverride !== '' && sk?.costOverride !== undefined;
  const baseC = hasOverride ? (parseInt(sk.costOverride, 10) || 0) : (TECH_COST_BY_LV[lv] ?? 0);
  const condCost = calc?.extraSkillCost || 0;
  const tecLvHere = calc?.specLevels?.['Especialista em Técnica'] || 0;
  const honradoBase = (tecLvHere >= 20 && lv >= 1 && lv <= 3) ? Math.max(1, Math.floor(baseC / 2)) : baseC;
  const econ = tecLvHere >= 10 && c?.originChoices?.focoAmaldicoado === 'Economia' ? 1 : 0;
  const hasFamiliaridade = (c?.talents || []).some(tl => tl && tl.active !== false && tl.name === 'Familiaridade com Técnica');
  const famCostRed = Math.floor((calc?.maestria || 2) / 2);
  const famRed = (hasFamiliaridade && sk?.familiarMode === 'cost') ? famCostRed : 0;
  const seisOlhosRed = calc?.tech?.seisOlhosCostRed || 0;
  const domRed = (calc?.tech?.dominanciaSkill && calc.tech.dominanciaSkill === sk?.name) ? Math.ceil(lv / 2) : 0;
  const manipRed = (calc?.tech?.manipulacaoSkills || []).includes(sk?.name) ? Math.floor((calc?.maestria || 2) / 2) : 0;
  const resLabel = (calc?.tech?.isEstiloMarcial || calc?.isRestringido) ? 'Vigor' : 'PE';
  const finalCost = lv === 0 ? 0 : Math.max(1, honradoBase - (sk?.isMarca ? 1 : 0) - econ - famRed - seisOlhosRed - domRed - manipRed + condCost);
  return { finalCost, baseCost: baseC, resLabel, hasFamiliaridade, famCostRed };
}
function renderPageTecnica(c, calc) {
  const allTechs = [
    { id: 'primary', isPrimary: true, obj: c.technique || {}, calc: calc.techniques?.[0] || calc.tech },
    ...(c.extraTechniques || []).map((et, i) => ({ id: et.id, isPrimary: false, obj: et, calc: calc.techniques?.[i + 1] || calc.tech }))
  ];
  const selTechEntry = allTechs.find(x => x.id === (c.activeTechniqueId || 'primary')) || allTechs[0];
  const t = selTechEntry.obj || {};
  const tCalc = selTechEntry.calc || calc.tech;
  const activeSkillFilter = (window._techSkillFilter && allTechs.some(x => x.id === window._techSkillFilter)) ? window._techSkillFilter : 'all';

  const aptMap = [
    { key: 'energia', label: 'Energia' },
    { key: 'controle', label: 'Controle' },
    { key: 'barreira', label: 'Barreira' },
    { key: 'dominio', label: 'Domínio' },
    { key: 'reversa', label: 'Energia Rev.' }
  ];

  const hasFamiliaridade = (c.talents || []).some(tl => tl && tl.active !== false && tl.name === 'Familiaridade com Técnica');
  const famCostRed = Math.floor(calc.maestria / 2);
  const allSkillsArr = c.technique?.skills || [];
  const skillsByLevel = [0, 1, 2, 3, 4, 5].map(lv => {
    const list = allSkillsArr.map((sk, idx) => ({ sk, idx }))
      .filter(x => x.sk.level === lv)
      .filter(x => activeSkillFilter === 'all' || (x.sk.techId || 'primary') === activeSkillFilter);
    const unlocked = lv <= calc.tech.maxSkillLevel;
    return `
      <div class="item-box">
        <div class="item-top">
          <strong>Nível ${lv} <span class="small-text">(Base: ${TECH_COST_BY_LV[lv]} PE)${unlocked ? '' : ' • Acima da ref. do nível (livre)'}</span></strong>
          <div class="btn-pair">
            <button class="small cyan" onclick="openCatalogModal('techSkills', ${lv})">+ Do Livro</button>
            <button class="small primary" onclick="openUniversalEditor('techSkill', null, { level: ${lv}, techId: '${esc(selTechEntry.id)}' })">+ Criar</button>
          </div>
        </div>
        ${list.length ? list.map(({ sk, idx }) => {
          const effs = resolveItemEffects('techSkill', sk, c.spec);
          const dInfo = computeTechSkillDamage(sk, c, calc);
          const isOn = sk.active !== false;
          const costInfo = computeTechSkillEffectiveCost(sk, c, calc);
          const finalC = costInfo.finalCost;
          const resLabel = costInfo.resLabel;
          const isNP = calc.tech?.nivelPerfeitoLv !== null && calc.tech?.nivelPerfeitoLv === lv;
          const dmgTip = dInfo.isManual
            ? `Override manual (auto seria: ${dInfo.autoDmgFormula || '-'})`
            : (dInfo.breakdown.length ? dInfo.breakdown.join(' • ') : '');
          const famLabel = sk.familiarMode === 'cost' ? `Fam: -${famCostRed} PE` : sk.familiarMode === 'dmg' ? 'Fam: +2d' : 'Familiar.';
          const reqSkillName = sk.requiresSkill || (sk.name === 'Giro Definitivo' ? 'Modo de Lâmina' : sk.name === 'Canhão Definitivo' ? 'Modo: Albatroz' : '');
          const reqIdx = reqSkillName ? allSkillsArr.findIndex(x => x && x.name === reqSkillName) : -1;
          const reqActive = reqIdx >= 0 ? allSkillsArr[reqIdx].active !== false : true;
          const linkedTechInfo = allTechs.length > 1 ? allTechs.find(x => x.id === (sk.techId || 'primary')) : null;
          return `
            <div style="background:var(--surface); border:1px solid ${isOn && effs.length ? 'var(--cyan)' : 'var(--border)'}; border-radius:8px; padding:9px; margin-top:7px; ${isOn ? '' : 'opacity:0.6;'}">
              <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:6px; flex-wrap:wrap;">
                <div>
                  <b class="detail-link" onclick="openDetailModal('techSkill', ${idx})">${esc(sk.name)} <span class="info-dot">ⓘ</span></b>
                  <span class="pill">${esc(sk.type || 'Dano')}</span>
                  ${linkedTechInfo ? `<span class="pill cyan" style="font-size:0.62rem;">${esc(linkedTechInfo.obj.name || 'Técnica')}</span>` : ''}
                  ${sk.isMarca ? '<span class="pill green">Marca (-1)</span>' : ''}
                  ${sk.isFocada ? '<span class="pill gold">Focada</span>' : ''}
                  ${sk.isVariation ? '<span class="pill">Variação</span>' : ''}
                  ${sk.isCustom ? '<span class="pill gold">Criada</span>' : ''}
                  ${dInfo.isManual ? '<span class="pill gold">Dano Manual</span>' : ''}
                </div>
                <div class="btn-pair">
                  <span class="pill cyan">${finalC} ${resLabel}</span>${isNP ? '<span class="pill gold">+2 CD</span>' : ''}${sk.name === 'Revestimento de Gelo' ? `<select style="width:auto; padding:2px 4px;" onchange="setTechRevestMode('revestimentoGeloMode',this.value)"><option value="arma" ${c.originChoices?.revestimentoGeloMode !== 'armadura' ? 'selected' : ''}>Arma (+1d10)</option><option value="armadura" ${c.originChoices?.revestimentoGeloMode === 'armadura' ? 'selected' : ''}>Armad. (+4 RD)</option></select>` : ''}${sk.name === 'Revestimento de Espinhos' ? `<select style="width:auto; padding:2px 4px;" onchange="setTechRevestMode('revestimentoEspinhosMode',this.value)"><option value="arma" ${c.originChoices?.revestimentoEspinhosMode !== 'armadura' ? 'selected' : ''}>Arma (+1d10)</option><option value="armadura" ${c.originChoices?.revestimentoEspinhosMode === 'armadura' ? 'selected' : ''}>Armad. (Esp.)</option></select>` : ''}
                  ${hasFamiliaridade ? `<button class="small ${sk.familiarMode ? 'gold' : ''}" onclick="cycleTechFamiliarMode(${idx})" title="Familiaridade com Técnica: alterna entre custo -${famCostRed} PE e +2 dados de dano">${famLabel}</button>` : ''}
                  ${sk.name === 'Escudo Definitivo' ? `<button class="small" onclick="sustainTechSkill('Escudo Definitivo', 1)" title="Sustentar Escudo (-1 PE/rodada)">Sust. -1 PE</button><button class="small gold" onclick="rollExpression('Escudo Definitivo (Reação)', '2d6', 'normal')">🛡️ 2d6</button>` : ''}
                  ${sk.name === 'Modo: Albatroz' ? `<button class="small" onclick="sustainTechSkill('Modo: Albatroz', 2)" title="Sustentar Modo: Albatroz (-2 PE/rodada)">Sust. -2 PE</button>` : ''}
                  ${reqSkillName && reqIdx >= 0 && !reqActive ? `<button class="small gold" onclick="toggleItemActive('techSkill', ${reqIdx})" title="Requer ${esc(reqSkillName)} ativo">Ativar ${esc(reqSkillName)}</button>` : ''}
                  <button class="small primary" onclick="useTechSkill(${idx}, ${finalC})">Usar</button>
                  ${(dInfo.dmgFormula || (dInfo.resourceMode === 'healAndPvTemp' && sk.secondaryTempFormula)) ? (() => {
                    const rm = dInfo.resourceMode;
                    const cls = rm === 'heal' || rm === 'healOverflowTemp' || rm === 'healAndPvTemp' ? 'success' : rm === 'pvTemp' ? 'gold' : rm === 'peTemp' ? 'cyan' : '';
                    const lbl = rm === 'heal' ? '💚 Curar' : rm === 'healOverflowTemp' ? '💚🛡️ Curar+Temp' : rm === 'healAndPvTemp' ? '💚🛡️ Curar+Temp' : rm === 'pvTemp' ? '🛡️ +PV Temp' : rm === 'peTemp' ? '⚡ +PE Temp' : 'Dano';
                    const shownFormula = dInfo.dmgFormula || sk.secondaryTempFormula;
                    return `<button class="small ${cls}" onclick="rollTechSkillDmg(${idx})" title="${esc(dmgTip)}">${lbl} ${esc(shownFormula)}</button>`;
                  })() : ''}
                  ${effs.length ? `<button class="small ${isOn ? 'success' : ''}" onclick="toggleItemActive('techSkill', ${idx})">${isOn ? 'Ativo ✓' : 'Inativo'}</button>` : ''}
                  <button class="small" onclick="openUniversalEditor('techSkill', ${idx})">Editar</button>
                  <button class="small danger" onclick="removeTechSkill(${idx})">✕</button>
                </div>
              </div>
              <div class="small-text" style="margin-top:4px;">${esc(sk.action || 'Comum')} • Alcance: ${esc(sk.range || '-')}${sk.area && sk.area !== '-' ? ` • Área: ${esc(sk.area)}` : ''}${reqSkillName ? ` • <b>Req.: ${esc(reqSkillName)}</b>${reqActive ? ' ✓' : ' (inativo)'}` : ''} — ${esc(sk.desc || '')}</div>
              ${renderEffectBadges(effs)}
            </div>
          `;
        }).join('') : '<div class="small-text">Nenhuma habilidade neste nível.</div>'}
      </div>
    `;
  }).join('');

  const dm = calc.domain || {};
  const dmEffs = Array.isArray(t.domainEffects) ? t.domainEffects : [];
  const dmActiveCount = [t.domainAmpDmg, t.domainAmpCD, t.domainAmpIgnoreRD, t.domainEnvDmg, t.domainEnvSlow, t.domainEnvCond].filter(Boolean).length;

  const techTabsHtml = allTechs.length > 1 ? `
    <div class="tech-tabs-bar">
      ${allTechs.map((te, i) => `
        <button class="small ${te.id === selTechEntry.id ? 'primary' : ''}" onclick="selectActiveTechnique('${esc(te.id)}')">
          ${te.isPrimary ? '★ ' : `${i + 1}. `}${esc(te.obj.name || 'Técnica')} (CD ${te.calc.cd})
        </button>
      `).join('')}
      <button class="small gold" onclick="openAddBaseTechniqueModal()">+ Nova</button>
    </div>
  ` : '';

  const skillFilterBarHtml = allTechs.length > 1 ? `
    <div style="display:flex; flex-wrap:wrap; gap:5px; margin-bottom:10px; align-items:center;">
      <span class="small-text" style="font-weight:700;">Filtrar por Técnica:</span>
      <button class="small ${activeSkillFilter === 'all' ? 'cyan' : ''}" onclick="window._techSkillFilter='all'; renderApp();">Todas (${allSkillsArr.length})</button>
      ${allTechs.map(te => {
        const cnt = allSkillsArr.filter(x => (x.techId || 'primary') === te.id).length;
        return `<button class="small ${activeSkillFilter === te.id ? 'cyan' : ''}" onclick="window._techSkillFilter='${esc(te.id)}'; renderApp();">${esc(te.obj.name || 'Técnica')} (${cnt})</button>`;
      }).join('')}
    </div>
  ` : '';

  return `
    ${renderSharedSyncBanner(c, 'Perfil Amaldiçoado')}
    <div class="grid-2" style="margin-bottom:14px;">
      <div class="card">
        <div class="card-title" style="flex-wrap:wrap; gap:6px;">
          <span>Técnica Amaldiçoada &amp; Aspectos${allTechs.length > 1 ? ` (${allTechs.length} técnicas)` : ''}</span>
          <div class="btn-pair">
            <button class="small gold" onclick="openAddBaseTechniqueModal()">+ Nova Técnica Base</button>
            <button class="small cyan" onclick="openCatalogForTargetTech('${esc(selTechEntry.id)}')">+ Do Livro</button>
          </div>
        </div>
        ${techTabsHtml}
        <div class="grid-2" style="margin-bottom:8px;">
          <div class="field"><label>Nome da Técnica${selTechEntry.isPrimary ? ' (Principal)' : ' (Adicional)'}</label><input type="text" value="${esc(t.name || '')}" oninput="setActiveTechFieldLive('name', this.value)" /></div>
          <div class="field"><label>Atributo Principal</label><select onchange="setActiveTechField('keyAttr', this.value)">${ATTRS.map(a => `<option value="${a.key}" ${t.keyAttr === a.key ? 'selected' : ''}>${a.name}</option>`).join('')}</select></div>
          <div class="field"><label>Perícia da Técnica</label><select onchange="setActiveTechField('skill', this.value)">${Object.keys(calc.skills).map(sn => `<option ${t.skill === sn ? 'selected' : ''}>${sn}</option>`).join('')}</select></div>
          <div class="field"><label>Conhecidas / Ref. do Nível</label><input type="text" disabled value="${calc.tech.knownSkills} / ref. ${calc.tech.maxSkills}${calc.tech.freeBonus ? ` (+${calc.tech.freeBonus} livre)` : ''} (até Nív ${calc.tech.maxSkillLevel})" /></div>
        </div>
        <div class="grid-3" style="margin-bottom:8px;">
          <div class="q-stat"><div class="q-val crimson">${tCalc.cd}</div><div class="q-lbl">CD desta Técnica</div></div>
          <div class="q-stat clickable" onclick="rollExpression('Acerto: ${escAttr(t.name || 'Técnica')}', '1d20${fmtSign(tCalc.attackBonus)}')"><div class="q-val cyan">${fmtSign(tCalc.attackBonus)}</div><div class="q-lbl">Bônus Acerto 🎲</div></div>
          <div class="field"><label>CD Extra Manual</label><input type="number" value="${t.cdManual || 0}" onchange="setActiveTechField('cdManual', +this.value||0)" /></div>
        </div>
        <div class="field"><label>Funcionamento Básico / Descrição da Técnica</label><textarea oninput="setActiveTechFieldLive('basicDesc', this.value)">${esc(t.basicDesc || '')}</textarea></div>
        ${!selTechEntry.isPrimary ? `
          <div style="display:flex; gap:6px; justify-content:flex-end; margin-top:8px; flex-wrap:wrap;">
            <button class="small cyan" onclick="promoteExtraTechniqueToPrimary('${esc(selTechEntry.id)}')">★ Definir como Principal</button>
            <button class="small danger" onclick="requestRemoveExtraTechnique('${esc(selTechEntry.id)}')">🗑️ Remover Técnica</button>
          </div>
        ` : ''}
      </div>

      <div class="card">
        <div class="card-title">
          <span>Níveis de Aptidão (Ref: 0–5)${calc.aptSharedFromMaster ? ' <span class="pill cyan">Mestre</span>' : ''}</span>
          <span class="pill ${calc.aptPointsSpent <= calc.aptPointsBudget ? 'cyan' : 'gold'}">Ref. Pts: ${calc.aptPointsSpent}/${calc.aptPointsBudget}</span>
        </div>
        <div style="display:grid; grid-template-columns: repeat(5, 1fr); gap:6px; margin-bottom:14px;">
          ${aptMap.map(ap => {
            const baseV = c.aptitudeLevels?.[ap.key] || 0;
            const totV = calc.aptLevels[ap.key];
            return `
              <div class="attr-card" style="padding:7px;">
                <div class="small-text" style="text-align:center; font-weight:700; min-height:24px;">${ap.label}</div>
                <div class="num" style="font-size:1.3rem; font-weight:900; color:var(--text-cyan);">${totV}</div>
                <input type="number" min="0" value="${baseV}" style="width:46px; text-align:center; padding:3px;" onchange="setAptLevel('${ap.key}', Math.max(0,+this.value||0))" />
                ${totV !== baseV ? `<span class="small-text" title="${esc(calc.aptSources[ap.key].join(' | '))}">(+${totV - baseV})</span>` : ''}
              </div>
            `;
          }).join('')}
        </div>

        <div class="card-title" style="flex-wrap:wrap; gap:6px;">
          <span class="detail-link" onclick="openDetailModal('domain')">Expansão de Domínio${allTechs.length > 1 ? ` (${esc(t.name || 'Técnica')})` : ''} <span class="info-dot">ⓘ</span></span>
          <div class="btn-pair">
            ${dm.active ? `
              <span class="pill crimson">ATIVO • Rod. ${dm.round}/${dm.duration}</span>
              <button class="small cyan" onclick="advanceDomainRound()">+1 Rod.</button>
              <button class="small danger" onclick="deactivateDomain()">Encerrar</button>
            ` : `
              ${dm.burnout > 0 ? `<span class="pill gold">Exaustão: ${dm.burnout}t</span>` : ''}
              <button class="small primary" onclick="activateDomain()">⚡ Expandir (-${dm.peCost} PE)</button>
            `}
          </div>
        </div>
        <div class="grid-3" style="margin-bottom:8px; gap:6px;">
          <div class="field"><label>Nome da Expansão</label><input type="text" value="${esc(t.domainName || '')}" oninput="setActiveTechFieldLive('domainName', this.value)" placeholder="Ex: Santuário Malevolente" /></div>
          <div class="field"><label>Tipo de Expansão</label><select onchange="setActiveTechField('domainType', this.value)">${['Incompleta', 'Completa', 'Completa (Acerto Garantido)', 'Sem Barreiras'].map(dt => `<option ${t.domainType === dt ? 'selected' : ''}>${dt}</option>`).join('')}</select></div>
          <div class="field"><label>Custo PE (vazio=auto ${dm.basePeCost})</label><input type="number" min="0" placeholder="${dm.basePeCost}" value="${t.domainCostOverride !== null && t.domainCostOverride !== undefined ? t.domainCostOverride : ''}" onchange="setDomainCostOverride(this.value)" /></div>
        </div>

        <div class="domain-stats-grid">
          <div class="domain-stat-box"><div class="dv crimson">${dm.peCost} PE</div><div class="dl">Custo</div></div>
          <div class="domain-stat-box"><div class="dv">${dm.duration} rod.</div><div class="dl">Duração</div></div>
          <div class="domain-stat-box"><div class="dv" style="font-size:0.78rem;">${esc(dm.areaText)}</div><div class="dl">Área</div></div>
          <div class="domain-stat-box"><div class="dv" style="font-size:0.78rem;">${dm.hasBarrier ? `Ext ${dm.barrierExtPV} / Int ${dm.barrierIntPV}` : 'Sem Barreira'}${dm.barrierRD ? ` (RD ${dm.barrierRD})` : ''}</div><div class="dl">Barreira PV</div></div>
          <div class="domain-stat-box"><div class="dv gold">${dm.burnoutTurns}t</div><div class="dl">Exaustão</div></div>
          <div class="domain-stat-box clickable" onclick="rollDomainClash()" title="d20 + Apt. Domínio (${dm.aptDom}) + Apt. Exp. (${dm.domainExpAptCount}) + Treino (${dm.treinoClash})"><div class="dv cyan">1d20${fmtSign(dm.clashBonus)}</div><div class="dl">Confronto 🎲</div></div>
          <div class="domain-stat-box clickable" onclick="rollExpression('Contestar Domínio (Feitiçaria)', '1d20${fmtSign(calc.skills['Feitiçaria'].total)}')" title="Teste oposto de Feitiçaria (LB p. 212)"><div class="dv cyan">1d20${fmtSign(calc.skills['Feitiçaria'].total)}</div><div class="dl">Contestar 🎲</div></div>
        </div>

        <div class="item-box" style="margin:0 0 8px; padding:8px 10px;">
          <div class="item-top" style="margin-bottom:5px;">
            <span class="small-text"><b>Efeitos do Domínio — Nív. Apt. ${dm.domTier} (LB pp. 265–268)</b></span>
            <span class="pill ${dmActiveCount <= dm.maxEffectsRef ? 'cyan' : 'gold'}">Ativos: ${dmActiveCount} / Ref. ${dm.maxEffectsRef} (livre)</span>
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:5px; align-items:center;">
            <span class="domain-eff-chip ${t.domainAmpDmg ? 'on' : ''}" onclick="toggleDomainFlag('domainAmpDmg')">+Dano Téc. (+${dm.tables.ampDmg.dice}d +${dm.tables.ampDmg.flat})</span>
            <span class="domain-eff-chip ${t.domainAmpCD ? 'on' : ''}" onclick="toggleDomainFlag('domainAmpCD')">+CD (+${dm.tables.ampCD})</span>
            <span class="domain-eff-chip ${t.domainAmpIgnoreRD ? 'on' : ''}" onclick="toggleDomainFlag('domainAmpIgnoreRD')">Ignora RD (${esc(dm.tables.ampIgnoreRD)})</span>
            <span class="domain-eff-chip ${t.domainEnvDmg ? 'on' : ''}" onclick="toggleDomainFlag('domainEnvDmg')">Amb. Dano (${esc(dm.tables.envDmg)})</span>
            ${t.domainEnvDmg ? `<button class="small gold" onclick="rollDomainEnvDamage()">🎲 ${esc(dm.tables.envDmg)}</button>` : ''}
            <span class="domain-eff-chip ${t.domainEnvSlow ? 'on' : ''}" onclick="toggleDomainFlag('domainEnvSlow')">Lentidão (-${dm.tables.envSlow}m)</span>
            <span class="domain-eff-chip ${t.domainEnvCond ? 'on' : ''}" onclick="toggleDomainFlag('domainEnvCond')">Condições: ${esc(dm.tables.envCond)}</span>
          </div>
          ${dm.hasBarrier ? `
            <div style="display:flex; flex-wrap:wrap; gap:5px; align-items:center; margin-top:7px; padding-top:7px; border-top:1px solid var(--border-subtle);">
              <span class="small-text"><b>Modificação Completa (p. 358):</b> ${dm.sizeMeters}m</span>
              <button class="small" onclick="adjustDomainSize(-1.5)" title="Encolhe 1,5m (+20 PV)">-1,5m (+20 PV)</button>
              <button class="small" onclick="resetDomainSize()">9m</button>
              <button class="small" onclick="adjustDomainSize(1.5)" title="Expande 1,5m (-20 PV)">+1,5m (-20 PV)</button>
              <button class="small ${t.domainInverted ? 'gold' : ''}" onclick="toggleDomainFlag('domainInverted')">${t.domainInverted ? 'Ext↔Int Invertida ✓' : 'Inverter Ext↔Int'}</button>
            </div>
          ` : ''}
          <div style="display:flex; flex-wrap:wrap; gap:6px; align-items:center; justify-content:space-between; margin-top:7px; padding-top:7px; border-top:1px solid var(--border-subtle);">
            <div style="flex:1; min-width:120px;">${dmEffs.length ? renderEffectBadges(dmEffs) : '<span class="small-text">Sem efeitos extras personalizados (além dos botões acima).</span>'}</div>
            <button class="small cyan" onclick="openDomainEffectsEditor()">+ Efeitos Extras do Domínio</button>
          </div>
        </div>

        <div class="field"><label>Descrição &amp; Regras da Expansão</label><textarea oninput="setActiveTechFieldLive('domainDesc', this.value)" style="min-height:66px;">${esc(t.domainDesc || '')}</textarea></div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-title">
          <span>Habilidades de Técnica (Níveis 0 a 5)</span>
          <div class="btn-pair">
            <button class="small cyan" onclick="openCatalogModal('techSkills')">+ Do Livro</button>
            <button class="small primary" onclick="openUniversalEditor('techSkill', null, { level: 1, techId: '${esc(selTechEntry.id)}' })">+ Criar Habilidade</button>
          </div>
        </div>
        ${skillFilterBarHtml}
        ${skillsByLevel}
      </div>

      <div class="card">
        <div class="card-title">
          <span>Aptidões Amaldiçoadas (${c.aptitudes?.length || 0})</span>
          <div class="btn-pair">
            <button class="small cyan" onclick="openCatalogModal('aptitudes')">+ Do Livro</button>
            <button class="small primary" onclick="openUniversalEditor('aptitude', null)">+ Criar Aptidão</button>
          </div>
        </div>
        ${(c.aptitudes || []).map((a, idx) => {
          const effs = resolveItemEffects('aptitude', a, c.spec);
          const isOn = a.active !== false;
          const isAuraEl = a.name === 'Aura Elemental' || a.name === 'Aura Elemental Aprimorada';
          const isActiveRollApt = /^(Canalizar em Golpe|Canalização Avançada|Canalização Máxima|Cobrir-se|Cobertura Avançada|Projetar Energia|Projeção Avançada|Projeção Máxima|Energia Reversa|Cura Amplificada)$/i.test(a.name);
          return `
            <div class="item-box ${isOn && effs.length ? 'active-box' : ''} ${isOn ? '' : 'inactive-item'}">
              <div class="item-top">
                <div>
                  <strong class="detail-link" onclick="openDetailModal('aptitude', ${idx})">${esc(a.name)} <span class="info-dot">ⓘ</span></strong>
                  <span class="pill">${esc(a.category || '')}</span>
                  ${a.choice ? `<span class="pill cyan">${esc(a.choice)}</span>` : ''}
                  ${a.isCustom ? '<span class="pill gold">Criada</span>' : ''}
                </div>
                <div class="btn-pair">
                  ${a.resourceActionMode && (a.actionFormula || a.secondaryTempFormula) ? (() => {
                    const rm = a.resourceActionMode;
                    const cls = rm === 'pvTemp' ? 'gold' : rm === 'peTemp' ? 'cyan' : 'success';
                    const lbl = rm === 'peTemp' ? '⚡ +PE Temp' : rm === 'pvTemp' ? '🛡️ +PV Temp' : rm === 'heal' ? '💚 Curar' : '💚🛡️ Curar+Temp';
                    return `<button class="small ${cls}" onclick="useCustomResourceItem('aptitude', ${idx})">${lbl} ${esc(a.actionFormula || a.secondaryTempFormula)}</button>`;
                  })() : (isActiveRollApt ? `<button class="small gold" onclick="useActiveAptitude('${escAttr(a.name)}')">🎲 Usar</button>` : '')}
                  ${effs.length ? `<button class="small ${isOn ? 'success' : ''}" onclick="toggleItemActive('aptitude', ${idx})">${isOn ? 'Ativo ✓' : 'Inativo'}</button>` : ''}
                  <button class="small" onclick="openUniversalEditor('aptitude', ${idx})">Editar</button>
                  <button class="small danger" onclick="removeAptitude(${idx})">✕</button>
                </div>
              </div>
              ${isAuraEl ? `
                <div style="display:flex; flex-wrap:wrap; gap:6px; align-items:center; margin:6px 0;">
                  <button class="small ${calc.aura?.active ? 'success' : ''}" onclick="toggleAuraElemental()">${calc.aura?.active ? '⚡ Aura Ativa' : 'Aura Desativada'}</button>
                  <select style="width:auto; min-width:125px; padding:3px 7px;" onchange="setAuraElement(this.value)">
                    ${AURA_ELEMENTS.map(el => `<option value="${esc(el)}" ${calc.aura?.element === el ? 'selected' : ''}>${esc(el)}</option>`).join('')}
                  </select>
                  ${calc.aura?.aprimorada && calc.aura?.active ? `<span class="pill gold">+${esc(calc.aura.bonusDie)}</span>` : ''}
                </div>
              ` : ''}
              <div class="muted">${esc(a.desc || '')}</div>
              ${renderEffectBadges(effs)}
            </div>
          `;
        }).join('') || '<p class="muted">Nenhuma aptidão amaldiçoada adicionada.</p>'}
      </div>
    </div>
  `;
}

// ---------------- PAGE 5: INVENTÁRIO & ARSENAL ----------------
function renderPageInventario(c, calc) {
  const kbc = calc.kitBuffsCalc || { armM: calc.maestria, cookM: calc.maestria, activeMeals: [] };
  const kb = c.kitBuffs || {};
  const kitsList = calc.kitsComputed || [];
  const hasShield = c.shield?.id && c.shield.id !== 'nenhum';

  return `
    ${renderSharedSyncBanner(c, 'Inventário & Arsenal')}
    <div class="grid-2" style="margin-bottom:14px;">
      <div class="card">
        <div class="card-title">Uniforme &amp; Escudo (CA, RD, Mov. e Penalidade automáticos)</div>
        <div class="grid-3" style="margin-bottom:10px; gap:6px;">
          <div class="field"><label>Modificação de Uniforme</label><select onchange="setUniformMod(this.value)">${UNIFORM_MODS.map(u => `<option value="${u.id}" ${c.uniform?.modId === u.id ? 'selected' : ''}>${u.name} (+${u.ca} CA, Pen ${u.penalty})</option>`).join('')}</select></div>
          <div class="field"><label>Grau do Uniforme (p. 173)</label><select onchange="setUniformGrade(this.value)">${UNIFORM_GRADES.map(g => `<option value="${g.id}" ${(c.uniform?.grade || 'comum') === g.id ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select></div>
          <div class="field"><label>Escudo Equipado</label><select onchange="setShield(this.value)">${SHIELDS.map(s => `<option value="${s.id}" ${c.shield?.id === s.id ? 'selected' : ''}>${s.name} (+${s.ca} CA, Pen ${s.penalty})</option>`).join('')}</select></div>
        </div>
        <div class="field" style="margin-bottom:${hasShield ? '10px' : '0'};">
          <label>Propriedades Amaldiçoadas do Uniforme (${UNIFORM_PROPS.length} — LB pp. 177–178)</label>
          <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:4px;">
            ${UNIFORM_PROPS.map((p, i) => {
              const on = (c.uniform?.props || []).includes(p.name);
              return `<span class="prop-chip-wrap"><span class="cond-chip ${on ? 'prop-on' : ''}" onclick="toggleUniformPropIdx(${i})" title="${esc(p.desc)}">${esc(p.name)}</span><span class="info-dot" onclick="openDetailModal('uniformProp', ${i})" title="Ver detalhes">ⓘ</span></span>`;
            }).join('')}
          </div>
        </div>
        ${(c.uniform?.props || []).includes('Resiliente') ? `<div class="field" style="margin-bottom:8px; max-width:260px;"><label>Uniforme Resiliente (Resistência)</label><select onchange="setOriginChoicePath('uniformResilienteType', this.value)"><option value="">— Escolher —</option>${DAMAGE_TYPES_ALL.map(d => `<option ${c.originChoices?.uniformResilienteType === d ? 'selected' : ''}>${d}</option>`).join('')}</select></div>` : ''}
        ${hasShield ? `
          <div class="field">
            <label>Propriedades Amaldiçoadas do Escudo (LB p. 176)</label>
            <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:4px;">
              ${SHIELD_PROPS.map((p, i) => {
                const on = (c.shield?.props || []).includes(p.name);
                return `<span class="prop-chip-wrap"><span class="cond-chip ${on ? 'prop-on' : ''}" onclick="toggleShieldPropIdx(${i})" title="${esc(p.desc)}">${esc(p.name)}</span><span class="info-dot" onclick="openDetailModal('shieldProp', ${i})" title="Ver detalhes">ⓘ</span></span>`;
              }).join('')}
            </div>
            ${(c.shield?.props || []).includes('Isolante') ? `<div class="field" style="margin-top:6px; max-width:260px;"><label>Escudo Isolante (Elemento)</label><select onchange="setOriginChoicePath('shieldIsolanteElem', this.value)"><option value="">— Escolher —</option>${AURA_ELEMENTS.map(el => `<option ${c.originChoices?.shieldIsolanteElem === el ? 'selected' : ''}>${el}</option>`).join('')}</select></div>` : ''}
          </div>
        ` : ''}
      </div>

      <div class="card">
        <div class="card-title">
          <span>Armas (${c.weapons?.length || 0})</span>
          <div class="btn-pair">
            <button class="small cyan" onclick="openCatalogModal('weapons')">+ Do Livro</button>
            <button class="small primary" onclick="openWeaponEditor(null)">+ Criar Arma</button>
          </div>
        </div>
        ${(c.weapons || []).map((w, idx) => {
          const r = computeWeaponRoll(w, c, calc);
          return `
          <div class="item-box ${w.equipped ? 'active-box' : ''}">
            <div class="item-top">
              <div><strong class="detail-link" onclick="openDetailModal('weapon', ${idx})">${esc(w.name)} <span class="info-dot">ⓘ</span></strong> <span class="pill" title="Base: ${esc(w.dmg)} • Auto: ${esc(r.autoDmgFormula)}">${esc(r.displayDmg)} • Crit ${r.crit}</span>${r.isManual ? ' <span class="pill gold">Manual</span>' : ''}</div>
              <div class="btn-pair">
                <button class="small ${w.equipped ? 'cyan' : ''}" onclick="toggleWeaponEquipped(${idx})">${w.equipped ? 'Equipada' : 'Equipar'}</button>
                <button class="small" onclick="openWeaponPropsScreen(${idx})">Props</button>
                <button class="small" onclick="openWeaponEditor(${idx})">Editar</button>
                <button class="small danger" onclick="removeWeapon(${idx})">✕</button>
              </div>
            </div>
            <div class="small-text">Atributo: ${r.attrKey.toUpperCase()} • Acerto: ${fmtSign(r.hitBonus)} • Perícia: ${esc(w.skill || 'Luta')} • Props: ${esc((w.cursedProps || []).join(', ') || 'Nenhuma')}</div>
          </div>
          `;
        }).join('') || '<p class="muted">Nenhuma arma cadastrada.</p>'}
      </div>
    </div>

    <div class="card" style="margin-bottom:14px;">
      <div class="card-title">
        <span>Kits de Ferramentas &amp; Melhorias de Descanso (LB pp. 164–167)</span>
        <div class="btn-pair">
          <button class="small cyan" onclick="openCatalogModal('kits')">+ Kit do Livro</button>
          <button class="small primary" onclick="openUniversalEditor('kit', null)">+ Criar Kit</button>
        </div>
      </div>
      <div class="grid-2" style="gap:10px;">
        <div>
          <div class="small-text" style="font-weight:700; margin-bottom:6px;">Meus Kits (${kitsList.length}) • Limite Ref. de Criação no Nív ${calc.level}: até Custo ${calc.level >= 16 ? 4 : calc.level >= 11 ? 3 : calc.level >= 6 ? 2 : 1}</div>
          ${kitsList.map(k => {
            const rawK = c.kits[k.idx];
            const kEffs = (typeof rawK === 'object' && rawK) ? resolveItemEffects('kit', rawK, c.spec) : [];
            return `
              <div class="item-box" style="margin-bottom:6px; padding:8px 10px;">
                <div class="item-top" style="margin-bottom:4px;">
                  <div>
                    <strong class="detail-link" onclick="openDetailModal('kit', ${k.idx})">${esc(k.name)} <span class="info-dot">ⓘ</span></strong>
                    <span class="pill cyan">${esc(k.skill)}</span>
                    ${k.isCustom ? '<span class="pill gold">Criado</span>' : ''}
                  </div>
                  <div class="btn-pair">
                    <button class="small cyan" onclick="rollKitCheck(${k.idx})" title="${esc(k.sources.join(' | '))}">🎲 ${fmtSign(k.rollBonus)}</button>
                    ${k.isCustom ? `<button class="small" onclick="openUniversalEditor('kit', ${k.idx})">Editar</button>` : ''}
                    <button class="small danger" onclick="removeKit(${k.idx})">✕</button>
                  </div>
                </div>
                ${k.craftCds ? `
                  <div style="display:flex; flex-wrap:wrap; gap:4px; align-items:center; margin-bottom:3px;">
                    <span class="small-text">Criar ${esc(k.craftType)}:</span>
                    ${k.craftCds.map((cd, ci) => `<button class="small ${ci + 1 <= k.maxCraftCost ? '' : 'muted'}" onclick="rollKitCraft(${k.idx}, ${ci + 1}, ${cd})" title="Rolar ${esc(k.skill)} contra CD ${cd}">C${ci + 1} (CD ${cd})</button>`).join('')}
                  </div>
                ` : ''}
                ${renderEffectBadges(kEffs)}
              </div>
            `;
          }).join('') || '<div class="small-text">Nenhum kit adicionado. Adicione acima para ganhar Maestria no Ofício e bônus de descanso!</div>'}
        </div>

        <div style="display:flex; flex-direction:column; gap:8px;">
          <div class="item-box" style="margin:0; padding:9px 10px;">
            <div class="item-top" style="margin-bottom:4px;">
              <strong style="font-size:0.84rem;">Ferramentas de Armeiro (Descanso, p. 165)</strong>
              <span class="small-text">Maestria (0=sua ${calc.maestria}): <input type="number" min="0" style="width:44px; padding:2px 4px; text-align:center;" value="${kb.armeiroMaestria || 0}" onchange="setKitBuffField('armeiroMaestria', Math.max(0,+this.value||0))" /></span>
            </div>
            <div style="display:flex; flex-wrap:wrap; gap:8px;">
              <label style="display:inline-flex; gap:5px; align-items:center; font-size:0.8rem; cursor:pointer;">
                <input type="checkbox" ${kb.armeiroWeapon ? 'checked' : ''} onchange="setKitBuffField('armeiroWeapon', this.checked)" />
                Arma Melhorada (<b>+${kbc.armM} Dano</b>)
              </label>
              <label style="display:inline-flex; gap:5px; align-items:center; font-size:0.8rem; cursor:pointer;">
                <input type="checkbox" ${kb.armeiroShield ? 'checked' : ''} onchange="setKitBuffField('armeiroShield', this.checked)" />
                Escudo Melhorado (<b>+${kbc.armM} CA</b>)
              </label>
            </div>
          </div>

          <div class="item-box" style="margin:0; padding:9px 10px;">
            <div class="item-top" style="margin-bottom:5px;">
              <strong style="font-size:0.84rem;">Refeição de Cozinheiro (Descanso, p. 166)</strong>
              <span class="small-text">Maestria (0=sua ${calc.maestria}): <input type="number" min="0" style="width:44px; padding:2px 4px; text-align:center;" value="${kb.cookMaestria || 0}" onchange="setKitBuffField('cookMaestria', Math.max(0,+this.value||0))" /></span>
            </div>
            <div style="display:flex; flex-wrap:wrap; gap:5px; margin-bottom:6px;">
              ${COOK_MEAL_PROPS.filter(mp => !mp.instant).map(mp => {
                const on = (kbc.activeMeals || []).includes(mp.name);
                return `<span class="cond-chip ${on ? 'prop-on' : ''}" onclick="toggleCookMeal('${escAttr(mp.name)}')" title="${esc(mp.desc)}">${esc(mp.name)}</span>`;
              }).join('')}
            </div>
            <div style="display:flex; flex-wrap:wrap; gap:5px;">
              <button class="small success" onclick="applyCookInstant('pv')">Revigorante (+${5 * kbc.cookM} PV Temp)</button>
              <button class="small cyan" onclick="applyCookInstant('pe')">Energética (+${2 * kbc.cookM} PE Temp)</button>
              <button class="small gold" onclick="applyCookInstant('alma')">Cativante (+${5 * kbc.cookM} Alma Temp)</button>
              <button class="small" onclick="rollExpression('Refeição Nutritiva (TR)', '2d3', 'normal')">Nutritiva (2d3 🎲)</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-title">
        <span>Inventário &amp; Itens Especiais (Espaços: ${calc.espacosUsed} / ${calc.espacosMax})</span>
        <div class="btn-pair">
          <button class="small cyan" onclick="openCatalogModal('specialItems')">+ Do Livro</button>
          <button class="small primary" onclick="openUniversalEditor('item', null)">+ Criar Item</button>
        </div>
      </div>
      ${(c.inventory || []).map((it, idx) => {
        const effs = resolveItemEffects('item', it, c.spec);
        const catDef = (window.CATALOG?.specialItems || []).find(x => x.name === it.name);
        const cons = catDef?.consumable;
        return `
          <div class="item-box ${it.equipped ? 'active-box' : ''}">
            <div class="item-top">
              <div>
                <strong class="detail-link" onclick="openDetailModal('item', ${idx})">${esc(it.name)} <span class="info-dot">ⓘ</span></strong>
                ${it.choice ? `<span class="pill cyan">${esc(it.choice)}</span>` : ''}
                <span class="pill">${esc(it.cat || 'Item')}</span>
                <span class="small-text">Qtd: ${it.qty} • ${it.spaces} esp. • Custo ${it.cost || 1}</span>
              </div>
              <div class="btn-pair">
                ${cons ? `<button class="small success" onclick="useConsumableItem(${idx})">Usar (${esc(cons.label)})</button>` : ''}
                <button class="small ${it.equipped ? 'cyan' : ''}" onclick="toggleItemEquipped(${idx})">${it.equipped ? 'Equipado' : 'Equipar'}</button>
                <button class="small" onclick="openUniversalEditor('item', ${idx})">Editar</button>
                <button class="small" onclick="modItemQty(${idx}, -1)">-</button>
                <button class="small" onclick="modItemQty(${idx}, 1)">+</button>
                <button class="small danger" onclick="removeInvItem(${idx})">✕</button>
              </div>
            </div>
            <div class="muted">${esc(it.desc || '')}</div>
            ${renderEffectBadges(effs)}
          </div>
        `;
      }).join('') || '<p class="muted">Inventário vazio.</p>'}
    </div>
  `;
}

// ---------------- PAGE 6: SHIKIGAMIS / INVOCAÇÕES ----------------
const SHIKI_QUICK_SKILLS = ['Luta', 'Pontaria', 'Feitiçaria', 'Fortitude', 'Reflexos', 'Vontade', 'Percepção', 'Furtividade', 'Atletismo', 'Acrobacia', 'Medicina'];

function renderPageShikigamis(c, calc) {
  const list = c.shikigamis || [];
  const inFieldCount = list.filter(s => s && s.inField).length;
  const maxActive = calc.ctrlMaxActive || 1;
  const maxTotal = calc.shikiLimits?.maxTotal || maxActive;
  const cr = ensureCR(c);
  const hasReserva = calc.invocPeMax > 0;
  const reservaCur = hasReserva ? (cr.invocPeCur ?? calc.invocPeMax) : 0;
  const maxGr = calc.maxAllowedGrade || '4º Grau';
  const mm = calc.maldicaoManip || { active: false, extraInvocSlots: 0, extractedTechs: [] };
  const extTechs = Array.isArray(mm.extractedTechs) ? mm.extractedTechs : [];

  const maldicaoPanelHtml = mm.active ? `
    <div class="card maldicao-card" style="margin-bottom:14px;">
      <div class="card-title" style="flex-wrap:wrap; gap:6px;">
        <span>🌑 Manipulação de Maldições <span class="pill gold">Enciclopédia pp. 114–118</span></span>
        <div class="btn-pair">
          <button class="small primary" onclick="addCapturedCurse()">+ Capturar Maldição (2× PV Base)</button>
          <button class="small" onclick="toggleMaldicaoMode(false)" title="Ocultar painel">Desativar Modo</button>
        </div>
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-bottom:8px;">
        <span class="prop-chip-wrap" style="gap:4px;">
          <span class="small-text"><b>Trocar Hab. Técnica → +1 Máx. Invocações:</b></span>
          <button class="small" onclick="stepMaldicaoExtraSlots(-1)" ${mm.extraInvocSlots <= 0 ? 'disabled' : ''}>-</button>
          <span class="pill gold">+${mm.extraInvocSlots}</span>
          <button class="small gold" onclick="stepMaldicaoExtraSlots(1)">+</button>
        </span>
        <span class="pill cyan">Estoque: ${list.length}/${maxTotal}</span>
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:${extTechs.length ? '8px' : '0'};">
        <button class="small cyan" onclick="openMaldicaoEmergencialModal()">🌀 Invocação Emergencial</button>
        <button class="small gold" onclick="openMaldicaoBatchSummonModal('explosiva')">⚡ Invocação Explosiva (até ${1 + Math.floor(calc.maestria / 2)})</button>
        <button class="small cyan" onclick="openMaldicaoBatchSummonModal('rapida')">💨 Invocação Rápida (até ${maxActive})</button>
        <button class="small crimson" onclick="openUzumakiModal()">🌑 Técnica Máxima: Uzumaki</button>
      </div>
      ${extTechs.length ? `
        <div style="padding-top:8px; border-top:1px solid var(--border-subtle);">
          <div class="small-text" style="font-weight:800; margin-bottom:4px;">✨ Técnicas Extraídas via Uzumaki (1 uso único):</div>
          <div style="display:flex; flex-wrap:wrap; gap:6px;">
            ${extTechs.map((et, ei) => `
              <span class="prop-chip-wrap" style="gap:4px;">
                <span class="pill ${et.used ? '' : 'gold'}">${esc(et.name)} <span class="small-text">(${esc(et.sourceCurse)} • ${esc(et.grade)})</span></span>
                ${!et.used ? `<button class="small primary" style="padding:1px 6px;" onclick="useUzumakiExtractedTech(${ei})">Usar</button>` : '<span class="small-text">Usada</span>'}
                <button class="small danger" style="padding:1px 5px;" onclick="removeUzumakiExtractedTech(${ei})">✕</button>
              </span>
            `).join('')}
          </div>
        </div>
      ` : ''}
      <div class="small-text" style="margin-top:6px;">Maldições capturadas mantêm <b>Atributos, CA e Movimento</b> originais e têm o <b>bônus fixo de PV por Grau dobrado</b> (+10/+20/+30/+40/+60). Ações comuns viram Complexas; mais rápidas viram Simples.</div>
    </div>
  ` : '';

  return `
    ${renderSharedSyncBanner(c, 'Invocações')}
    <div class="card" style="margin-bottom:14px;">
      <div class="card-title">
        <span>Invocações (${list.length})</span>
        <div class="btn-pair">
          ${!mm.active ? `<button class="small" onclick="toggleMaldicaoMode(true)" title="Ativar adaptações de Manipulação de Maldições (Geto)">🌑 Modo Maldições</button>` : ''}
          <button class="small cyan" onclick="openCatalogModal('shikigamiPresets')">+ Do Livro</button>
          <button class="small primary" onclick="openShikigamiScreen(null)">+ Criar Invocação</button>
        </div>
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:6px; align-items:center; margin-bottom:7px;">
        <span class="pill ${inFieldCount <= maxActive ? 'green' : 'gold'}">Em Campo: ${inFieldCount}/${maxActive}</span>
        ${mm.active ? `<span class="pill cyan">Estoque: ${list.length}/${maxTotal}</span>` : ''}
        ${calc.effectiveCtrlLv > 0 ? `<span class="pill cyan" title="Nível efetivo de Controlador: ${calc.effectiveCtrlLv}">Grau Máx. Ref.: ${esc(maxGr)}</span>` : ''}
        ${hasReserva ? `<span class="pill gold">Reserva p/ Invocar: ${reservaCur}/${calc.invocPeMax} PE</span>` : ''}
      </div>
      <p class="small-text" style="margin:0;">Automação total (LB pp. 274–292): ao subir o <b>Grau</b>, atributos, PV, CA, bônus de características, <b>dados das ações</b>, <b>CD dos TRs</b> e <b>2×Mod no Grau Especial</b> atualizam automaticamente!</p>
    </div>
    ${maldicaoPanelHtml}
    <div class="shiki-grid">
      ${list.map((sh, idx) => {
        const sc = computeShikigami(sh, calc);
        const acts = sh.actionsList || [];
        const feats = sh.featuresList || [];
        const curseSkills = Array.isArray(sh.curseTechniqueSkills) ? sh.curseTechniqueSkills : [];
        const bonusSummary = [];
        if (sc.combat.dice) bonusSummary.push(`${fmtSign(sc.combat.dice)} Dado(s)`);
        if (sc.combat.dmg) bonusSummary.push(`${fmtSign(sc.combat.dmg)} Dano`);
        if (sc.combat.hit) bonusSummary.push(`${fmtSign(sc.combat.hit)} Acerto`);
        if (sc.combat.critDice) bonusSummary.push(`+${sc.combat.critDice}d Crít.`);
        if (sc.combat.dieSteps) bonusSummary.push(`${fmtSign(sc.combat.dieSteps)} Passo`);
        if (sc.combat.extraDiceTerms.length) bonusSummary.push(`+${sc.combat.extraDiceTerms.join(' +')}`);
        const extraOpen = !!shikiExtraSkillsOpen[idx];
        const extraSkills = SKILLS_DEF.filter(sk => !SHIKI_QUICK_SKILLS.includes(sk.name));
        return `
          <div class="card ${sh.inField ? 'active-box' : ''}">
            <div class="card-title">
              <div style="display:flex; flex-wrap:wrap; gap:5px; align-items:center;">
                <span>${esc(sh.name || `Invocação ${idx + 1}`)}</span>
                <span class="pill ${sh.isCapturedCurse ? 'crimson' : ''}">${sh.isCapturedCurse ? 'Maldição Capt.' : esc(sh.kind || 'Shikigami')}</span>
                <span class="pill">${esc(sc.size)}</span>
                <span class="pill gold">${sc.cost} PE</span>
                ${mm.active || sh.isCapturedCurse ? `<span class="pill crimson" title="Dano caso sacrificada no Uzumaki">Uzumaki: ${esc(sc.uzumakiDice)}</span>` : ''}
                ${sh.inField ? '<span class="pill green">Em Campo</span>' : ''}
                ${sh.wasDissipatedAtZero ? '<span class="pill red" title="Caiu a 0 PV: próxima invocação retorna com ½ PV máx. até descanso">½ PV</span>' : ''}
              </div>
              <div class="btn-pair">
                ${!sh.inField
                  ? `<button class="small primary" onclick="summonShikigami(${idx})" title="Invocar/Ativar gastando Reserva primeiro e depois PE">⚡ Invocar (-${sc.cost} PE)</button>`
                  : `<button class="small" onclick="dismissShikigami(${idx}, false)" title="Dissipar voluntariamente (mantém PV atual)">↩ Dissipar</button><button class="small danger" onclick="dismissShikigami(${idx}, true)" title="Dissipada/Desativada em 0 PV (volta com ½ PV até descanso)">0 PV</button>`
                }
                <button class="small" onclick="openShikigamiScreen(${idx})">Editar</button>
                <button class="small danger" onclick="removeShikigami(${idx})">✕</button>
              </div>
            </div>

            <div style="display:flex; flex-wrap:wrap; gap:5px; align-items:center; margin-bottom:8px;">
              ${!sc.preserveStats ? `<span class="pill ${sc.spentPts === sc.ptsBudget ? 'green' : sc.spentPts < sc.ptsBudget ? 'cyan' : 'gold'}" title="Referência do grau (LB p. 276): mín. 6, máx. ${sc.maxAttrRef}">Pts Atrib.: ${sc.spentPts}/${sc.ptsBudget} • Máx ${sc.maxAttrRef}</span>` : `<span class="pill gold" title="Atributos originais da maldição preservados (p. 118)">Atrib. Preservados</span>`}
              ${!sc.preserveStats && sc.spentPts !== sc.ptsBudget ? `<button class="small gold" onclick="autoDistributeShiki(${idx})" title="Distribuir pontos automaticamente para ${esc(sc.grade)}">⚡ Auto</button>` : ''}
              <span class="pill ${sc.usedSlots <= sc.baseSlots + sc.maxExtraSlots ? 'cyan' : 'gold'}" title="Ações e características base (${sc.baseSlots}) + extras permitidas (${sc.maxExtraSlots})">Slots: ${sc.usedSlots}/${sc.baseSlots}+${sc.maxExtraSlots}</span>
              <button class="small ${sh.autoScaleActions !== false ? 'cyan' : ''}" onclick="toggleShikiAutoScale(${idx})" title="Escalar dados das ações automaticamente pelas tabelas do Livro Básico conforme o grau">Escala Auto: ${sh.autoScaleActions !== false ? 'ON' : 'OFF'}</button>
              <button class="small ${sh.autoSlotCost ? 'gold' : ''}" onclick="toggleShikiAutoSlotCost(${idx})" title="Calcular custo extra de PE automaticamente pelos slots acima da base">Custo Slots: ${sh.autoSlotCost ? `Auto (+${sc.autoExtraCost})` : 'Manual'}</button>
              <button class="small ${sh.isCapturedCurse ? 'crimson' : ''}" onclick="toggleShikiFlag(${idx}, 'isCapturedCurse')" title="Maldição Capturada: dobra o bônus fixo de PV do grau (Enciclopédia p. 118)">${sh.isCapturedCurse ? '✓ Maldição (2× PV)' : 'Maldição Capt.'}</button>
              ${sh.isCapturedCurse || mm.active ? `<button class="small ${sh.preserveStats ? 'gold' : ''}" onclick="toggleShikiFlag(${idx}, 'preserveStats')" title="Preserva atributos, CA e movimento originais da maldição inimiga">Preservar Stats ${sh.preserveStats ? '✓' : 'Off'}</button>` : ''}
              ${calc.shikiMods?.melhorias?.length ? `<button class="small ${sh.melhoriaActive !== false ? 'success' : ''}" onclick="toggleShikiFlag(${idx}, 'melhoriaActive')">Melhoria ${sh.melhoriaActive !== false ? '✓' : 'Off'}</button>` : ''}
              ${calc.shikiMods?.concentrarPoder ? `<button class="small ${sh.concentrarActive !== false ? 'gold' : ''}" onclick="toggleShikiFlag(${idx}, 'concentrarActive')">Concentrar ${sh.concentrarActive !== false ? '✓' : 'Off'}</button>` : ''}
              ${(c.specAbilities || []).some(sa => sa && sa.name === 'Invocações Econômicas') ? `<button class="small ${sh.isEconomica ? 'cyan' : ''}" onclick="setShikiSpecialFlag(${idx}, 'isEconomica', ${!sh.isEconomica})">Econ. -2</button>` : ''}
              ${(c.specAbilities || []).some(sa => sa && sa.name === 'Fantoche Supremo') ? `<button class="small ${sh.isFantocheSupremo ? 'gold' : ''}" onclick="setShikiSpecialFlag(${idx}, 'isFantocheSupremo', ${!sh.isFantocheSupremo})">Supremo</button>` : ''}
            </div>

            <div class="grid-2" style="margin-bottom:8px;">
              <div class="field"><label>Nome</label><input type="text" value="${esc(sh.name)}" oninput="setShikiFieldLive(${idx}, 'name', this.value)" /></div>
              <div class="field"><label>Grau ${sh.intermediary ? `• ${esc(sh.intermediary)}` : ''}${sh.isCapturedCurse ? ` • PV Base ×2 (+${sc.pvBaseUsed})` : ''}</label><select onchange="setShikiField(${idx}, 'grade', this.value)">${Object.keys(SHIKI_GRADES).map(g => `<option ${sh.grade === g ? 'selected' : ''}>${g}</option>`).join('')}</select></div>
            </div>
            ${sc.preserveStats ? `
              <div class="grid-2" style="margin-bottom:8px; gap:6px;">
                <div class="field"><label>CA Base Preservada (opcional)</label><input type="number" placeholder="Auto" value="${sh.customCa ?? ''}" onchange="setShikiField(${idx}, 'customCa', this.value === '' ? null : (+this.value||10))" /></div>
                <div class="field"><label>Movimento Base Preservado (m)</label><input type="number" step="1.5" placeholder="Auto" value="${sh.customMov ?? ''}" onchange="setShikiField(${idx}, 'customMov', this.value === '' ? null : Math.max(0,+this.value||0))" /></div>
              </div>
            ` : ''}
            ${sh.isCapturedCurse ? `
              <div class="item-box" style="margin-bottom:8px; border-color:rgba(225,29,72,0.35);">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:4px;">
                  <strong style="font-size:0.8rem;">Técnica Própria da Maldição ${sc.gIdx >= 3 ? '<span class="pill gold">Extraível no Uzumaki</span>' : ''}</strong>
                  <button class="small cyan" onclick="addCurseTechSkill(${idx})">+ Habilidade</button>
                </div>
                <input type="text" placeholder="Nome da técnica própria (opcional)" value="${esc(sh.curseTechniqueName || '')}" oninput="setShikiFieldLive(${idx}, 'curseTechniqueName', this.value)" style="margin-bottom:5px;" />
                ${curseSkills.map((cs, csi) => `
                  <div style="display:flex; gap:4px; align-items:center; flex-wrap:wrap; margin-top:4px;">
                    <input type="text" style="flex:1 1 130px; font-size:0.78rem;" value="${esc(cs.name || '')}" placeholder="Habilidade" oninput="setCurseTechSkillField(${idx}, ${csi}, 'name', this.value)" />
                    <input type="number" min="0" style="width:54px; font-size:0.78rem;" value="${cs.cost || 0}" title="Custo em PE" onchange="setCurseTechSkillField(${idx}, ${csi}, 'cost', Math.max(0,+this.value||0))" />
                    <span class="small-text">PE</span>
                    <button class="small primary" onclick="useCurseTechSkill(${idx}, ${csi})">Usar</button>
                    <button class="small danger" onclick="removeCurseTechSkill(${idx}, ${csi})">✕</button>
                  </div>
                `).join('')}
              </div>
            ` : ''}

            <div class="grid-4" style="display:grid; grid-template-columns:repeat(4,1fr); gap:6px; margin-bottom:10px;">
              <div class="q-stat" style="padding:7px;">
                <div class="q-val crimson" style="font-size:1.1rem;">${sh.pvCur ?? sc.pvMax}/${sc.pvMax}</div>
                <div class="q-lbl">PV</div>
                <div style="display:flex; gap:2px; justify-content:center; margin-top:4px; flex-wrap:wrap;">
                  <button class="small" style="padding:2px 5px;" onclick="modShikiPV(${idx}, -5)">-5</button>
                  <button class="small" style="padding:2px 5px;" onclick="modShikiPV(${idx}, 5)">+5</button>
                  <button class="small cyan" style="padding:2px 5px;" onclick="fullShikiPV(${idx})">✓</button>
                </div>
              </div>
              <div class="q-stat" style="padding:7px;">
                <div class="q-val cyan" style="font-size:1.1rem;">${sc.ca}</div>
                <div class="q-lbl">CA (${sc.caAttr.toUpperCase()})</div>
              </div>
              <div class="q-stat" style="padding:7px;">
                <div class="q-val" style="font-size:1.1rem;">${sc.mov}m</div>
                <div class="q-lbl">${esc(sc.movMode)}</div>
              </div>
              <div class="q-stat" style="padding:7px;">
                <div class="q-val gold" style="font-size:1.1rem;">${sc.rd}</div>
                <div class="q-lbl">RD</div>
              </div>
            </div>

            <div class="grid-3" style="gap:6px; margin-bottom:10px;">
              ${ATTRS.map(a => {
                const at = sc.attrs[a.key];
                return `<div class="attr-card" style="padding:5px;" title="${esc(at.sources.join(' | '))}">
                  <div class="small-text">${a.short} <b style="color:var(--text-cyan); cursor:pointer;" onclick="rollShikiAttr(${idx}, '${a.key}')">${fmtSign(at.mod)}</b></div>
                  <div class="num" style="font-weight:800; font-size:0.9rem;">${at.total}${at.autoBonus ? ` <span class="small-text" style="color:var(--text-cyan-soft);">(${fmtSign(at.autoBonus)})</span>` : ''}</div>
                  <div class="shiki-attr-stepper">
                    <button class="small" onclick="stepShikiAttr(${idx}, '${a.key}', -1)" ${at.base <= 6 ? 'disabled' : ''}>-</button>
                    <input type="number" min="1" max="30" value="${at.base}" onchange="setShikiAttr(${idx}, '${a.key}', Math.max(1,+this.value||8))" />
                    <button class="small" onclick="stepShikiAttr(${idx}, '${a.key}', 1)" ${at.base >= 30 ? 'disabled' : ''}>+</button>
                  </div>
                </div>`;
              }).join('')}
            </div>

            ${sc.auras.length ? `<div style="display:flex; flex-wrap:wrap; gap:4px; margin-bottom:8px;">${sc.auras.map(au => `<span class="pill gold">Aura: ${esc(au)}</span>`).join('')}</div>` : ''}
            ${bonusSummary.length ? `<div class="detected-strip" style="margin:0 0 10px; padding:7px 10px;"><span class="small-text" style="color:var(--text-cyan-soft); font-weight:700;">Bônus ativos de combate: ${esc(bonusSummary.join(' • '))}</span></div>` : ''}
            ${(c.specAbilities || []).some(sa => sa && sa.name === 'Otimização de Energia') && acts.length ? `<div class="field" style="margin-bottom:6px;"><label>Otimização de Energia (-⌊M/2⌋ PE na ação)</label><select onchange="setShikiSpecialFlag(${idx}, 'otimizadaActionIdx', this.value === '' ? null : +this.value)"><option value="">—</option>${acts.map((ac, ai) => `<option value="${ai}" ${Number(sh.otimizadaActionIdx) === ai ? 'selected' : ''}>${esc(ac.name)}</option>`).join('')}</select></div>` : ''}
            ${(c.specAbilities || []).some(sa => sa && sa.name === 'Especializar Invocação') ? `<div style="margin-bottom:6px;"><div class="small-text"><b>Especializar Invocação</b> (⌊M/2⌋ = ${Math.floor(calc.maestria / 2)}):</div><div style="display:flex; flex-wrap:wrap; gap:4px; margin-top:3px;">${SHIKI_QUICK_SKILLS.map(sn => `<span class="cond-chip ${(sh.especialistaSkills || []).includes(sn) ? 'prop-on' : ''}" onclick="toggleShikiSpecSkill(${idx}, '${esc(sn)}')">${esc(sn)}</span>`).join('')}</div></div>` : ''}

            <div class="item-box" style="margin-bottom:8px;">
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:5px; margin-bottom:5px;">
                <span class="small-text" style="font-weight:700;">Perícias &amp; TRs (Maestrias: ${sc.trainedCount}/${sc.skillBudget})</span>
                <button class="small" onclick="toggleShikiExtraSkills(${idx})">${extraOpen ? 'Menos Perícias ▴' : '+ Mais Perícias ▾'}</button>
              </div>
              <div style="display:flex; flex-wrap:wrap; gap:5px;">
                ${SHIKI_QUICK_SKILLS.map(sn => {
                  const sk = sc.skills[sn];
                  return `<span class="cond-chip ${sk.trained ? 'prop-on' : ''}" style="display:inline-flex; gap:4px; align-items:center;">
                    <span onclick="toggleShikiSkill(${idx}, '${sn}')" title="Alternar maestria">${sk.trained ? 'T' : '—'}</span>
                    <span onclick="rollShikiSkill(${idx}, '${sn}')" title="Rolar ${sn}"><b>${sn}</b> ${fmtSign(sk.total)}</span>
                  </span>`;
                }).join('')}
              </div>
              ${extraOpen ? `<div style="display:flex; flex-wrap:wrap; gap:5px; margin-top:7px; padding-top:7px; border-top:1px dashed var(--border);">
                ${extraSkills.map(esk => {
                  const sk = sc.skills[esk.name];
                  return `<span class="cond-chip ${sk.trained ? 'prop-on' : ''}" style="display:inline-flex; gap:4px; align-items:center;">
                    <span onclick="toggleShikiSkill(${idx}, '${escAttr(esk.name)}')" title="Alternar maestria">${sk.trained ? 'T' : '—'}</span>
                    <span onclick="rollShikiSkill(${idx}, '${escAttr(esk.name)}')" title="Rolar ${esc(esk.name)}"><b>${esc(esk.name)}</b> ${fmtSign(sk.total)}</span>
                  </span>`;
                }).join('')}
              </div>` : ''}
            </div>

            <div class="item-box" style="margin-bottom:8px;">
              <div class="item-top">
                <strong style="font-size:0.84rem;">Ações (${acts.length})</strong>
                <div class="btn-pair">
                  <button class="small cyan" onclick="openCatalogModal('shikigamiActions', null, ${idx})">+ Do Livro</button>
                  <button class="small primary" onclick="openUniversalEditor('shikiAction', null, { shikiIdx: ${idx} })">+ Criar Ação</button>
                </div>
              </div>
              ${acts.map((act, ai) => {
                const ac = sc.actionsComputed[ai];
                const isOn = act.active !== false;
                const effs = resolveItemEffects('shikiAction', act, '', sh.grade);
                return `
                  <div style="background:var(--surface); border:1px solid ${isOn ? 'var(--border-hi)' : 'var(--border)'}; border-radius:7px; padding:7px; margin-top:6px; ${isOn ? '' : 'opacity:0.58;'}">
                    <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:5px; flex-wrap:wrap;">
                      <div style="display:flex; flex-wrap:wrap; gap:4px; align-items:center;">
                        <b class="detail-link" onclick="openDetailModal('shikiAction', ${idx}, ${ai})">${esc(act.name)} <span class="info-dot">ⓘ</span></b>
                        <span class="pill">${esc(act.actionType || 'Complexa')}</span>
                        ${ac.isScaled ? '<span class="pill cyan" title="Escalado automaticamente pela tabela do grau">Auto</span>' : ''}
                        ${ac.cd ? `<span class="pill gold">CD ${ac.cd} (${esc(ac.saveAttr)})</span>` : ''}
                        ${ac.scaledBuffLabel ? `<span class="pill green">${esc(ac.scaledBuffLabel)}</span>` : ''}
                        ${ac.effectiveCost > 0 ? `<button class="small gold" onclick="useShikiActionCost(${idx}, ${ai})" title="Gastar ${ac.effectiveCost} PE do controlador">⚡ ${ac.effectiveCost} PE</button>` : ''}
                        ${ac.isManual ? '<span class="pill gold">Manual</span>' : ''}
                      </div>
                      <div class="btn-pair">
                        ${act.skill ? `<button class="small cyan" onclick="rollShikiActionHit(${idx}, ${ai})">1d20${fmtSign(ac.hitBonus)}</button>` : ''}
                        ${ac.dmgFormula ? `<button class="small ${ac.isHeal ? 'success' : ''}" onclick="rollShikiActionDmg(${idx}, ${ai})" title="${ac.isManual ? `Auto seria: ${esc(ac.autoDmgFormula)}` : ''}">${ac.isHeal ? '✚ ' : ''}${esc(ac.dmgFormula)}</button>` : ''}
                        <button class="small ${isOn ? 'success' : ''}" onclick="toggleShikiItemActive(${idx}, 'action', ${ai})">${isOn ? 'Ativo' : 'Off'}</button>
                        <button class="small" onclick="openUniversalEditor('shikiAction', ${ai}, { shikiIdx: ${idx} })">Editar</button>
                        <button class="small danger" onclick="removeShikiItem(${idx}, 'action', ${ai})">✕</button>
                      </div>
                    </div>
                    <div class="small-text" style="margin-top:3px;">${esc(act.range || '-')} • ${esc(act.dmgType || '')} — ${esc(act.desc || '')}</div>
                    ${renderEffectBadges(effs)}
                  </div>
                `;
              }).join('') || '<div class="small-text">Nenhuma ação cadastrada.</div>'}
            </div>

            <div class="item-box" style="margin-bottom:8px;">
              <div class="item-top">
                <strong style="font-size:0.84rem;">Características (${feats.length})</strong>
                <div class="btn-pair">
                  <button class="small cyan" onclick="openCatalogModal('shikigamiFeatures', null, ${idx})">+ Do Livro</button>
                  <button class="small primary" onclick="openUniversalEditor('shikiFeature', null, { shikiIdx: ${idx} })">+ Criar Característica</button>
                </div>
              </div>
              ${feats.map((f, fi) => {
                const isOn = f.active !== false;
                const effs = resolveItemEffects('shikiFeature', f, '', sh.grade);
                return `
                  <div style="background:var(--surface); border:1px solid ${isOn ? 'var(--border-hi)' : 'var(--border)'}; border-radius:7px; padding:7px; margin-top:6px; ${isOn ? '' : 'opacity:0.58;'}">
                    <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:5px; flex-wrap:wrap;">
                      <b class="detail-link" onclick="openDetailModal('shikiFeature', ${idx}, ${fi})">${esc(f.name)} <span class="info-dot">ⓘ</span></b>
                      <div class="btn-pair">
                        <button class="small ${isOn ? 'success' : ''}" onclick="toggleShikiItemActive(${idx}, 'feature', ${fi})">${isOn ? 'Ativo' : 'Off'}</button>
                        <button class="small" onclick="openUniversalEditor('shikiFeature', ${fi}, { shikiIdx: ${idx} })">Editar</button>
                        <button class="small danger" onclick="removeShikiItem(${idx}, 'feature', ${fi})">✕</button>
                      </div>
                    </div>
                    <div class="small-text" style="margin-top:3px;">${esc(f.desc || '')}</div>
                    ${renderEffectBadges(effs)}
                  </div>
                `;
              }).join('') || '<div class="small-text">Nenhuma característica cadastrada.</div>'}
            </div>

            <div class="field"><label>Anotações Gerais</label><textarea oninput="setShikiFieldLive(${idx}, 'actions', this.value)" style="min-height:52px;">${esc(sh.actions || '')}</textarea></div>
          </div>
        `;
      }).join('') || '<div class="card muted">Nenhuma invocação adicionada ainda. Clique em <b>+ Do Livro</b> para carregar Invocações canônicas (Cão Divino, Nue, Rika, Garuda, Mahoraga...) ou em <b>+ Criar Invocação</b>!</div>'}
    </div>
  `;
}

// ---------------- MANIPULAÇÃO DE MALDIÇÕES HANDLERS (Enciclopédia pp. 114–118) ----------------
function toggleMaldicaoMode(on) {
  const c = currentChar();
  c.originChoices = c.originChoices || {};
  c.originChoices.maldicaoModeOverride = on ? true : false;
  renderApp();
  showNoticeToast(on ? 'Modo Manipulação de Maldições ativo!' : 'Modo ocultado', on ? 'Painel de captura, invocação rápida/emergencial/explosiva e Uzumaki habilitados.' : 'Você pode reativar a qualquer momento na aba Invocações.', 'info');
}
function stepMaldicaoExtraSlots(delta) {
  const c = currentChar();
  c.originChoices = c.originChoices || {};
  c.originChoices.maldicaoExtraInvocSlots = Math.max(0, (parseInt(c.originChoices.maldicaoExtraInvocSlots || 0, 10) || 0) + delta);
  renderApp();
}
function addCapturedCurse() {
  const c = currentChar();
  c.shikigamis = Array.isArray(c.shikigamis) ? c.shikigamis : [];
  c.shikigamis.push({
    id: 'sh_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
    name: `Maldição Capturada ${c.shikigamis.length + 1}`,
    kind: 'Maldição',
    grade: '4º Grau',
    intermediary: 'Ação Comum → Complexa • Rápida → Simples',
    isCapturedCurse: true,
    preserveStats: true,
    customCa: 12,
    customMov: 9,
    curseTechniqueName: '',
    curseTechniqueSkills: [],
    attrs: { for: 10, des: 10, con: 10, int: 6, sab: 8, car: 6 },
    caAttr: 'des', movAttr: 'des',
    pvBonus: 0, caBonus: 0, movBonus: 0, rdBonus: 0, extraCost: 0,
    autoScaleActions: true, autoSlotCost: false,
    pvCur: null, inField: false, skills: [], actionsList: [], featuresList: [], actions: ''
  });
  renderApp();
  showNoticeToast('Maldição Capturada!', 'Modo adaptado ativo: PV Base ×2 e Atributos/CA/Movimento preservados.', 'success');
}
function addCurseTechSkill(shIdx) {
  const sh = currentChar()?.shikigamis?.[shIdx];
  if (!sh) return;
  sh.curseTechniqueSkills = Array.isArray(sh.curseTechniqueSkills) ? sh.curseTechniqueSkills : [];
  sh.curseTechniqueSkills.push({ name: 'Habilidade da Maldição', cost: 2, desc: '' });
  renderApp();
}
function setCurseTechSkillField(shIdx, skIdx, field, val) {
  const sk = currentChar()?.shikigamis?.[shIdx]?.curseTechniqueSkills?.[skIdx];
  if (!sk) return;
  sk[field] = val;
  saveCharacters();
}
function removeCurseTechSkill(shIdx, skIdx) {
  const arr = currentChar()?.shikigamis?.[shIdx]?.curseTechniqueSkills;
  if (!arr) return;
  arr.splice(skIdx, 1);
  renderApp();
}
function useCurseTechSkill(shIdx, skIdx) {
  const c = currentChar();
  const sh = c?.shikigamis?.[shIdx];
  const sk = sh?.curseTechniqueSkills?.[skIdx];
  if (!sh || !sk) return;
  const cost = Math.max(0, parseInt(sk.cost || 0, 10) || 0);
  spendCharPE(c, cost);
  renderApp();
  showNoticeToast(`Técnica de ${sh.name}!`, `${sk.name} usada (-${cost} PE).`, 'success');
}
function openMaldicaoEmergencialModal() {
  const c = currentChar();
  const calc = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c));
  const list = c.shikigamis || [];
  if (!list.length) { showNoticeToast('Estoque vazio', 'Capture ou adicione pelo menos uma maldição primeiro.', 'info'); return; }
  openOverlay(`
    <div class="overlay-view" style="max-width:600px; margin:0 auto;">
      <div class="overlay-header">
        <h2>🌀 Invocação Emergencial (Reação)</h2>
        <button class="small" onclick="closeOverlay()">Cancelar ✕</button>
      </div>
      <div class="overlay-body">
        <p class="small-text" style="margin-top:0;">Pague <b>½ do custo em PE</b> de uma maldição para bloquear um ataque/dano. Reduz o dano em <b>5 × custo pago</b>! Depois escolha recolher ou pagar a outra metade para manter em campo.</p>
        <div class="catalog-list-flow">
          ${list.map((sh, i) => {
            const sc = computeShikigami(sh, calc);
            const halfCost = Math.max(1, Math.ceil(sc.cost / 2));
            const red = halfCost * 5;
            return `<div class="item-box" style="margin:0;">
              <div class="item-top">
                <div><b>${esc(sh.name)}</b> <span class="pill cyan">${esc(sc.grade)}</span> <span class="pill gold">½ custo: ${halfCost} PE</span> <span class="pill green">-${red} dano</span></div>
                <div class="btn-pair">
                  <button class="small cyan" onclick="execMaldicaoEmergencial(${i}, false)">Bloquear &amp; Recolher (-${halfCost} PE)</button>
                  <button class="small primary" onclick="execMaldicaoEmergencial(${i}, true)">Manter em Campo (-${sc.cost} PE)</button>
                </div>
              </div>
            </div>`;
          }).join('')}
        </div>
      </div>
    </div>
  `);
}
function execMaldicaoEmergencial(idx, keepInField) {
  const c = currentChar();
  const calc = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c));
  const sh = c.shikigamis?.[idx];
  if (!sh) return;
  const sc = computeShikigami(sh, calc);
  const halfCost = Math.max(1, Math.ceil(sc.cost / 2));
  const paid = keepInField ? sc.cost : halfCost;
  const red = halfCost * 5;
  spendCharPE(c, paid);
  sh.inField = !!keepInField;
  if (keepInField && (sh.pvCur === null || sh.pvCur === undefined)) sh.pvCur = sc.pvMax;
  closeOverlay();
  renderApp();
  showNoticeToast('Invocação Emergencial!', `${sh.name} reduziu o dano em ${red} (-${paid} PE${keepInField ? ', mantida em campo' : ', recolhida'}).`, 'success');
}
function openMaldicaoBatchSummonModal(mode) {
  const c = currentChar();
  const calc = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c));
  const list = c.shikigamis || [];
  if (!list.length) { showNoticeToast('Estoque vazio', 'Capture ou adicione maldições primeiro.', 'info'); return; }
  const isExp = mode === 'explosiva';
  const maxPick = isExp ? (1 + Math.floor(calc.maestria / 2)) : (calc.ctrlMaxActive || 1);
  openOverlay(`
    <div class="overlay-view" style="max-width:620px; margin:0 auto;">
      <div class="overlay-header">
        <h2>${isExp ? '⚡ Invocação Explosiva (Ação Completa)' : '💨 Invocação Rápida (Ação Comum — 9m)'}</h2>
        <button class="small" onclick="closeOverlay()">Cancelar ✕</button>
      </div>
      <div class="overlay-body">
        <p class="small-text" style="margin-top:0;">Selecione até <b>${maxPick}</b> maldição(ões) para invocar simultaneamente pagando a soma dos custos${isExp ? ' (cada uma já realiza 1 Ação Complexa imediata!)' : ''}:</p>
        <div class="catalog-list-flow">
          ${list.map((sh, i) => {
            const sc = computeShikigami(sh, calc);
            return `<label class="item-box" style="margin:0; display:flex; align-items:center; gap:8px; cursor:pointer;">
              <input type="checkbox" class="mald-batch-chk" data-idx="${i}" data-cost="${sc.cost}" onchange="updateMaldicaoBatchPreview(${maxPick})" />
              <div style="flex:1;"><b>${esc(sh.name)}</b> <span class="pill cyan">${esc(sc.grade)}</span> <span class="pill gold">${sc.cost} PE</span> ${sh.inField ? '<span class="pill green">Já em campo</span>' : ''}</div>
            </label>`;
          }).join('')}
        </div>
        <div id="maldBatchPreview" class="pill cyan" style="margin-top:10px;">Selecionadas: 0/${maxPick} • Custo total: 0 PE</div>
        <div class="overlay-footer">
          <button onclick="closeOverlay()">Cancelar</button>
          <button class="primary" onclick="execMaldicaoBatchSummon('${mode}', ${maxPick})">Invocar Selecionadas ✓</button>
        </div>
      </div>
    </div>
  `);
}
function updateMaldicaoBatchPreview(maxPick) {
  const chks = Array.from(document.querySelectorAll('.mald-batch-chk:checked'));
  const totalCost = chks.reduce((a, el) => a + (parseInt(el.dataset.cost || '0', 10) || 0), 0);
  const prev = document.getElementById('maldBatchPreview');
  if (prev) {
    prev.className = `pill ${chks.length > maxPick ? 'crimson' : 'cyan'}`;
    prev.textContent = `Selecionadas: ${chks.length}/${maxPick} • Custo total: ${totalCost} PE`;
  }
}
function execMaldicaoBatchSummon(mode, maxPick) {
  const chks = Array.from(document.querySelectorAll('.mald-batch-chk:checked'));
  if (!chks.length) { showNoticeToast('Nada selecionado', 'Marque ao menos uma maldição.', 'info'); return; }
  if (chks.length > maxPick) { showNoticeToast('Limite excedido', `Selecione no máximo ${maxPick} maldição(ões).`, 'error'); return; }
  const c = currentChar();
  const calc = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c));
  let totalCost = 0;
  const names = [];
  chks.forEach(el => {
    const sh = c.shikigamis?.[parseInt(el.dataset.idx, 10)];
    if (!sh) return;
    const sc = computeShikigami(sh, calc);
    totalCost += sc.cost;
    sh.inField = true;
    if (sh.pvCur === null || sh.pvCur === undefined) sh.pvCur = sc.pvMax;
    names.push(sh.name);
  });
  spendCharPE(c, totalCost);
  closeOverlay();
  renderApp();
  showNoticeToast(mode === 'explosiva' ? 'Invocação Explosiva!' : 'Invocação Rápida!', `${names.join(', ')} em campo (-${totalCost} PE).`, 'success');
}
function openUzumakiModal() {
  const c = currentChar();
  const calc = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c));
  const list = c.shikigamis || [];
  if (!list.length) { showNoticeToast('Estoque vazio', 'Você precisa de maldições no estoque para sacrificar no Uzumaki.', 'info'); return; }
  openOverlay(`
    <div class="overlay-view" style="max-width:680px; margin:0 auto;">
      <div class="overlay-header">
        <h2>🌑 Técnica Máxima: Uzumaki</h2>
        <button class="small" onclick="closeOverlay()">Cancelar ✕</button>
      </div>
      <div class="overlay-body">
        <p class="small-text" style="margin-top:0;">Ação Completa • Alcance 36m • TR Reflexos (½ dano). Selecione as maldições a <b>sacrificar</b>. Maldições de <b>1º Grau ou Especial</b> com técnica própria têm sua técnica extraída para <b>1 uso único</b>! (2d12 / 4d12 / 6d12 / 8d12 / 10d12).</p>
        <div class="catalog-list-flow">
          ${list.map((sh, i) => {
            const sc = computeShikigami(sh, calc);
            return `<label class="item-box" style="margin:0; display:flex; align-items:center; gap:8px; cursor:pointer;">
              <input type="checkbox" class="uzumaki-chk" data-idx="${i}" data-dice="${esc(sc.uzumakiDice)}" onchange="updateUzumakiPreview()" />
              <div style="flex:1;">
                <b>${esc(sh.name)}</b>
                <span class="pill cyan">${esc(sc.grade)}</span>
                <span class="pill crimson">+${esc(sc.uzumakiDice)}</span>
                ${sc.uzumakiCanExtractTech ? `<span class="pill gold">✨ Extrai: ${esc(sh.curseTechniqueName || sh.curseTechniqueSkills?.[0]?.name || 'Técnica')}</span>` : ''}
              </div>
            </label>`;
          }).join('')}
        </div>
        <div id="uzumakiPreview" class="detected-strip" style="margin-top:10px;">
          <b>0 maldição(ões) • Dano total: 0</b>
        </div>
        <div class="overlay-footer">
          <button onclick="closeOverlay()">Cancelar</button>
          <button class="crimson" onclick="execUzumaki()">🌑 Disparar Uzumaki (Rolar &amp; Sacrificar)</button>
        </div>
      </div>
    </div>
  `);
}
function _sumUzumakiDice(diceList) {
  let totalD12 = 0;
  diceList.forEach(d => {
    const m = String(d || '').match(/(\d+)d12/i);
    if (m) totalD12 += parseInt(m[1], 10);
  });
  return totalD12;
}
function updateUzumakiPreview() {
  const chks = Array.from(document.querySelectorAll('.uzumaki-chk:checked'));
  const totalD12 = _sumUzumakiDice(chks.map(el => el.dataset.dice));
  const box = document.getElementById('uzumakiPreview');
  if (box) box.innerHTML = `<b>${chks.length} maldição(ões) selecionada(s) • Dano total: <span style="color:var(--text-crimson);">${totalD12 ? totalD12 + 'd12' : '0'}</span></b>`;
}
function execUzumaki(explicitIndices = null) {
  const c = currentChar();
  const calc = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c));
  const indices = Array.isArray(explicitIndices)
    ? explicitIndices.slice().sort((a, b) => b - a)
    : Array.from(document.querySelectorAll('.uzumaki-chk:checked')).map(el => parseInt(el.dataset.idx, 10)).sort((a, b) => b - a);
  if (!indices.length) { showNoticeToast('Selecione maldições', 'Marque pelo menos uma maldição para sacrificar.', 'info'); return; }
  const diceList = [];
  const extracted = [];
  const sacrificedNames = [];
  c.originChoices = c.originChoices || {};
  c.originChoices.uzumakiExtractedTechs = Array.isArray(c.originChoices.uzumakiExtractedTechs) ? c.originChoices.uzumakiExtractedTechs : [];
  indices.forEach(idx => {
    const sh = c.shikigamis?.[idx];
    if (!sh) return;
    const sc = computeShikigami(sh, calc);
    diceList.push(sc.uzumakiDice);
    sacrificedNames.push(sh.name);
    if (sc.uzumakiCanExtractTech) {
      const tName = (sh.curseTechniqueName || sh.curseTechniqueSkills?.[0]?.name || `Técnica de ${sh.name}`).trim();
      const entry = {
        id: 'uzu_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
        name: tName,
        sourceCurse: sh.name,
        grade: sc.grade,
        desc: `Técnica extraída de ${sh.name} (${sc.grade}) via Uzumaki — 1 uso único.`,
        used: false
      };
      c.originChoices.uzumakiExtractedTechs.push(entry);
      extracted.push(entry.name);
    }
    c.shikigamis.splice(idx, 1);
  });
  const totalD12 = _sumUzumakiDice(diceList);
  const formula = totalD12 > 0 ? `${totalD12}d12` : '1d12';
  const rolled = rollExpression(`Técnica Máxima: Uzumaki (${sacrificedNames.length} maldição(ões))`, formula, 'normal');
  if (!Array.isArray(explicitIndices)) closeOverlay();
  renderApp();
  showNoticeToast('🌑 Uzumaki disparado!', `${formula} = ${rolled} • ${sacrificedNames.length} sacrificada(s)${extracted.length ? ` • Extraída(s): ${extracted.join(', ')}` : ''}.`, 'success');
  return { formula, totalD12, rolled, sacrificed: sacrificedNames, extracted };
}
function useUzumakiExtractedTech(idx) {
  const et = currentChar()?.originChoices?.uzumakiExtractedTechs?.[idx];
  if (!et || et.used) return;
  et.used = true;
  renderApp();
  showNoticeToast('Técnica Extraída utilizada!', `${et.name} (de ${et.sourceCurse}) foi consumida.`, 'info');
}
function removeUzumakiExtractedTech(idx) {
  const arr = currentChar()?.originChoices?.uzumakiExtractedTechs;
  if (!arr) return;
  arr.splice(idx, 1);
  renderApp();
}

// ---------------- PAGE 7: TREINAMENTOS (v2.9 COMPLETO & MULTI-INSTÂNCIA) ----------------
function ensureTrainingInstances(c) {
  c.originChoices = c.originChoices || {};
  c.originChoices.trainingInstances = c.originChoices.trainingInstances || { manejo_arma: [], pericia: [] };
  if (!Array.isArray(c.originChoices.trainingInstances.manejo_arma)) c.originChoices.trainingInstances.manejo_arma = [];
  if (!Array.isArray(c.originChoices.trainingInstances.pericia)) c.originChoices.trainingInstances.pericia = [];
  if (!c.originChoices.trainingInstances.manejo_arma.length) {
    c.originChoices.trainingInstances.manejo_arma.push({
      id: 'tma_0', weaponId: '', weaponName: '', steps: [false, false, false, false, false], freeCursedProp: ''
    });
  }
  if (!c.originChoices.trainingInstances.pericia.length) {
    c.originChoices.trainingInstances.pericia.push({
      id: 'tper_0', skill: '', steps: [false, false, false, false, false]
    });
  }
  return c.originChoices.trainingInstances;
}
function _syncLegacyTrainingBridge(c, kind) {
  const ti = ensureTrainingInstances(c);
  c.trainings = c.trainings || {};
  c.originChoices.trainingTargets = c.originChoices.trainingTargets || {};
  if (kind === 'manejo_arma') {
    const first = ti.manejo_arma[0];
    c.trainings.manejo_arma = first ? [...first.steps] : [false, false, false, false, false];
    c.originChoices.trainingTargets.manejoArma = first ? (first.weaponName || first.weaponId || '') : '';
  } else if (kind === 'pericia') {
    const first = ti.pericia[0];
    c.trainings.pericia = first ? [...first.steps] : [false, false, false, false, false];
    c.originChoices.trainingTargets.pericia = first ? (first.skill || '') : '';
  }
}
function addManejoInst() {
  const c = currentChar();
  const ti = ensureTrainingInstances(c);
  ti.manejo_arma.push({ id: 'tma_' + Date.now(), weaponId: '', weaponName: '', steps: [false, false, false, false, false], freeCursedProp: '' });
  renderApp();
}
function removeManejoInst(i) {
  const c = currentChar();
  const ti = ensureTrainingInstances(c);
  if (ti.manejo_arma.length <= 1) { ti.manejo_arma[0] = { id: 'tma_0', weaponId: '', weaponName: '', steps: [false, false, false, false, false], freeCursedProp: '' }; }
  else ti.manejo_arma.splice(i, 1);
  _syncLegacyTrainingBridge(c, 'manejo_arma');
  renderApp();
}
function setManejoInstWeapon(i, packed) {
  const c = currentChar();
  const ti = ensureTrainingInstances(c);
  const inst = ti.manejo_arma[i];
  if (!inst) return;
  if (packed.startsWith('id:')) {
    const wid = packed.slice(3);
    const w = (c.weapons || []).find(wx => wx && wx.id === wid);
    inst.weaponId = wid;
    inst.weaponName = w ? w.name : '';
  } else if (packed.startsWith('cat:')) {
    const nm = packed.slice(4);
    inst.weaponId = '';
    inst.weaponName = nm;
  } else {
    inst.weaponId = '';
    inst.weaponName = packed;
  }
  _syncLegacyTrainingBridge(c, 'manejo_arma');
  renderApp();
}
function setManejoCustomName(i, val) {
  const c = currentChar();
  const inst = ensureTrainingInstances(c).manejo_arma[i];
  if (!inst) return;
  inst.weaponId = '';
  inst.weaponName = val;
  _syncLegacyTrainingBridge(c, 'manejo_arma');
  saveCharacters();
}
function setManejoInstProp(i, prop) {
  const c = currentChar();
  const inst = ensureTrainingInstances(c).manejo_arma[i];
  if (!inst) return;
  inst.freeCursedProp = prop;
  _syncLegacyTrainingBridge(c, 'manejo_arma');
  renderApp();
}
function toggleManejoInstStep(i, sIdx) {
  const c = currentChar();
  const inst = ensureTrainingInstances(c).manejo_arma[i];
  if (!inst) return;
  inst.steps[sIdx] = !inst.steps[sIdx];
  _syncLegacyTrainingBridge(c, 'manejo_arma');
  mutateCharWithResourceSync(c, () => {}, true);
}
function addPericiaInst() {
  const c = currentChar();
  ensureTrainingInstances(c).pericia.push({ id: 'tper_' + Date.now(), skill: '', steps: [false, false, false, false, false] });
  renderApp();
}
function removePericiaInst(i) {
  const c = currentChar();
  const ti = ensureTrainingInstances(c);
  if (ti.pericia.length <= 1) ti.pericia[0] = { id: 'tper_0', skill: '', steps: [false, false, false, false, false] };
  else ti.pericia.splice(i, 1);
  _syncLegacyTrainingBridge(c, 'pericia');
  renderApp();
}
function setPericiaInstSkill(i, skName) {
  const c = currentChar();
  const inst = ensureTrainingInstances(c).pericia[i];
  if (!inst) return;
  inst.skill = skName;
  _syncLegacyTrainingBridge(c, 'pericia');
  renderApp();
}
function togglePericiaInstStep(i, sIdx) {
  const c = currentChar();
  const inst = ensureTrainingInstances(c).pericia[i];
  if (!inst) return;
  inst.steps[sIdx] = !inst.steps[sIdx];
  _syncLegacyTrainingBridge(c, 'pericia');
  if (inst.steps[sIdx] && (sIdx === 0 || sIdx === 2) && !inst.skill && typeof openSkillPickerModal === 'function') {
    saveCharacters();
    openSkillPickerModal({
      title: `Treino de Perícia (${sIdx === 0 ? '1ª' : '3ª'} Etapa)`,
      desc: 'Escolha a perícia que receberá este treinamento (exceto Luta/Pontaria por regra padrão).',
      mode: sIdx === 0 ? 'maestria' : 'especialista',
      count: 1,
      excludeSkills: ['Luta', 'Pontaria'],
      allowDefer: false,
      onApply: (picked) => {
        if (picked[0]) {
          inst.skill = picked[0];
          _syncLegacyTrainingBridge(c, 'pericia');
          renderApp();
        }
      }
    });
    return;
  }
  renderApp();
}
function pickPericiaInstViaModal(i) {
  const c = currentChar();
  const inst = ensureTrainingInstances(c).pericia[i];
  if (!inst || typeof openSkillPickerModal !== 'function') return;
  openSkillPickerModal({
    title: 'Alvo: Treino de Perícia',
    desc: 'Escolha a perícia para esta trilha de treinamento.',
    mode: 'any',
    count: 1,
    allowDefer: false,
    onApply: (picked) => {
      if (picked[0]) {
        inst.skill = picked[0];
        _syncLegacyTrainingBridge(c, 'pericia');
        renderApp();
      }
    }
  });
}

function renderPageTreinamentos(c) {
  const ti = ensureTrainingInstances(c);
  const trManejoDef = TRAININGS.find(t => t.id === 'manejo_arma');
  const trPericiaDef = TRAININGS.find(t => t.id === 'pericia');
  const catWeapons = (window.CATALOG?.weapons || []).map(w => w.name).filter(Boolean);
  const weaponPropDefs = (typeof WEAPON_PROPS !== 'undefined' ? WEAPON_PROPS : []);
  const cursedPropNames = weaponPropDefs.map(p => p.name);
  const compTarget = c.originChoices?.trainingTargets?.compreensaoApt || '';
  const pfA = c.originChoices?.trainingTargets?.potFisicoA || 'for';
  const pfB = c.originChoices?.trainingTargets?.potFisicoB || 'des';
  const aptOpts = [['energia','Energia'],['controle','Controle e Leitura'],['barreira','Barreira'],['dominio','Domínio'],['reversa','Energia Reversa']];

  const manejoCardHtml = `
    <div class="card" style="border-color:rgba(6,182,212,0.4);">
      <div class="card-title">
        <span>Manejo de Arma <span class="pill cyan">${ti.manejo_arma.length} arma(s)</span></span>
        <button class="small cyan" onclick="addManejoInst()">+ Treinar outra arma</button>
      </div>
      <div class="small-text" style="margin-bottom:8px;">LB p. 361 — pode ser repetido em armas diferentes! Se a arma ainda <b>não</b> tem Maestria, a 1ª etapa concede Maestria automaticamente.</div>
      ${ti.manejo_arma.map((inst, ii) => {
        const matchedW = (c.weapons || []).find(w => w && ((inst.weaponId && w.id === inst.weaponId) || (inst.weaponName && normalizePt(w.name) === normalizePt(inst.weaponName))));
        const selVal = inst.weaponId && (c.weapons || []).some(w => w.id === inst.weaponId) ? `id:${inst.weaponId}` : (inst.weaponName ? `cat:${inst.weaponName}` : '');
        return `<div class="item-box" style="margin-bottom:8px;">
          <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; margin-bottom:6px;">
            <select style="flex:1 1 180px;" onchange="setManejoInstWeapon(${ii}, this.value)">
              <option value="">— Selecionar arma —</option>
              <optgroup label="Armas da Ficha">
                ${(c.weapons || []).map(w => `<option value="id:${esc(w.id)}" ${selVal === `id:${w.id}` ? 'selected' : ''}>${esc(w.name)}${w.hasMaestria === false ? ' (Sem M.)' : ''}</option>`).join('')}
              </optgroup>
              <optgroup label="Catálogo do Livro">
                ${catWeapons.map(nm => `<option value="cat:${esc(nm)}" ${selVal === `cat:${nm}` ? 'selected' : ''}>${esc(nm)}</option>`).join('')}
              </optgroup>
            </select>
            <input type="text" style="flex:1 1 130px; font-size:0.78rem;" placeholder="Ou nome livre..." value="${esc(inst.weaponName || '')}" oninput="setManejoCustomName(${ii}, this.value)" />
            ${ti.manejo_arma.length > 1 ? `<button class="small danger" onclick="removeManejoInst(${ii})">✕</button>` : ''}
          </div>
          ${matchedW ? `<div style="display:flex; flex-wrap:wrap; gap:4px; margin-bottom:6px;">
            <span class="pill green">✓ Vinculada: ${esc(matchedW.name)}</span>
            ${inst.steps[0] ? `<span class="pill cyan">${matchedW.hasMaestria === false ? 'Maestria concedida!' : '+1/+1 ativo'}</span>` : ''}
            ${inst.steps[1] ? `<span class="pill gold">+1d10 na linha de Combate</span>` : ''}
            ${inst.steps[2] ? `<span class="pill cyan">+1/+2 ativo</span>` : ''}
            ${inst.steps[3] ? `<span class="pill gold">Crítico do grupo</span>` : ''}
            ${inst.steps[4] && inst.freeCursedProp ? `<span class="pill gold">★ ${esc(inst.freeCursedProp)}</span>` : ''}
          </div>` : (inst.weaponName ? `<div class="small-text" style="color:var(--text-gold); margin-bottom:6px;">Aguardando arma "${esc(inst.weaponName)}" no Arsenal para aplicar buffs.</div>` : '')}
          ${(trManejoDef?.steps || []).map((st, sIdx) => {
            const checked = !!inst.steps[sIdx];
            return `<div class="step-row ${checked ? 'checked' : ''}" onclick="toggleManejoInstStep(${ii}, ${sIdx})"><input type="checkbox" ${checked ? 'checked' : ''} onclick="event.stopPropagation(); toggleManejoInstStep(${ii}, ${sIdx})" /><div><div style="font-size:0.79rem; font-weight:700;">${esc(st.label)}</div><div class="small-text">${esc(st.desc)}</div></div></div>`;
          }).join('')}
          ${inst.steps[4] ? (() => {
            const selPropDef = weaponPropDefs.find(p => p.name === inst.freeCursedProp);
            return `<div class="field" style="margin-top:6px;"><label>Propriedade Amaldiçoada Gratuita (Completo)</label><select onchange="setManejoInstProp(${ii}, this.value)"><option value="">— Escolher propriedade —</option>${cursedPropNames.map(pn => `<option value="${esc(pn)}" ${inst.freeCursedProp === pn ? 'selected' : ''}>${esc(pn)}</option>`).join('')}</select>${selPropDef?.desc ? `<div class="small-text" style="margin-top:4px; color:var(--text-cyan-soft);">★ <b>${esc(selPropDef.name)}:</b> ${esc(selPropDef.desc)}</div>` : ''}</div>`;
          })() : ''}
        </div>`;
      }).join('')}
    </div>`;

  const periciaCardHtml = `
    <div class="card" style="border-color:rgba(245,158,11,0.4);">
      <div class="card-title">
        <span>Treino de Perícia <span class="pill gold">${ti.pericia.length} perícia(s)</span></span>
        <button class="small gold" onclick="addPericiaInst()">+ Treinar outra perícia</button>
      </div>
      <div class="small-text" style="margin-bottom:8px;">LB p. 362 — pode ser repetido em perícias diferentes! (Não recomendado para Luta/Pontaria.)</div>
      ${ti.pericia.map((inst, ii) => {
        const isCombatSk = inst.skill === 'Luta' || inst.skill === 'Pontaria';
        return `<div class="item-box" style="margin-bottom:8px;">
          <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; margin-bottom:6px;">
            <select style="flex:1 1 180px;" onchange="setPericiaInstSkill(${ii}, this.value)">
              <option value="">— Escolher perícia —</option>
              ${SKILLS_DEF.map(sk => `<option value="${esc(sk.name)}" ${inst.skill === sk.name ? 'selected' : ''}>${esc(sk.name)}</option>`).join('')}
            </select>
            <button class="small cyan" onclick="pickPericiaInstViaModal(${ii})">🎯 Pop-up</button>
            ${ti.pericia.length > 1 ? `<button class="small danger" onclick="removePericiaInst(${ii})">✕</button>` : ''}
          </div>
          ${isCombatSk ? `<div class="small-text" style="color:var(--text-gold); margin-bottom:4px;">⚠️ Nota (LB p. 362): Treino de Perícia normalmente não se aplica a ${esc(inst.skill)}.</div>` : ''}
          ${(trPericiaDef?.steps || []).map((st, sIdx) => {
            const checked = !!inst.steps[sIdx];
            return `<div class="step-row ${checked ? 'checked' : ''}" onclick="togglePericiaInstStep(${ii}, ${sIdx})"><input type="checkbox" ${checked ? 'checked' : ''} onclick="event.stopPropagation(); togglePericiaInstStep(${ii}, ${sIdx})" /><div><div style="font-size:0.79rem; font-weight:700;">${esc(st.label)}</div><div class="small-text">${esc(st.desc)}</div></div></div>`;
          }).join('')}
        </div>`;
      }).join('')}
    </div>`;

  const otherCardsHtml = TRAININGS.filter(t => t.id !== 'manejo_arma' && t.id !== 'pericia').map(tr => {
    const states = c.trainings?.[tr.id] || [false, false, false, false, false];
    let extraControls = '';
    if (tr.id === 'compreensao') {
      extraControls = `<div class="field" style="margin-top:8px;">
        <label>Aptidão do Treinamento Completo (+1 Nível)${states[4] && compTarget ? ' <span class="pill green">✓ Ativo</span>' : ''}</label>
        <select onchange="setTrainingTarget('compreensaoApt', this.value)">
          <option value="">— Escolher aptidão —</option>
          ${aptOpts.map(([k, l]) => `<option value="${k}" ${compTarget === k ? 'selected' : ''}>${l}</option>`).join('')}
        </select>
      </div>
      ${states[3] ? `<button class="small cyan" style="margin-top:6px;" onclick="openCatalogModal('aptitudes')">📖 Escolher Aptidão da 4ª Etapa</button>` : ''}`;
    } else if (tr.id === 'potencial_fisico') {
      extraControls = `${states[1] ? `<button class="small gold" style="margin-top:6px;" onclick="openCatalogModal('dadivas')">📖 Escolher Dádiva da 2ª Etapa (+1 slot)</button>` : ''}
      ${states[3] ? `<div class="grid-2" style="gap:6px; margin-top:8px;">
        <div class="field"><label>4ª Etapa: Atributo 1 (+1 supera lim.)</label><select onchange="setTrainingTarget('potFisicoA', this.value)">${[['for','FOR'],['des','DES'],['con','CON']].map(([k,l]) => `<option value="${k}" ${pfA === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="field"><label>4ª Etapa: Atributo 2 (+1 supera lim.)</label><select onchange="setTrainingTarget('potFisicoB', this.value)">${[['for','FOR'],['des','DES'],['con','CON']].map(([k,l]) => `<option value="${k}" ${pfB === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      </div>` : ''}`;
    }
    return `<div class="card"><div class="card-title">${esc(tr.name)}</div>${tr.steps.map((st, idx) => {
      const checked = !!states[idx];
      return `<div class="step-row ${checked ? 'checked' : ''}" onclick="toggleTraining('${tr.id}', ${idx})"><input type="checkbox" ${checked ? 'checked' : ''} onclick="event.stopPropagation(); toggleTraining('${tr.id}', ${idx})" /><div><div style="font-size:0.79rem; font-weight:700;">${esc(st.label)}</div><div class="small-text">${esc(st.desc)}</div></div></div>`;
    }).join('')}${extraControls}</div>`;
  }).join('');

  return `
    ${renderSharedSyncBanner(c, 'Treinamentos')}
    <div class="card" style="margin-bottom:14px;">
      <div class="card-title">Treinamentos de Interlúdio (11 Trilhas do Livro v2.0)</div>
      <p class="small-text" style="margin:0;">Marque as etapas concluídas — movimento, dano desarmado, <b>PV/PE atuais e máximos</b>, Vigor, Dados de Vida, perícias, CA, limites, propriedades amaldiçoadas e aptidões atualizam automaticamente na ficha!</p>
    </div>
    <div class="trainings-grid">
      ${manejoCardHtml}
      ${periciaCardHtml}
      ${otherCardsHtml}
    </div>
  `;
}

// ---------------- PAGE 8: VOTOS DE RESTRIÇÃO (SEM LIMITE OBRIGATÓRIO) ----------------
function renderPageVotos(c, calc) {
  const votos = c.votos || [];
  const totalSlots = Math.max(calc.votosLimit, calc.activeVotosCount);
  const sealHtml = totalSlots > 0
    ? Array.from({ length: totalSlots }, (_, i) => {
        const filled = i < calc.activeVotosCount;
        const over = i >= calc.votosLimit;
        return `<div class="seal-slot ${filled ? (over ? 'over' : 'filled') : ''}" title="${over ? 'Voto além da referência do nível (permitido!)' : 'Dentro da referência do nível'}">${filled ? '束' : i + 1}</div>`;
      }).join('')
    : '<span class="small-text">Referência: Restringidos normalmente não usam Votos de Restrição, mas você pode registrar livremente.</span>';

  return `
    ${renderSharedSyncBanner(c, 'Votos de Restrição')}
    <div class="grid-2" style="margin-bottom:14px;">
      <div class="card" style="border-color:rgba(245,158,11,0.4);">
        <div class="card-title">
          <span style="color:var(--text-gold);">Votos de Restrição (${votos.filter(v => v.status === 'Ativo').length} ativos • ${calc.activeVotosCount} selo(s))</span>
          <button class="small gold" onclick="addBlankVoto()">+ Novo Voto</button>
        </div>
        <p class="muted" style="margin:0 0 6px;">Referência do nível (p. 369): normalmente até <b>${calc.votosLimit} voto(s)</b> pelo seu Bônus de Maestria (+${calc.maestria})${calc.isRestringido ? ' (Restringidos normalmente não usam votos)' : ''}. <b>Sem limite obrigatório:</b> adicione quantos votos precisar.</p>
        <div class="seal-slots">${sealHtml}</div>
      </div>
      <div class="card">
        <div class="card-title">Modelos Prontos do Livro (1 Clique)</div>
        <div style="display:flex; flex-wrap:wrap; gap:6px;">
          ${VOTO_PRESETS.map((vp, i) => `<button class="small cyan" onclick="addPresetVoto(${i})" title="${esc(vp.benefit)}">+ ${esc(vp.name)}</button>`).join('')}
        </div>
      </div>
    </div>
    ${votos.map((v, idx) => {
      const boxCls = v.status === 'Ativo' ? 'voto-ativo' : v.status === 'Quebrado' ? 'voto-quebrado' : '';
      const hasHoraExtra = (v.effects || []).some(e => e.type === 'horaExtra');
      return `
        <div class="item-box ${boxCls}" style="padding:14px; margin-bottom:12px;">
          <div class="item-top" style="margin-bottom:8px; padding-bottom:6px; border-bottom:1px solid var(--border-subtle);">
            <strong class="detail-link" onclick="openDetailModal('voto', ${idx})">${esc(v.name || 'Voto de Restrição')} <span class="info-dot">ⓘ</span></strong>
            <div class="btn-pair">
              <span class="pill">${esc(v.type || 'Voto Próprio')}</span>
              <span class="pill ${v.status === 'Ativo' ? 'gold' : v.status === 'Quebrado' ? 'red' : ''}">${esc(v.status || 'Ativo')}</span>
            </div>
          </div>
          <div class="grid-3" style="margin-bottom:10px;">
            <div class="field"><label>Nome do Voto</label><input type="text" value="${esc(v.name)}" oninput="setVotoFieldLive(${idx}, 'name', this.value)" /></div>
            <div class="field"><label>Tipo</label><select onchange="setVotoField(${idx}, 'type', this.value)">${['Voto Próprio', 'Voto Contratual', 'Voto Emergencial', 'Restrição Celeste'].map(tp => `<option ${v.type === tp ? 'selected' : ''}>${tp}</option>`).join('')}</select></div>
            <div class="field"><label>Status</label><div style="display:flex; gap:6px;"><select onchange="setVotoField(${idx}, 'status', this.value)">${['Ativo', 'Em Espera', 'Quebrado'].map(st => `<option ${v.status === st ? 'selected' : ''}>${st}</option>`).join('')}</select><button class="small danger" onclick="removeVoto(${idx})">Excluir</button></div></div>
          </div>
          <div class="grid-2" style="margin-bottom:10px;">
            <div class="field"><label>Partes Envolvidas</label><input type="text" value="${esc(v.parties || '')}" oninput="setVotoFieldLive(${idx}, 'parties', this.value)" /></div>
            ${hasHoraExtra ? `<div class="field"><label>Estado de Hora Extra</label><div class="btn-pair"><button class="small ${v.mode === 'trabalho' ? 'danger' : ''}" onclick="setVotoField(${idx}, 'mode', 'trabalho')">Trabalho (80% PE)</button><button class="small ${v.mode !== 'trabalho' ? 'gold' : ''}" onclick="setVotoField(${idx}, 'mode', 'extra')">Hora Extra (120% PE)</button></div></div>` : '<div></div>'}
          </div>
          <div class="grid-3" style="margin-bottom:10px;">
            <div class="field"><label>Condição / Restrição</label><textarea oninput="setVotoFieldLive(${idx}, 'condition', this.value)">${esc(v.condition || '')}</textarea></div>
            <div class="field"><label>Benefício Recebido</label><textarea oninput="setVotoFieldLive(${idx}, 'benefit', this.value)">${esc(v.benefit || '')}</textarea></div>
            <div class="field"><label>Penalidade por Quebra</label><textarea oninput="setVotoFieldLive(${idx}, 'penalty', this.value)">${esc(v.penalty || '')}</textarea></div>
          </div>
          <div>
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:6px;">
              <span class="small-text" style="font-weight:700;">Modificadores Automáticos (quando Ativo)</span>
              <div class="btn-pair">
                <button class="small gold" onclick="detectVotoEffects(${idx})">✨ Detectar do Texto</button>
                <button class="small cyan" onclick="addVotoEffect(${idx})">+ Adicionar Modificador</button>
              </div>
            </div>
            ${(v.effects || []).map((ef, ei) => `
              <div class="voto-eff-row">
                <select onchange="setVotoEff(${idx}, ${ei}, 'type', this.value)">
                  <option value="none" ${ef.type === 'none' ? 'selected' : ''}>Apenas registro</option>
                  <option value="dmgDice" ${ef.type === 'dmgDice' ? 'selected' : ''}>+ Dados de Dano (Todos)</option>
                  <option value="weaponDice" ${ef.type === 'weaponDice' ? 'selected' : ''}>+ Dados de Dano (Armas/Punhos)</option>
                  <option value="techDmgDice" ${ef.type === 'techDmgDice' ? 'selected' : ''}>+ Dados de Dano (Técnicas)</option>
                  <option value="unarmedDice" ${ef.type === 'unarmedDice' ? 'selected' : ''}>+ Dados de Dano (Desarmado)</option>
                  <option value="dmgDieStep" ${ef.type === 'dmgDieStep' ? 'selected' : ''}>+ Passo de Dado de Dano</option>
                  <option value="extraDmgDice" ${ef.type === 'extraDmgDice' ? 'selected' : ''}>+ Dano Extra (ex: 1d6)</option>
                  <option value="allDmgBonus" ${ef.type === 'allDmgBonus' ? 'selected' : ''}>+ Bônus de Dano Fixo</option>
                  <option value="allHitBonus" ${ef.type === 'allHitBonus' ? 'selected' : ''}>+ Bônus de Acerto</option>
                  <option value="critBonus" ${ef.type === 'critBonus' ? 'selected' : ''}>+ Margem de Crítico</option>
                  <option value="rd" ${ef.type === 'rd' ? 'selected' : ''}>+ Redução de Dano (RD)</option>
                  <option value="peMax" ${ef.type === 'peMax' ? 'selected' : ''}>+ PE Máximo</option>
                  <option value="peMultiplier" ${ef.type === 'peMultiplier' ? 'selected' : ''}>× Multiplicador PE</option>
                  <option value="vigorBonus" ${ef.type === 'vigorBonus' ? 'selected' : ''}>+ Vigor</option>
                  <option value="pvMax" ${ef.type === 'pvMax' ? 'selected' : ''}>+ PV Máximo</option>
                  <option value="cdBonus" ${ef.type === 'cdBonus' ? 'selected' : ''}>+ Bônus na CD</option>
                  <option value="ca" ${ef.type === 'ca' ? 'selected' : ''}>+ Defesa (CA)</option>
                  <option value="movimento" ${ef.type === 'movimento' ? 'selected' : ''}>+ Movimento (m)</option>
                  <option value="iniciativa" ${ef.type === 'iniciativa' ? 'selected' : ''}>+ Iniciativa</option>
                  <option value="atencao" ${ef.type === 'atencao' ? 'selected' : ''}>+ Atenção</option>
                  <option value="attr" ${ef.type === 'attr' ? 'selected' : ''}>+ Atributo</option>
                  <option value="attrMaxCap" ${ef.type === 'attrMaxCap' ? 'selected' : ''}>Limitar Atributo (máx)</option>
                  <option value="skillBonus" ${ef.type === 'skillBonus' ? 'selected' : ''}>+ Perícia</option>
                  <option value="horaExtra" ${ef.type === 'horaExtra' ? 'selected' : ''}>Regra: Hora Extra (80%/120%)</option>
                  <option value="revelandoMaoCD" ${ef.type === 'revelandoMaoCD' ? 'selected' : ''}>Regra: Revelando a Mão (+CD)</option>
                </select>
                ${(ef.type === 'attr' || ef.type === 'attrMaxCap') ? `<select onchange="setVotoEff(${idx}, ${ei}, 'target', this.value)">${ATTRS.map(a => `<option value="${a.key}" ${ef.target === a.key ? 'selected' : ''}>${a.short}</option>`).join('')}</select>` : ''}
                ${ef.type === 'skillBonus' ? `<select onchange="setVotoEff(${idx}, ${ei}, 'target', this.value)">${SKILLS_DEF.map(s => `<option value="${s.name}" ${ef.target === s.name ? 'selected' : ''}>${s.name}</option>`).join('')}</select>` : ''}
                ${ef.type === 'extraDmgDice' ? `<input type="text" placeholder="1d6" value="${esc(ef.value || '1d6')}" onchange="setVotoEff(${idx}, ${ei}, 'value', this.value.trim())" />` : (!['none', 'horaExtra', 'revelandoMaoCD'].includes(ef.type) ? `<input type="number" step="0.1" value="${ef.value ?? 0}" onchange="setVotoEff(${idx}, ${ei}, 'value', +this.value||0)" />` : '')}
                <button class="small danger" onclick="removeVotoEffect(${idx}, ${ei})">✕</button>
              </div>
            `).join('') || '<div class="small-text">Nenhum modificador automático configurado.</div>'}
          </div>
        </div>
      `;
    }).join('') || '<div class="card muted">Nenhum voto de restrição registrado ainda.</div>'}
  `;
}

// ---------------- PAGE 9: APARÊNCIA & HISTÓRIA ----------------
function renderPageHistoria(c) {
  const ap = c.appearance || {};
  const fields = [
    ['idade', 'Idade'], ['altura', 'Altura'], ['peso', 'Peso'], ['genero', 'Gênero'],
    ['cabelos', 'Cabelos'], ['olhos', 'Olhos'], ['pele', 'Pele'], ['aura', 'Cor / Aspecto da Aura'],
    ['roupas', 'Roupas'], ['tamanho', 'Tamanho'], ['marcas', 'Marcas / Cicatrizes']
  ];
  return `
    <div class="grid-2">
      <div class="card">
        <div class="card-title">Aparência &amp; Personalidade</div>
        <div class="grid-3" style="margin-bottom:12px;">
          ${fields.map(([k, lbl]) => `<div class="field"><label>${lbl}</label><input type="text" value="${esc(ap[k] || '')}" oninput="setAppField('${k}', this.value)" /></div>`).join('')}
        </div>
        <div class="grid-2">
          <div class="field"><label>Traços de Personalidade</label><textarea oninput="setAppField('tracos', this.value)">${esc(ap.tracos || '')}</textarea></div>
          <div class="field"><label>Ideais</label><textarea oninput="setAppField('ideais', this.value)">${esc(ap.ideais || '')}</textarea></div>
          <div class="field"><label>Ligações</label><textarea oninput="setAppField('ligacoes', this.value)">${esc(ap.ligacoes || '')}</textarea></div>
          <div class="field"><label>Defeitos</label><textarea oninput="setAppField('defeitos', this.value)">${esc(ap.defeitos || '')}</textarea></div>
        </div>
      </div>
      <div class="card">
        <div class="card-title">História do Personagem</div>
        <textarea style="min-height:390px;" oninput="setAppField('historia', this.value)">${esc(ap.historia || '')}</textarea>
      </div>
    </div>
  `;
}

// ---------------- PAGE 10: COMPÊNDIO ----------------
function renderPageCompendio() {
  const tabs = [
    ['techniques', `Técnicas (${window.CATALOG?.techniques?.length || 0})`],
    ['techSkills', `Hab. Técnica/Estilo (${window.CATALOG?.techSkills?.length || 0})`],
    ['shikigamiPresets', `Invocações (${window.CATALOG?.shikigamiPresets?.length || 0})`],
    ['shikigamiActions', `Ações Invoc. (${window.CATALOG?.shikigamiActions?.length || 0})`],
    ['shikigamiFeatures', `Caract. Invoc. (${window.CATALOG?.shikigamiFeatures?.length || 0})`],
    ['talents', `Talentos (${window.CATALOG?.talents?.length || 0})`],
    ['aptitudes', `Aptidões (${window.CATALOG?.aptitudes?.length || 0})`],
    ['weapons', `Armas (${window.CATALOG?.weapons?.length || 0})`],
    ['specialItems', `Itens (${window.CATALOG?.specialItems?.length || 0})`],
    ['anatomies', `Anatomias (${window.CATALOG?.anatomies?.length || 0})`],
    ['dadivas', `Dádivas (${window.CATALOG?.dadivas?.length || 0})`],
    ['kits', `Kits (${window.CATALOG?.kits?.length || 0})`],
    ['conditions', `Condições (${window.CATALOG?.conditions?.length || 0})`],
    ['origens', 'Origens & Clãs']
  ];
  const q = compFilter.toLowerCase();
  let body = '';
  if (compTab === 'origens') {
    body = Object.entries(ORIGINS).map(([k, v]) => `<div class="item-box"><strong>${esc(k)}</strong><div class="muted">${esc(v.summary)}</div></div>`).join('')
      + Object.entries(CLANS).map(([k, v]) => `<div class="item-box"><strong>${esc(k)}</strong> <span class="pill cyan">Técnicas: ${esc(v.techniques.join(', '))}</span><div class="muted">${esc(v.desc)}</div></div>`).join('');
  } else {
    const allList = window.CATALOG?.[compTab] || [];
    const list = allList
      .map((x, realIdx) => ({ x, realIdx }))
      .filter(({ x }) =>
        !q || x.name.toLowerCase().includes(q) || (x.desc || x.basicDesc || '').toLowerCase().includes(q) || (x.category || x.cat || x.skill || x.source || x.grade || '').toLowerCase().includes(q)
      );
    body = list.map(({ x, realIdx }) => `
      <div class="item-box">
        <div class="item-top">
          <strong class="detail-link" onclick="openDetailModal('catalog', '${esc(compTab)}', ${realIdx})">${esc(x.name)} <span class="info-dot">ⓘ</span></strong>
          <div class="btn-pair">
            ${x.category || x.cat || x.source || x.grade || x.actionType ? `<span class="pill">${esc(x.category || x.cat || x.source || x.grade || x.actionType)}</span>` : ''}
            ${x.level !== undefined ? `<span class="pill cyan">Nív ${x.level}</span>` : ''}
            ${x.prereq ? `<span class="pill gold">Req: ${esc(x.prereq)}</span>` : ''}
            ${x.dmg ? `<span class="pill cyan">${esc(x.dmg)}</span>` : ''}
            ${x.cost ? `<span class="pill green">Custo ${x.cost}</span>` : ''}
          </div>
        </div>
        <div class="muted">${esc(x.desc || x.basicDesc || x.props || (x.attrs ? `FOR ${x.attrs.for} DES ${x.attrs.des} CON ${x.attrs.con} INT ${x.attrs.int} SAB ${x.attrs.sab} CAR ${x.attrs.car}` : ''))}</div>
      </div>
    `).join('');
  }
  return `
    <div class="card">
      <div class="card-title">Compêndio Completo — Livro Básico v2.0 &amp; Enciclopédia Amaldiçoada</div>
      <div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:12px;">
        <input type="text" style="max-width:290px;" placeholder="Pesquisar no livro..." value="${esc(compFilter)}" oninput="compFilter=this.value; updateCompendiumBody()" />
        ${tabs.map(([id, lbl]) => `<button class="small ${compTab === id ? 'primary' : ''}" onclick="compTab='${id}'; renderActiveOnly()">${lbl}</button>`).join('')}
      </div>
      <div id="compBody">${body}</div>
    </div>
  `;
}

function updateCompendiumBody() {
  const el = document.getElementById('compBody');
  if (!el) return;
  const temp = document.createElement('div');
  temp.innerHTML = renderPageCompendio();
  const fresh = temp.querySelector('#compBody');
  if (fresh) el.innerHTML = fresh.innerHTML;
}

function renderActiveOnly() {
  renderActivePage(currentChar(), computeSheetFull(currentChar()));
}

// ---------------- FULL-PAGE CATALOG SELECTOR (+ DO LIVRO) ----------------
let catModalType = null;
let catSearch = '';
let catFilterLevel = null;
let catFilterTech = 'all';
let catFilterSpec = 'owned';
let catTargetShikiIdx = null;
let catTargetTechId = 'primary';
let catSessionAdded = 0;
let pendingCatIdx = null;

function openCatalogModal(type, levelFilter = null, shikiIdx = null, opts = {}) {
  const c = currentChar();
  catModalType = type;
  catSearch = '';
  catFilterLevel = levelFilter;
  catTargetShikiIdx = shikiIdx;
  catTargetTechId = opts.targetTechId || (c?.activeTechniqueId || 'primary');
  catSessionAdded = 0;
  if (type === 'techSkills') {
    const tName = getTechObjById(c, catTargetTechId)?.name || c?.technique?.name || '';
    const hasMatch = (window.CATALOG?.techSkills || []).some(sk => sk.category === tName);
    catFilterTech = hasMatch ? tName : 'all';
  }
  if (type === 'specAbilities') {
    catFilterSpec = 'owned';
  }
  renderCatalogOverlay(true);
}

function getCatalogItems(type) {
  const c = currentChar();
  const calc = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c));
  if (type === 'specAbilities') {
    const allSpecs = window.CATALOG?.specAbilities || {};
    if (catFilterSpec === 'all') {
      return Object.entries(allSpecs).flatMap(([sp, arr]) => (arr || []).map(a => ({ ...a, _spec: sp, category: sp })));
    }
    if (catFilterSpec === 'owned') {
      return (calc.ownedSpecs || [c.spec]).flatMap(sp => (allSpecs[sp] || []).map(a => ({ ...a, _spec: sp, category: sp })));
    }
    return (allSpecs[catFilterSpec] || []).map(a => ({ ...a, _spec: catFilterSpec, category: catFilterSpec }));
  }
  return window.CATALOG?.[type] || [];
}

function countItemOwnedInChar(c, type, name) {
  if (!c || !name) return 0;
  if (type === 'talents') return (c.talents || []).filter(x => x && x.name === name).length;
  if (type === 'specAbilities') return (c.specAbilities || []).filter(x => x && x.name === name).length;
  if (type === 'aptitudes') return (c.aptitudes || []).filter(x => x && x.name === name).length;
  if (type === 'techSkills') return (c.technique?.skills || []).filter(x => x && x.name === name).length;
  if (type === 'weapons') return (c.weapons || []).filter(x => x && x.name === name).length;
  if (type === 'specialItems') return (c.inventory || []).filter(x => x && x.name === name).length;
  if (type === 'anatomies') return (c.originChoices?.anatomies || []).filter(x => (typeof x === 'string' ? x : x?.name) === name).length;
  if (type === 'dadivas') return (c.originChoices?.dadivas || []).filter(x => (typeof x === 'string' ? x : x?.name) === name).length;
  if (type === 'kits') return (c.kits || []).filter(x => (typeof x === 'string' ? x : x?.name) === name).length;
  if (type === 'shikigamiPresets') return (c.shikigamis || []).filter(x => x && x.name === name).length;
  if (type === 'shikigamiActions' && catTargetShikiIdx !== null) return (c.shikigamis?.[catTargetShikiIdx]?.actionsList || []).filter(x => x && x.name === name).length;
  if (type === 'shikigamiFeatures' && catTargetShikiIdx !== null) return (c.shikigamis?.[catTargetShikiIdx]?.featuresList || []).filter(x => x && x.name === name).length;
  return 0;
}

function renderCatalogOverlay(scrollTop = false) {
  const c = currentChar();
  const calc = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c));
  const titleMap = {
    techniques: catTargetTechId === 'new' ? 'Importar Nova Técnica Base do Livro' : 'Selecionar Técnica — Enciclopédia Amaldiçoada & Livro Básico',
    techSkills: 'Adicionar Habilidade de Técnica / Estilo do Livro',
    talents: 'Adicionar Talento do Livro',
    aptitudes: 'Adicionar Aptidão Amaldiçoada do Livro',
    specAbilities: 'Adicionar Habilidade de Especialização (Livre)',
    weapons: 'Adicionar Arma do Livro (incl. Grau Especial)',
    specialItems: 'Adicionar Item Especial do Livro',
    anatomies: 'Adicionar Característica de Anatomia',
    dadivas: 'Adicionar Dádiva do Céu',
    shikigamiPresets: 'Invocações Canônicas — Enciclopédia Amaldiçoada',
    shikigamiActions: 'Adicionar Ação de Invocação (p. 215)',
    shikigamiFeatures: 'Adicionar Característica de Invocação (pp. 216–217)',
    kits: 'Adicionar Kit de Ferramentas (LB pp. 164–167)'
  };
  const items = getCatalogItems(catModalType);
  const filtered = filterCatalog(items);
  const techCats = Array.from(new Set((window.CATALOG?.techSkills || []).map(s => s.category).filter(Boolean))).sort();

  const luPaused = (typeof luState !== 'undefined' && luState.open && luState.pausedForCatalog) ? luState.pausedForCatalog : null;
  const luDone = luPaused ? (luPaused.picked >= luPaused.needed) : false;
  const catCloseAction = luPaused ? `luResumeFromCatalog(${luDone ? 'true' : 'false'})` : 'closeOverlay()';
  const catCloseLabel = luPaused
    ? (luDone ? 'Concluir e Voltar ✓' : '← Voltar à Evolução')
    : (catSessionAdded > 0 ? 'Concluir e Voltar ✓' : 'Voltar ✕');
  const luBannerHtml = luPaused ? `
    <div id="luCatalogBanner" class="lu-cat-banner ${luDone ? 'done' : ''}">
      <div>
        <b>${luDone ? '✓ Recompensa reivindicada' : '⬆️ Reivindicando recompensa de nível'}</b>
        <span class="pill ${luDone ? 'green' : 'gold'}" style="margin-left:6px;">${luPaused.picked} / ${luPaused.needed}</span>
        ${luPaused.pickedNames?.length ? `<span class="small-text" style="margin-left:6px;">(${esc(luPaused.pickedNames.slice(-3).join(', '))})</span>` : ''}
      </div>
      <button class="small ${luDone ? 'primary' : ''}" onclick="luResumeFromCatalog(${luDone ? 'true' : 'false'})">${luDone ? '✓ Voltar e Avançar Evolução' : '← Voltar à Evolução'}</button>
    </div>` : '';

  openOverlay(`
    <div class="overlay-view">
      <div class="overlay-header">
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <h2>${esc(titleMap[catModalType] || 'Catálogo do Livro')}</h2>
          <span class="pill gold cat-session-pill" id="catSessionPill" style="display:${catSessionAdded > 0 ? 'inline-flex' : 'none'};">${catSessionAdded} adicionado(s)</span>
        </div>
        <button id="catHeaderCloseBtn" class="small ${catSessionAdded > 0 || luDone ? 'primary' : ''}" onclick="${catCloseAction}">${catCloseLabel}</button>
      </div>
      <div class="overlay-body">
        ${luBannerHtml}
        <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center;">
          <input type="text" style="flex:1 1 220px;" placeholder="Filtrar por nome, categoria ou descrição..." value="${esc(catSearch)}" oninput="catSearch=this.value; updateCatalogOverlayList()" />
          ${catModalType === 'techSkills' ? `
            <select style="width:auto; max-width:240px;" onchange="catFilterTech=this.value; updateCatalogOverlayList()">
              <option value="all" ${catFilterTech === 'all' ? 'selected' : ''}>Todas as Técnicas (${(window.CATALOG?.techSkills || []).length})</option>
              ${techCats.map(tc => `<option value="${esc(tc)}" ${catFilterTech === tc ? 'selected' : ''}>${esc(tc)}</option>`).join('')}
            </select>
            <select style="width:auto;" onchange="catFilterLevel=this.value===''?null:+this.value; updateCatalogOverlayList()">
              <option value="" ${catFilterLevel === null ? 'selected' : ''}>Todos os Níveis</option>
              ${[0, 1, 2, 3, 4, 5].map(l => `<option value="${l}" ${catFilterLevel === l ? 'selected' : ''}>Nível ${l}</option>`).join('')}
            </select>
          ` : ''}
          ${catModalType === 'specAbilities' ? `
            <select style="width:auto; max-width:240px;" onchange="catFilterSpec=this.value; renderCatalogOverlay()">
              <option value="owned" ${catFilterSpec === 'owned' ? 'selected' : ''}>Minhas Especializações</option>
              <option value="all" ${catFilterSpec === 'all' ? 'selected' : ''}>Todas as Especializações</option>
              ${Object.keys(SPECS).map(sp => `<option value="${esc(sp)}" ${catFilterSpec === sp ? 'selected' : ''}>${esc(sp)}</option>`).join('')}
            </select>
          ` : ''}
        </div>
        ${catModalType === 'techniques' ? `<p class="small-text" style="margin:8px 0 0;"><b>${(window.CATALOG?.techniques || []).length} técnicas disponíveis</b>. ${catTargetTechId === 'new' ? 'Escolha para adicionar como <b>Nova Técnica Base</b>.' : 'Clique em <b>Aplicar Base</b> ou <b>Aplicar + Tudo</b> para importar habilidades e invocações!'}</p>` : `<div class="small-text" style="margin:6px 0 0;">✨ Modo multi-adição: adicione quantos itens quiser sem fechar esta janela! Requerimentos são apenas informativos.</div>`}
        <div class="catalog-list-flow" id="catalogOverlayList">
          ${buildCatalogListHtml(items, filtered, c, calc)}
        </div>
        ${catModalType !== 'techniques' ? `<div class="overlay-footer"><button class="primary" onclick="${catCloseAction}">${catCloseLabel}</button></div>` : ''}
      </div>
    </div>
  `, { scrollTop });
}

function filterCatalog(items) {
  let q = normalizePt(catSearch || '');
  if (q === 'aumento de atributo' || q === 'aumentar atributo') q = 'incremento de atributo';
  return items.filter(it => {
    if (catModalType === 'techSkills') {
      if (catFilterLevel !== null && it.level !== catFilterLevel) return false;
      if (catFilterTech && catFilterTech !== 'all' && it.category !== catFilterTech) return false;
    }
    if (!q) return true;
    const hay = normalizePt(`${it.name || ''} ${it.desc || it.basicDesc || ''} ${it.category || it.cat || it.source || it.grade || ''}`);
    if (q.includes('aumento de atributo') && hay.includes('incremento de atributo')) return true;
    return hay.includes(q);
  });
}

function buildCatalogListHtml(items, filtered, c, calc) {
  return filtered.map(it => {
    const pr = it.prereq ? checkPrereq(it.prereq, c, calc, it._spec || null) : { ok: true, reason: '' };
    const realIdx = items.indexOf(it);
    const hasAuto = !!(it.auto || (it.effects && it.effects.length) || it.gradeScale);
    if (catModalType === 'techniques') {
      const skCount = (it.skills || []).length;
      const invCount = (it.invocations || []).length;
      return `
        <div class="item-box" style="margin:0;">
          <div class="item-top">
            <div>
              <strong>${esc(it.name)}</strong>
              <span class="pill">${esc(it.source || '')}</span>
              <span class="pill cyan">${skCount} hab.</span>
              ${it.domainName ? `<span class="pill gold">Domínio</span>` : ''}
              ${invCount ? `<span class="pill green">${invCount} invocaç.</span>` : ''}
            </div>
            <div class="btn-pair">
              <button class="small" onclick="applyBookTechnique(${realIdx}, false)">${catTargetTechId === 'new' ? 'Adicionar Base' : 'Aplicar Base'}</button>
              <button class="small primary" onclick="applyBookTechnique(${realIdx}, true)">${catTargetTechId === 'new' ? 'Adicionar + Tudo' : 'Aplicar + Tudo'}</button>
            </div>
          </div>
          <div class="muted">${esc((it.basicDesc || '').slice(0, 320))}${(it.basicDesc || '').length > 320 ? '…' : ''}</div>
        </div>
      `;
    }
    const ownedCnt = countItemOwnedInChar(c, catModalType, it.name);
    if (catModalType === 'shikigamiPresets') {
      return `
        <div class="item-box" style="margin:0;">
          <div class="item-top">
            <div>
              <strong>${esc(it.name)}</strong>
              <span class="pill cyan">${esc(it.grade)}</span>
              <span class="pill gold">${it.cost} PE</span>
              <span class="pill">${esc(it.source)}</span>
              ${ownedCnt > 0 ? `<span class="pill green">✓ Na ficha${ownedCnt > 1 ? ` (×${ownedCnt})` : ''}</span>` : ''}
            </div>
            <button class="small primary" onclick="pickCatalogItem(${realIdx})">+ Invocar / Adicionar</button>
          </div>
          <div class="small-text">FOR ${it.attrs.for} • DES ${it.attrs.des} • CON ${it.attrs.con} • INT ${it.attrs.int} • SAB ${it.attrs.sab} • CAR ${it.attrs.car} — ${(it.actionsList || []).length} ação(ões), ${(it.featuresList || []).length} característica(s)</div>
        </div>
      `;
    }
    return `
      <div class="item-box" style="margin:0;">
        <div class="item-top">
          <div>
            <strong>${esc(it.name)}</strong>
            ${it.category || it.cat || it.source || it.actionType ? `<span class="pill">${esc(it.category || it.cat || it.source || it.actionType)}</span>` : ''}
            ${it.level !== undefined ? `<span class="pill cyan">Nív ${it.level}</span>` : ''}
            ${it.dmg ? `<span class="pill gold">${esc(it.dmg)}</span>` : ''}
            ${hasAuto ? '<span class="pill green">Auto</span>' : ''}
            ${ownedCnt > 0 ? `<span class="pill green">✓ Na ficha${ownedCnt > 1 ? ` (×${ownedCnt})` : ''}</span>` : ''}
            ${it.prereq ? `<span class="pill ${pr.ok ? 'green' : 'gold'}">${pr.ok ? `Req: ${esc(it.prereq)} ✓` : `Req: ${esc(it.prereq)} (falta: ${esc(pr.reason)}) — livre`}</span>` : ''}
          </div>
          <button class="small primary" onclick="pickCatalogItem(${realIdx})">+ Adicionar</button>
        </div>
        <div class="muted">${esc(it.desc || it.basicDesc || `${it.dmg} | Crit ${it.crit} | ${it.props}`)}</div>
      </div>
    `;
  }).join('') || '<div class="muted">Nenhum item encontrado.</div>';
}

function updateCatalogOverlayList() {
  const box = document.getElementById('catalogOverlayList');
  if (!box) return;
  const c = currentChar();
  const calc = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c));
  const items = getCatalogItems(catModalType);
  box.innerHTML = buildCatalogListHtml(items, filterCatalog(items), c, calc);
  const pill = document.getElementById('catSessionPill');
  if (pill) {
    pill.textContent = `${catSessionAdded} adicionado(s)`;
    pill.style.display = catSessionAdded > 0 ? 'inline-flex' : 'none';
  }
}

function applyBookTechnique(idx, importAll) {
  const c = currentChar();
  const it = (window.CATALOG?.techniques || [])[idx];
  if (!it) return;
  const res = applyTechniqueTemplateToChar(c, it, { mode: importAll ? 'all' : 'base', targetTechId: catTargetTechId || 'primary' });
  saveCharacters();
  showNoticeToast(
    catTargetTechId === 'new' ? 'Nova técnica adicionada!' : 'Técnica aplicada!',
    importAll ? `${it.name}: ${res.addedSkills} habilidade(s)${res.addedInvs ? ` e ${res.addedInvs} invocação(ões)` : ''} importadas.` : `${it.name} definida como base.`,
    'success'
  );
  catTargetTechId = c.activeTechniqueId || 'primary';
  closeOverlay();
}

function pickCatalogItem(idx) {
  const c = currentChar();
  pendingCatIdx = idx;
  const items = getCatalogItems(catModalType);
  const it = items[idx];
  if (!it) return;

  const markAdded = (msg) => {
    catSessionAdded++;
    if (typeof recordLevelUpCatalogPick === 'function') recordLevelUpCatalogPick(c, it.name, catModalType);
    saveCharacters();
    updateCatalogOverlayList();
    showNoticeToast('Adicionado!', msg || `${it.name} incluído na ficha.`, 'success');
  };

  if (catModalType === 'techSkills') {
    const destTechId = catTargetTechId && catTargetTechId !== 'new' ? catTargetTechId : (c.activeTechniqueId || 'primary');
    mutateCharWithResourceSync(c, () => {
      c.technique.skills.push({
        id: 'ts_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
        techId: destTechId,
        name: it.name,
        level: it.level ?? (catFilterLevel ?? 1),
        type: it.type || 'Dano',
        action: it.action || 'Comum',
        range: it.range || '12m',
        area: it.area || '-',
        dmg: it.dmg || '',
        manualDmgOverride: '',
        costOverride: it.costOverride ?? null,
        desc: it.desc || '',
        effects: JSON.parse(JSON.stringify(it.effects || [])),
        sustainCost: it.sustainCost || 0,
        reactionDmg: it.reactionDmg || '',
        reactionDmgType: it.reactionDmgType || '',
        requiresSkill: it.requiresSkill || '',
        active: !(it.defaultInactive),
        isCustom: false
      });
    }, false);
    markAdded(`${it.name} adicionada (Nív. ${it.level ?? 1}).`);
    return;
  }

  if (catModalType === 'shikigamiPresets') {
    c.shikigamis.push(JSON.parse(JSON.stringify({ ...it, pvCur: null })));
    if (typeof syncNucleusSharedState === 'function') syncNucleusSharedState(c, false);
    markAdded(`${it.name} pronta na aba Invocações.`);
    return;
  }
  if (catModalType === 'shikigamiActions' && catTargetShikiIdx !== null && c.shikigamis[catTargetShikiIdx]) {
    const sh = c.shikigamis[catTargetShikiIdx];
    sh.actionsList = Array.isArray(sh.actionsList) ? sh.actionsList : [];
    sh.actionsList.push(JSON.parse(JSON.stringify({ ...it, active: true, isCustom: false, manualDmgOverride: '' })));
    if (typeof syncNucleusSharedState === 'function') syncNucleusSharedState(c, false);
    markAdded(`${it.name} adicionada à invocação.`);
    return;
  }
  if (catModalType === 'shikigamiFeatures' && catTargetShikiIdx !== null && c.shikigamis[catTargetShikiIdx]) {
    const sh = c.shikigamis[catTargetShikiIdx];
    sh.featuresList = Array.isArray(sh.featuresList) ? sh.featuresList : [];
    sh.featuresList.push(JSON.parse(JSON.stringify({ ...it, active: true, isCustom: false })));
    if (typeof syncNucleusSharedState === 'function') syncNucleusSharedState(c, false);
    markAdded(`${it.name} adicionada à invocação.`);
    return;
  }

  const initActive = !it.defaultInactive && !it.auto?.defaultInactive;
  if (catModalType === 'talents' && it.auto?.choiceType) { showChoiceScreen(it.name, it.desc, it.auto); return; }
  if (catModalType === 'aptitudes' && it.auto?.choiceType) { showChoiceScreen(it.name, it.desc, it.auto); return; }
  if (catModalType === 'specAbilities' && it.auto?.choiceType) { showChoiceScreen(it.name, it.desc, it.auto); return; }
  if (catModalType === 'specialItems' && it.auto?.choiceType) { showChoiceScreen(it.name, it.desc, it.auto); return; }
  if (catModalType === 'anatomies' && it.choiceType === 'skill') { showChoiceScreen(it.name, it.desc, { choiceType: 'skill', choiceLabel: 'Escolha a Perícia (+2)' }); return; }
  if (catModalType === 'dadivas') {
    const dAuto = it.auto || (it.choiceType ? { choiceType: it.choiceType, choiceLabel: it.choiceLabel || 'Escolha', choices: it.choices || [] } : null);
    if (dAuto?.choiceType) { showChoiceScreen(it.name, it.desc, dAuto); return; }
  }

  mutateCharWithResourceSync(c, () => {
    if (catModalType === 'talents') {
      c.talents.push({ name: it.name, desc: it.desc, active: initActive, isCustom: false });
    } else if (catModalType === 'aptitudes') {
      c.aptitudes.push({ name: it.name, category: it.category, desc: it.desc, active: initActive, isCustom: false });
    } else if (catModalType === 'specAbilities') {
      c.specAbilities.push({ name: it.name, spec: it._spec || c.spec, curUses: 0, maxUses: 0, cost: '-', desc: it.desc, active: initActive, isCustom: false });
    } else if (catModalType === 'weapons') {
      c.weapons.push({
        id: 'w_' + Date.now() + '_' + Math.random().toString(36).slice(2, 4), name: it.name, cat: it.cat, group: it.group, dmg: it.dmg, crit: it.crit, type: it.type, props: it.props,
        attr: it.attr || 'for', dmgAttr: 'same', skill: it.ranged ? 'Pontaria' : 'Luta', grade: (/Grau Especial/i.test(it.cat || '') || /Grau Especial/i.test(it.props || '')) ? 'especial' : 'comum', ranged: !!it.ranged, hasMaestria: true, addMaestriaToDmg: false,
        cursedProps: [...(it.cursedProps || [])], equipped: true, spaces: 1,
        customBonusHit: 0, customBonusDmg: 0, customBonusDice: 0, manualDmgOverride: ''
      });
    } else if (catModalType === 'specialItems') {
      c.inventory.push({
        id: 'i_' + Date.now() + '_' + Math.random().toString(36).slice(2, 4), name: it.name, cat: it.cat, qty: 1, spaces: it.spaces || 1,
        cost: it.cost, equipped: ['Acessório', 'Escudo (Grau Especial)', 'Uniforme (Grau Especial)'].includes(it.cat), active: true, desc: it.desc
      });
    } else if (catModalType === 'anatomies') {
      c.originChoices.anatomies.push({ name: it.name, desc: it.desc, choice: '', active: true });
    } else if (catModalType === 'dadivas') {
      c.originChoices.dadivas.push({ name: it.name, desc: it.desc, active: true });
    } else if (catModalType === 'kits') {
      c.kits = Array.isArray(c.kits) ? c.kits : [];
      c.kits.push({
        name: it.name,
        skill: it.oficio || it.skill || 'Ofício',
        craftCds: it.craftCds || null,
        craftType: it.craftType || '',
        buffKind: it.buffKind || 'craft',
        desc: it.desc || '',
        active: true,
        isCustom: false
      });
    }
  }, true);
  markAdded(catModalType === 'kits' ? `${it.name} (${it.oficio || it.skill || 'Ofício'}) concede Maestria automática.` : `${it.name} adicionado à ficha.`);
}

function showChoiceScreen(name, desc, auto) {
  const allSkills = SKILLS_DEF.map(s => s.name);
  const trSkills = ['Fortitude', 'Reflexos', 'Astúcia', 'Vontade'];
  const aptKeys = [['energia', 'Energia'], ['controle', 'Controle e Leitura'], ['barreira', 'Barreira'], ['dominio', 'Domínio'], ['reversa', 'Energia Reversa']];
  let fieldsHtml = '';

  if (auto.choiceType === 'attribute') {
    fieldsHtml = `<div class="field"><label>${esc(auto.choiceLabel)}</label><select id="choiceSel1">${ATTRS.map(a => `<option value="${a.key}">${a.name}</option>`).join('')}</select></div>`;
  } else if (auto.choiceType === 'choiceList' || auto.choiceType === 'skillTR') {
    fieldsHtml = `<div class="field"><label>${esc(auto.choiceLabel)}</label><select id="choiceSel1">${auto.choices.map(ch => `<option value="${esc(ch)}">${esc(ch.length === 3 ? ch.toUpperCase() : ch)}</option>`).join('')}</select></div>`;
  } else if (auto.choiceType === 'allyType') {
    fieldsHtml = `<div class="field" style="grid-column:1/-1;"><label>${esc(auto.choiceLabel || 'Tipo de Aliado')}</label><select id="choiceSel1">${(auto.choices || Object.keys(ALLY_TYPES_DEF)).map(ch => `<option value="${esc(ch)}">${esc(ch)} — ${esc(ALLY_TYPES_DEF[ch]?.iniciante?.summary || '')}</option>`).join('')}</select></div>`;
  } else if (auto.choiceType === 'skill') {
    fieldsHtml = `<div class="field"><label>${esc(auto.choiceLabel)}</label><select id="choiceSel1">${allSkills.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join('')}</select></div>`;
  } else if (auto.choiceType === 'aptitude') {
    fieldsHtml = `<div class="field"><label>${esc(auto.choiceLabel)}</label><select id="choiceSel1">${aptKeys.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></div>`;
  } else if (auto.choiceType === 'twoAttributes') {
    fieldsHtml = `<div class="field"><label>Atributo 1</label><select id="choiceSel1">${ATTRS.map(a => `<option value="${a.key}">${a.name}</option>`).join('')}</select></div><div class="field"><label>Atributo 2</label><select id="choiceSel2">${ATTRS.map((a, i) => `<option value="${a.key}" ${i === 1 ? 'selected' : ''}>${a.name}</option>`).join('')}</select></div>`;
  } else if (auto.choiceType === 'twoPhysicalAttrs') {
    const phys = ATTRS.filter(a => auto.choices.includes(a.key));
    fieldsHtml = `<div class="field"><label>Atributo Físico 1</label><select id="choiceSel1">${phys.map(a => `<option value="${a.key}">${a.name}</option>`).join('')}</select></div><div class="field"><label>Atributo Físico 2</label><select id="choiceSel2">${phys.map((a, i) => `<option value="${a.key}" ${i === 1 ? 'selected' : ''}>${a.name}</option>`).join('')}</select></div>`;
  } else if (auto.choiceType === 'twoSkills') {
    fieldsHtml = `<div class="field"><label>Perícia 1</label><select id="choiceSel1">${allSkills.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join('')}</select></div><div class="field"><label>Perícia 2</label><select id="choiceSel2">${allSkills.map((s, i) => `<option value="${esc(s)}" ${i === 1 ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></div>`;
  } else if (auto.choiceType === 'threeSkills') {
    fieldsHtml = `<div class="field"><label>Perícia 1</label><select id="choiceSel1">${allSkills.map((s, i) => `<option value="${esc(s)}" ${i === 0 ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></div><div class="field"><label>Perícia 2</label><select id="choiceSel2">${allSkills.map((s, i) => `<option value="${esc(s)}" ${i === 1 ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></div><div class="field"><label>Perícia 3</label><select id="choiceSel3">${allSkills.map((s, i) => `<option value="${esc(s)}" ${i === 2 ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></div>`;
  } else if (auto.choiceType === 'twoTRSkills') {
    const trs = auto.choices || trSkills;
    fieldsHtml = `<div class="field"><label>TR 1 (Maestria)</label><select id="choiceSel1">${trs.map((s, i) => `<option value="${esc(s)}" ${i === 0 ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></div><div class="field"><label>TR 2 (Especialista)</label><select id="choiceSel2">${trs.map((s, i) => `<option value="${esc(s)}" ${i === 1 ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></div>`;
  } else if (auto.choiceType === 'trAndIntSab') {
    const trs = auto.choices || trSkills;
    fieldsHtml = `<div class="field"><label>Teste de Resistência</label><select id="choiceSel1">${trs.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join('')}</select></div><div class="field"><label>Atributo Somado</label><select id="choiceSel2"><option value="int">Inteligência</option><option value="sab">Sabedoria</option></select></div>`;
  } else if (auto.choiceType === 'attrAndTwoSkills') {
    fieldsHtml = `<div class="field"><label>Atributo (+1)</label><select id="choiceSel1">${ATTRS.map(a => `<option value="${a.key}">${a.name}</option>`).join('')}</select></div><div class="field"><label>Perícia 1 (Maestria)</label><select id="choiceSel2">${allSkills.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join('')}</select></div><div class="field"><label>Perícia 2 (Maestria)</label><select id="choiceSel3">${allSkills.map((s, i) => `<option value="${esc(s)}" ${i === 1 ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></div>`;
  } else if (auto.choiceType === 'fourSkills') {
    fieldsHtml = [0,1,2,3].map(idx => `<div class="field"><label>${idx < 3 ? `Perícia ${idx + 1} (Maestria)` : 'Perícia 4 (Especialista)'}</label><select id="choiceSel${idx + 1}">${allSkills.map((s, i) => `<option value="${esc(s)}" ${i === idx ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></div>`).join('');
  } else if (auto.choiceType === 'attrAndTwoSkillsAndDouble') {
    const noCombat = allSkills.filter(s => s !== 'Luta' && s !== 'Pontaria');
    fieldsHtml = `<div class="field"><label>Atributo (+1)</label><select id="choiceSel1">${ATTRS.map(a => `<option value="${a.key}">${a.name}</option>`).join('')}</select></div><div class="field"><label>Perícia 1 (Maestria)</label><select id="choiceSel2">${allSkills.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join('')}</select></div><div class="field"><label>Perícia 2 (Maestria)</label><select id="choiceSel3">${allSkills.map((s, i) => `<option value="${esc(s)}" ${i === 1 ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></div><div class="field"><label>Perícia 2× Maestria (exc. Luta/Pont.)</label><select id="choiceSel4">${noCombat.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join('')}</select></div>`;
  } else if (auto.choiceType === 'threeSkillsAndImmunity') {
    fieldsHtml = [0,1,2].map(idx => `<div class="field"><label>Perícia ${idx + 1} (2× Maestria)</label><select id="choiceSel${idx + 1}">${allSkills.map((s, i) => `<option value="${esc(s)}" ${i === idx ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></div>`).join('') + `<div class="field"><label>Imunidade de Dano (Núcleo)</label><select id="choiceSel4">${(auto.choices || DAMAGE_TYPES_ALL).map(d => `<option value="${esc(d)}">${esc(d)}</option>`).join('')}</select></div>`;
  } else if (auto.choiceType === 'note') {
    fieldsHtml = `<div class="small-text" style="grid-column:1/-1;">${esc(auto.choiceLabel)}</div>`;
  }

  openOverlay(`
    <div class="overlay-view" style="max-width:680px; margin:0 auto;">
      <div class="overlay-header">
        <h2>Configurar: ${esc(name)}</h2>
        <button class="small" onclick="renderCatalogOverlay()">← Voltar</button>
      </div>
      <div class="overlay-body">
        <p class="muted" style="margin-top:0;">${esc(desc)}</p>
        <div class="grid-2">${fieldsHtml}</div>
        <div class="overlay-footer">
          <button onclick="renderCatalogOverlay()">Voltar</button>
          <button class="primary" onclick="confirmCatalogChoice()">Confirmar &amp; Continuar ✓</button>
        </div>
      </div>
    </div>
  `);
}

function confirmCatalogChoice() {
  const c = currentChar();
  const c1 = document.getElementById('choiceSel1')?.value || '';
  const c2 = document.getElementById('choiceSel2')?.value || '';
  const c3 = document.getElementById('choiceSel3')?.value || '';
  const c4 = document.getElementById('choiceSel4')?.value || '';
  const it = getCatalogItems(catModalType)[pendingCatIdx];
  const initActive = !it.defaultInactive && !it.auto?.defaultInactive;

  mutateCharWithResourceSync(c, () => {
    if (catModalType === 'talents') {
      c.talents.push({ name: it.name, choice: c1, choice2: c2, choice3: c3, choice4: c4, desc: it.desc, active: initActive, isCustom: false });
    } else if (catModalType === 'aptitudes') {
      c.aptitudes.push({ name: it.name, category: it.category, choice: c1, choice2: c2, desc: it.desc, active: initActive, isCustom: false });
      if (it.name === 'Aura Elemental' && c1) {
        c.auraConfig = c.auraConfig || { active: true, element: '' };
        c.auraConfig.element = c1;
        c.auraConfig.active = true;
      }
    } else if (catModalType === 'specAbilities') {
      c.specAbilities.push({ name: it.name, spec: it._spec || c.spec, choice: c1, choice2: c2, choice3: c3, choice4: c4, curUses: 0, maxUses: 0, cost: '-', desc: it.desc, active: initActive, isCustom: false });
      if ((it.name === 'Assumir Postura' || it.name === 'Aprender Postura') && c1 && !c.specAbilities.some(x => x.name === c1)) {
        const pDef = (window.CATALOG?.specAbilities?.['Especialista em Combate'] || []).find(x => x.name === c1);
        if (pDef) c.specAbilities.push({ name: pDef.name, spec: 'Especialista em Combate', curUses: 0, maxUses: 0, cost: '-', desc: pDef.desc, active: false, isCustom: false });
      }
    } else if (catModalType === 'specialItems') {
      c.inventory.push({ id: 'i_' + Date.now(), name: it.name, cat: it.cat, qty: 1, spaces: it.spaces || 1, cost: it.cost, equipped: true, active: true, choice: c1, desc: it.desc });
    } else if (catModalType === 'anatomies') {
      c.originChoices.anatomies.push({ name: it.name, desc: it.desc, choice: c1, active: true });
    } else if (catModalType === 'dadivas') {
      c.originChoices.dadivas.push({ name: it.name, choice: c1, choice2: c2, choice3: c3, choice4: c4, desc: it.desc, active: true });
    }
  }, true);
  catSessionAdded++;
  if (typeof recordLevelUpCatalogPick === 'function') recordLevelUpCatalogPick(c, it.name, catModalType);
  saveCharacters();
  showNoticeToast('Adicionado!', `${it.name} aplicado na ficha.`, 'success');
  renderCatalogOverlay();
}

// ---------------- UNIVERSAL CREATOR & EDITOR (AUTO-DETECT + MODIFIER BUILDER) ----------------
let editorState = null;

function openUniversalEditor(kind, editIndex = null, opts = {}) {
  const c = currentChar();
  let item = null;
  const shikiIdx = opts.shikiIdx ?? null;
  let shikiGrade = null;
  if (shikiIdx !== null && c.shikigamis[shikiIdx]) {
    shikiGrade = c.shikigamis[shikiIdx].grade || '4º Grau';
  }
  if (editIndex !== null) {
    if (kind === 'techSkill') item = c.technique.skills[editIndex];
    else if (kind === 'talent') item = c.talents[editIndex];
    else if (kind === 'specAbility') item = c.specAbilities[editIndex];
    else if (kind === 'aptitude') item = c.aptitudes[editIndex];
    else if (kind === 'item') item = c.inventory[editIndex];
    else if (kind === 'anatomy') item = c.originChoices.anatomies[editIndex];
    else if (kind === 'dadiva') item = c.originChoices.dadivas[editIndex];
    else if (kind === 'shikiAction') item = c.shikigamis[shikiIdx]?.actionsList?.[editIndex];
    else if (kind === 'shikiFeature') item = c.shikigamis[shikiIdx]?.featuresList?.[editIndex];
    else if (kind === 'kit') {
      const raw = (c.kits || [])[editIndex];
      item = typeof raw === 'string' ? { name: raw, active: true } : raw;
    } else if (kind === 'domainEffects') {
      const actT = getActiveTechObj(c);
      item = {
        name: actT?.domainName || 'Efeitos Extras do Domínio',
        desc: actT?.domainExtraDesc || '',
        effects: actT?.domainEffects || [],
        active: true
      };
    }
  }

  const isNew = kind === 'domainEffects' ? false : editIndex === null;
  const resolvedEffs = kind === 'domainEffects'
    ? (getActiveTechObj(c)?.domainEffects || [])
    : (item ? resolveItemEffects(kind, item, c.spec, shikiGrade) : []);
  const defaultLv = opts.level ?? item?.level ?? 1;

  editorState = {
    kind,
    editIndex,
    shikiIdx,
    isNew,
    name: item?.name || '',
    desc: item?.desc || '',
    category: item?.category || item?.cat || (kind === 'aptitude' ? 'Aura' : kind === 'item' ? 'Acessório' : ''),
    active: item ? item.active !== false : true,
    // TechSkill specific
    techId: opts.techId || item?.techId || c.activeTechniqueId || 'primary',
    level: defaultLv,
    type: item?.type || 'Dano',
    action: item?.action || 'Comum',
    costOverride: item?.costOverride !== undefined && item?.costOverride !== null ? item.costOverride : TECH_COST_BY_LV[defaultLv],
    dmg: item ? (item.dmg || '') : (kind === 'techSkill' ? TECH_DMG_TR[defaultLv] : '2d8'),
    manualDmgOverride: item?.manualDmgOverride || '',
    range: item ? (item.range || '-') : (kind === 'techSkill' ? TECH_RANGE_BY_LV[defaultLv] : '1,5m'),
    area: item?.area || '-',
    isMarca: !!item?.isMarca,
    isFocada: !!item?.isFocada,
    isVariation: !!item?.isVariation,
    sustainCost: item?.sustainCost ?? 0,
    reactionDmg: item?.reactionDmg || '',
    reactionDmgType: item?.reactionDmgType || '',
    requiresSkill: item?.requiresSkill || '',
    // SpecAbility specific
    cost: item?.cost || '-',
    curUses: item?.curUses ?? 0,
    maxUses: item?.maxUses ?? 0,
    // Item specific
    qty: item?.qty ?? 1,
    spaces: item?.spaces ?? 1,
    itemCost: item?.cost ?? 1,
    equipped: item ? !!item.equipped : (kind === 'item'),
    // Kit specific
    kitSkill: item?.skill || item?.oficio || 'Ofício (Personalizado)',
    craftType: item?.craftType || '',
    // ShikiAction specific
    actionType: item?.actionType || 'Complexa',
    dmgType: item?.dmgType || 'Impacto',
    attr: item?.attr || 'for',
    skill: item?.skill ?? (kind === 'shikiAction' ? 'Luta' : 'Luta'),
    saveAttr: item?.saveAttr || '',
    scaleProfile: item?.scaleProfile || '',
    actCost: item?.cost || 0,
    costMode: item?.costMode || 'dmg',
    crit: item?.crit || 20,
    customBonusHit: item?.customBonusHit || 0,
    customBonusDmg: item?.customBonusDmg || 0,
    customBonusDice: item?.customBonusDice || 0,
    // v3.1 Resource Action (Cura / PV Temp / PE Temp)
    resourceActionMode: item?.resourceActionMode || '',
    actionFormula: item?.actionFormula || '',
    secondaryTempFormula: item?.secondaryTempFormula || '',
    tempStackMode: item?.tempStackMode === 'add' ? 'add' : 'max',
    // Effects
    effects: JSON.parse(JSON.stringify(resolvedEffs))
  };

  renderUniversalEditor();
}

function getEditorTitle() {
  const map = {
    techSkill: editorState.isNew ? 'Criar Habilidade de Técnica' : 'Editar Habilidade de Técnica',
    talent: editorState.isNew ? 'Criar Talento Personalizado' : 'Editar Talento',
    specAbility: editorState.isNew ? 'Criar Habilidade de Especialização' : 'Editar Habilidade de Especialização',
    aptitude: editorState.isNew ? 'Criar Aptidão Amaldiçoada' : 'Editar Aptidão Amaldiçoada',
    item: editorState.isNew ? 'Criar Item Personalizado' : 'Editar Item',
    anatomy: editorState.isNew ? 'Criar Característica de Anatomia' : 'Editar Anatomia',
    dadiva: editorState.isNew ? 'Criar Dádiva do Céu' : 'Editar Dádiva do Céu',
    shikiAction: editorState.isNew ? 'Criar Ação de Invocação' : 'Editar Ação de Invocação',
    shikiFeature: editorState.isNew ? 'Criar Característica de Invocação' : 'Editar Característica de Invocação',
    kit: editorState.isNew ? 'Criar Kit Personalizado' : 'Editar Kit',
    domainEffects: 'Efeitos Extras da Expansão de Domínio'
  };
  return map[editorState.kind] || 'Editor';
}

function renderUniversalEditor() {
  const es = editorState;
  const detected = parsePortugueseModifiers(es.desc);

  let specificFields = '';
  if (es.kind === 'techSkill') {
    const _c = currentChar();
    const _extras = Array.isArray(_c?.extraTechniques) ? _c.extraTechniques.filter(Boolean) : [];
    const techSelHtml = _extras.length ? `
        <div class="field"><label>Técnica Vinculada</label>
          <select onchange="editorState.techId=this.value">
            <option value="primary" ${(es.techId || 'primary') === 'primary' ? 'selected' : ''}>${esc(_c.technique?.name || 'Técnica Principal')}</option>
            ${_extras.map(et => `<option value="${esc(et.id)}" ${es.techId === et.id ? 'selected' : ''}>${esc(et.name || 'Técnica Extra')}</option>`).join('')}
          </select>
        </div>` : '';
    specificFields = `
      <div class="grid-3" style="margin-bottom:10px;">
        ${techSelHtml}
        <div class="field"><label>Nível da Habilidade (0–5)</label>
          <select id="edLevel" onchange="editorState.level=+this.value; editorSuggestTech(); renderUniversalEditor();">
            ${[0, 1, 2, 3, 4, 5].map(l => `<option value="${l}" ${es.level === l ? 'selected' : ''}>Nível ${l} (Base ${TECH_COST_BY_LV[l]} PE)</option>`).join('')}
          </select>
        </div>
        <div class="field"><label>Tipo</label>
          <select id="edType" onchange="editorState.type=this.value; editorSuggestTech(); renderUniversalEditor();">
            ${['Dano', 'Dano (Ataque)', 'Dano (Área)', 'Curativa', 'Curativa (PV Temp.)', 'PV Temporário', 'PE Temporário', 'Auxiliar', 'Passiva', 'Técnica Marcial', 'Técnica Máxima'].map(tp => `<option ${es.type === tp ? 'selected' : ''}>${tp}</option>`).join('')}
          </select>
        </div>
        <div class="field"><label>Ação</label>
          <select onchange="editorState.action=this.value">
            ${['Comum', 'Completa', 'Bônus', 'Reação', 'Livre', 'Passiva', 'Ação Comum', 'Ação Bônus', 'Ação Completa'].map(ac => `<option ${es.action === ac ? 'selected' : ''}>${ac}</option>`).join('')}
          </select>
        </div>
        <div class="field"><label>Custo PE</label><input type="number" min="0" value="${es.costOverride}" oninput="editorState.costOverride=this.value===''?null:+this.value" /></div>
        <div class="field"><label>Fórmula Base: Dano / Cura / Temp. (ex: 3d8 ou 15)</label><input type="text" value="${esc(es.dmg)}" oninput="editorState.dmg=this.value" /></div>
        <div class="field"><label>Substituir Dano (Manual Override)</label><input type="text" value="${esc(es.manualDmgOverride)}" oninput="editorState.manualDmgOverride=this.value" placeholder="Vazio = automático" /></div>
        <div class="field"><label>Alcance</label><input type="text" value="${esc(es.range)}" oninput="editorState.range=this.value" /></div>
        <div class="field"><label>Área / Alvo</label><input type="text" value="${esc(es.area)}" oninput="editorState.area=this.value" /></div>
        <div class="field"><label>Sustentação (PE/turno)</label><input type="number" min="0" value="${es.sustainCost || 0}" oninput="editorState.sustainCost=Math.max(0,+this.value||0)" /></div>
        <div class="field"><label>Requer Ativa (opcional)</label><input type="text" value="${esc(es.requiresSkill || '')}" oninput="editorState.requiresSkill=this.value" placeholder="Ex: Modo: Albatroz" /></div>
        <div class="field"><label>Dano Reação (opcional)</label><input type="text" value="${esc(es.reactionDmg || '')}" oninput="editorState.reactionDmg=this.value" placeholder="Ex: 2d6" /></div>
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:14px; font-size:0.82rem; margin-bottom:10px;">
        <label><input type="checkbox" ${es.isMarca ? 'checked' : ''} onchange="editorState.isMarca=this.checked" /> Marca Registrada (-1 PE, fora do máx)</label>
        <label><input type="checkbox" ${es.isFocada ? 'checked' : ''} onchange="editorState.isFocada=this.checked" /> Habilidade Focada (Zenin)</label>
        <label><input type="checkbox" ${es.isVariation ? 'checked' : ''} onchange="editorState.isVariation=this.checked" /> Variação de Liberação (fora do máx)</label>
      </div>
    `;
  } else if (es.kind === 'shikiAction') {
    specificFields = `
      <div class="grid-3" style="margin-bottom:10px;">
        <div class="field"><label>Tipo de Ação</label>
          <select onchange="editorState.actionType=this.value">
            ${['Complexa', 'Simples', 'Reação', 'Livre'].map(ac => `<option ${es.actionType === ac ? 'selected' : ''}>${ac}</option>`).join('')}
          </select>
        </div>
        <div class="field"><label>Alcance</label><input type="text" value="${esc(es.range)}" oninput="editorState.range=this.value" /></div>
        <div class="field"><label>Tipo de Dano / Cura</label><input type="text" value="${esc(es.dmgType)}" oninput="editorState.dmgType=this.value" placeholder="Impacto, Cortante, Cura..." /></div>
        <div class="field"><label>Atributo</label>
          <select onchange="editorState.attr=this.value">${ATTRS.map(a => `<option value="${a.key}" ${es.attr === a.key ? 'selected' : ''}>${a.name} (${a.short})</option>`).join('')}</select>
        </div>
        <div class="field"><label>Perícia de Acerto</label>
          <select onchange="editorState.skill=this.value">
            ${['Luta', 'Pontaria', 'Feitiçaria', 'Atletismo', ''].map(s => `<option value="${s}" ${es.skill === s ? 'selected' : ''}>${s || '(Nenhuma / TR)'}</option>`).join('')}
          </select>
        </div>
        <div class="field"><label>Crítico</label><input type="number" value="${es.crit || 20}" oninput="editorState.crit=+this.value||20" /></div>
        <div class="field"><label>Dano / Cura Base (ex: 2d8)</label><input type="text" value="${esc(es.dmg)}" oninput="editorState.dmg=this.value" /></div>
        <div class="field"><label>Substituir Dano (Manual Override)</label><input type="text" value="${esc(es.manualDmgOverride)}" oninput="editorState.manualDmgOverride=this.value" placeholder="Vazio = automático" /></div>
        <div class="field"><label>+ Dados de Dano (Manual)</label><input type="number" value="${es.customBonusDice || 0}" oninput="editorState.customBonusDice=+this.value||0" /></div>
        <div class="field"><label>+ Acerto Extra (Manual)</label><input type="number" value="${es.customBonusHit || 0}" oninput="editorState.customBonusHit=+this.value||0" /></div>
        <div class="field"><label>+ Dano Fixo Extra (Manual)</label><input type="number" value="${es.customBonusDmg || 0}" oninput="editorState.customBonusDmg=+this.value||0" /></div>
        <div class="field"><label>TR do Alvo (CD Automática)</label>
          <select onchange="editorState.saveAttr=this.value">
            ${['', 'Fortitude', 'Reflexos', 'Vontade', 'Astúcia'].map(sv => `<option value="${sv}" ${es.saveAttr === sv ? 'selected' : ''}>${sv || '(Nenhum TR)'}</option>`).join('')}
          </select>
        </div>
        <div class="field"><label>Escala Automática por Grau (LB)</label>
          <select onchange="editorState.scaleProfile=this.value">
            ${Object.entries(SHIKI_SCALE_LABELS).map(([k, lbl]) => `<option value="${k}" ${(es.scaleProfile || '') === k ? 'selected' : ''}>${esc(lbl)}</option>`).join('')}
          </select>
        </div>
        <div class="field"><label>Custo PE (Ação c/ Custo)</label><input type="number" min="0" max="10" value="${es.actCost || 0}" oninput="editorState.actCost=Math.max(0,+this.value||0)" /></div>
        <div class="field"><label>Bônus do Custo PE</label>
          <select onchange="editorState.costMode=this.value">
            <option value="dmg" ${(es.costMode || 'dmg') === 'dmg' ? 'selected' : ''}>+1d Dano/PE (depois +5)</option>
            <option value="hit" ${es.costMode === 'hit' ? 'selected' : ''}>+2 Acerto/PE</option>
            <option value="cd" ${es.costMode === 'cd' ? 'selected' : ''}>+2 CD/PE</option>
          </select>
        </div>
      </div>
    `;
  } else if (es.kind === 'aptitude') {
    specificFields = `<div class="field" style="margin-bottom:10px; max-width:280px;"><label>Categoria</label><select onchange="editorState.category=this.value">${['Aura', 'Controle e Leitura', 'Domínio', 'Barreira', 'Energia Reversa', 'Adicional', 'Especial', 'Personalizada'].map(ct => `<option ${es.category === ct ? 'selected' : ''}>${ct}</option>`).join('')}</select></div>`;
  } else if (es.kind === 'specAbility') {
    specificFields = `
      <div class="grid-3" style="margin-bottom:10px;">
        <div class="field"><label>Custo (ex: 2 PE, -)</label><input type="text" value="${esc(es.cost)}" oninput="editorState.cost=this.value" /></div>
        <div class="field"><label>Usos Atuais</label><input type="number" value="${es.curUses}" oninput="editorState.curUses=+this.value||0" /></div>
        <div class="field"><label>Usos Máximos</label><input type="number" value="${es.maxUses}" oninput="editorState.maxUses=+this.value||0" /></div>
      </div>
    `;
  } else if (es.kind === 'item') {
    specificFields = `
      <div class="grid-3" style="margin-bottom:10px;">
        <div class="field"><label>Categoria</label><select onchange="editorState.category=this.value">${['Acessório', 'Espiritual', 'Medicina', 'Mistura', 'Talismã', 'Escudo (Grau Especial)', 'Uniforme (Grau Especial)', 'Geral'].map(ct => `<option ${es.category === ct ? 'selected' : ''}>${ct}</option>`).join('')}</select></div>
        <div class="field"><label>Quantidade</label><input type="number" min="1" value="${es.qty}" oninput="editorState.qty=Math.max(1,+this.value||1)" /></div>
        <div class="field"><label>Espaços</label><input type="number" min="0" step="0.5" value="${es.spaces}" oninput="editorState.spaces=Math.max(0,+this.value||0)" /></div>
      </div>
      <label style="display:inline-flex; gap:6px; align-items:center; font-size:0.84rem; margin-bottom:10px;"><input type="checkbox" ${es.equipped ? 'checked' : ''} onchange="editorState.equipped=this.checked" /> Item Equipado (aplica aprimoramentos)</label>
    `;
  } else if (es.kind === 'kit') {
    specificFields = `
      <div class="grid-2" style="margin-bottom:10px;">
        <div class="field"><label>Ofício Vinculado (concede Maestria automática)</label><input type="text" value="${esc(es.kitSkill || '')}" oninput="editorState.kitSkill=this.value" placeholder="Ex: Ofício (Ferreiro)" /></div>
        <div class="field"><label>Tipo de Criação (opcional)</label><input type="text" value="${esc(es.craftType || '')}" oninput="editorState.craftType=this.value" placeholder="Ex: Arma, Acessório, Poção" /></div>
      </div>
    `;
  } else if (es.kind === 'domainEffects') {
    specificFields = `<div class="item-box" style="margin-bottom:10px; border-color:rgba(225,29,72,0.45);"><div class="small-text">Estes aprimoramentos aplicam automaticamente enquanto a <b>Expansão de Domínio</b> estiver ATIVA.</div></div>`;
  }

  openOverlay(`
    <div class="overlay-view">
      <div class="overlay-header">
        <h2>${esc(getEditorTitle())}</h2>
        <button class="small" onclick="closeOverlay()">Cancelar ✕</button>
      </div>
      <div class="overlay-body">
        ${es.kind !== 'domainEffects' ? `
        <div class="field" style="margin-bottom:10px;">
          <label>Nome</label>
          <input type="text" id="edName" value="${esc(es.name)}" oninput="editorState.name=this.value" placeholder="Ex: Aura Simar, Manto de Relâmpago, Mordida..." />
        </div>
        ` : ''}
        ${specificFields}
        <div class="field">
          <label>Descrição / Efeito (ex.: "+5 em força e +2 dados de dano", "+1d6 de dano adicional", "+3 no dano", "+2 no acerto", "+4 de RD", "+2 na CA")</label>
          <textarea id="edDesc" style="min-height:110px;" oninput="onEditorDescInput(this.value)" placeholder="Ex.: Exala uma aura absurda, recebendo +5 em força e +2 dados de dano.">${esc(es.desc)}</textarea>
        </div>

        ${['techSkill', 'specAbility', 'talent', 'aptitude'].includes(es.kind) ? `
        <div class="item-box" style="margin:10px 0; border-color:rgba(16,185,129,0.45);">
          <div class="small-text" style="font-weight:800; margin-bottom:6px; color:var(--text-green);">💚 Ação de Cura / PV Temporário / PE Temporário (opcional)</div>
          <div class="grid-2" style="gap:8px;">
            <div class="field">
              <label>Efeito ao Clicar no Botão</label>
              <select onchange="editorState.resourceActionMode=this.value; renderUniversalEditor();">
                <option value="" ${!es.resourceActionMode ? 'selected' : ''}>Nenhuma / Padrão pelo Tipo</option>
                <option value="heal" ${es.resourceActionMode === 'heal' ? 'selected' : ''}>💚 Curar PV (até PV Máx.)</option>
                <option value="healOverflowTemp" ${es.resourceActionMode === 'healOverflowTemp' ? 'selected' : ''}>💚🛡️ Curar PV (excedente vira PV Temp.)</option>
                <option value="healAndPvTemp" ${es.resourceActionMode === 'healAndPvTemp' ? 'selected' : ''}>💚🛡️ Curar PV + PV Temp. (2ª fórmula)</option>
                <option value="pvTemp" ${es.resourceActionMode === 'pvTemp' ? 'selected' : ''}>🛡️ Conceder PV Temporário</option>
                <option value="peTemp" ${es.resourceActionMode === 'peTemp' ? 'selected' : ''}>⚡ Conceder PE Temporário</option>
              </select>
            </div>
            ${es.resourceActionMode && es.resourceActionMode !== 'heal' ? `
            <div class="field">
              <label>Regra de Acúmulo (Temp.)</label>
              <select onchange="editorState.tempStackMode=this.value">
                <option value="max" ${es.tempStackMode !== 'add' ? 'selected' : ''}>Manter o maior (padrão)</option>
                <option value="add" ${es.tempStackMode === 'add' ? 'selected' : ''}>Somar ao temporário atual</option>
              </select>
            </div>` : ''}
            ${es.resourceActionMode && es.kind !== 'techSkill' ? `
            <div class="field">
              <label>Fórmula (ex: 2d8+4 ou 15)</label>
              <input type="text" value="${esc(es.actionFormula || '')}" oninput="editorState.actionFormula=this.value" placeholder="Ex: 3d6+4 ou 12" />
            </div>` : ''}
            ${es.resourceActionMode === 'healAndPvTemp' ? `
            <div class="field">
              <label>Fórmula PV Temp. Adicional (ex: 2d6 ou 10)</label>
              <input type="text" value="${esc(es.secondaryTempFormula || '')}" oninput="editorState.secondaryTempFormula=this.value" placeholder="Ex: 2d6 ou 10" />
            </div>` : ''}
          </div>
        </div>` : ''}

        <div class="detected-strip" id="detectedStrip">
          ${buildDetectedStripHtml(detected)}
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
          <label style="display:inline-flex; gap:7px; align-items:center; font-size:0.86rem; font-weight:700;">
            <input type="checkbox" ${es.active ? 'checked' : ''} onchange="editorState.active=this.checked" />
            Aprimoramentos Ativos
          </label>
          <button class="small cyan" onclick="editorAddEffect()">+ Adicionar Aprimoramento Manual</button>
        </div>

        <div id="editorEffectsBox">${buildEditorEffectsHtml()}</div>

        <div class="overlay-footer">
          <button onclick="closeOverlay()">Cancelar</button>
          ${es.isNew ? `<button class="cyan" onclick="saveUniversalEditor(true)">Salvar e Criar Outro +</button>` : ''}
          <button class="primary" onclick="saveUniversalEditor(false)">Salvar e Fechar ✓</button>
        </div>
      </div>
    </div>
  `);
}

function editorSuggestTech() {
  const es = editorState;
  es.costOverride = TECH_COST_BY_LV[es.level];
  if (es.type === 'Dano') { es.dmg = TECH_DMG_TR[es.level]; es.range = TECH_RANGE_BY_LV[es.level]; es.area = '-'; }
  else if (es.type === 'Dano (Ataque)') { es.dmg = TECH_DMG_ATK[es.level]; es.range = TECH_RANGE_BY_LV[es.level]; es.area = '-'; }
  else if (es.type === 'Dano (Área)') { es.dmg = TECH_DMG_AREA[es.level]; es.range = TECH_RANGE_BY_LV[es.level]; es.area = TECH_AREA_BY_LV[es.level]; }
  else if (es.type === 'Curativa') { es.dmg = TECH_DMG_AREA[es.level]; es.range = 'Toque'; es.area = '-'; es.resourceActionMode = 'heal'; }
  else if (es.type === 'Curativa (PV Temp.)') { es.dmg = TECH_DMG_AREA[es.level]; es.range = 'Toque'; es.area = '-'; es.resourceActionMode = 'healOverflowTemp'; }
  else if (es.type === 'PV Temporário') { es.dmg = TECH_DMG_AREA[es.level]; es.range = 'Pessoal'; es.area = '-'; es.resourceActionMode = 'pvTemp'; }
  else if (es.type === 'PE Temporário') { es.dmg = `${Math.max(1, es.level)}d4`; es.range = 'Pessoal'; es.area = '-'; es.resourceActionMode = 'peTemp'; }
  else { es.dmg = ''; es.range = 'Pessoal'; es.area = '-'; es.resourceActionMode = ''; }
}

function buildDetectedStripHtml(detected) {
  if (!detected.length) {
    return `<div class="detected-title">Detecção Automática</div><div class="small-text">Nenhum bônus numérico reconhecido ainda. Experimente escrever <b>"+5 em força e +2 dados de dano"</b>, <b>"+4 de CA no nível 4, +4 novamente no nível 8"</b> ou use o botão manual abaixo.</div>`;
  }
  return `<div class="detected-title">Aprimoramentos Reconhecidos Automaticamente</div><div class="effect-badges">${detected.map(d => `<span class="pill cyan">${esc(formatEffectBadge(d))}</span>`).join('')}</div>`;
}

function onEditorDescInput(val) {
  editorState.desc = val;
  const detected = parsePortugueseModifiers(val);
  const manual = (editorState.effects || []).filter(ef => !ef.autoDetected);
  const keyOf = ef => ef.type === 'extraDmgDice' ? `extraDmgDice:${ef.value}` : ef.type === 'levelSteps' ? `levelSteps:${ef.effectType || ''}:${ef.target || ''}:${ef.mode || 'cumulative'}` : `${ef.type}:${ef.target || ''}`;
  const manualKeys = new Set(manual.map(keyOf));
  const mergedAuto = detected.filter(d => !manualKeys.has(keyOf(d)));
  editorState.effects = [...manual, ...mergedAuto];

  const strip = document.getElementById('detectedStrip');
  if (strip) strip.innerHTML = buildDetectedStripHtml(detected);
  const effBox = document.getElementById('editorEffectsBox');
  if (effBox) effBox.innerHTML = buildEditorEffectsHtml();
}

function buildEditorEffectsHtml() {
  const effs = editorState.effects || [];
  if (!effs.length) return '<div class="small-text">Nenhum aprimoramento configurado.</div>';
  return effs.map((ef, i) => {
    if (ef.type === 'levelSteps') {
      const steps = Array.isArray(ef.steps) ? ef.steps : [];
      const et = ef.effectType || 'derived';
      return `
        <div class="effect-builder-row" style="flex-direction:column; align-items:stretch; gap:6px;">
          <div style="display:flex; flex-wrap:wrap; gap:6px; align-items:center;">
            ${ef.autoDetected ? '<span class="pill cyan">Auto</span>' : '<span class="pill">Manual</span>'}
            <select onchange="editorSetEff(${i}, 'type', this.value)">
              <option value="levelSteps" selected>Progressão por Nível (degraus)</option>
              <option value="attr">+ Atributo</option>
              <option value="ca">+ Defesa (CA)</option>
              <option value="rd">+ Redução de Dano (RD)</option>
              <option value="dmgDice">+ Dados de Dano (Todos)</option>
              <option value="extraDmgDice">+ Dano Extra (ex: 1d6)</option>
            </select>
            <select onchange="editorSetEff(${i}, 'effectType', this.value)">
              ${[['derived','Derivado'],['attr','Atributo'],['skillBonus','Perícia'],['allHitBonus','Acerto'],['allDmgBonus','Dano Fixo'],['extraDmgDice','Dano Extra (dado)']].map(([k,l]) => `<option value="${k}" ${et===k?'selected':''}>${l}</option>`).join('')}
            </select>
            ${et === 'derived' ? `<select onchange="editorSetEff(${i}, 'target', this.value)">${[['ca','CA'],['rd','RD'],['pvMax','PV Máx'],['peMax','PE Máx'],['movimento','Movimento'],['iniciativa','Iniciativa'],['atencao','Atenção'],['cdBonus','CD']].map(([k,l]) => `<option value="${k}" ${(ef.target||'ca')===k?'selected':''}>${l}</option>`).join('')}</select>` : ''}
            ${et === 'attr' ? `<select onchange="editorSetEff(${i}, 'target', this.value)">${ATTRS.map(a => `<option value="${a.key}" ${ef.target===a.key?'selected':''}>${a.name}</option>`).join('')}</select>` : ''}
            ${et === 'skillBonus' ? `<select onchange="editorSetEff(${i}, 'target', this.value)">${SKILLS_DEF.map(s => `<option value="${s.name}" ${ef.target===s.name?'selected':''}>${s.name}</option>`).join('')}</select>` : ''}
            <select onchange="editorSetEff(${i}, 'mode', this.value)">
              <option value="cumulative" ${ef.mode !== 'replace' ? 'selected' : ''}>Soma</option>
              <option value="replace" ${ef.mode === 'replace' ? 'selected' : ''}>Substitui</option>
            </select>
            <select onchange="editorSetEff(${i}, 'useSpecLevel', this.value === 'true')">
              <option value="false" ${!ef.useSpecLevel ? 'selected' : ''}>Nív. Geral</option>
              <option value="true" ${ef.useSpecLevel ? 'selected' : ''}>Nív. Espec.</option>
            </select>
            ${ef.useSpecLevel ? `<select onchange="editorSetEff(${i}, 'spec', this.value)">${Object.keys(SPECS).map(sp => `<option value="${esc(sp)}" ${(ef.spec || currentChar().spec) === sp ? 'selected' : ''}>${esc(sp)}</option>`).join('')}</select>` : ''}
            <button class="small danger" style="margin-left:auto;" onclick="editorRemoveEff(${i})">✕</button>
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:6px; align-items:center;">
            ${steps.map((st, si) => `
              <span class="ls-step-row">
                <span class="small-text">Nív</span><input type="number" min="1" max="20" value="${st.minLv || 1}" onchange="editorSetLevelStep(${i},${si},'minLv',+this.value||1)" />
                <span class="small-text">Val</span><input type="${et==='extraDmgDice'?'text':'number'}" step="0.5" value="${esc(st.value ?? '')}" onchange="editorSetLevelStep(${i},${si},'value','${et==='extraDmgDice'?'s':'n'}',this.value)" />
                <button class="small danger" style="padding:1px 5px;" onclick="editorRemoveLevelStep(${i},${si})">✕</button>
              </span>
            `).join('')}
            <button class="small cyan" onclick="editorAddLevelStep(${i})">+ Degrau</button>
          </div>
        </div>
      `;
    }
    return `
    <div class="effect-builder-row">
      ${ef.autoDetected ? '<span class="pill cyan" title="Reconhecido automaticamente da descrição">Auto</span>' : '<span class="pill">Manual</span>'}
      <select onchange="editorSetEff(${i}, 'type', this.value)">
        <option value="attr" ${ef.type === 'attr' ? 'selected' : ''}>+ Atributo</option>
        <option value="levelSteps">Progressão por Nível (degraus)</option>
        <option value="dmgDice" ${ef.type === 'dmgDice' ? 'selected' : ''}>+ Dados de Dano (Todos)</option>
        <option value="weaponDice" ${ef.type === 'weaponDice' ? 'selected' : ''}>+ Dados de Dano (Armas/Punhos)</option>
        <option value="techDmgDice" ${ef.type === 'techDmgDice' ? 'selected' : ''}>+ Dados de Dano (Técnicas)</option>
        <option value="techDmgFlat" ${ef.type === 'techDmgFlat' ? 'selected' : ''}>+ Bônus Dano Fixo (Técnicas)</option>
        <option value="unarmedDice" ${ef.type === 'unarmedDice' ? 'selected' : ''}>+ Dados de Dano (Desarmado)</option>
        <option value="dmgDieStep" ${ef.type === 'dmgDieStep' ? 'selected' : ''}>+ Passo de Dado de Dano</option>
        <option value="extraDmgDice" ${ef.type === 'extraDmgDice' ? 'selected' : ''}>+ Dano Extra (ex: 1d6)</option>
        <option value="allDmgBonus" ${ef.type === 'allDmgBonus' ? 'selected' : ''}>+ Bônus de Dano Fixo</option>
        <option value="allHitBonus" ${ef.type === 'allHitBonus' ? 'selected' : ''}>+ Bônus de Acerto (Ataques)</option>
        <option value="critBonus" ${ef.type === 'critBonus' ? 'selected' : ''}>+ Margem de Crítico</option>
        <option value="rd" ${ef.type === 'derived' && ef.target === 'rd' ? 'selected' : ''}>+ Redução de Dano (RD)</option>
        <option value="skillBonus" ${ef.type === 'skillBonus' ? 'selected' : ''}>+ Perícia</option>
        <option value="skillBonusScale4" ${ef.type === 'skillBonusScale4' ? 'selected' : ''}>+ Perícia (Escala Nív. Pers./4)</option>
        <option value="ca" ${ef.type === 'derived' && ef.target === 'ca' ? 'selected' : ''}>+ Defesa (CA)</option>
        <option value="pvMax" ${ef.type === 'derived' && ef.target === 'pvMax' ? 'selected' : ''}>+ PV Máximo</option>
        <option value="pvPerLevel" ${ef.type === 'pvPerLevel' ? 'selected' : ''}>+ PV por Nível</option>
        <option value="peMax" ${ef.type === 'derived' && ef.target === 'peMax' ? 'selected' : ''}>+ PE Máximo</option>
        <option value="peMultiplier" ${ef.type === 'peMultiplier' ? 'selected' : ''}>× Multiplicador PE</option>
        <option value="vigorBonus" ${ef.type === 'derived' && ef.target === 'vigorBonus' ? 'selected' : ''}>+ Vigor</option>
        <option value="movimento" ${ef.type === 'derived' && ef.target === 'movimento' ? 'selected' : ''}>+ Movimento (m)</option>
        <option value="iniciativa" ${ef.type === 'derived' && ef.target === 'iniciativa' ? 'selected' : ''}>+ Iniciativa</option>
        <option value="atencao" ${ef.type === 'derived' && ef.target === 'atencao' ? 'selected' : ''}>+ Atenção</option>
        <option value="cdBonus" ${ef.type === 'derived' && ef.target === 'cdBonus' ? 'selected' : ''}>+ CD Técnica/Espec.</option>
        <option value="techHitBonus" ${ef.type === 'derived' && ef.target === 'techHitBonus' ? 'selected' : ''}>+ Acerto Técnica</option>
        <option value="espacosMax" ${ef.type === 'derived' && ef.target === 'espacosMax' ? 'selected' : ''}>+ Espaços Inv.</option>
        <option value="integridadeMax" ${ef.type === 'derived' && ef.target === 'integridadeMax' ? 'selected' : ''}>+ Integridade</option>
        <option value="addLevelDerived" ${ef.type === 'addLevelDerived' ? 'selected' : ''}>+ Nível de Personagem (Derivado)</option>
        <option value="addHalfLevelDerived" ${ef.type === 'addHalfLevelDerived' ? 'selected' : ''}>+ ½ Nível de Personagem (Derivado)</option>
        <option value="addSpecLevelDerived" ${ef.type === 'addSpecLevelDerived' ? 'selected' : ''}>+ Nível de Especialização (Derivado)</option>
        <option value="addHalfSpecLevelDerived" ${ef.type === 'addHalfSpecLevelDerived' ? 'selected' : ''}>+ ½ Nível de Especialização (Derivado)</option>
        <option value="aptitudeLevel" ${ef.type === 'aptitudeLevel' ? 'selected' : ''}>+ Nível de Aptidão</option>
        <option value="skillGrantMaestria" ${ef.type === 'skillGrantMaestria' ? 'selected' : ''}>Maestria em Perícia</option>
        <option value="skillGrantEspecialista" ${ef.type === 'skillGrantEspecialista' ? 'selected' : ''}>Especialista em Perícia</option>
      </select>
      ${ef.type === 'attr' ? `<select onchange="editorSetEff(${i}, 'target', this.value)">${ATTRS.map(a => `<option value="${a.key}" ${ef.target === a.key ? 'selected' : ''}>${a.name}</option>`).join('')}</select>` : ''}
      ${['skillBonus', 'skillBonusScale4', 'skillGrantMaestria', 'skillGrantEspecialista'].includes(ef.type) ? `<select onchange="editorSetEff(${i}, 'target', this.value)">${SKILLS_DEF.map(s => `<option value="${s.name}" ${ef.target === s.name ? 'selected' : ''}>${s.name}</option>`).join('')}</select>` : ''}
      ${['addLevelDerived', 'addHalfLevelDerived', 'addSpecLevelDerived', 'addHalfSpecLevelDerived'].includes(ef.type) ? `<select onchange="editorSetEff(${i}, 'target', this.value)">${[['ca', 'CA'], ['rd', 'RD'], ['pvMax', 'PV Máx'], ['peMax', 'PE Máx'], ['vigorBonus', 'Vigor'], ['movimento', 'Movimento'], ['iniciativa', 'Iniciativa'], ['atencao', 'Atenção'], ['cdBonus', 'CD Técnica/Espec.'], ['techHitBonus', 'Acerto Técnica']].map(([k, l]) => `<option value="${k}" ${ef.target === k ? 'selected' : ''}>${l}</option>`).join('')}</select>` : ''}
      ${['addSpecLevelDerived', 'addHalfSpecLevelDerived'].includes(ef.type) ? `<select onchange="editorSetEff(${i}, 'spec', this.value)">${Object.keys(SPECS).map(sp => `<option value="${esc(sp)}" ${ef.spec === sp ? 'selected' : ''}>${esc(sp)}</option>`).join('')}</select>` : ''}
      ${ef.type === 'aptitudeLevel' ? `<select onchange="editorSetEff(${i}, 'target', this.value)">${[['energia', 'Energia'], ['controle', 'Controle e Leitura'], ['barreira', 'Barreira'], ['dominio', 'Domínio'], ['reversa', 'Energia Reversa']].map(([k, l]) => `<option value="${k}" ${ef.target === k ? 'selected' : ''}>${l}</option>`).join('')}</select>` : ''}
      ${ef.type === 'extraDmgDice' ? `<input type="text" placeholder="Ex: 1d6" value="${esc(ef.value || '1d6')}" onchange="editorSetEff(${i}, 'value', this.value.trim())" />` : (ef.type === 'skillBonusScale4' ? `<input type="number" step="1" title="Bônus base (+ Nív. Pers. / 4)" value="${ef.base ?? 2}" onchange="editorSetEff(${i}, 'base', +this.value||0)" />` : (!['skillGrantMaestria', 'skillGrantEspecialista', 'addLevelDerived', 'addHalfLevelDerived', 'addSpecLevelDerived', 'addHalfSpecLevelDerived'].includes(ef.type) ? `<input type="number" step="0.5" value="${ef.value ?? 1}" onchange="editorSetEff(${i}, 'value', +this.value||0)" />` : ''))}
      <button class="small danger" style="flex:0 0 auto;" onclick="editorRemoveEff(${i})">✕</button>
    </div>
  `;
  }).join('');
}

function editorAddEffect() {
  editorState.effects.push({ type: 'dmgDice', value: 1, autoDetected: false });
  document.getElementById('editorEffectsBox').innerHTML = buildEditorEffectsHtml();
}
function editorAddLevelStep(i) {
  const ef = editorState.effects[i];
  if (!ef || ef.type !== 'levelSteps') return;
  ef.steps = Array.isArray(ef.steps) ? ef.steps : [];
  const lastLv = ef.steps.length ? (parseInt(ef.steps[ef.steps.length - 1].minLv, 10) || 1) : 0;
  ef.steps.push({ minLv: Math.min(20, lastLv + 4), value: ef.effectType === 'extraDmgDice' ? '1d6' : 2 });
  ef.autoDetected = false;
  document.getElementById('editorEffectsBox').innerHTML = buildEditorEffectsHtml();
}
function editorRemoveLevelStep(i, si) {
  const ef = editorState.effects[i];
  if (!ef || !Array.isArray(ef.steps)) return;
  ef.steps.splice(si, 1);
  ef.autoDetected = false;
  document.getElementById('editorEffectsBox').innerHTML = buildEditorEffectsHtml();
}
function editorSetLevelStep(i, si, field, kindOrVal, rawVal) {
  const ef = editorState.effects[i];
  if (!ef || !Array.isArray(ef.steps) || !ef.steps[si]) return;
  if (field === 'minLv') ef.steps[si].minLv = clamp(parseInt(kindOrVal, 10) || 1, 1, 20);
  else ef.steps[si].value = kindOrVal === 's' ? String(rawVal || '').trim() : (parseFloat(rawVal) || 0);
  ef.autoDetected = false;
}

function editorSetEff(i, k, v) {
  const ef = editorState.effects[i];
  if (k === 'type') {
    const derivedKeys = ['ca', 'pvMax', 'peMax', 'vigorBonus', 'movimento', 'iniciativa', 'atencao', 'cdBonus', 'techHitBonus', 'espacosMax', 'integridadeMax', 'rd'];
    if (v === 'levelSteps') {
      editorState.effects[i] = { type: 'levelSteps', effectType: 'derived', target: 'ca', mode: 'cumulative', useSpecLevel: false, spec: currentChar().spec, steps: [{ minLv: 4, value: 4 }, { minLv: 8, value: 4 }], autoDetected: false };
    } else if (derivedKeys.includes(v)) {
      editorState.effects[i] = { type: 'derived', target: v, value: (typeof ef.value === 'number' ? ef.value : 1), autoDetected: false };
    } else if (v === 'attr') {
      editorState.effects[i] = { type: 'attr', target: 'for', value: (typeof ef.value === 'number' ? ef.value : 1), raiseCap: true, autoDetected: false };
    } else if (v === 'extraDmgDice') {
      editorState.effects[i] = { type: 'extraDmgDice', value: '1d6', autoDetected: false };
    } else if (['skillBonus', 'skillGrantMaestria', 'skillGrantEspecialista'].includes(v)) {
      editorState.effects[i] = { type: v, target: 'Percepção', value: (typeof ef.value === 'number' ? ef.value : 2), autoDetected: false };
    } else if (v === 'skillBonusScale4') {
      editorState.effects[i] = { type: 'skillBonusScale4', target: 'Percepção', base: 2, autoDetected: false };
    } else if (['addLevelDerived', 'addHalfLevelDerived'].includes(v)) {
      editorState.effects[i] = { type: v, target: 'rd', autoDetected: false };
    } else if (['addSpecLevelDerived', 'addHalfSpecLevelDerived'].includes(v)) {
      editorState.effects[i] = { type: v, target: 'rd', spec: currentChar().spec, autoDetected: false };
    } else if (v === 'aptitudeLevel') {
      editorState.effects[i] = { type: 'aptitudeLevel', target: 'energia', value: (typeof ef.value === 'number' ? ef.value : 1), autoDetected: false };
    } else {
      editorState.effects[i] = { type: v, value: v === 'peMultiplier' ? 1.2 : (typeof ef.value === 'number' ? ef.value : 1), autoDetected: false };
    }
  } else {
    ef[k] = v;
    if (k === 'effectType') {
      ef.target = v === 'attr' ? 'for' : v === 'skillBonus' ? 'Percepção' : v === 'derived' ? 'ca' : '';
      if (v === 'extraDmgDice') ef.steps = (ef.steps || []).map(s => ({ minLv: s.minLv, value: String(s.value || '1d6') }));
      else ef.steps = (ef.steps || []).map(s => ({ minLv: s.minLv, value: Number(s.value) || 2 }));
    }
    if (k === 'useSpecLevel' && v && !ef.spec) ef.spec = currentChar().spec;
    ef.autoDetected = false;
  }
  document.getElementById('editorEffectsBox').innerHTML = buildEditorEffectsHtml();
}

function editorRemoveEff(i) {
  editorState.effects.splice(i, 1);
  document.getElementById('editorEffectsBox').innerHTML = buildEditorEffectsHtml();
}

function saveUniversalEditor(keepOpen = false) {
  const es = editorState;
  const name = es.kind === 'domainEffects' ? 'Efeitos Extras do Domínio' : (es.name || '').trim();
  if (es.kind !== 'domainEffects' && !name) {
    showNoticeToast('Campo obrigatório', 'Informe um nome antes de salvar.', 'error');
    return;
  }
  const c = currentChar();
  const cleanEffs = (es.effects || []).map(ef => {
    const copy = { ...ef };
    if (copy.type === 'attr') copy.raiseCap = true;
    return copy;
  });

  mutateCharWithResourceSync(c, () => {
    if (es.kind === 'techSkill') {
      const prevSk = !es.isNew ? c.technique.skills[es.editIndex] : null;
      const obj = {
        ...(prevSk || {}),
        id: es.isNew ? 'ts_' + Date.now() : (prevSk.id || 'ts_' + Date.now()),
        techId: es.techId || 'primary',
        name, level: es.level, type: es.type, action: es.action,
        costOverride: es.costOverride !== '' && es.costOverride !== null ? parseInt(es.costOverride, 10) : null,
        dmg: es.dmg.trim(), manualDmgOverride: (es.manualDmgOverride || '').trim(),
        range: es.range.trim(), area: es.area.trim(),
        isMarca: es.isMarca, isFocada: es.isFocada, isVariation: es.isVariation,
        sustainCost: Math.max(0, parseInt(es.sustainCost || 0, 10) || 0),
        reactionDmg: (es.reactionDmg || '').trim(),
        reactionDmgType: (es.reactionDmgType || '').trim(),
        requiresSkill: (es.requiresSkill || '').trim(),
        resourceActionMode: es.resourceActionMode || '',
        secondaryTempFormula: (es.secondaryTempFormula || '').trim(),
        tempStackMode: es.tempStackMode === 'add' ? 'add' : 'max',
        desc: es.desc.trim(),
        effects: cleanEffs,
        customEffectsOverride: true,
        active: es.active,
        isCustom: es.isNew ? true : !!prevSk.isCustom
      };
      if (es.isNew) c.technique.skills.push(obj);
      else c.technique.skills[es.editIndex] = obj;
    } else if (es.kind === 'talent') {
      const obj = {
        name, desc: es.desc.trim(), effects: cleanEffs, customEffectsOverride: true,
        resourceActionMode: es.resourceActionMode || '',
        actionFormula: (es.actionFormula || '').trim(),
        secondaryTempFormula: (es.secondaryTempFormula || '').trim(),
        tempStackMode: es.tempStackMode === 'add' ? 'add' : 'max',
        active: es.active, isCustom: es.isNew ? true : !!c.talents[es.editIndex].isCustom
      };
      if (es.isNew) c.talents.push(obj);
      else c.talents[es.editIndex] = { ...c.talents[es.editIndex], ...obj };
    } else if (es.kind === 'specAbility') {
      const obj = {
        name, desc: es.desc.trim(), cost: es.cost, curUses: es.curUses, maxUses: es.maxUses,
        resourceActionMode: es.resourceActionMode || '',
        actionFormula: (es.actionFormula || '').trim(),
        secondaryTempFormula: (es.secondaryTempFormula || '').trim(),
        tempStackMode: es.tempStackMode === 'add' ? 'add' : 'max',
        effects: cleanEffs, customEffectsOverride: true, active: es.active,
        isCustom: es.isNew ? true : !!c.specAbilities[es.editIndex].isCustom
      };
      if (es.isNew) c.specAbilities.push(obj);
      else c.specAbilities[es.editIndex] = { ...c.specAbilities[es.editIndex], ...obj };
    } else if (es.kind === 'aptitude') {
      const obj = {
        name, category: es.category || 'Personalizada', desc: es.desc.trim(),
        resourceActionMode: es.resourceActionMode || '',
        actionFormula: (es.actionFormula || '').trim(),
        secondaryTempFormula: (es.secondaryTempFormula || '').trim(),
        tempStackMode: es.tempStackMode === 'add' ? 'add' : 'max',
        effects: cleanEffs, customEffectsOverride: true, active: es.active,
        isCustom: es.isNew ? true : !!c.aptitudes[es.editIndex].isCustom
      };
      if (es.isNew) c.aptitudes.push(obj);
      else c.aptitudes[es.editIndex] = { ...c.aptitudes[es.editIndex], ...obj };
    } else if (es.kind === 'item') {
      const obj = {
        id: es.isNew ? 'i_' + Date.now() : (c.inventory[es.editIndex].id || 'i_' + Date.now()),
        name, cat: es.category || 'Geral', qty: es.qty, spaces: es.spaces, cost: es.itemCost || 1,
        equipped: es.equipped, desc: es.desc.trim(), effects: cleanEffs, customEffectsOverride: true, active: es.active
      };
      if (es.isNew) c.inventory.push(obj);
      else c.inventory[es.editIndex] = { ...c.inventory[es.editIndex], ...obj };
    } else if (es.kind === 'anatomy') {
      const obj = { name, desc: es.desc.trim(), effects: cleanEffs, customEffectsOverride: true, active: es.active };
      if (es.isNew) c.originChoices.anatomies.push(obj);
      else c.originChoices.anatomies[es.editIndex] = { ...c.originChoices.anatomies[es.editIndex], ...obj };
    } else if (es.kind === 'dadiva') {
      const obj = { name, desc: es.desc.trim(), effects: cleanEffs, customEffectsOverride: true, active: es.active };
      if (es.isNew) c.originChoices.dadivas.push(obj);
      else c.originChoices.dadivas[es.editIndex] = { ...c.originChoices.dadivas[es.editIndex], ...obj };
    } else if (es.kind === 'kit') {
      c.kits = Array.isArray(c.kits) ? c.kits : [];
      const prev = !es.isNew && typeof c.kits[es.editIndex] === 'object' ? c.kits[es.editIndex] : {};
      const obj = {
        ...prev, name,
        skill: (es.kitSkill || 'Ofício').trim(),
        craftType: (es.craftType || '').trim(),
        desc: es.desc.trim(), effects: cleanEffs, customEffectsOverride: true,
        active: es.active, isCustom: es.isNew ? true : !!prev.isCustom
      };
      if (es.isNew) c.kits.push(obj);
      else c.kits[es.editIndex] = obj;
    } else if (es.kind === 'domainEffects') {
      const actT = getActiveTechObj(c);
      actT.domainEffects = cleanEffs;
      actT.domainExtraDesc = es.desc.trim();
    } else if (es.kind === 'shikiAction') {
      const sh = c.shikigamis[es.shikiIdx];
      sh.actionsList = Array.isArray(sh.actionsList) ? sh.actionsList : [];
      const obj = {
        name, actionType: es.actionType || 'Complexa', range: es.range.trim(),
        dmg: es.dmg.trim(), manualDmgOverride: (es.manualDmgOverride || '').trim(),
        dmgType: es.dmgType.trim() || 'Impacto', attr: es.attr || 'for', skill: es.skill || '',
        saveAttr: es.saveAttr || '', scaleProfile: es.scaleProfile || '',
        cost: Math.max(0, parseInt(es.actCost || 0, 10) || 0),
        costMode: es.costMode || 'dmg', crit: parseInt(es.crit || 20, 10),
        customBonusHit: parseInt(es.customBonusHit || 0, 10),
        customBonusDmg: parseInt(es.customBonusDmg || 0, 10),
        customBonusDice: parseInt(es.customBonusDice || 0, 10),
        desc: es.desc.trim(), effects: cleanEffs, customEffectsOverride: true,
        active: es.active, isCustom: es.isNew ? true : !!sh.actionsList[es.editIndex]?.isCustom
      };
      if (es.isNew) sh.actionsList.push(obj);
      else sh.actionsList[es.editIndex] = obj;
    } else if (es.kind === 'shikiFeature') {
      const sh = c.shikigamis[es.shikiIdx];
      sh.featuresList = Array.isArray(sh.featuresList) ? sh.featuresList : [];
      const obj = {
        name, desc: es.desc.trim(), effects: cleanEffs, customEffectsOverride: true,
        active: es.active, isCustom: es.isNew ? true : !!sh.featuresList[es.editIndex]?.isCustom
      };
      if (es.isNew) sh.featuresList.push(obj);
      else sh.featuresList[es.editIndex] = obj;
    }
  }, true);

  if (keepOpen && es.isNew) {
    showNoticeToast('Salvo! Crie o próximo', `${name} adicionado. Formulário pronto para outro.`, 'success');
    openUniversalEditor(es.kind, null, { techId: es.techId, shikiIdx: es.shikiIdx });
    return;
  }
  closeOverlay();
  showNoticeToast('Salvo com sucesso!', `${name} aplicado.`, 'success');
}

function toggleItemActive(kind, idx) {
  const c = currentChar();
  let target = null;
  if (kind === 'techSkill') target = c.technique.skills[idx];
  else if (kind === 'talent') target = c.talents[idx];
  else if (kind === 'specAbility') target = c.specAbilities[idx];
  else if (kind === 'aptitude') target = c.aptitudes[idx];
  else if (kind === 'item') target = c.inventory[idx];
  else if (kind === 'anatomy') target = c.originChoices.anatomies[idx];
  else if (kind === 'dadiva') target = c.originChoices.dadivas[idx];
  else if (kind === 'kit') {
    if (typeof c.kits?.[idx] === 'string') c.kits[idx] = { name: c.kits[idx], active: true };
    target = c.kits?.[idx];
  }
  if (!target) return;
  mutateCharWithResourceSync(c, () => {
    target.active = target.active === false ? true : false;
  }, false);
}

// ---------------- WEAPON EDITOR & PROPS (IN-FLOW) ----------------
function openWeaponEditor(idx) {
  const c = currentChar();
  const calc = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c));
  const isNew = idx === null;
  const w = isNew
    ? { name: '', cat: 'Marcial', group: 'Espada', dmg: '1d8', crit: 19, type: 'Cortante', attr: 'auto', skill: 'Luta', grade: 'comum', hasMaestria: true, addMaestriaToDmg: false, props: '-', spaces: 1, customBonusHit: 0, customBonusDmg: 0, customBonusDice: 0, manualDmgOverride: '', equipped: true }
    : c.weapons[idx];
  const autoRef = isNew ? w.dmg : computeWeaponRoll({ ...w, manualDmgOverride: '' }, c, calc).autoDmgFormula;
  const grades = (typeof WEAPON_GRADES !== 'undefined' ? WEAPON_GRADES : [{ id: 'comum', name: 'Comum', hit: 0, dmg: 0 }]);
  openOverlay(`
    <div class="overlay-view" style="max-width:780px; margin:0 auto;">
      <div class="overlay-header">
        <h2>${isNew ? 'Criar Arma / Ataque Personalizado' : `Editar Arma / Ataque: ${esc(w.name)}`}</h2>
        <button class="small" onclick="closeOverlay()">Cancelar ✕</button>
      </div>
      <div class="overlay-body">
        <div class="grid-2" style="margin-bottom:12px;">
          <div class="field"><label>Nome</label><input type="text" id="cwName" value="${esc(w.name)}" /></div>
          <div class="field"><label>Categoria</label><select id="cwCat">${['Simples', 'Marcial', 'Grau Especial', 'Simples (Distância)', 'Marcial (Distância)', 'Simples (Arremesso)', 'Marcial (Arremesso)'].map(ct => `<option ${w.cat === ct ? 'selected' : ''}>${ct}</option>`).join('')}</select></div>
          <div class="field"><label>Grau da Ferramenta (LB pp. 172/390)</label><select id="cwGrade">${grades.map(g => `<option value="${esc(g.id)}" ${(w.grade || 'comum') === g.id ? 'selected' : ''}>${esc(g.name)}${(g.hit || g.dmg) ? ` (${fmtSign(g.hit)}/${fmtSign(g.dmg)})` : ''}</option>`).join('')}</select></div>
          <div class="field"><label>Dano Base (ex: 1d8, 1d8/1d10, Desarmado)</label><input type="text" id="cwDmg" value="${esc(w.dmg)}" /></div>
          <div class="field"><label>Crítico Base</label><input type="number" id="cwCrit" value="${w.crit || 20}" /></div>
          <div class="field"><label>Tipo de Dano</label><input type="text" id="cwType" value="${esc(w.type || 'Cortante')}" /></div>
          <div class="field"><label>Grupo</label><input type="text" id="cwGroup" value="${esc(w.group || '-')}" /></div>
          <div class="field"><label>Atributo de Ataque (Acerto)</label><select id="cwAttr"><option value="auto" ${(w.attr || 'auto') === 'auto' ? 'selected' : ''}>Auto (Melhor FOR/DES)</option>${ATTRS.map(a => `<option value="${a.key}" ${w.attr === a.key ? 'selected' : ''}>${a.name} (${a.short})</option>`).join('')}</select></div>
          <div class="field"><label>Atributo do Dano (Bônus)</label><select id="cwDmgAttr"><option value="same" ${(w.dmgAttr || 'same') === 'same' ? 'selected' : ''}>= Igual ao Acerto</option>${ATTRS.map(a => `<option value="${a.key}" ${w.dmgAttr === a.key ? 'selected' : ''}>${a.name} (${a.short})</option>`).join('')}</select></div>
          <div class="field"><label>Perícia</label><select id="cwSkill"><option ${w.skill === 'Luta' ? 'selected' : ''}>Luta</option><option ${w.skill === 'Pontaria' ? 'selected' : ''}>Pontaria</option><option ${w.skill === 'Feitiçaria' ? 'selected' : ''}>Feitiçaria</option></select></div>
          <div class="field"><label>Propriedades (Texto, ex: A|F|L|M)</label><input type="text" id="cwProps" value="${esc(w.props || '-')}" /></div>
          <div class="field"><label>Bônus Acerto Extra (Manual)</label><input type="number" id="cwHit" value="${w.customBonusHit || 0}" /></div>
          <div class="field"><label>Bônus Dano Fixo Extra (Manual)</label><input type="number" id="cwDmgBonus" value="${w.customBonusDmg || 0}" /></div>
          <div class="field"><label>+ Dados de Dano Extras (Manual)</label><input type="number" id="cwDice" value="${w.customBonusDice || 0}" /></div>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:14px; font-size:0.84rem; margin-bottom:12px;">
          <label><input type="checkbox" id="cwMaestria" ${w.hasMaestria !== false ? 'checked' : ''} /> Possui Maestria com esta arma</label>
          <label><input type="checkbox" id="cwMaestriaDmg" ${w.addMaestriaToDmg ? 'checked' : ''} /> Somar Maestria no Dano (regra opcional)</label>
          ${String(w.dmg || '').startsWith('Desarmado') ? `<label><input type="checkbox" id="cwUnarmedLiteral" ${c.unarmedLiteralRule ? 'checked' : ''} /> Usar regra literal p. 145 (1 + FOR em vez de 1d4 + mod)</label>` : ''}
        </div>
        <div class="item-box" style="margin-bottom:0; border-color:rgba(245,158,11,0.45);">
          <div class="field">
            <label style="color:var(--text-gold);">Substituir Fórmula de Dano Manualmente (Override — opcional)</label>
            <input type="text" id="cwManualDmg" value="${esc(w.manualDmgOverride || '')}" placeholder="Ex.: 6d10+12 (deixe vazio para usar o cálculo automático)" />
          </div>
          <div class="small-text" style="margin-top:6px;">Cálculo automático atual (com atributos, grau, propriedades, talentos e habilidades): <b>${esc(autoRef || '-')}</b></div>
        </div>
        <div class="overlay-footer">
          <button onclick="closeOverlay()">Cancelar</button>
          ${isNew ? `<button class="cyan" onclick="saveWeaponEditor(null, true)">Salvar e Criar Outro +</button>` : ''}
          <button class="primary" onclick="saveWeaponEditor(${isNew ? 'null' : idx}, false)">Salvar Arma ✓</button>
        </div>
      </div>
    </div>
  `);
}

function saveWeaponEditor(idx, keepOpen = false) {
  const name = (document.getElementById('cwName')?.value || '').trim();
  if (!name) { showNoticeToast('Campo obrigatório', 'Informe o nome da arma.', 'error'); return; }
  const cat = document.getElementById('cwCat')?.value || 'Marcial';
  const prev = idx !== null ? currentChar().weapons[idx] : {};
  const obj = {
    ...prev,
    id: prev.id || 'w_' + Date.now(),
    name, cat,
    grade: document.getElementById('cwGrade')?.value || 'comum',
    group: (document.getElementById('cwGroup')?.value || '-').trim(),
    dmg: (document.getElementById('cwDmg')?.value || '1d6').trim(),
    crit: parseInt(document.getElementById('cwCrit')?.value || '20', 10),
    type: (document.getElementById('cwType')?.value || 'Cortante').trim(),
    props: (document.getElementById('cwProps')?.value || '-').trim(),
    attr: document.getElementById('cwAttr')?.value || 'auto',
    dmgAttr: document.getElementById('cwDmgAttr')?.value || 'same',
    skill: document.getElementById('cwSkill')?.value || 'Luta',
    ranged: cat.includes('Distância') || cat.includes('Arremesso'),
    customBonusHit: parseInt(document.getElementById('cwHit')?.value || '0', 10),
    customBonusDmg: parseInt(document.getElementById('cwDmgBonus')?.value || '0', 10),
    customBonusDice: parseInt(document.getElementById('cwDice')?.value || '0', 10),
    manualDmgOverride: (document.getElementById('cwManualDmg')?.value || '').trim(),
    hasMaestria: !!document.getElementById('cwMaestria')?.checked,
    addMaestriaToDmg: !!document.getElementById('cwMaestriaDmg')?.checked,
    cursedProps: prev.cursedProps || [],
    equipped: prev.equipped !== undefined ? prev.equipped : true,
    spaces: prev.spaces ?? 1
  };
  const litEl = document.getElementById('cwUnarmedLiteral');
  if (litEl) currentChar().unarmedLiteralRule = !!litEl.checked;
  if (idx === null) currentChar().weapons.push(obj);
  else currentChar().weapons[idx] = obj;
  renderApp();
  if (keepOpen && idx === null) {
    showNoticeToast('Arma adicionada!', `${name} criada. Formulário pronto para outra.`, 'success');
    openWeaponEditor(null);
    return;
  }
  closeOverlay();
  showNoticeToast('Arma salva!', `${name} atualizada na aba de Combate.`, 'success');
}

function openWeaponPropsScreen(idx) {
  const w = currentChar().weapons[idx];
  const cur = w.cursedProps || [];
  openOverlay(`
    <div class="overlay-view">
      <div class="overlay-header">
        <h2>Propriedades Amaldiçoadas: ${esc(w.name)}</h2>
        <button class="small primary" onclick="closeOverlay()">Concluir ✓</button>
      </div>
      <div class="overlay-body">
        <p class="small-text" style="margin-top:0;">Marque as propriedades desejadas — acerto, dados de dano (Potente/Amplificadora), crítico (Certeira), CD, Iniciativa e perícias atualizam na hora.</p>
        <div class="grid-2">
          ${WEAPON_PROPS.map((p, pi) => `
            <label class="step-row ${cur.includes(p.name) ? 'checked' : ''}" style="margin:0;">
              <input type="checkbox" ${cur.includes(p.name) ? 'checked' : ''} onchange="toggleWeaponPropIdx(${idx}, ${pi})" />
              <div><div style="font-size:0.8rem; font-weight:700;">${esc(p.name)}</div><div class="small-text">${esc(p.desc)}</div></div>
            </label>
          `).join('')}
        </div>
      </div>
    </div>
  `);
}

function toggleWeaponPropIdx(wIdx, pIdx) {
  const w = currentChar().weapons[wIdx];
  const pName = WEAPON_PROPS[pIdx].name;
  w.cursedProps = w.cursedProps || [];
  const i = w.cursedProps.indexOf(pName);
  if (i >= 0) w.cursedProps.splice(i, 1); else w.cursedProps.push(pName);
  saveCharacters();
  openWeaponPropsScreen(wIdx);
}

function openShikigamiScreen(idx = null) {
  const isNew = idx === null;
  const sh = isNew
    ? { name: 'Nova Invocação', kind: 'Invocação', grade: '4º Grau', intermediary: 'Talismã', caAttr: 'des', movAttr: 'des', pvBonus: 0, caBonus: 0, movBonus: 0, rdBonus: 0, extraCost: 0, customBonusHit: 0, customBonusDmg: 0, customBonusDice: 0 }
    : currentChar().shikigamis[idx];
  const curKind = sh.kind || 'Invocação';
  openOverlay(`
    <div class="overlay-view" style="max-width:740px; margin:0 auto;">
      <div class="overlay-header">
        <h2>${isNew ? 'Criar Invocação' : `Editar Invocação: ${esc(sh.name)}`}</h2>
        <button class="small" onclick="closeOverlay()">Cancelar ✕</button>
      </div>
      <div class="overlay-body">
        <div class="grid-2" style="margin-bottom:10px;">
          <div class="field"><label>Nome</label><input type="text" id="shName" value="${esc(sh.name || '')}" /></div>
          <div class="field"><label>Tipo</label><select id="shKind">${['Invocação', 'Shikigami', 'Corpo Amaldiçoado', 'Maldição'].map(tp => `<option ${curKind === tp ? 'selected' : ''}>${tp}</option>`).join('')}</select></div>
          <div class="field"><label>Grau</label><select id="shGrade">${Object.entries(SHIKI_GRADES).map(([g, d]) => `<option value="${g}" ${sh.grade === g ? 'selected' : ''}>${g} (Ref. ${d.pts} pts • Base ${d.cost} PE)</option>`).join('')}</select></div>
          <div class="field"><label>Intermediário (ex: Talismã, Sombras)</label><input type="text" id="shInter" value="${esc(sh.intermediary || '')}" placeholder="Ex: Talismã, Sombras, Próprio corpo" /></div>
          <div class="field"><label>Atributo para CA (ex: Defesa Alternativa)</label><select id="shCaAttr">${ATTRS.map(a => `<option value="${a.key}" ${(sh.caAttr || 'des') === a.key ? 'selected' : ''}>${a.name} (${a.short})</option>`).join('')}</select></div>
          <div class="field"><label>Atributo para Movimento</label><select id="shMovAttr">${ATTRS.map(a => `<option value="${a.key}" ${(sh.movAttr || 'des') === a.key ? 'selected' : ''}>${a.name} (${a.short})</option>`).join('')}</select></div>
          <div class="field"><label>Bônus PV Extra</label><input type="number" id="shPvB" value="${sh.pvBonus || 0}" /></div>
          <div class="field"><label>Bônus CA Extra</label><input type="number" id="shCaB" value="${sh.caBonus || 0}" /></div>
          <div class="field"><label>Bônus Movimento Extra (m)</label><input type="number" step="0.5" id="shMovB" value="${sh.movBonus || 0}" /></div>
          <div class="field"><label>Bônus RD Extra</label><input type="number" id="shRdB" value="${sh.rdBonus || 0}" /></div>
          <div class="field"><label>Custo PE Extra (Manual)</label><input type="number" id="shCostB" value="${sh.extraCost || 0}" /></div>
          <div class="field"><label>Bônus Acerto Global (Manual)</label><input type="number" id="shHitB" value="${sh.customBonusHit || 0}" /></div>
          <div class="field"><label>Bônus Dano Fixo Global (Manual)</label><input type="number" id="shDmgB" value="${sh.customBonusDmg || 0}" /></div>
          <div class="field"><label>+ Dados de Dano Global (Manual)</label><input type="number" id="shDiceB" value="${sh.customBonusDice || 0}" /></div>
        </div>
        <div class="overlay-footer">
          <button onclick="closeOverlay()">Cancelar</button>
          <button class="primary" onclick="saveShikigamiScreen(${isNew ? 'null' : idx})">${isNew ? 'Criar Invocação ✓' : 'Salvar Alterações ✓'}</button>
        </div>
      </div>
    </div>
  `);
}

function saveShikigamiScreen(idx) {
  const c = currentChar();
  const isNew = idx === null;
  const prev = isNew
    ? { attrs: { for: 8, des: 8, con: 8, int: 8, sab: 8, car: 8 }, pvCur: null, skills: ['Luta', 'Fortitude'], actionsList: [], featuresList: [], actions: '', autoSlotCost: true, autoScaleActions: true }
    : c.shikigamis[idx];
  const newGrade = document.getElementById('shGrade')?.value || '4º Grau';
  const obj = {
    ...prev,
    name: (document.getElementById('shName')?.value || '').trim() || 'Invocação',
    kind: document.getElementById('shKind')?.value || 'Invocação',
    grade: newGrade,
    intermediary: (document.getElementById('shInter')?.value || '').trim(),
    caAttr: document.getElementById('shCaAttr')?.value || 'des',
    movAttr: document.getElementById('shMovAttr')?.value || 'des',
    pvBonus: parseInt(document.getElementById('shPvB')?.value || '0', 10),
    caBonus: parseInt(document.getElementById('shCaB')?.value || '0', 10),
    movBonus: parseFloat(document.getElementById('shMovB')?.value || '0'),
    rdBonus: parseInt(document.getElementById('shRdB')?.value || '0', 10),
    extraCost: parseInt(document.getElementById('shCostB')?.value || '0', 10),
    customBonusHit: parseInt(document.getElementById('shHitB')?.value || '0', 10),
    customBonusDmg: parseInt(document.getElementById('shDmgB')?.value || '0', 10),
    customBonusDice: parseInt(document.getElementById('shDiceB')?.value || '0', 10),
  };
  if (isNew || obj.grade !== prev.grade) {
    autoDistributeShikiAttrs(obj, newGrade);
    const sc = computeShikigami(obj, computeSheetFull(c));
    obj.pvCur = sc.pvMax;
  }
  if (isNew) c.shikigamis.push(obj);
  else c.shikigamis[idx] = obj;
  closeOverlay();
}

// ---------------- SHARE / IMPORT / EXPORT (FULL-SIZE IN-FLOW) ----------------
function openImportOnlyScreen() {
  openOverlay(`
    <div class="overlay-view" style="max-width:680px; margin:0 auto;">
      <div class="overlay-header">
        <h2>Importar Ficha — Feiticeiros &amp; Maldições</h2>
        <button class="small" onclick="closeOverlay()">Voltar ✕</button>
      </div>
      <div class="overlay-body">
        <div class="item-box">
          <strong>Importar Arquivo JSON</strong>
          <p class="small-text">Selecione um arquivo <code>.fem.json</code> ou backup exportado deste site.</p>
          <button class="primary" onclick="document.getElementById('importFile').click()">Escolher Arquivo .json</button>
        </div>
        <div class="item-box" style="margin:0;">
          <strong>Importar por Código Colado</strong>
          <textarea id="shareCodeIn" style="font-size:0.75rem; min-height:95px; margin:8px 0;" placeholder="Cole aqui o código ou JSON da ficha compartilhada..."></textarea>
          <button class="success" onclick="importFromCode()">Importar Código</button>
        </div>
      </div>
    </div>
  `);
}

function openShareModal() {
  const c = currentChar();
  if (!c) { openImportOnlyScreen(); return; }
  const payload = JSON.stringify({ system: 'Feiticeiros & Maldições v3.4', exportedAt: new Date().toISOString(), character: c });
  const b64 = btoa(unescape(encodeURIComponent(payload)));

  openOverlay(`
    <div class="overlay-view">
      <div class="overlay-header">
        <h2>Compartilhar / Importar / Exportar Fichas</h2>
        <button class="small" onclick="closeOverlay()">Voltar ✕</button>
      </div>
      <div class="overlay-body">
        <div class="grid-2" style="margin-bottom:12px;">
          <div class="item-box" style="margin:0;">
            <strong>Exportar Arquivo JSON</strong>
            <p class="small-text">Baixe para enviar no Discord ou WhatsApp.</p>
            <div class="btn-pair">
              <button class="cyan small" onclick="exportSingleJSON()">Baixar "${esc(c.name)}"</button>
              <button class="small" onclick="exportAllJSON()">Backup de Todas (${characters.length})</button>
            </div>
          </div>
          <div class="item-box" style="margin:0;">
            <strong>Importar Arquivo JSON</strong>
            <p class="small-text">Abra qualquer ficha <code>.json</code> ou backup exportado.</p>
            <button class="primary small" onclick="document.getElementById('importFile').click()">Escolher Arquivo .json</button>
          </div>
        </div>
        <div class="item-box">
          <div class="item-top"><strong>Código Portátil da Ficha</strong><button class="small cyan" onclick="copyShareCode()">Copiar Código</button></div>
          <textarea id="shareCodeOut" readonly style="font-size:0.72rem; min-height:80px; word-break:break-all;">${esc(b64)}</textarea>
        </div>
        <div class="item-box" style="margin:0;">
          <strong>Importar por Código Colado</strong>
          <textarea id="shareCodeIn" style="font-size:0.72rem; min-height:80px; margin:6px 0;" placeholder="Cole aqui o código ou JSON da ficha..."></textarea>
          <button class="success small" onclick="importFromCode()">Importar Código</button>
        </div>
      </div>
    </div>
  `);
}

function copyShareCode() {
  const el = document.getElementById('shareCodeOut');
  if (!el) return;
  el.select();
  if (navigator.clipboard) navigator.clipboard.writeText(el.value).catch(() => {});
  showNoticeToast('Código copiado!', 'Cole no Discord ou WhatsApp para enviar sua ficha.', 'success');
}

function importFromCode() {
  const raw = (document.getElementById('shareCodeIn')?.value || '').trim();
  if (!raw) return;
  try {
    const jsonStr = raw.startsWith('{') ? raw : decodeURIComponent(escape(atob(raw)));
    const parsed = JSON.parse(jsonStr);
    handleImportedPayload(parsed, 'Código colado');
  } catch {
    showNoticeToast('Erro ao importar', 'Código ou JSON inválido.', 'error');
  }
}

function handleImportedPayload(parsed, sourceName) {
  if (Array.isArray(parsed.characters)) {
    const idMap = new Map();
    if (Array.isArray(parsed.folders) && parsed.folders.length) {
      parsed.folders.forEach(f => {
        if (!f || !f.id) return;
        const newId = 'fld_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
        idMap.set(String(f.id), newId);
      });
      parsed.folders.forEach(f => {
        if (!f || !f.id) return;
        const newId = idMap.get(String(f.id));
        const mappedParent = f.parentId ? (idMap.get(String(f.parentId)) || null) : null;
        folders.push({
          id: newId,
          name: String(f.name || 'Pasta Importada'),
          parentId: mappedParent,
          color: FOLDER_COLORS.includes(f.color) ? f.color : 'default',
          collapsed: !!f.collapsed
        });
      });
      saveFolders();
    }
    const charIdMap = new Map();
    const groupIdMap = new Map();
    const batchNorms = parsed.characters.map((ch, idx) => {
      const oldId = ch?.id ? String(ch.id) : '';
      const norm = normalizeCharacter(ch);
      const newId = 'char_' + Date.now() + '_' + idx + '_' + Math.random().toString(36).slice(2, 7);
      if (oldId) charIdMap.set(oldId, newId);
      const oldGid = norm.nucleusGroup?.groupId ? String(norm.nucleusGroup.groupId) : '';
      if (oldGid && !groupIdMap.has(oldGid)) {
        groupIdMap.set(oldGid, 'nuc_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7));
      }
      norm.id = newId;
      return norm;
    });
    const existingIds = new Set(characters.map(x => x.id));
    batchNorms.forEach(norm => {
      if (norm.puppetLink?.masterId) {
        const oldMid = String(norm.puppetLink.masterId);
        if (charIdMap.has(oldMid)) norm.puppetLink.masterId = charIdMap.get(oldMid);
        else if (!existingIds.has(oldMid)) norm.puppetLink = { masterId: '' };
      }
      if (norm.nucleusGroup?.groupId) {
        const oldGid = String(norm.nucleusGroup.groupId);
        if (groupIdMap.has(oldGid)) norm.nucleusGroup.groupId = groupIdMap.get(oldGid);
      }
      if (norm.folderId && idMap.has(norm.folderId)) norm.folderId = idMap.get(norm.folderId);
      else if (idMap.size === 0 && viewMode === 'organizer' && !['all', 'pinned', 'root'].includes(organizerFilter)) norm.folderId = organizerFilter;
      else if (norm.folderId && !folders.some(f => f.id === norm.folderId)) norm.folderId = null;
      characters.push(norm);
    });
    if (!batchNorms.length) {
      viewMode = Array.isArray(parsed.folders) && parsed.folders.length ? 'organizer' : (characters.length ? 'sheet' : 'home');
      renderApp();
      showNoticeToast('Backup sem fichas', `${idMap.size ? `${idMap.size} pasta(s) importada(s), mas ` : ''}nenhuma ficha encontrada em ${sourceName}.`, 'info');
      return;
    }
    if (typeof reconcileAllSharedGroups === 'function') reconcileAllSharedGroups();
    currentId = characters[characters.length - 1].id;
    viewMode = Array.isArray(parsed.folders) && parsed.folders.length ? 'organizer' : 'sheet';
    renderApp();
    showNoticeToast('Backup importado!', `${parsed.characters.length} ficha(s)${idMap.size ? ` e ${idMap.size} pasta(s)` : ''} adicionadas de ${sourceName}.`, 'success');
    return;
  }
  const charData = parsed.character || parsed;
  if (!charData.name || !charData.baseAttrs) throw new Error('inválido');
  const norm = normalizeCharacter(charData);
  norm.id = 'char_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
  if (norm.puppetLink?.masterId && !characters.some(x => x.id === norm.puppetLink.masterId)) {
    norm.puppetLink = { masterId: '' };
  }
  norm.nucleusGroup = { groupId: '', role: 'primary', label: norm.name, status: 'active' };
  if (previousView === 'organizer' && !['all', 'pinned', 'root'].includes(organizerFilter)) norm.folderId = organizerFilter;
  else if (norm.folderId && !folders.some(f => f.id === norm.folderId)) norm.folderId = null;
  characters.push(norm);
  currentId = norm.id;
  viewMode = 'sheet';
  renderApp();
  showNoticeToast('Ficha importada!', `${norm.name} foi salva no seu navegador.`, 'success');
}

// ---------------- FULL-SIZE CHARACTER CREATION WIZARD (v2.5: POINT-BUY CAP 15 + FICHAS NÍVEL+) ----------------
let wizState = {
  mode: 'lv1', // 'lv1' | 'lvplus'
  step: 1,     // 1 | 2
  name: 'Novo Feiticeiro',
  level: 1,
  gradeOverride: '',
  method: 'pointbuy',
  attrs: { for: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 },
  levelAttrUps: { for: 0, des: 0, con: 0, int: 0, sab: 0, car: 0 },
  origin: 'Inato',
  clan: 'Clã Gojo',
  plus2: 'int',
  plus1: 'des',
  pick4: { for: 1, des: 1, con: 1, int: 1, sab: 0, car: 0 },
  pick3: { for: 1, des: 1, con: 0, int: 1, sab: 0, car: 0 },
  pick2: { for: 1, des: 1, con: 0, int: 0, sab: 0, car: 0 },
  restringidoPlus: { for: 1, des: 0, con: 0 },
  derivadoCapUps: [],
  spec: 'Especialista em Técnica',
  techName: 'Técnica Inata',
  techMode: 'custom',
  techSearch: '',
  selectedTechName: '',
  techImportMode: 'upto'
};
const POINT_BUY_COST = { 8: -2, 9: -1, 10: 0, 11: 2, 12: 3, 13: 4, 14: 5, 15: 7 };
const POINT_BUY_BUDGET = 17;
const FIXED_ARRAY = [15, 14, 13, 12, 10, 8];

function getWizPointBuySpent() {
  return ATTRS.reduce((acc, a) => acc + (POINT_BUY_COST[clamp(Math.round(+wizState.attrs[a.key] || 10), 8, 15)] ?? 0), 0);
}

function getWizOriginBonusAndCap(key) {
  let bonus = 0;
  let cap = 20;
  const o = wizState.origin;
  if (o === 'Inato' || o === 'Derivado' || o === 'Feto Amaldiçoado Híbrido') {
    if (wizState.plus2 === key) bonus += 2;
    else if (wizState.plus1 === key) bonus += 1;
  } else if (o === 'Herdado') {
    const clanDef = CLANS[wizState.clan];
    if (clanDef?.attrPair) {
      const p2 = clanDef.attrPair.includes(wizState.plus2) ? wizState.plus2 : clanDef.attrPair[0];
      const p1 = clanDef.attrPair.find(x => x !== p2);
      if (key === p2) bonus += 2;
      else if (key === p1) bonus += 1;
    } else {
      if (wizState.plus2 === key) bonus += 2;
      else if (wizState.plus1 === key) bonus += 1;
    }
  } else if (o === 'Restringido') {
    if (['for', 'des', 'con'].includes(key)) {
      bonus += 1 + Math.max(0, parseInt(wizState.restringidoPlus?.[key] || 0, 10));
      cap = 26;
    }
  } else if (o === 'Sem Técnica') {
    bonus += Math.max(0, parseInt(wizState.pick4?.[key] || 0, 10));
  } else if (o === 'Fantoche Definitivo') {
    bonus += Math.max(0, parseInt(wizState.pick3?.[key] || 0, 10));
  } else if (o === 'Corpo Amaldiçoado Mutante') {
    bonus += Math.max(0, parseInt(wizState.pick2?.[key] || 0, 10));
  }
  if (o === 'Derivado' && Array.isArray(wizState.derivadoCapUps)) {
    const cnt = wizState.derivadoCapUps.filter(x => x === key).length;
    cap = Math.min(30, cap + cnt * 2);
  }
  return { bonus, cap };
}

function getWizLevelAttrBudget() {
  return wizState.mode === 'lvplus' ? Math.floor(wizState.level / 4) * 2 : 0;
}

function getWizLevelAttrSpent() {
  return ATTRS.reduce((acc, a) => acc + Math.max(0, parseInt(wizState.levelAttrUps?.[a.key] || 0, 10)), 0);
}

function clampWizLevelUps() {
  const budget = getWizLevelAttrBudget();
  if (!wizState.levelAttrUps) wizState.levelAttrUps = { for: 0, des: 0, con: 0, int: 0, sab: 0, car: 0 };
  let total = 0;
  ATTRS.forEach(a => {
    const { bonus, cap } = getWizOriginBonusAndCap(a.key);
    const maxForAttr = Math.max(0, cap - (wizState.attrs[a.key] + bonus));
    const cur = clamp(parseInt(wizState.levelAttrUps[a.key] || 0, 10) || 0, 0, maxForAttr);
    const allowed = Math.min(cur, Math.max(0, budget - total));
    wizState.levelAttrUps[a.key] = allowed;
    total += allowed;
  });
}

function openWizard(mode, targetFolderId = undefined) {
  if (targetFolderId !== undefined) wizardTargetFolderId = targetFolderId || null;
  const targetMode = mode === 'lvplus' ? 'lvplus' : (mode === 'lv1' ? 'lv1' : (wizState.mode || 'lv1'));
  wizState.mode = targetMode;
  wizState.step = 1;
  wizState.level = targetMode === 'lvplus' ? (wizState.level >= 2 ? clamp(wizState.level, 2, 20) : 4) : 1;
  wizState.gradeOverride = '';
  wizState.levelAttrUps = wizState.levelAttrUps || { for: 0, des: 0, con: 0, int: 0, sab: 0, car: 0 };
  wizState.pick4 = wizState.pick4 || { for: 1, des: 1, con: 1, int: 1, sab: 0, car: 0 };
  wizState.pick3 = wizState.pick3 || { for: 1, des: 1, con: 0, int: 1, sab: 0, car: 0 };
  wizState.pick2 = wizState.pick2 || { for: 1, des: 1, con: 0, int: 0, sab: 0, car: 0 };
  wizState.techMode = wizState.techMode || 'custom';
  wizState.techSearch = '';
  wizState.techImportMode = wizState.techImportMode || 'upto';
  wizState.restringidoPlus = wizState.restringidoPlus || { for: 1, des: 0, con: 0 };
  wizState.derivadoCapUps = Array.isArray(wizState.derivadoCapUps) ? wizState.derivadoCapUps : [];
  wizState.skillExtraSourceAttr = wizState.skillExtraSourceAttr === 'sab' ? 'sab' : 'int';
  wizState.pickedRestrictedSkill = '';
  wizState.pickedFreeSkills = [];
  wizState.pickedClanMode = 'two';
  wizState.pickedClanSkills = [];
  wizState.deferSkills = false;
  if (wizState.method === 'pointbuy') {
    ATTRS.forEach(a => { wizState.attrs[a.key] = clamp(Math.round(+wizState.attrs[a.key] || 10), 8, 15); });
    if (getWizPointBuySpent() > POINT_BUY_BUDGET) {
      wizState.attrs = { for: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 };
    }
  }
  clampWizLevelUps();
  renderWizard();
  if (typeof maybeShowTutorial === 'function') maybeShowTutorial('wiz_start');
}

function setWizMode(mode) {
  openWizard(mode);
}

function setWizLevel(lv) {
  const clamped = wizState.mode === 'lvplus' ? clamp(Math.round(+lv || 2), 2, 20) : 1;
  wizState.level = clamped;
  const maxCaps = Math.floor(clamped / 4);
  if (Array.isArray(wizState.derivadoCapUps) && wizState.derivadoCapUps.length > maxCaps) {
    wizState.derivadoCapUps = wizState.derivadoCapUps.slice(0, maxCaps);
  }
  clampWizLevelUps();
  renderWizard();
}

function setWizMethod(method) {
  wizState.method = method;
  if (method === 'fixed') wizState.attrs = { for: 8, des: 14, con: 13, int: 15, sab: 12, car: 10 };
  else if (method === 'pointbuy') wizState.attrs = { for: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 };
  clampWizLevelUps();
  renderWizard();
  if (typeof maybeShowTutorial === 'function') maybeShowTutorial('wiz_attrs');
}

function setWizBaseAttr(key, rawVal) {
  if (wizState.method === 'pointbuy') {
    const requested = Math.round(+rawVal || 10);
    let v = clamp(requested, 8, 15);
    const otherSpent = ATTRS.reduce((acc, a) => acc + (a.key === key ? 0 : (POINT_BUY_COST[clamp(Math.round(+wizState.attrs[a.key] || 10), 8, 15)] ?? 0)), 0);
    while (v > 8 && (otherSpent + POINT_BUY_COST[v]) > POINT_BUY_BUDGET) v--;
    wizState.attrs[key] = v;
    if (requested > 15) {
      showNoticeToast('Limite máximo: 15', 'Na Compra por Pontos nenhum atributo base pode passar de 15 antes da Origem (LB p. 24).', 'info');
    } else if (v < clamp(requested, 8, 15)) {
      showNoticeToast('Pontos insuficientes', `Orçamento máximo de ${POINT_BUY_BUDGET} pontos atingido.`, 'info');
    }
  } else {
    wizState.attrs[key] = clamp(Math.round(+rawVal || 10), 3, 20);
  }
  clampWizLevelUps();
  renderWizard();
  if (typeof maybeShowTutorial === 'function') maybeShowTutorial('wiz_attrs');
}

function stepWizBaseAttr(key, delta) {
  setWizBaseAttr(key, (wizState.attrs[key] || 10) + delta);
}

function assignWizFixedAttr(key, newVal) {
  const val = parseInt(newVal, 10);
  const oldVal = wizState.attrs[key];
  const other = ATTRS.find(a => a.key !== key && wizState.attrs[a.key] === val);
  if (other) wizState.attrs[other.key] = oldVal;
  wizState.attrs[key] = val;
  clampWizLevelUps();
  renderWizard();
  if (typeof maybeShowTutorial === 'function') maybeShowTutorial('wiz_attrs');
}

function stepWizLevelAttr(key, delta) {
  const budget = getWizLevelAttrBudget();
  const spent = getWizLevelAttrSpent();
  const cur = parseInt(wizState.levelAttrUps[key] || 0, 10) || 0;
  const { bonus, cap } = getWizOriginBonusAndCap(key);
  const next = cur + delta;
  if (next < 0) return;
  if (delta > 0) {
    if (spent >= budget) {
      showNoticeToast('Sem pontos restantes', `Todos os ${budget} pontos de nível já foram distribuídos.`, 'info');
      return;
    }
    if ((wizState.attrs[key] + bonus + next) > cap) {
      showNoticeToast('Limite natural atingido', `Este atributo já está no limite natural (${cap}).`, 'info');
      return;
    }
  }
  wizState.levelAttrUps[key] = next;
  renderWizard();
}

function setWizOrigin(o) {
  wizState.origin = o;
  if (o === 'Restringido') wizState.spec = 'Restringido';
  if (o === 'Sem Técnica' && wizState.spec === 'Especialista em Técnica') wizState.spec = 'Lutador';
  if (o === 'Herdado') {
    const pair = CLANS[wizState.clan]?.attrPair;
    if (pair) { wizState.plus2 = pair[0]; wizState.plus1 = pair[1]; }
  }
  clampWizLevelUps();
  renderWizard();
}

function setWizDerivadoCap(idx, val) {
  wizState.derivadoCapUps = Array.isArray(wizState.derivadoCapUps) ? wizState.derivadoCapUps : [];
  if (!val) wizState.derivadoCapUps.splice(idx, 1);
  else wizState.derivadoCapUps[idx] = val;
  clampWizLevelUps();
  renderWizard();
}

function roll4d6DropLowest() {
  ATTRS.forEach(a => {
    const r = Array.from({ length: 4 }, () => Math.floor(Math.random() * 6) + 1).sort((x, y) => x - y);
    wizState.attrs[a.key] = r[1] + r[2] + r[3];
  });
  clampWizLevelUps();
  renderWizard();
}

function getWizSkillPlan(ws) {
  ws = ws || wizState;
  const spDef = SPECS[ws.spec] || SPECS['Especialista em Técnica'];
  const fixed = Array.isArray(spDef.fixedSkills) ? [...spDef.fixedSkills] : [];
  const restricted = (ws.spec === 'Lutador' || ws.spec === 'Especialista em Combate') ? ['Atletismo', 'Acrobacia'] : null;
  const specFreeMap = { 'Lutador': 2, 'Especialista em Combate': 3, 'Especialista em Técnica': 3, 'Controlador': 2, 'Suporte': 3, 'Restringido': 4 };
  const specFree = specFreeMap[ws.spec] ?? 2;
  const totAttrs = {};
  ATTRS.forEach(a => {
    const base = parseInt(ws.attrs?.[a.key] || 10, 10) || 10;
    const { bonus } = getWizOriginBonusAndCap(a.key);
    const lvUp = ws.mode === 'lvplus' ? (parseInt(ws.levelAttrUps?.[a.key] || 0, 10) || 0) : 0;
    totAttrs[a.key] = base + bonus + lvUp;
  });
  const srcAttr = ws.skillExtraSourceAttr === 'sab' ? 'sab' : 'int';
  const attrBonus = Math.max(0, calcMod(totAttrs[srcAttr] || 10));
  const totalFree = specFree + attrBonus;
  const blocked = ws.spec === 'Restringido' ? ['Feitiçaria'] : [];
  const clanDef = ws.origin === 'Herdado' ? (CLANS[ws.clan] || null) : null;
  const clanPool = Array.isArray(clanDef?.skills) ? clanDef.skills : [];
  return { fixed, restricted, specFree, srcAttr, attrBonus, totAttrs, totalFree, blocked, clanDef, clanPool };
}

function buildCharacterFromWizard(assignFullResources = true) {
  const lv = wizState.mode === 'lvplus' ? clamp(wizState.level, 2, 20) : 1;
  const ch = createDefaultCharacter({
    name: wizState.name || 'Novo Feiticeiro',
    level: lv,
    grade: wizState.gradeOverride || getSuggestedGrade(lv),
    origin: wizState.origin,
    clan: wizState.clan,
    spec: wizState.spec,
    techName: wizState.techName || 'Técnica Inata',
    keyAttr: wizState.plus2,
    specCDAttr: SPECS[wizState.spec].cdAttrs[0],
    baseAttrs: { ...wizState.attrs }
  });
  ch.levelAttrUps = wizState.mode === 'lvplus'
    ? { ...wizState.levelAttrUps }
    : { for: 0, des: 0, con: 0, int: 0, sab: 0, car: 0 };
  ch.originChoices.attrPlus2 = wizState.plus2;
  ch.originChoices.attrPlus1 = wizState.plus1;
  ch.originChoices.pick4 = { ...wizState.pick4 };
  ch.originChoices.pick3 = { ...wizState.pick3 };
  ch.originChoices.pick2 = { ...wizState.pick2 };
  ch.originChoices.restringidoPlus = { ...wizState.restringidoPlus };
  ch.originChoices.derivadoCapUps = wizState.origin === 'Derivado' ? [...(wizState.derivadoCapUps || [])] : [];
  const spPlan = getWizSkillPlan(wizState);
  ch.skillExtraSourceAttr = spPlan.srcAttr;
  ch.skills = {};
  spPlan.fixed.forEach(sk => { ch.skills[sk] = 'maestria'; });
  if (spPlan.restricted && wizState.pickedRestrictedSkill && spPlan.restricted.includes(wizState.pickedRestrictedSkill)) {
    ch.skills[wizState.pickedRestrictedSkill] = 'maestria';
  }
  const cleanFree = (wizState.pickedFreeSkills || []).filter(sk => sk && !spPlan.fixed.includes(sk) && sk !== wizState.pickedRestrictedSkill && !spPlan.blocked.includes(sk));
  cleanFree.slice(0, spPlan.totalFree).forEach(sk => { ch.skills[sk] = 'maestria'; });
  if (spPlan.clanPool.length) {
    ch.originChoices.clanSkillsMode = wizState.pickedClanMode === 'one' ? 'one' : 'two';
    ch.originChoices.clanSkillsPicked = (wizState.pickedClanSkills || []).filter(sk => spPlan.clanPool.includes(sk));
  }
  const remFree = Math.max(0, spPlan.totalFree - Math.min(cleanFree.length, spPlan.totalFree))
    + (spPlan.restricted && !wizState.pickedRestrictedSkill ? 1 : 0);
  if (wizState.deferSkills || remFree > 0) {
    ch.pendingLevelClaims = Array.isArray(ch.pendingLevelClaims) ? ch.pendingLevelClaims : [];
    const already = Object.keys(ch.skills);
    ch.pendingLevelClaims.push({
      id: 'init_skills',
      level: 1,
      kind: 'initialSkills',
      mode: 'maestria',
      count: Math.max(1, remFree || spPlan.totalFree),
      excludeSkills: Array.from(new Set([...already, ...spPlan.blocked])),
      title: 'Perícias Iniciais Pendentes',
      desc: `Escolha as ${Math.max(1, remFree || spPlan.totalFree)} perícia(s) inicial(is) restante(s) (${wizState.spec} + ${spPlan.srcAttr.toUpperCase()}).`,
      targetTab: 'pericias'
    });
    ch.skillsInitialized = false;
  } else {
    ch.skillsInitialized = true;
  }
  if (wizState.techMode === 'book' && wizState.selectedTechName && wizState.origin !== 'Restringido' && wizState.origin !== 'Sem Técnica') {
    const tDef = (window.CATALOG?.techniques || []).find(t => t && t.name === wizState.selectedTechName);
    if (tDef && typeof applyTechniqueTemplateToChar === 'function') {
      applyTechniqueTemplateToChar(ch, tDef, { mode: wizState.techImportMode || 'upto', targetTechId: 'primary' });
    }
  }
  if (assignFullResources) {
    const calc = computeSheet(ch);
    ch.pvCur = calc.pvMax;
    ch.peCur = calc.peMax;
  }
  return ch;
}

function renderWizOriginBonusFields() {
  const o = wizState.origin;
  if (o === 'Herdado') {
    const pair = CLANS[wizState.clan]?.attrPair;
    return `
      <div class="field"><label>Clã Herdado</label><select onchange="wizState.clan=this.value; const p=CLANS[this.value]?.attrPair; if(p){wizState.plus2=p[0];wizState.plus1=p[1];} clampWizLevelUps(); renderWizard();">${Object.keys(CLANS).map(cl => `<option ${wizState.clan === cl ? 'selected' : ''}>${cl}</option>`).join('')}</select></div>
      <div class="field"><label>Bônus +2 Clã</label><select onchange="wizState.plus2=this.value; if(wizState.plus1===this.value){wizState.plus1=(ATTRS.find(x=>x.key!==this.value)||ATTRS[0]).key;} clampWizLevelUps(); renderWizard();">${(pair || ATTRS.map(a => a.key)).map(k => `<option value="${k}" ${wizState.plus2 === k ? 'selected' : ''}>${k.toUpperCase()}</option>`).join('')}</select></div>
      ${!pair ? `<div class="field"><label>Bônus +1 Clã</label><select onchange="wizState.plus1=this.value; clampWizLevelUps(); renderWizard();">${ATTRS.map(a => `<option value="${a.key}" ${wizState.plus1 === a.key ? 'selected' : ''}>${a.name}</option>`).join('')}</select></div>` : `<div class="small-text" style="align-self:end;">+1 automático no outro atributo do clã.</div>`}
    `;
  }
  if (o === 'Restringido') {
    return ['for', 'des', 'con'].map(k => `<div class="field"><label>Extra ${k.toUpperCase()} (+1 base + extra)</label><input type="number" min="0" max="4" value="${wizState.restringidoPlus?.[k] || 0}" onchange="wizState.restringidoPlus['${k}']=clamp(+this.value||0,0,4); clampWizLevelUps(); renderWizard();" /></div>`).join('') + `<div class="small-text" style="grid-column:1/-1;">Restringido: +1 em FOR/DES/CON (limite natural 26) e distribua +1 extra físico.</div>`;
  }
  if (o === 'Sem Técnica' || o === 'Fantoche Definitivo' || o === 'Corpo Amaldiçoado Mutante') {
    const mapKey = o === 'Sem Técnica' ? 'pick4' : o === 'Fantoche Definitivo' ? 'pick3' : 'pick2';
    const maxPts = o === 'Sem Técnica' ? 4 : o === 'Fantoche Definitivo' ? 3 : 2;
    const sum = ATTRS.reduce((acc, a) => acc + (wizState[mapKey]?.[a.key] || 0), 0);
    return `<div class="small-text" style="grid-column:1/-1;">Distribua <b>${maxPts}</b> pontos de Origem (usados: <b>${sum}/${maxPts}</b>):</div>` +
      ATTRS.map(a => `<div class="field"><label>${a.short}</label><input type="number" min="0" max="${maxPts}" value="${wizState[mapKey]?.[a.key] || 0}" onchange="wizState['${mapKey}']['${a.key}']=clamp(+this.value||0,0,${maxPts}); clampWizLevelUps(); renderWizard();" /></div>`).join('');
  }
  const derCaps = o === 'Derivado' && wizState.mode === 'lvplus' && Math.floor(wizState.level / 4) > 0
    ? `<div style="grid-column:1/-1; display:flex; flex-wrap:wrap; gap:6px; align-items:center; margin-top:4px;">
        <span class="small-text"><b>Desenvolvimento Inesperado (Derivado — +2 limite/4 nív.):</b></span>
        ${Array.from({ length: Math.floor(wizState.level / 4) }, (_, idx) => `
          <select style="width:auto; min-width:85px; padding:4px 6px;" onchange="setWizDerivadoCap(${idx}, this.value)">
            <option value="">— Lim. ${idx + 1} —</option>
            ${ATTRS.map(a => `<option value="${a.key}" ${wizState.derivadoCapUps?.[idx] === a.key ? 'selected' : ''}>${a.short} (+2)</option>`).join('')}
          </select>
        `).join('')}
      </div>`
    : '';
  return `
    <div class="field"><label>Bônus +2 Origem</label><select onchange="wizState.plus2=this.value; if(wizState.plus1===this.value){wizState.plus1=(ATTRS.find(x=>x.key!==this.value)||ATTRS[0]).key;} clampWizLevelUps(); renderWizard();">${ATTRS.map(a => `<option value="${a.key}" ${wizState.plus2 === a.key ? 'selected' : ''}>${a.name}</option>`).join('')}</select></div>
    <div class="field"><label>Bônus +1 Origem</label><select onchange="wizState.plus1=this.value; if(wizState.plus2===this.value){wizState.plus2=(ATTRS.find(x=>x.key!==this.value)||ATTRS[0]).key;} clampWizLevelUps(); renderWizard();">${ATTRS.map(a => `<option value="${a.key}" ${wizState.plus1 === a.key ? 'selected' : ''}>${a.name}</option>`).join('')}</select></div>
    ${derCaps}
  `;
}

function wizSetTechMode(m) { wizState.techMode = m; renderWizard(); }
function wizSetTechSearch(q) {
  wizState.techSearch = q;
  const box = document.getElementById('wizTechList');
  if (box) box.innerHTML = buildWizTechListHtml();
}
function wizPickTech(name) { wizState.selectedTechName = name; wizState.techName = name; renderWizard(); }
function wizSetTechImportMode(m) { wizState.techImportMode = m; renderWizard(); }
function buildWizTechListHtml() {
  const all = window.CATALOG?.techniques || [];
  const q = normalizePt(wizState.techSearch || '');
  const clanKey = wizState.origin === 'Herdado' ? normalizePt(wizState.clan || '') : '';
  const list = all.filter(t => !q || normalizePt(`${t.name} ${t.desc || ''} ${t.clan || ''}`).includes(q))
    .sort((a, b) => {
      const aClan = clanKey && a.clan && clanKey.includes(normalizePt(a.clan)) ? -1 : 0;
      const bClan = clanKey && b.clan && clanKey.includes(normalizePt(b.clan)) ? -1 : 0;
      return aClan - bClan || String(a.name).localeCompare(String(b.name), 'pt-BR');
    });
  if (!list.length) return `<div class="small-text" style="padding:8px;">Nenhuma técnica encontrada.</div>`;
  return list.slice(0, 40).map(t => {
    const sel = wizState.selectedTechName === t.name;
    const isClan = clanKey && t.clan && clanKey.includes(normalizePt(t.clan));
    return `<div class="wiz-tech-item ${sel ? 'selected' : ''} ${isClan ? 'clan-match' : ''}" onclick="wizPickTech('${escAttr(t.name)}')">
      <div style="display:flex; justify-content:space-between; gap:6px; align-items:center;">
        <b>${esc(t.name)}</b>
        <span style="display:flex; gap:4px; flex-wrap:wrap;">
          ${isClan ? `<span class="pill gold">Clã</span>` : ''}
          <span class="pill cyan">${(t.skills || []).length} hab.</span>
        </span>
      </div>
      <div class="small-text">${esc((t.desc || '').slice(0, 110))}${(t.desc || '').length > 110 ? '…' : ''}</div>
    </div>`;
  }).join('');
}
function renderWizTechniqueBox() {
  if (wizState.origin === 'Restringido' || wizState.origin === 'Sem Técnica') return '';
  const isBook = wizState.techMode === 'book';
  const selDef = isBook ? (window.CATALOG?.techniques || []).find(t => t.name === wizState.selectedTechName) : null;
  const lv = wizState.mode === 'lvplus' ? wizState.level : 1;
  return `
    <div class="item-box" style="margin-bottom:12px;">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
        <strong>呪 Técnica Amaldiçoada Base</strong>
        <div class="btn-pair">
          <button class="small ${!isBook ? 'primary' : ''}" onclick="wizSetTechMode('custom')">Personalizada</button>
          <button class="small ${isBook ? 'gold' : ''}" onclick="wizSetTechMode('book')">📖 Importar do Livro</button>
        </div>
      </div>
      ${!isBook ? `
        <div class="field"><label>Nome da Técnica Amaldiçoada</label><input type="text" value="${esc(wizState.techName)}" oninput="wizState.techName=this.value" placeholder="Ex: Técnica de Sangue, Sombra..." /></div>
      ` : `
        <div class="field" style="margin-bottom:6px;"><input type="text" placeholder="Buscar técnica do livro (ex: Ilimitado, Sombras, Fantoches...)" value="${esc(wizState.techSearch || '')}" oninput="wizSetTechSearch(this.value)" /></div>
        <div id="wizTechList" class="wiz-tech-list">${buildWizTechListHtml()}</div>
        ${selDef ? `
          <div style="margin-top:8px; padding-top:8px; border-top:1px solid var(--border);">
            <div class="small-text" style="margin-bottom:6px;"><b>Selecionada: ${esc(selDef.name)}</b> — ${esc((selDef.desc || '').slice(0, 180))}${(selDef.desc || '').length > 180 ? '…' : ''} (${(selDef.skills || []).length} habilidades)</div>
            <div style="display:flex; flex-wrap:wrap; gap:5px;">
              <button class="small ${wizState.techImportMode === 'base' ? 'primary' : ''}" onclick="wizSetTechImportMode('base')">Só Base (Nív. 0)</button>
              <button class="small ${wizState.techImportMode === 'upto' ? 'primary' : ''}" onclick="wizSetTechImportMode('upto')">Até Nível ${lv}</button>
              <button class="small ${wizState.techImportMode === 'all' ? 'gold' : ''}" onclick="wizSetTechImportMode('all')">Todas + Invocações</button>
            </div>
          </div>
        ` : `<div class="small-text" style="margin-top:6px;">Clique em uma técnica acima para importar automaticamente.</div>`}
      `}
    </div>
  `;
}

function renderWizBaseAttrsBox() {
  const spent = getWizPointBuySpent();
  const ptsLeft = POINT_BUY_BUDGET - spent;
  const cells = ATTRS.map(a => {
    const val = wizState.attrs[a.key];
    if (wizState.method === 'pointbuy') {
      const cost = POINT_BUY_COST[clamp(Math.round(+val || 10), 8, 15)] ?? 0;
      const nextVal = val + 1;
      const nextDiff = nextVal <= 15 ? ((POINT_BUY_COST[nextVal] ?? 99) - cost) : 99;
      const canInc = val < 15 && nextDiff <= ptsLeft;
      const canDec = val > 8;
      return `
        <div class="pb-card">
          <div class="small-text" style="font-weight:800;">${a.name.toUpperCase()}</div>
          <div class="pb-stepper">
            <button class="small" ${canDec ? '' : 'disabled'} onclick="stepWizBaseAttr('${a.key}', -1)">-</button>
            <input type="number" min="8" max="15" value="${val}" onchange="setWizBaseAttr('${a.key}', this.value)" />
            <button class="small cyan" ${canInc ? '' : 'disabled'} onclick="stepWizBaseAttr('${a.key}', 1)">+</button>
          </div>
          <div class="small-text">${cost > 0 ? `Custo: <b>${cost}</b> pts` : cost < 0 ? `Reembolsa: <b>+${Math.abs(cost)}</b>` : 'Custo: <b>0</b> pts'} ${val >= 15 ? '<span class="pill gold" style="padding:0 5px; font-size:0.62rem;">MÁX 15</span>' : ''}</div>
        </div>
      `;
    }
    if (wizState.method === 'fixed') {
      return `
        <div class="pb-card">
          <div class="small-text" style="font-weight:800;">${a.name.toUpperCase()}</div>
          <select onchange="assignWizFixedAttr('${a.key}', this.value)" style="text-align:center; font-weight:800;">
            ${FIXED_ARRAY.map(v => `<option value="${v}" ${val === v ? 'selected' : ''}>${v} (${fmtSign(calcMod(v))})</option>`).join('')}
          </select>
          <div class="small-text">Troca automática</div>
        </div>
      `;
    }
    return `
      <div class="pb-card">
        <div class="small-text" style="font-weight:800;">${a.name.toUpperCase()}</div>
        <input type="number" min="3" max="20" value="${val}" style="text-align:center; font-weight:800;" onchange="setWizBaseAttr('${a.key}', this.value)" />
        <div class="small-text">Mod: <b>${fmtSign(calcMod(val))}</b></div>
      </div>
    `;
  }).join('');

  return `
    <div class="item-box" style="margin-bottom:12px;">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
        <strong>Atributos Base (Nível 1)</strong>
        <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
          ${wizState.method === 'pointbuy' ? `<span class="pill ${ptsLeft === 0 ? 'green' : ptsLeft > 0 ? 'cyan' : 'red'}">Pontos Restantes: ${ptsLeft} / ${POINT_BUY_BUDGET} (Máx. 15/atrib.)</span>` : ''}
          ${wizState.method === 'roll' ? `<button class="small cyan" onclick="roll4d6DropLowest()">🎲 Rolar 4d6 (descarta menor)</button>` : ''}
        </div>
      </div>
      <div class="grid-3" style="gap:8px;">${cells}</div>
      ${wizState.method === 'pointbuy' ? `<div class="small-text" style="margin-top:8px;">Tabela oficial (LB p. 24): <b>8</b> (+2) • <b>9</b> (+1) • <b>10</b> (0) • <b>11</b> (-2) • <b>12</b> (-3) • <b>13</b> (-4) • <b>14</b> (-5) • <b>15</b> (-7). Bônus de Origem e Pontos de Nível somam depois!</div>` : ''}
    </div>
  `;
}

function setWizSkillAttr(attr) {
  wizState.skillExtraSourceAttr = attr === 'sab' ? 'sab' : 'int';
  const plan = getWizSkillPlan(wizState);
  if (wizState.pickedFreeSkills.length > plan.totalFree) wizState.pickedFreeSkills = wizState.pickedFreeSkills.slice(0, plan.totalFree);
  renderWizard();
}
function setWizRestrictedSkill(sk) {
  wizState.pickedRestrictedSkill = sk;
  wizState.pickedFreeSkills = (wizState.pickedFreeSkills || []).filter(x => x !== sk);
  renderWizard();
}
function toggleWizFreeSkill(sk) {
  const plan = getWizSkillPlan(wizState);
  if (plan.fixed.includes(sk) || sk === wizState.pickedRestrictedSkill || plan.blocked.includes(sk)) return;
  wizState.pickedFreeSkills = Array.isArray(wizState.pickedFreeSkills) ? wizState.pickedFreeSkills : [];
  const pos = wizState.pickedFreeSkills.indexOf(sk);
  if (pos >= 0) wizState.pickedFreeSkills.splice(pos, 1);
  else if (wizState.pickedFreeSkills.length < plan.totalFree) wizState.pickedFreeSkills.push(sk);
  renderWizard();
}
function setWizClanMode(mode) {
  wizState.pickedClanMode = mode === 'one' ? 'one' : 'two';
  wizState.pickedClanSkills = (wizState.pickedClanSkills || []).slice(0, wizState.pickedClanMode === 'one' ? 1 : 2);
  renderWizard();
}
function toggleWizClanSkill(sk) {
  const maxC = wizState.pickedClanMode === 'one' ? 1 : 2;
  wizState.pickedClanSkills = Array.isArray(wizState.pickedClanSkills) ? wizState.pickedClanSkills : [];
  const pos = wizState.pickedClanSkills.indexOf(sk);
  if (pos >= 0) wizState.pickedClanSkills.splice(pos, 1);
  else if (wizState.pickedClanSkills.length < maxC) wizState.pickedClanSkills.push(sk);
  renderWizard();
}
function renderWizSkillsStep(ws, isPlus) {
  const plan = getWizSkillPlan(ws);
  const pickedFree = (ws.pickedFreeSkills || []).filter(sk => !plan.fixed.includes(sk) && sk !== ws.pickedRestrictedSkill && !plan.blocked.includes(sk));
  const intMod = Math.max(0, calcMod(plan.totAttrs.int || 10));
  const sabMod = Math.max(0, calcMod(plan.totAttrs.sab || 10));
  const stepBar = isPlus
    ? `<div class="wiz-step-bar">
        <span class="wiz-step done" style="cursor:pointer;" onclick="setWizStep(1);">1. Nível &amp; Pontos ✓</span>
        <span class="wiz-step done" style="cursor:pointer;" onclick="setWizStep(2);">2. Espec. &amp; Técnica ✓</span>
        <span class="wiz-step active">3. Perícias Iniciais</span>
      </div>`
    : `<div class="wiz-step-bar">
        <span class="wiz-step done" style="cursor:pointer;" onclick="setWizStep(1);">1. Dados &amp; Atributos ✓</span>
        <span class="wiz-step active">2. Perícias Iniciais</span>
      </div>`;
  const restrictedHtml = plan.restricted ? `
    <div class="item-box" style="margin-bottom:10px;">
      <div class="small-text" style="font-weight:800; margin-bottom:6px;">Escolha Obrigatória da Especialização (1 opção):</div>
      <div class="btn-pair">
        ${plan.restricted.map(sk => `<button type="button" class="small ${ws.pickedRestrictedSkill === sk ? 'primary' : ''}" onclick="setWizRestrictedSkill('${escAttr(sk)}')">${ws.pickedRestrictedSkill === sk ? '✓ ' : ''}${esc(sk)}</button>`).join('')}
      </div>
    </div>` : '';
  const clanHtml = plan.clanPool.length ? `
    <div class="item-box" style="margin-bottom:10px; border-color:rgba(245,158,11,0.4);">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:6px;">
        <strong class="small-text">Bônus de Clã (${esc(ws.clan)})</strong>
        <div class="btn-pair">
          <button type="button" class="small ${ws.pickedClanMode !== 'one' ? 'gold' : ''}" onclick="setWizClanMode('two')">2 Maestrias</button>
          <button type="button" class="small ${ws.pickedClanMode === 'one' ? 'gold' : ''}" onclick="setWizClanMode('one')">1 Especialista</button>
        </div>
      </div>
      <div class="skill-chip-grid">
        ${plan.clanPool.map(sk => {
          const on = (ws.pickedClanSkills || []).includes(sk);
          return `<button type="button" class="skill-chip ${on ? 'selected' : ''}" onclick="toggleWizClanSkill('${escAttr(sk)}')"><span class="sc-badge ${on ? 'maestria' : 'none'}">${on ? '✓' : '—'}</span><span class="sc-name">${esc(sk)}</span></button>`;
        }).join('')}
      </div>
    </div>` : '';
  const freePool = SKILLS_DEF.filter(sd => !plan.fixed.includes(sd.name) && sd.name !== ws.pickedRestrictedSkill && !plan.blocked.includes(sd.name));
  const rem = Math.max(0, plan.totalFree - pickedFree.length);
  return `
    ${stepBar}
    <div class="item-box" style="margin-bottom:10px;">
      <div class="small-text" style="font-weight:800; margin-bottom:6px;">Perícias Fixas de ${esc(ws.spec)} (já incluídas):</div>
      <div style="display:flex; flex-wrap:wrap; gap:5px;">
        ${plan.fixed.map(sk => `<span class="pill green">✓ ${esc(sk)}</span>`).join('')}
      </div>
    </div>
    ${restrictedHtml}
    <div class="item-box" style="margin-bottom:10px;">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
        <div>
          <strong class="small-text">Perícias Livres (${plan.specFree} da espec. + ${plan.attrBonus} de ${plan.srcAttr.toUpperCase()})</strong>
          <span class="pill ${rem === 0 ? 'green' : 'gold'}" style="margin-left:6px;">${pickedFree.length} / ${plan.totalFree}</span>
        </div>
        <div class="btn-pair">
          <span class="small-text">Atrib. extra (p. 305):</span>
          <button type="button" class="small ${plan.srcAttr === 'int' ? 'cyan' : ''}" onclick="setWizSkillAttr('int')">INT (+${intMod})</button>
          <button type="button" class="small ${plan.srcAttr === 'sab' ? 'cyan' : ''}" onclick="setWizSkillAttr('sab')">SAB (+${sabMod})</button>
        </div>
      </div>
      ${plan.blocked.length ? `<div class="small-text" style="color:var(--text-gold); margin-bottom:6px;">Restringido não recebe Maestria em: ${esc(plan.blocked.join(', '))}.</div>` : ''}
      <div class="skill-chip-grid">
        ${freePool.map(sd => {
          const on = pickedFree.includes(sd.name);
          return `<button type="button" class="skill-chip ${on ? 'selected' : ''}" onclick="toggleWizFreeSkill('${escAttr(sd.name)}')">
            <span class="sc-badge ${on ? 'maestria' : 'none'}">${on ? 'T' : '—'}</span>
            <span class="sc-name">${esc(sd.name)}</span>
            <span class="small-text">${sd.attr.toUpperCase()}</span>
          </button>`;
        }).join('')}
      </div>
    </div>
    ${clanHtml}
    <div class="overlay-footer">
      <button onclick="setWizStep(${isPlus ? 2 : 1})">← Voltar</button>
      <button class="gold" onclick="finishWizard(true)">⏳ Escolher depois e Criar</button>
      <button class="primary" onclick="finishWizard(false)">Criar Ficha ${isPlus ? `Nível ${ws.level}` : 'Nível 1'} ✓</button>
    </div>
  `;
}

function setWizStep(step) {
  wizState.step = step;
  renderWizard(true);
  if (step === 2 && wizState.mode === 'lvplus' && typeof maybeShowTutorial === 'function') {
    maybeShowTutorial('wiz_lvplus_step2');
  }
}
function renderWizard(scrollToTop = false) {
  const isPlus = wizState.mode === 'lvplus';
  const lvBudget = getWizLevelAttrBudget();
  const lvSpent = getWizLevelAttrSpent();
  const lvLeft = lvBudget - lvSpent;

  const modeTabsHtml = `
    <div class="wiz-mode-tabs">
      <button class="${!isPlus ? 'primary' : ''}" onclick="setWizMode('lv1')">+ Nova Ficha (Nível 1)</button>
      <button class="${isPlus ? 'gold' : ''}" onclick="setWizMode('lvplus')">⚡ Fichas Nível+ (Nív. 2–20)</button>
    </div>
  `;

  let bodyHtml = '';
  if (!isPlus && wizState.step === 2) {
    bodyHtml = `${modeTabsHtml}${renderWizSkillsStep(wizState, false)}`;
  } else if (!isPlus) {
    // Level 1 creation — Step 1
    bodyHtml = `
      ${modeTabsHtml}
      <div class="wiz-step-bar">
        <span class="wiz-step active">1. Dados, Atributos &amp; Técnica</span>
        <span class="wiz-step" style="cursor:pointer;" onclick="setWizStep(2);">2. Perícias Iniciais</span>
      </div>
      <div class="grid-2" style="margin-bottom:12px;">
        <div class="field"><label>Nome do Personagem</label><input type="text" value="${esc(wizState.name)}" oninput="wizState.name=this.value" /></div>
        <div class="field"><label>Método de Atributos</label>
          <select onchange="setWizMethod(this.value)">
            <option value="pointbuy" ${wizState.method === 'pointbuy' ? 'selected' : ''}>Compra por Pontos (17 pts — máx. 15)</option>
            <option value="fixed" ${wizState.method === 'fixed' ? 'selected' : ''}>Valores Fixos (15,14,13,12,10,8)</option>
            <option value="roll" ${wizState.method === 'roll' ? 'selected' : ''}>Rolagem (4d6 descarta menor)</option>
          </select>
        </div>
      </div>
      ${renderWizBaseAttrsBox()}
      <div class="grid-2" style="margin-bottom:12px;">
        <div class="field"><label>Origem</label><select onchange="setWizOrigin(this.value)">${Object.keys(ORIGINS).map(o => `<option ${wizState.origin === o ? 'selected' : ''}>${o}</option>`).join('')}</select></div>
        <div class="field"><label>Especialização</label><select onchange="wizState.spec=this.value; wizState.pickedRestrictedSkill=''; wizState.pickedFreeSkills=[]; renderWizard();">${Object.keys(SPECS).map(s => `<option ${wizState.spec === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
      </div>
      ${renderWizTechniqueBox()}
      <div class="item-box" style="margin-bottom:12px;">
        <div class="small-text" style="font-weight:800; margin-bottom:6px;">Bônus da Origem (${esc(wizState.origin)})</div>
        <div class="grid-3">${renderWizOriginBonusFields()}</div>
      </div>
      <div class="overlay-footer">
        <button onclick="closeOverlay()">Cancelar</button>
        <button onclick="finishWizard(true)">Criar direto (perícias depois)</button>
        <button class="primary" onclick="setWizStep(2)">Próximo: Perícias Iniciais →</button>
      </div>
    `;
  } else if (wizState.step === 1) {
    // Fichas Nível+ STEP 1: Level & Attribute Points Distribution
    const milestones = [4, 8, 12, 16, 20];
    const lvDistCards = ATTRS.map(a => {
      const base = wizState.attrs[a.key];
      const { bonus, cap } = getWizOriginBonusAndCap(a.key);
      const lvUp = parseInt(wizState.levelAttrUps?.[a.key] || 0, 10) || 0;
      const tot = base + bonus + lvUp;
      const canInc = lvLeft > 0 && tot < cap;
      const canDec = lvUp > 0;
      return `
        <div class="pb-card ${lvUp > 0 ? 'lv-boosted' : ''}">
          <div class="small-text" style="font-weight:800;">${a.name.toUpperCase()}</div>
          <div class="num" style="font-size:1.35rem; font-weight:900; color:var(--text);">${tot} <span style="color:var(--text-cyan); font-size:0.95rem;">(${fmtSign(calcMod(tot))})</span></div>
          <div class="small-text">Base ${base} ${bonus ? `+ Orig. +${bonus}` : ''} ${lvUp ? `+ Nív. +${lvUp}` : ''} • Lim. ${cap}</div>
          <div class="pb-stepper">
            <button class="small" ${canDec ? '' : 'disabled'} onclick="stepWizLevelAttr('${a.key}', -1)">-</button>
            <span class="pill ${lvUp > 0 ? 'gold' : ''}" style="min-width:44px; justify-content:center;">+${lvUp}</span>
            <button class="small gold" ${canInc ? '' : 'disabled'} onclick="stepWizLevelAttr('${a.key}', 1)">+</button>
          </div>
        </div>
      `;
    }).join('');

    bodyHtml = `
      ${modeTabsHtml}
      <div class="wiz-step-bar">
        <span class="wiz-step active">1. Nível &amp; Pontos</span>
        <span class="wiz-step">2. Espec. &amp; Técnica</span>
        <span class="wiz-step">3. Perícias Iniciais</span>
      </div>
      <div class="item-box" style="margin-bottom:12px;">
        <div class="grid-2" style="align-items:end; gap:12px;">
          <div>
            <div class="small-text" style="font-weight:800; margin-bottom:5px;">Nível Inicial da Ficha (2 a 20)</div>
            <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
              <button class="small" onclick="setWizLevel(${wizState.level - 1})">-</button>
              <input type="number" min="2" max="20" style="width:68px; text-align:center; font-weight:900;" value="${wizState.level}" onchange="setWizLevel(this.value)" />
              <button class="small gold" onclick="setWizLevel(${wizState.level + 1})">+</button>
              ${[4, 5, 8, 10, 12, 15, 16, 20].map(lv => `<button class="small ${wizState.level === lv ? 'gold' : ''}" onclick="setWizLevel(${lv})">${lv}</button>`).join('')}
            </div>
          </div>
          <div class="field"><label>Método dos Atributos Base (Nív. 1)</label>
            <select onchange="setWizMethod(this.value)">
              <option value="pointbuy" ${wizState.method === 'pointbuy' ? 'selected' : ''}>Compra por Pontos (17 pts — máx. 15)</option>
              <option value="fixed" ${wizState.method === 'fixed' ? 'selected' : ''}>Valores Fixos (15,14,13,12,10,8)</option>
              <option value="roll" ${wizState.method === 'roll' ? 'selected' : ''}>Rolagem (4d6 descarta menor)</option>
            </select>
          </div>
        </div>
      </div>

      ${renderWizBaseAttrsBox()}

      <div class="item-box" style="margin-bottom:12px;">
        <div class="grid-3" style="margin-bottom:8px;">
          <div class="field"><label>Origem</label><select onchange="setWizOrigin(this.value)">${Object.keys(ORIGINS).map(o => `<option ${wizState.origin === o ? 'selected' : ''}>${o}</option>`).join('')}</select></div>
          <div class="small-text" style="grid-column:span 2; align-self:end;">Escolha a origem antes de distribuir os pontos de nível para calcular o total final e os limites naturais corretos.</div>
        </div>
        <div class="grid-3">${renderWizOriginBonusFields()}</div>
      </div>

      <div class="item-box" style="margin-bottom:12px; border-color:var(--gold);">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
          <strong>⚡ Distribuição de Pontos de Atributo por Nível (Nív. ${wizState.level})</strong>
          <span class="pill ${lvLeft === 0 ? 'green' : 'gold'}">Restantes: ${lvLeft} / ${lvBudget}</span>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:5px; margin-bottom:10px;">
          ${milestones.map(m => `<span class="pill ${wizState.level >= m ? 'gold' : ''}">Nív ${m}: +2 pts ${wizState.level >= m ? '✓' : ''}</span>`).join('')}
        </div>
        ${lvBudget === 0
          ? `<div class="muted" style="margin-bottom:8px;">No nível ${wizState.level}, o personagem ainda não atingiu o primeiro marco (+2 pontos no nível 4). Você já pode avançar para a próxima etapa!</div>`
          : `<div class="grid-3" style="gap:8px;">${lvDistCards}</div>`
        }
      </div>

      <div class="overlay-footer">
        <button onclick="closeOverlay()">Cancelar</button>
        <button class="gold" onclick="setWizStep(2);">Próximo: Especialização &amp; Técnica →</button>
      </div>
    `;
  } else if (wizState.step === 2) {
    // Fichas Nível+ STEP 2: Identity, Spec, Technique & Live Preview Summary
    const previewChar = buildCharacterFromWizard(false);
    const previewCalc = computeSheet(previewChar);
    const expectedHabCount = Math.max(0, wizState.level - 1) + (wizState.origin === 'Inato' ? 1 : 0);
    bodyHtml = `
      ${modeTabsHtml}
      <div class="wiz-step-bar">
        <span class="wiz-step done" style="cursor:pointer;" onclick="setWizStep(1);">1. Nível &amp; Pontos ✓</span>
        <span class="wiz-step active">2. Espec. &amp; Técnica</span>
        <span class="wiz-step" style="cursor:pointer;" onclick="setWizStep(3);">3. Perícias Iniciais</span>
      </div>
      <div class="grid-3" style="margin-bottom:12px;">
        <div class="field"><label>Nome do Personagem</label><input type="text" value="${esc(wizState.name)}" oninput="wizState.name=this.value" /></div>
        <div class="field"><label>Grau (sugerido: ${esc(getSuggestedGrade(wizState.level))})</label>
          <select onchange="wizState.gradeOverride=this.value; renderWizard();">
            ${['4º Grau', '3º Grau', '2º Grau', '1º Grau', 'Grau Especial'].map(g => `<option ${previewChar.grade === g ? 'selected' : ''}>${g}</option>`).join('')}
          </select>
        </div>
        <div class="field"><label>Especialização Principal</label><select onchange="wizState.spec=this.value; wizState.pickedRestrictedSkill=''; wizState.pickedFreeSkills=[]; renderWizard();">${Object.keys(SPECS).map(s => `<option ${wizState.spec === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
      </div>
      ${renderWizTechniqueBox()}

      <div class="item-box" style="margin-bottom:12px;">
        <div class="small-text" style="font-weight:800; margin-bottom:8px;">PREVIEW AUTOMÁTICO — ${esc(wizState.origin)} • ${esc(wizState.spec)} Nível ${wizState.level}</div>
        <div class="domain-stats-grid">
          <div class="domain-stat-box"><div class="dv crimson">${previewCalc.pvMax}</div><div class="dl">PV Máx.</div></div>
          <div class="domain-stat-box"><div class="dv cyan">${previewCalc.peMax}</div><div class="dl">${previewCalc.isRestringido ? 'Vigor' : 'PE'} Máx.</div></div>
          <div class="domain-stat-box"><div class="dv">${previewCalc.ca.total}</div><div class="dl">CA Base</div></div>
          <div class="domain-stat-box"><div class="dv gold">+${previewCalc.maestria}</div><div class="dl">Maestria</div></div>
          <div class="domain-stat-box"><div class="dv cyan">${previewCalc.isRestringido ? '0' : previewCalc.aptPointsBudget}</div><div class="dl">Pts Aptidão</div></div>
          <div class="domain-stat-box"><div class="dv">${expectedHabCount}</div><div class="dl">Hab./Talentos Ref.</div></div>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:8px;">
          ${ATTRS.map(a => `<span class="pill"><b>${a.short}:</b> ${previewCalc.attrs[a.key].total} (${fmtSign(previewCalc.attrs[a.key].mod)})</span>`).join('')}
        </div>
        <div class="small-text" style="margin-top:8px;">Ao criar, o <b>Assistente de Reivindicações</b> abrirá automaticamente para você escolher Habilidades, Talentos, Aptidões e marcos dos níveis 2–${wizState.level} (ou deixar pendente para depois).</div>
      </div>

      <div class="overlay-footer">
        <button onclick="setWizStep(1);">← Voltar aos Atributos</button>
        <button class="gold" onclick="setWizStep(3);">Próximo: Perícias Iniciais →</button>
      </div>
    `;
  } else {
    bodyHtml = `${modeTabsHtml}${renderWizSkillsStep(wizState, true)}`;
  }

  openOverlay(`
    <div class="overlay-view">
      <div class="overlay-header">
        <h2>${isPlus ? '⚡ Criar Ficha Nível+ (Acima do Nível 1)' : 'Criar Nova Ficha — Livro Básico v2.0'}</h2>
        <button class="small" onclick="closeOverlay()">Voltar ✕</button>
      </div>
      <div class="overlay-body">${bodyHtml}</div>
    </div>
  `, { scrollTop: !!scrollToTop });
}

function finishWizard(deferSkills = false) {
  wizState.deferSkills = !!deferSkills;
  const ch = buildCharacterFromWizard(true);
  if (wizardTargetFolderId) ch.folderId = wizardTargetFolderId;
  wizardTargetFolderId = null;
  const normCh = normalizeCharacter(ch);
  characters.push(normCh);
  currentId = normCh.id;
  viewMode = 'sheet';
  activePage = 'combate';
  const spentLevelAttrs = ATTRS.reduce((a, x) => a + Math.max(0, parseInt(normCh.levelAttrUps?.[x.key] || 0, 10)), 0);
  renderApp({ preserveScroll: false, skipFeatureTutorials: true });
  window.scrollTo(0, 0);
  showNoticeToast('Ficha criada!', `${normCh.name} (Nível ${normCh.level}) pronta para jogar.`, 'success');
  if (normCh.level >= 2 && typeof computeLevelUpGrants === 'function') {
    const grants = computeLevelUpGrants(normCh, 1, normCh.level, { [normCh.spec]: normCh.level - 1 }, { spentLevelAttrs });
    if (grants.length) {
      openLevelUpWizard(grants, { isWizard: true, fromLv: 1, toLv: normCh.level });
      return;
    }
  }
  if (typeof maybeShowTutorial === 'function') maybeShowTutorial('sheet_first_created');
}

// ---------------- MUTATIONS ----------------
function setField(k, v) { currentChar()[k] = v; renderApp(); }
function setFieldLive(k, v) {
  currentChar()[k] = v;
  saveCharacters();
  if (k === 'name') {
    const sel = document.getElementById('charSelect');
    const opt = sel?.querySelector(`option[value="${currentId}"]`);
    if (opt) opt.textContent = `${v} (Nív ${currentChar().level} • ${formatSpecLabel(currentChar())})`;
  }
}
function setBaseAttr(k, v) { const c = currentChar(); mutateCharWithResourceSync(c, () => { c.baseAttrs[k] = Math.max(1, v || 10); }, true); }
function setLevelAttrUp(k, v) { const c = currentChar(); mutateCharWithResourceSync(c, () => { c.levelAttrUps[k] = Math.max(0, v || 0); }, true); }
function setManualAttr(k, v) { const c = currentChar(); mutateCharWithResourceSync(c, () => { c.manualAttrBonus[k] = v || 0; }, true); }
function spendCharPE(c, cost) {
  const amt = Math.max(0, parseInt(cost || 0, 10) || 0);
  const temp = Math.max(0, parseInt(c.peTemp || 0, 10) || 0);
  const cur = Math.max(0, parseInt(c.peCur || 0, 10) || 0);
  const deficit = (temp + cur) < amt;
  const fromTemp = Math.min(temp, amt);
  const rem = amt - fromTemp;
  c.peTemp = temp - fromTemp;
  c.peCur = Math.max(0, cur - rem);
  return { paid: amt, fromTemp, fromCur: Math.min(cur, rem), deficit, remaining: c.peCur, remainingTemp: c.peTemp };
}
function modRes(field, delta) {
  const c = currentChar();
  const calc = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c));
  if (field === 'peCur' && delta < 0) {
    spendCharPE(c, Math.abs(delta));
    renderApp();
    return;
  }
  if (field === 'pvCur' && delta < 0) {
    let dmg = Math.abs(delta);
    const temp = Math.max(0, parseInt(c.pvTemp || 0, 10) || 0);
    if (temp > 0) {
      const abs = Math.min(temp, dmg);
      c.pvTemp = temp - abs;
      dmg -= abs;
    }
    if (dmg <= 0) {
      renderApp();
      return;
    }
    delta = -dmg;
  }
  if (field === 'integridadeCur' && delta < 0) {
    let dmg = Math.abs(delta);
    const temp = Math.max(0, parseInt(c.integridadeTemp || 0, 10) || 0);
    if (temp > 0) {
      const abs = Math.min(temp, dmg);
      c.integridadeTemp = temp - abs;
      dmg -= abs;
    }
    if (dmg > 0) c.integridadeCur = Math.max(0, (c.integridadeCur ?? calc.integridadeMax) - dmg);
    syncNucleusSharedState(c, false);
    renderApp();
    return;
  }
  c[field] = (c[field] || 0) + delta;
  if (field === 'integridadeCur') {
    c.integridadeCur = clamp(c.integridadeCur, 0, calc.integridadeMax);
    if (c.integridadeCur > 10 && c.soulCriticalEffect !== 'none') c.soulCriticalEffect = 'none';
    syncNucleusSharedState(c, false);
  }
  if (field === 'pvCur' && c.origin === 'Corpo Amaldiçoado Mutante' && c.nucleusGroup?.role === 'secondary') {
    if (c.pvCur <= 0) {
      const negOver = Math.abs(c.pvCur);
      const halfMax = Math.floor((calc.pvMax || 1) / 2);
      if (negOver > halfMax) {
        c.nucleusGroup.status = 'destroyed';
        showNoticeToast('Núcleo em risco de destruição!', `Dano excedente (${negOver}) superou ½ PV Máx (${halfMax}). Núcleos Reforçados evita destruição 1×/missão.`, 'error');
      } else if (c.nucleusGroup.status !== 'destroyed') {
        c.nucleusGroup.status = 'disabled';
        showNoticeToast('Núcleo Desativado (0 PV)', `${c.nucleusGroup.label || c.name} foi desativado automaticamente. Alterne para outro núcleo!`, 'error');
      }
      c.pvCur = 0;
    } else if (c.nucleusGroup.status === 'disabled') {
      c.nucleusGroup.status = 'active';
    }
  }
  renderApp();
}
function fullRes(field, maxV) {
  const c = currentChar();
  c[field] = maxV;
  if (field === 'integridadeCur') { c.soulCriticalEffect = 'none'; syncNucleusSharedState(c, false); }
  if (field === 'pvCur' && c.nucleusGroup?.status === 'disabled') c.nucleusGroup.status = 'active';
  renderApp();
}
function changeOrigin(o) {
  const c = currentChar(); c.origin = o;
  // Informative only: do NOT force-overwrite user's specialization!
  renderApp();
}
function applyLevelChangeWithDelta(mutatorFn, toastTitle = '', openWizardOnGain = false) {
  const c = currentChar();
  const oldCalc = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c));
  const oldLv = oldCalc.level;
  const oldSpecs = { ...(oldCalc.specLevels || {}) };
  mutatorFn(c);
  const newCalc = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c));
  const dPV = newCalc.pvMax - oldCalc.pvMax;
  const dPE = newCalc.peMax - oldCalc.peMax;
  if (dPV > 0) c.pvCur = (c.pvCur ?? oldCalc.pvMax) + dPV;
  if (dPE > 0) c.peCur = (c.peCur ?? oldCalc.peMax) + dPE;
  c.pvCur = clamp(c.pvCur ?? newCalc.pvMax, 0, newCalc.pvMax);
  c.peCur = clamp(c.peCur ?? newCalc.peMax, 0, newCalc.peMax);
  c.level = newCalc.level;
  if (newCalc.level < oldLv && Array.isArray(c.pendingLevelClaims)) {
    c.pendingLevelClaims = c.pendingLevelClaims.filter(cl => (parseInt(cl.level || 1, 10)) <= newCalc.level);
  }
  renderApp();
  if (toastTitle && (dPV !== 0 || dPE !== 0)) {
    const unit = newCalc.isRestringido ? 'Vigor' : 'PE';
    showNoticeToast(toastTitle, `Nível ${newCalc.level} • PV ${fmtSign(dPV)} (${newCalc.pvMax}) • ${unit} ${fmtSign(dPE)} (${newCalc.peMax}).`, 'success');
  }
  if (openWizardOnGain && newCalc.level > oldLv && typeof computeLevelUpGrants === 'function') {
    const specGains = {};
    Object.entries(newCalc.specLevels || {}).forEach(([sp, lv]) => {
      const diff = lv - (oldSpecs[sp] || 0);
      if (diff > 0) specGains[sp] = diff;
    });
    const grants = computeLevelUpGrants(c, oldLv, newCalc.level, specGains, { oldSpecs });
    if (grants.length) openLevelUpWizard(grants, { fromLv: oldLv, toLv: newCalc.level });
  }
}
function changeSpec(s) {
  applyLevelChangeWithDelta((c) => {
    c.spec = s;
    if (Array.isArray(c.multiclass) && c.multiclass.length) {
      const dupIdx = c.multiclass.findIndex(m => m.spec === s);
      if (dupIdx >= 0) {
        c.primarySpecLevel = Math.max(1, parseInt(c.primarySpecLevel || 1, 10)) + Math.max(1, parseInt(c.multiclass[dupIdx].level || 1, 10));
        c.multiclass.splice(dupIdx, 1);
        if (!c.multiclass.length) {
          c.level = c.primarySpecLevel;
          c.primarySpecLevel = null;
        }
      }
    }
    if (!SPECS[s]?.cdAttrs?.includes(c.specCDAttr)) {
      c.specCDAttr = SPECS[s].cdAttrs[0];
    }
  }, `Especialização: ${s}`, false);
}
function setTotalOrPrimaryLevel(newLv) {
  const v = clamp(parseInt(newLv || 1, 10) || 1, 1, 20);
  applyLevelChangeWithDelta((c) => {
    if (Array.isArray(c.multiclass) && c.multiclass.length > 0) {
      const secSum = c.multiclass.reduce((a, m) => a + Math.max(1, parseInt(m.level || 1, 10)), 0);
      c.primarySpecLevel = Math.max(1, v - secSum);
      c.level = c.primarySpecLevel + secSum;
    } else {
      c.level = v;
    }
  }, 'Nível atualizado!', true);
}
function setPrimarySpecLevel(v) {
  applyLevelChangeWithDelta((c) => {
    const secSum = (c.multiclass || []).reduce((a, m) => a + Math.max(1, parseInt(m.level || 1, 10)), 0);
    const maxPrim = Math.max(1, 20 - secSum);
    c.primarySpecLevel = clamp(parseInt(v || 1, 10) || 1, 1, maxPrim);
    c.level = c.primarySpecLevel + secSum;
  }, `Nível atualizado (${currentChar().spec})`, true);
}
function adjustSpecLevel(spName, delta) {
  const curC = currentChar();
  if (curC && Array.isArray(curC.multiclass) && curC.multiclass.length > 0 && delta > 0) {
    const prim0 = Math.max(1, parseInt(curC.primarySpecLevel || curC.level || 1, 10));
    const sec0 = curC.multiclass.reduce((a, m) => a + Math.max(1, parseInt(m.level || 1, 10)), 0);
    if (prim0 + sec0 >= 20) {
      showNoticeToast('Nível máximo (20)', 'A soma das especializações não pode ultrapassar o nível 20.', 'info');
      return;
    }
  }
  applyLevelChangeWithDelta((c) => {
    const hasMulti = Array.isArray(c.multiclass) && c.multiclass.length > 0;
    if (!hasMulti && spName === c.spec) {
      c.level = clamp((parseInt(c.level || 1, 10)) + delta, 1, 20);
      return;
    }
    if (!c.primarySpecLevel) c.primarySpecLevel = Math.max(1, parseInt(c.level || 1, 10));
    const secCur = (c.multiclass || []).reduce((a, m) => a + Math.max(1, parseInt(m.level || 1, 10)), 0);
    const effDelta = delta > 0 ? Math.min(delta, Math.max(0, 20 - (c.primarySpecLevel + secCur))) : delta;
    if (spName === c.spec) {
      c.primarySpecLevel = Math.max(1, c.primarySpecLevel + effDelta);
    } else {
      const m = (c.multiclass || []).find(x => x.spec === spName);
      if (m) m.level = Math.max(1, (parseInt(m.level || 1, 10)) + effDelta);
    }
    const secSum = (c.multiclass || []).reduce((a, m) => a + Math.max(1, parseInt(m.level || 1, 10)), 0);
    c.level = Math.min(20, c.primarySpecLevel + secSum);
  }, `${spName} ${delta >= 0 ? '+1' : '-1'} nível`, delta > 0);
}
function setCombatStyleSlot(idx, val) {
  const c = currentChar();
  const oc = c.originChoices;
  oc.combatStyles = Array.isArray(oc.combatStyles) ? [...oc.combatStyles] : (oc.combatStyle ? [oc.combatStyle] : []);
  while (oc.combatStyles.length <= idx) oc.combatStyles.push('');
  oc.combatStyles[idx] = val;
  if (idx === 0) oc.combatStyle = val || '';
  renderApp();
}
function addExtraCombatStyle() {
  const c = currentChar();
  const oc = c.originChoices;
  oc.combatStyles = Array.isArray(oc.combatStyles) ? [...oc.combatStyles] : (oc.combatStyle ? [oc.combatStyle] : []);
  oc.combatStyles.push('');
  renderApp();
}
function removeCombatStyleSlot(idx) {
  const c = currentChar();
  const oc = c.originChoices;
  if (!Array.isArray(oc.combatStyles) || oc.combatStyles.length <= 1) return;
  oc.combatStyles.splice(idx, 1);
  oc.combatStyle = oc.combatStyles[0] || '';
  renderApp();
}
function toggleFundamento(name) {
  const c = currentChar();
  const oc = c.originChoices;
  oc.fundamentos = Array.isArray(oc.fundamentos) ? [...oc.fundamentos] : [];
  const i = oc.fundamentos.indexOf(name);
  if (i >= 0) oc.fundamentos.splice(i, 1);
  else oc.fundamentos.push(name);
  renderApp();
}
function openMulticlassScreen() {
  const c = currentChar();
  const calc = computeSheetFull(c);
  const rows = Object.entries(SPECS).map(([spName, spDef]) => {
    const req = spDef.multiclassReq || {};
    let reqOk = true;
    let reqNote = req.text || '';
    if (req.restricted) {
      reqOk = false;
    } else if (Array.isArray(req.attrs)) {
      reqOk = req.attrs.some(k => (calc.attrs[k]?.total || 0) >= (req.min || 16));
    }
    const already = spName === c.spec || (c.multiclass || []).some(m => m.spec === spName);
    const peLabel = spDef.isVigor
      ? `Vigor +${spDef.peLv}/nív`
      : `PE +${spDef.peLv}/nív${spDef.addTechAttrToPE ? ' (+Mod Téc. 1×)' : ''}`;
    return `
      <div class="item-box" style="margin:0;">
        <div class="item-top">
          <div>
            <strong>${esc(spName)}</strong>
            <span class="pill">PV +${spDef.pvLv}+CON/nív • ${peLabel} • ${spDef.hitDie}</span>
            ${already ? '<span class="pill cyan">Já possui</span>' : ''}
            <span class="pill ${reqOk ? 'green' : 'gold'}">${reqOk ? `Req: ${esc(reqNote)} ✓` : `Req: ${esc(reqNote)} — livre p/ adicionar`}</span>
          </div>
          <button class="small primary" onclick="addMulticlass('${esc(spName)}')">${already ? '+1 Nível' : 'Adicionar'}</button>
        </div>
        <div class="small-text">Multiclasse (p. 53): recebe PV de nível subsequente (+${spDef.pvLv}+CON), ${peLabel}, Dado de Vida (${spDef.hitDie}) e habilidades base — sem novas maestrias de perícia/equipamento.</div>
      </div>
    `;
  }).join('');
  openOverlay(`
    <div class="overlay-view">
      <div class="overlay-header">
        <h2>Adicionar Multiclasse (Livro Básico v2.0, p. 53)</h2>
        <button class="small" onclick="closeOverlay()">Voltar ✕</button>
      </div>
      <div class="overlay-body">
        <p class="small-text" style="margin-top:0;">Os requerimentos oficiais aparecem claramente abaixo, mas <b>não bloqueiam</b> sua escolha — você pode adicionar qualquer especialização livremente (ex.: votos, eventos de campanha ou homebrew).</p>
        <div class="catalog-list-flow">${rows}</div>
      </div>
    </div>
  `);
}
function addMulticlass(spName) {
  const cur = currentChar();
  const hasMulti = Array.isArray(cur?.multiclass) && cur.multiclass.length > 0;
  const curTotal = hasMulti
    ? Math.max(1, parseInt(cur.primarySpecLevel || 1, 10)) + cur.multiclass.reduce((a, m) => a + Math.max(1, parseInt(m.level || 1, 10)), 0)
    : Math.max(1, parseInt(cur?.level || 1, 10));
  if (curTotal >= 20) {
    showNoticeToast('Nível máximo (20)', 'Reduza 1 nível de outra especialização antes de adicionar multiclasse.', 'info');
    return;
  }
  closeOverlay();
  applyLevelChangeWithDelta((c) => {
    c.multiclass = Array.isArray(c.multiclass) ? c.multiclass : [];
    if (!c.primarySpecLevel) c.primarySpecLevel = Math.max(1, parseInt(c.level || 1, 10));
    if (spName === c.spec) {
      c.primarySpecLevel += 1;
    } else {
      const existing = c.multiclass.find(m => m.spec === spName);
      if (existing) existing.level = (parseInt(existing.level || 1, 10)) + 1;
      else c.multiclass.push({ spec: spName, level: 1 });
    }
    const secSum = c.multiclass.reduce((a, m) => a + Math.max(1, parseInt(m.level || 1, 10)), 0);
    c.level = Math.min(20, c.primarySpecLevel + secSum);
  }, `Multiclasse: ${spName}`, true);
}
function setMulticlassLevel(idx, v) {
  const c = currentChar();
  if (!c.multiclass || !c.multiclass[idx]) return;
  const spName = c.multiclass[idx].spec;
  applyLevelChangeWithDelta((ch) => {
    const prim = Math.max(1, parseInt(ch.primarySpecLevel || 1, 10));
    const otherSec = ch.multiclass.reduce((a, m, mi) => mi === idx ? a : a + Math.max(1, parseInt(m.level || 1, 10)), 0);
    const maxThis = Math.max(1, 20 - (prim + otherSec));
    ch.multiclass[idx].level = clamp(parseInt(v || 1, 10) || 1, 1, maxThis);
    const secSum = ch.multiclass.reduce((a, m) => a + Math.max(1, parseInt(m.level || 1, 10)), 0);
    ch.level = Math.min(20, prim + secSum);
  }, `Nível atualizado (${spName})`, true);
}
function removeMulticlass(idx) {
  const c = currentChar();
  if (!c.multiclass || !c.multiclass[idx]) return;
  applyLevelChangeWithDelta((ch) => {
    ch.multiclass.splice(idx, 1);
    if (!ch.multiclass.length) {
      ch.level = Math.max(1, parseInt(ch.primarySpecLevel || ch.level || 1, 10));
      ch.primarySpecLevel = null;
    } else {
      const secSum = ch.multiclass.reduce((a, m) => a + Math.max(1, parseInt(m.level || 1, 10)), 0);
      ch.level = Math.max(1, parseInt(ch.primarySpecLevel || 1, 10)) + secSum;
    }
  }, 'Multiclasse removida');
}
function toggleConditionIdx(i) {
  const name = window.CATALOG.conditions[i].name;
  const c = currentChar();
  const pos = c.activeConditions.indexOf(name);
  if (pos >= 0) c.activeConditions.splice(pos, 1); else c.activeConditions.push(name);
  renderApp();
}
function toggleDeathSave(kind, idx) { currentChar().deathSaves[kind][idx] = !currentChar().deathSaves[kind][idx]; renderApp(); }
function spendHitDie(die) {
  const c = currentChar();
  const calc = computeSheetFull(c);
  if ((c.hitDiceSpent?.[die] || 0) >= calc.hitDice[die]) { showNoticeToast('Sem Dados de Vida', `Sem dados ${die} disponíveis.`, 'error'); return; }
  c.hitDiceSpent[die] = (c.hitDiceSpent[die] || 0) + 1;
  const con = calc.attrs.con.mod;
  const adj = applyHealPerDieBonus(`1${die}${fmtSign(con)}`, `Dado de Vida (${die})`, calc);
  const total = rollExpression(adj.label, adj.expr, 'normal') || 1;
  c.pvCur = Math.min(calc.pvMax, c.pvCur + Math.max(1, total));
  renderApp();
}
function getDadivaBonusDie(c, attrKey) {
  const map = {
    for: 'Força Devastadora',
    des: 'Agilidade Exímia',
    con: 'Físico Robusto',
    int: 'Mente Afiada',
    sab: 'Percepção Aguçada',
    car: 'Semblante Cativante'
  };
  const target = map[attrKey];
  if (!target) return '';
  const list = c?.originChoices?.dadivas || [];
  return list.some(d => d && (typeof d === 'string' ? d === target : (d.name === target && d.active !== false))) ? '+1d4' : '';
}
function rollAttr(key) {
  const c = currentChar();
  const calc = computeSheetFull(c);
  const at = calc.attrs[key];
  const d4 = getDadivaBonusDie(c, key);
  const rollOpts = {};
  if (key === 'car' && calc.trainingRollPerks?.semblanteCativante) rollOpts.minD20Floor = 10;
  rollExpression(`Atributo: ${at.name}${d4 ? ' (Dádiva +1d4)' : ''}`, `1d20${fmtSign(at.mod)}${d4}`, null, rollOpts);
}
function rollSkillIdx(idx) {
  const c = currentChar();
  const calc = computeSheetFull(c);
  const sk = calc.skills[SKILLS_DEF[idx].name];
  const d4 = (sk.rawName !== 'Luta' && sk.rawName !== 'Pontaria') ? getDadivaBonusDie(c, sk.attr) : '';
  const rollOpts = {};
  if (calc.trainingRollPerks?.semblanteCativante && sk.attr === 'car') rollOpts.minD20Floor = 10;
  if ((calc.trainingRollPerks?.periciaCompleteSkills || []).includes(sk.rawName)) rollOpts.rerollBelow = 5;
  if ((sk.rawName === 'Reflexos' && calc.trainingRollPerks?.agilidadeCritRefl) || (sk.rawName === 'Fortitude' && calc.trainingRollPerks?.resistenciaCritFort)) rollOpts.critThreshold = 18;
  rollExpression(`${sk.name}${d4 ? ' (Dádiva +1d4)' : ''}`, `1d20${fmtSign(sk.total)}${d4}`, null, rollOpts);
}
function getEmpolgacaoDie(c) {
  const hasMax = (c?.specAbilities || []).some(sa => sa && sa.active !== false && sa.name === 'Empolgação Máxima');
  const emp = clamp(parseInt(c?.empolgacao || 1, 10) || 1, 1, 5);
  return hasMax
    ? ({ 1: '', 2: '2d4', 3: '2d6', 4: '2d8', 5: '3d6' }[emp] || '')
    : ({ 1: '', 2: '1d4', 3: '1d6', 4: '2d4', 5: '2d6' }[emp] || '');
}
function toggleAuraElemental() {
  const c = currentChar();
  c.auraConfig = c.auraConfig || { active: true, element: '' };
  c.auraConfig.active = c.auraConfig.active === false;
  renderApp();
}
function setAuraElement(el) {
  const c = currentChar();
  c.auraConfig = c.auraConfig || { active: true, element: '' };
  c.auraConfig.element = el;
  const ae = (c.aptitudes || []).find(a => a && a.name === 'Aura Elemental');
  if (ae) ae.choice = el;
  renderApp();
}
function setEmpolgacao(v) {
  currentChar().empolgacao = clamp(parseInt(v || 1, 10) || 1, 1, 5);
  renderApp();
}
function rollEmpolgacaoDie() {
  const c = currentChar();
  const d = getEmpolgacaoDie(c);
  if (!d) return;
  const hasMax = (c?.specAbilities || []).some(sa => sa && sa.active !== false && sa.name === 'Empolgação Máxima');
  let expr = d;
  if (hasMax) {
    const calc = computeSheetFull(c);
    const best = Math.max(calc.attrs.for?.mod || 0, calc.attrs.des?.mod || 0);
    if (best) expr = `${d}${fmtSign(best)}`;
  }
  rollExpression(`Empolgação Nív. ${c.empolgacao || 1}${hasMax ? ' (Máxima)' : ''}`, expr, 'normal');
}
function setNearbyShikis(v) {
  currentChar().nearbyShikis = clamp(parseInt(v || 0, 10) || 0, 0, 10);
  renderApp();
}
function toggleShikiFlag(idx, field) {
  const sh = currentChar()?.shikigamis?.[idx];
  if (!sh) return;
  sh[field] = sh[field] === false;
  renderApp();
}
function cycleTechFamiliarMode(idx) {
  const sk = currentChar()?.technique?.skills?.[idx];
  if (!sk) return;
  sk.familiarMode = sk.familiarMode === 'cost' ? 'dmg' : sk.familiarMode === 'dmg' ? '' : 'cost';
  renderApp();
}
function useActiveAptitude(name) {
  const c = currentChar();
  const calc = computeSheetFull(c);
  const cr = ensureCR(c);
  const engLv = Math.max(1, calc.aptLevels?.energia || 1);
  const ctrlLv = Math.max(1, calc.aptLevels?.controle || 1);
  const revLv = calc.aptLevels?.reversa || 0;
  const barLv = calc.aptLevels?.barreira || 0;
  const keyAttr = c.technique?.keyAttr || 'int';
  const keyMod = Math.max(0, calc.attrs[keyAttr]?.mod || 0);
  const healMod = Math.max(0, Math.max(calc.attrs.car?.mod || 0, calc.attrs.sab?.mod || 0));
  if (/Canalizar Energia Reversa/i.test(name)) {
    const spend = calc.maestria;
    spendCharPE(c, spend * 2);
    rollExpression(`${name} (${spend} ER / -${spend * 2} PE vs maldição)`, `${spend * 2}d6`, 'normal');
  } else if (/Canaliza/i.test(name)) {
    const die = /M[áa]xima/i.test(name) ? '12' : /Avan[çc]ada/i.test(name) ? '10' : '8';
    const spend = clamp(c.aptSpend?.canalizar || ctrlLv, 1, ctrlLv);
    spendCharPE(c, spend);
    rollExpression(`${name} (-${spend} PE)`, `${spend}d${die}`, 'normal');
  } else if (/Cobrir|Cobertura/i.test(name)) {
    const maxS = Math.max(2, 2 + (calc.aptLevels?.controle || 0) * 2);
    const spend = clamp(c.aptSpend?.cobrir || 1, 1, maxS);
    const isAv = /Avan[çc]ada/i.test(name);
    spendCharPE(c, spend);
    rollExpression(`${name} (-${spend} PE)`, isAv ? `${2 * spend}d4+${3 * spend}` : `${2 * spend}d2+${2 * spend}`, 'normal');
  } else if (/Projetar|Proje[çc][ãa]o/i.test(name)) {
    const maxS = Math.max(1, 1 + (calc.aptLevels?.controle || 0));
    const spend = clamp(c.aptSpend?.projetar || maxS, 1, maxS);
    const isM = /M[áa]xima/i.test(name), isA = /Avan[çc]ada/i.test(name);
    const [cnt, sides] = isM ? [3, 8] : isA ? [2, 6] : [1, 10];
    const modAdd = keyMod * (isA || isM ? 2 : 1);
    spendCharPE(c, spend);
    rollExpression(`${name} (-${spend} PE • CD ${calc.tech.cd + (isM ? 4 : isA ? 2 : 0)})`, `${cnt * spend}d${sides}${modAdd ? fmtSign(modAdd) : ''}`, 'normal');
  } else if (/Energia Reversa|Cura Amplificada/i.test(name)) {
    const isAmp = /Amplificada/i.test(name);
    const maxEr = (isAmp ? 1 + revLv : 1 + Math.floor(revLv / 2)) + (calc.jackpotActive ? 2 : 0) + (c.trainings?.energia_reversa?.[0] ? 1 : 0);
    const spend = clamp(c.aptSpend?.er || 1, 1, Math.max(1, maxEr));
    const extraDice = (calc.level >= 10 ? 1 : 0) + (calc.level >= 15 ? 1 : 0) + (calc.level >= 20 ? 1 : 0);
    const sides = isAmp ? 8 : 6;
    const modAdd = (isAmp ? healMod * 2 : healMod) * spend;
    spendCharPE(c, spend * 2);
    const erDiceCnt = (2 + extraDice) * spend;
    const apanhBonus = (calc.trainingRollPerks?.healPerDieBonus || 0) > 0 ? Math.min(calc.maestria || 2, erDiceCnt * calc.trainingRollPerks.healPerDieBonus) : 0;
    const erModTotal = modAdd + apanhBonus;
    const rolled = rollExpression(`${name} (${spend} ER / -${spend * 2} PE${apanhBonus ? ` • Apanhador +${apanhBonus}` : ''})`, `${erDiceCnt}d${sides}${erModTotal ? fmtSign(erModTotal) : ''}`, 'normal') || 0;
    if (rolled > 0) c.pvCur = Math.min(calc.pvMax, c.pvCur + rolled);
  } else if (name === 'Aura Lacerante') {
    rollExpression(`Aura Lacerante (CD Fort. ${calc.tech.cd})`, `${engLv}d6${keyMod ? fmtSign(keyMod) : ''}`, 'normal');
  } else if (name === 'Aura Drenadora') {
    const adj = applyHealPerDieBonus(`${engLv}d8${fmtSign(calc.attrs.con?.mod || 0)}`, 'Aura Drenadora (Abate)', calc);
    const r = rollExpression(adj.label, adj.expr, 'normal') || 0;
    if (r > 0) c.pvCur = Math.min(calc.pvMax, c.pvCur + r);
  } else if (name === 'Aura Anuladora') {
    const left = getCargaLeft(c, 'aura_anul', calc.maestria);
    if (left <= 0) { showNoticeToast('Aura Anuladora', 'Sem usos restantes (Descanso Longo).', 'info'); return; }
    cr.cargas.aura_anul = left - 1;
    showNoticeToast(`Aura Anuladora (${left - 1}/${calc.maestria})`, 'Fraca: -2 PE • Média: -4 PE • Forte: -6 PE • Extrema: -10 PE.', 'info');
  } else if (name === 'Aura de Contenção') {
    spendCharPE(c, 1);
    showNoticeToast('Aura de Contenção (-1 PE)', 'Vantagem para agarrar ou desvantagem no alvo p/ escapar!', 'success');
  } else if (name === 'Golpe com Aura') {
    spendCharPE(c, 1);
    showNoticeToast('Golpe com Aura (-1 PE)', `CD da aptidão de aura aumentada em +4 (CD ${calc.tech.cd + 4})!`, 'success');
  } else if (name === 'Punho Divergente') {
    showNoticeToast('Punho Divergente', 'Meta metade do dano agora; no próximo turno TR Fortitude ou vulnerabilidade na 2ª metade (+1 CD por 5 dano).', 'info');
  } else if (name === 'Estímulo Muscular') {
    spendCharPE(c, 1);
    showNoticeToast('Estímulo Muscular (-1 PE)', `+${(calc.movimento / 2).toFixed(1).replace('.0','')}m de movimento adicional (reação) ou pulo dobrado!`, 'success');
  } else if (name === 'Aura Embaçada') {
    rollExpression('Aura Embaçada (1 = ataque erra!)', '1d10', 'normal');
  } else if (name === 'Anular Técnica') {
    const left = getCargaLeft(c, 'anular_tec', calc.maestria);
    if (left <= 0) { showNoticeToast('Anular Técnica', 'Sem usos restantes (Descanso Longo).', 'info'); return; }
    cr.cargas.anular_tec = left - 1;
    rollExpression(`Anular Técnica (${left - 1}/${calc.maestria})`, `1d20${fmtSign(calc.skills['Feitiçaria']?.total || 0)}`, globalRollMode);
  } else if (/Barreira/.test(name)) {
    const baseHP = (c.aptitudes || []).some(a => a && a.name === 'Paredes Resistentes') ? 20 : 10;
    const hp = baseHP + 5 * barLv + (c.trainings?.barreiras?.[0] ? 5 : 0) + (c.trainings?.barreiras?.[3] ? 5 : 0);
    const maxWalls = 6 + (c.trainings?.barreiras?.[1] ? 2 : 0);
    showNoticeToast(name, `Cada parede (1 PE, máx ${maxWalls}/ação): ${hp} PV${c.trainings?.barreiras?.[4] ? ` • RD ${barLv}` : ''}!`, 'info');
  }
  renderApp();
}
function ensureAllyRecord(c, idOrKey) {
  c.allies = Array.isArray(c.allies) ? c.allies : [];
  let rec = c.allies.find(x => x && (x.id === idOrKey || x.sourceKey === idOrKey));
  if (rec) return rec;
  const calc = computeSheetFull(c);
  const virt = (calc.allies || []).find(a => a.id === idOrKey || a.sourceKey === idOrKey);
  if (!virt) return null;
  let stableKey = virt.sourceKey;
  if (virt.isAuto) {
    const mTal = String(virt.sourceKey || '').match(/^talent:(\d+):/);
    const mSp = String(virt.sourceKey || '').match(/^spec:(\d+):/);
    if (mTal && c.talents?.[+mTal[1]]) {
      const tObj = c.talents[+mTal[1]];
      if (!tObj.allyKey) tObj.allyKey = 'ak_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
      stableKey = tObj.allyKey;
    } else if (mSp && c.specAbilities?.[+mSp[1]]) {
      const saObj = c.specAbilities[+mSp[1]];
      if (!saObj.allyKey) saObj.allyKey = 'ak_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
      stableKey = saObj.allyKey;
    }
  }
  rec = {
    id: stableKey,
    sourceKey: stableKey,
    name: virt.name,
    type: virt.type,
    tierMode: virt.tierMode || 'auto',
    active: virt.active !== false,
    skills: Array.isArray(virt.skills) ? [...virt.skills] : ['Percepção', 'Intuição', 'Ocultismo'],
    element: virt.element || 'Queimante'
  };
  c.allies.push(rec);
  return rec;
}
function addManualAlly() {
  const c = currentChar();
  c.allies = Array.isArray(c.allies) ? c.allies : [];
  c.allies.push({
    id: 'ally_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
    sourceKey: 'manual',
    name: 'Novo Aliado',
    type: 'Analista',
    tierMode: 'auto',
    active: true,
    skills: ['Percepção', 'Intuição', 'Ocultismo'],
    element: 'Queimante'
  });
  renderApp();
}
function removeAlly(id) {
  const c = currentChar();
  c.allies = (c.allies || []).filter(a => a && a.id !== id && a.sourceKey !== id);
  renderApp();
}
function toggleAllyActive(id) {
  const c = currentChar();
  const rec = ensureAllyRecord(c, id);
  if (!rec) return;
  rec.active = rec.active === false;
  renderApp();
}
function setAllyField(id, field, val) {
  const c = currentChar();
  const rec = ensureAllyRecord(c, id);
  if (!rec) return;
  rec[field] = val;
  if (field === 'type' && rec.sourceKey && rec.sourceKey !== 'manual') {
    const groupPeers = [c, ...getSharedGroupSets(c).flatMap(s => s.peers || [])];
    groupPeers.forEach(p => {
      if (!p) return;
      const tObj = (p.talents || []).find(t => t && t.allyKey === rec.sourceKey);
      if (tObj) tObj.choice = val;
      const saObj = (p.specAbilities || []).find(sa => sa && sa.allyKey === rec.sourceKey);
      if (saObj) saObj.choice = val;
    });
  }
  renderApp();
}
function setAllyFieldLive(id, field, val) {
  const c = currentChar();
  const rec = ensureAllyRecord(c, id);
  if (!rec) return;
  rec[field] = val;
  saveCharacters();
}
function setAllySkillSlot(id, slotIdx, val) {
  const c = currentChar();
  const rec = ensureAllyRecord(c, id);
  if (!rec) return;
  rec.skills = Array.isArray(rec.skills) ? rec.skills : ['Percepção', 'Intuição', 'Ocultismo'];
  while (rec.skills.length <= slotIdx) rec.skills.push('Percepção');
  rec.skills[slotIdx] = val;
  renderApp();
}
function useAllyActiveAbility(idx) {
  const c = currentChar();
  const calc = computeSheetFull(c);
  const al = (calc.allies || [])[idx];
  if (!al || !al.actionFormula) return;
  if (al.peCost > 0) spendCharPE(c, al.peCost);
  const adjAl = al.actionKind === 'heal'
    ? applyHealPerDieBonus(al.actionFormula, `${al.name}: ${al.actionLabel}`, calc)
    : { expr: al.actionFormula, label: `${al.name}: ${al.actionLabel}` };
  const rolled = rollExpression(adjAl.label, adjAl.expr, 'normal') || 0;
  if (al.actionKind === 'heal' && rolled > 0) {
    c.pvCur = Math.min(calc.pvMax, c.pvCur + rolled);
    showNoticeToast(`Cura: ${al.name}`, `+${rolled} PV restaurados.`, 'success');
  }
  renderApp();
}
function cycleSkillStateIdx(idx) {
  const rawName = SKILLS_DEF[idx].name;
  const c = currentChar();
  const sk = SKILLS_DEF[idx];
  const cur = c.skills[rawName] || 'none';
  if (sk.noEspec) c.skills[rawName] = cur === 'none' ? 'maestria' : 'none';
  else c.skills[rawName] = cur === 'none' ? 'maestria' : cur === 'maestria' ? 'especialista' : 'none';
  renderApp();
}
function setSkillOutrosIdx(idx, v) { currentChar().skillOutros[SKILLS_DEF[idx].name] = v; renderApp(); }
function setCustomSkillName(key, v) { currentChar().customSkillNames[key] = v; saveCharacters(); }
function applySpecSkills() {
  const c = currentChar();
  (SPECS[c.spec]?.fixedSkills || []).forEach(sk => { if (!c.skills[sk] || c.skills[sk] === 'none') c.skills[sk] = 'maestria'; });
  renderApp();
}
function setOriginChoice(k, v) { currentChar().originChoices[k] = v; renderApp(); }
function setRestringidoPlus(k, v) { currentChar().originChoices.restringidoPlus[k] = Math.max(0, v || 0); renderApp(); }
function setPickMap(mapKey, attrKey, v) { currentChar().originChoices[mapKey][attrKey] = Math.max(0, v || 0); renderApp(); }
function addDerivadoCap(k) { currentChar().originChoices.derivadoCapUps.push(k); renderApp(); }
function removeDerivadoCap(i) { currentChar().originChoices.derivadoCapUps.splice(i, 1); renderApp(); }
function removeAnatomy(i) { currentChar().originChoices.anatomies.splice(i, 1); renderApp(); }
function removeDadiva(i) { currentChar().originChoices.dadivas.splice(i, 1); renderApp(); }
function removeTalent(i) { const c = currentChar(); mutateCharWithResourceSync(c, () => { c.talents.splice(i, 1); }, true); }
function removeSpecAb(i) { const c = currentChar(); mutateCharWithResourceSync(c, () => { c.specAbilities.splice(i, 1); }, false); }
function updateSpecAb(i, k, v) { currentChar().specAbilities[i][k] = v; renderApp(); }
function setAptLevel(k, v) { currentChar().aptitudeLevels[k] = Math.max(0, v || 0); renderApp(); }
function removeAptitude(i) { currentChar().aptitudes.splice(i, 1); renderApp(); }
function useTechSkill(idx, cost) {
  const c = currentChar();
  const sk = c.technique.skills[idx];
  if (!sk) return;
  const calc = computeSheetFull(c);
  const unit = (calc.tech?.isEstiloMarcial || calc.isRestringido) ? 'Vigor' : 'PE';
  if (sk.requiresSkill) {
    const reqNorm = normalizePt(sk.requiresSkill);
    const hasActive = (c.technique.skills || []).some(s => s && normalizePt(s.name || '') === reqNorm && s.active !== false);
    if (!hasActive) {
      showNoticeToast(`Requer "${sk.requiresSkill}" ativo!`, `Ative "${sk.requiresSkill}" na aba Técnica (botão Liga/Desliga) antes de usar ${sk.name}.`, 'info');
    }
  }
  const res = spendCharPE(c, cost);
  const deficit = res.deficit;
  renderApp();
  const tempNote = res.fromTemp > 0 ? ` (${res.fromTemp} Temp)` : '';
  const remTempNote = res.remainingTemp > 0 ? ` (+${res.remainingTemp} Temp)` : '';
  const extraNote = normalizePt(sk.name || '').includes('canhao definitivo') ? ' • Fica Desorientado por 4 rodadas!' : '';
  showNoticeToast(
    `${sk.name} ativada (-${cost} ${unit}${tempNote})`,
    (deficit ? `Aviso: ${unit} ficou abaixo do custo (zerado em 0 ${unit}).` : `Restam ${res.remaining} ${unit}${remTempNote}.`) + extraNote,
    deficit ? 'error' : 'success'
  );
}
function applyHealPerDieBonus(expr, label, calc) {
  const clean = String(expr || '').trim();
  const perDie = calc?.trainingRollPerks?.healPerDieBonus || 0;
  if (perDie <= 0 || !clean) return { expr: clean, label, bonus: 0 };
  const dm = clean.match(/^(\d+)d\d+/i);
  const nDice = dm ? parseInt(dm[1], 10) : 0;
  if (nDice <= 0) return { expr: clean, label, bonus: 0 };
  const flatAdd = Math.min(calc.maestria || 2, nDice * perDie);
  if (flatAdd <= 0) return { expr: clean, label, bonus: 0 };
  return { expr: `${clean}+${flatAdd}`, label: `${label} • Apanhador +${flatAdd}`, bonus: flatAdd };
}
function evalFormulaOrNumber(label, formula) {
  const clean = String(formula || '').trim();
  if (!clean) return 0;
  if (/^\d+$/.test(clean)) {
    const val = parseInt(clean, 10) || 0;
    const entry = {
      time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      label, expr: clean, total: val, detail: `[Fixo: ${val}]`, hasNat20: false, hasNat1: false, mode: 'normal'
    };
    diceHistory.unshift(entry);
    if (diceHistory.length > 25) diceHistory.pop();
    renderTopbarState();
    renderHistoryDrawer();
    showDiceToast(entry);
    return val;
  }
  return rollExpression(label, clean, 'normal') || 0;
}
function applyResourceActionToChar(c, calc, opts = {}) {
  const { name = 'Habilidade', mode = 'heal', formula = '', secondaryFormula = '', tempStackMode = 'max' } = opts;
  const f1 = String(formula || '').trim();
  const f2 = String(secondaryFormula || '').trim();
  if (!f1 && !f2) return false;
  const mergeTemp = (cur, add) => tempStackMode === 'add' ? ((parseInt(cur || 0, 10) || 0) + add) : Math.max(parseInt(cur || 0, 10) || 0, add);

  if (mode === 'heal') {
    const adj = applyHealPerDieBonus(f1, `${name} (Cura PV)`, calc);
    const val = Math.max(0, evalFormulaOrNumber(adj.label, adj.expr));
    const prev = c.pvCur || 0;
    c.pvCur = Math.min(calc.pvMax, prev + val);
    showNoticeToast(`${name}`, `Curado +${c.pvCur - prev} PV (PV: ${c.pvCur}/${calc.pvMax})`, 'success');
    return true;
  }
  if (mode === 'healOverflowTemp') {
    const adj = applyHealPerDieBonus(f1, `${name} (Cura + PV Temp.)`, calc);
    const val = Math.max(0, evalFormulaOrNumber(adj.label, adj.expr));
    const missing = Math.max(0, calc.pvMax - (c.pvCur || 0));
    const healed = Math.min(val, missing);
    const overflow = Math.max(0, val - healed);
    c.pvCur = (c.pvCur || 0) + healed;
    if (overflow > 0) c.pvTemp = mergeTemp(c.pvTemp, overflow);
    showNoticeToast(`${name}`, `+${healed} PV${overflow ? ` • +${overflow} PV Temp. (total: ${c.pvTemp})` : ''}`, 'success');
    return true;
  }
  if (mode === 'healAndPvTemp') {
    let healed = 0;
    if (f1) {
      const adj = applyHealPerDieBonus(f1, `${name} (Cura PV)`, calc);
      const val = Math.max(0, evalFormulaOrNumber(adj.label, adj.expr));
      const prev = c.pvCur || 0;
      c.pvCur = Math.min(calc.pvMax, prev + val);
      healed = c.pvCur - prev;
    }
    const tf = f2 || f1;
    const tVal = Math.max(0, evalFormulaOrNumber(`${name} (PV Temp.)`, tf));
    c.pvTemp = mergeTemp(c.pvTemp, tVal);
    showNoticeToast(`${name}`, `+${healed} PV • PV Temp.: ${c.pvTemp} (${tempStackMode === 'add' ? 'somado' : 'maior'})`, 'success');
    return true;
  }
  if (mode === 'pvTemp') {
    const val = Math.max(0, evalFormulaOrNumber(`${name} (PV Temp.)`, f1));
    c.pvTemp = mergeTemp(c.pvTemp, val);
    showNoticeToast(`${name}`, `PV Temporário: ${c.pvTemp} (${tempStackMode === 'add' ? `+${val}` : `máx com ${val}`})`, 'success');
    return true;
  }
  if (mode === 'peTemp') {
    const val = Math.max(0, evalFormulaOrNumber(`${name} (PE Temp.)`, f1));
    c.peTemp = mergeTemp(c.peTemp, val);
    showNoticeToast(`${name}`, `${calc.isRestringido ? 'Vigor' : 'PE'} Temporário: ${c.peTemp} (${tempStackMode === 'add' ? `+${val}` : `máx com ${val}`})`, 'success');
    return true;
  }
  return false;
}
function useCustomResourceItem(kind, idx) {
  const c = currentChar();
  if (!c) return;
  const arr = kind === 'talent' ? c.talents : kind === 'aptitude' ? c.aptitudes : c.specAbilities;
  const item = arr?.[idx];
  if (!item || !item.resourceActionMode) return;
  const calc = computeSheetFull(c);
  if (kind === 'specAbility') {
    if ((parseInt(item.maxUses || 0, 10) || 0) > 0) {
      if ((item.curUses ?? item.maxUses) <= 0) {
        showNoticeToast('Sem usos restantes', `${item.name} está com 0/${item.maxUses} usos.`, 'info');
        return;
      }
      item.curUses = Math.max(0, (item.curUses ?? item.maxUses) - 1);
    }
    const costMatch = String(item.cost || '').match(/^(\d+)\s*(?:pe|vigor)?$/i);
    if (costMatch) {
      const cst = parseInt(costMatch[1], 10) || 0;
      if (cst > 0) spendCharPE(c, cst);
    }
  }
  const f1 = item.actionFormula || item.dmg || '';
  applyResourceActionToChar(c, calc, {
    name: item.name,
    mode: item.resourceActionMode,
    formula: f1,
    secondaryFormula: item.secondaryTempFormula || '',
    tempStackMode: item.tempStackMode || 'max'
  });
  renderApp();
}
function rollTechSkillDmg(idx) {
  const c = currentChar();
  const calc = computeSheetFull(c);
  const sk = c.technique.skills[idx];
  const dInfo = computeTechSkillDamage(sk, c, calc);
  if (dInfo.resourceMode && (dInfo.dmgFormula || sk.secondaryTempFormula)) {
    applyResourceActionToChar(c, calc, {
      name: sk.name,
      mode: dInfo.resourceMode,
      formula: dInfo.dmgFormula || sk.actionFormula || '',
      secondaryFormula: sk.secondaryTempFormula || '',
      tempStackMode: sk.tempStackMode || 'max'
    });
    renderApp();
    return;
  }
  if (dInfo.dmgFormula) rollExpression(`${sk.name} (Dano/Cura)`, dInfo.dmgFormula, 'normal');
}
function removeTechSkill(idx) { currentChar().technique.skills.splice(idx, 1); renderApp(); }
function setUniformMod(id) { currentChar().uniform.modId = id; renderApp(); }
function setShield(id) { currentChar().shield.id = id; renderApp(); }
function toggleUniformPropIdx(i) {
  const p = UNIFORM_PROPS[i].name;
  const props = currentChar().uniform.props;
  const pos = props.indexOf(p);
  if (pos >= 0) props.splice(pos, 1); else props.push(p);
  renderApp();
}
function addUnarmedWeapon() {
  currentChar().weapons.unshift({
    id: 'w_unarmed_' + Date.now(), name: 'Ataque Desarmado (Punhos)', cat: 'Simples', group: 'Pugilato',
    dmg: 'Desarmado', crit: 20, type: 'Impacto', props: 'Desarmado', attr: 'auto', skill: 'Luta', grade: 'comum',
    ranged: false, hasMaestria: true, addMaestriaToDmg: false, cursedProps: [], equipped: true, spaces: 0,
    customBonusHit: 0, customBonusDmg: 0, customBonusDice: 0, manualDmgOverride: ''
  });
  renderApp();
}
function toggleWeaponEquipped(i) { currentChar().weapons[i].equipped = !currentChar().weapons[i].equipped; renderApp(); }
function removeWeapon(i) { currentChar().weapons.splice(i, 1); renderApp(); }
function rollWeaponAttack(idx) {
  const c = currentChar(); const w = c.weapons[idx];
  const calc = computeSheetFull(c);
  const r = computeWeaponRoll(w, c, calc);
  rollExpression(`${w.name} (Ataque)`, `1d20${fmtSign(r.hitBonus)}`, null, { critThreshold: r.crit || 20 });
}
function rollWeaponDamage(idx, useSecondary = false) {
  const c = currentChar(); const w = c.weapons[idx];
  const calc = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c));
  const r = computeWeaponRoll(w, c, calc);
  const f = (useSecondary && r.secondaryDmgFormula) ? r.secondaryDmgFormula : r.dmgFormula;
  rollExpression(`${w.name} (Dano${useSecondary ? ' 2M' : ''})`, f, 'normal');
}
function toggleItemEquipped(i) { currentChar().inventory[i].equipped = !currentChar().inventory[i].equipped; renderApp(); }
function modItemQty(i, d) { currentChar().inventory[i].qty = Math.max(1, (currentChar().inventory[i].qty || 1) + d); renderApp(); }
function removeInvItem(i) { currentChar().inventory.splice(i, 1); renderApp(); }
function useConsumableItem(idx) {
  const c = currentChar(); const calc = computeSheetFull(c); const it = c.inventory[idx];
  const cons = (window.CATALOG?.specialItems || []).find(x => x.name === it.name)?.consumable;
  if (!cons) return;
  if (cons.kind === 'pe' || cons.kind === 'vigor') {
    c.peCur = Math.min(calc.peMax, c.peCur + cons.value);
    showNoticeToast(`${it.name} usado`, `Recuperou +${cons.value} ${cons.kind === 'vigor' ? 'Vigor' : 'PE'}.`, 'success');
  } else if (cons.kind === 'pvRoll') {
    const adj = applyHealPerDieBonus(cons.dice, `Uso: ${it.name}`, calc);
    const healed = rollExpression(adj.label, adj.expr, 'normal') || 0;
    c.pvCur = Math.min(calc.pvMax, c.pvCur + healed);
  } else if (cons.kind === 'pvFullCleanse') {
    const removedCount = (c.activeConditions || []).length;
    c.pvCur = calc.pvMax;
    c.activeConditions = [];
    c.conditionStacks = {};
    showNoticeToast(`${it.name} usado`, `PV restaurados ao máximo (${calc.pvMax})${removedCount ? ` e ${removedCount} condição(ões)/veneno(s) removida(s)` : ''}!`, 'success');
  } else if (cons.kind === 'pvFullPlusTemp') {
    const tmp = (calc.level || 1) * (cons.tempMultLevel || 3);
    c.pvCur = calc.pvMax;
    c.pvTemp = Math.max(parseInt(c.pvTemp || 0, 10) || 0, tmp);
    showNoticeToast(`${it.name} usado`, `PV restaurados ao máximo (${calc.pvMax}) e +${tmp} PV Temporários (3×Nível ${calc.level})!`, 'success');
  }
  if (it.qty > 1) it.qty -= 1; else c.inventory.splice(idx, 1);
  renderApp();
}
function autoDistributeShikiAttrs(sh, targetGrade) {
  const g = SHIKI_GRADES[targetGrade || sh.grade || '4º Grau'] || SHIKI_GRADES['4º Grau'];
  sh.attrs = sh.attrs || { for: 8, des: 8, con: 8, int: 8, sab: 8, car: 8 };
  const keys = ['for', 'des', 'con', 'int', 'sab', 'car'];
  // LB p. 276: minimum 6 (grants bonus points), max = g.maxAttr
  keys.forEach(k => {
    sh.attrs[k] = clamp(parseInt(sh.attrs[k] ?? 8, 10) || 8, 6, g.maxAttr);
  });
  let spent = keys.reduce((acc, k) => acc + (sh.attrs[k] - 8), 0);
  let delta = g.pts - spent;
  if (delta > 0) {
    // Prioritize primary attributes (>=10) highest-first, then spill into others cleanly
    const primaryFirst = [...keys].sort((a, b) => {
      const aP = sh.attrs[a] >= 10 ? 1 : 0;
      const bP = sh.attrs[b] >= 10 ? 1 : 0;
      if (aP !== bP) return bP - aP;
      return (sh.attrs[b] - sh.attrs[a]) || (['con','for','des','sab','int','car'].indexOf(a) - ['con','for','des','sab','int','car'].indexOf(b));
    });
    let guard = 300;
    while (delta > 0 && guard-- > 0) {
      let progressed = false;
      for (const k of primaryFirst) {
        if (delta <= 0) break;
        if (sh.attrs[k] < g.maxAttr) {
          sh.attrs[k]++;
          delta--;
          progressed = true;
        }
      }
      if (!progressed) break;
    }
  } else if (delta < 0) {
    let rem = -delta;
    const highFirst = [...keys].sort((a, b) => sh.attrs[b] - sh.attrs[a]);
    let guard = 300;
    while (rem > 0 && guard-- > 0) {
      let progressed = false;
      for (const k of highFirst) {
        if (rem <= 0) break;
        if (sh.attrs[k] > 6) {
          sh.attrs[k]--;
          rem--;
          progressed = true;
        }
      }
      if (!progressed) break;
    }
  }
}
function autoDistributeShiki(i) {
  const c = currentChar();
  const sh = c.shikigamis[i];
  if (!sh) return;
  autoDistributeShikiAttrs(sh, sh.grade);
  const sc = computeShikigami(sh, computeSheetFull(c));
  sh.pvCur = sc.pvMax;
  renderApp();
  showNoticeToast('Atributos distribuídos!', `${sh.name || 'Invocação'} ajustada para ${sh.grade || '4º Grau'} (${sc.spentPts}/${sc.ptsBudget} pts).`, 'success');
}
function setShikiField(i, k, v) {
  const c = currentChar();
  const sh = c.shikigamis[i];
  if (!sh) return;
  if (k === 'grade') {
    const oldGrade = sh.grade || '4º Grau';
    sh.grade = v;
    if (oldGrade !== v) {
      autoDistributeShikiAttrs(sh, v);
      const sc = computeShikigami(sh, computeSheetFull(c));
      sh.pvCur = sc.pvMax;
      showNoticeToast('Grau atualizado!', `${sh.name || 'Invocação'}: atributos e ações ajustados para ${v} (${sc.spentPts}/${sc.ptsBudget} pts).`, 'info');
    }
  } else {
    sh[k] = v;
  }
  renderApp();
}
function setShikiFieldLive(i, k, v) { currentChar().shikigamis[i][k] = v; saveCharacters(); }
function setShikiAttr(i, k, v) {
  const sh = currentChar().shikigamis[i];
  if (!sh) return;
  sh.attrs[k] = clamp(parseInt(v, 10) || 8, 1, 30);
  renderApp();
}
function stepShikiAttr(i, k, delta) {
  const sh = currentChar().shikigamis[i];
  if (!sh) return;
  sh.attrs = sh.attrs || { for: 8, des: 8, con: 8, int: 8, sab: 8, car: 8 };
  sh.attrs[k] = clamp((parseInt(sh.attrs[k] ?? 8, 10) || 8) + delta, 6, 30);
  renderApp();
}
function summonShikigami(i) {
  const c = currentChar();
  const sh = c.shikigamis[i];
  if (!sh) return;
  const calc = computeSheetFull(c);
  const sc = computeShikigami(sh, calc);
  const cr = ensureCR(c);
  let remaining = sc.cost;
  let fromReserva = 0;
  if (calc.invocPeMax > 0) {
    const curR = cr.invocPeCur ?? calc.invocPeMax;
    fromReserva = Math.min(curR, remaining);
    cr.invocPeCur = curR - fromReserva;
    remaining -= fromReserva;
  }
  spendCharPE(c, remaining);
  sh.inField = true;
  sh.pvCur = sh.wasDissipatedAtZero ? Math.max(1, Math.floor(sc.pvMax / 2)) : sc.pvMax;
  cr.activeShikis = (c.shikigamis || []).filter(s => s && s.inField).length;
  renderApp();
  showNoticeToast(
    `${sh.name} em campo!`,
    `Custo: ${sc.cost} PE${fromReserva ? ` (${fromReserva} da Reserva)` : ''} • PV: ${sh.pvCur}/${sc.pvMax}${sh.wasDissipatedAtZero ? ' (½ PV após 0 PV)' : ''}.`,
    'success'
  );
}
function dismissShikigami(i, atZero = false) {
  const c = currentChar();
  const sh = c.shikigamis[i];
  if (!sh) return;
  sh.inField = false;
  if (atZero) {
    sh.pvCur = 0;
    sh.wasDissipatedAtZero = true;
  }
  const cr = ensureCR(c);
  cr.activeShikis = (c.shikigamis || []).filter(s => s && s.inField).length;
  renderApp();
  showNoticeToast(
    atZero ? `${sh.name} dissipada (0 PV)` : `${sh.name} dissipada`,
    atZero ? 'Retornará com metade dos PV máximos até o próximo descanso (LB p. 292).' : 'Mantém o PV atual ao ser reativada.',
    atZero ? 'info' : 'success'
  );
}
function useShikiActionCost(shIdx, actIdx) {
  const c = currentChar();
  const sh = c.shikigamis[shIdx];
  const act = sh?.actionsList?.[actIdx];
  if (!act) return;
  const calc = computeSheetFull(c);
  const sc = computeShikigami(sh, calc);
  const ac = sc.actionsComputed[actIdx];
  const cost = ac?.effectiveCost || 0;
  if (cost <= 0) return;
  spendCharPE(c, cost);
  renderApp();
  showNoticeToast(`${act.name} (${sh.name})`, `-${cost} PE do controlador.`, 'info');
}
function toggleShikiAutoScale(i) {
  const sh = currentChar().shikigamis[i];
  if (!sh) return;
  sh.autoScaleActions = sh.autoScaleActions === false ? true : false;
  renderApp();
}
function toggleShikiAutoSlotCost(i) {
  const sh = currentChar().shikigamis[i];
  if (!sh) return;
  sh.autoSlotCost = !sh.autoSlotCost;
  renderApp();
}
function toggleShikiExtraSkills(i) {
  shikiExtraSkillsOpen[i] = !shikiExtraSkillsOpen[i];
  renderApp();
}
function removeShikigami(i) { currentChar().shikigamis.splice(i, 1); renderApp(); }
function modShikiPV(i, d) {
  const c = currentChar(); const sh = c.shikigamis[i];
  const sc = computeShikigami(sh, computeSheetFull(c));
  sh.pvCur = clamp((sh.pvCur ?? sc.pvMax) + d, 0, sc.pvMax);
  renderApp();
}
function fullShikiPV(i) {
  const c = currentChar(); const sh = c.shikigamis[i];
  sh.pvCur = computeShikigami(sh, computeSheetFull(c)).pvMax;
  renderApp();
}
function rollShikiAttr(i, k) {
  const c = currentChar(); const sh = c.shikigamis[i];
  const sc = computeShikigami(sh, computeSheetFull(c));
  rollExpression(`${sh.name}: ${k.toUpperCase()}`, `1d20${fmtSign(sc.attrs[k].mod)}`);
}
function toggleShikiSkill(i, skName) {
  const sh = currentChar().shikigamis[i];
  sh.skills = Array.isArray(sh.skills) ? sh.skills : [];
  const pos = sh.skills.indexOf(skName);
  if (pos >= 0) sh.skills.splice(pos, 1); else sh.skills.push(skName);
  renderApp();
}
function rollShikiSkill(i, skName) {
  const c = currentChar(); const sh = c.shikigamis[i];
  const sc = computeShikigami(sh, computeSheetFull(c));
  const sk = sc.skills[skName];
  if (sk) rollExpression(`${sh.name}: ${skName}`, `1d20${fmtSign(sk.total)}`);
}
function rollShikiActionHit(shIdx, actIdx) {
  const c = currentChar(); const sh = c.shikigamis[shIdx];
  const act = sh.actionsList[actIdx];
  const sc = computeShikigami(sh, computeSheetFull(c));
  const ac = sc.actionsComputed[actIdx];
  const critT = Math.max(1, (parseInt(act.crit || 20, 10) || 20) - (sc.critBonus || 0));
  rollExpression(`${sh.name} — ${act.name} (Acerto)`, `1d20${fmtSign(ac.hitBonus)}`, null, { critThreshold: critT });
}
function rollShikiActionDmg(shIdx, actIdx) {
  const c = currentChar(); const sh = c.shikigamis[shIdx];
  const act = sh.actionsList[actIdx];
  const sc = computeShikigami(sh, computeSheetFull(c));
  const ac = sc.actionsComputed[actIdx];
  if (ac?.dmgFormula) rollExpression(`${sh.name} — ${act.name} (Dano/Cura)`, ac.dmgFormula, 'normal');
}
function toggleShikiItemActive(shIdx, kind, itemIdx) {
  const sh = currentChar().shikigamis[shIdx];
  const arr = kind === 'action' ? sh.actionsList : sh.featuresList;
  if (!arr || !arr[itemIdx]) return;
  arr[itemIdx].active = arr[itemIdx].active === false ? true : false;
  renderApp();
}
function removeShikiItem(shIdx, kind, itemIdx) {
  const sh = currentChar().shikigamis[shIdx];
  const arr = kind === 'action' ? sh.actionsList : sh.featuresList;
  if (arr) arr.splice(itemIdx, 1);
  renderApp();
}
function toggleTraining(id, idx) {
  const c = currentChar();
  let turnedOn = false;
  mutateCharWithResourceSync(c, () => {
    c.trainings = c.trainings || {};
    c.trainings[id] = Array.isArray(c.trainings[id]) ? c.trainings[id] : [false, false, false, false, false];
    c.trainings[id][idx] = !c.trainings[id][idx];
    turnedOn = !!c.trainings[id][idx];
  }, true);
  if (turnedOn && id === 'compreensao' && idx === 3) {
    showNoticeToast('Compreensão (4ª Etapa)', 'Você ganhou 1 Aptidão à escolha — use o botão "Escolher Aptidão" abaixo do card!', 'info');
  } else if (turnedOn && id === 'potencial_fisico' && idx === 1) {
    showNoticeToast('Potencial Físico (2ª Etapa)', '+1 slot de Dádiva do Céu liberado!', 'success');
  } else if (turnedOn && id === 'potencial_fisico' && idx === 3) {
    showNoticeToast('Potencial Físico (4ª Etapa)', 'Escolha os 2 atributos físicos (+1 cada, superando o limite) abaixo do card!', 'info');
  }
}
function addBlankVoto() {
  currentChar().votos.push({ id: 'v_' + Date.now(), name: 'Novo Voto de Restrição', type: 'Voto Próprio', status: 'Ativo', mode: 'extra', parties: 'Consigo mesmo', condition: '', benefit: '', penalty: '', effects: [{ type: 'none', value: 0, target: 'for' }] });
  renderApp();
}
function addPresetVoto(i) {
  const p = JSON.parse(JSON.stringify(VOTO_PRESETS[i])); p.id = 'v_' + Date.now();
  currentChar().votos.push(p); renderApp();
}
function setVotoField(i, k, v) { currentChar().votos[i][k] = v; renderApp(); }
function setVotoFieldLive(i, k, v) { currentChar().votos[i][k] = v; saveCharacters(); }
function detectVotoEffects(i) {
  const v = currentChar().votos[i];
  const text = `${v.condition || ''} ${v.benefit || ''}`;
  const found = parsePortugueseModifiers(text);
  if (!found.length) {
    showNoticeToast('Nenhum bônus detectado', 'Escreva ex.: "+2 dados de dano", "+3 em força" ou "+4 de RD" no Benefício.', 'error');
    return;
  }
  const existing = (v.effects || []).filter(ef => ef.type && ef.type !== 'none' && !ef.autoDetected);
  const mapped = found.map(f => f.type === 'derived' ? { type: f.target, value: f.value, autoDetected: true } : { ...f });
  v.effects = [...existing, ...mapped];
  renderApp();
  showNoticeToast('Bônus detectados!', `${mapped.length} modificador(es) adicionado(s) ao voto.`, 'success');
}
function addVotoEffect(i) { currentChar().votos[i].effects.push({ type: 'dmgDice', value: 1, target: 'for' }); renderApp(); }
function setVotoEff(i, ei, k, v) {
  const ef = currentChar().votos[i].effects[ei]; ef[k] = v;
  if (k === 'type' && v === 'peMultiplier' && !ef.value) ef.value = 1.2;
  if (k === 'type' && v === 'extraDmgDice' && typeof ef.value !== 'string') ef.value = '1d6';
  if (k === 'type' && (v === 'attr' || v === 'attrMaxCap') && !ef.target) ef.target = 'for';
  if (k === 'type' && v === 'skillBonus' && !ef.target) ef.target = 'Feitiçaria';
  renderApp();
}
function removeVotoEffect(i, ei) { currentChar().votos[i].effects.splice(ei, 1); renderApp(); }
function removeVoto(i) { openConfirmOverlay('Excluir Voto de Restrição', `Remover "${currentChar().votos[i].name}"?`, `doRemoveVoto(${i})`); }
function doRemoveVoto(i) { currentChar().votos.splice(i, 1); closeOverlay(); }
function setAppField(k, v) { currentChar().appearance[k] = v; saveCharacters(); }

// ---------------- REST & MANAGEMENT ----------------
function shortRest() {
  const c = currentChar(); const calc = computeSheetFull(c);
  const recPE = Math.floor(calc.peMax / 2);
  c.peCur = Math.min(calc.peMax, c.peCur + recPE);
  const cr = ensureCR(c);
  const pMax = calc.specProgression?.preparoMax || 0;
  if (pMax > 0) cr.preparoCur = Math.min(pMax, (cr.preparoCur ?? pMax) + Math.floor(pMax / 2));
  if (calc.invocPeMax > 0) cr.invocPeCur = calc.invocPeMax;
  if (calc.supUsesMax > 0) cr.suporteUses = calc.supUsesMax;
  if (calc.specProgression?.supMedInfalivelUses) cr.medInfalivelUses = calc.specProgression.supMedInfalivelUses;
  if ((c.specAbilities || []).some(sa => sa && /Economia de Energia/.test(sa.name))) {
    const adv = (c.specAbilities || []).some(sa => sa && sa.name === 'Economia de Energia Avançada');
    const diceN = 1 + Math.floor(calc.level / 5);
    cr.econPeCur = rollExpression('Economia de Energia (Desc. Curto)', `${diceN}d${adv ? 6 : 4}`, 'normal') || 0;
  }
  if (cr.cargas) delete cr.cargas.resist_death;
  cr.stacks = {};
  if (c.kitBuffs && Array.isArray(c.kitBuffs.mealProps)) c.kitBuffs.mealProps = [];
  (c.shikigamis || []).forEach(sh => { if (sh) sh.wasDissipatedAtZero = false; });
  renderApp();
  showNoticeToast('Descanso Curto (2–4h)', `+${recPE} ${calc.isRestringido ? 'Vigor' : 'PE'} e recursos curtos restaurados!`, 'success');
}
function longRest() {
  const c = currentChar(); const calc = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c));
  c.pvCur = calc.pvMax; c.peCur = calc.peMax;
  c.pvTemp = 0; c.peTemp = 0; c.integridadeTemp = 0;
  c.hitDiceSpent = { d12: 0, d10: 0, d8: 0 };
  const recInt = Math.max(0, calc.integridadeMax - (c.integridadeCur ?? calc.integridadeMax));
  c.integridadeCur = calc.integridadeMax;
  c.soulCriticalEffect = 'none';
  const cr = ensureCR(c);
  cr.preparoCur = calc.specProgression?.preparoMax || 0;
  cr.invocPeCur = calc.invocPeMax || 0;
  cr.suporteUses = calc.supUsesMax || 0;
  cr.medInfalivelUses = calc.specProgression?.supMedInfalivelUses || 0;
  cr.purificacaoAlmaUses = calc.purificacaoAlmaUsesMax || 0;
  cr.cargas = {};
  cr.stacks = {};
  if (c.kitBuffs && Array.isArray(c.kitBuffs.mealProps)) c.kitBuffs.mealProps = [];
  cr.preparedTechs = ['', ''];
  c.concentrarAuraDisabled = [];
  c.empolgacao = (calc.specLevels?.['Lutador'] >= 20 ? 2 : 1);
  c.transferredAura = { name: '', active: false };
  [c.technique, ...(Array.isArray(c.extraTechniques) ? c.extraTechniques : [])].forEach(tk => {
    if (!tk) return;
    tk.domainActive = false;
    tk.domainRound = 0;
    tk.domainBurnout = 0;
  });
  c.deathSaves = { success: [false, false, false], fail: [false, false, false] };
  (c.specAbilities || []).forEach(sa => {
    if (sa && (parseInt(sa.maxUses || 0, 10) || 0) > 0) sa.curUses = parseInt(sa.maxUses, 10);
  });
  (c.shikigamis || []).forEach(sh => {
    if (!sh) return;
    sh.wasDissipatedAtZero = false;
    const sc = computeShikigami(sh, calc);
    sh.pvCur = sc.pvMax;
  });
  if ((c.specAbilities || []).some(sa => sa && /Economia de Energia/.test(sa.name))) {
    const adv = (c.specAbilities || []).some(sa => sa && sa.name === 'Economia de Energia Avançada');
    const diceN = 1 + Math.floor(calc.level / 5);
    cr.econPeCur = rollExpression('Economia de Energia (Desc. Longo)', `${diceN}d${adv ? 8 : 6}`, 'normal') || 0;
  }
  getLinkedNuclei(c).forEach(nuc => {
    if (nuc.nucleusGroup?.status === 'disabled') nuc.nucleusGroup.status = 'active';
  });
  syncNucleusSharedState(c, false);
  syncPuppetSharedState(c, false);
  renderApp();
  showNoticeToast('Descanso Longo (8h)', `PV/PE/cargas cheios, invocações e auras restauradas e Integridade 100% (+${recInt})!`, 'success');
}
function switchCharacter(id) { activateCharacterById(id); }
function cleanupLinksForDeletedChar(deletedId) {
  if (!deletedId) return;
  const groups = new Map();
  characters.forEach(ch => {
    if (!ch) return;
    if (ch.puppetLink?.masterId === deletedId) ch.puppetLink = { masterId: '' };
    const gid = ch.nucleusGroup?.groupId;
    if (gid) {
      if (!groups.has(gid)) groups.set(gid, []);
      groups.get(gid).push(ch);
    }
  });
  groups.forEach(members => {
    if (members.length <= 1) {
      members.forEach(m => { m.nucleusGroup = { groupId: '', isPrimary: false }; });
    }
  });
}
function duplicateCharacter() {
  const copy = JSON.parse(JSON.stringify(currentChar()));
  copy.id = 'char_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
  copy.name += ' (Cópia)';
  copy.puppetLink = { masterId: '' };
  copy.nucleusGroup = { groupId: '', isPrimary: false };
  copy.sharedRev = 0;
  characters.push(normalizeCharacter(copy)); currentId = copy.id; viewMode = 'sheet'; renderApp();
  showNoticeToast('Ficha duplicada', `${copy.name} criada.`, 'success');
}
function requestDeleteCharacter() {
  openConfirmOverlay('Excluir Ficha', `Excluir "${currentChar().name}"? Essa ação não pode ser desfeita.`, 'doDeleteCharacter()');
}
function doDeleteCharacter() {
  const delId = currentId;
  characters = characters.filter(x => x.id !== delId);
  cleanupLinksForDeletedChar(delId);
  if (characters.length > 0) {
    currentId = characters[0].id;
    viewMode = 'sheet';
  } else {
    currentId = null;
    viewMode = 'home';
  }
  saveCharacters({ skipSync: true });
  renderApp();
}
function exportSingleJSON() {
  const c = currentChar();
  downloadJSON({ system: 'Feiticeiros & Maldições v3.4', exportedAt: new Date().toISOString(), character: c }, `${c.name.toLowerCase().replace(/[^a-z0-9]+/gi, '_') || 'ficha'}.fem.json`);
}
function exportAllJSON() {
  downloadJSON({ system: 'Feiticeiros & Maldições v3.4', exportedAt: new Date().toISOString(), characters, folders }, 'backup_todas_fichas_fem.json');
}
function downloadJSON(data, filename) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click();
}
function importJSON(ev) {
  const file = ev.target.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try { handleImportedPayload(JSON.parse(e.target.result), file.name); }
    catch { showNoticeToast('Erro ao importar', 'Arquivo JSON inválido.', 'error'); }
  };
  reader.readAsText(file);
  ev.target.value = '';
}

// ---------------- v2.4: UNIFORM GRADE, SHIELD PROPS, KITS, DOMAIN & DETAIL MODAL ----------------
function setUniformGrade(id) {
  const c = currentChar();
  if (!c) return;
  c.uniform = c.uniform || { modId: 'padrao', grade: 'comum', props: [] };
  c.uniform.grade = id;
  renderApp();
}

function toggleShieldPropIdx(i) {
  const c = currentChar();
  const p = SHIELD_PROPS[i]?.name;
  if (!c || !p) return;
  c.shield = c.shield || { id: 'nenhum', props: [] };
  c.shield.props = Array.isArray(c.shield.props) ? c.shield.props : [];
  const pos = c.shield.props.indexOf(p);
  if (pos >= 0) c.shield.props.splice(pos, 1);
  else c.shield.props.push(p);
  renderApp();
}

function removeKit(idx) {
  const c = currentChar();
  if (!c || !Array.isArray(c.kits)) return;
  c.kits.splice(idx, 1);
  renderApp();
}

function rollKitCheck(idx) {
  const c = currentChar();
  const calc = computeSheetFull(c);
  const k = (calc.kitsComputed || []).find(x => x.idx === idx);
  if (!k) return;
  rollExpression(`${k.name} (${k.skill})`, `1d20${fmtSign(k.rollBonus)}`);
}

function rollKitCraft(idx, costTier, cd) {
  const c = currentChar();
  const calc = computeSheetFull(c);
  const k = (calc.kitsComputed || []).find(x => x.idx === idx);
  if (!k) return;
  const total = rollExpression(`${k.name} — Criar ${k.craftType || 'Item'} C${costTier} (CD ${cd})`, `1d20${fmtSign(k.rollBonus)}`);
  if (typeof total === 'number') {
    const ok = total >= cd;
    const warn = costTier > k.maxCraftCost ? ` (acima da ref. C${k.maxCraftCost} do nív. ${calc.level})` : '';
    showNoticeToast(
      ok ? `Criação: Sucesso! (${total} vs CD ${cd})` : `Criação: Falha (${total} vs CD ${cd})`,
      `${k.name} • ${k.skill} (1d20${fmtSign(k.rollBonus)}) • ${k.craftType || 'Item'} C${costTier}${warn}`,
      ok ? 'success' : 'error'
    );
  }
}

function setKitBuffField(k, v) {
  const c = currentChar();
  if (!c) return;
  c.kitBuffs = c.kitBuffs || { armeiroWeapon: false, armeiroShield: false, armeiroMaestria: 0, cookMaestria: 0, mealProps: [] };
  c.kitBuffs[k] = v;
  renderApp();
}

function toggleCookMeal(name) {
  const c = currentChar();
  if (!c) return;
  c.kitBuffs = c.kitBuffs || { armeiroWeapon: false, armeiroShield: false, armeiroMaestria: 0, cookMaestria: 0, mealProps: [] };
  c.kitBuffs.mealProps = Array.isArray(c.kitBuffs.mealProps) ? c.kitBuffs.mealProps : [];
  const i = c.kitBuffs.mealProps.indexOf(name);
  if (i >= 0) c.kitBuffs.mealProps.splice(i, 1);
  else c.kitBuffs.mealProps.push(name);
  renderApp();
}

function applyCookInstant(kind) {
  const c = currentChar();
  if (!c) return;
  const calc = computeSheetFull(c);
  const cookM = calc.kitBuffsCalc?.cookM || calc.maestria;
  if (kind === 'pv') {
    const amt = 5 * cookM;
    c.pvTemp = (parseInt(c.pvTemp || 0, 10) || 0) + amt;
    renderApp();
    showNoticeToast('Refeição Revigorante', `+${amt} PV Temporários adicionados (5 × Maestria ${cookM}).`, 'success');
  } else if (kind === 'pe') {
    const amt = 2 * cookM;
    c.peTemp = (parseInt(c.peTemp || 0, 10) || 0) + amt;
    renderApp();
    showNoticeToast('Refeição Energética', `+${amt} PE Temporários adicionados (2 × Maestria ${cookM}).`, 'success');
  } else if (kind === 'alma') {
    const amt = 5 * cookM;
    c.integridadeTemp = (parseInt(c.integridadeTemp || 0, 10) || 0) + amt;
    renderApp();
    showNoticeToast('Refeição Cativante', `+${amt} Integridade Temporária adicionada (5 × Maestria ${cookM}).`, 'success');
  }
}

function setDomainCostOverride(v) {
  const c = currentChar();
  if (!c) return;
  getActiveTechObj(c).domainCostOverride = (v === '' || v === null || v === undefined) ? null : Math.max(0, parseInt(v, 10) || 0);
  renderApp();
}

function toggleDomainFlag(k) {
  const c = currentChar();
  if (!c) return;
  const actT = getActiveTechObj(c);
  actT[k] = !actT[k];
  renderApp();
}

function adjustDomainSize(delta) {
  const c = currentChar();
  if (!c) return;
  const actT = getActiveTechObj(c);
  const next = clamp((parseFloat(actT.domainSizeDelta || 0) || 0) + delta, -6, 18);
  actT.domainSizeDelta = Math.round(next * 10) / 10;
  renderApp();
}

function resetDomainSize() {
  const c = currentChar();
  if (!c) return;
  getActiveTechObj(c).domainSizeDelta = 0;
  renderApp();
}

function getTargetDomainTechObj(c, mode = 'view') {
  const all = [c.technique, ...(Array.isArray(c.extraTechniques) ? c.extraTechniques : [])].filter(Boolean);
  const activeView = getActiveTechObj(c);
  if (mode === 'active') return all.find(tk => tk.domainActive) || activeView;
  if (mode === 'burnout') {
    if ((parseInt(activeView?.domainBurnout || 0, 10) || 0) > 0) return activeView;
    return all.find(tk => (parseInt(tk.domainBurnout || 0, 10) || 0) > 0) || activeView;
  }
  return activeView;
}

function activateDomain() {
  const c = currentChar();
  if (!c) return;
  const dm = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c)).domain;
  const actT = getActiveTechObj(c);
  [c.technique, ...(Array.isArray(c.extraTechniques) ? c.extraTechniques : [])].forEach(tk => {
    if (tk && tk !== actT) {
      tk.domainActive = false;
      tk.domainRound = 0;
    }
  });
  const spendRes = spendCharPE(c, dm.peCost);
  const hadEnough = !spendRes.deficit;
  actT.domainActive = true;
  actT.domainRound = 1;
  actT.domainBurnout = 0;
  renderApp();
  showNoticeToast(
    hadEnough ? 'Expansão de Domínio Ativada!' : 'Domínio Ativado (PE Insuficiente)',
    `${dm.name || dm.type} • -${dm.peCost} PE • Duração padrão: ${dm.duration} rod.${hadEnough ? '' : ' (PE zerado — controle manual livre).'}`,
    hadEnough ? 'success' : 'info'
  );
}

function deactivateDomain() {
  const c = currentChar();
  if (!c) return;
  const dm = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c)).domain;
  const domT = getTargetDomainTechObj(c, 'active');
  domT.domainActive = false;
  domT.domainRound = 0;
  domT.domainBurnout = dm.burnoutTurns;
  renderApp();
  showNoticeToast(
    'Domínio Encerrado',
    `Exaustão de Técnica: ${dm.burnoutTurns} turno(s) (LB p. 211). Use "Curar (-4 PE / 2 ER)" se tiver Energia Reversa.`,
    'info'
  );
}

function advanceDomainRound() {
  const c = currentChar();
  if (!c) return;
  const dm = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c)).domain;
  const domT = getTargetDomainTechObj(c, 'active');
  domT.domainRound = (parseInt(domT.domainRound || 1, 10) || 1) + 1;
  renderApp();
  if (domT.domainRound > dm.duration) {
    showNoticeToast(
      'Duração Padrão Excedida',
      `Rodada ${domT.domainRound}/${dm.duration}: você pode manter manualmente ou clicar em "Encerrar".`,
      'info'
    );
  }
}

function stepDomainBurnout(delta) {
  const c = currentChar();
  if (!c) return;
  const domT = getTargetDomainTechObj(c, 'burnout');
  domT.domainBurnout = Math.max(0, (parseInt(domT.domainBurnout || 0, 10) || 0) + delta);
  renderApp();
}

function healDomainBurnout() {
  const c = currentChar();
  if (!c) return;
  const calc = computeSheetFull(c);
  const hasER = (calc.aptLevels?.reversa || 0) > 0 || (c.aptitudes || []).some(a => a && a.active !== false && /energia reversa/i.test(a.name || '')) || !!c.trainings?.energia_reversa?.[4];
  const cost = 4; // 2 ER = 4 PE (LB p. 291)
  const availPE = (c.peCur || 0) + (c.peTemp || 0);
  if (availPE < cost) {
    showNoticeToast('PE insuficiente', `Curar Exaustão de Técnica custa ${cost} PE (2 ER). Você tem ${c.peCur || 0} PE${c.peTemp ? ` (+${c.peTemp} Temp)` : ''}.`, 'error');
    return;
  }
  const spendRes = spendCharPE(c, cost);
  getTargetDomainTechObj(c, 'burnout').domainBurnout = 0;
  renderApp();
  const tempNote = spendRes.fromTemp > 0 ? `, ${spendRes.fromTemp} Temp` : '';
  showNoticeToast('Exaustão Curada!', `Exaustão de técnica removida via Energia Reversa (-${cost} PE / 2 ER${tempNote})${hasER ? '' : ' — aviso: personagem sem aptidão de Energia Reversa registrada'}.`, hasER ? 'success' : 'info');
}

function rollDomainClash() {
  const c = currentChar();
  if (!c) return;
  const dm = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c)).domain;
  const mode = (globalRollMode === 'normal' && dm.treinoClashAdv) ? 'adv' : null;
  rollExpression(`Confronto de Domínio (${dm.name || dm.type})`, `1d20${fmtSign(dm.clashBonus)}`, mode);
}

function rollDomainEnvDamage() {
  const c = currentChar();
  if (!c) return;
  const dm = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c)).domain;
  rollExpression(`Dano Ambiental (${dm.name || dm.type})`, dm.tables.envDmg, 'normal');
}

function openDomainEffectsEditor() {
  openUniversalEditor('domainEffects', 0);
}

const WEAPON_PROP_CODES = {
  A: { name: 'Arremesso', desc: 'Pode ser arremessada (usa FOR ou DES conforme regra — LB p. 146).' },
  D: { name: 'Duas Mãos', desc: 'Requer as duas mãos para empunhar e atacar.' },
  E: { name: 'Estendida (Alcance)', desc: 'Aumenta o alcance corpo-a-corpo em +1,5m.' },
  F: { name: 'Fina', desc: 'Permite usar Destreza (DES) em vez de Força (FOR) para ataque e dano.' },
  L: { name: 'Leve', desc: 'Fácil de manusear; ideal para combate com duas armas.' },
  M: { name: 'Marcial', desc: 'Arma marcial (exige maestria em armas marciais ou na arma).' },
  P: { name: 'Pesada', desc: 'Arma massiva; criaturas pequenas sofrem desvantagem ao empunhá-la.' },
  R: { name: 'Recarga', desc: 'Exige recarregar entre disparos conforme a descrição da arma.' },
  V: { name: 'Versátil', desc: 'Pode ser empunhada com 1 ou 2 mãos (usa o dano maior em duas mãos).' },
  Ar: { name: 'Arremesso', desc: 'Pode ser arremessada usando o alcance indicado.' },
  '2M': { name: 'Duas Mãos', desc: 'Exige ambas as mãos para ser empunhada em combate.' },
  Especial: { name: 'Especial', desc: 'Possui regras próprias descritas na tabela de armas do Livro Básico.' },
  'Grau Especial': { name: 'Grau Especial', desc: 'Ferramenta amaldiçoada de Grau Especial com efeito único (LB pp. 173–175).' }
};

function decodeWeaponPropCodes(propsStr) {
  if (!propsStr || propsStr === '-') return [];
  const bracketTokens = [];
  const cleaned = String(propsStr).replace(/\[([^\]]+)\]/g, (_, inner) => {
    bracketTokens.push(`[${inner.trim()}]`);
    return '';
  });
  const rawTokens = cleaned.split(/[|,;]+/).map(s => s.trim()).filter(Boolean);
  const out = [];
  rawTokens.forEach(tok => {
    const code = tok.split(/[\s(:]/)[0];
    if (WEAPON_PROP_CODES[code]) {
      out.push({ code: tok, name: WEAPON_PROP_CODES[code].name, desc: WEAPON_PROP_CODES[code].desc });
    } else if (WEAPON_PROP_CODES[tok]) {
      out.push({ code: tok, name: WEAPON_PROP_CODES[tok].name, desc: WEAPON_PROP_CODES[tok].desc });
    } else {
      out.push({ code: tok, name: tok, desc: 'Propriedade especial / descritiva da arma.' });
    }
  });
  bracketTokens.forEach(bt => {
    out.push({ code: bt, name: 'Alcance', desc: 'Alcance curto/longo em metros (LB p. 146).' });
  });
  return out;
}

function detectScalingBadge(text) {
  const txt = String(text || '').toLowerCase();
  const mSpec = txt.match(/n[íi]vel de (lutador|especialista em combate|especialista em t[ée]cnica|controlador|suporte|restringido)/);
  if (mSpec) return { label: `Escala: Nível de ${mSpec[1]}`, cls: 'gold' };
  if (/n[íi]vel de personagem|a cada \d+ n[íi]veis|nos n[íi]veis \d+|n[íi]vel \d+/.test(txt)) {
    return { label: 'Escala: Nível de Personagem', cls: 'cyan' };
  }
  return null;
}

function closeDetailModal() {
  const bd = document.getElementById('detailModalBackdrop');
  if (bd) bd.classList.remove('open');
}

function openDetailModal(kind, refA, refB) {
  const c = currentChar();
  const calc = c ? computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c)) : null;
  let title = 'Detalhes';
  let pills = [];
  let meta = [];
  let desc = '';
  let sections = [];
  let actions = [];

  const metaCell = (k, v) => `<div class="detail-meta-cell"><div class="k">${esc(k)}</div><div class="v">${esc(v)}</div></div>`;
  const addSection = (t, bodyHtml) => {
    if (bodyHtml) sections.push(`<div class="detail-section"><div class="detail-section-title">${esc(t)}</div>${bodyHtml}</div>`);
  };

  if (kind === 'weapon' && c && c.weapons[refA]) {
    const w = c.weapons[refA];
    const r = computeWeaponRoll(w, c, calc);
    const gDef = (typeof WEAPON_GRADES !== 'undefined' && WEAPON_GRADES.find(g => g.id === (w.grade || 'comum'))) || null;
    title = w.name;
    pills = [
      w.cat ? `<span class="pill">${esc(w.cat)}</span>` : '',
      w.group ? `<span class="pill cyan">${esc(w.group)}</span>` : '',
      (gDef && gDef.id !== 'comum') ? `<span class="pill gold">${esc(gDef.name)}</span>` : '',
      w.hasMaestria === false ? '<span class="pill red">Sem Maestria</span>' : '',
      w.equipped ? '<span class="pill green">Equipada</span>' : '<span class="pill">Guardada</span>',
      r.isManual ? '<span class="pill gold">Dano Manual</span>' : ''
    ].filter(Boolean);
    meta = [
      metaCell('Acerto', `1d20${fmtSign(r.hitBonus)}`),
      metaCell('Dano Efetivo', r.displayDmg),
      metaCell('Dano Crítico', r.critDmgFormula || '-'),
      metaCell('Dano Base / Auto', `${w.dmg} / ${r.autoDmgFormula}`),
      metaCell('Margem Crítico', `${r.crit}`),
      metaCell('Tipo de Dano', r.effectiveType || w.type || '-'),
      metaCell('Atrib. / Perícia', `${(r.attrKey || w.attr || 'for').toUpperCase()} / ${r.skillUsed || w.skill || 'Luta'}`)
    ];
    if (r.secondaryDmgFormula) meta.push(metaCell('Duas Mãos (2M)', r.secondaryDmgFormula));
    const decoded = decodeWeaponPropCodes(w.props);
    if (decoded.length) {
      addSection('Propriedades da Arma', decoded.map(d => `<div style="margin-bottom:4px;"><b>${esc(d.code)} (${esc(d.name)}):</b> <span class="muted">${esc(d.desc)}</span></div>`).join(''));
    }
    const effPropNames = Array.isArray(r.propsEffective) && r.propsEffective.length ? r.propsEffective : (w.cursedProps || []);
    const cProps = effPropNames.map(pn => ({ ...(WEAPON_PROPS.find(p => p.name === pn) || { name: pn, desc: 'Propriedade amaldiçoada personalizada.' }), fromManejo: pn === r.manejoInfo?.freeCursedProp && !(w.cursedProps || []).includes(pn) }));
    if (cProps.length) {
      addSection('Propriedades Amaldiçoadas Ativas (LB pp. 174–175)', cProps.map(p => `<div style="margin-bottom:4px;"><span class="pill ${p.fromManejo ? 'gold' : 'cyan'}">${esc(p.name)}${p.fromManejo ? ' ★ Manejo' : ''}</span> <span class="muted">${esc(p.desc)}</span></div>`).join(''));
    }
    if (r.hitBreakdown?.length) addSection('Cálculo de Acerto', `<div class="muted">${esc(r.hitBreakdown.join(' • '))}</div>`);
    if (r.dmgBreakdown?.length) addSection('Cálculo de Dano', `<div class="muted">${esc(r.dmgBreakdown.join(' • '))}</div>`);
    if (r.breakdown?.length) addSection('Outros Bônus Conectados', `<div class="muted">${esc(r.breakdown.join(' • '))}</div>`);
    desc = w.desc || 'Arma cadastrada na ficha. Todos os bônus de grau, atributos, propriedades, talentos, habilidades, técnicas e kits são somados automaticamente.';
    actions = [
      `<button class="small cyan" onclick="rollWeaponAttack(${refA})">🎲 Atacar</button>`,
      `<button class="small primary" onclick="rollWeaponDamage(${refA}, false)">🎲 Dano</button>`,
      `<button class="small gold" onclick="closeDetailModal(); rollWeaponCrit(${refA})">💥 Crítico</button>`,
      (r.propsEffective || []).includes('Afiada') ? `<button class="small crimson" onclick="rollExpression('${escAttr(w.name)} (Sangramento Afiada)', '${calc.maestria || 2}d6', 'normal')">🩸 Sangr. ${calc.maestria || 2}d6</button>` : '',
      `<button class="small" onclick="closeDetailModal(); openWeaponPropsScreen(${refA})">Propriedades</button>`,
      `<button class="small" onclick="closeDetailModal(); openWeaponEditor(${refA})">Editar</button>`
    ];
  } else if (kind === 'talent' && c && c.talents[refA]) {
    const t = c.talents[refA];
    const cat = (window.CATALOG?.talents || []).find(x => x.name === t.name);
    title = t.name;
    desc = t.desc || cat?.desc || '';
    const sc = detectScalingBadge(desc);
    pills = [
      t.isCustom ? '<span class="pill gold">Criado</span>' : '<span class="pill cyan">Talento</span>',
      t.active === false ? '<span class="pill">Inativo</span>' : '<span class="pill green">Ativo</span>',
      sc ? `<span class="pill ${sc.cls}">${esc(sc.label)}</span>` : ''
    ].filter(Boolean);
    if (t.choice || t.choice2 || t.choice3 || t.choice4) meta.push(metaCell('Escolha', [t.choice, t.choice2, t.choice3, t.choice4].filter(Boolean).join(', ')));
    if (cat?.prereq) meta.push(metaCell('Pré-requisito (Ref.)', cat.prereq));
    addSection('Aprimoramentos Automáticos', renderEffectBadges(resolveItemEffects('talent', t, c.spec)));
    const tResBtn = (t.resourceActionMode && (t.actionFormula || t.secondaryTempFormula)) ? (() => {
      const rm = t.resourceActionMode;
      const cls = rm === 'pvTemp' ? 'gold' : rm === 'peTemp' ? 'cyan' : 'success';
      const lbl = rm === 'peTemp' ? '⚡ +PE Temp' : rm === 'pvTemp' ? '🛡️ +PV Temp' : rm === 'heal' ? '💚 Curar' : '💚🛡️ Curar+Temp';
      return `<button class="small ${cls}" onclick="useCustomResourceItem('talent', ${refA})">${lbl} ${esc(t.actionFormula || t.secondaryTempFormula)}</button>`;
    })() : '';
    actions = [tResBtn, `<button class="small" onclick="closeDetailModal(); openUniversalEditor('talent', ${refA})">Editar</button>`].filter(Boolean);
  } else if (kind === 'specAbility' && c && c.specAbilities[refA]) {
    const sa = c.specAbilities[refA];
    const spKey = sa.spec || c.spec;
    const cat = ((window.CATALOG?.specAbilities || {})[spKey] || []).find(x => x.name === sa.name);
    title = sa.name;
    desc = sa.desc || cat?.desc || '';
    const sc = detectScalingBadge(desc);
    pills = [
      `<span class="pill crimson">${esc(spKey)}</span>`,
      sa.isCustom ? '<span class="pill gold">Criado</span>' : '',
      sa.active === false ? '<span class="pill">Inativo</span>' : '<span class="pill green">Ativo</span>',
      sc ? `<span class="pill ${sc.cls}">${esc(sc.label)}</span>` : ''
    ].filter(Boolean);
    meta = [
      metaCell('Custo', sa.cost || '-'),
      metaCell('Usos', `${sa.curUses || 0} / ${sa.maxUses || '∞'}`)
    ];
    if (sa.choice || sa.choice2 || sa.choice3) meta.push(metaCell('Escolha', [sa.choice, sa.choice2, sa.choice3].filter(Boolean).join(', ')));
    if (cat?.prereq) meta.push(metaCell('Pré-requisito (Ref.)', cat.prereq));
    addSection('Aprimoramentos Automáticos', renderEffectBadges(resolveItemEffects('specAbility', sa, spKey)));
    const saResBtn = (sa.resourceActionMode && (sa.actionFormula || sa.secondaryTempFormula)) ? (() => {
      const rm = sa.resourceActionMode;
      const cls = rm === 'pvTemp' ? 'gold' : rm === 'peTemp' ? 'cyan' : 'success';
      const lbl = rm === 'peTemp' ? '⚡ +PE Temp' : rm === 'pvTemp' ? '🛡️ +PV Temp' : rm === 'heal' ? '💚 Curar' : '💚🛡️ Curar+Temp';
      return `<button class="small ${cls}" onclick="useCustomResourceItem('specAbility', ${refA})">${lbl} ${esc(sa.actionFormula || sa.secondaryTempFormula)}</button>`;
    })() : '';
    actions = [saResBtn, `<button class="small" onclick="closeDetailModal(); openUniversalEditor('specAbility', ${refA})">Editar</button>`].filter(Boolean);
  } else if (kind === 'baseAbility' && c) {
    const spDef = SPECS[refA];
    const ba = spDef?.baseAbilities?.[refB];
    if (ba) {
      const spLv = calc.specLevels?.[refA] || 0;
      const unlocked = spLv >= ba.minLv;
      title = ba.name;
      desc = ba.desc || '';
      const sc = detectScalingBadge(desc);
      pills = [
        `<span class="pill crimson">${esc(refA)}</span>`,
        `<span class="pill ${unlocked ? 'green' : 'gold'}">${unlocked ? `Desbloqueada (Nív. ${ba.minLv}) ✓` : `Ref. Nível ${ba.minLv}`}</span>`,
        sc ? `<span class="pill ${sc.cls}">${esc(sc.label)}</span>` : ''
      ].filter(Boolean);
      meta = [
        metaCell('Nível da Especialização', `${spLv}`),
        metaCell('Nível de Personagem', `${calc.level}`)
      ];
    }
  } else if (kind === 'combatStyle') {
    const cs = COMBAT_STYLES_DEF[refA];
    if (cs) {
      const sc = calc.level >= 16 ? 4 : calc.level >= 12 ? 3 : calc.level >= 8 ? 2 : calc.level >= 4 ? 1 : 0;
      title = cs.name;
      desc = cs.desc;
      pills = [
        '<span class="pill cyan">Estilo de Combate</span>',
        '<span class="pill green">Escala: Nível de Personagem</span>'
      ];
      meta = [
        metaCell('Nível do Personagem', `${calc.level}`),
        metaCell('Escalamento Atual', cs.badge ? cs.badge(sc) : '-')
      ];
    }
  } else if (kind === 'fundamento') {
    const f = FUNDAMENTOS_DEF[refA];
    if (f) {
      const isOn = (c?.originChoices?.fundamentos || []).includes(f.name);
      title = f.name;
      desc = f.desc;
      pills = [
        '<span class="pill cyan">Fundamento de Feitiçaria</span>',
        `<span class="pill gold">${esc(f.cost)}</span>`,
        isOn ? '<span class="pill green">Ativo na Ficha</span>' : '<span class="pill">Não Selecionado</span>'
      ];
      actions = [`<button class="small ${isOn ? 'danger' : 'primary'}" onclick="toggleFundamento('${escAttr(f.name)}'); openDetailModal('fundamento', ${refA})">${isOn ? 'Desativar' : 'Ativar'}</button>`];
    }
  } else if (kind === 'techSkill' && c && c.technique.skills[refA]) {
    const sk = c.technique.skills[refA];
    const dInfo = computeTechSkillDamage(sk, c, calc);
    const costInfo = computeTechSkillEffectiveCost(sk, c, calc);
    const hasActionFormula = !!(dInfo.dmgFormula || (dInfo.resourceMode === 'healAndPvTemp' && sk.secondaryTempFormula));
    const shownFormula = dInfo.dmgFormula || sk.secondaryTempFormula || '';
    const rm = dInfo.resourceMode;
    const actCls = rm === 'heal' || rm === 'healOverflowTemp' || rm === 'healAndPvTemp' ? 'success' : rm === 'pvTemp' ? 'gold' : rm === 'peTemp' ? 'cyan' : 'primary';
    const actLbl = rm === 'heal' ? '💚 Curar' : rm === 'healOverflowTemp' ? '💚🛡️ Curar+Temp' : rm === 'healAndPvTemp' ? '💚🛡️ Curar+Temp' : rm === 'pvTemp' ? '🛡️ +PV Temp' : rm === 'peTemp' ? '⚡ +PE Temp' : '🎲 Dano';
    title = sk.name;
    desc = sk.desc || '';
    const sc = detectScalingBadge(desc);
    pills = [
      `<span class="pill cyan">Nível ${sk.level ?? 0}</span>`,
      `<span class="pill">${esc(sk.type || 'Dano')}</span>`,
      sk.isMarca ? '<span class="pill gold">Marca Registrada</span>' : '',
      dInfo.isManual ? '<span class="pill gold">Dano Manual</span>' : '',
      sc ? `<span class="pill ${sc.cls}">${esc(sc.label)}</span>` : ''
    ].filter(Boolean);
    meta = [
      metaCell(`Custo ${costInfo.resLabel}`, `${costInfo.finalCost} ${costInfo.resLabel}`),
      metaCell('Ação', sk.action || 'Comum'),
      metaCell('Alcance', sk.range || '-'),
      metaCell('Área', sk.area || '-')
    ];
    if (hasActionFormula) {
      meta.push(metaCell('Dano / Cura Efetivo', shownFormula));
      if (dInfo.autoDmgFormula && dInfo.isManual) meta.push(metaCell('Auto (sem override)', dInfo.autoDmgFormula));
    }
    if (dInfo.breakdown?.length) {
      addSection('Composição do Dano / Bônus', `<div class="muted">${esc(dInfo.breakdown.join(' • '))}</div>`);
    }
    addSection('Aprimoramentos Automáticos', renderEffectBadges(resolveItemEffects('techSkill', sk, c.spec)));
    actions = [
      `<button class="small gold" onclick="useTechSkill(${refA}, ${costInfo.finalCost})">Usar (-${costInfo.finalCost} ${costInfo.resLabel})</button>`,
      hasActionFormula ? `<button class="small ${actCls}" onclick="rollTechSkillDmg(${refA})">${actLbl} ${esc(shownFormula)}</button>` : '',
      `<button class="small" onclick="closeDetailModal(); openUniversalEditor('techSkill', ${refA})">Editar</button>`
    ].filter(Boolean);
  } else if (kind === 'aptitude' && c && c.aptitudes[refA]) {
    const a = c.aptitudes[refA];
    const cat = (window.CATALOG?.aptitudes || []).find(x => x.name === a.name);
    title = a.name;
    desc = a.desc || cat?.desc || '';
    pills = [
      `<span class="pill cyan">${esc(a.category || cat?.category || 'Aptidão')}</span>`,
      a.active === false ? '<span class="pill">Inativa</span>' : '<span class="pill green">Ativa</span>'
    ];
    if (cat?.prereq) meta.push(metaCell('Pré-requisito (Ref.)', cat.prereq));
    addSection('Aprimoramentos Automáticos', renderEffectBadges(resolveItemEffects('aptitude', a, c.spec)));
    const aResBtn = (a.resourceActionMode && (a.actionFormula || a.secondaryTempFormula)) ? (() => {
      const rm = a.resourceActionMode;
      const cls = rm === 'pvTemp' ? 'gold' : rm === 'peTemp' ? 'cyan' : 'success';
      const lbl = rm === 'peTemp' ? '⚡ +PE Temp' : rm === 'pvTemp' ? '🛡️ +PV Temp' : rm === 'heal' ? '💚 Curar' : '💚🛡️ Curar+Temp';
      return `<button class="small ${cls}" onclick="useCustomResourceItem('aptitude', ${refA})">${lbl} ${esc(a.actionFormula || a.secondaryTempFormula)}</button>`;
    })() : '';
    actions = [aResBtn, `<button class="small" onclick="closeDetailModal(); openUniversalEditor('aptitude', ${refA})">Editar</button>`].filter(Boolean);
  } else if (kind === 'item' && c && c.inventory[refA]) {
    const it = c.inventory[refA];
    const cat = (window.CATALOG?.specialItems || []).find(x => x.name === it.name);
    title = it.name;
    desc = it.desc || cat?.desc || '';
    pills = [
      `<span class="pill">${esc(it.cat || cat?.cat || 'Item')}</span>`,
      it.equipped ? '<span class="pill green">Equipado</span>' : '<span class="pill">Mochila</span>'
    ];
    meta = [
      metaCell('Quantidade', `${it.qty || 1}`),
      metaCell('Espaços', `${it.spaces ?? 1}`),
      metaCell('Custo', `${it.cost ?? 1}`)
    ];
    addSection('Aprimoramentos Automáticos', renderEffectBadges(resolveItemEffects('item', it, c.spec)));
    actions = [`<button class="small" onclick="closeDetailModal(); openUniversalEditor('item', ${refA})">Editar</button>`];
  } else if (kind === 'kit' && c) {
    const rawK = (c.kits || [])[refA];
    const kObj = typeof rawK === 'string' ? { name: rawK, active: true } : rawK;
    const kc = (calc.kitsComputed || []).find(x => x.idx === refA);
    if (kObj) {
      title = kObj.name;
      desc = kc?.desc || kObj.desc || '';
      pills = [
        `<span class="pill cyan">${esc(kc?.skill || kObj.skill || 'Ofício')}</span>`,
        kObj.isCustom ? '<span class="pill gold">Criado</span>' : '<span class="pill">Livro Básico</span>',
        kObj.active === false ? '<span class="pill">Inativo</span>' : '<span class="pill green">Ativo (Maestria Auto)</span>'
      ];
      if (kc) {
        meta = [
          metaCell('Bônus de Rolagem', fmtSign(kc.rollBonus)),
          metaCell('Limite Ref. (Nív.)', `Até Custo ${kc.maxCraftCost}`),
          metaCell('Tipo de Criação', kc.craftType || 'Geral')
        ];
        if (kc.craftCds?.length) {
          addSection('CDs de Criação (Interlúdio)', `<div class="muted">${kc.craftCds.map((cd, ci) => `<b>Custo ${ci + 1}:</b> CD ${cd}`).join(' • ')}</div>`);
        }
        addSection('Fontes do Bônus', `<div class="muted">${esc((kc.sources || []).join(' • '))}</div>`);
      }
      addSection('Aprimoramentos Automáticos', renderEffectBadges(resolveItemEffects('kit', kObj, c.spec)));
      actions = [
        kc ? `<button class="small cyan" onclick="rollKitCheck(${refA})">🎲 Rolar ${esc(kc.skill)}</button>` : '',
        kObj.isCustom ? `<button class="small" onclick="closeDetailModal(); openUniversalEditor('kit', ${refA})">Editar</button>` : ''
      ].filter(Boolean);
    }
  } else if (kind === 'uniformProp') {
    const p = UNIFORM_PROPS[refA];
    if (p) {
      const on = (c?.uniform?.props || []).includes(p.name);
      title = `Uniforme: ${p.name}`;
      desc = p.desc;
      pills = [
        '<span class="pill cyan">Propriedade de Uniforme</span>',
        on ? '<span class="pill green">Ativa no Uniforme</span>' : '<span class="pill">Não Aplicada</span>'
      ];
      actions = [`<button class="small ${on ? 'danger' : 'primary'}" onclick="toggleUniformPropIdx(${refA}); openDetailModal('uniformProp', ${refA})">${on ? 'Remover' : 'Ativar'}</button>`];
    }
  } else if (kind === 'shieldProp') {
    const p = SHIELD_PROPS[refA];
    if (p) {
      const on = (c?.shield?.props || []).includes(p.name);
      title = `Escudo: ${p.name}`;
      desc = p.desc;
      pills = [
        '<span class="pill cyan">Propriedade de Escudo</span>',
        on ? '<span class="pill green">Ativa no Escudo</span>' : '<span class="pill">Não Aplicada</span>'
      ];
      actions = [`<button class="small ${on ? 'danger' : 'primary'}" onclick="toggleShieldPropIdx(${refA}); openDetailModal('shieldProp', ${refA})">${on ? 'Remover' : 'Ativar'}</button>`];
    }
  } else if (kind === 'anatomy' && c && c.originChoices.anatomies[refA]) {
    const an = c.originChoices.anatomies[refA];
    title = an.name;
    desc = an.desc || '';
    pills = ['<span class="pill cyan">Anatomia</span>', an.active === false ? '<span class="pill">Inativa</span>' : '<span class="pill green">Ativa</span>'];
    if (an.choice) meta.push(metaCell('Escolha', an.choice));
    addSection('Aprimoramentos Automáticos', renderEffectBadges(resolveItemEffects('anatomy', an, c.spec)));
    actions = [`<button class="small" onclick="closeDetailModal(); openUniversalEditor('anatomy', ${refA})">Editar</button>`];
  } else if (kind === 'dadiva' && c && c.originChoices.dadivas[refA]) {
    const dv = c.originChoices.dadivas[refA];
    title = dv.name;
    desc = dv.desc || '';
    pills = ['<span class="pill gold">Dádiva do Céu</span>', dv.active === false ? '<span class="pill">Inativa</span>' : '<span class="pill green">Ativa</span>'];
    addSection('Aprimoramentos Automáticos', renderEffectBadges(resolveItemEffects('dadiva', dv, c.spec)));
    actions = [`<button class="small" onclick="closeDetailModal(); openUniversalEditor('dadiva', ${refA})">Editar</button>`];
  } else if (kind === 'shikiAction' && c && c.shikigamis[refA]) {
    const sh = c.shikigamis[refA];
    const act = sh.actionsList?.[refB];
    if (act) {
      const sc = computeShikigami(sh, calc);
      const ac = sc.actionsComputed?.[refB];
      title = `${act.name} — ${sh.name}`;
      desc = act.desc || '';
      pills = [
        `<span class="pill cyan">${esc(sh.grade || '4º Grau')}</span>`,
        `<span class="pill">${esc(act.actionType || 'Complexa')}</span>`,
        act.active === false ? '<span class="pill">Inativa</span>' : '<span class="pill green">Ativa</span>'
      ];
      meta = [
        metaCell('Alcance', act.range || '-'),
        metaCell('Tipo Dano', act.dmgType || '-'),
        metaCell('Acerto', ac?.hitBonus !== null && ac?.hitBonus !== undefined ? `1d20${fmtSign(ac.hitBonus)}` : 'N/A (TR)'),
        metaCell('Dano / Cura', ac?.dmgFormula || act.dmg || '-')
      ];
      if (ac?.breakdown?.length) {
        addSection('Composição do Cálculo', `<div class="muted">${esc(ac.breakdown.join(' • '))}</div>`);
      }
      addSection('Aprimoramentos Automáticos', renderEffectBadges(resolveItemEffects('shikiAction', act, c.spec, sh.grade)));
      actions = [
        (ac?.hitBonus !== null && ac?.hitBonus !== undefined) ? `<button class="small cyan" onclick="rollShikiActionHit(${refA}, ${refB})">🎲 Acerto</button>` : '',
        ac?.dmgFormula ? `<button class="small primary" onclick="rollShikiActionDmg(${refA}, ${refB})">🎲 Dano</button>` : '',
        `<button class="small" onclick="closeDetailModal(); openUniversalEditor('shikiAction', ${refB}, { shikiIdx: ${refA} })">Editar</button>`
      ].filter(Boolean);
    }
  } else if (kind === 'shikiFeature' && c && c.shikigamis[refA]) {
    const sh = c.shikigamis[refA];
    const feat = sh.featuresList?.[refB];
    if (feat) {
      title = `${feat.name} — ${sh.name}`;
      desc = feat.desc || '';
      pills = [
        `<span class="pill cyan">${esc(sh.grade || '4º Grau')}</span>`,
        '<span class="pill">Característica de Invocação</span>',
        feat.active === false ? '<span class="pill">Inativa</span>' : '<span class="pill green">Ativa</span>'
      ];
      addSection('Aprimoramentos Automáticos', renderEffectBadges(resolveItemEffects('shikiFeature', feat, c.spec, sh.grade)));
      actions = [`<button class="small" onclick="closeDetailModal(); openUniversalEditor('shikiFeature', ${refB}, { shikiIdx: ${refA} })">Editar</button>`];
    }
  } else if (kind === 'voto' && c && c.votos[refA]) {
    const v = c.votos[refA];
    title = v.name || 'Voto de Restrição';
    pills = [
      `<span class="pill">${esc(v.type || 'Voto Próprio')}</span>`,
      `<span class="pill ${v.status === 'Ativo' ? 'gold' : v.status === 'Quebrado' ? 'red' : ''}">${esc(v.status || 'Ativo')}</span>`
    ];
    meta = [metaCell('Partes Envolvidas', v.parties || 'Consigo mesmo')];
    desc = v.benefit || '';
    addSection('Condição / Restrição', `<div class="muted">${esc(v.condition || 'Não especificada.')}</div>`);
    addSection('Penalidade por Quebra', `<div class="muted">${esc(v.penalty || 'Não especificada.')}</div>`);
    const vEffs = (v.effects || []).filter(e => e.type && e.type !== 'none');
    addSection('Modificadores Automáticos', vEffs.length ? renderEffectBadges(vEffs.map(e => ({ ...e, type: ['ca', 'rd', 'pvMax', 'peMax', 'vigorBonus', 'movimento', 'iniciativa', 'atencao', 'cdBonus'].includes(e.type) ? 'derived' : e.type, target: ['ca', 'rd', 'pvMax', 'peMax', 'vigorBonus', 'movimento', 'iniciativa', 'atencao', 'cdBonus'].includes(e.type) ? e.type : e.target }))) : '<span class="small-text">Apenas registro narrativo.</span>');
  } else if (kind === 'domain' && c && calc) {
    const dm = calc.domain;
    const t = getActiveTechObj(c);
    title = dm.name || 'Expansão de Domínio';
    desc = t.domainDesc || 'Regras gerais de Expansão de Domínio (LB pp. 211–213, 265–268 e 358).';
    pills = [
      `<span class="pill cyan">${esc(dm.type)}</span>`,
      `<span class="pill gold">Apt. Domínio Nív. ${dm.domTier}</span>`,
      dm.active ? `<span class="pill crimson">ATIVO • Rod. ${dm.round}/${dm.duration}</span>` : (dm.burnout > 0 ? `<span class="pill gold">Exaustão: ${dm.burnout}t</span>` : '<span class="pill">Inativo</span>')
    ];
    meta = [
      metaCell('Custo PE', `${dm.peCost} PE (base ${dm.basePeCost})`),
      metaCell('Duração Padrão', `${dm.duration} rodada(s)`),
      metaCell('Área', dm.areaText),
      metaCell('Barreira PV', dm.hasBarrier ? `Ext ${dm.barrierExtPV} / Int ${dm.barrierIntPV}${dm.barrierRD ? ` (RD ${dm.barrierRD})` : ''}` : 'Sem Barreira'),
      metaCell('Confronto', `1d20${fmtSign(dm.clashBonus)}${dm.treinoClashAdv ? ' (Vant.)' : ''}`),
      metaCell('Exaustão', `${dm.burnoutTurns} turno(s)`)
    ];
    const activeFlags = [];
    if (t.domainAmpDmg) activeFlags.push(`+Dano Téc. (+${dm.tables.ampDmg.dice}d +${dm.tables.ampDmg.flat})`);
    if (t.domainAmpCD) activeFlags.push(`+CD (+${dm.tables.ampCD})`);
    if (t.domainAmpIgnoreRD) activeFlags.push(`Ignora RD (${dm.tables.ampIgnoreRD})`);
    if (t.domainEnvDmg) activeFlags.push(`Ambiental Dano (${dm.tables.envDmg})`);
    if (t.domainEnvSlow) activeFlags.push(`Lentidão (-${dm.tables.envSlow}m)`);
    if (t.domainEnvCond) activeFlags.push(`Condições (${dm.tables.envCond})`);
    addSection('Efeitos de Amplificação & Ambientais Marcados', activeFlags.length ? activeFlags.map(f => `<span class="pill crimson" style="margin:2px;">${esc(f)}</span>`).join(' ') : '<span class="small-text">Nenhum efeito marcado.</span>');
    addSection('Efeitos Extras Personalizados', renderEffectBadges(t.domainEffects || []));
    addSection('Composição do Confronto', `<div class="muted">Apt. Domínio (${dm.aptDom}) + Apt. Expansão (${dm.domainExpAptCount}) + Treino (${dm.treinoClash})</div>`);
    actions = [
      dm.active
        ? `<button class="small danger" onclick="deactivateDomain(); closeDetailModal()">Encerrar Domínio</button>`
        : `<button class="small primary" onclick="activateDomain(); closeDetailModal()">⚡ Expandir (-${dm.peCost} PE)</button>`,
      `<button class="small cyan" onclick="rollDomainClash()">🎲 Confronto</button>`,
      `<button class="small" onclick="closeDetailModal(); openDomainEffectsEditor()">Efeitos Extras</button>`
    ];
  } else if (kind === 'catalog') {
    const it = (window.CATALOG?.[refA] || [])[refB];
    if (it) {
      title = it.name;
      desc = it.desc || it.basicDesc || '';
      pills = [
        it.category || it.cat || it.source || it.actionType ? `<span class="pill">${esc(it.category || it.cat || it.source || it.actionType)}</span>` : '',
        it.level !== undefined ? `<span class="pill cyan">Nível ${it.level}</span>` : '',
        it.grade ? `<span class="pill gold">${esc(it.grade)}</span>` : '',
        it.prereq ? `<span class="pill gold">Req: ${esc(it.prereq)}</span>` : ''
      ].filter(Boolean);
      if (it.dmg) meta.push(metaCell('Dano', it.dmg));
      if (it.crit) meta.push(metaCell('Crítico', `${it.crit}`));
      if (it.cost !== undefined && it.cost !== null) meta.push(metaCell('Custo', `${it.cost}`));
      if (it.oficio || it.skill) meta.push(metaCell('Ofício / Perícia', it.oficio || it.skill));
      if (it.domainName) meta.push(metaCell('Expansão de Domínio', `${it.domainName} (${it.domainType || 'Completa'})`));
      if (it.props) {
        const dec = decodeWeaponPropCodes(it.props);
        addSection('Propriedades', dec.map(d => `<div style="margin-bottom:4px;"><b>${esc(d.code)} (${esc(d.name)}):</b> <span class="muted">${esc(d.desc)}</span></div>`).join(''));
      }
      if (it.craftCds?.length) {
        addSection('CDs de Criação (Interlúdio)', `<div class="muted">${it.craftCds.map((cd, ci) => `<b>C${ci + 1}:</b> CD ${cd}`).join(' • ')}</div>`);
      }
      if (it.attrs) {
        addSection('Atributos da Invocação', `<div class="muted">FOR ${it.attrs.for} • DES ${it.attrs.des} • CON ${it.attrs.con} • INT ${it.attrs.int} • SAB ${it.attrs.sab} • CAR ${it.attrs.car}</div>`);
      }
      if (it.skills?.length) {
        addSection(`Habilidades Incluídas (${it.skills.length})`, it.skills.map(s => `<div style="margin-bottom:3px;"><span class="pill cyan">Nív ${s.level ?? 0}</span> <b>${esc(s.name)}</b></div>`).join(''));
      }
      if (it.domainDesc) {
        addSection(`Domínio: ${it.domainName || 'Expansão'}`, `<div class="muted">${esc(it.domainDesc)}</div>`);
      }
      if (it.actionsList?.length) {
        addSection('Ações', it.actionsList.map(a => `<div style="margin-bottom:4px;"><b>${esc(a.name)}</b> (${esc(a.actionType || 'Complexa')}${a.dmg ? ` • ${esc(a.dmg)}` : ''}): <span class="muted">${esc(a.desc || '')}</span></div>`).join(''));
      }
      if (it.featuresList?.length) {
        addSection('Características', it.featuresList.map(f => `<div style="margin-bottom:4px;"><b>${esc(f.name)}:</b> <span class="muted">${esc(f.desc || '')}</span></div>`).join(''));
      }
    }
  } else if (kind === 'ally' && c && calc && (calc.allies || [])[refA]) {
    const al = calc.allies[refA];
    const tDef = ALLY_TYPES_DEF[al.type] || ALLY_TYPES_DEF.Analista;
    title = al.name;
    desc = al.desc || '';
    pills = [
      `<span class="pill cyan">${esc(al.type)}</span>`,
      `<span class="pill gold">${esc(al.tierLabel)}</span>`,
      `<span class="pill">${esc(al.sourceLabel)}</span>`,
      al.active ? '<span class="pill green">Ativo</span>' : '<span class="pill">Ausente</span>'
    ];
    meta = [
      metaCell('Benefício Atual', al.summary),
      metaCell('Limite do Grau (Ref.)', `${calc.allyGradeLimit} (habilidades ignoram)`)
    ];
    if (al.type === 'Elementalista') meta.push(metaCell('Elemento', al.element || 'Queimante'));
    if (al.skillCount || al.specCount) {
      const n = al.skillCount || al.specCount;
      meta.push(metaCell('Perícias Escolhidas', (al.skills || []).slice(0, n).join(', ') || '-'));
    }
    addSection('Progressão do Tipo de Aliado (LB pp. 366–367)', `
      <div style="display:grid; gap:5px;">
        <div><span class="pill ${al.tier === 'iniciante' ? 'green' : ''}">Iniciante</span> <span class="muted">${esc(tDef.iniciante.summary)}</span></div>
        <div><span class="pill ${al.tier === 'veterano' ? 'green' : ''}">Veterano</span> <span class="muted">${esc(tDef.veterano.summary)}</span></div>
        <div><span class="pill ${al.tier === 'mestre' ? 'green' : ''}">Mestre</span> <span class="muted">${esc(tDef.mestre.summary)}</span></div>
      </div>
    `);
    actions = [
      al.active && al.actionFormula
        ? `<button class="small ${al.actionKind === 'heal' ? 'success' : 'primary'}" onclick="useAllyActiveAbility(${refA})">🎲 ${esc(al.actionLabel)}</button>`
        : '',
      `<button class="small" onclick="closeDetailModal(); switchPage('habilidades')">Gerenciar</button>`
    ].filter(Boolean);
  }

  const bodyEl = document.getElementById('detailModal');
  const bd = document.getElementById('detailModalBackdrop');
  if (!bodyEl || !bd) return;
  bodyEl.innerHTML = `
    <div class="detail-modal-head">
      <div style="min-width:0;">
        <h3>${esc(title)}</h3>
        ${pills.length ? `<div style="display:flex; flex-wrap:wrap; gap:5px; margin-top:6px;">${pills.join('')}</div>` : ''}
      </div>
      <button class="small" onclick="closeDetailModal()" aria-label="Fechar detalhes">✕</button>
    </div>
    <div class="detail-modal-body">
      ${meta.length ? `<div class="detail-meta-grid">${meta.join('')}</div>` : ''}
      ${desc ? `<div style="white-space:pre-line; color:var(--text);">${esc(desc)}</div>` : '<div class="muted">Sem descrição adicional cadastrada.</div>'}
      ${sections.join('')}
    </div>
    <div class="detail-modal-foot">
      ${actions.join('')}
      <button class="small" onclick="closeDetailModal()">Fechar</button>
    </div>
  `;
  bd.classList.add('open');
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeDetailModal();
  }
});


// ================================================================
// v2.6 — QUICK COMBAT BAR, CONCENTRAR AURA, LINKED NUCLEI & CHOICES
// ================================================================

// --- 1. Linked Cursed-Corpse Nuclei (Corpo Amaldiçoado Mutante) ---
function getNucleusGroupId(c) {
  return c?.nucleusGroup?.groupId || '';
}
function getLinkedNuclei(c) {
  const gid = getNucleusGroupId(c);
  if (!gid) return [];
  return (characters || []).filter(ch => ch && ch.nucleusGroup?.groupId === gid);
}
function collectPeerAutoAllyGrants(peers, excludeId) {
  const grants = [];
  const seenKeys = new Set();
  (peers || []).forEach(peer => {
    if (!peer || peer.id === excludeId) return;
    const scanList = (arr, kind, tag) => {
      (arr || []).forEach((obj, idx) => {
        if (!obj || obj.active === false) return;
        const effs = resolveItemEffects(kind, obj, obj.spec || peer.spec);
        effs.forEach(ef => {
          if (!ef || ef.type !== 'grantAlly') return;
          if (!obj.allyKey) {
            const stable = `ak_${peer.id}_${tag}_${idx}`;
            const legacyKey = `${tag === 't' ? 'talent' : 'spec'}:${idx}:${obj.name}`;
            obj.allyKey = stable;
            [peer, ...(peers || [])].forEach(ch => {
              (ch?.allies || []).forEach(a => { if (a && a.sourceKey === legacyKey) a.sourceKey = stable; });
            });
          }
          if (seenKeys.has(obj.allyKey)) return;
          seenKeys.add(obj.allyKey);
          grants.push({
            sourceKey: obj.allyKey,
            sourceLabel: `${kind === 'talent' ? 'Talento' : 'Habilidade'} (${obj.name})`,
            defaultType: (typeof ALLY_TYPES_DEF !== 'undefined' && ALLY_TYPES_DEF[ef.target]) ? ef.target : (ef.restricted ? 'Assassino' : 'Analista'),
            tierScale: ef.tierScale || '1_6_11',
            restricted: !!ef.restricted
          });
        });
      });
    };
    scanList(peer.talents, 'talent', 't');
    scanList(peer.specAbilities, 'specAbility', 's');
  });
  return grants;
}
function getSharedNucleusBonuses(c) {
  if (!c) return null;
  const group = getLinkedNuclei(c);
  const puppetSets = typeof getSharedGroupSets === 'function' ? getSharedGroupSets(c).filter(s => s.kind === 'puppet') : [];
  const puppetPeers = puppetSets.flatMap(s => s.peers || []);
  const allPeers = [...group, ...puppetPeers].filter((x, i, a) => x && x.id !== c.id && a.findIndex(y => y && y.id === x.id) === i);
  if (group.length < 2 && allPeers.length === 0) return null;
  const selfHasReforcados = (c.talents || []).some(t => t && t.active !== false && t.name === 'Núcleos Reforçados');
  let hasNucleosReforcados = false;
  const immunities = [];
  const doubleSkills = [];
  group.forEach(nuc => {
    if (!nuc || nuc.id === c.id) return;
    (nuc.talents || []).forEach(t => {
      if (!t || t.active === false) return;
      if (t.name === 'Núcleos Reforçados' && !selfHasReforcados) hasNucleosReforcados = true;
      if (t.name === 'Núcleos Especializados') {
        if (t.choice4 && !immunities.includes(`${t.choice4} (Núcleos Especializados)`)) immunities.push(`${t.choice4} (Núcleos Especializados)`);
        [t.choice, t.choice2, t.choice3].filter(Boolean).forEach(sk => { if (!doubleSkills.includes(sk)) doubleSkills.push(sk); });
      }
    });
  });
  return { hasNucleosReforcados, immunities, doubleSkills, autoAllies: collectPeerAutoAllyGrants(allPeers, c.id) };
}
function _mergeUniqueSharedAssets(dst, src) {
  if (!dst || !src) return;
  const mergeByNormName = (dstArr, srcArr) => {
    const out = _cloneDeep(Array.isArray(dstArr) ? dstArr : []);
    (srcArr || []).forEach(item => {
      if (!item) return;
      const nm = typeof item === 'string' ? item : (item.name || '');
      if (!nm) return;
      if (!out.some(m => m && normalizePt(typeof m === 'string' ? m : (m.name || '')) === normalizePt(nm))) {
        out.push(_cloneDeep(item));
      }
    });
    return out;
  };
  dst.shikigamis = mergeByNormName(dst.shikigamis, src.shikigamis);
  dst.inventory = mergeByNormName(dst.inventory, src.inventory);
  dst.aptitudes = mergeByNormName(dst.aptitudes, src.aptitudes);
  dst.votos = mergeByNormName(dst.votos, src.votos);
  dst.kits = mergeByNormName(dst.kits, src.kits);
  // Aptitude levels (keep max per key)
  dst.aptitudeLevels = dst.aptitudeLevels || { energia: 0, controle: 0, barreira: 0, dominio: 0, reversa: 0 };
  ['energia', 'controle', 'barreira', 'dominio', 'reversa'].forEach(k => {
    dst.aptitudeLevels[k] = Math.max(parseInt(dst.aptitudeLevels[k] || 0, 10) || 0, parseInt(src.aptitudeLevels?.[k] || 0, 10) || 0);
  });
  // Extra techniques
  const etList = _cloneDeep(Array.isArray(dst.extraTechniques) ? dst.extraTechniques : []);
  (src.extraTechniques || []).forEach(et => {
    if (!et) return;
    if (!etList.some(m => m && (m.id === et.id || normalizePt(m.name || '') === normalizePt(et.name || '')))) {
      etList.push(_cloneDeep(et));
    }
  });
  dst.extraTechniques = etList;
  // Allies (manual by id/name, auto by sourceKey)
  const alList = _cloneDeep(Array.isArray(dst.allies) ? dst.allies : []);
  (src.allies || []).forEach(al => {
    if (!al) return;
    const isAuto = al.sourceKey && al.sourceKey !== 'manual';
    const exists = isAuto
      ? alList.some(m => m && m.sourceKey === al.sourceKey)
      : alList.some(m => m && (m.id === al.id || normalizePt(m.name || '') === normalizePt(al.name || '')));
    if (!exists) alList.push(_cloneDeep(al));
  });
  dst.allies = alList;
  // Weapons (skip duplicate default unarmed)
  const wList = _cloneDeep(Array.isArray(dst.weapons) ? dst.weapons : []);
  (src.weapons || []).forEach(w => {
    if (!w) return;
    if (!wList.some(m => m && (m.id === w.id || normalizePt(m.name || '') === normalizePt(w.name || '')))) {
      wList.push(_cloneDeep(w));
    }
  });
  dst.weapons = wList;
  dst.storedWeaponPe = { ...(src.storedWeaponPe || {}), ...(dst.storedWeaponPe || {}) };
  dst.weaponElementTune = { ...(src.weaponElementTune || {}), ...(dst.weaponElementTune || {}) };
}
function syncNucleusSharedState(src, doSave = true) {
  propagateSharedGroupState(src, { bumpRev: true, doSave });
}
function ensureNucleusGroup(c) {
  c.nucleusGroup = c.nucleusGroup || { groupId: '', role: 'primary', label: 'Núcleo Primário', status: 'active' };
  if (!c.nucleusGroup.groupId) {
    c.nucleusGroup.groupId = 'ng_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    c.nucleusGroup.role = 'primary';
    c.nucleusGroup.label = c.nucleusGroup.label || 'Núcleo Primário';
    c.nucleusGroup.status = c.nucleusGroup.status || 'active';
  }
  return c.nucleusGroup.groupId;
}
function linkExistingAsNucleus(targetId) {
  if (!targetId) return;
  const src = currentChar();
  const target = characters.find(ch => ch.id === targetId);
  if (!target || target.id === src.id) return;
  const gid = ensureNucleusGroup(src);
  _mergeUniqueSharedAssets(src, target);
  target.nucleusGroup = { groupId: gid, role: 'secondary', label: target.name || 'Núcleo Secundário', status: 'active' };
  propagateSharedGroupState(src, { bumpRev: true, doSave: true });
  renderApp();
  showNoticeToast('Núcleo vinculado!', `${target.name} agora compartilha 100% de Alma, Perfil Amaldiçoado, Aptidões, Votos, Aliados, Treinamentos, Inventário, Armas e Invocações com ${src.name}.`, 'success');
}
function unlinkNucleus(targetId) {
  const target = characters.find(ch => ch.id === targetId);
  if (!target) return;
  target.nucleusGroup = { groupId: '', role: 'primary', label: 'Núcleo Primário', status: 'active' };
  saveCharacters({ skipSync: true });
  renderApp();
  showNoticeToast('Núcleo desvinculado', `${target.name} voltou a ser uma ficha independente.`, 'info');
}
function switchNucleus(targetId) {
  const src = currentChar();
  if (!targetId || targetId === src.id) return;
  const target = characters.find(ch => ch.id === targetId);
  if (!target) return;
  activateCharacterById(targetId);
  showNoticeToast('Núcleo Alternado!', `Ativo agora: ${target.name} (${target.spec} Nív ${target.level}).`, 'info');
}
function setNucleusStatus(id, status) {
  const target = characters.find(ch => ch.id === id);
  if (!target) return;
  target.nucleusGroup = target.nucleusGroup || { groupId: '', role: 'secondary', label: target.name, status: 'active' };
  target.nucleusGroup.status = status;
  renderApp();
}
function levelUpAllNuclei() {
  const activeCur = currentChar();
  const group = getLinkedNuclei(activeCur);
  if (!group.length) return;
  let bumped = 0;
  let activeGrants = [];
  let activeOldLv = activeCur?.level || 1;
  let activeNewLv = activeOldLv;
  group.forEach(nuc => {
    const oldCalc = computeSheet(nuc, getSharedNucleusBonuses(nuc), getSharedPuppetContext(nuc));
    const oldLv = oldCalc.level;
    if (oldLv >= 20) return;
    const oldSpecs = { ...(oldCalc.specLevels || {}) };
    if (Array.isArray(nuc.multiclass) && nuc.multiclass.length > 0) {
      const secSum = nuc.multiclass.reduce((a, m) => a + Math.max(1, parseInt(m.level || 1, 10)), 0);
      nuc.primarySpecLevel = Math.min(Math.max(1, 20 - secSum), Math.max(1, parseInt(nuc.primarySpecLevel || 1, 10)) + 1);
      nuc.level = Math.min(20, nuc.primarySpecLevel + secSum);
    } else {
      nuc.level = Math.min(20, oldLv + 1);
    }
    nuc.grade = getSuggestedGrade(nuc.level);
    const newCalc = computeSheet(nuc, getSharedNucleusBonuses(nuc), getSharedPuppetContext(nuc));
    const dPV = newCalc.pvMax - oldCalc.pvMax;
    const dPE = newCalc.peMax - oldCalc.peMax;
    const dInt = newCalc.integridadeMax - oldCalc.integridadeMax;
    if (dPV > 0) nuc.pvCur = (nuc.pvCur ?? oldCalc.pvMax) + dPV;
    if (dPE > 0) nuc.peCur = (nuc.peCur ?? oldCalc.peMax) + dPE;
    if (dInt > 0) nuc.integridadeCur = (nuc.integridadeCur ?? oldCalc.integridadeMax) + dInt;
    nuc.pvCur = clamp(nuc.pvCur ?? newCalc.pvMax, 0, newCalc.pvMax);
    nuc.peCur = clamp(nuc.peCur ?? newCalc.peMax, 0, newCalc.peMax);
    nuc.integridadeCur = clamp(nuc.integridadeCur ?? newCalc.integridadeMax, 0, newCalc.integridadeMax);
    nuc.level = newCalc.level;
    if (newCalc.level > oldLv && typeof computeLevelUpGrants === 'function') {
      const specGains = {};
      Object.entries(newCalc.specLevels || {}).forEach(([sp, lv]) => {
        const diff = lv - (oldSpecs[sp] || 0);
        if (diff > 0) specGains[sp] = diff;
      });
      const grants = computeLevelUpGrants(nuc, oldLv, newCalc.level, specGains, { oldSpecs });
      if (grants.length) {
        if (nuc.id === activeCur.id) {
          activeGrants = grants;
          activeOldLv = oldLv;
          activeNewLv = newCalc.level;
        } else {
          nuc.pendingLevelClaims = Array.isArray(nuc.pendingLevelClaims) ? nuc.pendingLevelClaims : [];
          const existIds = new Set(nuc.pendingLevelClaims.map(x => x && x.id));
          grants.forEach(g => {
            if (g && g.id && !existIds.has(g.id)) {
              nuc.pendingLevelClaims.push({ ...g });
              existIds.add(g.id);
            }
          });
        }
      }
    }
    bumped += 1;
  });
  if (!bumped) {
    showNoticeToast('Nível máximo (20)', 'Todos os núcleos vinculados já estão no nível 20.', 'info');
    return;
  }
  syncNucleusSharedState(activeCur, false);
  saveCharacters();
  renderApp();
  showNoticeToast('Núcleos evoluídos!', `${bumped} núcleo(s) subiram +1 nível (PV/PE/Integridade atualizados).`, 'success');
  if (activeGrants.length && typeof openLevelUpWizard === 'function') {
    openLevelUpWizard(activeGrants, { fromLv: activeOldLv, toLv: activeNewLv });
  }
}

// --- 2. Combat Resources, Stacks, Aura Suppression & Aptitude Spend ---
function ensureCR(c) {
  c.combatResources = c.combatResources || {
    preparoCur: null, invocPeCur: null, econPeCur: 0, suporteUses: null, medInfalivelUses: null,
    cargas: {}, stacks: {}, activeShikis: 0, inspiracaoTier: 0, preparedTechs: ['', '']
  };
  c.combatResources.cargas = c.combatResources.cargas || {};
  c.combatResources.stacks = c.combatResources.stacks || {};
  return c.combatResources;
}
function stepCombatRes(key, delta, defaultMax = 0) {
  const cr = ensureCR(currentChar());
  const cur = (cr[key] === null || cr[key] === undefined) ? defaultMax : cr[key];
  cr[key] = defaultMax > 0 ? clamp(cur + delta, 0, defaultMax) : Math.max(0, cur + delta);
  renderApp();
}
function stepCombatStack(key, delta, maxVal = 99) {
  const cr = ensureCR(currentChar());
  const cur = parseInt(cr.stacks[key] || 0, 10) || 0;
  cr.stacks[key] = clamp(cur + delta, 0, maxVal);
  renderApp();
}
function getCargaLeft(c, key, maxVal) {
  const cr = ensureCR(c);
  if (cr.cargas[key] === undefined || cr.cargas[key] === null) return maxVal;
  return clamp(parseInt(cr.cargas[key], 10) || 0, 0, maxVal);
}
function setAptSpend(key, val) {
  const c = currentChar();
  c.aptSpend = c.aptSpend || { canalizar: 1, cobrir: 1, projetar: 1, er: 1 };
  c.aptSpend[key] = Math.max(1, parseInt(val, 10) || 1);
  renderApp();
}
function toggleActiveFundamento(name) {
  const c = currentChar();
  c.activeFundamentos = Array.isArray(c.activeFundamentos) ? c.activeFundamentos : [];
  const i = c.activeFundamentos.indexOf(name);
  if (i >= 0) c.activeFundamentos.splice(i, 1);
  else c.activeFundamentos.push(name);
  renderApp();
}
function toggleConcentrarAura(aptName) {
  const c = currentChar();
  const calc = computeSheetFull(c);
  c.concentrarAuraDisabled = Array.isArray(c.concentrarAuraDisabled) ? c.concentrarAuraDisabled : [];
  const i = c.concentrarAuraDisabled.indexOf(aptName);
  if (i >= 0) {
    c.concentrarAuraDisabled.splice(i, 1);
  } else {
    if (c.concentrarAuraDisabled.length >= (calc.concentrarAura?.max || 1)) {
      showNoticeToast('Limite de Concentrar Aura', `Você pode desabilitar até ${calc.concentrarAura?.max || 1} aptidão(ões) de aura (1 + Apt. Energia).`, 'info');
      return;
    }
    c.concentrarAuraDisabled.push(aptName);
  }
  renderApp();
}
function restoreConcentrarAuras() {
  currentChar().concentrarAuraDisabled = [];
  renderApp();
  showNoticeToast('Auras restauradas', 'Todas as aptidões de aura foram reativadas.', 'success');
}
function setTransferredAura(name, active) {
  const c = currentChar();
  c.transferredAura = { name: name || '', active: !!active && !!name };
  if (c.transferredAura.active) {
    spendCharPE(c, 2);
    showNoticeToast('Aura Transferida (-2 PE)', `${name} transferida para um aliado (1 PE/rod. p/ manter).`, 'info');
  }
  renderApp();
}
function triggerKokusen() {
  const c = currentChar();
  const calc = computeSheetFull(c);
  const maxStacks = Math.max(1, Math.floor(calc.maestria / 2));
  const cr = ensureCR(c);
  const next = clamp((parseInt(cr.stacks.kokusen || 0, 10) || 0) + 1, 1, maxStacks);
  cr.stacks.kokusen = next;
  const blessed = (c.aptitudes || []).find(a => a && a.name === 'Abençoado pelas Faíscas Negras');
  if (blessed) blessed.active = true;
  const baseThresh = blessed ? 19 : 20;
  const curThresh = Math.max(15, baseThresh - next);
  renderApp();
  showNoticeToast('⚡ KOKUSEN — RAIO NEGRO!', `Consciência Absoluta ${next}/${maxStacks}! Nova margem de Raio Negro: ${curThresh}+${blessed ? ' • +3 acerto ativado!' : ''}`, 'success');
}

// --- 3. Lutador Manobras, Esp. Combate Artes & Golpe Especial Builder ---
function toggleLutManobra(id) {
  const c = currentChar();
  c.originChoices.lutManobras = Array.isArray(c.originChoices.lutManobras) ? c.originChoices.lutManobras : [];
  const i = c.originChoices.lutManobras.indexOf(id);
  if (i >= 0) c.originChoices.lutManobras.splice(i, 1);
  else c.originChoices.lutManobras.push(id);
  renderApp();
}
function useLutadorManobra(id) {
  const c = currentChar();
  const calc = computeSheetFull(c);
  const m = LUTADOR_MANOBRAS_DEF.find(x => x.id === id);
  if (!m) return;
  const curEmp = clamp(parseInt(c.empolgacao || 1, 10) || 1, 1, 5);
  if (m.tier === 'finisher') {
    if (curEmp < 5) {
      showNoticeToast('Empolgação insuficiente', 'Manobras Finalizadoras exigem Empolgação Nível 5 (voltam para 1).', 'info');
      return;
    }
    c.empolgacao = 1;
    if (id === 'quebra_cranio') {
      const dice = 2 + (calc.level >= 18 ? 3 : calc.level >= 12 ? 2 : calc.level >= 6 ? 1 : 0);
      rollExpression('Finalizadora: Quebra Crânio', `${dice}d10`, 'normal');
    } else if (id === 'punho_certeiro') {
      showNoticeToast('Punho Certeiro!', 'Próximo ataque conta automaticamente como 20 natural! (Empolgação → 1)', 'success');
    } else {
      showNoticeToast('Ataque Circular!', 'Ataque adicional contra toda criatura em até 3m! (Empolgação → 1)', 'success');
    }
    renderApp();
    return;
  }
  const empDie = getEmpolgacaoDie(c);
  if (curEmp <= 1 || !empDie) {
    showNoticeToast('Empolgação Nível 1', 'Acerte um ataque para subir a Empolgação (2+) e usar manobras com dado.', 'info');
    return;
  }
  if (m.peCost) spendCharPE(c, m.peCost);
  c.empolgacao = Math.max(1, curEmp - 1);
  if (id === 'esquiva') {
    const desM = calc.attrs.des?.mod || 0;
    rollExpression(`Manobra: Esquiva (-1 Emp.)`, `${empDie}${desM ? fmtSign(desM) : ''}`, 'normal');
  } else if (id === 'comando') {
    showNoticeToast('Manobra: Comando (-1 PE, -1 Emp.)', 'Aliado ≤1,5m ataca o mesmo alvo como reação!', 'success');
  } else {
    rollExpression(`Manobra: ${m.name} (-1 Emp.)`, empDie, 'normal');
  }
  renderApp();
}
function toggleArteAprendida(id) {
  const c = currentChar();
  c.originChoices.artesAprendidas = Array.isArray(c.originChoices.artesAprendidas) ? c.originChoices.artesAprendidas : [];
  const i = c.originChoices.artesAprendidas.indexOf(id);
  if (i >= 0) c.originChoices.artesAprendidas.splice(i, 1);
  else c.originChoices.artesAprendidas.push(id);
  renderApp();
}
function useArteCombate(id) {
  const c = currentChar();
  const calc = computeSheetFull(c);
  const art = ARTES_COMBATE_DEF.find(x => x.id === id);
  if (!art) return;
  const maxP = calc.specProgression?.preparoMax || 0;
  const cr = ensureCR(c);
  const curP = (cr.preparoCur === null || cr.preparoCur === undefined) ? maxP : cr.preparoCur;
  cr.preparoCur = Math.max(0, curP - art.cost);
  if (art.rollKind === 'exec') {
    rollExpression(`Arte: ${art.name} (-${art.cost} Prep.)`, calc.specProgression?.execSilenciosaDice || '1d8', 'normal');
  } else if (art.dmg) {
    rollExpression(`Arte: ${art.name} (-${art.cost} Prep.)`, art.dmg, 'normal');
  } else {
    showNoticeToast(`Arte: ${art.name} (-${art.cost} Prep.)`, art.desc, 'success');
  }
  renderApp();
}

let golpeDraft = { props: [], desfocado: 0, weaponIdx: 0, elem: 'Queimante', precisoRepeat: false };
function openGolpeEspecialBuilder() {
  const c = currentChar();
  const calc = computeSheetFull(c);
  const combLv = calc.specLevels?.['Especialista em Combate'] || 0;
  const isAuto = combLv >= 20;
  const weapons = c.weapons || [];
  const wIdx = clamp(golpeDraft.weaponIdx, 0, Math.max(0, weapons.length - 1));
  const elemList = (c.originChoices?.golpeElementalTypes || []).filter(Boolean);
  const availElems = elemList.length ? elemList : AURA_ELEMENTS;
  if (!availElems.includes(golpeDraft.elem)) golpeDraft.elem = availElems[0];
  let rawCost = 0;
  golpeDraft.props.forEach(pid => {
    const p = GOLPE_ESPECIAL_PROPS.find(x => x.id === pid);
    if (!p) return;
    if (pid === 'preciso' && golpeDraft.precisoRepeat) rawCost += 2;
    else if (pid !== 'desfocado') rawCost += p.cost;
  });
  rawCost -= (golpeDraft.desfocado || 0);
  const finalCost = Math.max(1, rawCost);
  const effectivePay = isAuto ? Math.max(0, finalCost - 3) : finalCost;

  openOverlay(`
    <div class="overlay-view" style="max-width:780px; margin:0 auto;">
      <div class="overlay-header">
        <h2>⚔ Montar Golpe Especial (Esp. Combate Nív. 4+)</h2>
        <button class="small" onclick="closeOverlay()">Voltar ✕</button>
      </div>
      <div class="overlay-body">
        <div class="grid-2" style="margin-bottom:10px;">
          <div class="field"><label>Arma</label><select onchange="golpeDraft.weaponIdx=+this.value; openGolpeEspecialBuilder();">${weapons.map((w, i) => `<option value="${i}" ${i === wIdx ? 'selected' : ''}>${esc(w.name)}</option>`).join('')}</select></div>
          <div class="field"><label>Elemento (se Elemental marcado)</label><select onchange="golpeDraft.elem=this.value; openGolpeEspecialBuilder();">${availElems.map(el => `<option value="${esc(el)}" ${golpeDraft.elem === el ? 'selected' : ''}>${esc(el)}</option>`).join('')}</select></div>
        </div>
        <div class="grid-2" style="gap:7px; margin-bottom:12px;">
          ${GOLPE_ESPECIAL_PROPS.map(p => {
            if (p.id === 'desfocado') {
              return `<div class="item-box" style="margin:0; padding:8px; display:flex; justify-content:space-between; align-items:center;">
                <div><b>${esc(p.name)}</b> <span class="pill green">-1 PE/×</span><div class="small-text">${esc(p.desc)}</div></div>
                <div style="display:flex; gap:3px; align-items:center;">
                  <button class="small" onclick="stepGolpeDesfocado(-1)">-</button>
                  <span class="pill">${golpeDraft.desfocado || 0}/3</span>
                  <button class="small" onclick="stepGolpeDesfocado(1)">+</button>
                </div>
              </div>`;
            }
            const on = golpeDraft.props.includes(p.id);
            return `<div class="item-box ${on ? 'active-box' : ''}" style="margin:0; padding:8px; cursor:pointer;" onclick="toggleGolpeProp('${p.id}')">
              <div style="display:flex; justify-content:space-between; gap:4px;"><b>${on ? '✓ ' : ''}${esc(p.name)}</b><span class="pill ${p.cost > 0 ? 'crimson' : 'green'}">${p.cost > 0 ? '+' : ''}${p.cost} PE</span></div>
              <div class="small-text">${esc(p.desc)}</div>
            </div>`;
          }).join('')}
        </div>
        <div class="detected-strip" style="justify-content:space-between; align-items:center;">
          <div><b>Custo Total:</b> <span class="pill crimson">${finalCost} PE</span>${isAuto ? ` <span class="pill gold">Autossuficiente: -3 temp. (paga ${effectivePay} PE)</span>` : ''}</div>
          <label class="small-text"><input type="checkbox" ${golpeDraft.precisoRepeat ? 'checked' : ''} onchange="golpeDraft.precisoRepeat=this.checked; openGolpeEspecialBuilder();" /> Preciso 2º+ uso (+2 PE)</label>
        </div>
        <div class="overlay-footer">
          <button onclick="golpeDraft.props=[]; golpeDraft.desfocado=0; openGolpeEspecialBuilder();">Limpar</button>
          <button class="primary" onclick="rollGolpeEspecial(${finalCost}, ${effectivePay})">⚡ Desferir Golpe (-${effectivePay} PE)</button>
        </div>
      </div>
    </div>
  `);
}
function toggleGolpeProp(pid) {
  const i = golpeDraft.props.indexOf(pid);
  if (i >= 0) golpeDraft.props.splice(i, 1);
  else golpeDraft.props.push(pid);
  openGolpeEspecialBuilder();
}
function stepGolpeDesfocado(delta) {
  golpeDraft.desfocado = clamp((golpeDraft.desfocado || 0) + delta, 0, 3);
  openGolpeEspecialBuilder();
}
function rollGolpeEspecial(finalCost, effectivePay) {
  const c = currentChar();
  const calc = computeSheetFull(c);
  const w = c.weapons?.[golpeDraft.weaponIdx];
  if (!w) { closeOverlay(); return; }
  spendCharPE(c, effectivePay);
  const r = computeWeaponRoll(w, c, calc);
  const hitPen = (golpeDraft.desfocado || 0) * 4;
  const hitMod = r.hitBonus - hitPen;
  const hasElem = golpeDraft.props.includes('elemental');
  const hasPrec = golpeDraft.props.includes('preciso');
  const dmgExpr = r.dmgFormula + (hasElem ? '+3d6' : '');
  const propNames = golpeDraft.props.map(pid => GOLPE_ESPECIAL_PROPS.find(x => x.id === pid)?.name || pid);
  if (golpeDraft.desfocado) propNames.push(`Desfocado ×${golpeDraft.desfocado}`);
  rollExpression(`Golpe Especial: ${w.name} [Acerto${hasPrec ? ' Vant.' : ''}]`, `1d20${fmtSign(hitMod)}`, hasPrec ? 'adv' : globalRollMode);
  if (dmgExpr && dmgExpr !== '-') rollExpression(`Golpe Especial: ${w.name} (${propNames.join(', ')})`, dmgExpr, 'normal');
  closeOverlay();
}

// --- 4. Controlador Invocação Às & per-invocation setters ---
function useInvocacaoAs(mode) {
  const c = currentChar();
  const calc = computeSheetFull(c);
  const mod = Math.max(0, Math.max(calc.attrs.sab?.mod || 0, calc.attrs.car?.mod || 0));
  const tier = calc.level >= 17 ? 4 : calc.level >= 13 ? 3 : calc.level >= 9 ? 2 : calc.level >= 5 ? 1 : 0;
  if (mode === 'heal') {
    const f = `${2 + tier}d10${mod ? fmtSign(mod) : ''}`;
    const rolled = rollExpression('Invocação Às: Curar', f, 'normal') || 0;
    if (rolled > 0) c.pvCur = Math.min(calc.pvMax, c.pvCur + rolled);
    renderApp();
  } else if (mode === 'dmg') {
    const dice = ['2d8', '4d8', '5d10', '8d8', '8d10'][tier];
    rollExpression('Invocação Às: Dano', `${dice}${mod ? fmtSign(mod) : ''}`, 'normal');
  } else {
    showNoticeToast('Invocação Às: Cegar', `Inimigos em até ${9 + tier * 3}m: TR Fortitude (CD ${calc.specCD}) ou Cegos por 2 turnos!`, 'info');
  }
}
function setShikiSpecialFlag(idx, field, val) {
  const sh = currentChar()?.shikigamis?.[idx];
  if (!sh) return;
  sh[field] = val;
  renderApp();
}
function toggleShikiSpecSkill(idx, skName) {
  const sh = currentChar()?.shikigamis?.[idx];
  if (!sh) return;
  sh.especialistaSkills = Array.isArray(sh.especialistaSkills) ? sh.especialistaSkills : [];
  const i = sh.especialistaSkills.indexOf(skName);
  if (i >= 0) sh.especialistaSkills.splice(i, 1);
  else sh.especialistaSkills.push(skName);
  renderApp();
}

// --- 5. Generic Turn-Action Handlers (Talents, SpecAbilities, Aptitudes, Uniforms) ---
function useTalentAction(name) {
  const c = currentChar();
  const calc = computeSheetFull(c);
  const cr = ensureCR(c);
  if (name === 'Favorecido pela Sorte') {
    const left = getCargaLeft(c, 'sorte', 3);
    if (left <= 0) { showNoticeToast('Sem pontos de sorte', 'Recupere no Descanso Longo.', 'info'); return; }
    cr.cargas.sorte = left - 1;
    rollExpression(`Favorecido pela Sorte (${left - 1}/3)`, '1d20', 'normal');
    renderApp();
  } else if (name === 'Discurso Motivador') {
    const tmp = calc.level * 2 + Math.max(0, calc.attrs.car?.mod || 0) * Math.ceil(calc.maestria / 2);
    c.pvTemp = Math.max(c.pvTemp || 0, tmp);
    renderApp();
    showNoticeToast('Discurso Motivador!', `Aliados próximos (e você) recebem ${tmp} PV temporários.`, 'success');
  } else if (name === 'Técnicas Agressivas de Escudo') {
    const fM = Math.max(1, calc.attrs.for?.mod || 1);
    rollExpression('Técnicas Agressivas de Escudo', `${fM}d4${fmtSign(calc.attrs.for?.mod || 0)}`, 'normal');
  } else if (name === 'Técnicas de Esquiva') {
    const maxU = Math.max(1, calc.attrs.des?.mod || 1);
    const left = getCargaLeft(c, 'esquiva_tal', maxU);
    if (left <= 0) { showNoticeToast('Sem usos de Esquivar Bônus', 'Recupere no Descanso Longo.', 'info'); return; }
    cr.cargas.esquiva_tal = left - 1;
    renderApp();
    showNoticeToast('Esquivar (Ação Bônus)', `Restam ${left - 1}/${maxU} usos até o Descanso Longo.`, 'success');
  } else if (name === 'Determinado a Viver') {
    const left = getCargaLeft(c, 'det_viver', 1);
    if (left <= 0) { showNoticeToast('Já usado hoje', 'Recupere no Descanso Longo.', 'info'); return; }
    cr.cargas.det_viver = 0;
    c.pvCur = Math.max(1, c.pvCur);
    renderApp();
    showNoticeToast('Determinado a Viver!', 'Permaneceu com 1 PV em vez de cair nos testes de morte!', 'success');
  } else if (name === 'Reposição Sanguínea') {
    const adj = applyHealPerDieBonus('2d10', 'Reposição Sanguínea (Vigor Maldito)', calc);
    const r = rollExpression(adj.label, adj.expr, 'normal') || 0;
    c.pvCur = Math.min(calc.pvMax, c.pvCur + r);
    renderApp();
  } else if (name === 'Regeneração Maior') {
    const hdCount = Math.max(1, Math.floor((calc.attrs.con?.mod || 0) / 2));
    const die = calc.specDef?.hitDie || 'd10';
    const r = rollExpression('Regeneração Maior (PV Temp.)', `${hdCount}${die}`, 'normal') || 0;
    c.pvTemp = Math.max(c.pvTemp || 0, r);
    renderApp();
  } else if (name === 'Expansão de Reserva') {
    const left = getCargaLeft(c, 'energia_antinat', 1);
    if (left <= 0) { showNoticeToast('Energia Antinatural já usada', 'Recupere no Descanso Longo.', 'info'); return; }
    cr.cargas.energia_antinat = 0;
    const gain = calc.maestria * 2;
    const tmp = Math.floor(calc.maestria / 2);
    c.peCur = Math.min(calc.peMax, c.peCur + gain);
    c.peTemp = (c.peTemp || 0) + tmp;
    renderApp();
    showNoticeToast('Energia Antinatural (Ação Livre)!', `+${gain} PE e +${tmp} PE temporários.`, 'success');
  }
}
function useSpecAction(idx) {
  const c = currentChar();
  const sa = c.specAbilities?.[idx];
  if (!sa) return;
  const calc = computeSheetFull(c);
  const nm = sa.name;
  const isVig = calc.isRestringido;
  const payRes = (n) => { spendCharPE(c, n); };
  if (!nm.startsWith('Manobra Finalizadora:') && (parseInt(sa.maxUses || 0, 10) || 0) > 0) {
    const curU = (sa.curUses === null || sa.curUses === undefined) ? parseInt(sa.maxUses, 10) : parseInt(sa.curUses, 10);
    if (curU <= 0) {
      showNoticeToast('Sem usos restantes', `${nm} está com 0/${sa.maxUses} usos.`, 'info');
      return;
    }
    sa.curUses = Math.max(0, curU - 1);
  }
  if (nm === 'Sobrevivente') {
    const d = 1 + Math.floor(calc.level / 4);
    const adj = applyHealPerDieBonus(`${d}d6${fmtSign(calc.attrs.con?.mod || 0)}`, 'Sobrevivente (Cura)', calc);
    const r = rollExpression(adj.label, adj.expr, 'normal') || 0;
    c.pvCur = Math.min(calc.pvMax, c.pvCur + Math.max(0, r));
  } else if (nm === 'Puxar um Ar') {
    const adj = applyHealPerDieBonus(calc.specProgression?.lutUnarmedDie || '1d6', 'Puxar um Ar (Cura)', calc);
    const r = rollExpression(adj.label, adj.expr, 'normal') || 0;
    c.pvCur = Math.min(calc.pvMax, c.pvCur + r);
  } else if (nm === 'Golpe da Mão Aberta') {
    payRes(3);
    rollExpression('Golpe da Mão Aberta (-3 PE)', `${calc.maestria}d10`, 'normal');
  } else if (nm === 'Eliminar e Continuar') {
    const m = Math.max(calc.attrs.for?.mod || 0, calc.attrs.des?.mod || 0);
    const r = rollExpression('Eliminar e Continuar (PV Temp.)', `2d6+${calc.level}${fmtSign(m)}`, 'normal') || 0;
    c.pvTemp = Math.max(c.pvTemp || 0, r);
  } else if (nm === 'Voadora') {
    payRes(2);
    const m = Math.max(1, Math.max(calc.attrs.for?.mod || 0, calc.attrs.des?.mod || 0));
    rollExpression('Voadora (máx. ' + m + '×3m)', `${m}d8`, 'normal');
  } else if (nm === 'Ataque Extra') {
    payRes(2);
    showNoticeToast(`Ataque Extra (-2 ${isVig ? 'Vigor' : 'PE'})`, 'Realiza dois ataques na ação de Ataque.', 'success');
  } else if (nm === 'Surto de Ação') {
    payRes(4);
    showNoticeToast('Surto de Ação (-4 PE)', 'Você recebe uma ação comum adicional neste turno!', 'success');
  } else if (nm === 'Explosão Defensiva') {
    payRes(1);
    rollExpression('Explosão Defensiva (1 PE → -6 dano)', '1d6', 'normal');
  } else if (nm === 'Sacrifício pela Energia') {
    c.pvCur = Math.max(0, c.pvCur - 6);
    c.peCur = Math.min(calc.peMax, c.peCur + 2);
    showNoticeToast('Sacrifício pela Energia', '-6 PV → +2 PE recuperados!', 'info');
  } else if (nm === 'Protetor') {
    const m = Math.max(0, Math.max(calc.attrs.car?.mod || 0, calc.attrs.sab?.mod || 0));
    rollExpression('Protetor (Redução em Aliado)', `${calc.maestria}d6${m ? fmtSign(m) : ''}`, 'normal');
  } else if (nm === 'Cobrir Aliado') {
    payRes(2);
    rollExpression('Cobrir Aliado (-2 PE, espinhos)', `1d10+${calc.level}`, 'normal');
  } else if (nm === 'Descarga Reanimadora') {
    payRes(5);
    showNoticeToast('Descarga Reanimadora (-5 PE)', 'Aliado nas portas da morte (≤4,5m) reanimado!', 'success');
  } else if (nm === 'Ainda de Pé') {
    const d = 1 + Math.floor(calc.level / 4);
    const adj = applyHealPerDieBonus(`${d}d10+${calc.level}`, 'Ainda de Pé (Cura)', calc);
    const r = rollExpression(adj.label, adj.expr, 'normal') || 0;
    c.pvCur = Math.min(calc.pvMax, Math.max(c.pvCur, 0) + r);
  } else if (nm === 'Resiliência pela Adrenalina') {
    payRes(1);
    rollExpression('Resiliência pela Adrenalina (-1 Vigor)', '2d3', 'normal');
  } else if (nm === 'Disparada Trovejante') {
    payRes(3);
    showNoticeToast('Disparada Trovejante (-3 Vigor)', 'Dano pela metade e move até 4,5m para longe!', 'success');
  } else if (nm === 'Precisão Forçada') {
    payRes(3);
    showNoticeToast('Precisão Forçada (-3 Vigor)', 'Se acertar, causa dano MÁXIMO sem rolar!', 'success');
  } else if (nm.startsWith('Manobra Finalizadora:')) {
    const idMap = { 'Manobra Finalizadora: Ataque Circular': 'ataque_circular', 'Manobra Finalizadora: Punho Certeiro': 'punho_certeiro', 'Manobra Finalizadora: Quebra Crânio': 'quebra_cranio' };
    if (idMap[nm]) { useLutadorManobra(idMap[nm]); return; }
  } else {
    const costMatch = String(sa.cost || '').match(/\d+/);
    const cNum = costMatch ? parseInt(costMatch[0], 10) : 0;
    if (cNum > 0) payRes(cNum);
    showNoticeToast(nm, `${cNum ? `-${cNum} ${isVig ? 'Vigor' : 'PE'} • ` : ''}${sa.desc || 'Habilidade usada!'}`.slice(0, 140), 'success');
  }
  renderApp();
}
function useUniformPropAction(propName) {
  const c = currentChar();
  const calc = computeSheetFull(c);
  const cr = ensureCR(c);
  if (propName === 'Revestido com Espinhos') {
    rollExpression('Uniforme: Espinhos (Perf.)', `${calc.maestria}d6${fmtSign(calc.attrs.con?.mod || 0)}`, 'normal');
  } else if (propName === 'Escaldante') {
    rollExpression('Uniforme: Escaldante (Queim.)', `${calc.maestria}d8`, 'normal');
  } else {
    const key = 'unif_' + propName;
    const left = getCargaLeft(c, key, calc.maestria);
    if (left <= 0) { showNoticeToast(`Uniforme: ${propName}`, 'Sem cargas restantes (recupera no Descanso Longo).', 'info'); return; }
    cr.cargas[key] = left - 1;
    renderApp();
    showNoticeToast(`Uniforme: ${propName}`, `Ativada! Restam ${left - 1}/${calc.maestria} cargas.`, 'success');
  }
}

// --- 6. Origin/Class/Spec Choice Helpers ---
function setOriginChoicePath(key, val) {
  currentChar().originChoices[key] = val;
  renderApp();
}
function setEmpenhoSkill(tier, idx, val) {
  const c = currentChar();
  c.originChoices.empenhoSkills = c.originChoices.empenhoSkills || { lv3: ['', '', ''], lv13: ['', ''], lv17: ['', ''] };
  c.originChoices.empenhoSkills[tier][idx] = val;
  renderApp();
}
function toggleDedicatedWeapon(wid) {
  const c = currentChar();
  const arr = c.originChoices.dedicatedWeapons = Array.isArray(c.originChoices.dedicatedWeapons) ? c.originChoices.dedicatedWeapons : [];
  const i = arr.indexOf(wid);
  if (i >= 0) arr.splice(i, 1);
  else if (arr.length < 3) arr.push(wid);
  else showNoticeToast('Limite de Armas Dedicadas', 'Máximo de 3 armas dedicadas (desmarque uma antes).', 'info');
  renderApp();
}
function toggleCombateTechWeapon(wid) {
  const c = currentChar();
  const arr = c.originChoices.combateTechWeapons = Array.isArray(c.originChoices.combateTechWeapons) ? c.originChoices.combateTechWeapons : [];
  const i = arr.indexOf(wid);
  if (i >= 0) arr.splice(i, 1);
  else if (arr.length < 2) arr.push(wid);
  else showNoticeToast('Técnicas de Combate', 'Máximo de 2 armas com Feitiçaria.', 'info');
  renderApp();
}
function toggleExpandirSkill(sk) {
  const c = currentChar();
  const arr = c.originChoices.expandirSkills = Array.isArray(c.originChoices.expandirSkills) ? c.originChoices.expandirSkills : [];
  const i = arr.indexOf(sk);
  if (i >= 0) arr.splice(i, 1);
  else arr.push(sk);
  renderApp();
}
function toggleClanSkillPicked(sk) {
  const c = currentChar();
  const mode = c.originChoices.clanSkillsMode || 'two';
  const arr = c.originChoices.clanSkillsPicked = Array.isArray(c.originChoices.clanSkillsPicked) ? c.originChoices.clanSkillsPicked : [];
  if (mode === 'one') {
    c.originChoices.clanSkillsPicked = [sk];
  } else {
    const i = arr.indexOf(sk);
    if (i >= 0) arr.splice(i, 1);
    else { if (arr.length >= 2) arr.shift(); arr.push(sk); }
  }
  renderApp();
}
function setResistenciaElemPick(idx, val) {
  const c = currentChar();
  c.originChoices.resistenciaElemPicks = Array.isArray(c.originChoices.resistenciaElemPicks) ? c.originChoices.resistenciaElemPicks : ['', ''];
  c.originChoices.resistenciaElemPicks[idx] = val;
  renderApp();
}
function setManipulacaoSkill(idx, val) {
  const c = currentChar();
  c.originChoices.manipulacaoSkills = Array.isArray(c.originChoices.manipulacaoSkills) ? c.originChoices.manipulacaoSkills : ['', '', ''];
  c.originChoices.manipulacaoSkills[idx] = val;
  renderApp();
}
function setTrainingTarget(key, val) {
  const c = currentChar();
  c.originChoices.trainingTargets = c.originChoices.trainingTargets || {};
  c.originChoices.trainingTargets[key] = val;
  renderApp();
}
function setTechRevestMode(key, val) {
  currentChar().originChoices[key] = val;
  renderApp();
}

// --- 7. Quick Combat Bar Renderer (4 Strips) ---
function renderQuickCombatBar(c, calc) {
  const cr = ensureCR(c);
  const spProg = calc.specProgression || {};
  const ownedSpecs = calc.ownedSpecs || [c.spec];
  const specLvs = calc.specLevels || {};
  const oc = c.originChoices || {};
  const linked = getLinkedNuclei(c);
  const allSkills = SKILLS_DEF.map(s => s.name);

  // Strip 0: Linked Cursed-Corpse Nuclei Quick-Swap (ALWAYS visible for Corpo Amaldiçoado Mutante!)
  const showNuclei = c.origin === 'Corpo Amaldiçoado Mutante' || linked.length >= 2;
  const nucUnlocked = c.origin === 'Corpo Amaldiçoado Mutante' ? (1 + (calc.level >= 6 ? 1 : 0) + (calc.level >= 12 ? 1 : 0) + (calc.level >= 18 ? 1 : 0)) : linked.length;
  const nucList = linked.length ? linked : [c];
  const canAddNuc = nucUnlocked > nucList.length;
  const nucleiStrip = showNuclei ? `
    <div class="combat-strip nucleus-strip">
      <span class="qc-badge">🔗 NÚCLEOS (${nucList.length}/${nucUnlocked})</span>
      ${nucList.map(n => {
        const nc = computeSheet(n, getSharedNucleusBonuses(n));
        const st = n.nucleusGroup?.status || 'active';
        const isCur = n.id === c.id;
        return `<button class="small ${isCur ? 'primary' : st === 'destroyed' ? 'danger' : ''}" onclick="switchNucleus('${esc(n.id)}')" title="Trocar para ${esc(n.name)} (${st})">
          ${isCur ? '▶ ' : ''}${esc(n.nucleusGroup?.label || n.name)} • ${n.pvCur}/${nc.pvMax} PV${st === 'disabled' ? ' [OFF]' : st === 'destroyed' ? ' [✕]' : ''}
        </button>`;
      }).join('')}
      <button class="small ${canAddNuc ? 'gold' : 'cyan'}" onclick="openCreateNucleusModal()">+ Novo Núcleo${canAddNuc ? ' ★' : ''}</button>
      <span class="small-text" title="Núcleos extras desbloqueados nos níveis 6, 12 e 18">Alma/Téc./Invoc. compartilhadas</span>
    </div>
  ` : '';

  // Strip 0b: Manipulação de Fantoches / Fantoche Definitivo quick-swap
  const hasPuppetTech = (calc.allTechNamesNormalized || []).some(n => n.includes('manipulacao de fantoches'));
  const showPuppet = hasPuppetTech || c.origin === 'Fantoche Definitivo' || !!(c.puppetLink?.masterId);
  let puppetStrip = '';
  if (showPuppet && typeof getPuppetLinkInfo === 'function') {
    const pInfo = getPuppetLinkInfo(c);
    const othersPup = characters.filter(ch => ch.id !== c.id && ch.id !== pInfo.master?.id && !pInfo.puppets.some(p => p.id === ch.id));
    puppetStrip = `
      <div class="combat-strip puppet-strip">
        <span class="qc-badge cyan">傀 FANTOCHES</span>
        ${pInfo.master ? (() => {
          const mc = computeSheet(pInfo.master, getSharedNucleusBonuses(pInfo.master), null);
          return `<button class="small ${c.id === pInfo.master.id ? 'primary' : 'cyan'}" onclick="switchPuppetSheet('${esc(pInfo.master.id)}')">Mestre: ${esc(pInfo.master.name)} • ${pInfo.master.pvCur}/${mc.pvMax} PV • ${pInfo.master.peCur}/${mc.peMax} PE</button>`;
        })() : ''}
        ${pInfo.puppets.map(p => {
          const pc = computeSheet(p, getSharedNucleusBonuses(p), getSharedPuppetContext(p));
          return `<button class="small ${c.id === p.id ? 'primary' : ''}" onclick="switchPuppetSheet('${esc(p.id)}')">${c.id === p.id ? '▶ ' : ''}${esc(p.name)} • ${p.pvCur}/${pc.pvMax} PV</button>`;
        }).join('')}
        ${c.origin !== 'Fantoche Definitivo' ? `<button class="small gold" onclick="openCreatePuppetModal()">+ Criar Fantoche Definitivo</button>` : (!pInfo.master && othersPup.length ? `<select style="width:auto; padding:3px 6px;" onchange="if(this.value){linkExistingPuppet(this.value); this.value='';}"><option value="">Vincular Mestre...</option>${othersPup.map(o => `<option value="${esc(o.id)}">${esc(o.name)}</option>`).join('')}</select>` : '')}
      </div>
    `;
  }

  // Strip 1: Class / Origin / Technique Meters (Empolgação & equivalents)
  const meterBoxes = [];

  if (ownedSpecs.includes('Lutador')) {
    const emp = clamp(parseInt(c.empolgacao || 1, 10) || 1, 1, 5);
    const empDie = getEmpolgacaoDie(c);
    const resetVal = (specLvs['Lutador'] || 0) >= 20 ? 2 : 1;
    const learnedBase = (oc.lutManobras || []).map(id => LUTADOR_MANOBRAS_DEF.find(m => m.id === id)).filter(Boolean);
    const hasFin = (c.specAbilities || []).some(sa => sa && sa.name === 'Manobras Finalizadoras');
    const hasBrutSang = (c.specAbilities || []).some(sa => sa && sa.name === 'Brutalidade Sanguinária');
    meterBoxes.push(`
      <div class="qc-meter">
        <div class="qc-meter-head">
          <span class="qc-badge crimson">🥊 EMPOLGAÇÃO</span>
          <div style="display:flex; gap:3px; align-items:center;">
            <button class="small" style="padding:2px 6px;" onclick="setEmpolgacao(${emp - 1})">-</button>
            <span class="pill crimson">${emp}/5</span>
            <button class="small" style="padding:2px 6px;" onclick="setEmpolgacao(${emp + 1})">+</button>
            <button class="small" style="padding:2px 6px;" onclick="setEmpolgacao(${resetVal})" title="Resetar p/ início de combate (${resetVal})">↺</button>
            ${empDie ? `<button class="small gold" onclick="rollEmpolgacaoDie()">🎲 ${empDie}</button>` : ''}
          </div>
        </div>
        <div class="qc-pips">${[1,2,3,4,5].map(n => `<span class="qc-pip ${n <= emp ? 'on' : ''}" onclick="setEmpolgacao(${n})">${n}</span>`).join('')}</div>
        <div class="qc-actions">
          ${learnedBase.map(m => `<button class="small" onclick="useLutadorManobra('${m.id}')" title="${esc(m.desc)}">${esc(m.name)}</button>`).join('')}
          ${!learnedBase.length ? `<span class="small-text" style="cursor:pointer;" onclick="switchPage('habilidades')">Escolha suas manobras em Habilidades ▸</span>` : ''}
          ${hasFin ? LUTADOR_MANOBRAS_DEF.filter(m => m.tier === 'finisher').map(m => `<button class="small ${emp >= 5 ? 'gold' : ''}" onclick="useLutadorManobra('${m.id}')" title="${esc(m.desc)}">★ ${esc(m.name)}</button>`).join('') : ''}
          ${hasBrutSang ? `<span class="prop-chip-wrap"><span class="small-text">Brut.Sang:</span><button class="small" style="padding:1px 5px;" onclick="stepCombatStack('brutalidade',-1,${calc.halfLevel})">-</button><span class="pill">${cr.stacks.brutalidade || 0}/${calc.halfLevel}</span><button class="small" style="padding:1px 5px;" onclick="stepCombatStack('brutalidade',1,${calc.halfLevel})">+</button></span>` : ''}
        </div>
      </div>
    `);
  }

  if (ownedSpecs.includes('Especialista em Combate')) {
    const maxP = spProg.preparoMax || 0;
    const curP = (cr.preparoCur === null || cr.preparoCur === undefined) ? maxP : clamp(cr.preparoCur, 0, maxP);
    const combLv = specLvs['Especialista em Combate'] || 0;
    const advArtes = (oc.artesAprendidas || []).map(id => ARTES_COMBATE_DEF.find(a => a.id === id)).filter(Boolean);
    const hasDev = (c.specAbilities || []).some(sa => sa && sa.name === 'Postura da Devastação' && sa.active !== false);
    meterBoxes.push(`
      <div class="qc-meter">
        <div class="qc-meter-head">
          <span class="qc-badge cyan">⚔ PREPARO</span>
          <div style="display:flex; gap:3px; align-items:center; flex-wrap:wrap;">
            <button class="small" style="padding:2px 6px;" onclick="stepCombatRes('preparoCur',-1,${maxP})">-</button>
            <span class="pill cyan">${curP}/${maxP}</span>
            <button class="small" style="padding:2px 6px;" onclick="stepCombatRes('preparoCur',1,${maxP})" title="+1 Abate">+1</button>
            <button class="small success" style="padding:2px 6px;" onclick="stepCombatRes('preparoCur',2,${maxP})" title="Analisar Campo (+2 Preparo)">+2 Analisar</button>
            ${combLv >= 4 ? `<button class="small gold" onclick="openGolpeEspecialBuilder()">⚡ Golpe Especial</button>` : ''}
          </div>
        </div>
        <div class="qc-actions">
          ${ARTES_COMBATE_DEF.filter(a => a.tier === 'base').concat(advArtes).map(a => `<button class="small" onclick="useArteCombate('${a.id}')" title="${esc(a.desc)}">${esc(a.name)} (-${a.cost})</button>`).join('')}
          ${hasDev ? `<span class="prop-chip-wrap"><span class="small-text">Devast.:</span><button class="small" style="padding:1px 5px;" onclick="stepCombatStack('devastacao',-1,20)">-</button><span class="pill crimson">+${cr.stacks.devastacao || 0}</span><button class="small" style="padding:1px 5px;" onclick="stepCombatStack('devastacao',1,20)">+</button><button class="small" style="padding:1px 5px;" onclick="crZeroDevast()">Zerar</button></span>` : ''}
        </div>
      </div>
    `);
  }

  if (ownedSpecs.includes('Especialista em Técnica')) {
    const funds = Array.isArray(oc.fundamentos) ? oc.fundamentos : [];
    const hasEcon = (c.specAbilities || []).some(sa => sa && /Economia de Energia/.test(sa.name));
    if (funds.length || hasEcon) {
      meterBoxes.push(`
        <div class="qc-meter">
          <div class="qc-meter-head">
            <span class="qc-badge cyan">✦ FUNDAMENTOS</span>
            ${hasEcon ? `<span class="prop-chip-wrap"><span class="small-text">Economia:</span><span class="pill gold">${cr.econPeCur || 0} PE</span><button class="small success" style="padding:2px 6px;" onclick="transferEconPE()">Usar</button></span>` : ''}
          </div>
          <div class="qc-actions">
            ${funds.map(fn => {
              const on = (c.activeFundamentos || []).includes(fn);
              return `<span class="cond-chip ${on ? 'prop-on' : ''}" onclick="toggleActiveFundamento('${escAttr(fn)}')">${on ? '✓ ' : ''}${esc(fn)}</span>`;
            }).join('')}
          </div>
        </div>
      `);
    }
  }

  if (ownedSpecs.includes('Controlador') || (c.specAbilities || []).some(sa => sa && /^(Guarda Viva|Rede de Detecção)$/i.test(sa.name))) {
    const maxAct = spProg.ctrlActiveMax || 2;
    const invMax = calc.invocPeMax || 0;
    const invCur = (cr.invocPeCur === null || cr.invocPeCur === undefined) ? invMax : clamp(cr.invocPeCur, 0, invMax);
    const hasAs = (c.specAbilities || []).some(sa => sa && sa.name === 'Invocação Às');
    meterBoxes.push(`
      <div class="qc-meter">
        <div class="qc-meter-head">
          <span class="qc-badge gold">式 CONTROLADOR</span>
          <div style="display:flex; gap:5px; align-items:center; flex-wrap:wrap;">
            <span class="small-text">Ativas:</span>
            <button class="small" style="padding:1px 5px;" onclick="stepCombatRes('activeShikis',-1,${maxAct})">-</button>
            <span class="pill cyan">${cr.activeShikis || 0}/${maxAct}</span>
            <button class="small" style="padding:1px 5px;" onclick="stepCombatRes('activeShikis',1,${maxAct})">+</button>
            <span class="small-text">≤3m:</span>
            <button class="small" style="padding:1px 5px;" onclick="setNearbyShikis(${(c.nearbyShikis || 0) - 1})">-</button>
            <span class="pill">${c.nearbyShikis || 0}</span>
            <button class="small" style="padding:1px 5px;" onclick="setNearbyShikis(${(c.nearbyShikis || 0) + 1})">+</button>
            ${invMax > 0 ? `<span class="small-text">Res.:</span><button class="small" style="padding:1px 5px;" onclick="stepCombatRes('invocPeCur',-1,${invMax})">-</button><span class="pill gold">${invCur}/${invMax} PE</span><button class="small" style="padding:1px 5px;" onclick="stepCombatRes('invocPeCur',1,${invMax})">+</button>` : ''}
          </div>
        </div>
        ${hasAs || calc.ctrlApogeu ? `<div class="qc-actions">
          ${calc.ctrlApogeu ? `<span class="pill gold">Apogeu: ${esc(calc.ctrlApogeu)}</span>` : ''}
          ${hasAs ? `<button class="small success" onclick="useInvocacaoAs('heal')">Às: Curar</button><button class="small crimson" onclick="useInvocacaoAs('dmg')">Às: Dano</button><button class="small" onclick="useInvocacaoAs('blind')">Às: Cegar</button>` : ''}
        </div>` : ''}
      </div>
    `);
  }

  if (ownedSpecs.includes('Suporte')) {
    const supMax = calc.supUsesMax || 1;
    const supCur = (cr.suporteUses === null || cr.suporteUses === undefined) ? supMax : clamp(cr.suporteUses, 0, supMax);
    const medMax = spProg.supMedInfalivelUses || 0;
    const medCur = (cr.medInfalivelUses === null || cr.medInfalivelUses === undefined) ? medMax : clamp(cr.medInfalivelUses, 0, medMax);
    meterBoxes.push(`
      <div class="qc-meter">
        <div class="qc-meter-head">
          <span class="qc-badge green">➕ SUPORTE</span>
          <div style="display:flex; gap:4px; align-items:center; flex-wrap:wrap;">
            <span class="small-text">Usos:</span>
            <button class="small" style="padding:1px 5px;" onclick="stepCombatRes('suporteUses',-1,${supMax})">-</button>
            <span class="pill green">${supCur}/${supMax}</span>
            <button class="small" style="padding:1px 5px;" onclick="stepCombatRes('suporteUses',1,${supMax})">+</button>
            <button class="small success" onclick="useSuporteHeal()">🎲 Curar (${esc(spProg.supHealFormula || '2d6')})</button>
          </div>
        </div>
        <div class="qc-actions">
          ${medMax > 0 ? `<button class="small gold" onclick="stepCombatRes('medInfalivelUses',-1,${medMax})">Med. Infalível (${medCur}/${medMax})</button>` : ''}
          ${(specLvs['Suporte'] || 0) >= 3 ? `<button class="small cyan" onclick="usePresencaInspiradora()">Presença Insp. (+${spProg.supInspBonus || 1})</button>` : ''}
          ${(specLvs['Suporte'] || 0) >= 5 ? `<button class="small" onclick="useVersatilidadeSuporte()">Versatilidade (-1 PE)</button>` : ''}
        </div>
      </div>
    `);
  }

  if (ownedSpecs.includes('Restringido')) {
    const hasRepSang = (c.originChoices?.dadivas || []).some(d => (typeof d === 'string' ? d : d.name) === 'Reposição Sanguinária');
    meterBoxes.push(`
      <div class="qc-meter">
        <div class="qc-meter-head">
          <span class="qc-badge gold">⚡ RESTRINGIDO</span>
          <div style="display:flex; gap:4px; flex-wrap:wrap;">
            ${spProg.restSneakDice ? `<button class="small primary" onclick="rollExpression('Ataque Furtivo', '${esc(spProg.restSneakDice)}', 'normal')">🎲 Furtivo ${esc(spProg.restSneakDice)}</button>` : ''}
            ${hasRepSang ? `<button class="small success" onclick="modRes('peCur',3)">+3 Vigor (Abate)</button>` : ''}
          </div>
        </div>
      </div>
    `);
  }

  // Origin & Technique Meters (Derivado, Feto, Âmbar, Projeção, Milagres, Jackpot, Kamo, Transfiguração, Fantoches, Alma, Raio Negro)
  const techNamesAll = calc.allTechNamesNormalized || [normalizePt(c.technique?.name || '')];
  const hasTechLike = (sub) => techNamesAll.some(n => n.includes(sub));
  const specialMeters = [];
  if (c.origin === 'Derivado') {
    const left = getCargaLeft(c, 'energia_antinat', 1);
    specialMeters.push(`<button class="small ${left ? 'cyan' : ''}" onclick="useEnergiaAntinatural()">Energia Antinatural (${left}/1)</button>`);
  }
  if (c.origin === 'Feto Amaldiçoado Híbrido') {
    const hasRep = (c.talents || []).some(t => t && t.name === 'Reposição Sanguínea');
    specialMeters.push(`<button class="small success" onclick="rollVigorMaldito()">🎲 Vigor Maldito (${hasRep ? '2d10' : '1d10'})</button>`);
  }
  if (calc.almaMaldita) {
    const amLeft = getCargaLeft(c, 'alma_maldita', calc.almaMaldita.maxUses);
    specialMeters.push(`<button class="small gold" onclick="useAlmaMaldita()">👁️ Alma Maldita CD ${calc.almaMaldita.cd} (${amLeft}/${calc.almaMaldita.maxUses})</button>`);
  }
  if (calc.hasPurificacaoAlma) {
    const paMax = calc.purificacaoAlmaUsesMax || 1;
    const paLeft = (cr.purificacaoAlmaUses === null || cr.purificacaoAlmaUses === undefined) ? paMax : cr.purificacaoAlmaUses;
    specialMeters.push(`<button class="small success" onclick="usePurificacaoAlma()">✨ Purificar Alma +50% (${paLeft}/${paMax})</button>`);
  }
  if (hasTechLike('ambar')) {
    specialMeters.push(`<span class="prop-chip-wrap"><span class="small-text">Cargas −:</span><button class="small" style="padding:1px 5px;" onclick="stepCombatStack('cargasNeg',-1,10)">-</button><span class="pill gold">${cr.stacks.cargasNeg || 0}</span><button class="small" style="padding:1px 5px;" onclick="stepCombatStack('cargasNeg',1,10)">+</button></span>`);
    specialMeters.push(`<span class="prop-chip-wrap"><span class="small-text">Cargas +:</span><button class="small" style="padding:1px 5px;" onclick="stepCombatStack('cargasPos',-1,10)">-</button><span class="pill cyan">${cr.stacks.cargasPos || 0}</span><button class="small" style="padding:1px 5px;" onclick="stepCombatStack('cargasPos',1,10)">+</button></span>`);
  }
  if ((c.technique?.skills || []).some(s => s && s.name === 'Acúmulo de Velocidade')) {
    specialMeters.push(`<span class="prop-chip-wrap"><span class="small-text">Veloc.:</span><button class="small" style="padding:1px 5px;" onclick="stepCombatStack('velocidade',-1,10)">-</button><span class="pill cyan">+${(cr.stacks.velocidade || 0) * 3}m</span><button class="small" style="padding:1px 5px;" onclick="stepCombatStack('velocidade',1,10)">+</button></span>`);
  }
  if (hasTechLike('milagre')) {
    specialMeters.push(`<span class="prop-chip-wrap"><span class="small-text">Milagres:</span><button class="small" style="padding:1px 5px;" onclick="stepCombatStack('milagres',-1,20)">-</button><span class="pill gold">${cr.stacks.milagres || 0}</span><button class="small" style="padding:1px 5px;" onclick="stepCombatStack('milagres',1,20)">+</button></span>`);
  }
  if (hasTechLike('puro amor') || calc.jackpotActive) {
    specialMeters.push(`<span class="prop-chip-wrap"><span class="small-text">Jackpot:</span><span class="pill gold">${cr.stacks.jackpotRounds || 0}/5 rod.</span><button class="small gold" style="padding:1px 5px;" onclick="stepJackpotRound()">+1 Rod. (PE Máx.)</button><button class="small" style="padding:1px 5px;" onclick="setJackpotReset()">↺</button></span>`);
  }
  if (hasTechLike('kamo')) {
    specialMeters.push(`<span class="prop-chip-wrap"><span class="small-text">Bolsas:</span><button class="small" style="padding:1px 5px;" onclick="stepCombatStack('bolsasSangue',-1,10)">-</button><span class="pill crimson">${cr.stacks.bolsasSangue || 0}</span><button class="small" style="padding:1px 5px;" onclick="stepCombatStack('bolsasSangue',1,10)">+</button></span>`);
  }
  if (hasTechLike('transfiguracao')) {
    specialMeters.push(`<span class="prop-chip-wrap"><span class="small-text">Humanos T.:</span><button class="small" style="padding:1px 5px;" onclick="stepCombatStack('humanosTransf',-1,99)">-</button><span class="pill">${cr.stacks.humanosTransf || 0}</span><button class="small" style="padding:1px 5px;" onclick="stepCombatStack('humanosTransf',1,99)">+</button></span>`);
  }
  if (hasTechLike('manipulacao de fantoches') || c.origin === 'Fantoche Definitivo') {
    const tSkills = c.technique?.skills || [];
    const escIdx = tSkills.findIndex(s => s && normalizePt(s.name) === 'escudo definitivo');
    const albIdx = tSkills.findIndex(s => s && normalizePt(s.name).includes('albatroz'));
    const impIdx = tSkills.findIndex(s => s && normalizePt(s.name) === 'impulso');
    if (escIdx >= 0 && tSkills[escIdx].active !== false) {
      specialMeters.push(`<button class="small cyan" onclick="sustainTechSkill('Escudo Definitivo', 1)">Sust. Escudo (-1 PE)</button>`);
      specialMeters.push(`<button class="small primary" onclick="rollExpression('Escudo Definitivo (Reação)', '2d6', 'normal')">🛡️ Reação 2d6</button>`);
    }
    if (albIdx >= 0 && tSkills[albIdx].active !== false) {
      specialMeters.push(`<button class="small gold" onclick="sustainTechSkill('Modo: Albatroz', 2)">Sust. Albatroz (-2 PE)</button>`);
    }
    if (impIdx >= 0) {
      specialMeters.push(`<button class="small" onclick="showNoticeToast('Impulso!', 'Deslocamento rápido de 7,5m sem provocar Ataque de Oportunidade.', 'info')">💨 Impulso (7,5m s/ AO)</button>`);
    }
  }
  if ((c.aptitudes || []).some(a => a && a.name === 'Raio Negro')) {
    specialMeters.push(`<button class="small gold" onclick="triggerKokusen()">⚡ Acertei Kokusen! (${cr.stacks.kokusen || 0})</button>`);
  }
  if (specialMeters.length) {
    meterBoxes.push(`<div class="qc-meter"><div class="qc-meter-head"><span class="qc-badge gold">呪 ORIGEM &amp; TÉCNICA</span></div><div class="qc-actions">${specialMeters.join('')}</div></div>`);
  }

  const metersStrip = meterBoxes.length ? `<div class="quick-combat-bar">${meterBoxes.join('')}</div>` : '';

  // Strip 2: Aura Elemental + Concentrar Aura + Transferência de Aura
  const hasTransfer = (c.aptitudes || []).some(a => a && a.name === 'Transferência de Aura');
  const conc = calc.concentrarAura;
  const auraBarHtml = (calc.aura?.owned || conc?.owned || hasTransfer) ? `
    <div class="combat-strip ${calc.aura?.active || conc?.bonusDice ? 'aura-on' : ''}">
      <div style="display:flex; flex-direction:column; gap:7px; flex:1; min-width:0;">
        ${calc.aura?.owned ? `
          <div style="display:flex; flex-wrap:wrap; align-items:center; gap:7px;">
            <button class="small ${calc.aura.active ? 'success' : ''}" onclick="toggleAuraElemental()">${calc.aura.active ? '⚡ Aura Ativa' : 'Aura Desativada'}</button>
            <select style="width:auto; min-width:130px; padding:4px 8px;" onchange="setAuraElement(this.value)" title="Elemento da Aura Elemental">
              ${AURA_ELEMENTS.map(el => `<option value="${esc(el)}" ${calc.aura.element === el ? 'selected' : ''}>${esc(el)}</option>`).join('')}
            </select>
            ${calc.aura.aprimorada && calc.aura.active ? `<span class="pill gold">+${esc(calc.aura.bonusDie)} ${esc(calc.aura.element)}</span>` : ''}
            ${calc.aura.aprimorada && calc.aura.active ? `<span class="pill green">Resist.: ${esc(calc.aura.element)}</span>` : ''}
            ${calc.aura.absorcaoDice ? `<span class="pill cyan">Absorção: +${esc(calc.aura.absorcaoDice)}</span>` : ''}
          </div>
        ` : ''}
        ${conc?.owned ? `
          <div class="concentrar-box">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:5px;">
              <span class="small-text"><b>Concentrar Aura</b> (${conc.disabledList.length}/${conc.max} desabilitadas${conc.bonusDice ? ` → <span class="pill gold">+${conc.bonusDice} Força nas armas!</span>` : ''})</span>
              ${conc.disabledList.length ? `<button class="small success" onclick="restoreConcentrarAuras()">↺ Restaurar Auras</button>` : ''}
            </div>
            <div style="display:flex; flex-wrap:wrap; gap:5px;">
              ${conc.availableAuras.length ? conc.availableAuras.map(an => {
                const dis = conc.disabledList.includes(an);
                return `<span class="cond-chip ${dis ? 'active' : ''}" onclick="toggleConcentrarAura('${escAttr(an)}')" title="${dis ? 'Suspensa esta rodada (+1d8 Força)' : 'Clique para desabilitar e ganhar +1d8 Força'}">${dis ? '✕ ' : '✓ '}${esc(an)}</span>`;
              }).join('') : '<span class="small-text">Adicione outras aptidões da categoria Aura para concentrar na arma.</span>'}
            </div>
          </div>
        ` : ''}
        ${hasTransfer ? `
          <div style="display:flex; flex-wrap:wrap; align-items:center; gap:6px;">
            <span class="small-text"><b>Transferência de Aura:</b></span>
            <select style="width:auto; min-width:150px; padding:3px 6px;" onchange="setTransferredAura(this.value, this.value !== '')">
              <option value="">— Nenhuma —</option>
              ${(conc?.availableAuras || []).map(an => `<option value="${esc(an)}" ${c.transferredAura?.active && c.transferredAura?.name === an ? 'selected' : ''}>${esc(an)}</option>`).join('')}
            </select>
            ${c.transferredAura?.active ? `<button class="small danger" onclick="setTransferredAura('', false)">Encerrar</button>` : ''}
          </div>
        ` : ''}
      </div>
    </div>
  ` : '';

  // Strip 3: Category 2 — States & Toggles (SpecAbilities, Aptitudes, Talents, Tech Skills)
  const stanceRx = /^(Postura\s+|Brutalidade$|Espírito de Luta$|Erguer Guarda$|Surto de Adrenalina$|Adrenalina Absoluta$|Ataque Inconsequente$|Foco no Inimigo$|Caçador de Feiticeiros$|Fúria da Vingança$|Armas Absolutas$|Mira Destrutiva$|Letalidade Cirúrgica$|Inimigo Comum$|Adrenalina Intensificadora$)/i;
  const aptStateRx = /^(Aura Impenetrável|Casulo de Energia|Aura Excessiva|Absorção Elemental|Abençoado pelas Faíscas Negras|Aura Embaçada|Aura do Comandante|Expandir Aura|Domínio Simples|Amplificação de Domínio|Espaço em Batalha|Dominância Absoluta|Técnica Esotérica: Cesta Oca de Vime|Emoção da Pétala Decadente)$/i;
  const talentToggleRx = /^(Atirador Preciso|Arremessos Debilitantes|Correr e Atirar|Técnicas de Imobilização|Investida Aprimorada)$/i;
  const toggleChips = [];
  (c.specAbilities || []).forEach((sa, si) => {
    if (sa && stanceRx.test(sa.name)) {
      const isOn = sa.active !== false;
      toggleChips.push(`<span class="cond-chip ${isOn ? 'prop-on' : ''}" onclick="toggleItemActive('specAbility', ${si})" title="${esc(sa.desc || '')}">${isOn ? '✓ ' : ''}${esc(sa.name)}</span>`);
    }
  });
  (c.aptitudes || []).forEach((ap, ai) => {
    if (ap && aptStateRx.test(ap.name)) {
      const isOn = ap.active !== false;
      toggleChips.push(`<span class="cond-chip ${isOn ? 'prop-on' : ''}" onclick="toggleItemActive('aptitude', ${ai})" title="${esc(ap.desc || '')}">${isOn ? '✓ ' : ''}${esc(ap.name)}</span>`);
    }
  });
  (c.talents || []).forEach((tl, ti) => {
    if (tl && talentToggleRx.test(tl.name)) {
      const isOn = tl.active !== false;
      toggleChips.push(`<span class="cond-chip ${isOn ? 'prop-on' : ''}" onclick="toggleItemActive('talent', ${ti})" title="${esc(tl.desc || '')}">${isOn ? '✓ ' : ''}${esc(tl.name)}</span>`);
    }
  });
  (c.technique?.skills || []).forEach((sk, ski) => {
    if (sk && sk.mode === 'toggle') {
      const isOn = sk.active !== false;
      toggleChips.push(`<span class="cond-chip ${isOn ? 'prop-on' : ''}" onclick="toggleItemActive('techSkill', ${ski})" title="${esc(sk.desc || '')}">${isOn ? '✓ ' : ''}${esc(sk.name)}</span>`);
    }
  });
  const togglesBarHtml = toggleChips.length ? `
    <div class="combat-strip">
      <div style="display:flex; flex-wrap:wrap; align-items:center; gap:6px; flex:1;">
        <span class="qc-badge">⇄ ESTADOS</span>
        ${toggleChips.join('')}
      </div>
    </div>
  ` : '';

  // Strip 4: Category 3 — Turn Action Buttons (Talents, Aptitudes, SpecAbilities, Uniforms)
  const actBtns = [];
  const talActNames = ['Favorecido pela Sorte', 'Discurso Motivador', 'Técnicas Agressivas de Escudo', 'Técnicas de Esquiva', 'Determinado a Viver', 'Reposição Sanguínea', 'Regeneração Maior', 'Expansão de Reserva'];
  (c.talents || []).forEach(t => {
    if (!t || !talActNames.includes(t.name)) return;
    let lbl = t.name;
    if (t.name === 'Favorecido pela Sorte') lbl += ` (${getCargaLeft(c, 'sorte', 3)}/3)`;
    else if (t.name === 'Técnicas de Esquiva') lbl += ` (${getCargaLeft(c, 'esquiva_tal', Math.max(1, calc.attrs.des?.mod || 1))})`;
    else if (t.name === 'Determinado a Viver') lbl += ` (${getCargaLeft(c, 'det_viver', 1)}/1)`;
    else if (t.name === 'Expansão de Reserva') lbl += ` (${getCargaLeft(c, 'energia_antinat', 1)}/1)`;
    actBtns.push(`<button class="small" onclick="useTalentAction('${escAttr(t.name)}')">🎲 ${esc(lbl)}</button>`);
  });
  const aptActRx = /^(Canalizar em Golpe|Canalização Avançada|Canalização Máxima|Cobrir-se|Cobertura Avançada|Projetar Energia|Projeção Avançada|Projeção Máxima|Energia Reversa|Cura Amplificada|Canalizar Energia Reversa|Aura Lacerante|Aura Drenadora|Aura Anuladora|Aura de Contenção|Golpe com Aura|Punho Divergente|Estímulo Muscular|Anular Técnica|Técnicas de Barreira|Barreira Imediata|Aura Embaçada)$/i;
  (c.aptitudes || []).forEach(ap => {
    if (!ap || !aptActRx.test(ap.name)) return;
    if (/^(Canalizar em Golpe|Canalização Avançada|Canalização Máxima)$/.test(ap.name)) {
      const mx = Math.max(1, calc.aptLevels?.controle || 1);
      const sp = clamp(c.aptSpend?.canalizar || mx, 1, mx);
      actBtns.push(`<span class="prop-chip-wrap"><button class="small cyan" onclick="useActiveAptitude('${escAttr(ap.name)}')">⚡ ${esc(ap.name)} (${sp} PE)</button><input type="number" min="1" max="${mx}" value="${sp}" style="width:38px; padding:2px;" onchange="setAptSpend('canalizar',this.value)" /></span>`);
    } else if (/^(Cobrir-se|Cobertura Avançada)$/.test(ap.name)) {
      const mx = Math.max(2, 2 + (calc.aptLevels?.controle || 0) * 2);
      const sp = clamp(c.aptSpend?.cobrir || 1, 1, mx);
      actBtns.push(`<span class="prop-chip-wrap"><button class="small cyan" onclick="useActiveAptitude('${escAttr(ap.name)}')">🛡 ${esc(ap.name)} (${sp} PE)</button><input type="number" min="1" max="${mx}" value="${sp}" style="width:38px; padding:2px;" onchange="setAptSpend('cobrir',this.value)" /></span>`);
    } else if (/^(Projetar Energia|Projeção Avançada|Projeção Máxima)$/.test(ap.name)) {
      const mx = Math.max(1, 1 + (calc.aptLevels?.controle || 0));
      const sp = clamp(c.aptSpend?.projetar || mx, 1, mx);
      actBtns.push(`<span class="prop-chip-wrap"><button class="small primary" onclick="useActiveAptitude('${escAttr(ap.name)}')">💥 ${esc(ap.name)} (${sp} PE)</button><input type="number" min="1" max="${mx}" value="${sp}" style="width:38px; padding:2px;" onchange="setAptSpend('projetar',this.value)" /></span>`);
    } else if (/^(Energia Reversa|Cura Amplificada)$/.test(ap.name)) {
      const mx = (/Amplificada/.test(ap.name) ? 1 + (calc.aptLevels?.reversa || 0) : 1 + Math.floor((calc.aptLevels?.reversa || 0) / 2)) + (calc.jackpotActive ? 2 : 0) + (c.trainings?.energia_reversa?.[0] ? 1 : 0);
      const sp = clamp(c.aptSpend?.er || 1, 1, Math.max(1, mx));
      actBtns.push(`<span class="prop-chip-wrap"><button class="small success" onclick="useActiveAptitude('${escAttr(ap.name)}')">♥ ${esc(ap.name)} (${sp} ER)</button><input type="number" min="1" max="${Math.max(1, mx)}" value="${sp}" style="width:38px; padding:2px;" onchange="setAptSpend('er',this.value)" /></span>`);
    } else {
      actBtns.push(`<button class="small cyan" onclick="useActiveAptitude('${escAttr(ap.name)}')">⚡ ${esc(ap.name)}</button>`);
    }
  });
  const specActRx = /^(Sobrevivente|Puxar um Ar|Golpe da Mão Aberta|Eliminar e Continuar|Voadora|Ataque Extra|Surto de Ação|Explosão Defensiva|Sacrifício pela Energia|Protetor|Cobrir Aliado|Descarga Reanimadora|Ainda de Pé|Resiliência pela Adrenalina|Disparada Trovejante|Precisão Forçada)$/;
  (c.specAbilities || []).forEach((sa, si) => {
    if (!sa) return;
    if (sa.resourceActionMode && (sa.actionFormula || sa.secondaryTempFormula)) {
      const cls = sa.resourceActionMode === 'pvTemp' ? 'gold' : sa.resourceActionMode === 'peTemp' ? 'cyan' : 'success';
      const ico = sa.resourceActionMode === 'peTemp' ? '⚡' : sa.resourceActionMode === 'pvTemp' ? '🛡️' : '💚';
      actBtns.push(`<button class="small ${cls}" onclick="useCustomResourceItem('specAbility', ${si})">${ico} ${esc(sa.name)}${(sa.maxUses || 0) > 0 ? ` (${sa.curUses ?? sa.maxUses}/${sa.maxUses})` : ''}</button>`);
    } else if (specActRx.test(sa.name) || (sa.cost && sa.cost !== '-') || (sa.maxUses || 0) > 0) {
      actBtns.push(`<button class="small" onclick="useSpecAction(${si})">⚡ ${esc(sa.name)}${(sa.maxUses || 0) > 0 ? ` (${sa.curUses ?? sa.maxUses}/${sa.maxUses})` : ''}</button>`);
    }
  });
  (c.talents || []).forEach((tl, ti) => {
    if (tl && tl.resourceActionMode && (tl.actionFormula || tl.secondaryTempFormula)) {
      const cls = tl.resourceActionMode === 'pvTemp' ? 'gold' : tl.resourceActionMode === 'peTemp' ? 'cyan' : 'success';
      const ico = tl.resourceActionMode === 'peTemp' ? '⚡' : tl.resourceActionMode === 'pvTemp' ? '🛡️' : '💚';
      actBtns.push(`<button class="small ${cls}" onclick="useCustomResourceItem('talent', ${ti})">${ico} ${esc(tl.name)}</button>`);
    }
  });
  (c.aptitudes || []).forEach((ap, ai) => {
    if (ap && ap.resourceActionMode && (ap.actionFormula || ap.secondaryTempFormula)) {
      const cls = ap.resourceActionMode === 'pvTemp' ? 'gold' : ap.resourceActionMode === 'peTemp' ? 'cyan' : 'success';
      const ico = ap.resourceActionMode === 'peTemp' ? '⚡' : ap.resourceActionMode === 'pvTemp' ? '🛡️' : '💚';
      actBtns.push(`<button class="small ${cls}" onclick="useCustomResourceItem('aptitude', ${ai})">${ico} ${esc(ap.name)}</button>`);
    }
  });
  (c.uniform?.props || []).forEach(pn => {
    if (['Revestido com Espinhos', 'Escaldante', 'Distorcivo', 'Estimulante', 'Repulsor', 'Ricochete'].includes(pn)) {
      const isCharge = !['Revestido com Espinhos', 'Escaldante'].includes(pn);
      actBtns.push(`<button class="small gold" onclick="useUniformPropAction('${escAttr(pn)}')">🧥 ${esc(pn)}${isCharge ? ` (${getCargaLeft(c, 'unif_' + pn, calc.maestria)}/${calc.maestria})` : ''}</button>`);
    }
  });
  const hasChaveiroAbs = (c.inventory || []).some(it => it && it.equipped && it.active !== false && /chaveiro absorsor/i.test(it.name || ''));
  const hasFaixaFoco = (c.inventory || []).some(it => it && it.equipped && it.active !== false && /faixa de foco/i.test(it.name || ''));
  const hasMantoCelere = (c.inventory || []).some(it => it && it.equipped && it.active !== false && /manto c[ée]lere/i.test(it.name || ''));
  if (hasChaveiroAbs) actBtns.push(`<button class="small cyan" onclick="useQuickAccessoryAction('chaveiro_abate')" title="Chaveiro Absorsor: recupera +2 PE ao abater inimigo">🔑 Chaveiro (+2 PE Abate)</button>`);
  if (hasFaixaFoco) actBtns.push(`<button class="small gold" onclick="useQuickAccessoryAction('faixa_foco')" title="Faixa de Foco: mantém a concentração automaticamente sem rolar (2×/dia)">🎗️ Faixa de Foco (${getCargaLeft(c, 'faixa_foco', 2)}/2)</button>`);
  if (hasMantoCelere) actBtns.push(`<button class="small cyan" onclick="useQuickAccessoryAction('manto_distorciva')" title="Manto Célere (Distorciva): impõe desvantagem no ataque recebido (Maestria/desc.)">🧥 Distorciva Manto (${getCargaLeft(c, 'manto_distorciva', calc.maestria)}/${calc.maestria})</button>`);
  (c.weapons || []).forEach(w => {
    if (!w || !w.equipped) return;
    const wr = computeWeaponRoll(w, c, calc);
    if (wr.hasHarmonizada) actBtns.push(`<button class="small cyan" onclick="useQuickAccessoryAction('harmonizada_crit', '${escAttr(w.id)}')" title="${esc(w.name)} (Harmonizada): +1 PE Temp no crítico">✨ Harmon. (+1 PE Temp)</button>`);
    if (wr.hasDrenadora) actBtns.push(`<button class="small crimson" onclick="useQuickAccessoryAction('drenadora_abate', '${escAttr(w.id)}')" title="${esc(w.name)} (Drenadora): +2 PE ao abater inimigo">🩸 Drenad. (+2 PE Abate)</button>`);
    if (wr.hasArmazenadora) {
      const stPe = clamp(parseInt(c.storedWeaponPe?.[w.id] || 0, 10) || 0, 0, 5);
      actBtns.push(`<span class="prop-chip-wrap" title="${esc(w.name)} (Armazenadora): PE guardado"><span class="small-text">🔋 ${esc(w.name.slice(0,12))} ${stPe}/5</span><button class="small" style="padding:1px 5px;" onclick="stepWeaponStoredPe('${escAttr(w.id)}', -1)">−</button><button class="small cyan" style="padding:1px 5px;" onclick="stepWeaponStoredPe('${escAttr(w.id)}', 1)">+</button></span>`);
    }
    if (wr.hasVeuDaNoite) actBtns.push(`<button class="small" onclick="useQuickAccessoryAction('veu_noite', '${escAttr(w.id)}')" title="Véu da Noite: ficar Invisível (1×/noite)">🌑 Véu (${getCargaLeft(c, 'veu_noite', 1)}/1)</button>`);
  });
  const actionsBarHtml = actBtns.length ? `
    <div class="combat-strip">
      <div style="display:flex; flex-wrap:wrap; align-items:center; gap:5px; flex:1;">
        <span class="qc-badge primary">⚡ AÇÕES</span>
        ${actBtns.join('')}
      </div>
    </div>
  ` : '';

  return nucleiStrip + puppetStrip + metersStrip + auraBarHtml + togglesBarHtml + actionsBarHtml;
}

// Helper callbacks used by Quick Combat Bar
function crZeroDevast() { ensureCR(currentChar()).stacks.devastacao = 0; renderApp(); }
function stepWeaponStoredPe(wId, delta) {
  const c = currentChar();
  if (!c || !wId) return;
  c.storedWeaponPe = (c.storedWeaponPe && typeof c.storedWeaponPe === 'object') ? c.storedWeaponPe : {};
  const next = clamp((parseInt(c.storedWeaponPe[wId] || 0, 10) || 0) + delta, 0, 5);
  c.storedWeaponPe[wId] = next;
  renderApp();
}
function setWeaponElementTune(wId, elem) {
  const c = currentChar();
  if (!c || !wId) return;
  c.weaponElementTune = (c.weaponElementTune && typeof c.weaponElementTune === 'object') ? c.weaponElementTune : {};
  if (elem) c.weaponElementTune[wId] = elem;
  else delete c.weaponElementTune[wId];
  renderApp();
}
function toggleResistDeathIgnore() {
  const c = currentChar();
  if (!c) return;
  const cr = ensureCR(c);
  const left = getCargaLeft(c, 'resist_death', 1);
  if (left > 0) {
    cr.cargas.resist_death = 0;
    showNoticeToast('Treino de Resistência!', '1ª falha em Teste de Morte ignorada nesta cena (recupera no Descanso).', 'success');
  } else {
    delete cr.cargas.resist_death;
    showNoticeToast('Carga restaurada', '1ª falha em Teste de Morte disponível novamente.', 'info');
  }
  renderApp();
}
function useQuickAccessoryAction(kind, wId = '') {
  const c = currentChar();
  if (!c) return;
  const calc = computeSheetFull(c);
  const cr = ensureCR(c);
  if (kind === 'chaveiro_abate' || kind === 'drenadora_abate') {
    const lbl = kind === 'chaveiro_abate' ? 'Chaveiro Absorsor' : 'Arma Drenadora';
    c.peCur = Math.min(calc.peMax, (c.peCur || 0) + 2);
    renderApp();
    showNoticeToast(`${lbl} (+2 PE)`, `PE atual: ${c.peCur}/${calc.peMax}`, 'success');
  } else if (kind === 'faixa_foco') {
    const left = getCargaLeft(c, 'faixa_foco', 2);
    if (left <= 0) { showNoticeToast('Faixa de Foco', 'Sem cargas restantes hoje (recupera no Descanso Longo).', 'info'); return; }
    cr.cargas.faixa_foco = left - 1;
    renderApp();
    showNoticeToast(`Faixa de Foco (${left - 1}/2)`, 'Sucesso automático! Você manteve a concentração sem precisar rolar o teste (2×/dia).', 'success');
  } else if (kind === 'manto_distorciva') {
    const left = getCargaLeft(c, 'manto_distorciva', calc.maestria);
    if (left <= 0) { showNoticeToast('Manto Célere (Distorciva)', 'Sem cargas restantes (recupera no Descanso Longo).', 'info'); return; }
    cr.cargas.manto_distorciva = left - 1;
    renderApp();
    showNoticeToast(`Manto Célere — Distorciva (${left - 1}/${calc.maestria})`, 'Atacante sofre desvantagem no ataque!', 'success');
  } else if (kind === 'harmonizada_crit') {
    c.peTemp = (parseInt(c.peTemp || 0, 10) || 0) + 1;
    renderApp();
    showNoticeToast('Arma Harmonizada (+1 PE Temp)', `PE Temporário: ${c.peTemp}`, 'success');
  } else if (kind === 'veu_noite') {
    const left = getCargaLeft(c, 'veu_noite', 1);
    if (left <= 0) { showNoticeToast('Véu da Noite', 'Já usado nesta noite (recupera no Descanso Longo).', 'info'); return; }
    cr.cargas.veu_noite = 0;
    renderApp();
    showNoticeToast('Véu da Noite!', 'Você fica Invisível (1×/noite)!', 'success');
  }
}
function transferEconPE() {
  const c = currentChar();
  const calc = computeSheetFull(c);
  const cr = ensureCR(c);
  const g = cr.econPeCur || 0;
  if (!g) { showNoticeToast('Economia vazia', 'Realize um Descanso Curto ou Longo para armazenar PE.', 'info'); return; }
  c.peCur = Math.min(calc.peMax, c.peCur + g);
  cr.econPeCur = 0;
  renderApp();
  showNoticeToast('Economia de Energia', `+${g} PE transferidos para o estoque atual!`, 'success');
}
function useSuporteHeal() {
  const c = currentChar();
  const calc = computeSheetFull(c);
  const cr = ensureCR(c);
  const mx = calc.supUsesMax || 1;
  const cur = (cr.suporteUses === null || cr.suporteUses === undefined) ? mx : cr.suporteUses;
  cr.suporteUses = Math.max(0, cur - 1);
  const adj = applyHealPerDieBonus(calc.specProgression?.supHealFormula || '2d6', 'Suporte em Combate (Cura)', calc);
  rollExpression(adj.label, adj.expr, 'normal');
  renderApp();
}
function rollSuporteHealFree() {
  const c = currentChar();
  const calc = computeSheetFull(c);
  const adj = applyHealPerDieBonus(calc.specProgression?.supHealFormula || '2d6', 'Cura: Suporte em Combate', calc);
  rollExpression(adj.label, adj.expr, 'normal');
}
function usePresencaInspiradora() {
  const c = currentChar();
  const calc = computeSheetFull(c);
  const bonus = calc.specProgression?.supInspBonus || 1;
  const cost = 2 * bonus;
  spendCharPE(c, cost);
  renderApp();
  showNoticeToast(`Presença Inspiradora (-${cost} PE)`, `Aliados em até 9m ganham +${bonus} em todas as perícias na cena!`, 'success');
}
function useVersatilidadeSuporte() {
  const c = currentChar();
  const calc = computeSheetFull(c);
  spendCharPE(c, 1);
  renderApp();
  showNoticeToast('Versatilidade (-1 PE)', `Soma +${calc.maestria} (Maestria) em uma perícia não treinada!`, 'success');
}
function useEnergiaAntinatural() {
  const c = currentChar();
  const calc = computeSheetFull(c);
  const cr = ensureCR(c);
  const left = getCargaLeft(c, 'energia_antinat', 1);
  if (left <= 0) { showNoticeToast('Já usada hoje', 'Recupera no Descanso Longo.', 'info'); return; }
  cr.cargas.energia_antinat = 0;
  const gain = calc.maestria * 2;
  c.peCur = Math.min(calc.peMax, c.peCur + gain);
  const hasExp = (c.talents || []).some(t => t && t.name === 'Expansão de Reserva');
  if (hasExp) c.peTemp = (c.peTemp || 0) + Math.floor(calc.maestria / 2);
  renderApp();
  showNoticeToast('Energia Antinatural!', `+${gain} PE${hasExp ? ` e +${Math.floor(calc.maestria / 2)} PE temp.` : ''} recuperados!`, 'success');
}
function rollVigorMaldito() {
  const c = currentChar();
  const calc = computeSheetFull(c);
  const hasRep = (c.talents || []).some(t => t && t.name === 'Reposição Sanguínea');
  const adj = applyHealPerDieBonus(hasRep ? '2d10' : '1d10', 'Vigor Maldito (Cura)', calc);
  const r = rollExpression(adj.label, adj.expr, 'normal') || 0;
  c.pvCur = Math.min(calc.pvMax, c.pvCur + r);
  renderApp();
}
function stepJackpotRound() {
  const c = currentChar();
  const calc = computeSheetFull(c);
  const cr = ensureCR(c);
  cr.stacks.jackpotRounds = clamp((cr.stacks.jackpotRounds || 0) + 1, 0, 5);
  c.peCur = calc.peMax;
  renderApp();
  showNoticeToast(`🎰 Jackpot (Rodada ${cr.stacks.jackpotRounds}/5)`, 'PE restaurados ao máximo!', 'success');
}
function setJackpotReset() { ensureCR(currentChar()).stacks.jackpotRounds = 0; renderApp(); }

// --- 8. Extra Origin & Specialization Choice Panels for renderPageHabilidades ---
function renderV26OriginChoicesHtml(c, calc) {
  const oc = c.originChoices || {};
  const allSkills = SKILLS_DEF.map(s => s.name);
  let h = '';
  if (c.origin === 'Sem Técnica') {
    const es = oc.empenhoSkills || { lv3: ['', '', ''], lv13: ['', ''], lv17: ['', ''] };
    h += `<div class="item-box" style="margin-top:8px;">
      <div class="small-text" style="font-weight:800; margin-bottom:5px;">Empenho Implacável — Escolhas de Perícia</div>
      <div class="grid-3" style="gap:5px; margin-bottom:5px;">${[0,1,2].map(i => `<div class="field"><label>Nív 3 (+1)</label><select onchange="setEmpenhoSkill('lv3',${i},this.value)"><option value="">—</option>${allSkills.map(s => `<option ${es.lv3?.[i] === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></div>`).join('')}</div>
      <div class="grid-2" style="gap:5px; margin-bottom:5px;">${[0,1].map(i => `<div class="field"><label>Nív 13 (+2)</label><select onchange="setEmpenhoSkill('lv13',${i},this.value)"><option value="">—</option>${allSkills.map(s => `<option ${es.lv13?.[i] === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></div>`).join('')}</div>
      <div class="grid-2" style="gap:5px;">${[0,1].map(i => `<div class="field"><label>Nív 17 (+3)</label><select onchange="setEmpenhoSkill('lv17',${i},this.value)"><option value="">—</option>${allSkills.map(s => `<option ${es.lv17?.[i] === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></div>`).join('')}</div>
      <div class="field" style="margin-top:6px;"><label>Técnicas de Estilo extras (Expansão de Estilo)</label><input type="number" min="0" value="${oc.novoEstiloCount || 0}" onchange="setOriginChoicePath('novoEstiloCount', Math.max(0,+this.value||0))" /></div>
    </div>`;
  }
  if (c.origin === 'Herdado') {
    const clDef = CLANS[c.clan] || CLANS['Clã Gojo'];
    const clPool = clDef.skills || allSkills;
    const picked = oc.clanSkillsPicked || [];
    h += `<div class="item-box" style="margin-top:8px;">
      <div class="item-top" style="margin-bottom:4px;">
        <span class="small-text"><b>Maestrias de Clã (${esc(c.clan)})</b></span>
        <select style="width:auto; padding:3px 6px;" onchange="setOriginChoicePath('clanSkillsMode', this.value)">
          <option value="two" ${oc.clanSkillsMode !== 'one' ? 'selected' : ''}>2 Maestrias</option>
          <option value="one" ${oc.clanSkillsMode === 'one' ? 'selected' : ''}>1 Especialista</option>
        </select>
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:5px;">
        ${clPool.map(sk => `<span class="cond-chip ${picked.includes(sk) ? 'prop-on' : ''}" onclick="toggleClanSkillPicked('${escAttr(sk)}')">${picked.includes(sk) ? '✓ ' : ''}${esc(sk)}</span>`).join('')}
      </div>
      ${c.clan === 'Clã Inumaki' ? `<div class="field" style="margin-top:6px;"><label>Vantagem de Clã (Perícia CAR)</label><select onchange="setOriginChoicePath('inumakiSkill', this.value)">${['Persuasão','Enganação','Intimidação','Performance'].map(s => `<option ${oc.inumakiSkill === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>` : ''}
      ${c.clan === 'Clã Gojo' ? `<div class="small-text" style="margin-top:5px;">Potencial Lendário: <b>+${1 + Math.floor(calc.level / 5)}</b> hab. de técnica extras já somadas!</div>` : ''}
    </div>`;
  }
  if (c.origin === 'Feto Amaldiçoado Híbrido') {
    if ((oc.anatomies || []).some(a => (typeof a === 'string' ? a : a.name) === 'Arma Natural')) {
      h += `<div class="item-box" style="margin-top:8px;">
        <div class="small-text" style="font-weight:800; margin-bottom:4px;">Arma Natural (${calc.armaNatural?.dmg || '1d6'})</div>
        <div class="grid-2" style="gap:6px;">
          <div class="field"><label>Atributo</label><select onchange="setOriginChoicePath('armaNaturalAttr', this.value)"><option value="for" ${oc.armaNaturalAttr !== 'des' ? 'selected' : ''}>Força</option><option value="des" ${oc.armaNaturalAttr === 'des' ? 'selected' : ''}>Destreza</option></select></div>
          <div class="field"><label>Tipo de Dano</label><select onchange="setOriginChoicePath('armaNaturalType', this.value)">${['Cortante','Impacto','Perfurante'].map(t => `<option ${oc.armaNaturalType === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
        </div>
      </div>`;
    }
    if (calc.level >= 10 && (oc.anatomies || []).some(a => (typeof a === 'string' ? a : a.name) === 'Carapaça Mutante')) {
      h += `<div class="item-box" style="margin-top:8px;"><div class="field"><label>Carapaça Mutante Nív. 10 (Imunidade Física)</label><select onchange="setOriginChoicePath('carapacaImmunity', this.value)"><option value="">— Escolher —</option>${['Cortante','Impacto','Perfurante'].map(t => `<option ${oc.carapacaImmunity === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div></div>`;
    }
  }
  if (c.origin === 'Corpo Amaldiçoado Mutante') {
    const linked = getLinkedNuclei(c);
    const others = characters.filter(ch => ch.id !== c.id && (!ch.nucleusGroup?.groupId || ch.nucleusGroup.groupId !== c.nucleusGroup?.groupId));
    h += `<div class="item-box" style="margin-top:8px;">
      <div class="item-top" style="margin-bottom:6px;">
        <span class="small-text"><b>Núcleos Compartilhados (${linked.length || 1})</b></span>
        <div class="btn-pair">
          <button class="small primary" onclick="openCreateNucleusModal()">+ Novo Núcleo</button>
          ${linked.length >= 2 ? `<button class="small cyan" onclick="levelUpAllNuclei()">+1 Nív. Todos</button>` : ''}
        </div>
      </div>
      ${linked.map(n => `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap; padding:4px 0; border-top:1px solid var(--border);">
          <span class="small-text"><b>${esc(n.name)}</b> (Nív ${n.level} • ${esc(n.spec)})</span>
          <div class="btn-pair">
            <select style="width:auto; padding:2px 4px;" onchange="setNucleusStatus('${esc(n.id)}', this.value)">
              <option value="active" ${(n.nucleusGroup?.status || 'active') === 'active' ? 'selected' : ''}>Ativo</option>
              <option value="disabled" ${n.nucleusGroup?.status === 'disabled' ? 'selected' : ''}>Desativado</option>
              <option value="destroyed" ${n.nucleusGroup?.status === 'destroyed' ? 'selected' : ''}>Destruído</option>
            </select>
            ${n.id !== c.id ? `<button class="small cyan" onclick="switchNucleus('${esc(n.id)}')">Ativar</button><button class="small danger" onclick="unlinkNucleus('${esc(n.id)}')">✕</button>` : '<span class="pill green">Atual</span>'}
          </div>
        </div>
      `).join('')}
      ${others.length ? `<div class="field" style="margin-top:6px;"><label>Vincular ficha existente como Núcleo</label><select onchange="if(this.value){linkExistingAsNucleus(this.value); this.value='';}"><option value="">+ Escolher ficha salva...</option>${others.map(o => `<option value="${esc(o.id)}">${esc(o.name)} (Nív ${o.level} • ${esc(o.spec)})</option>`).join('')}</select></div>` : ''}
      <div class="small-text" style="margin-top:5px;">Integridade da Alma, Técnica(s) Base e <b>Invocações</b> são sincronizadas automaticamente entre todos os núcleos vinculados; <b>Núcleos Reforçados</b> e <b>Especializados</b> valem para todo o grupo!</div>
    </div>`;
  }
  if (c.origin === 'Fantoche Definitivo' && typeof getPuppetLinkInfo === 'function') {
    const pInfo = getPuppetLinkInfo(c);
    const others = characters.filter(ch => ch.id !== c.id && ch.origin !== 'Fantoche Definitivo');
    h += `<div class="item-box" style="margin-top:8px;">
      <div class="item-top" style="margin-bottom:6px;">
        <span class="small-text"><b>Ligado ao Mestre (${pInfo.master ? esc(pInfo.master.name) : 'Não vinculado'})</b></span>
        ${pInfo.master ? `<div class="btn-pair"><button class="small cyan" onclick="switchPuppetSheet('${esc(pInfo.master.id)}')">Abrir Mestre</button><button class="small danger" onclick="unlinkPuppet()">Desvincular</button></div>` : ''}
      </div>
      ${!pInfo.master && others.length ? `<div class="field"><label>Vincular Ficha do Mestre (PE, Aptidões e Visão)</label><select onchange="if(this.value){linkExistingPuppet(this.value); this.value='';}"><option value="">+ Escolher Mestre...</option>${others.map(o => `<option value="${esc(o.id)}">${esc(o.name)} (Nív ${o.level} • ${esc(o.spec)})</option>`).join('')}</select></div>` : ''}
      <div class="small-text">Imune a Veneno, Envenenado e Dano na Alma. Sem efeitos de refeições ou Medicina. Compartilha PE Máx./Atual, Aptidões e perícias mentais (👁️) com o Mestre vinculado!</div>
    </div>`;
  }
  return h;
}

function renderV26SpecExtraHtml(c, calc) {
  const oc = c.originChoices || {};
  const ownedSpecs = calc.ownedSpecs || [c.spec];
  const specAbs = new Set((c.specAbilities || []).map(x => x.name));
  const allSkills = SKILLS_DEF.map(s => s.name);
  let h = '';
  if (ownedSpecs.includes('Lutador')) {
    const picked = oc.lutManobras || [];
    h += `<div class="item-box" style="margin-top:6px;">
      <div class="small-text" style="margin-bottom:4px;"><b>Manobras de Empolgação</b> (Ref. ${calc.specProgression?.lutManobras || 2} — selecionadas: ${picked.length})</div>
      <div style="display:flex; flex-wrap:wrap; gap:5px;">
        ${LUTADOR_MANOBRAS_DEF.filter(m => m.tier === 'base').map(m => `<span class="cond-chip ${picked.includes(m.id) ? 'prop-on' : ''}" onclick="toggleLutManobra('${m.id}')" title="${esc(m.desc)}">${picked.includes(m.id) ? '✓ ' : ''}${esc(m.name)}</span>`).join('')}
      </div>
      ${specAbs.has('Dedicação em Arma') ? `<div style="margin-top:6px;"><div class="small-text"><b>Armas Dedicadas (${(oc.dedicatedWeapons || []).length}/3):</b></div><div style="display:flex; flex-wrap:wrap; gap:5px; margin-top:3px;">${(c.weapons || []).map(w => `<span class="cond-chip ${(oc.dedicatedWeapons || []).includes(w.id) ? 'prop-on' : ''}" onclick="toggleDedicatedWeapon('${esc(w.id)}')">${esc(w.name)}</span>`).join('')}</div></div>` : ''}
      ${specAbs.has('Corpo Supremo') ? `<div class="field" style="margin-top:6px;"><label>Corpo Supremo: +1 Tipo de Dano c/ RD = Nív.</label><select onchange="setOriginChoicePath('corpoSupremoResist', this.value)"><option value="">— Escolher —</option>${AURA_ELEMENTS.map(el => `<option ${oc.corpoSupremoResist === el ? 'selected' : ''}>${el}</option>`).join('')}</select></div>` : ''}
    </div>`;
  }
  if (ownedSpecs.includes('Especialista em Combate')) {
    const artes = oc.artesAprendidas || [];
    const elMax = calc.level >= 17 ? 3 : calc.level >= 9 ? 2 : 1;
    const gEl = oc.golpeElementalTypes || [];
    h += `<div class="item-box" style="margin-top:6px;">
      <div class="small-text" style="margin-bottom:4px;"><b>Artes do Combate Aprendidas (Nív. 4/8/12)</b></div>
      <div style="display:flex; flex-wrap:wrap; gap:5px; margin-bottom:6px;">
        ${ARTES_COMBATE_DEF.filter(a => a.tier === 'adv').map(a => `<span class="cond-chip ${artes.includes(a.id) ? 'prop-on' : ''}" onclick="toggleArteAprendida('${a.id}')" title="${esc(a.desc)}">${artes.includes(a.id) ? '✓ ' : ''}${esc(a.name)}</span>`).join('')}
      </div>
      ${(calc.specLevels?.['Especialista em Combate'] || 0) >= 4 ? `<div class="grid-3" style="gap:5px;">${Array.from({ length: elMax }, (_, i) => `<div class="field"><label>Elem. Golpe Esp. ${i + 1}</label><select onchange="setGolpeElemSlot(${i}, this.value)"><option value="">—</option>${AURA_ELEMENTS.map(el => `<option ${gEl[i] === el ? 'selected' : ''}>${el}</option>`).join('')}</select></div>`).join('')}</div>` : ''}
    </div>`;
  }
  if (ownedSpecs.includes('Especialista em Técnica')) {
    const techSkills = (c.technique?.skills || []).map(s => s.name);
    if (specAbs.has('Resistência Elemental')) {
      h += `<div class="item-box" style="margin-top:6px;"><div class="grid-2" style="gap:6px;">${[0,1].map(i => `<div class="field"><label>Resistência Elemental ${i + 1}</label><select onchange="setResistenciaElemPick(${i}, this.value)"><option value="">—</option>${AURA_ELEMENTS.map(el => `<option ${oc.resistenciaElemPicks?.[i] === el ? 'selected' : ''}>${el}</option>`).join('')}</select></div>`).join('')}</div></div>`;
    }
    if (specAbs.has('Dominância em Habilidade') || specAbs.has('Manipulação Perfeita') || specAbs.has('Nível Perfeito') || specAbs.has('Habilidade Favorita')) {
      h += `<div class="item-box" style="margin-top:6px;">
        ${specAbs.has('Dominância em Habilidade') ? `<div class="field" style="margin-bottom:5px;"><label>Dominância em Habilidade (-⌈Nív/2⌉ PE)</label><select onchange="setOriginChoicePath('dominanciaSkill', this.value)"><option value="">— Escolher —</option>${techSkills.map(s => `<option ${oc.dominanciaSkill === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></div>` : ''}
        ${specAbs.has('Manipulação Perfeita') ? `<div class="grid-3" style="gap:5px; margin-bottom:5px;">${[0,1,2].map(i => `<div class="field"><label>Manip. Perf. ${i + 1} (-⌊M/2⌋)</label><select onchange="setManipulacaoSkill(${i}, this.value)"><option value="">—</option>${techSkills.map(s => `<option ${oc.manipulacaoSkills?.[i] === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></div>`).join('')}</div>` : ''}
        <div class="grid-2" style="gap:6px;">
          ${specAbs.has('Nível Perfeito') ? `<div class="field"><label>Nível Perfeito (+2 CD)</label><select onchange="setOriginChoicePath('nivelPerfeitoLv', this.value)"><option value="">—</option>${[0,1,2,3,4,5].map(l => `<option value="${l}" ${String(oc.nivelPerfeitoLv) === String(l) ? 'selected' : ''}>Nível ${l}</option>`).join('')}</select></div>` : ''}
          ${specAbs.has('Habilidade Favorita') ? `<div class="field"><label>Habilidade Favorita</label><select onchange="setOriginChoicePath('habilidadeFavorita', this.value)"><option value="">—</option>${techSkills.map(s => `<option ${oc.habilidadeFavorita === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></div>` : ''}
        </div>
      </div>`;
    }
    if (specAbs.has('Técnicas de Combate')) {
      h += `<div class="item-box" style="margin-top:6px;"><div class="small-text"><b>Técnicas de Combate — Armas c/ Feitiçaria (${(oc.combateTechWeapons || []).length}/2):</b></div><div style="display:flex; flex-wrap:wrap; gap:5px; margin-top:3px;">${(c.weapons || []).map(w => `<span class="cond-chip ${(oc.combateTechWeapons || []).includes(w.id) ? 'prop-on' : ''}" onclick="toggleCombateTechWeapon('${esc(w.id)}')">${esc(w.name)}</span>`).join('')}</div></div>`;
    }
  }
  if (ownedSpecs.includes('Suporte')) {
    if (specAbs.has('Expandir Repertório')) {
      const exp = oc.expandirSkills || [];
      h += `<div class="item-box" style="margin-top:6px;">
        <div class="small-text" style="margin-bottom:4px;"><b>Expandir Repertório</b> — Maestria (${exp.length}/${calc.maestria})</div>
        <div style="display:flex; flex-wrap:wrap; gap:4px; margin-bottom:6px;">${allSkills.map(s => `<span class="cond-chip ${exp.includes(s) ? 'prop-on' : ''}" onclick="toggleExpandirSkill('${esc(s)}')">${esc(s)}</span>`).join('')}</div>
        <div class="field"><label>Perícia +2</label><select onchange="setOriginChoicePath('expandirPlus2', this.value)"><option value="">—</option>${allSkills.map(s => `<option ${oc.expandirPlus2 === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></div>
      </div>`;
    }
    if (specAbs.has('Táticas Defensivas')) {
      h += `<div class="item-box" style="margin-top:6px;"><div class="field"><label>Táticas Defensivas (Resistência)</label><select onchange="setOriginChoicePath('taticasDefResist', this.value)"><option value="">— Escolher —</option>${DAMAGE_TYPES_ALL.map(d => `<option ${oc.taticasDefResist === d ? 'selected' : ''}>${d}</option>`).join('')}</select></div></div>`;
    }
  }
  if (ownedSpecs.includes('Restringido')) {
    if ((calc.specLevels?.['Restringido'] || 0) >= 20) {
      h += `<div class="item-box" style="margin-top:6px;"><div class="field"><label>Libertação do Destino (+1 Resistência)</label><select onchange="setOriginChoicePath('libertacaoResist', this.value)"><option value="">— Escolher —</option>${AURA_ELEMENTS.map(el => `<option ${oc.libertacaoResist === el ? 'selected' : ''}>${el}</option>`).join('')}</select></div></div>`;
    }
    if (specAbs.has('Adrenalina Intensificadora')) {
      const atl = clamp(oc.adrenalinaAtletismo ?? 2, 0, 4);
      h += `<div class="item-box" style="margin-top:6px;"><div class="small-text"><b>Adrenalina Intensificadora:</b> Atletismo <b>+${atl}</b> / Acrobacia <b>+${4 - atl}</b></div><input type="range" min="0" max="4" value="${atl}" onchange="setOriginChoicePath('adrenalinaAtletismo', +this.value)" /></div>`;
    }
  }
  return h;
}
function setGolpeElemSlot(idx, val) {
  const c = currentChar();
  c.originChoices.golpeElementalTypes = Array.isArray(c.originChoices.golpeElementalTypes) ? c.originChoices.golpeElementalTypes : [];
  c.originChoices.golpeElementalTypes[idx] = val;
  renderApp();
}


// ================================================================
// v2.7 — ORGANIZADOR DE PASTAS/SUBPASTAS, TEMA CLARO/ESCURO & TUTORIAIS
// ================================================================

// ---------------- FOLDER / SUBFOLDER HELPERS & CRUD ----------------
const FOLDER_COLOR_MAP = {
  default: 'var(--border-hi)',
  crimson: 'var(--crimson)',
  cyan: 'var(--cyan)',
  gold: 'var(--gold)',
  green: 'var(--green)'
};

function getFolderById(id) {
  if (!id) return null;
  return folders.find(f => f.id === id) || null;
}

function getFolderPath(id) {
  const parts = [];
  const guard = new Set();
  let cur = getFolderById(id);
  while (cur && !guard.has(cur.id)) {
    guard.add(cur.id);
    parts.unshift(cur.name);
    cur = cur.parentId ? getFolderById(cur.parentId) : null;
  }
  return parts.join(' / ');
}


function isFolderDescendant(candidateId, ancestorId) {
  if (!candidateId || !ancestorId) return false;
  if (candidateId === ancestorId) return true;
  const guard = new Set();
  let cur = getFolderById(candidateId);
  while (cur && cur.parentId && !guard.has(cur.id)) {
    guard.add(cur.id);
    if (cur.parentId === ancestorId) return true;
    cur = getFolderById(cur.parentId);
  }
  return false;
}

function getFolderDescendantIds(id) {
  const out = new Set([id]);
  let changed = true;
  while (changed) {
    changed = false;
    folders.forEach(f => {
      if (f.parentId && out.has(f.parentId) && !out.has(f.id)) {
        out.add(f.id);
        changed = true;
      }
    });
  }
  return out;
}

function countCharsInFolder(folderId, recursive = true) {
  if (!folderId) return characters.filter(ch => !ch.folderId || !getFolderById(ch.folderId)).length;
  const ids = recursive ? getFolderDescendantIds(folderId) : new Set([folderId]);
  return characters.filter(ch => ch.folderId && ids.has(ch.folderId)).length;
}

function getIndentedFolderOptions(excludeId = null, parentId = null, depth = 0, out = []) {
  folders
    .filter(f => (f.parentId || null) === (parentId || null))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
    .forEach(f => {
      if (excludeId && (f.id === excludeId || isFolderDescendant(f.id, excludeId))) return;
      out.push({ id: f.id, label: `${'— '.repeat(depth)}${f.name}`, color: f.color });
      getIndentedFolderOptions(excludeId, f.id, depth + 1, out);
    });
  return out;
}

function createFolder(name, parentId = null, color = 'default') {
  const clean = String(name || '').trim();
  if (!clean) {
    showNoticeToast('Nome obrigatório', 'Digite um nome para a pasta.', 'info');
    return null;
  }
  const safeParent = (parentId && getFolderById(parentId)) ? parentId : null;
  const f = {
    id: 'fld_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
    name: clean,
    parentId: safeParent,
    color: FOLDER_COLORS.includes(color) ? color : 'default',
    collapsed: false
  };
  folders.push(f);
  if (safeParent) {
    const pf = getFolderById(safeParent);
    if (pf) pf.collapsed = false;
  }
  saveFolders();
  return f;
}

function renameFolder(id, newName, color = null) {
  const f = getFolderById(id);
  if (!f) return false;
  const clean = String(newName || '').trim();
  if (!clean) return false;
  f.name = clean;
  if (color && FOLDER_COLORS.includes(color)) f.color = color;
  saveFolders();
  return true;
}

function moveFolder(id, newParentId) {
  const f = getFolderById(id);
  if (!f) return false;
  const target = newParentId || null;
  if (target === id || (target && isFolderDescendant(target, id))) {
    showNoticeToast('Movimento inválido', 'Não é possível mover uma pasta para dentro dela mesma ou de uma subpasta.', 'error');
    return false;
  }
  f.parentId = target;
  saveFolders();
  return true;
}

function deleteFolder(id) {
  const f = getFolderById(id);
  if (!f) return false;
  const promoteTo = f.parentId || null;
  folders.forEach(child => {
    if (child.parentId === id) child.parentId = promoteTo;
  });
  characters.forEach(ch => {
    if (ch.folderId === id) ch.folderId = promoteTo;
  });
  folders = folders.filter(x => x.id !== id);
  if (organizerFilter === id) organizerFilter = promoteTo || 'all';
  if (folderRenamingId === id) folderRenamingId = null;
  if (folderAddingSubTo === id) folderAddingSubTo = null;
  saveFolders();
  saveCharacters();
  return true;
}

function toggleFolderCollapse(id, ev) {
  if (ev && ev.stopPropagation) ev.stopPropagation();
  const f = getFolderById(id);
  if (!f) return;
  f.collapsed = !f.collapsed;
  saveFolders();
  renderOrganizerView();
}

function moveCharacterToFolder(charId, folderId) {
  const ch = characters.find(x => x.id === charId);
  if (!ch) return false;
  const target = (folderId && getFolderById(folderId)) ? folderId : null;
  ch.folderId = target;
  saveCharacters();
  if (viewMode === 'organizer') renderOrganizerView();
  else renderApp();
  showNoticeToast('Ficha movida', `${ch.name} → ${target ? getFolderPath(target) : 'Raiz (Sem Pasta)'}.`, 'success');
  return true;
}

function setCharacterRoleTag(charId, tag) {
  const ch = characters.find(x => x.id === charId);
  if (!ch) return;
  ch.roleTag = ROLE_TAGS.includes(tag) ? tag : '';
  saveCharacters();
  renderApp();
}

function togglePinCharacter(charId) {
  const ch = characters.find(x => x.id === charId);
  if (!ch) return;
  ch.pinned = !ch.pinned;
  saveCharacters();
  renderOrganizerView();
}

function duplicateCharacterById(charId) {
  const src = characters.find(x => x.id === charId);
  if (!src) return;
  const copy = JSON.parse(JSON.stringify(src));
  copy.id = 'char_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
  copy.name = `${src.name} (Cópia)`;
  copy.puppetLink = { masterId: '' };
  copy.nucleusGroup = { groupId: '', isPrimary: false };
  copy.sharedRev = 0;
  characters.push(normalizeCharacter(copy));
  saveCharacters();
  renderApp();
  showNoticeToast('Ficha duplicada', `${copy.name} criada.`, 'success');
}

function requestDeleteCharacterById(charId) {
  const ch = characters.find(x => x.id === charId);
  if (!ch) return;
  openConfirmOverlay('Excluir Ficha', `Excluir "${ch.name}"? Essa ação não pode ser desfeita.`, `doDeleteCharacterById('${esc(ch.id)}')`);
}

function doDeleteCharacterById(charId) {
  characters = characters.filter(x => x.id !== charId);
  cleanupLinksForDeletedChar(charId);
  if (currentId === charId) currentId = characters[0]?.id || null;
  if (!characters.length) viewMode = 'home';
  saveCharacters({ skipSync: true });
  closeOverlay();
  showNoticeToast('Ficha excluída', 'Removida com sucesso.', 'info');
}

function openFoldersOrganizer(folderId = undefined) {
  if (folderId !== undefined && folderId !== null) organizerFilter = folderId;
  viewMode = 'organizer';
  document.getElementById('topbarActions')?.classList.remove('mobile-open');
  renderApp({ preserveScroll: false });
  window.scrollTo(0, 0);
  if (typeof maybeShowTutorial === 'function') maybeShowTutorial('tab_organizer');
}

function selectOrganizerFolder(id) {
  organizerFilter = id || 'all';
  folderAddingSubTo = null;
  renderOrganizerView();
}

function toggleNewRootFolderForm() {
  showNewRootFolderForm = !showNewRootFolderForm;
  folderAddingSubTo = null;
  folderRenamingId = null;
  renderOrganizerView();
}

function submitNewRootFolder() {
  const nm = document.getElementById('orgNewRootName')?.value || '';
  const cl = document.getElementById('orgNewRootColor')?.value || 'default';
  const f = createFolder(nm, null, cl);
  if (f) {
    showNewRootFolderForm = false;
    organizerFilter = f.id;
    renderOrganizerView();
    showNoticeToast('Pasta criada!', `"${f.name}" pronta para receber fichas e subpastas.`, 'success');
  }
}

function startAddSubfolder(parentId, ev) {
  if (ev && ev.stopPropagation) ev.stopPropagation();
  folderAddingSubTo = folderAddingSubTo === parentId ? null : parentId;
  showNewRootFolderForm = false;
  folderRenamingId = null;
  renderOrganizerView();
}

function submitNewSubfolder(parentId) {
  const nm = document.getElementById('orgNewSubName')?.value || '';
  const cl = document.getElementById('orgNewSubColor')?.value || 'default';
  const f = createFolder(nm, parentId, cl);
  if (f) {
    folderAddingSubTo = null;
    organizerFilter = f.id;
    renderOrganizerView();
    showNoticeToast('Subpasta criada!', `"${getFolderPath(f.id)}" pronta.`, 'success');
  }
}

function startRenameFolder(id, ev) {
  if (ev && ev.stopPropagation) ev.stopPropagation();
  folderRenamingId = folderRenamingId === id ? null : id;
  folderAddingSubTo = null;
  showNewRootFolderForm = false;
  renderOrganizerView();
}

function submitRenameFolder(id) {
  const nm = document.getElementById('orgRenameInput')?.value || '';
  const cl = document.getElementById('orgRenameColor')?.value || 'default';
  const np = document.getElementById('orgRenameParent')?.value ?? null;
  const f = getFolderById(id);
  if (!f) return;
  renameFolder(id, nm, cl);
  if (np !== null && np !== (f.parentId || '')) moveFolder(id, np || null);
  folderRenamingId = null;
  renderOrganizerView();
  showNoticeToast('Pasta atualizada!', `"${f.name}" salva.`, 'success');
}

function requestDeleteFolder(id, ev) {
  if (ev && ev.stopPropagation) ev.stopPropagation();
  const f = getFolderById(id);
  if (!f) return;
  const dest = f.parentId ? getFolderById(f.parentId)?.name || 'pasta pai' : 'Raiz (Sem Pasta)';
  openConfirmOverlay(
    'Excluir Pasta',
    `Excluir a pasta "${f.name}"? As fichas e subpastas dentro dela NÃO serão perdidas — serão movidas para "${dest}".`,
    `doDeleteFolder('${esc(id)}')`
  );
}

function doDeleteFolder(id) {
  deleteFolder(id);
  closeOverlay();
  showNoticeToast('Pasta removida', 'Fichas e subpastas preservadas e promovidas.', 'info');
}

function setOrgSearch(v) {
  folderSearchQuery = v;
  const el = document.getElementById('orgSearchInput');
  const pos = el?.selectionStart ?? v.length;
  renderOrganizerView();
  const after = document.getElementById('orgSearchInput');
  if (after && after.focus) {
    after.focus();
    try { after.setSelectionRange(pos, pos); } catch {}
  }
}
function setOrgRoleFilter(tag) { organizerRoleFilter = organizerRoleFilter === tag ? '' : tag; renderOrganizerView(); }
function setOrgSort(v) { organizerSort = v || 'pinned'; renderOrganizerView(); }

function exportFolderBackup(scope = 'all') {
  let expFolders = folders;
  let expChars = characters;
  let linkedExtras = 0;
  let fname = 'feiticeiros_e_maldicoes_backup_v3_4.json';
  if (scope !== 'all' && getFolderById(scope)) {
    const ids = getFolderDescendantIds(scope);
    expFolders = folders.filter(f => ids.has(f.id)).map(f => ({
      ...f,
      parentId: ids.has(f.parentId) ? f.parentId : null
    }));
    const baseChars = characters.filter(ch => ch.folderId && ids.has(ch.folderId));
    const includedIds = new Set(baseChars.map(ch => ch.id));
    let added = true;
    while (added) {
      added = false;
      const gIds = new Set(characters.filter(x => includedIds.has(x.id) && x.nucleusGroup?.groupId).map(x => x.nucleusGroup.groupId));
      const mIds = new Set(characters.filter(x => includedIds.has(x.id) && x.puppetLink?.masterId).map(x => x.puppetLink.masterId));
      characters.forEach(ch => {
        if (includedIds.has(ch.id)) return;
        const sameNuc = ch.nucleusGroup?.groupId && gIds.has(ch.nucleusGroup.groupId);
        const isMyMaster = mIds.has(ch.id);
        const isMyPuppet = ch.puppetLink?.masterId && includedIds.has(ch.puppetLink.masterId);
        if (sameNuc || isMyMaster || isMyPuppet) {
          includedIds.add(ch.id);
          added = true;
        }
      });
    }
    linkedExtras = includedIds.size - baseChars.length;
    expChars = characters.filter(ch => includedIds.has(ch.id));
    const slug = getFolderById(scope).name.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 32) || 'pasta';
    fname = `fem_pasta_${slug}_v3_4.json`;
  }
  const payload = { version: '3.4', system: 'Feiticeiros & Maldições v3.4', exportedAt: new Date().toISOString(), folders: expFolders, characters: expChars };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = fname;
  a.click();
  const extraNote = linkedExtras > 0 ? ` (inclui +${linkedExtras} vinculada(s) de outra pasta)` : '';
  showNoticeToast('Backup exportado!', `${expChars.length} ficha(s) e ${expFolders.length} pasta(s) em ${fname}${extraNote}.`, 'success');
}

// HTML5 Drag & Drop handlers (desktop bonus — mobile uses <select>)
function onOrgDragStart(ev, charId) {
  try {
    ev.dataTransfer.setData('text/plain', charId);
    ev.dataTransfer.effectAllowed = 'move';
  } catch {}
}
function onOrgDragOverFolder(ev) {
  ev.preventDefault();
  ev.currentTarget?.classList?.add('org-drop-over');
}
function onOrgDragLeaveFolder(ev) {
  ev.currentTarget?.classList?.remove('org-drop-over');
}
function onOrgDropOnFolder(ev, targetFolderId) {
  ev.preventDefault();
  ev.currentTarget?.classList?.remove('org-drop-over');
  try {
    const charId = ev.dataTransfer.getData('text/plain');
    if (charId) moveCharacterToFolder(charId, targetFolderId || null);
  } catch {}
}

function renderFolderTreeHtml(parentId = null, depth = 0) {
  const kids = folders
    .filter(f => (f.parentId || null) === (parentId || null))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  return kids.map(f => {
    const hasChildren = folders.some(x => x.parentId === f.id);
    const active = organizerFilter === f.id;
    const cnt = countCharsInFolder(f.id, true);
    const dotColor = FOLDER_COLOR_MAP[f.color] || FOLDER_COLOR_MAP.default;
    const renameHtml = folderRenamingId === f.id ? `
      <div class="org-inline-form" style="margin-left:${Math.min(depth, 4) * 12}px;">
        <input type="text" id="orgRenameInput" value="${esc(f.name)}" placeholder="Nome da pasta" onkeydown="if(event.key==='Enter') submitRenameFolder('${esc(f.id)}')" />
        <div class="org-inline-row">
          <select id="orgRenameColor">
            ${[['default','Cor: Padrão'],['crimson','Vermelho'],['cyan','Ciano'],['gold','Dourado'],['green','Verde']].map(([k,l]) => `<option value="${k}" ${f.color === k ? 'selected' : ''}>${l}</option>`).join('')}
          </select>
          <select id="orgRenameParent">
            <option value="" ${!f.parentId ? 'selected' : ''}>Nível Raiz</option>
            ${getIndentedFolderOptions(f.id).map(opt => `<option value="${esc(opt.id)}" ${f.parentId === opt.id ? 'selected' : ''}>${esc(opt.label)}</option>`).join('')}
          </select>
        </div>
        <div class="btn-pair">
          <button class="small primary" onclick="submitRenameFolder('${esc(f.id)}')">Salvar</button>
          <button class="small" onclick="folderRenamingId=null; renderOrganizerView()">Cancelar</button>
        </div>
      </div>
    ` : '';
    const subFormHtml = folderAddingSubTo === f.id ? `
      <div class="org-inline-form" style="margin-left:${Math.min(depth + 1, 5) * 12}px;">
        <input type="text" id="orgNewSubName" placeholder="Nome da subpasta..." onkeydown="if(event.key==='Enter') submitNewSubfolder('${esc(f.id)}')" />
        <div class="org-inline-row">
          <select id="orgNewSubColor">
            ${[['default','Cor: Padrão'],['crimson','Vermelho'],['cyan','Ciano'],['gold','Dourado'],['green','Verde']].map(([k,l]) => `<option value="${k}">${l}</option>`).join('')}
          </select>
          <button class="small primary" onclick="submitNewSubfolder('${esc(f.id)}')">Criar</button>
          <button class="small" onclick="folderAddingSubTo=null; renderOrganizerView()">✕</button>
        </div>
      </div>
    ` : '';
    return `
      <div class="org-tree-node">
        <div class="org-tree-item ${active ? 'active' : ''}" style="padding-left:${8 + Math.min(depth, 5) * 14}px;"
          onclick="selectOrganizerFolder('${esc(f.id)}')"
          ondragover="onOrgDragOverFolder(event)" ondragleave="onOrgDragLeaveFolder(event)" ondrop="onOrgDropOnFolder(event, '${esc(f.id)}')">
          <span class="org-tree-caret" onclick="${hasChildren ? `toggleFolderCollapse('${esc(f.id)}', event)` : ''}">${hasChildren ? (f.collapsed ? '▸' : '▾') : '·'}</span>
          <span class="org-folder-dot" style="background:${dotColor};"></span>
          <span class="org-tree-name">${esc(f.name)}</span>
          <span class="badge">${cnt}</span>
          <span class="org-tree-actions">
            <button class="org-icon-btn" title="Nova subpasta" onclick="startAddSubfolder('${esc(f.id)}', event)">+</button>
            <button class="org-icon-btn" title="Editar / mover pasta" onclick="startRenameFolder('${esc(f.id)}', event)">✎</button>
            <button class="org-icon-btn danger" title="Excluir pasta (preserva fichas)" onclick="requestDeleteFolder('${esc(f.id)}', event)">✕</button>
          </span>
        </div>
        ${renameHtml}
        ${subFormHtml}
        ${!f.collapsed ? renderFolderTreeHtml(f.id, depth + 1) : ''}
      </div>
    `;
  }).join('');
}

function renderOrganizerView() {
  const el = document.getElementById('organizerView');
  if (!el) return;
  const activeFolder = !['all', 'pinned', 'root'].includes(organizerFilter) ? getFolderById(organizerFilter) : null;
  if (!['all', 'pinned', 'root'].includes(organizerFilter) && !activeFolder) organizerFilter = 'all';

  // Breadcrumb chain
  const crumbs = [];
  if (activeFolder) {
    const guard = new Set();
    let cur = activeFolder;
    while (cur && !guard.has(cur.id)) {
      guard.add(cur.id);
      crumbs.unshift(cur);
      cur = cur.parentId ? getFolderById(cur.parentId) : null;
    }
  }

  // Filter characters
  let list = [...characters];
  if (organizerFilter === 'pinned') list = list.filter(ch => ch.pinned);
  else if (organizerFilter === 'root') list = list.filter(ch => !ch.folderId || !getFolderById(ch.folderId));
  else if (activeFolder) {
    const ids = getFolderDescendantIds(activeFolder.id);
    list = list.filter(ch => ch.folderId && ids.has(ch.folderId));
  }
  if (organizerRoleFilter) list = list.filter(ch => (ch.roleTag || '') === organizerRoleFilter);
  const q = normalizePt(folderSearchQuery || '');
  if (q) {
    list = list.filter(ch => normalizePt(`${ch.name} ${ch.origin} ${formatSpecLabel(ch)} ${ch.technique?.name || ''} ${ch.roleTag || ''} ${ch.player || ''}`).includes(q));
  }
  list.sort((a, b) => {
    if (organizerSort === 'level') return (b.level - a.level) || a.name.localeCompare(b.name, 'pt-BR');
    if (organizerSort === 'name') return a.name.localeCompare(b.name, 'pt-BR');
    return (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || a.name.localeCompare(b.name, 'pt-BR');
  });

  // Child subfolders to show as quick tiles
  const directSubfolders = activeFolder
    ? folders.filter(f => f.parentId === activeFolder.id)
    : (organizerFilter === 'all' ? folders.filter(f => !f.parentId) : []);

  const allFolderOpts = getIndentedFolderOptions(null);
  const targetForNew = activeFolder ? activeFolder.id : null;
  const roleBadgeClass = { Jogador: 'cyan', NPC: '', 'Vilão': 'crimson', Aliado: 'green', 'Maldição': 'gold' };

  el.innerHTML = `
    <div class="org-layout">
      <aside class="org-sidebar card">
        <div class="card-title" style="margin-bottom:9px;">
          <span>📁 Pastas</span>
          <button class="small primary" onclick="toggleNewRootFolderForm()">+ Pasta</button>
        </div>
        ${showNewRootFolderForm ? `
          <div class="org-inline-form">
            <input type="text" id="orgNewRootName" placeholder="Ex: Campanha Shibuya, Vilões..." onkeydown="if(event.key==='Enter') submitNewRootFolder()" />
            <div class="org-inline-row">
              <select id="orgNewRootColor">
                ${[['default','Cor: Padrão'],['crimson','Vermelho'],['cyan','Ciano'],['gold','Dourado'],['green','Verde']].map(([k,l]) => `<option value="${k}">${l}</option>`).join('')}
              </select>
              <button class="small primary" onclick="submitNewRootFolder()">Criar</button>
              <button class="small" onclick="toggleNewRootFolderForm()">✕</button>
            </div>
          </div>
        ` : ''}
        <div class="org-smart-views">
          <div class="org-tree-item ${organizerFilter === 'all' ? 'active' : ''}" onclick="selectOrganizerFolder('all')">
            <span>📋</span><span class="org-tree-name">Todas as Fichas</span><span class="badge">${characters.length}</span>
          </div>
          <div class="org-tree-item ${organizerFilter === 'pinned' ? 'active' : ''}" onclick="selectOrganizerFolder('pinned')">
            <span>📌</span><span class="org-tree-name">Fixadas</span><span class="badge">${characters.filter(ch => ch.pinned).length}</span>
          </div>
          <div class="org-tree-item ${organizerFilter === 'root' ? 'active' : ''}"
            onclick="selectOrganizerFolder('root')"
            ondragover="onOrgDragOverFolder(event)" ondragleave="onOrgDragLeaveFolder(event)" ondrop="onOrgDropOnFolder(event, null)">
            <span>📂</span><span class="org-tree-name">Raiz (Sem Pasta)</span><span class="badge">${countCharsInFolder(null)}</span>
          </div>
        </div>
        <div class="org-tree-list">
          ${renderFolderTreeHtml(null, 0) || '<div class="small-text" style="padding:8px;">Crie sua primeira pasta acima para organizar campanhas, jogadores, NPCs e maldições!</div>'}
        </div>
        <div style="margin-top:12px; padding-top:10px; border-top:1px dashed var(--border); display:flex; flex-direction:column; gap:6px;">
          <button class="small cyan" onclick="exportFolderBackup('all')">📤 Exportar Backup Completo</button>
          <button class="small" onclick="goHome()">← Voltar ao Início</button>
        </div>
      </aside>

      <section class="org-main card">
        <div class="org-breadcrumb-bar">
          <div class="org-breadcrumb">
            <span class="org-crumb" onclick="selectOrganizerFolder('all')">🏠 Todas</span>
            ${organizerFilter === 'pinned' ? '<span class="muted">›</span><span>📌 Fixadas</span>' : ''}
            ${organizerFilter === 'root' ? '<span class="muted">›</span><span>📂 Sem Pasta</span>' : ''}
            ${crumbs.map(cr => `<span class="muted">›</span><span class="org-crumb" onclick="selectOrganizerFolder('${escAttr(cr.id)}')">📁 ${esc(cr.name)}</span>`).join('')}
          </div>
          <div class="btn-pair">
            ${activeFolder ? `<button class="small" onclick="startAddSubfolder('${esc(activeFolder.id)}')">+ Subpasta aqui</button>` : ''}
            ${activeFolder ? `<button class="small cyan" onclick="exportFolderBackup('${esc(activeFolder.id)}')">📤 Exportar Pasta</button>` : ''}
            <button class="small primary" onclick="openWizard('lv1', ${targetForNew ? `'${esc(targetForNew)}'` : 'null'})">+ Nova Ficha${activeFolder ? ' aqui' : ''}</button>
            <button class="small gold" onclick="openWizard('lvplus', ${targetForNew ? `'${esc(targetForNew)}'` : 'null'})">⚡ Nível+</button>
            <button class="small cyan" onclick="openImportOnlyScreen()">📥 Importar JSON</button>
          </div>
        </div>

        <div class="org-toolbar">
          <input type="text" id="orgSearchInput" value="${esc(folderSearchQuery)}" placeholder="Buscar por nome, origem, classe, técnica ou jogador..." oninput="setOrgSearch(this.value)" />
          <select onchange="setOrgSort(this.value)">
            <option value="pinned" ${organizerSort === 'pinned' ? 'selected' : ''}>Ordenar: Fixadas + Nome</option>
            <option value="level" ${organizerSort === 'level' ? 'selected' : ''}>Ordenar: Nível ↓</option>
            <option value="name" ${organizerSort === 'name' ? 'selected' : ''}>Ordenar: Nome A–Z</option>
          </select>
        </div>

        <div class="org-role-bar">
          <span class="small-text" style="font-weight:800;">Filtrar:</span>
          <span class="cond-chip ${organizerRoleFilter === '' ? 'prop-on' : ''}" onclick="setOrgRoleFilter('')">Todos</span>
          ${ROLE_TAGS.filter(Boolean).map(rt => `<span class="cond-chip ${organizerRoleFilter === rt ? 'active' : ''}" onclick="setOrgRoleFilter('${rt}')">${rt}</span>`).join('')}
        </div>

        ${directSubfolders.length ? `
          <div class="org-subfolder-grid">
            ${directSubfolders.map(sf => `
              <div class="org-subfolder-tile" onclick="selectOrganizerFolder('${escAttr(sf.id)}')"
                ondragover="onOrgDragOverFolder(event)" ondragleave="onOrgDragLeaveFolder(event)" ondrop="onOrgDropOnFolder(event, '${esc(sf.id)}')">
                <span class="org-folder-dot" style="background:${FOLDER_COLOR_MAP[sf.color] || FOLDER_COLOR_MAP.default};"></span>
                <div style="min-width:0; flex:1;">
                  <div class="org-sf-name">📁 ${esc(sf.name)}</div>
                  <div class="small-text">${countCharsInFolder(sf.id, true)} ficha(s)</div>
                </div>
              </div>
            `).join('')}
          </div>
        ` : ''}

        <div class="org-sheet-grid">
          ${list.map(ch => {
            const calc = computeSheetFull(ch);
            const fPath = ch.folderId ? getFolderPath(ch.folderId) : '';
            const linked = typeof getLinkedNuclei === 'function' ? getLinkedNuclei(ch) : [];
            return `
              <div class="org-sheet-card ${ch.pinned ? 'pinned' : ''}" draggable="true" ondragstart="onOrgDragStart(event, '${esc(ch.id)}')">
                <div class="org-card-top">
                  <div style="display:flex; gap:5px; align-items:center; flex-wrap:wrap;">
                    <span class="dossier-grade">${esc(ch.grade || '4º Grau')}</span>
                    <span class="pill cyan">NÍV ${ch.level}</span>
                    ${ch.roleTag ? `<span class="pill ${roleBadgeClass[ch.roleTag] || ''}">${esc(ch.roleTag)}</span>` : ''}
                    ${linked.length >= 2 ? `<span class="pill gold">🔗 ${linked.length} Núcleos</span>` : ''}
                  </div>
                  <button class="org-icon-btn ${ch.pinned ? 'pinned-on' : ''}" title="${ch.pinned ? 'Desafixar ficha' : 'Fixar no topo'}" onclick="togglePinCharacter('${esc(ch.id)}')">📌</button>
                </div>
                <div class="dossier-name" style="cursor:pointer;" onclick="openCharacter('${esc(ch.id)}')">${esc(ch.name)}</div>
                <div class="dossier-meta">${esc(ch.origin)} • ${esc(formatSpecLabel(ch))}${ch.technique?.name ? ` • ${esc(ch.technique.name)}` : ''}</div>
                <div class="org-stats-row">
                  <span class="pill crimson">PV ${ch.pvCur ?? calc.pvMax}/${calc.pvMax}</span>
                  <span class="pill cyan">${calc.isRestringido ? 'Vigor' : 'PE'} ${ch.peCur ?? calc.peMax}/${calc.peMax}</span>
                  <span class="pill">CA ${calc.ca.total}</span>
                  <span class="pill">${calc.movimento}m</span>
                </div>
                ${fPath ? `<div class="small-text" style="color:var(--text-cyan); margin-top:6px;">📁 ${esc(fPath)}</div>` : ''}
                <div class="org-card-foot">
                  <select onchange="moveCharacterToFolder('${esc(ch.id)}', this.value)" title="Mover para pasta">
                    <option value="" ${!ch.folderId ? 'selected' : ''}>📂 Sem Pasta (Raiz)</option>
                    ${allFolderOpts.map(opt => `<option value="${esc(opt.id)}" ${ch.folderId === opt.id ? 'selected' : ''}>${esc(opt.label)}</option>`).join('')}
                  </select>
                  <select onchange="setCharacterRoleTag('${esc(ch.id)}', this.value)" title="Etiqueta / Papel">
                    ${ROLE_TAGS.map(rt => `<option value="${esc(rt)}" ${(ch.roleTag || '') === rt ? 'selected' : ''}>${rt || 'Etiqueta...'}</option>`).join('')}
                  </select>
                </div>
                <div class="btn-pair" style="margin-top:8px;">
                  <button class="small primary" style="flex:1;" onclick="openCharacter('${esc(ch.id)}')">Abrir Ficha →</button>
                  <button class="small" onclick="duplicateCharacterById('${esc(ch.id)}')" title="Duplicar">📋</button>
                  <button class="small danger" onclick="requestDeleteCharacterById('${esc(ch.id)}')" title="Excluir">✕</button>
                </div>
              </div>
            `;
          }).join('') || `<div class="item-box muted" style="grid-column:1 / -1;">Nenhuma ficha encontrada neste filtro. Clique em <b>+ Nova Ficha${activeFolder ? ' aqui' : ''}</b> para criar ou arraste fichas para cá!</div>`}
        </div>
      </section>
    </div>
  `;
}

// ---------------- DARK / LIGHT THEME SYSTEM ----------------
const THEME_STORAGE_KEY = 'fem_v2_theme';

function getTheme() {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

function applyTheme(theme) {
  const t = theme === 'light' ? 'light' : 'dark';
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.dataset.theme = t;
  }
  try {
    localStorage.setItem(THEME_STORAGE_KEY, t);
  } catch {}
  syncThemeButtons();
}

function toggleTheme() {
  applyTheme(getTheme() === 'light' ? 'dark' : 'light');
}

function syncThemeButtons() {
  const t = (typeof document !== 'undefined' && document.documentElement?.dataset?.theme) || getTheme();
  const btn = document.getElementById('themeToggleBtn');
  if (btn) {
    btn.textContent = t === 'light' ? '🌙 Escuro' : '☀️ Claro';
    btn.title = t === 'light' ? 'Alternar para Modo Escuro' : 'Alternar para Modo Claro';
  }
}

// ---------------- INTERACTIVE FIRST-TIME TUTORIAL SYSTEM (25 GUIDES) ----------------
const TUTORIAL_STORAGE_KEY = 'fem_v2_tutorial';
let tutorialState = { enabled: false, dismissedAll: false, seen: {}, initialized: false };
let activeTutorialId = null;

const TUTORIAL_STEPS = [
  // Criação da Primeira Ficha (5)
  {
    id: 'home_welcome', cat: 'Criação', title: 'Bem-vindo ao Feiticeiros & Maldições!',
    intro: 'Detectamos que esta é a sua primeira vez neste navegador. Ativamos dicas rápidas para te guiar na criação da sua primeira ficha!',
    bullets: [
      'Use + Nova Ficha (Nív. 1) para começar do zero seguindo o Livro Básico.',
      'Use ⚡ Fichas Nível+ para já criar um personagem acima do nível 1 com pontos de atributo distribuídos.',
      'No topo você encontra sempre 📁 Pastas, ☀️ Claro / 🌙 Escuro e ❓ Guia.'
    ],
    where: 'Você pode rever qualquer dica ou desligar os pop-ups no botão ❓ Guia no topo.'
  },
  {
    id: 'wiz_start', cat: 'Criação', title: 'Criador Automático de Ficha',
    intro: 'Escolha o modo, nome, nível, Origem e Especialização — o site calcula PV, PE/Vigor, CA, perícias e progressão sozinho.',
    bullets: [
      'Alterne entre + Nova Ficha (Nível 1) e ⚡ Fichas Nível+ (Nív. 2–20) a qualquer momento.',
      'Origens como Herdado, Derivado, Restringido, Feto Amaldiçoado e Corpo Amaldiçoado liberam escolhas automáticas na ficha.'
    ],
    where: 'As opções de classe e clã ficam disponíveis logo após finalizar, na aba Habilidades & Aliados.'
  },
  {
    id: 'wiz_attrs', cat: 'Criação', title: 'Como Distribuir Atributos',
    intro: 'Você tem 3 métodos de distribuição base antes dos bônus de Origem:',
    bullets: [
      'Compra por Pontos: orçamento de 17 pontos, cada atributo base vai de 8 até o máximo de 15 (LB p. 24).',
      'Valores Fixos: distribui [15, 14, 13, 12, 10, 8] com troca automática.',
      'Rolagem / Manual: role 4d6 (descarta menor) ou digite livremente.'
    ],
    where: 'Os bônus de Origem e níveis somam automaticamente por cima da sua base!'
  },
  {
    id: 'wiz_lvplus_step2', cat: 'Criação', title: 'Fichas Nível+: Pontos dos Níveis Passados',
    intro: 'Neste passo você escolhe onde investir os pontos de atributo ganhos ao subir até o nível selecionado.',
    bullets: [
      'O orçamento já reflete sua especialização e origem (ex.: marcos de nível 4, 8, 12, 16, 20).',
      'Use os botões + e - sem perder o scroll — no celular a tela permanece onde você está!'
    ],
    where: 'Depois de criar a ficha, você ainda pode ajustar atributos quando quiser na aba Combate.'
  },
  {
    id: 'sheet_first_created', cat: 'Criação', title: 'Sua Primeira Ficha Está Pronta!',
    intro: 'Tudo é salvo automaticamente no seu navegador. Explore a estrutura da ficha:',
    bullets: [
      'Topo: Nome, Nível, PV, PE/Vigor, Integridade da Alma, CA, Iniciativa, Atenção e CDs.',
      'Barra de Ações da Ficha: Descanso Curto/Longo, Pasta atual, Exportar JSON, Duplicar e Excluir — tudo visível!',
      'Clique em qualquer item sublinhado ou com (ⓘ) para abrir a descrição detalhada.'
    ],
    where: 'Navegue pelas abas abaixo do cabeçalho para descobrir cada módulo automático.'
  },

  // Abas & Organizador (11)
  {
    id: 'tab_combate', cat: 'Abas', title: 'Aba: Combate',
    intro: 'Seu painel principal durante o turno.',
    bullets: [
      'Role atributos, iniciativa, Dados de Vida e Testes de Morte clicando nos valores.',
      'Adicione armas (+ Do Livro, + Criar Arma ou + Punhos) e role acerto e dano já com todos os bônus.',
      'Habilidades especiais (Empolgação, Preparo, Concentrar Aura, Núcleos) aparecem na Barra de Combate Rápida.'
    ],
    where: 'Condições ativas acima das abas afetam automaticamente suas rolagens e CA.'
  },
  {
    id: 'tab_pericias', cat: 'Abas', title: 'Aba: Perícias',
    intro: 'Lista completa de perícias e testes de resistência.',
    bullets: [
      'Clique no botão lateral para alternar entre Sem treino, Maestria (M) e Especialista (E).',
      'O bônus azul já inclui atributo, ½ nível, maestria, aptidões, origem, itens e condições — clique para rolar d20!'
    ],
    where: 'Use o campo "Outros" para somar bônus situacionais manuais.'
  },
  {
    id: 'tab_habilidades', cat: 'Abas', title: 'Aba: Habilidades & Aliados',
    intro: 'Aqui ficam sua Origem/Clã, Dádivas, Anatomias, Especializações, Talentos e Aliados.',
    bullets: [
      'Adicione itens pelo catálogo (+ Do Livro) ou crie personalizados (+ Criar).',
      'Itens com escolhas (manobras, perícias, elementos, armas dedicadas) exibem seletores automáticos aqui.',
      'Botões Ativo/Off ligam ou desligam efeitos; botões ⚡ Usar descontam custos no turno.'
    ],
    where: 'Aliados companheiros somam bônus automáticos assim que marcados como ativos.'
  },
  {
    id: 'tab_tecnica', cat: 'Abas', title: 'Aba: Perfil Amaldiçoado',
    intro: 'Configure sua Técnica Inata, habilidades, Aptidões Amaldiçoadas e Expansão de Domínio.',
    bullets: [
      'Distribua seus níveis de Aptidão (Energia, Controle, Barreira, Domínio, Reversa).',
      'Adicione habilidades do catálogo das 29 técnicas — reduções de PE/Vigor máximo e toggles aplicam sozinhos!',
      'Ative sua Expansão de Domínio com 1 clique para aplicar bônus de CD, Dano e contador de rodadas.'
    ],
    where: 'Use o botão + Do Livro em cada seção para explorar todo o catálogo.'
  },
  {
    id: 'tab_inventario', cat: 'Abas', title: 'Aba: Arsenal & Itens',
    intro: 'Gerencie armas, uniforme, escudo, kits de ofício e itens especiais.',
    bullets: [
      'Equipe/desequipe itens para ativar ou remover automaticamente seus bônus e espaços.',
      'Uniformes e escudos aceitam propriedades (como Resiliente, Isolante e Propulsor) que recalculam CA e RD.',
      'Kits aplicam maestria no ofício e botões de rolagem de criação.'
    ],
    where: 'Todas as armas equipadas aparecem automaticamente na tabela da aba Combate.'
  },
  {
    id: 'tab_shikigamis', cat: 'Abas', title: 'Aba: Invocações',
    intro: 'Controle Shikigamis, Corpos Amaldiçoados e Maldições com automação completa.',
    bullets: [
      'Ao mudar o Grau (4º ao Especial), os atributos, PV, CA, bônus de características, dados das ações e CD dos TRs escalam automaticamente!',
      'Use ⚡ Invocar (-PE) para gastar da Reserva primeiro e depois do PE; use 0 PV caso caia (volta com ½ PV até descanso).',
      'Os botões + e - nos atributos permitem ajustar até o mínimo 6 (ganhando pontos extras conforme LB p. 276).'
    ],
    where: 'Clique em + Do Livro para importar invocações canônicas (Cão Divino, Nue, Rika, Garuda, Mahoraga...).'
  },
  {
    id: 'tab_treinamentos', cat: 'Abas', title: 'Aba: Treinamentos',
    intro: 'Acompanhe as 11 trilhas de interlúdio do Livro Básico.',
    bullets: [
      'Marque cada etapa concluída — PV, PE, Vigor, movimento, dano desarmado e aptidões atualizam automaticamente.',
      'Escolha no topo os alvos de Manejo de Arma, Treino de Perícia e Compreensão.'
    ],
    where: 'Os efeitos ficam sempre sincronizados na aba Combate e Perícias.'
  },
  {
    id: 'tab_votos', cat: 'Abas', title: 'Aba: Votos de Restrição',
    intro: 'Crie pactos personalizados sem limite artificial.',
    bullets: [
      'Combine benefícios e penalidades estruturadas — enquanto ativo, o Voto altera sua ficha automaticamente.',
      'Marque um Voto como Quebrado ou Inativo para suspender seus bônus.'
    ],
    where: 'A barra de selos indica apenas sua referência de nível.'
  },
  {
    id: 'tab_historia', cat: 'Abas', title: 'Aba: História',
    intro: 'Registre aparência, personalidade, histórico e anotações de sessão.',
    bullets: [
      'Tudo salva automaticamente conforme você digita — ótimo para registrar pistas da campanha.'
    ],
    where: 'As anotações também viajam junto quando você exporta o JSON da ficha.'
  },
  {
    id: 'tab_compendio', cat: 'Abas', title: 'Aba: Compêndio',
    intro: 'Enciclopédia rápida offline com busca instantânea de todo o sistema.',
    bullets: [
      'Consulte Técnicas, Habilidades, Invocações, Talentos, Aptidões, Armas, Itens, Anatomias, Dádivas e Kits sem sair da ficha.'
    ],
    where: 'Use os filtros de categoria no topo do Compêndio para achar qualquer regra rápido.'
  },
  {
    id: 'tab_organizer', cat: 'Abas', title: 'Organizador de Pastas & Subpastas',
    intro: 'Feito para jogadores e mestres gerenciarem campanhas inteiras direto no navegador!',
    bullets: [
      'Crie pastas e subpastas ilimitadas com cores (ex.: Campanha Shibuya › Vilões › Grau Especial).',
      'Arraste cards de ficha no desktop OU use o seletor "Mover para pasta" no celular.',
      'Use Fixar (📌), Etiquetas (Jogador, NPC, Vilão, Aliado, Maldição), busca e Exportar/Importar Backup de pastas.'
    ],
    where: 'Ao criar uma ficha estando dentro de uma pasta, ela já entra organizada automaticamente lá!'
  },

  // Habilidades que adicionam elementos na UI (9)
  {
    id: 'feat_empolgacao', cat: 'Mecânicas', title: 'Empolgação (Lutador) Desbloqueada!',
    intro: 'Sua Barra de Combate Rápida ganhou o painel exclusivo de Empolgação!',
    bullets: [
      'Clique nos pips 1–5 (ou + / ↺) para controlar seu nível de empolgação durante a luta.',
      'Escolha suas Manobras e Finalizadoras em Habilidades & Aliados — elas viram botões rápidos aqui!',
      'Com Empolgação Máxima, clique no dado dourado para rolar o bônus (+FOR/DES incluído).'
    ],
    where: 'Aba Combate → Barra de Combate Rápida (card EMPOLGAÇÃO).'
  },
  {
    id: 'feat_concentrar_aura', cat: 'Mecânicas', title: 'Concentrar Aura Ativa na Interface!',
    intro: 'Agora você pode suspender auras ativas para converter energia em dano bruto.',
    bullets: [
      'Clique nas auras listadas para desabilitá-las (até 1 + Apt. Energia): CA/RD delas somem de verdade e cada uma soma +1d8 de Força nas suas armas!',
      'Use ↺ Restaurar Auras quando quiser reativar tudo em 1 clique.'
    ],
    where: 'Aba Combate → faixa amarela tracejada "Concentrar Aura".'
  },
  {
    id: 'feat_aura_elemental', cat: 'Mecânicas', title: 'Aura Elemental Configurável!',
    intro: 'Você desbloqueou o controle rápido de Aura Elemental (incluindo Criatura Mística Âmbar).',
    bullets: [
      'Escolha o elemento no seletor e ligue/desligue quando quiser.',
      'Com Aura Elemental Aprimorada ativa, o dado elemental extra e a resistência aparecem automaticamente nas armas e no topo!'
    ],
    where: 'Aba Combate → faixa de Aura.'
  },
  {
    id: 'feat_preparo_golpe', cat: 'Mecânicas', title: 'Preparo & Golpe Especial Desbloqueados!',
    intro: 'Sua Barra de Combate Rápida exibe agora os recursos de Especialista em Combate.',
    bullets: [
      'Controle seus Pontos de Preparo, use Artes do Combate e abra o montador de Golpe Especial (propriedades + elementos).'
    ],
    where: 'Aba Combate → Barra de Combate Rápida.'
  },
  {
    id: 'feat_controlador_bar', cat: 'Mecânicas', title: 'Painel de Controlador Ativado!',
    intro: 'Você ganhou controles rápidos para administrar invocações em campo.',
    bullets: [
      'Acompanhe a Reserva para Invocação, invocações em campo, Apogeu (Sintonizado/Disperso) e Invocação Às.',
      'Na aba Invocações, use ⚡ Invocar (-PE) para sincronizar automaticamente o contador!'
    ],
    where: 'Aba Combate (resumo rápido) + Aba Invocações (fichas completas).'
  },
  {
    id: 'feat_suporte_bar', cat: 'Mecânicas', title: 'Painel de Suporte Ativado!',
    intro: 'Seus usos de Suporte, Medicina Infalível e Presença Inspiradora agora têm botões rápidos.',
    bullets: [
      'Acompanhe usos restantes e recupere tudo com 1 clique no Descanso Curto ou Longo.'
    ],
    where: 'Aba Combate → Barra de Combate Rápida.'
  },
  {
    id: 'feat_nucleos', cat: 'Mecânicas', title: 'Núcleos Conectados (Corpo Amaldiçoado)',
    intro: 'Você pode ligar múltiplas fichas como núcleos do mesmo personagem!',
    bullets: [
      'Núcleos conectados compartilham Integridade da Alma, Técnica Principal e bônus de Núcleos Reforçados/Especializados.',
      'Use a faixa azul 🔗 NÚCLEOS no Combate para trocar de núcleo com 1 clique.'
    ],
    where: 'Gerencie/vincule na aba Habilidades & Aliados; troque rápido na aba Combate.'
  },
  {
    id: 'feat_dominio', cat: 'Mecânicas', title: 'Expansão de Domínio Pronta!',
    intro: 'Sua ficha pode ativar a Expansão de Domínio diretamente na interface.',
    bullets: [
      'Ao ativar na aba Perfil Amaldiçoado, um banner vermelho aparece no topo com contador de rodadas, Dano Ambiental e Confronto de Domínio.'
    ],
    where: 'Aba Perfil Amaldiçoado → Expansão de Domínio.'
  },
  {
    id: 'feat_tech_sustentadas', cat: 'Mecânicas', title: 'Habilidades Sustentadas / Toggle',
    intro: 'Você adicionou uma habilidade de técnica com efeito contínuo (ex.: Fluxo das Escamas Vermelhas, Amplificação do Infinito, Jackpot).',
    bullets: [
      'Ligue/desligue o toggle para aplicar ou remover automaticamente CA, RD, movimento e dados extras!'
    ],
    where: 'Aba Combate (atalho rápido) ou Perfil Amaldiçoado (botão Ativo/Off).'
  }
];

function loadTutorialState() {
  try {
    const raw = localStorage.getItem(TUTORIAL_STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      tutorialState = {
        enabled: !!p.enabled,
        dismissedAll: !!p.dismissedAll,
        seen: (p.seen && typeof p.seen === 'object') ? p.seen : {},
        initialized: true
      };
      return true;
    }
  } catch {}
  return false;
}

function saveTutorialState() {
  try {
    localStorage.setItem(TUTORIAL_STORAGE_KEY, JSON.stringify(tutorialState));
  } catch {}
}

function initTutorialState() {
  const hadSaved = loadTutorialState();
  if (!hadSaved) {
    // Auto-enable interactive tutorials ONLY for first-time browsers (0 saved sheets)
    tutorialState = {
      enabled: characters.length === 0,
      dismissedAll: false,
      seen: {},
      initialized: true
    };
    saveTutorialState();
  }
}

function maybeShowTutorial(id) {
  if (!tutorialState.enabled || tutorialState.dismissedAll) return false;
  if (tutorialState.seen[id]) return false;
  const bd = document.getElementById('tutorialBackdrop');
  const dm = document.getElementById('detailModalBackdrop');
  if (bd?.classList?.contains('open') || dm?.classList?.contains('open')) return false;
  const step = TUTORIAL_STEPS.find(s => s.id === id);
  if (!step) return false;
  tutorialState.seen[id] = true;
  saveTutorialState();
  showTutorialPopup(id, false);
  return true;
}

function showTutorialPopup(id, fromHub = false) {
  const step = TUTORIAL_STEPS.find(s => s.id === id);
  const bd = document.getElementById('tutorialBackdrop');
  const modal = document.getElementById('tutorialModal');
  if (!step || !bd || !modal) return;
  activeTutorialId = id;
  modal.innerHTML = `
    <div class="tutorial-head">
      <div>
        <span class="qc-badge gold">案内 • GUIA • ${esc(step.cat)}</span>
        <h3>${esc(step.title)}</h3>
      </div>
      <button class="small" onclick="closeTutorialPopup()">✕</button>
    </div>
    <div class="tutorial-body">
      <p style="margin:0 0 10px;">${esc(step.intro)}</p>
      <ul class="tutorial-list">
        ${step.bullets.map(b => `<li>${esc(b)}</li>`).join('')}
      </ul>
      ${step.where ? `<div class="tutorial-where"><b>Onde encontrar:</b> ${esc(step.where)}</div>` : ''}
    </div>
    <div class="tutorial-foot">
      ${fromHub ? `<button class="small" onclick="openTutorialHub()">← Central de Guias</button>` : `<button class="small" onclick="openTutorialHub()">Central de Guias</button>`}
      ${!fromHub ? `<button class="small danger" onclick="disableAllTutorials()">Desativar Tutoriais</button>` : ''}
      <button class="small primary" onclick="closeTutorialPopup()">Entendi ✓</button>
    </div>
  `;
  bd.classList.add('open');
}

function closeTutorialPopup() {
  activeTutorialId = null;
  document.getElementById('tutorialBackdrop')?.classList?.remove('open');
}

function disableAllTutorials() {
  tutorialState.enabled = false;
  tutorialState.dismissedAll = true;
  saveTutorialState();
  closeTutorialPopup();
  showNoticeToast('Tutoriais desativados', 'Você pode reativar quando quiser no botão ❓ Guia no topo.', 'info');
}

function toggleTutorialEnabled() {
  tutorialState.enabled = !tutorialState.enabled;
  if (tutorialState.enabled) tutorialState.dismissedAll = false;
  saveTutorialState();
  openTutorialHub();
}

function resetTutorials() {
  tutorialState.seen = {};
  tutorialState.enabled = true;
  tutorialState.dismissedAll = false;
  saveTutorialState();
  openTutorialHub();
  showNoticeToast('Tutoriais reiniciados!', 'As dicas aparecerão novamente conforme você navegar.', 'success');
}

function openTutorialHub() {
  const bd = document.getElementById('tutorialBackdrop');
  const modal = document.getElementById('tutorialModal');
  if (!bd || !modal) return;
  const groups = ['Criação', 'Abas', 'Mecânicas'];
  modal.innerHTML = `
    <div class="tutorial-head">
      <div>
        <span class="qc-badge cyan">案内 • CENTRAL DE GUIAS</span>
        <h3>Tutoriais Interativos (${TUTORIAL_STEPS.length})</h3>
      </div>
      <button class="small" onclick="closeTutorialPopup()">✕</button>
    </div>
    <div class="tutorial-body">
      <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:8px; margin-bottom:12px; padding-bottom:10px; border-bottom:1.5px dashed var(--border);">
        <span class="small-text">Pop-ups automáticos: <b>${tutorialState.enabled ? 'ATIVADOS ✓' : 'DESATIVADOS'}</b></span>
        <div class="btn-pair">
          <button class="small ${tutorialState.enabled ? 'success' : 'primary'}" onclick="toggleTutorialEnabled()">${tutorialState.enabled ? 'Pausar Dicas' : 'Ativar Dicas'}</button>
          <button class="small" onclick="resetTutorials()">↺ Reiniciar Vistos</button>
        </div>
      </div>
      ${groups.map(g => {
        const items = TUTORIAL_STEPS.filter(s => s.cat === g);
        return `
          <div style="margin-bottom:12px;">
            <div class="detail-section-title">${esc(g)} (${items.length})</div>
            <div class="tutorial-hub-grid">
              ${items.map(s => `
                <button class="small tutorial-hub-btn" onclick="showTutorialPopup('${s.id}', true)">
                  <span>${tutorialState.seen[s.id] ? '✓' : '•'} ${esc(s.title)}</span>
                </button>
              `).join('')}
            </div>
          </div>
        `;
      }).join('')}
    </div>
    <div class="tutorial-foot">
      <button class="small primary" onclick="closeTutorialPopup()">Fechar</button>
    </div>
  `;
  bd.classList.add('open');
}

function checkDynamicFeatureTutorials(c, calc) {
  if (!tutorialState.enabled || tutorialState.dismissedAll || viewMode !== 'sheet') return;
  const bd = document.getElementById('tutorialBackdrop');
  if (bd?.classList?.contains('open')) return;
  if (!['combate', 'habilidades', 'tecnica', 'shikigamis'].includes(activePage)) return;
  const specAbs = new Set((c.specAbilities || []).filter(s => s && s.active !== false).map(s => s.name));
  const techToggles = (c.technique?.skills || []).some(sk => sk && sk.mode === 'toggle');
  if (((calc.ownedSpecs || [c.spec]).includes('Lutador') || specAbs.has('Empolgação')) && maybeShowTutorial('feat_empolgacao')) return;
  if (calc.concentrarAura?.owned && maybeShowTutorial('feat_concentrar_aura')) return;
  if (calc.aura?.owned && maybeShowTutorial('feat_aura_elemental')) return;
  if ((specAbs.has('Golpe Especial') || (calc.specProgression?.preparoMax || 0) > 0) && maybeShowTutorial('feat_preparo_golpe')) return;
  if ((calc.ownedSpecs || [c.spec]).includes('Controlador') && maybeShowTutorial('feat_controlador_bar')) return;
  if ((calc.ownedSpecs || [c.spec]).includes('Suporte') && maybeShowTutorial('feat_suporte_bar')) return;
  if ((c.origin === 'Corpo Amaldiçoado Mutante' || (typeof getLinkedNuclei === 'function' && getLinkedNuclei(c).length >= 2)) && maybeShowTutorial('feat_nucleos')) return;
  if (calc.domain?.hasDomain && maybeShowTutorial('feat_dominio')) return;
  if (techToggles && maybeShowTutorial('feat_tech_sustentadas')) return;
}

// ================= v2.8 MODULE: SYNC, MULTI-TECH, PUPPETS, SOUL, NUCLEI & LEVEL-UP WIZARD =================
function mutateCharWithResourceSync(c, fn, showToast = true) {
  if (!c) return;
  const before = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c));
  fn(c);
  const after = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c));
  const dPV = after.pvMax - before.pvMax;
  const dPE = after.peMax - before.peMax;
  if (dPV !== 0) c.pvCur = clamp((c.pvCur ?? before.pvMax) + dPV, 0, after.pvMax);
  else c.pvCur = clamp(c.pvCur ?? after.pvMax, 0, after.pvMax);
  if (dPE !== 0) c.peCur = clamp((c.peCur ?? before.peMax) + dPE, 0, after.peMax);
  else c.peCur = clamp(c.peCur ?? after.peMax, 0, after.peMax);
  syncNucleusSharedState(c, false);
  syncPuppetSharedState(c, false);
  renderApp();
  if (showToast && (dPV !== 0 || dPE !== 0)) {
    const unit = after.isRestringido ? 'Vigor' : 'PE';
    const parts = [];
    if (dPV) parts.push(`PV ${fmtSign(dPV)} → ${after.pvMax}`);
    if (dPE) parts.push(`${unit} ${fmtSign(dPE)} → ${after.peMax}`);
    showNoticeToast('Recursos recalculados!', parts.join(' • '), 'info');
  }
}

function applyTechniqueTemplateToChar(ch, techDef, opts = {}) {
  if (!ch || !techDef) return { techId: 'primary', addedSkills: 0, addedInvs: 0 };
  const mode = opts.mode || 'upto';
  let targetTechId = opts.targetTechId || 'primary';
  ch.technique = ch.technique || { name: 'Técnica Inata', keyAttr: 'int', skill: 'Feitiçaria', basicDesc: '', skills: [] };
  ch.technique.skills = Array.isArray(ch.technique.skills) ? ch.technique.skills : [];
  ch.extraTechniques = Array.isArray(ch.extraTechniques) ? ch.extraTechniques : [];

  if (targetTechId === 'new') {
    const newId = 'tech_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5);
    const obj = {
      id: newId,
      name: techDef.name || 'Técnica Extra',
      keyAttr: techDef.keyAttr || ch.technique.keyAttr || 'int',
      skill: techDef.skill || 'Feitiçaria',
      cdManual: 0, hitManual: 0,
      basicDesc: techDef.desc || '',
      domainName: techDef.domainName || '',
      domainType: techDef.domainType || 'Completa',
      domainDesc: techDef.domainDesc || '',
      domainEffects: [], domainActive: false, domainRound: 0, domainBurnout: 0, domainCostOverride: null, domainSizeDelta: 0
    };
    ch.extraTechniques.push(obj);
    targetTechId = newId;
    ch.activeTechniqueId = newId;
  } else if (targetTechId === 'primary') {
    ch.technique.name = techDef.name || ch.technique.name;
    ch.technique.basicDesc = techDef.desc || ch.technique.basicDesc || '';
    if (techDef.domainName && !ch.technique.domainName) ch.technique.domainName = techDef.domainName;
    if (techDef.domainType && !ch.technique.domainType) ch.technique.domainType = techDef.domainType;
    if (techDef.domainDesc && !ch.technique.domainDesc) ch.technique.domainDesc = techDef.domainDesc;
  } else {
    const et = ch.extraTechniques.find(t => t && t.id === targetTechId);
    if (et) {
      et.name = techDef.name || et.name;
      et.basicDesc = techDef.desc || et.basicDesc || '';
      if (techDef.domainName && !et.domainName) et.domainName = techDef.domainName;
      if (techDef.domainDesc && !et.domainDesc) et.domainDesc = techDef.domainDesc;
    } else {
      targetTechId = 'primary';
      ch.technique.name = techDef.name || ch.technique.name;
      ch.technique.basicDesc = techDef.desc || ch.technique.basicDesc || '';
    }
  }

  const lv = parseInt(ch.level, 10) || 1;
  const maxAllowed = lv >= 17 ? 5 : lv >= 13 ? 4 : lv >= 9 ? 3 : lv >= 5 ? 2 : 1;
  const existing = new Set(ch.technique.skills.map(s => `${s.techId || 'primary'}|${normalizePt(s.name || '')}`));
  let addedSkills = 0;
  (techDef.skills || []).forEach(sk => {
    if (!sk || !sk.name) return;
    const skLv = parseInt(sk.level ?? 0, 10) || 0;
    if (mode === 'base' && skLv > 0) return;
    if (mode === 'upto' && skLv > maxAllowed) return;
    const key = `${targetTechId}|${normalizePt(sk.name)}`;
    if (existing.has(key)) return;
    const autoEffs = Array.isArray(sk.auto?.effects) ? sk.auto.effects : (Array.isArray(sk.effects) ? sk.effects : []);
    ch.technique.skills.push({
      id: 'ts_' + Date.now() + '_' + addedSkills + '_' + Math.random().toString(36).slice(2, 5),
      techId: targetTechId,
      name: sk.name,
      level: skLv,
      type: sk.type || 'Auxiliar',
      action: sk.action || 'Comum',
      costOverride: sk.costOverride ?? (TECH_COST_BY_LV[skLv] ?? 0),
      dmg: sk.dmg || '',
      manualDmgOverride: '',
      range: sk.range || '-',
      area: sk.area || '-',
      desc: sk.desc || '',
      isMarca: !!sk.isMarca,
      isFocada: !!sk.isFocada,
      isVariation: !!sk.isVariation,
      mode: sk.mode || sk.auto?.mode || '',
      sustainCost: sk.sustainCost ?? sk.auto?.sustainCost ?? 0,
      reactionDmg: sk.reactionDmg || sk.auto?.reactionDmg || '',
      reactionDmgType: sk.reactionDmgType || sk.auto?.reactionDmgType || '',
      requiresSkill: sk.requiresSkill || sk.auto?.requiresSkill || '',
      auto: sk.auto ? JSON.parse(JSON.stringify(sk.auto)) : undefined,
      effects: JSON.parse(JSON.stringify(autoEffs)),
      active: !(sk.defaultInactive || sk.auto?.defaultInactive),
      isCustom: false
    });
    existing.add(key);
    addedSkills++;
  });

  let addedInvs = 0;
  const presets = window.CATALOG?.shikigamiPresets || [];
  if (mode === 'all' && Array.isArray(presets) && presets.length) {
    ch.shikigamis = Array.isArray(ch.shikigamis) ? ch.shikigamis : [];
    const tNorm = normalizePt(techDef.name || '');
    const shikiOwned = new Set(ch.shikigamis.map(s => normalizePt(s?.name || '')));
    presets.forEach(pr => {
      if (!pr || !pr.name) return;
      const pTech = normalizePt(pr.source || pr.tech || pr.technique || '');
      const match = (pTech && (pTech.includes(tNorm) || tNorm.includes(pTech)))
        || (tNorm.includes('dez sombras') && /cao divino|nue|sapo|elefante|mahoraga|serpente|coelho|touro|cervo|tigre/.test(normalizePt(pr.name)));
      if (match && !shikiOwned.has(normalizePt(pr.name))) {
        ch.shikigamis.push(JSON.parse(JSON.stringify({ ...pr, pvCur: null })));
        shikiOwned.add(normalizePt(pr.name));
        addedInvs++;
      }
    });
    if (addedInvs && typeof syncNucleusSharedState === 'function') syncNucleusSharedState(ch, false);
  }
  return { techId: targetTechId, addedSkills, addedInvs };
}

// --- Multi-Technique Base Helpers ---
function getActiveTechObj(c) {
  if (!c) return {};
  if (c.activeTechniqueId && c.activeTechniqueId !== 'primary') {
    const found = (c.extraTechniques || []).find(t => t && t.id === c.activeTechniqueId);
    if (found) return found;
  }
  c.technique = c.technique || { name: 'Técnica Inata', keyAttr: 'int', skill: 'Feitiçaria', basicDesc: '', skills: [] };
  return c.technique;
}
function selectActiveTechnique(id) {
  const c = currentChar();
  if (!c) return;
  c.activeTechniqueId = (id && id !== 'primary' && (c.extraTechniques || []).some(t => t && t.id === id)) ? id : 'primary';
  renderApp();
}
function setActiveTechField(k, v) {
  const c = currentChar();
  const t = getActiveTechObj(c);
  t[k] = v;
  if (k === 'name' || k === 'basicDesc') syncNucleusSharedState(c, false);
  renderApp();
}
function setActiveTechFieldLive(k, v) {
  const c = currentChar();
  const t = getActiveTechObj(c);
  t[k] = v;
  if (k === 'name' || k === 'basicDesc') syncNucleusSharedState(c, false);
  saveCharacters();
}
function openCatalogForTargetTech(id) {
  openCatalogModal('techniques', null, null, { targetTechId: id || 'primary' });
}
function openAddBaseTechniqueModal() {
  openOverlay(`
    <div class="overlay-view" style="max-width:620px; margin:0 auto;">
      <div class="overlay-header">
        <h2>+ Nova Técnica Base</h2>
        <button class="small" onclick="closeOverlay()">Cancelar ✕</button>
      </div>
      <div class="overlay-body">
        <p class="small-text" style="margin-top:0;">Adicione uma segunda (ou terceira) Técnica Amaldiçoada base com CD, Acerto, Expansão de Domínio e habilidades independentes (ex.: Kenjaku, Yuta, Cópia).</p>
        <div class="item-box" style="margin-bottom:12px;">
          <button class="gold" style="width:100%;" onclick="openCatalogModal('techniques', null, null, { targetTechId: 'new' })">📖 Importar Técnica Base do Livro</button>
        </div>
        <div class="item-box">
          <div class="small-text" style="font-weight:800; margin-bottom:8px;">✏️ Criar Técnica Base Personalizada</div>
          <div class="grid-2" style="gap:8px; margin-bottom:8px;">
            <div class="field"><label>Nome</label><input type="text" id="ntName" placeholder="Ex: Antigravidade, Manipulação..." /></div>
            <div class="field"><label>Atributo Principal</label><select id="ntAttr">${ATTRS.map(a => `<option value="${a.key}" ${a.key === 'int' ? 'selected' : ''}>${a.name}</option>`).join('')}</select></div>
            <div class="field"><label>Perícia</label><select id="ntSkill"><option value="Feitiçaria">Feitiçaria</option><option value="Luta">Luta</option><option value="Pontaria">Pontaria</option></select></div>
          </div>
          <div class="field"><label>Descrição / Funcionamento Básico</label><textarea id="ntDesc" style="min-height:70px;" placeholder="Descreva os efeitos base da técnica..."></textarea></div>
          <div class="overlay-footer">
            <button onclick="closeOverlay()">Cancelar</button>
            <button class="primary" onclick="createBlankExtraTechnique()">Criar Técnica ✓</button>
          </div>
        </div>
      </div>
    </div>
  `);
}
function createBlankExtraTechnique() {
  const name = (document.getElementById('ntName')?.value || '').trim();
  if (!name) { showNoticeToast('Nome obrigatório', 'Informe o nome da nova técnica base.', 'error'); return; }
  const c = currentChar();
  c.extraTechniques = Array.isArray(c.extraTechniques) ? c.extraTechniques : [];
  const newId = 'tech_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5);
  c.extraTechniques.push({
    id: newId, name,
    keyAttr: document.getElementById('ntAttr')?.value || 'int',
    skill: document.getElementById('ntSkill')?.value || 'Feitiçaria',
    cdManual: 0, hitManual: 0,
    basicDesc: (document.getElementById('ntDesc')?.value || '').trim(),
    domainName: '', domainType: 'Completa', domainDesc: '', domainEffects: [],
    domainActive: false, domainRound: 0, domainBurnout: 0, domainCostOverride: null, domainSizeDelta: 0
  });
  c.activeTechniqueId = newId;
  syncNucleusSharedState(c, false);
  closeOverlay();
  showNoticeToast('Técnica adicionada!', `${name} criada com sub-aba própria.`, 'success');
}
function promoteExtraTechniqueToPrimary(id) {
  const c = currentChar();
  const idx = (c.extraTechniques || []).findIndex(t => t && t.id === id);
  if (idx < 0) return;
  const et = c.extraTechniques[idx];
  const fields = ['name', 'keyAttr', 'skill', 'cdManual', 'hitManual', 'basicDesc', 'domainName', 'domainType', 'domainDesc', 'domainEffects', 'domainActive', 'domainRound', 'domainBurnout', 'domainCostOverride', 'domainSizeDelta', 'domainAmpDmg', 'domainAmpCD', 'domainAmpIgnoreRD', 'domainEnvDmg', 'domainEnvSlow', 'domainEnvCond', 'domainInverted', 'domainExtraDesc'];
  const oldPrim = {};
  fields.forEach(f => { oldPrim[f] = c.technique[f]; c.technique[f] = et[f]; et[f] = oldPrim[f]; });
  (c.technique.skills || []).forEach(sk => {
    if (!sk) return;
    if ((sk.techId || 'primary') === 'primary') sk.techId = id;
    else if (sk.techId === id) sk.techId = 'primary';
  });
  c.activeTechniqueId = 'primary';
  syncNucleusSharedState(c, false);
  renderApp();
  showNoticeToast('Técnica principal alterada!', `${c.technique.name} agora é a técnica principal.`, 'success');
}
function requestRemoveExtraTechnique(id) {
  const c = currentChar();
  const et = (c.extraTechniques || []).find(t => t && t.id === id);
  if (!et) return;
  openConfirmOverlay('Remover Técnica Base', `Remover "${et.name}" e as habilidades exclusivas vinculadas a ela?`, `doRemoveExtraTechnique('${esc(id)}')`);
}
function doRemoveExtraTechnique(id) {
  const c = currentChar();
  c.extraTechniques = (c.extraTechniques || []).filter(t => t && t.id !== id);
  c.technique.skills = (c.technique.skills || []).filter(sk => sk && (sk.techId || 'primary') !== id);
  if (c.activeTechniqueId === id) c.activeTechniqueId = 'primary';
  syncNucleusSharedState(c, false);
  renderApp();
  showNoticeToast('Técnica removida', 'Sub-aba removida com sucesso.', 'info');
}

// --- Combat Helpers (Crit & Sustain) ---
function rollWeaponCrit(idx) {
  const c = currentChar();
  const w = c.weapons[idx];
  if (!w) return;
  const r = computeWeaponRoll(w, c, computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c)));
  if (!r.critDmgFormula || r.critDmgFormula === '-') return;
  rollExpression(`${w.name} (CRÍTICO!)`, r.critDmgFormula, 'normal');
}
function sustainTechSkill(name, cost) {
  const c = currentChar();
  if (!c) return;
  const res = spendCharPE(c, cost);
  const deficit = res.deficit;
  syncPuppetSharedState(c, false);
  renderApp();
  showNoticeToast(`${name} sustentado (-${cost} PE${res.fromTemp > 0 ? `, ${res.fromTemp} Temp` : ''})`, deficit ? 'Atenção: PE zerado!' : `Restam ${res.remaining} PE${res.remainingTemp > 0 ? ` (+${res.remainingTemp} Temp)` : ''}.`, deficit ? 'error' : 'info');
}

// --- Puppet System (Manipulação de Fantoches / Fantoche Definitivo) ---
function getPuppetLinkInfo(c) {
  if (!c) return { master: null, puppets: [] };
  if (c.origin === 'Fantoche Definitivo' && c.puppetLink?.masterId) {
    const master = characters.find(x => x.id === c.puppetLink.masterId) || null;
    const puppets = master ? characters.filter(x => x.puppetLink?.masterId === master.id) : [c];
    return { master, puppets };
  }
  const puppets = characters.filter(x => x.puppetLink?.masterId === c.id);
  return { master: puppets.length ? c : null, puppets };
}
function getSharedPuppetContext(c) {
  if (!c || c.origin !== 'Fantoche Definitivo' || !c.puppetLink?.masterId) return null;
  const master = characters.find(x => x.id === c.puppetLink.masterId);
  if (!master || master.id === c.id) return null;
  // IMPORTANT: always pass null as 3rd arg to avoid recursion
  const mCalc = computeSheet(master, getSharedNucleusBonuses(master), null);
  const mentalSkills = {};
  SKILLS_DEF.forEach(s => {
    if (s.attr === 'int' || s.attr === 'sab') mentalSkills[s.name] = mCalc.skills[s.name]?.total ?? 0;
  });
  const puppets = characters.filter(x => x && x.puppetLink?.masterId === master.id);
  return {
    masterId: master.id,
    masterName: master.name,
    peMax: mCalc.peMax,
    peCur: master.peCur,
    aptLevels: mCalc.aptLevels,
    aptitudes: master.aptitudes || [],
    mentalSkills,
    autoAllies: collectPeerAutoAllyGrants([master, ...puppets], c.id)
  };
}
function syncPuppetSharedState(src, doSave = true) {
  propagateSharedGroupState(src, { bumpRev: true, doSave });
}
function openCreatePuppetModal() {
  const src = currentChar();
  openOverlay(`
    <div class="overlay-view" style="max-width:640px; margin:0 auto;">
      <div class="overlay-header">
        <h2>傀 Criar Fantoche Definitivo</h2>
        <button class="small" onclick="closeOverlay()">Cancelar ✕</button>
      </div>
      <div class="overlay-body">
        <p class="small-text" style="margin-top:0;">Cria uma ficha vinculada a <b>${esc(src.name)}</b> (Enciclopédia p. 108): compartilha <b>100% de PE, Aptidões, Perfil Amaldiçoado, Treinamentos, Inventário, Armas, Uniforme, Escudo, Kits, Invocações e visão mental (👁️)</b>, é imune a Veneno/Envenenado/Dano na Alma e não recebe efeitos de Medicina/refeições.</p>
        <div class="grid-2" style="gap:8px; margin-bottom:10px;">
          <div class="field"><label>Nome do Fantoche</label><input type="text" id="pupName" value="Ultimate Mechamaru" /></div>
          <div class="field"><label>Nível</label><input type="number" min="1" max="20" id="pupLv" value="${src.level || 1}" /></div>
          <div class="field"><label>Especialização</label><select id="pupSpec">${Object.keys(SPECS).map(s => `<option ${s === 'Especialista em Combate' ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></div>
        </div>
        <div class="small-text" style="font-weight:800; margin-bottom:6px;">Bônus de Origem (+3 pts livres):</div>
        <div class="grid-3" style="gap:6px; margin-bottom:10px;">
          ${ATTRS.map(a => `<div class="field"><label>${a.short}</label><input type="number" min="0" max="3" id="pupPick_${a.key}" value="${['for','con','des'].includes(a.key) ? 1 : 0}" /></div>`).join('')}
        </div>
        <label style="display:inline-flex; gap:6px; align-items:center; font-size:0.84rem;"><input type="checkbox" id="pupImportTech" checked /> Importar Técnica "Manipulação de Fantoches" automaticamente (se ainda não houver)</label>
        <div class="overlay-footer">
          <button onclick="closeOverlay()">Cancelar</button>
          <button class="primary" onclick="submitCreatePuppetModal()">Criar &amp; Vincular Fantoche ✓</button>
        </div>
      </div>
    </div>
  `);
}
function submitCreatePuppetModal() {
  const src = currentChar();
  const name = (document.getElementById('pupName')?.value || 'Fantoche Definitivo').trim();
  const lv = clamp(parseInt(document.getElementById('pupLv')?.value || src.level || 1, 10), 1, 20);
  const spec = document.getElementById('pupSpec')?.value || 'Especialista em Combate';
  const pick3 = {};
  ATTRS.forEach(a => { pick3[a.key] = clamp(parseInt(document.getElementById('pupPick_' + a.key)?.value || 0, 10), 0, 3); });
  if (document.getElementById('pupImportTech')?.checked) {
    const hasFantocheTech = normalizePt(src.technique?.name || '').includes('manipulacao de fantoches')
      || (src.extraTechniques || []).some(t => normalizePt(t?.name || '').includes('manipulacao de fantoches'));
    if (!hasFantocheTech) {
      const tDef = (window.CATALOG?.techniques || []).find(t => normalizePt(t.name || '').includes('manipulacao de fantoches'));
      if (tDef) applyTechniqueTemplateToChar(src, tDef, { mode: 'upto', targetTechId: 'primary' });
    }
  }
  const pup = createDefaultCharacter({ name, level: lv, grade: getSuggestedGrade(lv), origin: 'Fantoche Definitivo', spec, techName: src.technique?.name || 'Manipulação de Fantoches' });
  pup.folderId = src.folderId || null;
  pup.originChoices.pick3 = pick3;
  pup.puppetLink = { masterId: src.id, role: 'puppet' };
  const norm = normalizeCharacter(pup);
  copySharedBlocks(src, norm, 'puppet');
  const pCalc = computeSheet(norm, null, getSharedPuppetContext(norm));
  norm.pvCur = pCalc.pvMax;
  characters.push(norm);
  propagateSharedGroupState(src, { bumpRev: true, doSave: true });
  closeOverlay();
  renderApp();
  showNoticeToast('Fantoche criado!', `${norm.name} vinculado a ${src.name} (Técnica, Treinamentos, Inventário, Arsenal, Invocações, PE e Aptidões 100% compartilhados).`, 'success');
}
function linkExistingPuppet(masterId) {
  const c = currentChar();
  const master = characters.find(x => x.id === masterId);
  if (!c || !master || c.id === master.id) return;
  _mergeUniqueSharedAssets(master, c);
  c.puppetLink = { masterId: master.id, role: 'puppet' };
  propagateSharedGroupState(master, { bumpRev: true, doSave: true });
  pullLatestSharedGroupState(c);
  saveCharacters({ skipSync: true });
  renderApp();
  showNoticeToast('Mestre vinculado!', `${c.name} agora compartilha 100% de Técnica, Treinamentos, Inventário, Arsenal, Invocações, PE e Aptidões com ${master.name}.`, 'success');
}
function unlinkPuppet() {
  const c = currentChar();
  if (!c) return;
  c.puppetLink = { masterId: '', role: '' };
  saveCharacters({ skipSync: true });
  renderApp();
  showNoticeToast('Desvinculado', 'Fantoche voltou a ser uma ficha independente.', 'info');
}
function switchPuppetSheet(id) {
  const src = currentChar();
  if (!id || id === src.id) return;
  if (!characters.some(x => x.id === id)) return;
  activateCharacterById(id);
}
function rollWithMasterSkill(skName) {
  const ctx = getSharedPuppetContext(currentChar());
  if (!ctx || ctx.mentalSkills?.[skName] === undefined) return;
  const mod = ctx.mentalSkills[skName];
  rollExpression(`Visão do Mestre — ${skName} (${ctx.masterName})`, `1d20${fmtSign(mod)}`);
}

// --- Soul Integrity Modal & Actions (LB p. 330) ---
let _soulTRPassed = false;
function openSoulDamageModal() {
  const c = currentChar();
  const calc = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c));
  _soulTRPassed = false;
  openOverlay(`
    <div class="overlay-view" style="max-width:520px; margin:0 auto;">
      <div class="overlay-header">
        <h2>💥 Dano na Integridade da Alma</h2>
        <button class="small" onclick="closeOverlay()">Cancelar ✕</button>
      </div>
      <div class="overlay-body">
        ${calc.soulState?.immune ? `<div class="item-box" style="margin-bottom:10px; border-color:var(--green);"><b style="color:var(--green);">🛡️ IMUNE A DANO NA ALMA</b><div class="small-text">${esc(calc.origin || c.origin)} não sofre dano na Integridade da Alma.</div></div>` : ''}
        <div class="grid-2" style="gap:8px; margin-bottom:10px;">
          <div class="field"><label>Dano Bruto na Alma</label><input type="number" min="0" id="soulRawDmg" value="15" oninput="updateSoulDmgPreview()" /></div>
          <div class="field"><label>RD Alma Atual</label><input type="text" value="${calc.rdAlma || 0}" disabled /></div>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin-bottom:10px;">
          <button class="small cyan" onclick="rollSoulDamageTR()">🎲 Rolar TR Integridade (${fmtSign(calc.skills['Integridade']?.total ?? 0)})</button>
          <label style="display:inline-flex; gap:5px; align-items:center; font-size:0.84rem;"><input type="checkbox" id="soulTRHalf" onchange="_soulTRPassed=this.checked; updateSoulDmgPreview();" /> Passou no TR (½ dano)</label>
        </div>
        <div id="soulDmgPreview" class="item-box" style="margin-bottom:10px;"></div>
        <div class="overlay-footer">
          <button onclick="closeOverlay()">Cancelar</button>
          <button class="danger" onclick="applySoulDamageFromModal()">Aplicar Dano na Alma</button>
        </div>
      </div>
    </div>
  `);
  updateSoulDmgPreview();
}
function rollSoulDamageTR() {
  const c = currentChar();
  const calc = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c));
  const b = calc.skills['Integridade']?.total ?? calc.skills['Vontade']?.total ?? 0;
  rollExpression('TR Integridade da Alma', `1d20${fmtSign(b)}`);
}
function updateSoulDmgPreview() {
  const c = currentChar();
  const calc = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c));
  const raw = Math.max(0, parseInt(document.getElementById('soulRawDmg')?.value || 0, 10) || 0);
  const half = document.getElementById('soulTRHalf')?.checked ? Math.floor(raw / 2) : raw;
  const eff = calc.soulState?.immune ? 0 : Math.max(0, half - (calc.rdAlma || 0));
  const temp = Math.max(0, parseInt(c.integridadeTemp || 0, 10) || 0);
  const fromTemp = Math.min(temp, eff);
  const fromCur = eff - fromTemp;
  const nextCur = Math.max(0, (c.integridadeCur ?? calc.integridadeMax) - fromCur);
  const tier = nextCur <= 0 ? '☠️ 0: Alma Colapsada (-10 Fís.)' : nextCur <= 10 ? '⚠️ ≤10: -10 Fís. + crítico' : nextCur <= 25 ? '≤25: -6 Fís.' : nextCur <= 50 ? '≤50: -4 Fís.' : nextCur <= 75 ? '≤75: -2 Fís.' : 'Íntegra';
  const box = document.getElementById('soulDmgPreview');
  if (box) box.innerHTML = `<div class="small-text">Dano efetivo: <b>${eff}</b> (Temp absorve: <b>${fromTemp}</b> • Alma: <b>-${fromCur}</b>)</div><div class="small-text" style="margin-top:4px;">Resultado: <b>${nextCur}/${calc.integridadeMax}</b> • Estado: <b>${tier}</b></div>`;
}
function applySoulDamageFromModal() {
  const c = currentChar();
  const calc = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c));
  if (calc.soulState?.immune) { closeOverlay(); showNoticeToast('Imune!', 'Nenhum dano aplicado à Alma.', 'info'); return; }
  const raw = Math.max(0, parseInt(document.getElementById('soulRawDmg')?.value || 0, 10) || 0);
  const half = document.getElementById('soulTRHalf')?.checked ? Math.floor(raw / 2) : raw;
  const eff = Math.max(0, half - (calc.rdAlma || 0));
  modRes('integridadeCur', -eff);
  closeOverlay();
  showNoticeToast('Dano na Alma aplicado!', `-${eff} (após TR/RD Alma). Integridade atual: ${c.integridadeCur}/${calc.integridadeMax}.`, c.integridadeCur <= 25 ? 'error' : 'info');
}
function usePurificacaoAlma() {
  const c = currentChar();
  const calc = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c));
  const cr = ensureCR(c);
  const mx = calc.purificacaoAlmaUsesMax || 1;
  const cur = (cr.purificacaoAlmaUses === null || cr.purificacaoAlmaUses === undefined) ? mx : cr.purificacaoAlmaUses;
  if (cur <= 0) { showNoticeToast('Sem usos restantes', 'Recupera no Descanso Longo.', 'info'); return; }
  cr.purificacaoAlmaUses = cur - 1;
  const heal = Math.floor(calc.integridadeMax / 2);
  c.integridadeCur = Math.min(calc.integridadeMax, (c.integridadeCur ?? calc.integridadeMax) + heal);
  if (c.integridadeCur > 10) c.soulCriticalEffect = 'none';
  syncNucleusSharedState(c, false);
  renderApp();
  showNoticeToast('Purificação da Alma!', `+${heal} Integridade (50% máx.) • Restam ${cr.purificacaoAlmaUses}/${mx} usos.`, 'success');
}
function useAlmaMaldita() {
  const c = currentChar();
  const calc = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c));
  if (!calc.almaMaldita) return;
  const cr = ensureCR(c);
  const left = getCargaLeft(c, 'alma_maldita', calc.almaMaldita.maxUses);
  if (left <= 0) { showNoticeToast('Sem usos restantes', 'Recupera no Descanso Longo.', 'info'); return; }
  cr.cargas.alma_maldita = left - 1;
  renderApp();
  showNoticeToast(`Alma Maldita (CD ${calc.almaMaldita.cd})`, `Alvo faz TR de Integridade • Restam ${left - 1}/${calc.almaMaldita.maxUses} usos.`, 'info');
}

// --- Mutant Cursed Corpse Nucleus Creation Modal ---
function openCreateNucleusModal() {
  const src = currentChar();
  const linked = getLinkedNuclei(src);
  const secLv = Math.max(1, (parseInt(src.level, 10) || 1) - 2);
  const idx = (linked.length || 1) + 1;
  const usedSpecs = new Set(linked.map(n => n.spec));
  const sugSpec = Object.keys(SPECS).find(sp => !usedSpecs.has(sp)) || (src.spec === 'Lutador' ? 'Especialista em Técnica' : 'Lutador');
  openOverlay(`
    <div class="overlay-view" style="max-width:660px; margin:0 auto;">
      <div class="overlay-header">
        <h2>🔗 Criar Novo Núcleo (Corpo Amaldiçoado Mutante)</h2>
        <button class="small" onclick="closeOverlay()">Cancelar ✕</button>
      </div>
      <div class="overlay-body">
        <p class="small-text" style="margin-top:0;">Novo núcleo vinculado a <b>${esc(src.name)}</b>: compartilha 100% de <b>Alma, Perfil Amaldiçoado (Técnicas, Aptidões, Auras, Domínio e Votos), Aliados, Treinamentos, Inventário, Armas e Invocações</b>. Nível sugerido: primário − 2.</p>
        <div class="grid-3" style="gap:8px; margin-bottom:10px;">
          <div class="field"><label>Nome do Núcleo</label><input type="text" id="nucName" value="${esc(src.name)} — Núcleo ${idx}" /></div>
          <div class="field"><label>Nível</label><input type="number" min="1" max="20" id="nucLv" value="${secLv}" /></div>
          <div class="field"><label>Especialização</label><select id="nucSpec" onchange="const w=document.getElementById('nucSpecWarn'); if(w) w.style.display=${JSON.stringify(Array.from(usedSpecs))}.includes(this.value)?'block':'none';">${Object.keys(SPECS).map(sp => `<option value="${esc(sp)}" ${sp === sugSpec ? 'selected' : ''}>${esc(sp)}${usedSpecs.has(sp) ? ' (já usada)' : ''}</option>`).join('')}</select></div>
        </div>
        <div id="nucSpecWarn" class="small-text" style="color:var(--text-gold); margin-bottom:8px; display:${usedSpecs.has(sugSpec) ? 'block' : 'none'};">⚠️ Recomenda-se uma especialização diferente para cada núcleo (LB p. 40).</div>
        <div class="small-text" style="font-weight:800; margin-bottom:6px;">Atributos Base do Núcleo (edite ou mantenha a cópia/padrão):</div>
        <div class="grid-3" style="gap:6px; margin-bottom:10px;">
          ${ATTRS.map(a => `<div class="field"><label>${a.short}</label><input type="number" min="3" max="20" id="nucAttr_${a.key}" value="${src.baseAttrs?.[a.key] || 10}" /></div>`).join('')}
        </div>
        <div class="small-text" style="font-weight:800; margin-bottom:6px;">Bônus de Origem (+2 pts livres):</div>
        <div class="grid-3" style="gap:6px;">
          ${ATTRS.map(a => `<div class="field"><label>${a.short}</label><input type="number" min="0" max="2" id="nucPick_${a.key}" value="${a.key === 'for' || a.key === 'con' ? 1 : 0}" /></div>`).join('')}
        </div>
        <div class="overlay-footer">
          <button onclick="cancelCreateNucleusModal()">Cancelar</button>
          <button class="primary" onclick="submitCreateNucleusModal(false)">Criar Núcleo ✓</button>
          <button class="gold" onclick="submitCreateNucleusModal(true)">Criar &amp; Abrir Núcleo →</button>
        </div>
      </div>
    </div>
  `);
}
function cancelCreateNucleusModal() {
  if (typeof luState !== 'undefined' && luState.open && luState.pausedForNucleus) {
    luState.pausedForNucleus = false;
    renderLevelUpWizard();
    return;
  }
  closeOverlay();
}
function submitCreateNucleusModal(switchNow = false) {
  const src = currentChar();
  const gid = ensureNucleusGroup(src);
  const existing = getLinkedNuclei(src);
  const idx = (existing.length || 1) + 1;
  const name = (document.getElementById('nucName')?.value || `${src.name} — Núcleo ${idx}`).trim();
  const lv = clamp(parseInt(document.getElementById('nucLv')?.value || Math.max(1, (src.level || 1) - 2), 10), 1, 20);
  const spec = document.getElementById('nucSpec')?.value || 'Lutador';
  const baseAttrs = {};
  const pick2 = {};
  ATTRS.forEach(a => {
    baseAttrs[a.key] = clamp(parseInt(document.getElementById('nucAttr_' + a.key)?.value || 10, 10), 3, 20);
    pick2[a.key] = clamp(parseInt(document.getElementById('nucPick_' + a.key)?.value || 0, 10), 0, 2);
  });
  const nuc = createDefaultCharacter({ name, level: lv, grade: src.grade, origin: 'Corpo Amaldiçoado Mutante', spec, techName: src.technique?.name || 'Técnica Compartilhada', techDesc: src.technique?.basicDesc || '', baseAttrs });
  nuc.folderId = src.folderId || null;
  nuc.originChoices.pick2 = pick2;
  nuc.nucleusGroup = { groupId: gid, role: 'secondary', label: `Núcleo ${idx}`, status: 'active' };
  const norm = normalizeCharacter(nuc);
  copySharedBlocks(src, norm, 'nucleus');
  const nCalc = computeSheetFull(norm);
  norm.pvCur = nCalc.pvMax;
  norm.peCur = nCalc.peMax;
  characters.push(norm);
  propagateSharedGroupState(src, { bumpRev: true, doSave: true });
  const returnToLu = !!(typeof luState !== 'undefined' && luState.open && luState.pausedForNucleus);
  if (returnToLu) {
    luState.pausedForNucleus = false;
    const g = luState.grants[luState.idx];
    if (g) { g.claimed = true; _removePendingById(src, g.id); }
    saveCharacters({ skipSync: true });
    if (!switchNow) {
      showNoticeToast('Novo Núcleo criado!', `${norm.name} (${spec} Nív. ${lv}) compartilhando 100% de Alma, Técnica, Treinamentos, Inventário, Armas e Invocações!`, 'success');
      confirmLevelUpStep();
      return;
    }
    luState.open = false;
  }
  closeOverlay();
  if (switchNow) activateCharacterById(norm.id, { skipOldSync: true });
  else renderApp();
  showNoticeToast('Novo Núcleo criado!', `${norm.name} (${spec} Nív. ${lv}) compartilhando 100% de Alma, Técnica, Treinamentos, Inventário, Armas e Invocações!`, 'success');
}

// --- Level-Up Wizard & Pending Claims Engine ---
let luState = { open: false, grants: [], idx: 0, opts: {}, singleClaimMode: false, pausedForCatalog: null, pausedForNucleus: false };

function computeLevelUpGrants(c, fromLv, toLv, specGains = {}, opts = {}) {
  if (!c || toLv <= fromLv) return [];
  const calc = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c));
  const grants = [];
  const uid = (tag, lv) => `lu_${tag}_${lv}`;
  grants.push({
    id: uid('summary', toLv), level: toLv, kind: 'summary',
    title: `Evolução: Nível ${fromLv} → ${toLv}`,
    desc: `Maestria atual: ${fmtSign(calc.maestria)} • PV Máx.: ${calc.pvMax} • ${calc.isRestringido ? 'Vigor' : 'PE'} Máx.: ${calc.peMax}.`,
    targetTab: 'combate'
  });

  // LB p. 53: 1º nível em nova especialização (Multiclasse)
  if (opts.oldSpecs && typeof opts.oldSpecs === 'object') {
    Object.keys(specGains || {}).forEach(spName => {
      if (spName !== c.spec && !(opts.oldSpecs[spName] > 0) && (calc.specLevels?.[spName] || 0) >= 1) {
        const spDef = SPECS[spName];
        const baseList = (spDef?.baseAbilities || []).filter(ab => ab.minLv <= 1).map(ab => ab.name).join(', ');
        grants.push({
          id: uid('mc_' + normalizePt(spName).replace(/\s+/g, ''), toLv), level: toLv, kind: 'milestone',
          title: `Multiclasse: ${spName} (Nív. 1)`,
          desc: `Você recebe a(s) Habilidade(s) Base: ${baseList || 'consulte a aba Habilidades'}. Multiclasse não concede novas perícias iniciais (LB p. 53).`,
          targetTab: 'habilidades'
        });
      }
    });
  }

  const attrMilestones = [4, 8, 12, 16, 20].filter(m => m > fromLv && m <= toLv);
  const rawAttrPts = attrMilestones.length * 2;
  const remAttrPts = Math.max(0, rawAttrPts - (parseInt(opts.spentLevelAttrs || 0, 10) || 0));
  if (remAttrPts > 0) {
    grants.push({
      id: uid('attr', toLv), level: attrMilestones[attrMilestones.length - 1], kind: 'attrUp',
      title: `+${remAttrPts} Ponto(s) de Atributo`,
      desc: `Marco de nível (${attrMilestones.join(', ')}): distribua seus pontos abaixo — PV/PE são recalculados automaticamente!`,
      points: remAttrPts, remaining: remAttrPts, targetTab: 'combate'
    });
  }
  if (c.origin === 'Derivado' && attrMilestones.length > 0) {
    grants.push({
      id: uid('dercap', toLv), level: attrMilestones[attrMilestones.length - 1], kind: 'derivadoCap',
      title: `Derivado: +${attrMilestones.length * 2} Limite Natural`,
      desc: 'Desenvolvimento Inesperado: escolha um atributo para elevar seu limite máximo em +2.',
      points: attrMilestones.length, remaining: attrMilestones.length, targetTab: 'habilidades'
    });
  }

  for (let lv = fromLv + 1; lv <= toLv; lv++) {
    grants.push({
      id: uid('hab', lv), level: lv, kind: 'specOrTalent', count: 1, claimedCount: 0, claimed: false, pickedNames: [],
      title: `Nível ${lv}: Habilidade de Espec. ou Talento`,
      desc: 'Escolha 1 Habilidade de Especialização (ou Talento) pelo catálogo ou deixe pendente para depois.',
      targetTab: 'habilidades'
    });
    if ((lv % 2 === 0 || lv === 10 || lv === 20) && c.origin !== 'Restringido' && c.origin !== 'Fantoche Definitivo') {
      const extra = (lv === 10 || lv === 20) ? ' (+1 pt extra!)' : '';
      grants.push({
        id: uid('apt', lv), level: lv, kind: 'aptitude', count: 1, claimedCount: 0, claimed: false, pickedNames: [],
        title: `Nível ${lv}: Aptidão Amaldiçoada${extra}`,
        desc: 'Você ganhou +1 ponto de Aptidão Amaldiçoada e pode escolher uma nova Aptidão.',
        targetTab: 'aptidoes'
      });
    }
    if (lv === 10) {
      grants.push({
        id: uid('exp', 10), level: 10, kind: 'expertSkill', count: 1, claimed: false,
        title: 'Nível 10: Especialista em Perícia',
        desc: 'Escolha 1 perícia em que já possui Maestria para evoluir para Especialista (+½ Maestria).',
        targetTab: 'pericias'
      });
    }
    if (c.origin === 'Corpo Amaldiçoado Mutante' && [6, 12, 18].includes(lv)) {
      grants.push({
        id: uid('nuc', lv), level: lv, kind: 'newNucleus', claimed: false,
        title: `Nível ${lv}: Novo Núcleo Desbloqueado!`,
        desc: 'Mutação Abrupta: você pode criar um novo núcleo vinculado compartilhando Alma, Técnica, Treinamentos, Inventário, Armas e Invocações.',
        targetTab: 'habilidades'
      });
    }
    if (c.origin === 'Feto Amaldiçoado Híbrido' && [5, 10, 15, 20].includes(lv)) {
      grants.push({ id: uid('anat', lv), level: lv, kind: 'anatomy', count: 1, claimedCount: 0, claimed: false, pickedNames: [], title: `Nível ${lv}: Nova Anatomia Amaldiçoada`, desc: 'Escolha uma nova Anatomia Amaldiçoada pelo catálogo ou deixe pendente.', targetTab: 'habilidades' });
    }
    if (c.origin === 'Sem Técnica' && [3, 13, 17].includes(lv)) {
      grants.push({ id: uid('emp', lv), level: lv, kind: 'skillGrant', count: lv === 3 ? 3 : 2, mode: 'maestria', claimed: false, title: `Nível ${lv}: Empenho Implacável`, desc: `Escolha ${lv === 3 ? 3 : 2} perícia(s) para receber Maestria (ou configure em Habilidades → Origem).`, targetTab: 'pericias' });
    }
    if (c.origin === 'Inato' && lv === 4) {
      grants.push({ id: uid('inato4', 4), level: 4, kind: 'specOrTalent', count: 1, claimedCount: 0, claimed: false, pickedNames: [], title: 'Nível 4: Talento Extra (Inato)', desc: 'Escolha um Talento adicional pelo catálogo.', targetTab: 'habilidades' });
    }
    if (c.origin === 'Herdado' && ['Clã Gojo', 'Clã Zenin'].includes(c.clan) && [5, 10, 15, 20].includes(lv)) {
      grants.push({ id: uid('clan', lv), level: lv, kind: 'milestone', title: `Nível ${lv}: Marco do ${c.clan}`, desc: 'Você recebeu bônus adicional da sua herança de clã (confira na aba Habilidades/Técnica).', targetTab: 'habilidades' });
    }
    const specLvs = calc.specLevels || {};
    // Progressão pelo Nível Total (padrão quando o livro não exige explicitamente nível de especialização)
    if ((specLvs['Lutador'] || 0) > 0 && [6, 12, 18].includes(lv)) grants.push({ id: uid('lut', lv), level: lv, kind: 'milestone', title: `Nível ${lv}: Nova Manobra (Lutador)`, desc: 'Selecione mais uma Manobra de Empolgação na aba Habilidades.', targetTab: 'habilidades' });
    if ((specLvs['Especialista em Combate'] || 0) > 0 && [4, 6, 8, 12, 16].includes(lv)) grants.push({ id: uid('comb', lv), level: lv, kind: 'milestone', title: `Nível ${lv}: Estilo/Arte de Combate`, desc: 'Confira seus novos slots de Estilo/Artes na aba Habilidades.', targetTab: 'habilidades' });
    if ((specLvs['Especialista em Técnica'] || 0) > 0 && [6, 12, 18].includes(lv)) grants.push({ id: uid('tec', lv), level: lv, kind: 'milestone', title: `Nível ${lv}: Novo Fundamento de Técnica`, desc: 'Escolha mais um Fundamento na aba Habilidades.', targetTab: 'habilidades' });
    if ((specLvs['Controlador'] || 0) > 0 && [6, 12, 18].includes(lv)) grants.push({ id: uid('ctrl', lv), level: lv, kind: 'milestone', title: `Nível ${lv}: Marco de Controlador`, desc: 'Seus slots de Invocação ativa/comando aumentaram!', targetTab: 'shikigamis' });
    if ((specLvs['Suporte'] || 0) > 0 && [5, 9, 13, 17].includes(lv)) grants.push({ id: uid('sup_prog', lv), level: lv, kind: 'milestone', title: `Nível ${lv}: Progressão de Suporte`, desc: 'O bônus de Presença Inspiradora aumentou!', targetTab: 'habilidades' });
    if ((c.origin === 'Restringido' || (specLvs['Restringido'] || 0) > 0) && [4, 8, 12, 16, 20].includes(lv)) {
      grants.push({ id: uid('rest', lv), level: lv, kind: 'dadiva', count: 1, claimedCount: 0, claimed: false, pickedNames: [], title: `Nível ${lv}: Nova Dádiva do Céu`, desc: 'Escolha uma Dádiva do Céu adicional pelo catálogo ou deixe pendente.', targetTab: 'habilidades' });
    }
  }
  // Marcos explícitos da tabela de classe (dependem do Nível de Especialização cruzado)
  const spLvsNow = calc.specLevels || {};
  const getOldSpLv = (spName) => (opts.oldSpecs && typeof opts.oldSpecs === 'object')
    ? (opts.oldSpecs[spName] || 0)
    : Math.max(0, (spLvsNow[spName] || 0) - (specGains?.[spName] || 0));
  const crossedSp = (spName, target) => getOldSpLv(spName) < target && (spLvsNow[spName] || 0) >= target;
  if (crossedSp('Controlador', 10)) grants.push({ id: uid('ctrl_apogeu', toLv), level: toLv, kind: 'milestone', title: 'Controlador Nív. 10: Apogeu', desc: 'Escolha seu Apogeu de Controle (Concentrado, Disperso ou Sintonizado) na aba Invocações.', targetTab: 'shikigamis' });
  if (crossedSp('Especialista em Técnica', 10)) grants.push({ id: uid('tec_foco', toLv), level: toLv, kind: 'milestone', title: 'Esp. Técnica Nív. 10: Foco Amaldiçoado', desc: 'Escolha entre Destruição, Economia ou Refino na aba Habilidades.', targetTab: 'habilidades' });
  if (crossedSp('Suporte', 3)) grants.push({ id: uid('sup_insp', toLv), level: toLv, kind: 'milestone', title: 'Suporte Nív. 3: Presença Inspiradora', desc: 'Presença Inspiradora desbloqueada na barra rápida de combate!', targetTab: 'habilidades' });
  if (crossedSp('Suporte', 10)) grants.push({ id: uid('sup_med', toLv), level: toLv, kind: 'milestone', title: 'Suporte Nív. 10: Medicina Infalível', desc: 'Medicina Infalível desbloqueada (maximiza dados de cura)!', targetTab: 'habilidades' });

  if (c.origin === 'Corpo Amaldiçoado Mutante' && c.nucleusGroup?.role === 'primary' && getLinkedNuclei(c).length >= 2) {
    grants.push({
      id: uid('bumpnuc', toLv), level: toLv, kind: 'bumpNuclei', claimed: false,
      title: `Subir Núcleos Secundários (+${toLv - fromLv})`,
      desc: 'Deseja também elevar todos os núcleos secundários vinculados em +1 nível por nível ganho?',
      delta: toLv - fromLv, targetTab: 'combate'
    });
  }
  if (!calc.isRestringido && (calc.tech.knownSkills || 0) < (calc.tech.maxSkills || 0)) {
    grants.push({
      id: uid('techsk', toLv), level: toLv, kind: 'techSkill', count: 1, claimedCount: 0, claimed: false, pickedNames: [],
      title: 'Nova Habilidade de Técnica Disponível',
      desc: `Você conhece ${calc.tech.knownSkills}/${calc.tech.maxSkills} habilidades de técnica. Pode adicionar agora pelo catálogo.`,
      targetTab: 'tecnica'
    });
  }
  return grants;
}

function isLevelUpStepComplete(g, c) {
  if (!g) return true;
  if (g.kind === 'summary' || g.kind === 'milestone') return true;
  if (g.kind === 'attrUp') return (parseInt(g.remaining ?? 0, 10) || 0) <= 0;
  if (g.kind === 'derivadoCap') return (parseInt(g.remaining ?? 1, 10) || 0) <= 0;
  if (g.kind === 'expertSkill') {
    if (g.claimed) return true;
    const elig = SKILLS_DEF.filter(s => !s.noEspec && c?.skills?.[s.name] === 'maestria');
    return elig.length === 0;
  }
  if (['specOrTalent', 'aptitude', 'techSkill', 'skillGrant', 'newNucleus', 'bumpNuclei', 'dadiva', 'anatomy'].includes(g.kind)) {
    return !!g.claimed;
  }
  return true;
}

function stepCharLevel(delta) {
  const c = currentChar();
  if (!c || !delta) return;
  const hasMulti = Array.isArray(c.multiclass) && c.multiclass.length > 0;
  if (!hasMulti) {
    const target = clamp((parseInt(c.level, 10) || 1) + delta, 1, 20);
    if (target === (parseInt(c.level, 10) || 1)) return;
    setTotalOrPrimaryLevel(target);
    return;
  }
  const specs = [{ name: c.spec, lv: parseInt(c.primarySpecLevel || 1, 10) }, ...c.multiclass.map(m => ({ name: m.spec, lv: parseInt(m.level || 1, 10) }))];
  openOverlay(`
    <div class="overlay-view" style="max-width:460px; margin:0 auto;">
      <div class="overlay-header">
        <h2>${delta > 0 ? '+1 Nível (Multiclasse)' : '−1 Nível (Multiclasse)'}</h2>
        <button class="small" onclick="closeOverlay()">Cancelar ✕</button>
      </div>
      <div class="overlay-body">
        <p class="small-text" style="margin-top:0;">Escolha em qual especialização aplicar <b>${delta > 0 ? '+1' : '-1'} nível</b>:</p>
        <div class="lu-choice-list">
          ${specs.map(s => `<button class="lu-option-card" onclick="closeOverlay(); adjustSpecLevel('${escAttr(s.name)}', ${delta});"><b>${esc(s.name)}</b> <span class="pill cyan">Nív. ${s.lv} → ${Math.max(1, s.lv + delta)}</span></button>`).join('')}
        </div>
      </div>
    </div>
  `);
}

function openLevelUpWizard(grants, opts = {}) {
  if (!Array.isArray(grants) || !grants.length) return;
  luState = {
    open: true,
    grants: grants.map(g => ({ ...g, claimed: !!g.claimed, claimedCount: g.claimedCount || 0, pickedNames: Array.isArray(g.pickedNames) ? [...g.pickedNames] : [] })),
    idx: 0,
    opts: opts || {},
    singleClaimMode: !!opts.singleClaimMode,
    pausedForCatalog: null,
    pausedForNucleus: false
  };
  renderLevelUpWizard();
}

function _removePendingById(c, id) {
  if (!c || !Array.isArray(c.pendingLevelClaims)) return;
  c.pendingLevelClaims = c.pendingLevelClaims.filter(x => x && x.id !== id);
}

function recordLevelUpCatalogPick(c, itemName, catType) {
  if (luState.open && luState.pausedForCatalog) {
    const g = luState.grants[luState.idx];
    const p = luState.pausedForCatalog;
    if (!g || !p || g.id !== p.claimId) return;
    p.picked = (p.picked || 0) + 1;
    p.pickedNames = Array.isArray(p.pickedNames) ? p.pickedNames : [];
    if (itemName) p.pickedNames.push(itemName);
    g.claimedCount = p.picked;
    g.pickedNames = [...p.pickedNames];
    if (g.claimedCount >= (p.needed || g.count || 1)) {
      g.claimed = true;
      _removePendingById(c, g.id);
    }
    updateLuCatalogBanner();
  } else if (c && Array.isArray(c.pendingLevelClaims) && c.pendingLevelClaims.length && catType) {
    const kindMap = {
      talents: 'specOrTalent',
      specAbilities: 'specOrTalent',
      aptitudes: 'aptitude',
      techSkills: 'techSkill',
      dadivas: 'dadiva',
      anatomies: 'anatomy'
    };
    const matchKind = kindMap[catType];
    if (!matchKind) return;
    const cl = c.pendingLevelClaims.find(x => x && x.kind === matchKind);
    if (!cl) return;
    cl.claimedCount = (parseInt(cl.claimedCount || 0, 10) || 0) + 1;
    cl.pickedNames = Array.isArray(cl.pickedNames) ? cl.pickedNames : [];
    if (itemName) cl.pickedNames.push(itemName);
    if (cl.claimedCount >= (parseInt(cl.count || 1, 10) || 1)) {
      _removePendingById(c, cl.id);
    }
  }
}

function updateLuCatalogBanner() {
  const b = document.getElementById('luCatalogBanner');
  if (!b || !luState.open || !luState.pausedForCatalog) return;
  const p = luState.pausedForCatalog;
  const done = p.picked >= p.needed;
  b.className = `lu-cat-banner ${done ? 'done' : ''}`;
  b.innerHTML = `
    <div>
      <b>${done ? '✓ Recompensa reivindicada' : '⬆️ Reivindicando recompensa de nível'}</b>
      <span class="pill ${done ? 'green' : 'gold'}" style="margin-left:6px;">${p.picked} / ${p.needed}</span>
      ${p.pickedNames?.length ? `<span class="small-text" style="margin-left:6px;">(${esc(p.pickedNames.slice(-3).join(', '))})</span>` : ''}
    </div>
    <button class="small ${done ? 'primary' : ''}" onclick="luResumeFromCatalog(${done ? 'true' : 'false'})">${done ? '✓ Voltar e Avançar Evolução' : '← Voltar à Evolução'}</button>
  `;
  const hdrBtn = document.getElementById('catHeaderCloseBtn');
  if (hdrBtn) {
    hdrBtn.className = `small ${done ? 'primary' : ''}`;
    hdrBtn.textContent = done ? 'Concluir e Voltar ✓' : '← Voltar à Evolução';
    hdrBtn.onclick = () => luResumeFromCatalog(done);
  }
}

function luResumeFromCatalog(autoAdvance = false) {
  if (!luState.open) { closeOverlay(); return; }
  luState.pausedForCatalog = null;
  const c = currentChar();
  const g = luState.grants[luState.idx];
  if (autoAdvance && isLevelUpStepComplete(g, c)) {
    confirmLevelUpStep();
    return;
  }
  renderLevelUpWizard();
}

function luOpenCreateNucleus() {
  luState.pausedForNucleus = true;
  openCreateNucleusModal();
}

function luOpenSkillPicker() {
  const c = currentChar();
  const g = luState.grants[luState.idx];
  if (!c || !g || typeof openSkillPickerModal !== 'function') return;
  openSkillPickerModal({
    title: g.title,
    desc: g.desc,
    mode: g.mode || (g.kind === 'expertSkill' ? 'especialista' : 'maestria'),
    count: g.count || 1,
    allowDefer: false,
    onReturnCancel: () => renderLevelUpWizard(),
    onApply: (picked) => {
      g.claimed = true;
      g.claimedCount = picked.length;
      g.pickedNames = [...picked];
      _removePendingById(c, g.id);
      saveCharacters();
      showNoticeToast('Perícia(s) aplicada(s)!', picked.join(', '), 'success');
      confirmLevelUpStep();
    }
  });
}

function renderLevelUpWizard() {
  const c = currentChar();
  if (!c || !luState.open || luState.idx >= luState.grants.length) {
    if (c && Array.isArray(c.pendingLevelClaims)) {
      const doneIds = new Set(luState.grants.filter(x => x && x.claimed).map(x => x.id));
      c.pendingLevelClaims = c.pendingLevelClaims.filter(x => x && !doneIds.has(x.id));
    }
    const wasWizard = !!luState.opts?.isWizard;
    luState.open = false;
    luState.pausedForCatalog = null;
    luState.pausedForNucleus = false;
    saveCharacters();
    closeOverlay();
    renderApp();
    if (wasWizard && typeof maybeShowTutorial === 'function') maybeShowTutorial('sheet_first_created');
    return;
  }
  const g = luState.grants[luState.idx];
  const calc = computeSheet(c, getSharedNucleusBonuses(c), getSharedPuppetContext(c));
  const complete = isLevelUpStepComplete(g, c);
  const dots = luState.grants.map((st, i) => `<span class="lu-step-dot ${i < luState.idx || st.claimed ? 'done' : i === luState.idx ? 'active' : ''}" title="${esc(st.title)}">${i + 1}</span>`).join('');

  const claimedBanner = g.claimed
    ? `<div class="pill green" style="margin-bottom:8px;">✓ Reivindicado${g.pickedNames?.length ? `: ${esc(g.pickedNames.join(', '))}` : ''}</div>`
    : (['specOrTalent', 'aptitude', 'techSkill', 'skillGrant', 'newNucleus', 'bumpNuclei', 'dadiva', 'anatomy'].includes(g.kind)
        ? `<div class="pill gold" style="margin-bottom:8px;">⏳ Escolha obrigatória pendente (${g.claimedCount || 0}/${g.count || 1})</div>` : '');

  let body = `<div class="muted" style="margin-bottom:10px;">${esc(g.desc)}</div>${claimedBanner}`;
  if (g.kind === 'attrUp') {
    body += `<div style="margin-bottom:8px;"><span class="pill ${g.remaining === 0 ? 'green' : 'gold'}">Pontos restantes nesta etapa: ${g.remaining} / ${g.points}</span> <span class="pill cyan">PV Máx: ${calc.pvMax}</span></div>
    <div class="grid-3" style="gap:8px;">
      ${ATTRS.map(a => {
        const at = calc.attrs[a.key];
        const effCap = Math.min(at.cap || 20, at.hardMaxCap || 99);
        return `<div class="pb-card">
          <div class="small-text" style="font-weight:800;">${a.name.toUpperCase()}</div>
          <div class="num" style="font-size:1.25rem; font-weight:900;">${at.total} <span style="color:var(--text-cyan); font-size:0.9rem;">(${fmtSign(at.mod)})</span></div>
          <div class="small-text">Lim. ${effCap}</div>
          <div class="pb-stepper">
            <button class="small" ${(c.levelAttrUps?.[a.key] || 0) <= 0 ? 'disabled' : ''} onclick="luStepAttr('${a.key}', -1)">-</button>
            <span class="pill">Nív +${c.levelAttrUps?.[a.key] || 0}</span>
            <button class="small gold" ${g.remaining <= 0 || at.total >= effCap ? 'disabled' : ''} onclick="luStepAttr('${a.key}', 1)">+</button>
          </div>
        </div>`;
      }).join('')}
    </div>`;
  } else if (g.kind === 'derivadoCap') {
    body += `<div style="margin-bottom:6px;"><span class="pill ${g.remaining === 0 ? 'green' : 'gold'}">Restantes: ${g.remaining} / ${g.points}</span></div><div style="display:flex; flex-wrap:wrap; gap:6px;">
      ${ATTRS.map(a => `<button class="small cyan" ${g.remaining <= 0 ? 'disabled' : ''} onclick="luPickDerivadoCap('${a.key}')">+2 Limite ${a.short}</button>`).join('')}
    </div>`;
  } else if (g.kind === 'expertSkill') {
    const elig = SKILLS_DEF.filter(s => !s.noEspec && c.skills?.[s.name] === 'maestria');
    body += elig.length ? `<div style="display:flex; flex-wrap:wrap; gap:6px;">${elig.map(s => `<button class="small gold" onclick="luPromoteExpertSkill('${escAttr(s.name)}')">★ ${esc(s.name)}</button>`).join('')}</div>`
      : `<div class="small-text">Nenhuma perícia elegível com Maestria ainda. Promova uma na aba Perícias quando desejar!</div>`;
  } else if (g.kind === 'skillGrant') {
    body += `<div class="btn-pair" style="flex-wrap:wrap;">
      <button class="primary" onclick="luOpenSkillPicker()">🎯 Escolher ${g.count || 1} Perícia(s)</button>
      <button class="small" onclick="luGoTabAndDefer('pericias')">Abrir aba Perícias</button>
    </div>`;
  } else if (g.kind === 'specOrTalent') {
    body += `<div class="btn-pair" style="flex-wrap:wrap;">
      <button class="primary" onclick="luOpenCatalogForStep('specAbilities')">📖 Escolher Hab. de Especialização</button>
      <button class="cyan" onclick="luOpenCatalogForStep('talents')">📖 Escolher Talento</button>
      <button class="small" onclick="luGoTabAndDefer('${esc(g.targetTab)}')">Abrir aba Habilidades</button>
    </div>`;
  } else if (g.kind === 'aptitude') {
    body += `<div class="btn-pair" style="flex-wrap:wrap;">
      <button class="cyan" onclick="luOpenCatalogForStep('aptitudes')">📖 Escolher Aptidão</button>
      <button class="small" onclick="luGoTabAndDefer('aptidoes')">Abrir aba Aptidões</button>
    </div>`;
  } else if (g.kind === 'techSkill') {
    body += `<div class="btn-pair" style="flex-wrap:wrap;">
      <button class="cyan" onclick="luOpenCatalogForStep('techSkills')">📖 Escolher Hab. de Técnica</button>
      <button class="small" onclick="luGoTabAndDefer('tecnica')">Abrir aba Técnica</button>
    </div>`;
  } else if (g.kind === 'dadiva') {
    body += `<div class="btn-pair" style="flex-wrap:wrap;">
      <button class="gold" onclick="luOpenCatalogForStep('dadivas')">📖 Escolher Dádiva do Céu</button>
      <button class="small" onclick="luGoTabAndDefer('habilidades')">Abrir aba Habilidades</button>
    </div>`;
  } else if (g.kind === 'anatomy') {
    body += `<div class="btn-pair" style="flex-wrap:wrap;">
      <button class="gold" onclick="luOpenCatalogForStep('anatomies')">📖 Escolher Anatomia Amaldiçoada</button>
      <button class="small" onclick="luGoTabAndDefer('habilidades')">Abrir aba Habilidades</button>
    </div>`;
  } else if (g.kind === 'newNucleus') {
    body += `<button class="gold" onclick="luOpenCreateNucleus()">🔗 Criar Novo Núcleo Agora</button>`;
  } else if (g.kind === 'bumpNuclei') {
    body += `<button class="cyan" onclick="luLevelUpSecondaryNuclei(${g.delta || 1})">Subir todos os núcleos secundários em +${g.delta || 1}</button>`;
  } else if (g.kind === 'milestone') {
    body += `<button class="small cyan" onclick="luGoTabAndDefer('${esc(g.targetTab)}')">Ir para aba ${esc(g.targetTab)}</button>`;
  }

  openOverlay(`
    <div class="overlay-view" style="max-width:720px; margin:0 auto;">
      <div class="overlay-header">
        <h2>⬆️ ${esc(g.title)}</h2>
        <button class="small" onclick="deferAllLevelUpSteps()">⏳ Deixar Tudo Pendente</button>
      </div>
      <div class="overlay-body">
        ${luState.grants.length > 1 ? `<div class="lu-step-bar">${dots}</div>` : ''}
        ${body}
        <div class="overlay-footer">
          <button onclick="dismissLevelUpStep()" title="Pular definitivamente sem pegar esta recompensa">Pular (dispensar)</button>
          <button class="gold" onclick="deferLevelUpStep()">⏳ Pegar depois</button>
          <button class="primary" ${complete ? '' : 'disabled'} onclick="confirmLevelUpStep()" title="${complete ? 'Avançar' : 'Reivindique esta recompensa primeiro, ou clique em Pegar depois / Pular'}">${luState.idx + 1 >= luState.grants.length ? 'Concluir ✓' : 'Próximo →'}</button>
        </div>
      </div>
    </div>
  `);
}

function luStepAttr(key, delta) {
  const c = currentChar();
  const g = luState.grants[luState.idx];
  if (!c || !g || g.kind !== 'attrUp') return;
  if (delta > 0 && g.remaining <= 0) return;
  if (delta < 0 && (c.levelAttrUps?.[key] || 0) <= 0) return;
  if (delta > 0) {
    const calcNow = computeSheetFull(c);
    const atNow = calcNow?.attrs?.[key];
    const effCap = Math.min(atNow?.cap || 20, atNow?.hardMaxCap || 99);
    if (atNow && atNow.total >= effCap) {
      showNoticeToast('Limite do atributo atingido', `${atNow.name} já está no limite natural (${effCap}).`, 'info');
      return;
    }
  }
  mutateCharWithResourceSync(c, () => {
    c.levelAttrUps[key] = Math.max(0, (parseInt(c.levelAttrUps[key] || 0, 10) || 0) + delta);
  }, true);
  g.remaining -= delta;
  if (g.remaining <= 0) { g.claimed = true; _removePendingById(c, g.id); }
  else g.claimed = false;
  saveCharacters();
  renderLevelUpWizard();
}
function luPickDerivadoCap(key) {
  const c = currentChar();
  const g = luState.grants[luState.idx];
  if (!c || !g || g.remaining <= 0) return;
  c.originChoices.derivadoCapUps = Array.isArray(c.originChoices.derivadoCapUps) ? c.originChoices.derivadoCapUps : [];
  c.originChoices.derivadoCapUps.push(key);
  g.remaining = Math.max(0, (g.remaining || 1) - 1);
  if (g.remaining <= 0) { g.claimed = true; _removePendingById(c, g.id); }
  saveCharacters();
  showNoticeToast('Limite elevado!', `${key.toUpperCase()} agora tem +2 no limite natural.`, 'success');
  if (g.remaining <= 0) confirmLevelUpStep();
  else renderLevelUpWizard();
}
function luPromoteExpertSkill(skName) {
  const c = currentChar();
  const g = luState.grants[luState.idx];
  c.skills[skName] = 'especialista';
  if (g) { g.claimed = true; g.pickedNames = [skName]; _removePendingById(c, g.id); }
  showNoticeToast('Especialista!', `${skName} promovida para Especialista.`, 'success');
  confirmLevelUpStep();
}
function luLevelUpSecondaryNuclei(delta) {
  const c = currentChar();
  const g = luState.grants[luState.idx];
  getLinkedNuclei(c).forEach(n => {
    if (n.id === c.id) return;
    const oldC = computeSheet(n, getSharedNucleusBonuses(n));
    n.level = clamp((parseInt(n.level, 10) || 1) + delta, 1, 20);
    const newC = computeSheet(n, getSharedNucleusBonuses(n));
    if (newC.pvMax > oldC.pvMax) n.pvCur += (newC.pvMax - oldC.pvMax);
    if (newC.peMax > oldC.peMax) n.peCur += (newC.peMax - oldC.peMax);
  });
  if (g) { g.claimed = true; _removePendingById(c, g.id); }
  saveCharacters();
  showNoticeToast('Núcleos atualizados!', `Núcleos secundários evoluídos em +${delta} nível(is).`, 'success');
  confirmLevelUpStep();
}
function luOpenCatalogForStep(catType) {
  const g = luState.grants[luState.idx];
  if (!g) return;
  luState.pausedForCatalog = {
    claimId: g.id,
    kind: g.kind,
    needed: g.count || 1,
    picked: g.claimedCount || 0,
    pickedNames: Array.isArray(g.pickedNames) ? [...g.pickedNames] : []
  };
  openCatalogModal(catType);
}
function luGoTabAndDefer(tab) {
  const c = currentChar();
  const g = luState.grants[luState.idx];
  if (c && g && g.kind !== 'summary' && !isLevelUpStepComplete(g, c)) {
    c.pendingLevelClaims = Array.isArray(c.pendingLevelClaims) ? c.pendingLevelClaims : [];
    if (!c.pendingLevelClaims.some(x => x && x.id === g.id)) {
      c.pendingLevelClaims.push(JSON.parse(JSON.stringify(g)));
    }
    saveCharacters();
  }
  luState.open = false;
  luState.pausedForCatalog = null;
  luState.pausedForNucleus = false;
  closeOverlay();
  if (tab) switchPage(tab === 'aptidoes' ? 'tecnica' : tab);
}
function confirmLevelUpStep() {
  const c = currentChar();
  const g = luState.grants[luState.idx];
  if (c && g && !isLevelUpStepComplete(g, c)) {
    showNoticeToast('Etapa pendente', 'Reivindique esta recompensa antes de avançar, ou clique em "Pegar depois" / "Pular".', 'info');
    return;
  }
  if (c && g) _removePendingById(c, g.id);
  luState.idx++;
  saveCharacters();
  renderLevelUpWizard();
}
function deferLevelUpStep() {
  const c = currentChar();
  const g = luState.grants[luState.idx];
  if (c && g && g.kind !== 'summary' && !g.claimed) {
    c.pendingLevelClaims = Array.isArray(c.pendingLevelClaims) ? c.pendingLevelClaims : [];
    if (!c.pendingLevelClaims.some(x => x && x.id === g.id)) {
      c.pendingLevelClaims.push(JSON.parse(JSON.stringify(g)));
    }
    saveCharacters();
  }
  luState.idx++;
  renderLevelUpWizard();
}
function dismissLevelUpStep() {
  const c = currentChar();
  const g = luState.grants[luState.idx];
  if (c && g) _removePendingById(c, g.id);
  luState.idx++;
  saveCharacters();
  renderLevelUpWizard();
}
function deferAllLevelUpSteps() {
  const c = currentChar();
  c.pendingLevelClaims = Array.isArray(c.pendingLevelClaims) ? c.pendingLevelClaims : [];
  let added = 0;
  for (let i = luState.idx; i < luState.grants.length; i++) {
    const g = luState.grants[i];
    if (g && g.kind !== 'summary' && !g.claimed && !c.pendingLevelClaims.some(x => x && x.id === g.id)) {
      c.pendingLevelClaims.push(JSON.parse(JSON.stringify(g)));
      added++;
    }
  }
  luState.open = false;
  luState.pausedForCatalog = null;
  luState.pausedForNucleus = false;
  saveCharacters();
  closeOverlay();
  renderApp();
  showNoticeToast('Pendências salvas', `${added} item(ns) salvos nos alertas dourados (🔔) das abas.`, 'info');
}
function openNextPendingClaim() {
  const c = currentChar();
  const list = c?.pendingLevelClaims || [];
  if (!list.length) return;
  openLevelUpWizard(list, { singleClaimMode: false });
}
function claimPendingById(id) {
  const c = currentChar();
  const cl = (c?.pendingLevelClaims || []).find(x => x && x.id === id);
  if (!cl) return;
  if (cl.kind === 'initialSkills' || cl.kind === 'skillGrant') {
    openSkillPickerModal({
      title: cl.title || 'Escolher Perícias',
      desc: cl.desc || 'Selecione as perícias concedidas.',
      mode: cl.mode || 'maestria',
      count: cl.count || 1,
      excludeSkills: cl.excludeSkills || [],
      allowedSkills: cl.allowedSkills || null,
      allowDefer: false,
      pendingId: cl.id,
      onApply: (picked) => {
        _removePendingById(c, cl.id);
        saveCharacters();
        renderApp();
        showNoticeToast('Perícias aplicadas!', picked.join(', '), 'success');
      }
    });
    return;
  }
  openLevelUpWizard([cl], { singleClaimMode: true });
}
function dismissPendingById(id) {
  const c = currentChar();
  if (!c) return;
  _removePendingById(c, id);
  saveCharacters();
  renderApp();
}

let __appBooted = false;
async function __bootApp() {
  if (__appBooted) return;
  __appBooted = true;
  try {
    if (window.__CATALOG_READY__) await window.__CATALOG_READY__;
    loadCharacters();
    initTutorialState();
    syncThemeButtons();
    renderApp({ preserveScroll: false });
    if (characters.length === 0) maybeShowTutorial('home_welcome');
  } catch (err) {
    console.error('Erro ao inicializar ficha:', err);
    try {
      viewMode = 'home';
      renderHomeView();
      syncViewVisibility();
      syncThemeButtons();
      showNoticeToast('Erro ao carregar ficha salva', 'Mostrando a tela inicial. Você ainda pode criar ou importar uma ficha JSON.', 'error');
    } catch {}
  }
}
if (typeof document !== 'undefined' && document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', __bootApp);
} else {
  __bootApp();
}
