// Motor de Regras 100% Automático — Feiticeiros & Maldições (Livro Básico v2.0)

const ATTRS = [
  { key: 'for', name: 'Força', short: 'FOR' },
  { key: 'des', name: 'Destreza', short: 'DES' },
  { key: 'con', name: 'Constituição', short: 'CON' },
  { key: 'int', name: 'Inteligência', short: 'INT' },
  { key: 'sab', name: 'Sabedoria', short: 'SAB' },
  { key: 'car', name: 'Carisma', short: 'CAR' }
];

const SKILLS_DEF = [
  { name: 'Atletismo', attr: 'for', col: 1 },
  { name: 'Luta', attr: 'des', attrLabel: 'FOR/DES', col: 1, noEspec: true },
  { name: 'Acrobacia', attr: 'des', col: 1 },
  { name: 'Furtividade', attr: 'des', col: 1 },
  { name: 'Pontaria', attr: 'des', col: 1, noEspec: true },
  { name: 'Prestidigitação', attr: 'des', col: 1 },
  { name: 'Reflexos', attr: 'des', col: 1, isTR: true },
  { name: 'Fortitude', attr: 'con', col: 1, isTR: true },
  { name: 'Integridade', attr: 'con', col: 1 },
  { name: 'Intuição', attr: 'sab', col: 1 },
  { name: 'Medicina', attr: 'sab', col: 1 },
  { name: 'Percepção', attr: 'sab', col: 1 },
  { name: 'Ocultismo', attr: 'sab', col: 1 },
  { name: 'Vontade', attr: 'sab', col: 1, isTR: true },
  { name: 'Astúcia', attr: 'int', col: 2, isTR: true },
  { name: 'Feitiçaria', attr: 'int', col: 2 },
  { name: 'Investigação', attr: 'int', col: 2 },
  { name: 'História', attr: 'int', col: 2 },
  { name: 'Ofício (Maldições)', attr: 'int', col: 2 },
  { name: 'Ofício (Ferreiro)', attr: 'int', col: 2, editableName: true, slotKey: 'oficio2' },
  { name: 'Ofício (Canalizador)', attr: 'int', col: 2, editableName: true, slotKey: 'oficio3' },
  { name: 'Ofício (Livre)', attr: 'int', col: 2, editableName: true, slotKey: 'oficio4' },
  { name: 'Religião', attr: 'int', col: 2 },
  { name: 'Tecnologia', attr: 'int', col: 2 },
  { name: 'Persuasão', attr: 'car', col: 2 },
  { name: 'Enganação', attr: 'car', col: 2 },
  { name: 'Intimidação', attr: 'car', col: 2 },
  { name: 'Performance', attr: 'car', col: 2 }
];

const XP_TABLE = [
  0, 1000, 3000, 6000, 10000, 15000, 21000, 28000, 36000, 45000,
  55000, 66000, 78000, 91000, 105000, 120000, 136000, 153000, 171000, 190000
];

const SPECS = {
  'Lutador': {
    pvBase: 12, pvLv: 6, hitDie: 'd10', peLv: 4, isVigor: false, addTechAttrToPE: false,
    cdAttrs: ['for', 'des'],
    fixedSkills: ['Fortitude', 'Luta', 'Reflexos'],
    skillChoicesHint: 'Atletismo ou Acrobacia + 2 quaisquer',
    equipMaestrias: 'Armas Marciais e Escudo Leve. 1 Kit de ferramentas.',
    maxTechFormula: 'halfOrAttrMaestria',
    multiclassReq: { attrs: ['des', 'con'], min: 16, text: 'Destreza ou Constituição 16' },
    baseAbilities: [
      { minLv: 1, name: 'Mestre da Luta', desc: 'Ação bônus para ataque desarmado ao atacar com desarmado/marcial. Dano desarmado: 1d6 (1d8 nív 5, 1d10 nív 9, 2d6 nív 13, 2d8 nív 17). Usa FOR ou DES.' },
      { minLv: 1, name: 'Empolgação', desc: 'Inicia combate no Nível 1 de Empolgação (sobe ao acertar ataques até Nível 5; Dados: 1d4, 1d6, 2d4, 2d6). Aprende 2 manobras (+1 nos nív 6, 12, 18).' },
      { minLv: 2, name: 'Reflexo Evasivo', desc: 'RD a todo dano (exceto alma) igual a metade do seu nível de Lutador.' },
      { minLv: 5, name: 'Gosto pela Luta', desc: '+1 em Fortitude, Luta e rolagens de dano (+2 nív 9, +3 nív 13, +4 nív 17).' },
      { minLv: 20, name: 'Lutador Superior', desc: '1 ataque desarmado adicional/rodada como ação livre. Inicia combate com Empolgação 2.' }
    ]
  },
  'Especialista em Combate': {
    pvBase: 12, pvLv: 6, hitDie: 'd10', peLv: 4, isVigor: false, addTechAttrToPE: false,
    cdAttrs: ['for', 'des', 'sab'],
    fixedSkills: ['Luta', 'Pontaria', 'Fortitude'],
    skillChoicesHint: 'Atletismo ou Acrobacia + 3 quaisquer',
    equipMaestrias: 'Todas as armas e escudos. 2 Kits de ferramentas.',
    maxTechFormula: 'halfOrAttrMaestria',
    multiclassReq: { attrs: ['for', 'des'], min: 16, text: 'Força ou Destreza 16' },
    baseAbilities: [
      { minLv: 1, name: 'Repertório do Especialista', desc: 'Estilo de combate no nív 1 (+1 no nív 6 e nív 12). Escala nos níveis 4, 8, 12 e 16.' },
      { minLv: 1, name: 'Arte do Combate', desc: 'Pontos de Preparo = Nível de Esp. Combate + Maestria. Permite Arremesso Ágil, Distração Letal, Execução Silenciosa, Golpe Descendente e Investida Imediata.' },
      { minLv: 4, name: 'Golpe Especial', desc: 'Monta ataques especiais com propriedades personalizadas pagando PE (mínimo 1 PE).' },
      { minLv: 6, name: 'Renovação pelo Sangue', desc: 'Recupera 1 PE ao acertar crítico ou reduzir inimigo a 0 PV.' },
      { minLv: 20, name: 'Autossuficiente', desc: '3 PE temporários por Golpe Especial (6 uma vez/cena) +1 dado de dano adicional em todos ataques.' }
    ]
  },
  'Especialista em Técnica': {
    pvBase: 10, pvLv: 5, hitDie: 'd8', peLv: 6, isVigor: false, addTechAttrToPE: true,
    cdAttrs: ['int', 'sab'],
    fixedSkills: ['Astúcia', 'Feitiçaria', 'Ocultismo', 'Vontade'],
    skillChoicesHint: '3 quaisquer',
    equipMaestrias: 'Armas simples e armas a distância. 2 Kits de ferramentas.',
    maxTechFormula: 'intSabPlusLevel',
    multiclassReq: { attrs: ['int', 'sab'], min: 16, text: 'Inteligência ou Sabedoria 16' },
    baseAbilities: [
      { minLv: 1, name: 'Domínio dos Fundamentos', desc: 'Aprende 2 Mudanças de Fundamento (+1 nos níveis 6, 12, 18) para modificar alcance, alvos, CD, acerto ou velocidade das habilidades.' },
      { minLv: 1, name: 'Conjuração Aprimorada', desc: 'Soma bônus de dano em habilidades de técnica (Nív 1–2: Mod; Nív 3: 2×Mod; Nív 4: 2×Mod+Nív; Nív 5: 2×Mod+2×Nív).' },
      { minLv: 4, name: 'Adiantar a Evolução', desc: 'Desbloqueia habilidades Nível 2 no 4º, Nível 3 no 7º, Nível 4 no 11º e Nível 5 no 15º nível.' },
      { minLv: 10, name: 'Foco Amaldiçoado', desc: 'Escolha entre Destruição (+1/dado e +Maestria dano), Economia (-1 custo e +Maestria PE máx) ou Refino (+1 hab/aptidão e +Maestria em todas CDs).' },
      { minLv: 20, name: 'O Honrado', desc: 'Custo de habilidades de técnica Nív 1–3 reduzido pela metade; +5 na CD e +5 em rolagens de ataque de técnica e aptidões amaldiçoadas.' }
    ]
  },
  'Controlador': {
    pvBase: 10, pvLv: 5, hitDie: 'd8', peLv: 5, isVigor: false, addTechAttrToPE: true,
    cdAttrs: ['car', 'sab'],
    fixedSkills: ['Astúcia', 'Persuasão', 'Percepção', 'Vontade'],
    skillChoicesHint: '2 quaisquer',
    equipMaestrias: 'Armas Simples e Escudo Leve. 1 Kit de ferramentas.',
    maxTechFormula: 'sabCarPlusHalfLevel',
    multiclassReq: { attrs: ['car', 'sab'], min: 16, text: 'Carisma ou Sabedoria 16' },
    baseAbilities: [
      { minLv: 1, name: 'Treinamento em Controle', desc: 'Inicia com 2 invocações e mantém 2 ativas (+1 nos nív 6, 12, 18). Máximo = Maestria + Mod(SAB/CAR). Ganha nova invocação nos nív 3, 6, 9, 10, 12, 15, 18.' },
      { minLv: 4, name: 'Reserva para Invocação', desc: 'Reserva dedicada de PE para invocar/ativar suas invocações.' },
      { minLv: 8, name: 'Companhia Libertadora', desc: 'Com invocação a até 9m, ignora terreno difícil e não provoca ataques de oportunidade ao atravessar espaço de inimigos.' },
      { minLv: 10, name: 'Apogeu', desc: 'Escolha entre Controle Concentrado, Controle Disperso ou Controle Sintonizado.' },
      { minLv: 20, name: 'Ápice do Controle', desc: '+3 máximo de ações/características para invocações; invoca/ativa como ação livre; invocações inimigas têm desvantagem ofensiva contra você.' }
    ]
  },
  'Suporte': {
    pvBase: 10, pvLv: 5, hitDie: 'd8', peLv: 5, isVigor: false, addTechAttrToPE: true,
    cdAttrs: ['car', 'sab'],
    fixedSkills: ['Astúcia', 'Medicina', 'Prestidigitação', 'Vontade'],
    skillChoicesHint: '3 quaisquer',
    equipMaestrias: 'Armas Simples e Escudos. 2 Kits de ferramentas.',
    maxTechFormula: 'sabCarPlusHalfLevel',
    multiclassReq: { attrs: ['car', 'sab'], min: 16, text: 'Carisma ou Sabedoria 16' },
    baseAbilities: [
      { minLv: 1, name: 'Suporte em Combate', desc: 'Apoiar como ação bônus. Cura com toque como ação bônus (2d6+Mod; 2d12 nív 4; 3d12 nív 8; 6d8 nív 12; 6d10 nív 16). Recebe Energia Reversa no nív 2.' },
      { minLv: 3, name: 'Presença Inspiradora', desc: '2 PE para inspirar aliados em 9m (+1 em perícias; aumenta nos nív 5, 9, 13, 17).' },
      { minLv: 5, name: 'Versatilidade', desc: 'Gasta 1 PE para somar Maestria em perícia não treinada.' },
      { minLv: 10, name: 'Medicina Infalível', desc: 'Maximiza dados de cura (⌊Nív/2⌋ + Maestria usos/descanso) e soma Maestria em toda cura.' },
      { minLv: 20, name: 'Mestre Curandeiro', desc: 'Dobra usos de Suporte em Combate e soma dobro do modificador na cura.' }
    ]
  },
  'Restringido': {
    pvBase: 16, pvLv: 7, hitDie: 'd12', peLv: 4, isVigor: true, addTechAttrToPE: false,
    cdAttrs: ['for', 'des', 'con', 'int', 'sab', 'car'],
    fixedSkills: ['Fortitude', 'Luta', 'Pontaria', 'Reflexos'],
    skillChoicesHint: '4 quaisquer (exceto Feitiçaria)',
    equipMaestrias: 'Todas as armas e escudos. 1 Kit de ferramentas.',
    maxTechFormula: 'none',
    multiclassReq: { restricted: true, text: 'Restringidos normalmente não fazem Multiclasse (p. 53) — livre p/ personalizar' },
    baseAbilities: [
      { minLv: 1, name: 'Restrito pelos Céus', desc: 'Soma FOR ou CON na CA (limitado ao nível). Começa com Ferramenta Amaldiçoada 4º grau + óculos/lente. Pontos de Vigor = 4 × Nível. Estilo Marcial.' },
      { minLv: 2, name: 'Ataque Furtivo', desc: '1d8 dano extra (2d8 nív 3, 3d8 nív 6, 4d8 nív 9, 5d8 nív 12, 6d8 nív 15) em ataques surpresa ou com aliado adjacente.' },
      { minLv: 3, name: 'Esquiva Sobre-humana', desc: '+1 CA e Reflexos (+2 nív 9, +3 nív 16). No nív 10, Especialista em Reflexos.' },
      { minLv: 4, name: 'Dádivas do Céu', desc: 'Recebe uma Dádiva do Céu nos níveis 4, 8, 12, 16 e 20.' },
      { minLv: 10, name: 'Restrição Definitiva', desc: 'Energia zero absoluto: vantagem em Furtividade contra usuários de energia.' },
      { minLv: 20, name: 'Libertação do Destino', desc: 'Resistência a dano físico + 1 tipo, +5 acerto e +⌊Nív/2⌋ no dano.' }
    ]
  }
};

const COMBAT_STYLES_DEF = [
  { name: 'Estilo Defensivo', desc: '+2 CA (+1 nos níveis 4, 8, 12 e 16 de personagem).', badge: (sc) => `+${2 + sc} CA` },
  { name: 'Estilo do Arremessador', desc: 'Saque livre + +2 dano arremesso (+1 nos níveis 4, 8, 12 e 16 de personagem).', badge: (sc) => `+${2 + sc} dano arremesso` },
  { name: 'Estilo do Duelista', desc: '1 arma de 1M e outra mão livre: +2 acerto e dano (+1 nos níveis 4, 8, 12 e 16 de personagem).', badge: (sc) => `+${2 + sc} acerto/dano (1M)` },
  { name: 'Estilo do Interceptador', desc: 'Reação reduz dano em aliado por 1d10+Mod (+1 dado nos níveis 4, 8, 12 e 16 de personagem).', badge: (sc) => `${1 + sc}d10+Mod red.` },
  { name: 'Estilo do Protetor', desc: 'Reação impõe desvantagem contra aliado a 1,5m ou dá vantagem em TR.', badge: () => `Reação protetora` },
  { name: 'Estilo Distante', desc: '+2 acerto e dano com armas a distância (+1 nos níveis 4, 8, 12 e 16 de personagem).', badge: (sc) => `+${2 + sc} acerto/dano dist.` },
  { name: 'Estilo Duplo', desc: 'Soma atributo na 2ª arma + +1 CA (+1 nos níveis 4, 8, 12 e 16 de personagem).', badge: (sc) => `+${1 + sc} CA (2 armas)` },
  { name: 'Estilo Massivo', desc: 'Rerola 1 ou 2 nos dados 2M/Pesada + +1 dano (+1 nos níveis 4, 8, 12 e 16 de personagem).', badge: (sc) => `+${1 + sc} dano (2M/Pesada)` }
];

const FUNDAMENTOS_DEF = [
  { name: 'Técnica Cruel', cost: '1 PE', desc: 'Aumenta a CD da habilidade de técnica em +2 (ou impõe desvantagem no TR por custo maior).' },
  { name: 'Técnica Cuidadosa', cost: '1 PE', desc: 'Protege aliados em área (quantidade igual ao mod de INT/SAB).' },
  { name: 'Técnica Distante', cost: '2 PE', desc: 'Dobra o alcance de habilidade à distância ou estende alcance corpo-a-corpo.' },
  { name: 'Técnica Duplicada', cost: '1/2/4/6/10 PE', desc: '1×/rodada, adiciona um 2º alvo à habilidade de alvo único (custo pelo nível 0–5).' },
  { name: 'Técnica Potente', cost: '3 PE', desc: 'Rerola quantidade de dados de dano igual ao mod de INT/SAB.' },
  { name: 'Técnica Precisa', cost: '1/2 PE', desc: '+2 (1 PE) ou vantagem/acerto maior (2 PE) no ataque de técnica.' },
  { name: 'Técnica Rápida', cost: '1/3/5/8/12 PE', desc: '1×/rodada (Ref. Nív 6), transforma habilidade de ação comum em ação bônus.' }
];

const ORIGINS = {
  'Inato': {
    summary: '+2 em um atributo e +1 em outro. Talento Natural (1 talento no 1º nível + 1 bônus a partir do 4º). Marca Registrada (1 habilidade de técnica extra com custo -1 PE, sem contar no máximo).',
    attrMode: 'pick2and1',
    features: ['Bônus em Atributo (+2/+1)', 'Talento Natural', 'Marca Registrada (-1 PE em 1 hab.)']
  },
  'Herdado': {
    summary: 'Recebe Bônus de Atributo, Maestrias e Herança do Clã escolhido (Gojo, Inumaki, Kamo ou Zenin).',
    attrMode: 'clan',
    features: ['Herança de Clã']
  },
  'Derivado': {
    summary: '+2 em um atributo e +1 em outro. Energia Antinatural (1 Aptidão de Aura + ação bônus 1x/dia recupera 2×Maestria PE). Desenvolvimento Inesperado (a cada 4 níveis, +2 no limite natural de 1 atributo).',
    attrMode: 'pick2and1',
    features: ['Energia Antinatural', 'Desenvolvimento Inesperado']
  },
  'Restringido': {
    summary: '+1 em FOR, DES e CON + 2 pontos para distribuir entre atributos físicos. Restrição Celeste (+3m movimento, sem PE/técnica, acesso à especialização Restringido).',
    attrMode: 'restringido',
    features: ['Restrição Celeste (+3m Movimento)']
  },
  'Feto Amaldiçoado Híbrido': {
    summary: '+2 em um atributo e +1 em outro. Herança Maldita (cura por energia reversa pela metade; usa PE no lugar). Físico Amaldiçoado (1 Característica de Anatomia +1 a cada 5 níveis). Vigor Maldito.',
    attrMode: 'pick2and1',
    features: ['Herança Maldita', 'Físico Amaldiçoado', 'Vigor Maldito']
  },
  'Sem Técnica': {
    summary: '4 pontos para distribuir (máx +3 no mesmo atributo). Estudos Dedicados (+2 maestrias). Empenho Implacável (bônus nos níveis 1, 3, 6, 10, 13, 15, 17, 19) + Novo Estilo da Sombra.',
    attrMode: 'pick4',
    features: ['Estudos Dedicados', 'Empenho Implacável', 'Novo Estilo da Sombra']
  },
  'Corpo Amaldiçoado Mutante': {
    summary: '2 pontos para distribuir entre atributos. Forma de Vida Sintética (imune a veneno/envenenado). Mutação Abrupta (núcleos adicionais nos níveis 6, 12, 18).',
    attrMode: 'pick2',
    features: ['Forma de Vida Sintética', 'Mutação Abrupta']
  },
  'Fantoche Definitivo': {
    summary: '+3 pontos para distribuir entre atributos. Ligado ao Mestre (visão, PE e aptidões compartilhadas — não recebe aptidões próprias). Fantoche Amaldiçoado (imune a Veneno, Envenenado e Dano na Alma; sem efeitos de refeições/Medicina). Modificações de Combate.',
    attrMode: 'pick3',
    features: ['Bônus em Atributo (+3)', 'Ligado ao Mestre', 'Fantoche Amaldiçoado', 'Modificações de Combate']
  }
};

const CLANS = {
  'Clã Gojo': {
    desc: '+2 INT ou SAB e +1 no outro. Maestria em 2 (ou Esp. em 1) entre Feitiçaria, Percepção, Intuição. Potencial Lendário (+1 PE nos níveis pares, +1 hab. técnica nos nív 1, 5, 10, 15, 20).',
    attrPair: ['int', 'sab'],
    skills: ['Feitiçaria', 'Percepção', 'Intuição'],
    techniques: ['Seis Olhos', 'Ilimitado']
  },
  'Clã Inumaki': {
    desc: '+2 INT ou CAR e +1 no outro. Maestria em 2 (ou Esp. em 1) entre Feitiçaria, Percepção, Intuição. Olhos de Cobra e Presas (comando bônus para aliado + vantagem em 1 perícia de CAR).',
    attrPair: ['int', 'car'],
    skills: ['Feitiçaria', 'Percepção', 'Intuição'],
    techniques: ['Fala Amaldiçoada']
  },
  'Clã Kamo': {
    desc: '+2 CON ou SAB e +1 no outro. Maestria em 2 (ou Esp. em 1) entre Atletismo, Integridade, Medicina. Valor do Sangue (+1 PV/nível; +2 PV/nível a partir do nív 10).',
    attrPair: ['con', 'sab'],
    skills: ['Atletismo', 'Integridade', 'Medicina'],
    techniques: ['Manipulação Sanguínea']
  },
  'Clã Zenin': {
    desc: '+2 em um atributo e +1 em outro. Maestria em 2 quaisquer (ou Esp. em 1). Foco no Poder (habilidade focada nos níveis 1, 5, 10, 15, 20).',
    attrPair: null,
    skills: null,
    techniques: ['Dez Sombras', 'Projeção']
  }
};

const UNIFORM_MODS = [
  { id: 'comum', name: 'Uniforme Comum', ca: 0, penalty: 0, cost: 0, desc: 'Uniforme padrão de feiticeiro (CA 10 + DES).' },
  { id: 'leve', name: 'Revestimento Leve', ca: 2, penalty: 0, cost: 1, desc: 'Reforço defensivo leve (+2 CA).' },
  { id: 'medio', name: 'Revestimento Médio', ca: 4, penalty: -2, cost: 2, desc: 'Placas e camadas adicionais (+4 CA, -2 em perícias de DES exceto Luta/Pontaria).' },
  { id: 'robusto', name: 'Revestimento Robusto', ca: 6, penalty: -4, cost: 3, desc: 'Blindagem pesada (+6 CA, -4 em perícias de DES exceto Luta/Pontaria).' },
  { id: 'sob_medida', name: 'Sob Medida', ca: 1, penalty: 0, cost: 2, desc: '+1 CA e +2 em Acrobacia, Furtividade e Reflexos.' }
];

const SHIELDS = [
  { id: 'nenhum', name: 'Sem Escudo', ca: 0, penalty: 0, cost: 0, dmg: '-', reqFor: 0, desc: 'Nenhum escudo equipado.' },
  { id: 'leve', name: 'Escudo Leve (1d4)', ca: 1, penalty: 0, cost: 1, dmg: '1d4', reqFor: 0, desc: '+1 CA enquanto empunhado.' },
  { id: 'pesado', name: 'Escudo Pesado (1d6)', ca: 2, penalty: -1, cost: 1, dmg: '1d6', reqFor: 0, desc: '+2 CA, penalidade -1.' },
  { id: 'colossal', name: 'Escudo Colossal (1d10)', ca: 4, penalty: -2, cost: 3, dmg: '1d10', reqFor: 18, desc: '+4 CA, penalidade -2. Requer Força 18.' },
  { id: 'pequeno', name: 'Escudo Pequeno (1d3)', ca: 1, penalty: 0, cost: 2, dmg: '1d3', reqFor: 0, desc: '+1 CA preso ao braço (mantém mão livre).' }
];

const UNIFORM_GRADES = [
  { id: 'comum', name: 'Comum', ca: 0, penaltyReduce: 0, desc: 'Uniforme padrão sem grau de ferramenta amaldiçoada.' },
  { id: 'g4_ca', name: '4º Grau (+2 CA)', ca: 2, penaltyReduce: 0, desc: 'Ferramenta Amaldiçoada 4º Grau: +2 CA (LB p. 173).' },
  { id: 'g4_pen', name: '4º Grau (-1 Pen)', ca: 0, penaltyReduce: 1, desc: 'Ferramenta Amaldiçoada 4º Grau: reduz penalidade em 1 (LB p. 173).' },
  { id: 'g3_ca', name: '3º Grau (+2 CA)', ca: 2, penaltyReduce: 0, desc: 'Ferramenta Amaldiçoada 3º Grau: +2 CA (base) + 1 propriedade (LB p. 173).' },
  { id: 'g3_pen', name: '3º Grau (-1 Pen)', ca: 0, penaltyReduce: 1, desc: 'Ferramenta Amaldiçoada 3º Grau: -1 penalidade (base) + 1 propriedade (LB p. 173).' },
  { id: 'g2_ca', name: '2º Grau (+2 CA)', ca: 2, penaltyReduce: 0, desc: 'Ferramenta Amaldiçoada 2º Grau: +2 CA (base) + 2 propriedades (LB p. 173).' },
  { id: 'g1_ca', name: '1º Grau (+2 CA)', ca: 2, penaltyReduce: 0, desc: 'Ferramenta Amaldiçoada 1º Grau: +2 CA (base) + 3 propriedades (LB p. 173).' },
  { id: 'especial', name: 'Grau Especial (+2 CA)', ca: 2, penaltyReduce: 0, desc: 'Ferramenta Amaldiçoada Grau Especial: +2 CA (base) + 3 propriedades + habilidade única (LB p. 173).' }
];

const WEAPON_GRADES = [
  { id: 'comum', name: 'Comum', hit: 0, dmg: 0, propsRef: 0, desc: 'Arma convencional sem grau de ferramenta amaldiçoada.' },
  { id: 'g4', name: '4º Grau (+1/+1)', hit: 1, dmg: 1, propsRef: 0, desc: '4º Grau: +1 no acerto e +1 no dano (LB p. 172/390).' },
  { id: 'g3', name: '3º Grau (+1/+1, 1 prop.)', hit: 1, dmg: 1, propsRef: 1, desc: '3º Grau (cumulativo): +1 acerto/+1 dano e 1 propriedade (LB p. 172).' },
  { id: 'g2', name: '2º Grau (+2/+2, 2 prop.)', hit: 2, dmg: 2, propsRef: 2, desc: '2º Grau (cumulativo): +2 acerto/+2 dano e 2 propriedades (LB p. 172).' },
  { id: 'g1', name: '1º Grau (+4/+4, 4 prop.)', hit: 4, dmg: 4, propsRef: 4, desc: '1º Grau (cumulativo): +4 acerto/+4 dano e 4 propriedades (LB p. 172).' },
  { id: 'especial', name: 'Grau Especial (+4/+4, única)', hit: 4, dmg: 4, propsRef: 4, unique: true, desc: 'Grau Especial (cumulativo): +4 acerto/+4 dano, 4 propriedades e habilidade única (LB p. 172–173).' }
];

const UNIFORM_PROPS = [
  { name: 'Ajustado', desc: 'Reduz a penalidade do uniforme em 1, caso possua (LB p. 177).' },
  { name: 'Blindado', desc: '+2 na Classe de Armadura concedida pelo uniforme (LB p. 177).' },
  { name: 'Revestido com Espinhos', desc: 'Atacante corpo-a-corpo recebe Xd6 + CON de dano perfurante (X = Bônus de Maestria) (LB p. 177).' },
  { name: 'Distorcivo', desc: 'Cargas = Maestria/dia. 1×/turno, ação livre teleporta até 4,5m sem ataque de oportunidade (LB p. 177).' },
  { name: 'Escaldante', desc: 'Inimigo agarrado sofre Xd8 de dano queimante no início de cada turno (X = Maestria) (LB p. 177).' },
  { name: 'Estimulante', desc: 'Cargas = Maestria/dia. Reação concede vantagem em um TR de Fortitude ou Reflexos (LB p. 177).' },
  { name: 'Furtivo', desc: 'Oculta o fluxo de energia e elimina barulho de passos. Concede vantagem em rolagens de Furtividade (LB p. 177).' },
  { name: 'Marcial', desc: 'Projetado perfeitamente para artes marciais. Concede +2 em rolagens de Atletismo e Acrobacia (LB p. 177).' },
  { name: 'Propulsor', desc: 'Ao imbuir o uniforme com energia amaldiçoada, o fluxo constante acelera o usuário. Aumenta o movimento em +3 metros (LB p. 177).' },
  { name: 'Repulsor', desc: 'Cargas = Maestria/dia. Reação anula ataque corpo-a-corpo e empurra o atacante em 3m (LB p. 178).' },
  { name: 'Resiliente', desc: 'Concede resistência a um tipo de dano à escolha, exceto dano na alma (LB p. 178).' },
  { name: 'Ricochete', desc: 'Cargas = Maestria/dia. Reação cancela um ataque à distância (LB p. 178).' }
];

const SHIELD_PROPS = [
  { name: 'Espinhoso', desc: 'Ataque com o escudo conta como 1 nível de dano acima (LB p. 176).' },
  { name: 'Destruidor', desc: 'Ataque com o escudo conta como 2 níveis de dano acima. Requer Espinhoso (LB p. 176).' },
  { name: 'Avassalador', desc: 'Ataque com o escudo conta como 3 níveis de dano acima. Requer Destruidor (LB p. 176).' },
  { name: 'Isolante', desc: 'A RD do escudo passa a se aplicar também a 1 tipo de dano elemental (pode pegar várias vezes) (LB p. 176).' },
  { name: 'Reforçado', desc: 'Recebe +3 de RD física adicional (LB p. 176).' }
];

const WEAPON_PROPS = [
  { name: 'Adaptada', desc: 'Usa FOR, DES ou CON para ataque e dano (LB p. 174).' },
  { name: 'Afiada', desc: 'Crítico inflige Sangramento (Xd6, X = Maestria). Apenas cortante (LB p. 174).' },
  { name: 'Amplificadora', desc: '+1 dado de dano em habilidades de técnica ou marciais (LB p. 174).' },
  { name: 'Armazenadora', desc: 'Guarda até 5 PE no interior durante descanso (LB p. 174).' },
  { name: 'Balanceada', desc: '+2 em Atletismo e Acrobacia enquanto empunhada (LB p. 174).' },
  { name: 'Canalizadora', desc: '+1 na CD de aptidões e técnica (LB p. 174).' },
  { name: 'Catalisadora', desc: '+3 na CD de aptidões e técnica em vez de +1. Requer Canalizadora (LB p. 174).' },
  { name: 'Certeira', desc: 'O valor de crítico da arma diminui em 1. Incompatível com Destruidora (LB p. 174).' },
  { name: 'Compartimento', desc: 'Armazena 1 óleo ou veneno (Mistura); aplica como ação livre (LB p. 174).' },
  { name: 'Defensora', desc: '+2 na Classe de Armadura enquanto estiver manuseando a arma (LB p. 174).' },
  { name: 'Destruidora', desc: '+1 dado de dano adicional em acertos críticos. Incompatível com Certeira (LB p. 174).' },
  { name: 'Discreta', desc: '+3 em Furtividade enquanto estiver manejando a arma (LB p. 174).' },
  { name: 'Drenadora', desc: 'Recupera 2 PE ao matar uma maldição (LB p. 175).' },
  { name: 'Elemental', desc: 'Converte o tipo de dano da arma para um elemento à escolha (LB p. 175).' },
  { name: 'Fidedigna', desc: '+2 nas rolagens de dano da arma (LB p. 175).' },
  { name: 'Harmonizada', desc: 'Ao acertar um crítico, ganha 1 PE temporário (LB p. 175).' },
  { name: 'Imponente', desc: '+3 em Intimidação enquanto empunhada (LB p. 175).' },
  { name: 'Infalível', desc: '+2 adicionais nas rolagens de dano. Requer Fidedigna (LB p. 175).' },
  { name: 'Longa', desc: '+1,5m alcance corpo-a-corpo ou +9m distância (LB p. 175).' },
  { name: 'Mira', desc: '+12m de alcance em armas à distância (LB p. 175).' },
  { name: 'Otimizada', desc: '+2 em Iniciativa enquanto manejar (LB p. 175).' },
  { name: 'Penetrante', desc: 'Ignora RD igual ao bônus de maestria (LB p. 175).' },
  { name: 'Potente', desc: '+1 dado de dano ao dano padrão da arma (LB p. 175).' },
  { name: 'Precisa', desc: '+2 nas rolagens de acerto (LB p. 175).' },
  { name: 'Reluzente', desc: '+3 em Enganação para fintar um inimigo (LB p. 175).' },
  { name: 'Retorno', desc: 'Arma de arremesso retorna imediatamente para a posse do portador (LB p. 175).' },
  { name: 'Sintonizada', desc: '+1 dado de dano adicional quando causar dano do elemento sintonizado (LB p. 175).' }
];

const COOK_MEAL_PROPS = [
  { name: 'Cativante', instant: 'alma', desc: 'Concede pontos de alma temporários iguais a 5 × Maestria do cozinheiro (LB p. 166).' },
  { name: 'Energética', instant: 'pe', desc: 'Concede PE temporários iguais a 2 × Maestria do cozinheiro (LB p. 166).' },
  { name: 'Leve', desc: '+1,5m × ⌊Maestria/2⌋ de movimento até o próximo descanso (LB p. 166).' },
  { name: 'Nutritiva', desc: '+2d3 em testes de resistência (quantidade = 2 × Maestria) (LB p. 166).' },
  { name: 'Picante', desc: '+⌊Maestria/2⌋ em rolagens de acerto até o próximo descanso (LB p. 166).' },
  { name: 'Reforçada', desc: '+Maestria na Classe de Armadura até o próximo descanso (LB p. 166).' },
  { name: 'Refrescante', desc: 'Vantagem nas próximas rolagens de perícia (quantidade = Maestria) (LB p. 166).' },
  { name: 'Revigorante', instant: 'pv', desc: 'Concede PV temporários iguais a 5 × Maestria do cozinheiro (LB p. 166).' }
];

const DOMAIN_TABLES = {
  ampDmg: [
    { dice: 1, flat: 5 },
    { dice: 2, flat: 5 },
    { dice: 3, flat: 10 },
    { dice: 4, flat: 10 },
    { dice: 5, flat: 15 }
  ],
  ampCD: [2, 4, 6, 8, 10],
  ampIgnoreRD: [
    '-3 RD',
    '-6 RD',
    '-10 RD',
    '-12 RD (remove resistência)',
    '-15 RD (imune→resist., resist.→normal)'
  ],
  envDmg: ['1d10+5', '2d6+10', '2d10+15', '2d12+20', '3d10+25'],
  envSlow: [3, 6, 9, 12, 18],
  envCond: [
    'Fracas (2 dados)',
    'Fracas/Médias (4 dados)',
    'Fracas/Médias/Fortes (6 dados)',
    'Fracas/Médias/Fortes (8 dados)',
    'Todas até Extremas (12 dados)'
  ]
};

const TRAININGS = [
  {
    id: 'agilidade', name: 'Treino de Agilidade',
    steps: [
      { label: '1ª Etapa', desc: 'Seu movimento aumenta em 1,5 metros.', effects: [{ type: 'derived', target: 'movimento', value: 1.5 }] },
      { label: '2ª Etapa', desc: 'Você recebe +2 em rolagens de Acrobacia.', effects: [{ type: 'skillBonus', target: 'Acrobacia', value: 2 }] },
      { label: '3ª Etapa', desc: 'Na 1ª rodada de combate, recebe uma Ação de Movimento adicional.', effects: [] },
      { label: '4ª Etapa', desc: 'Você recebe +2 em rolagens de Reflexos.', effects: [{ type: 'skillBonus', target: 'Reflexos', value: 2 }] },
      { label: 'Treinamento Completo', desc: 'Margem de crítico em TR Reflexos reduz em 2. Limite máximo de Destreza +5 e movimento +3m.', effects: [{ type: 'attrCap', target: 'des', value: 5 }, { type: 'derived', target: 'movimento', value: 3 }] }
    ]
  },
  {
    id: 'barreiras', name: 'Treino de Barreiras',
    steps: [
      { label: '1ª Etapa', desc: 'PV das paredes de Barreira aumentam em +5.', effects: [] },
      { label: '2ª Etapa', desc: 'Máximo de paredes de Barreira aumenta em +2.', effects: [] },
      { label: '3ª Etapa', desc: 'Seu Nível de Aptidão em Barreiras aumenta em 1.', effects: [{ type: 'aptitudeLevel', target: 'barreira', value: 1 }] },
      { label: '4ª Etapa', desc: 'PV das paredes de Barreira aumentam em +5.', effects: [] },
      { label: 'Treinamento Completo', desc: 'Toda parede de Técnica de Barreira recebe RD igual ao Nível de Aptidão em Barreiras.', effects: [] }
    ]
  },
  {
    id: 'compreensao', name: 'Treino de Compreensão',
    steps: [
      { label: '1ª Etapa', desc: 'Seu máximo de energia amaldiçoada aumenta em 1.', effects: [{ type: 'derived', target: 'peMax', value: 1 }] },
      { label: '2ª Etapa', desc: 'Seu Nível de Aptidão em Energia aumenta em 1.', effects: [{ type: 'aptitudeLevel', target: 'energia', value: 1 }] },
      { label: '3ª Etapa', desc: 'Seu máximo de energia amaldiçoada aumenta em 2.', effects: [{ type: 'derived', target: 'peMax', value: 2 }] },
      { label: '4ª Etapa', desc: 'Você recebe uma aptidão amaldiçoada à sua escolha.', effects: [] },
      { label: 'Treinamento Completo', desc: 'Aumenta um nível de aptidão à sua escolha em 1.', effects: [] }
    ]
  },
  {
    id: 'controle_energia', name: 'Controle de Energia',
    steps: [
      { label: '1ª Etapa', desc: 'Seu máximo de energia amaldiçoada aumenta em 1.', effects: [{ type: 'derived', target: 'peMax', value: 1 }] },
      { label: '2ª Etapa', desc: 'Ao iniciar combate, recebe 1d4+1 PE temporários.', effects: [] },
      { label: '3ª Etapa', desc: 'Seu máximo de energia amaldiçoada aumenta em 2.', effects: [{ type: 'derived', target: 'peMax', value: 2 }] },
      { label: '4ª Etapa', desc: 'Seu Nível de Aptidão em Controle e Leitura aumenta em 1.', effects: [{ type: 'aptitudeLevel', target: 'controle', value: 1 }] },
      { label: 'Treinamento Completo', desc: 'No começo de cada rodada de combate, recupera PE igual a metade do seu bônus de maestria.', effects: [] }
    ]
  },
  {
    id: 'dominios', name: 'Treino de Domínios',
    steps: [
      { label: '1ª Etapa', desc: '+1 em rolagens para confrontos de expansões.', effects: [] },
      { label: '2ª Etapa', desc: '1x/cena, vantagem durante confronto prolongado de domínios.', effects: [] },
      { label: '3ª Etapa', desc: '+1 em rolagens para confrontos de expansões.', effects: [] },
      { label: '4ª Etapa', desc: 'Pode colocar um efeito adicional em sua expansão de domínio.', effects: [] },
      { label: 'Treinamento Completo', desc: 'Recebe a aptidão amaldiçoada Modificação Completa.', effects: [] }
    ]
  },
  {
    id: 'energia_reversa', name: 'Energia Reversa',
    steps: [
      { label: '1ª Etapa', desc: 'Quantidade de pontos de energia reversa gastos em Aptidões aumenta em 1.', effects: [] },
      { label: '2ª Etapa', desc: 'Seu Nível de Aptidão em Energia Reversa aumenta em 1.', effects: [{ type: 'aptitudeLevel', target: 'reversa', value: 1 }] },
      { label: '3ª Etapa', desc: 'Custo para regenerar membro/ferida interna reduz em 2 pontos de ER.', effects: [] },
      { label: '4ª Etapa', desc: 'Pode usar Fluxo Constante para regenerar membros.', effects: [] },
      { label: 'Treinamento Completo', desc: 'Regeneração Aprimorada cura exaustão de técnica em 1 turno por 2 ER.', effects: [] }
    ]
  },
  {
    id: 'luta', name: 'Treino de Luta',
    steps: [
      { label: '1ª Etapa', desc: 'Dano desarmado torna-se 1d4 (ou +1 se já igual/maior).', effects: [] },
      { label: '2ª Etapa', desc: '+2 na CA e em rolagens para Agarrar, Derrubar e Empurrar.', effects: [{ type: 'derived', target: 'ca', value: 2 }] },
      { label: '3ª Etapa', desc: 'Dano desarmado torna-se 1d6 (ou +2 se já igual/maior).', effects: [] },
      { label: '4ª Etapa', desc: 'Dano desarmado torna-se 1d8 (ou +2 se já igual/maior).', effects: [] },
      { label: 'Treinamento Completo', desc: 'Acesso ao efeito crítico de pugilato + 1x/rodada vantagem em Luta.', effects: [] }
    ]
  },
  {
    id: 'manejo_arma', name: 'Manejo de Arma',
    steps: [
      { label: '1ª Etapa', desc: 'Maestria na arma escolhida (ou +1 acerto e dano se já possuir).', effects: [] },
      { label: '2ª Etapa', desc: '1x/rodada soma 1d10 no ataque com a arma escolhida.', effects: [] },
      { label: '3ª Etapa', desc: '+1 acerto e +2 dano com a arma escolhida.', effects: [] },
      { label: '4ª Etapa', desc: 'Acesso ao efeito crítico do grupo da arma escolhida.', effects: [] },
      { label: 'Treinamento Completo', desc: 'Arma escolhida recebe uma propriedade de ferramenta amaldiçoada adicional.', effects: [] }
    ]
  },
  {
    id: 'pericia', name: 'Treino de Perícia',
    steps: [
      { label: '1ª Etapa', desc: 'Maestria na perícia escolhida (ou +1 se já possuir).', effects: [] },
      { label: '2ª Etapa', desc: '2x/descanso vantagem na perícia escolhida.', effects: [] },
      { label: '3ª Etapa', desc: 'Especialista na perícia escolhida (ou +2 se já for).', effects: [] },
      { label: '4ª Etapa', desc: '1x/cena sucesso garantido na perícia escolhida.', effects: [] },
      { label: 'Treinamento Completo', desc: 'Ao tirar menos de 5 no d20 na perícia escolhida, pode rolar novamente.', effects: [] }
    ]
  },
  {
    id: 'potencial_fisico', name: 'Potencial Físico',
    steps: [
      { label: '1ª Etapa', desc: 'Máximo de pontos de vigor aumenta em 1.', effects: [{ type: 'derived', target: 'vigorBonus', value: 1 }] },
      { label: '2ª Etapa', desc: 'Recebe uma Dádiva do Céu adicional.', effects: [] },
      { label: '3ª Etapa', desc: 'Máximo de pontos de vigor aumenta em 2.', effects: [{ type: 'derived', target: 'vigorBonus', value: 2 }] },
      { label: '4ª Etapa', desc: '+2 pontos de atributo para distribuir entre físicos (supera limite).', effects: [] },
      { label: 'Treinamento Completo', desc: 'No começo de toda rodada de combate, recupera vigor igual a metade da maestria.', effects: [] }
    ]
  },
  {
    id: 'resistencia', name: 'Treino de Resistência',
    steps: [
      { label: '1ª Etapa', desc: 'Seus pontos de vida máximos aumentam em 4.', effects: [{ type: 'derived', target: 'pvMax', value: 4 }] },
      { label: '2ª Etapa', desc: 'Dados de vida disponíveis por descanso aumentam em 2.', effects: [{ type: 'derived', target: 'extraHitDice', value: 2 }] },
      { label: '3ª Etapa', desc: 'Recebe +2 em rolagens de Fortitude.', effects: [{ type: 'skillBonus', target: 'Fortitude', value: 2 }] },
      { label: '4ª Etapa', desc: 'Seus pontos de vida máximos aumentam em 6.', effects: [{ type: 'derived', target: 'pvMax', value: 6 }] },
      { label: 'Treinamento Completo', desc: 'Margem crítico em Fortitude reduz em 2. 1x/cena ignora 1ª falha em morte. PV máximos +10.', effects: [{ type: 'derived', target: 'pvMax', value: 10 }] }
    ]
  }
];

const VOTO_PRESETS = [
  {
    name: 'Hora Extra',
    type: 'Voto Próprio',
    status: 'Ativo',
    mode: 'extra', // 'trabalho' (80% PE) | 'extra' (120% PE)
    parties: 'Consigo mesmo',
    condition: 'Durante o horário de trabalho estipulado, seu máximo de PE é reduzido a 80% do padrão.',
    benefit: 'Fora do horário de trabalho (em cena de ação/combate), seu máximo de PE aumenta para 120% do padrão e você recupera a diferença.',
    penalty: 'Perde os bônus do voto.',
    effects: [{ type: 'horaExtra' }]
  },
  {
    name: 'Revelando a Mão',
    type: 'Voto Próprio',
    status: 'Ativo',
    parties: 'Consigo mesmo (em combate)',
    condition: 'Explicar vocalmente o funcionamento da sua técnica amaldiçoada ao(s) oponente(s) (ação livre).',
    benefit: 'Escolha 1 melhoria na habilidade explicada: +⌊Maestria/2⌋ dados de dano, +(1 + ⌊Maestria/2⌋) na CD, ou +(1 + ⌊Maestria/2⌋) no acerto.',
    penalty: 'O oponente passa a conhecer o funcionamento da sua técnica; se mentir, requer Enganação vs Intuição (-4 no TR do alvo se vencer).',
    effects: [{ type: 'revelandoMaoCD' }]
  },
  {
    name: 'Sacrifício Corporal: Leve',
    type: 'Voto Emergencial',
    status: 'Em Espera',
    parties: 'Consigo mesmo (emergência)',
    condition: 'Receber uma condição obrigatória por 2 rodadas (Abalado, Desorientado, Enjoado ou Lento).',
    benefit: 'Recebe imediatamente +4 Pontos de Energia Amaldiçoada (ação bônus ou reação).',
    penalty: 'Condição não pode ser removida durante as 2 rodadas.',
    effects: [{ type: 'peMax', value: 4 }]
  },
  {
    name: 'Sacrifício Corporal: Médio',
    type: 'Voto Emergencial',
    status: 'Em Espera',
    parties: 'Consigo mesmo (emergência)',
    condition: 'Sacrificar um olho ou criar uma ferida interna grave (aplica consequências de perda de membro).',
    benefit: 'Recebe imediatamente +8 Pontos de Energia Amaldiçoada (ação bônus ou reação).',
    penalty: 'Consequências da tabela de perda de membros até cura avançada.',
    effects: [{ type: 'peMax', value: 8 }]
  },
  {
    name: 'Sacrifício Corporal: Grave',
    type: 'Voto Emergencial',
    status: 'Em Espera',
    parties: 'Consigo mesmo (emergência)',
    condition: 'Sacrificar um braço ou perna (aplica consequências de perda de membro).',
    benefit: 'Recebe imediatamente +12 Pontos de Energia Amaldiçoada (ação bônus ou reação).',
    penalty: 'Perda do membro até regeneração com Energia Reversa Aprimorada.',
    effects: [{ type: 'peMax', value: 12 }]
  },
  {
    name: 'Restrição Congênita: Corpo por Energia',
    type: 'Restrição Celeste',
    status: 'Ativo',
    parties: 'Imposto no nascimento',
    condition: 'Atributos físicos (FOR, DES, CON) limitados a no máximo 4.',
    benefit: 'Atributos mentais (INT, SAB, CAR) +4 (limite natural 30) e máximo de Energia Amaldiçoada multiplicado por 1,5x.',
    penalty: 'Imutável.',
    effects: [
      { type: 'attrMaxCap', target: 'for', value: 4 },
      { type: 'attrMaxCap', target: 'des', value: 4 },
      { type: 'attrMaxCap', target: 'con', value: 4 },
      { type: 'attr', target: 'int', value: 4, capTarget: 30 },
      { type: 'attr', target: 'sab', value: 4, capTarget: 30 },
      { type: 'attr', target: 'car', value: 4, capTarget: 30 },
      { type: 'peMultiplier', value: 1.5 }
    ]
  },
  {
    name: 'Contrato de Submissão',
    type: 'Voto Contratual',
    status: 'Ativo',
    parties: 'Entre dois indivíduos',
    condition: 'Ao dizer a palavra-chave acordada, a outra parte assume o controle por 1 minuto sem poder matar ninguém.',
    benefit: 'Troca contratual acordada (ex: restauração de vida / poder emprestado).',
    penalty: 'Quebrar um voto contratual acarreta punição severa imposta pela energia amaldiçoada.',
    effects: []
  }
];

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function calcMod(val) {
  return Math.floor((val - 10) / 2);
}

function fmtSign(n) {
  return n >= 0 ? `+${n}` : `${n}`;
}

function getMaestria(level) {
  return 2 + Math.floor((clamp(level, 1, 20) - 1) / 4);
}

function getSuggestedGrade(level) {
  if (level <= 4) return '4º Grau';
  if (level <= 7) return '3º Grau';
  if (level <= 13) return '2º Grau';
  if (level <= 18) return '1º Grau';
  return 'Grau Especial';
}

const AURA_ELEMENTS = [
  'Ácido', 'Chocante', 'Congelante', 'Força', 'Necrótico',
  'Psíquico', 'Queimante', 'Radiante', 'Venenoso'
];

const DAMAGE_TYPES_ALL = ['Cortante', 'Perfurante', 'Impacto', ...AURA_ELEMENTS];

const LUTADOR_MANOBRAS_DEF = [
  { id: 'ajuste', name: 'Ajuste', tier: 'base', desc: 'Soma o Dado de Empolgação no acerto e no dano (antes ou depois da rolagem).' },
  { id: 'comando', name: 'Comando', tier: 'base', peCost: 1, desc: 'Comanda aliado ≤1,5m a atacar o mesmo alvo como reação (1 PE).' },
  { id: 'desarme', name: 'Desarme', tier: 'base', desc: 'Soma o Dado de Empolgação no dano; alvo faz Luta vs seu ataque ou larga item.' },
  { id: 'esquiva', name: 'Esquiva', tier: 'base', isReaction: true, desc: 'Reação: reduz dano corpo-a-corpo em Dado de Empolgação + mod DES.' },
  { id: 'trabalho_pes', name: 'Trabalho de Pés', tier: 'base', desc: 'Ação bônus: +Dado de Empolgação na CA até o início do próximo turno.' },
  { id: 'ataque_circular', name: 'Ataque Circular', tier: 'finisher', desc: 'Empolgação 5 → 1: após o 1º ataque, ataca toda criatura em até 3m.' },
  { id: 'punho_certeiro', name: 'Punho Certeiro', tier: 'finisher', desc: 'Empolgação 5 → 1: próximo ataque conta automaticamente como 20 natural.' },
  { id: 'quebra_cranio', name: 'Quebra Crânio', tier: 'finisher', desc: 'Empolgação 5 → 1: +2d10 dano (+1d10 nív 6/12/18); TR Fortitude ou Atordoado.' }
];

const ARTES_COMBATE_DEF = [
  { id: 'arremesso_agil', name: 'Arremesso Ágil', tier: 'base', cost: 1, desc: 'Ao atacar corpo-a-corpo, gasta 1 Preparo para ataque de arremesso bônus.' },
  { id: 'distracao_letal', name: 'Distração Letal', tier: 'base', cost: 1, desc: '1 Preparo: se acertar, reduz CA do alvo em seu Bônus de Maestria por 1 rodada.' },
  { id: 'execucao_silenciosa', name: 'Execução Silenciosa', tier: 'base', cost: 1, rollKind: 'exec', desc: '1 Preparo vs desprevenido: +1d8 dano (+1d8 a cada 4 níveis).' },
  { id: 'golpe_descendente', name: 'Golpe Descendente', tier: 'base', cost: 1, desc: '1 Preparo corpo-a-corpo: ao acertar, +Maestria CA até próximo turno.' },
  { id: 'investida_imediata', name: 'Investida Imediata', tier: 'base', cost: 2, desc: '2 Preparo: avança até 4,5m sem ataque de oportunidade e ataca.' },
  { id: 'avanco_bumerangue', name: 'Avanço Bumerangue', tier: 'adv', cost: 3, desc: '3 Preparo: salta 6m, ataca e retorna (+2 Preparo p/ arremesso).' },
  { id: 'sombra_descendente', name: 'Sombra Descendente', tier: 'adv', cost: 3, desc: '3 Preparo: avança 6m, ataca e salta 3m (+2 Preparo p/ 2º ataque).' },
  { id: 'nuvens_espirais', name: 'Nuvens Espirais', tier: 'adv', cost: 2, dmg: '2d10', desc: 'Completa: até 3 golpes (2 Preparo cada), empurra 1,5m e +2d10 Força.' },
  { id: 'onda_do_dragao', name: 'Onda do Dragão', tier: 'adv', cost: 5, dmg: '5d12', desc: '5 Preparo: vantagem; TR Fortitude ou empurra 6m, +5d12 Força ignorando RD.' },
  { id: 'saque_devastador', name: 'Saque Devastador', tier: 'adv', cost: 6, dmg: '4d10', desc: 'Bônus prepara; Reação 6 Preparo anula ataque e causa +4d10 ignorando RD.' },
  { id: 'saque_trovao', name: 'Saque Trovão', tier: 'adv', cost: 6, desc: 'Completa, 6 Preparo: percorre seu movimento atacando quem cruzar.' }
];

const GOLPE_ESPECIAL_PROPS = [
  { id: 'sanguinario', name: 'Sanguinário', cost: 2, desc: 'TR Fortitude (CD Espec.) ou Sangramento = Maestria d8.' },
  { id: 'longo', name: 'Longo', cost: 1, desc: '+1,5m corpo-a-corpo ou +9m distância.' },
  { id: 'elemental', name: 'Elemental', cost: 3, desc: 'Converte dano p/ elemento escolhido e soma +3d6.' },
  { id: 'letal', name: 'Letal', cost: 2, desc: 'Margem de crítico -2.' },
  { id: 'penetrante', name: 'Penetrante', cost: 1, desc: 'Ignora RD = ½ Nível de personagem.' },
  { id: 'preciso', name: 'Preciso', cost: 1, desc: 'Vantagem no ataque (+2 PE após o 1º uso na rodada).' },
  { id: 'impactante', name: 'Impactante', cost: 1, desc: 'Empurra 1,5m por 15 de dano (Fortitude metade).' },
  { id: 'amplo', name: 'Amplo', cost: 2, desc: 'Atinge +1 criatura adicional.' },
  { id: 'lento', name: 'Lento', cost: -2, desc: 'Exige ação completa.' },
  { id: 'sacrificio', name: 'Sacrifício', cost: -1, desc: 'Você sofre 15 de dano ao efetuar o golpe.' },
  { id: 'desfocado', name: 'Desfocado', cost: -1, maxStack: 3, desc: '-4 no acerto (cumulativo até 3×).' }
];

const ALLY_GRADE_LIMIT = {
  '4º Grau': 0,
  '3º Grau': 1,
  '2º Grau': 1,
  '1º Grau': 2,
  'Grau Especial': 3
};

const ALLY_TYPES_DEF = {
  Analista: {
    desc: 'Focado em encontrar pontos fracos e brechas. Concede bônus passivo em rolagens de acerto e dano.',
    iniciante: { summary: '+2 acerto em ataques', hit: 2, dmg: 0 },
    veterano: { summary: '+3 acerto e +1 dano', hit: 3, dmg: 1 },
    mestre: { summary: '+4 acerto e +2 dano', hit: 4, dmg: 2 }
  },
  Assassino: {
    desc: 'Focado em furtividade e letalidade. Concede Ataque Furtivo (cumulativo se já possuir).',
    iniciante: { summary: 'Ataque Furtivo +1d6', actionFormula: '1d6', peCost: 0, actionLabel: 'Ataque Furtivo (+1d6)', kind: 'dmg' },
    veterano: { summary: 'Ataque Furtivo +1d6 + Flanquear 1×/rod.', actionFormula: '1d6', peCost: 0, actionLabel: 'Ataque Furtivo (+1d6)', kind: 'dmg' },
    mestre: { summary: 'Ataque Furtivo +2d6 + Flanquear 1×/rod.', actionFormula: '2d6', peCost: 0, actionLabel: 'Ataque Furtivo (+2d6)', kind: 'dmg' }
  },
  Auxiliar: {
    desc: 'Auxilia em perícias (exceto Luta e Pontaria). Concede bônus fixo em perícias escolhidas.',
    iniciante: { summary: '+2 em 2 perícias', skillCount: 2, skillBonus: 2 },
    veterano: { summary: '+2 em 3 perícias', skillCount: 3, skillBonus: 2 },
    mestre: { summary: '+4 em 3 perícias', skillCount: 3, skillBonus: 4 }
  },
  Combatente: {
    desc: 'Preparado para combate corpo-a-corpo. 1×/rodada causa dano físico extra ao acertar ataque corpo-a-corpo.',
    iniciante: { summary: '1×/rod.: +1d8 físico', actionFormula: '1d8', peCost: 0, actionLabel: 'Apoio Combatente (+1d8)', kind: 'dmg' },
    veterano: { summary: '1×/rod.: +2d10 físico', actionFormula: '2d10', peCost: 0, actionLabel: 'Apoio Combatente (+2d10)', kind: 'dmg' },
    mestre: { summary: '1×/rod.: +3d12 físico', actionFormula: '3d12', peCost: 0, actionLabel: 'Apoio Combatente (+3d12)', kind: 'dmg' }
  },
  Disparador: {
    desc: 'Especialista em ataques precisos e destruidores. 1×/rodada causa dano físico extra em um acerto.',
    iniciante: { summary: '1×/rod.: +1d8 físico', actionFormula: '1d8', peCost: 0, actionLabel: 'Apoio Disparador (+1d8)', kind: 'dmg' },
    veterano: { summary: '1×/rod.: +2d10 físico', actionFormula: '2d10', peCost: 0, actionLabel: 'Apoio Disparador (+2d10)', kind: 'dmg' },
    mestre: { summary: '1×/rod.: +3d12 físico', actionFormula: '3d12', peCost: 0, actionLabel: 'Apoio Disparador (+3d12)', kind: 'dmg' }
  },
  Elementalista: {
    desc: 'Versado em elementos. 1×/rodada gasta PE/Vigor para causar dano elemental extra em alvo até 9m.',
    iniciante: { summary: '1 PE/Vigor: +1d10 elemental', actionFormula: '1d10', peCost: 1, actionLabel: 'Rajada Elemental (1d10)', kind: 'dmg' },
    veterano: { summary: '3 PE/Vigor: +3d10 elemental', actionFormula: '3d10', peCost: 3, actionLabel: 'Rajada Elemental (3d10)', kind: 'dmg' },
    mestre: { summary: '4 PE/Vigor: +5d12 elemental', actionFormula: '5d12', peCost: 4, actionLabel: 'Rajada Elemental (5d12)', kind: 'dmg' }
  },
  Especialista: {
    desc: 'Estudado e treinado em perícias. Torna você Especialista em perícias escolhidas enquanto acompanhado.',
    iniciante: { summary: 'Especialista em 1 perícia', specCount: 1 },
    veterano: { summary: 'Especialista em 2 perícias', specCount: 2 },
    mestre: { summary: 'Especialista em 3 perícias', specCount: 3 }
  },
  Médico: {
    desc: 'Conhecimentos de medicina. 1×/rodada gasta PE/Vigor para curar você ou aliado adjacente.',
    iniciante: { summary: '1 PE/Vigor: cura 2d6+4', actionFormula: '2d6+4', peCost: 1, actionLabel: 'Cura Médica (2d6+4)', kind: 'heal' },
    veterano: { summary: '3 PE/Vigor: cura 3d10+8 ou remove condição', actionFormula: '3d10+8', peCost: 3, actionLabel: 'Cura Médica (3d10+8)', kind: 'heal' },
    mestre: { summary: '5 PE/Vigor: cura 5d10+12', actionFormula: '5d10+12', peCost: 5, actionLabel: 'Cura Médica (5d10+12)', kind: 'heal' }
  },
  Protetor: {
    desc: 'Focado em proteger você de ataques e efeitos. Concede bônus passivo em CA (e TRs no nível Mestre).',
    iniciante: { summary: '+2 CA', ca: 2, tr: 0 },
    veterano: { summary: '+3 CA', ca: 3, tr: 0 },
    mestre: { summary: '+4 CA e +2 nos TRs', ca: 4, tr: 2 }
  }
};

function createDefaultCharacter(overrides = {}) {
  return {
    id: 'char_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
    name: overrides.name || 'Feiticeiro Jujutsu',
    player: overrides.player || '',
    campaign: overrides.campaign || '',
    folderId: overrides.folderId || null,
    roleTag: overrides.roleTag || '',
    pinned: !!overrides.pinned,
    level: overrides.level || 1,
    xp: overrides.xp || 0,
    grade: overrides.grade || '4º Grau',
    origin: overrides.origin || 'Inato',
    clan: overrides.clan || 'Clã Gojo',
    originChoices: {
      attrPlus2: 'int',
      attrPlus1: 'des',
      pick4: { for: 0, des: 0, con: 0, int: 0, sab: 0, car: 0 },
      pick3: { for: 0, des: 0, con: 0, int: 0, sab: 0, car: 0 },
      pick2: { for: 0, des: 0, con: 0, int: 0, sab: 0, car: 0 },
      restringidoPlus: { for: 1, des: 1, con: 0 },
      derivadoCapUps: [],
      anatomies: [], // { name, choice }
      dadivas: [], // string names
      clanSkills: [],
      semTecnicaSkills: [],
      focoAmaldicoado: 'Destruição',
      restringidoCAAttr: 'con',
      combatStyle: 'Estilo do Duelista',
      combatStyles: ['Estilo do Duelista'],
      fundamentos: [],
      controladorApogeu: '',
      golpeElementalTypes: [],
      lutManobras: [],
      artesAprendidas: [],
      libertacaoResist: '',
      empenhoSkills: { lv3: ['', '', ''], lv13: ['', ''], lv17: ['', ''] },
      clanSkillsMode: 'two',
      clanSkillsPicked: [],
      inumakiSkill: 'Persuasão',
      dedicatedWeapons: [],
      combateTechWeapons: [],
      adrenalinaAtletismo: 2,
      corpoSupremoResist: '',
      carapacaImmunity: '',
      armaNaturalAttr: 'for',
      armaNaturalType: 'Cortante',
      expandirSkills: [],
      expandirPlus2: '',
      taticasDefResist: '',
      resistenciaElemPicks: ['', ''],
      dominanciaSkill: '',
      manipulacaoSkills: ['', '', ''],
      nivelPerfeitoLv: '',
      habilidadeFavorita: '',
      grupoFavorito: '',
      inovarEstilo: '',
      novoEstiloCount: 0,
      trainingTargets: { manejoArma: '', pericia: '', compreensaoApt: '', potFisicoA: 'for', potFisicoB: 'des' },
      trainingInstances: { manejo_arma: [], pericia: [] },
      maldicaoExtraInvocSlots: 0,
      uzumakiExtractedTechs: [],
      maldicaoModeOverride: null,
      uniformResilienteType: '',
      shieldIsolanteElem: ''
    },
    sharedRev: 0,
    unarmedLiteralRule: false,
    skillsInitialized: overrides.skillsInitialized !== undefined ? !!overrides.skillsInitialized : true,
    skillAttrOverrides: {},
    spec: overrides.spec || 'Especialista em Técnica',
    primarySpecLevel: null,
    multiclass: [], // [{ spec, level }]
    specLevel2: 0,
    spec2: '',
    specCDAttr: overrides.specCDAttr || 'int',
    lutaAttr: overrides.lutaAttr || 'auto',
    skillExtraSourceAttr: 'int',
    baseAttrs: overrides.baseAttrs || { for: 8, des: 14, con: 13, int: 15, sab: 12, car: 10 },
    levelAttrUps: { for: 0, des: 0, con: 0, int: 0, sab: 0, car: 0 },
    manualAttrBonus: { for: 0, des: 0, con: 0, int: 0, sab: 0, car: 0 },
    pvCur: 11,
    pvTemp: 0,
    peCur: 8,
    peTemp: 0,
    integridadeCur: 100,
    integridadeTemp: 0,
    soulCriticalEffect: 'none',
    deathSaves: { success: [false, false, false], fail: [false, false, false] },
    hitDiceSpent: { d12: 0, d10: 0, d8: 0 },
    caExtraManual: 0,
    iniciativaManual: 0,
    atencaoManual: 0,
    movimentoManual: 0,
    espacosManual: 0,
    rdManual: 0,
    pvManual: 0,
    peManual: 0,
    skills: {
      'Feitiçaria': 'maestria',
      'Astúcia': 'maestria',
      'Ocultismo': 'maestria',
      'Vontade': 'maestria'
    },
    skillOutros: {},
    customSkillNames: {
      oficio2: 'Ofício (Ferreiro)',
      oficio3: 'Ofício (Canalizador)',
      oficio4: 'Ofício (Alquimista)'
    },
    talents: [], // { name, choice, choice2, choice3, desc }
    specAbilities: [], // { name, choice, choice2, curUses, maxUses, cost, desc }
    aptitudeLevels: { energia: 0, controle: 0, barreira: 0, dominio: 0, reversa: 0 },
    aptitudes: [], // { name, category, desc }
    technique: {
      name: overrides.techName || 'Técnica Inata',
      basicDesc: overrides.techDesc || 'Descreva aqui o funcionamento básico da sua técnica amaldiçoada.',
      keyAttr: overrides.keyAttr || 'int',
      skill: 'Feitiçaria',
      extraKnown: 0,
      cdManual: 0,
      hitManual: 0,
      skills: [],
      domainName: '',
      domainType: 'Completa',
      domainDesc: ''
    },
    extraTechniques: [],
    activeTechniqueId: 'primary',
    pendingLevelClaims: [],
    uniform: { modId: 'comum', props: [], name: 'Uniforme Escolar Jujutsu' },
    shield: { id: 'nenhum', props: [] },
    weapons: [
      { id: 'w_unarmed', name: 'Ataque Desarmado (Punhos)', cat: 'Simples', group: 'Pugilato', dmg: 'Desarmado', crit: 20, type: 'Impacto', props: 'Desarmado', attr: 'auto', dmgAttr: 'same', skill: 'Luta', grade: 'comum', ranged: false, hasMaestria: true, addMaestriaToDmg: false, cursedProps: [], equipped: true, spaces: 0, customBonusHit: 0, customBonusDmg: 0, customBonusDice: 0, manualDmgOverride: '' },
      { id: 'w1', name: 'Adaga', cat: 'Simples', group: 'Faca', dmg: '1d4', crit: 18, type: 'Perfurante', props: 'A|F|L|M [6/18]', attr: 'des', dmgAttr: 'same', skill: 'Luta', grade: 'comum', ranged: false, hasMaestria: true, addMaestriaToDmg: false, cursedProps: [], equipped: true, spaces: 1, customBonusHit: 0, customBonusDmg: 0, customBonusDice: 0, manualDmgOverride: '' }
    ],
    inventory: [
      { id: 'i1', name: 'Pérola Carregada', cat: 'Espiritual', qty: 1, spaces: 1, cost: 1, equipped: false, desc: 'Ação bônus: recupera 3 PE.' }
    ],
    kits: ['Ferramentas de Canalizador'],
    maestriasNote: 'Armas simples e armas à distância. 2 Kits de ferramentas.',
    caracteristicasNote: '',
    shikigamis: [],
    allies: [], // { id, sourceKey, name, type, tierMode: 'auto', active: true, skills: [...], element: 'Queimante' }
    auraConfig: { active: true, element: '' },
    empolgacao: 1,
    nearbyShikis: 0,
    combatResources: {
      preparoCur: null,
      invocPeCur: null,
      econPeCur: 0,
      suporteUses: null,
      medInfalivelUses: null,
      cargas: {},
      stacks: {
        brutalidade: 0,
        devastacao: 0,
        velocidade: 0,
        kokusen: 0,
        cargasNeg: 0,
        cargasPos: 0,
        milagres: 0,
        jackpotRounds: 0,
        bolsasSangue: 0,
        humanosTransf: 0
      },
      activeShikis: 0,
      inspiracaoTier: 0,
      preparedTechs: ['', '']
    },
    concentrarAuraDisabled: [],
    transferredAura: { name: '', active: false },
    activeFundamentos: [],
    aptSpend: { canalizar: 1, cobrir: 1, projetar: 1, er: 1 },
    nucleusGroup: { groupId: '', role: 'primary', label: 'Núcleo Primário', status: 'active' },
    puppetLink: { masterId: '', role: '' },
    trainings: {},
    votos: [], // { id, name, type, status, mode, parties, condition, benefit, penalty, effects: [...] }
    activeConditions: [],
    customConditions: [], // { id, name, desc, color, hasStacks, maxStacks, stackMode, effects, grantConditions, stackTiers }
    conditionStacks: {},  // { [customCondId]: number }
    storedWeaponPe: {},   // { [weaponId]: number (0..5 for Armazenadora) }
    weaponElementTune: {}, // { [weaponId]: elementName for Sintonizada / Lâmina da Totalidade }
    appearance: {
      idade: '', altura: '', peso: '', genero: '', cabelos: '', olhos: '',
      pele: '', aura: '', roupas: '', tamanho: 'Médio', marcas: '',
      tracos: '', ideais: '', ligacoes: '', defeitos: '', historia: ''
    }
  };
}

function normalizePt(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

// Parses Portuguese RPG descriptions like "+5 em agilidade", "+2 dados de dano", "+1d6 de dano", "+3 no dano", "+2 no acerto", "+4 de RD", "-2 na CA", "+3m de movimento"
// Careful to avoid false positives on "custo 2 PE", "alcance 12m", "causar 4d8 de dano", "dano 3d8".
function parsePortugueseModifiers(text) {
  const raw = String(text || '');
  if (!raw.trim()) return [];
  const norm = normalizePt(raw);

  const found = [];
  const seenKey = new Set();
  const occupiedRanges = [];

  function overlaps(start, end) {
    return occupiedRanges.some(([s, e]) => start < e && end > s);
  }
  function addResult(effectBase, num, start, end) {
    if (effectBase.type === 'extraDmgDice') {
      if (!num || overlaps(start, end)) return;
      const key = `extraDmgDice:${num}`;
      if (seenKey.has(key)) return;
      seenKey.add(key);
      occupiedRanges.push([start, end]);
      found.push({ ...effectBase, value: num, autoDetected: true });
      return;
    }
    if (!Number.isFinite(num) || num === 0) return;
    if (overlaps(start, end)) return;
    const key = `${effectBase.type}:${effectBase.target || ''}`;
    if (seenKey.has(key)) return;
    seenKey.add(key);
    occupiedRanges.push([start, end]);
    found.push({ ...effectBase, value: num, autoDetected: true });
  }
  function parseNum(s) {
    return parseFloat(String(s).replace(',', '.'));
  }

  let m;

  // --- LEVEL SCALING PATTERNS (Character Level vs. explicit Specialization Level) ---
  const SPEC_CANON = {
    'lutador': 'Lutador',
    'especialista em combate': 'Especialista em Combate',
    'especialista em tecnica': 'Especialista em Técnica',
    'especialista em tecnicas': 'Especialista em Técnica',
    'controlador': 'Controlador',
    'suporte': 'Suporte',
    'restringido': 'Restringido'
  };
  function detectDerivedTarget(ctx) {
    if (/\b(?:reducao\s+de\s+danos?|rd\b)/.test(ctx)) return 'rd';
    if (/\b(?:pontos?\s+de\s+energia|pe\b|energia\s+amaldicoada)/.test(ctx)) return 'peMax';
    if (/\b(?:pontos?\s+de\s+vida|pv\b|vida)/.test(ctx)) return 'pvMax';
    if (/\b(?:classe\s+de\s+armadura|ca\b)/.test(ctx)) return 'ca';
    if (/\b(?:movimento|deslocamento)\b/.test(ctx)) return 'movimento';
    return null;
  }
  function findLevelTarget(match) {
    const before = norm.slice(Math.max(0, match.index - 55), match.index);
    const after = norm.slice(match.index + match[0].length, match.index + match[0].length + 28);
    return detectDerivedTarget(before) || (/\b(?:em|na|no|de)\b/.test(after) ? detectDerivedTarget(after) : null);
  }
  const reSpecHalf = /\b(?:metade\s+do\s+(?:seu\s+)?nivel\s+de)\s+(lutador|especialista\s+em\s+combate|especialista\s+em\s+tecnicas?|controlador|suporte|restringido)\b/g;
  while ((m = reSpecHalf.exec(norm)) !== null) {
    const tgt = findLevelTarget(m);
    const spKey = m[1].replace(/\s+/g, ' ');
    if (tgt && SPEC_CANON[spKey]) {
      addResult({ type: 'addHalfSpecLevelDerived', spec: SPEC_CANON[spKey], target: tgt }, 1, m.index, m.index + m[0].length);
    }
  }
  const reSpecFull = /\b(?:igual\s+ao\s+(?:seu\s+)?nivel\s+de|soma\s+(?:o\s+)?(?:seu\s+)?nivel\s+de)\s+(lutador|especialista\s+em\s+combate|especialista\s+em\s+tecnicas?|controlador|suporte|restringido)\b/g;
  while ((m = reSpecFull.exec(norm)) !== null) {
    const tgt = findLevelTarget(m);
    const spKey = m[1].replace(/\s+/g, ' ');
    if (tgt && SPEC_CANON[spKey]) {
      addResult({ type: 'addSpecLevelDerived', spec: SPEC_CANON[spKey], target: tgt }, 1, m.index, m.index + m[0].length);
    }
  }
  const reCharHalf = /\bmetade\s+do\s+(?:seu\s+)?nivel(?:\s+de\s+personagem)?(?!\s+de\s+(?:lutador|especialista|controlador|suporte|restringido))/g;
  while ((m = reCharHalf.exec(norm)) !== null) {
    const tgt = findLevelTarget(m);
    if (tgt) {
      addResult({ type: 'addHalfLevelDerived', target: tgt }, 1, m.index, m.index + m[0].length);
    }
  }
  const reCharFull = /\b(?:igual\s+ao\s+(?:seu\s+)?nivel(?:\s+de\s+personagem)?|soma\s+(?:o\s+)?(?:seu\s+)?nivel(?:\s+de\s+personagem)?)(?!\s+de\s+(?:lutador|especialista|controlador|suporte|restringido))/g;
  while ((m = reCharFull.exec(norm)) !== null) {
    const tgt = findLevelTarget(m);
    if (tgt) {
      addResult({ type: 'addLevelDerived', target: tgt }, 1, m.index, m.index + m[0].length);
    }
  }

  // --- PROGRESSIVE LEVEL-STEP PATTERNS (e.g. "+4 de CA no nível 4, +4 novamente no nível 8") ---
  function detectSpecFromCtx(ctx) {
    const sm = String(ctx || '').match(/\bnivel\s+de\s+(lutador|especialista\s+em\s+combate|especialista\s+em\s+tecnicas?|controlador|suporte|restringido)\b/);
    if (sm && SPEC_CANON[sm[1].replace(/\s+/g, ' ')]) return { useSpecLevel: true, spec: SPEC_CANON[sm[1].replace(/\s+/g, ' ')] };
    return { useSpecLevel: false, spec: '' };
  }
  function resolveTargetFromPhrase(phrase) {
    const p = normalizePt(phrase || '');
    if (!p) return null;
    if (/\b(?:passos?\s+(?:de\s+dado|no\s+dado)|dado\s+de\s+dano\s+em)\b/.test(p)) return { effectType: 'dmgDieStep', target: '' };
    if (/\bdados?\s+(?:adicionai?s?\s+|extras?\s+)?de\s+dano\b/.test(p)) {
      if (/\b(?:tecnica|feitic)/.test(p)) return { effectType: 'techDmgDice', target: '' };
      if (/\b(?:desarmad|punho|soco|chute)/.test(p)) return { effectType: 'unarmedDice', target: '' };
      return { effectType: 'dmgDice', target: '' };
    }
    if (/\b(?:margem\s+de\s+)?critico\b/.test(p)) return { effectType: 'critBonus', target: '' };
    if (/\b(?:reducao\s+de\s+danos?|rd\b)/.test(p)) return { effectType: 'derived', target: 'rd' };
    if (/\b(?:acerto\s+de\s+tecnica)\b/.test(p)) return { effectType: 'derived', target: 'techHitBonus' };
    if (/\b(?:acerto|acertar|ataques?)\b/.test(p)) return { effectType: 'allHitBonus', target: '' };
    if (/\b(?:dano\s+adicional|dano\s+extra|rolagens?\s+de\s+dano|\bdano\b)/.test(p)) return { effectType: 'allDmgBonus', target: '' };
    if (/\b(?:classe\s+de\s+armadura|defesa|\bca\b)/.test(p)) return { effectType: 'derived', target: 'ca' };
    if (/\b(?:pontos?\s+de\s+vida|\bpv\b|vida)\b/.test(p)) return { effectType: 'derived', target: 'pvMax' };
    if (/\b(?:pontos?\s+de\s+energia|energia\s+amaldicoada|\bpe\b)\b/.test(p)) return { effectType: 'derived', target: 'peMax' };
    if (/\b(?:vigor)\b/.test(p)) return { effectType: 'derived', target: 'vigorBonus' };
    if (/\b(?:movimento|deslocamento)\b/.test(p)) return { effectType: 'derived', target: 'movimento' };
    if (/\b(?:iniciativa)\b/.test(p)) return { effectType: 'derived', target: 'iniciativa' };
    if (/\b(?:atencao)\b/.test(p)) return { effectType: 'derived', target: 'atencao' };
    if (/\b(?:cd\b|dificuldade)\b/.test(p)) return { effectType: 'derived', target: 'cdBonus' };
    if (/\b(?:integridade\s+da\s+alma)\b/.test(p)) return { effectType: 'derived', target: 'integridadeMax' };
    const attrMap = { forca: 'for', destreza: 'des', agilidade: 'des', constituicao: 'con', inteligencia: 'int', sabedoria: 'sab', carisma: 'car' };
    for (const [ak, av] of Object.entries(attrMap)) {
      if (new RegExp(`\\b${ak}\\b`).test(p)) return { effectType: 'attr', target: av };
    }
    for (const s of SKILLS_DEF) {
      const clean = normalizePt(s.name).replace(/\([^)]*\)/g, '').trim();
      if (clean && clean !== 'oficio' && new RegExp(`\\b${clean.replace(/\s+/g, '\\s+')}\\b`).test(p)) {
        return { effectType: 'skillBonus', target: s.name };
      }
    }
    return null;
  }
  function addLevelStepsResult(res, start, end) {
    if (!res || !res.steps || !res.steps.length || overlaps(start, end)) return false;
    const dedupKey = `levelSteps:${res.effectType}:${res.target || ''}:${res.mode}`;
    if (seenKey.has(dedupKey)) return false;
    // Sort and dedupe identical minLv for replace mode
    const sorted = res.steps
      .filter(s => Number.isFinite(s.minLv) && s.minLv >= 1 && (typeof s.value === 'string' ? !!s.value : (Number.isFinite(s.value) && s.value !== 0)))
      .sort((a, b) => a.minLv - b.minLv);
    if (!sorted.length) return false;
    seenKey.add(dedupKey);
    occupiedRanges.push([start, end]);
    found.push({
      type: 'levelSteps',
      effectType: res.effectType,
      target: res.target || '',
      mode: res.mode || 'cumulative',
      useSpecLevel: !!res.useSpecLevel,
      spec: res.spec || '',
      steps: sorted,
      autoDetected: true
    });
    return true;
  }
  function parseLevelList(str) {
    const nums = [];
    const rx = /\d+/g;
    let nm;
    while ((nm = rx.exec(str || '')) !== null) {
      const n = parseInt(nm[0], 10);
      if (n >= 1 && n <= 20) nums.push(n);
    }
    return Array.from(new Set(nums)).sort((a, b) => a - b);
  }
  function parseValTok(tok) {
    const clean = String(tok || '').replace(/\s+/g, '').replace(',', '.');
    if (/^[+-]?\d+d\d+$/i.test(clean)) return clean.replace(/^\+/, '').toLowerCase();
    const num = parseFloat(clean);
    return Number.isFinite(num) ? num : NaN;
  }

  const lvExpr = '(?:nivel\\s+(\\d+)|(\\d+)[º°o]?\\s*nivel)';

  // Pattern LS-1: Replacement progression — "+2 na CA, aumenta para +4 no nível 6 e +6 no nível 12" OR "+1d6 de dano adicional, aumenta para 2d6 no nível 8 e 3d6 no nível 14"
  const reLSReplace = /([+-]\s*\d+(?:[.,]\d+)?(?:\s*d(?:4|6|8|10|12))?)\s*(?:m|metros?)?\s*(?:de|na|no|em|nas|nos|para)?\s*(?:sua|seu)?\s*([a-z][a-z\s]{1,28}?)\s*(?:,|;|\.|e\b)\s*(?:aumenta|aumentando|sobe|eleva|passa|melhora)(?:ndo)?(?:\s+(?:a\s+ser|para))?\s+([+-]?\s*\d+(?:[.,]\d+)?(?:\s*d(?:4|6|8|10|12))?)\s+(?:no|a\s+partir\s+do)\s+(?:nivel\s+(\d+)|(\d+)[º°o]?\s*nivel)((?:\s*(?:,|e)\s*(?:para\s+)?[+-]?\s*\d+(?:[.,]\d+)?(?:\s*d(?:4|6|8|10|12))?\s+(?:no|a\s+partir\s+do)\s+(?:nivel\s+\d+|\d+[º°o]?\s*nivel))*)/g;
  while ((m = reLSReplace.exec(norm)) !== null) {
    const baseVal = parseValTok(m[1]);
    const tgt = resolveTargetFromPhrase(m[2]);
    if (!tgt || (typeof baseVal === 'number' && !Number.isFinite(baseVal))) continue;
    const isDie = typeof baseVal === 'string';
    const effType = isDie ? 'extraDmgDice' : tgt.effectType;
    const steps = [{ minLv: 1, value: baseVal }];
    steps.push({ minLv: parseInt(m[4] || m[5], 10), value: parseValTok(m[3]) });
    const tailRx = /([+-]?\s*\d+(?:[.,]\d+)?(?:\s*d(?:4|6|8|10|12))?)\s+(?:no|a\s+partir\s+do)\s+(?:nivel\s+(\d+)|(\d+)[º°o]?\s*nivel)/g;
    let tm;
    while ((tm = tailRx.exec(m[6] || '')) !== null) {
      steps.push({ minLv: parseInt(tm[2] || tm[3], 10), value: parseValTok(tm[1]) });
    }
    const spInfo = detectSpecFromCtx(norm.slice(m.index, Math.min(norm.length, m.index + m[0].length + 40)));
    addLevelStepsResult({ effectType: effType, target: isDie ? '' : tgt.target, mode: 'replace', ...spInfo, steps }, m.index, m.index + m[0].length);
  }

  // Pattern LS-2: Base + cumulative list — "+2 na CA (+2 nos níveis 4, 8, 12 e 16)" or "+1 em Luta, aumentando em +1 nos níveis 5, 9, 13 e 17"
  const reLSBaseList = /([+-]\s*\d+(?:[.,]\d+)?(?:\s*d(?:4|6|8|10|12))?)\s*(?:m|metros?)?\s*(?:de|na|no|em|nas|nos|para)?\s*(?:sua|seu)?\s*([a-z][a-z\s]{1,28}?)\s*(?:\(|,|;)\s*(?:(?:aumenta|aumentando|sobe|recebe|ganha|soma|adiciona)(?:ndo)?\s*(?:em\s+)?)?([+-]?\s*\d+(?:[.,]\d+)?(?:\s*d(?:4|6|8|10|12))?)\s*(?:m|metros?)?\s*(?:novamente\s+)?(?:nos?\s+niveis|a\s+partir\s+dos?\s+niveis)\s+([\d,\s]+(?:e\s+\d+)?)(?:\s+de\s+(lutador|especialista\s+em\s+combate|especialista\s+em\s+tecnicas?|controlador|suporte|restringido))?\s*\)?/g;
  while ((m = reLSBaseList.exec(norm)) !== null) {
    const baseVal = parseValTok(m[1]);
    const stepVal = parseValTok(m[3]);
    const tgt = resolveTargetFromPhrase(m[2]);
    if (!tgt) continue;
    const isDie = typeof baseVal === 'string';
    const effType = isDie ? 'extraDmgDice' : tgt.effectType;
    const lvs = parseLevelList(m[4]);
    if (!lvs.length) continue;
    const steps = [{ minLv: 1, value: baseVal }, ...lvs.map(lv => ({ minLv: lv, value: stepVal }))];
    const spInfo = m[5] ? { useSpecLevel: true, spec: SPEC_CANON[m[5].replace(/\s+/g, ' ')] || '' } : detectSpecFromCtx(norm.slice(m.index, Math.min(norm.length, m.index + m[0].length + 25)));
    addLevelStepsResult({ effectType: effType, target: isDie ? '' : tgt.target, mode: 'cumulative', ...spInfo, steps }, m.index, m.index + m[0].length);
  }

  // Pattern LS-3: Chained milestones — "+4 de CA no nível 4, +4 novamente no nível 8 e +4 no nível 12" or "+4 de CA no nível 4, novamente no nível 8"
  const reLSChain = /([+-]?\s*\d+(?:[.,]\d+)?(?:\s*d(?:4|6|8|10|12))?)\s*(?:m|metros?)?\s*(?:pontos?\s+de\s+)?(?:de|na|no|em|nas|nos|para)?\s*(?:sua|seu)?\s*([a-z][a-z\s]{1,28}?)\s+(?:no|a\s+partir\s+do|ao\s+atingir\s+o|ao\s+chegar\s+no)\s+(?:nivel\s+(\d+)|(\d+)[º°o]?\s*nivel)(?:\s+de\s+(lutador|especialista\s+em\s+combate|especialista\s+em\s+tecnicas?|controlador|suporte|restringido))?((?:\s*(?:,|;|e)\s*(?:(?:mais\s+uma\s+vez|novamente)\s+)?(?:[+-]?\s*\d+(?:[.,]\d+)?(?:\s*d(?:4|6|8|10|12))?\s*)?(?:m|metros?)?\s*(?:de\s+[a-z\s]{1,18}?\s*)?(?:(?:mais\s+uma\s+vez|novamente)\s+)?(?:no|ao\s+atingir\s+o|ao\s+chegar\s+no)\s+(?:nivel\s+\d+|\d+[º°o]?\s*nivel)(?:\s+de\s+(?:lutador|especialista\s+em\s+combate|especialista\s+em\s+tecnicas?|controlador|suporte|restringido))?)+)/g;
  while ((m = reLSChain.exec(norm)) !== null) {
    const firstVal = parseValTok(m[1]);
    const tgt = resolveTargetFromPhrase(m[2]);
    if (!tgt) continue;
    const isDie = typeof firstVal === 'string';
    const effType = isDie ? 'extraDmgDice' : tgt.effectType;
    const steps = [{ minLv: parseInt(m[3] || m[4], 10), value: firstVal }];
    const tail = m[6] || '';
    const segRx = /(?:,|;|e)\s*(?:(?:mais\s+uma\s+vez|novamente)\s+)?([+-]?\s*\d+(?:[.,]\d+)?(?:\s*d(?:4|6|8|10|12))?)?\s*(?:m|metros?)?\s*(?:de\s+[a-z\s]{1,18}?\s*)?(?:(?:mais\s+uma\s+vez|novamente)\s+)?(?:no|ao\s+atingir\s+o|ao\s+chegar\s+no)\s+(?:nivel\s+(\d+)|(\d+)[º°o]?\s*nivel)/g;
    let sm;
    while ((sm = segRx.exec(tail)) !== null) {
      const lv = parseInt(sm[2] || sm[3], 10);
      const v = sm[1] ? parseValTok(sm[1]) : firstVal;
      if (lv >= 1 && lv <= 20) steps.push({ minLv: lv, value: v });
    }
    const spInfo = m[5] ? { useSpecLevel: true, spec: SPEC_CANON[m[5].replace(/\s+/g, ' ')] || '' } : detectSpecFromCtx(m[0]);
    addLevelStepsResult({ effectType: effType, target: isDie ? '' : tgt.target, mode: 'cumulative', ...spInfo, steps }, m.index, m.index + m[0].length);
  }

  // Pattern LS-4: Periodicity — "+2 de RD a cada 4 níveis" or "+1d6 de dano adicional a cada 5 níveis"
  const reLSEvery = /([+-]\s*\d+(?:[.,]\d+)?(?:\s*d(?:4|6|8|10|12))?)\s*(?:m|metros?)?\s*(?:pontos?\s+de\s+)?(?:de|na|no|em|nas|nos|para)?\s*(?:sua|seu)?\s*([a-z][a-z\s]{1,28}?)\s+a\s+cada\s+(\d+)\s*niveis?(?:\s+de\s+(lutador|especialista\s+em\s+combate|especialista\s+em\s+tecnicas?|controlador|suporte|restringido))?/g;
  while ((m = reLSEvery.exec(norm)) !== null) {
    const val = parseValTok(m[1]);
    const every = parseInt(m[3], 10);
    const tgt = resolveTargetFromPhrase(m[2]);
    if (!tgt || !every || every < 1 || every > 10) continue;
    const isDie = typeof val === 'string';
    const effType = isDie ? 'extraDmgDice' : tgt.effectType;
    const steps = [];
    for (let lv = every; lv <= 20; lv += every) steps.push({ minLv: lv, value: val });
    const spInfo = m[4] ? { useSpecLevel: true, spec: SPEC_CANON[m[4].replace(/\s+/g, ' ')] || '' } : { useSpecLevel: false, spec: '' };
    addLevelStepsResult({ effectType: effType, target: isDie ? '' : tgt.target, mode: 'cumulative', ...spInfo, steps }, m.index, m.index + m[0].length);
  }

  // Pattern LS-5: Single threshold — "+4 de CA a partir do nível 4" or "no nível 4 recebe +4 na CA"
  const reLSSingleA = /([+-]\s*\d+(?:[.,]\d+)?(?:\s*d(?:4|6|8|10|12))?)\s*(?:m|metros?)?\s*(?:pontos?\s+de\s+)?(?:de|na|no|em|nas|nos|para)?\s*(?:sua|seu)?\s*([a-z][a-z\s]{1,28}?)\s+(?:a\s+partir\s+do|no)\s+(?:nivel\s+(\d+)|(\d+)[º°o]?\s*nivel)(?:\s+de\s+(lutador|especialista\s+em\s+combate|especialista\s+em\s+tecnicas?|controlador|suporte|restringido))?/g;
  while ((m = reLSSingleA.exec(norm)) !== null) {
    const val = parseValTok(m[1]);
    const lv = parseInt(m[3] || m[4], 10);
    const tgt = resolveTargetFromPhrase(m[2]);
    if (!tgt || lv < 2 || lv > 20) continue;
    const isDie = typeof val === 'string';
    const effType = isDie ? 'extraDmgDice' : tgt.effectType;
    const spInfo = m[5] ? { useSpecLevel: true, spec: SPEC_CANON[m[5].replace(/\s+/g, ' ')] || '' } : { useSpecLevel: false, spec: '' };
    addLevelStepsResult({ effectType: effType, target: isDie ? '' : tgt.target, mode: 'cumulative', ...spInfo, steps: [{ minLv: lv, value: val }] }, m.index, m.index + m[0].length);
  }
  const reLSSingleB = /\b(?:no|a\s+partir\s+do)\s+(?:nivel\s+(\d+)|(\d+)[º°o]?\s*nivel)(?:\s+de\s+(lutador|especialista\s+em\s+combate|especialista\s+em\s+tecnicas?|controlador|suporte|restringido))?[,:]?\s+(?:recebe|ganha|concede|soma|adiciona|aumenta)?\s*([+-]?\s*\d+(?:[.,]\d+)?(?:\s*d(?:4|6|8|10|12))?)\s*(?:m|metros?)?\s*(?:de|na|no|em|nas|nos|para)?\s*(?:sua|seu)?\s*([a-z][a-z\s]{1,28})/g;
  while ((m = reLSSingleB.exec(norm)) !== null) {
    const lv = parseInt(m[1] || m[2], 10);
    const val = parseValTok(m[4]);
    const tgt = resolveTargetFromPhrase(m[5]);
    if (!tgt || lv < 2 || lv > 20) continue;
    const isDie = typeof val === 'string';
    const effType = isDie ? 'extraDmgDice' : tgt.effectType;
    const spInfo = m[3] ? { useSpecLevel: true, spec: SPEC_CANON[m[3].replace(/\s+/g, ' ')] || '' } : { useSpecLevel: false, spec: '' };
    addLevelStepsResult({ effectType: effType, target: isDie ? '' : tgt.target, mode: 'cumulative', ...spInfo, steps: [{ minLv: lv, value: val }] }, m.index, m.index + m[0].length);
  }
  void lvExpr;

  // --- COMBAT & DAMAGE PATTERNS (run BEFORE generic targets so they claim ranges cleanly) ---

  // 1. Dice step: "+1 passo de dado", "aumenta o dado de dano em 1 passo"
  const reStepA = /([+-]\s*\d+)\s*passos?\s*(?:de\s+dado|nos?\s+dados?)?(?:\s*de\s+dano)?/g;
  while ((m = reStepA.exec(norm)) !== null) {
    addResult({ type: 'dmgDieStep' }, parseNum(m[1].replace(/\s+/g, '')), m.index, m.index + m[0].length);
  }
  const reStepB = /\b(?:aumenta|eleva|sobe|avanca|melhora)\b[^.;,]{0,30}?\bdados?\s*(?:de\s+dano\s+)?em\s*(\d+)\s*passos?/g;
  while ((m = reStepB.exec(norm)) !== null) {
    const pos = m.index + m[0].lastIndexOf(m[1]);
    addResult({ type: 'dmgDieStep' }, parseNum(m[1]), pos, m.index + m[0].length);
  }

  // 2. Damage dice count: "+2 dados de dano", "+1 dado de dano", "aumenta o dano em 2 dados", "recebe 1 dado de dano adicional"
  function pickDiceType(ctx) {
    if (/\b(tecnica|habilidades?\s+de\s+tecnica|feitic)/i.test(ctx)) return 'techDmgDice';
    if (/\b(desarmado|punho|soco|chute|pugilat)/i.test(ctx)) return 'unarmedDice';
    return 'dmgDice';
  }
  const reDiceA = /([+-]\s*\d+)\s*dados?\s+(?:adicionai?s?\s+|extras?\s+)?de\s+dano(?:\s+em\s+(?:habilidades?\s+de\s+tecnica|ataques?\s+desarmados?))?/g;
  while ((m = reDiceA.exec(norm)) !== null) {
    const tail = norm.slice(m.index, Math.min(norm.length, m.index + m[0].length + 45));
    addResult({ type: pickDiceType(tail) }, parseNum(m[1].replace(/\s+/g, '')), m.index, m.index + m[0].length);
  }
  const reDiceB = /\b(recebe|ganha|concede|da|adiciona|soma|causa|aumenta|aumentar|mais|em)\b[^.;,]{0,20}?\b(\d+)\s*dados?\s+(?:adicionai?s?\s+|extras?\s+)?de\s+dano(?:\s+em\s+(?:habilidades?\s+de\s+tecnica|ataques?\s+desarmados?))?/g;
  while ((m = reDiceB.exec(norm)) !== null) {
    // Skip phrasing like "até um máximo de 2 dados adicionais de dano"
    const pre = norm.slice(Math.max(0, m.index - 22), m.index + m[0].indexOf(m[2]));
    if (/\b(maximo|ate)\s+(?:de\s+)?$/.test(pre)) continue;
    const tail = norm.slice(m.index, Math.min(norm.length, m.index + m[0].length + 45));
    const pos = m.index + m[0].lastIndexOf(m[2]);
    addResult({ type: pickDiceType(tail) }, parseNum(m[2]), pos, m.index + m[0].length);
  }
  const reDiceC = /\b(reduz|diminui|perde)\b[^.;,]{0,18}?\b(\d+)\s*dados?\s+de\s+dano/g;
  while ((m = reDiceC.exec(norm)) !== null) {
    const pos = m.index + m[0].lastIndexOf(m[2]);
    addResult({ type: 'dmgDice' }, -Math.abs(parseNum(m[2])), pos, m.index + m[0].length);
  }
  const reDiceD = /\b(?:aumenta|eleva|soma)\b[^.;,]{0,20}?\bdano\b[^.;,]{0,12}?\bem\s+(\d+)\s*dados?/g;
  while ((m = reDiceD.exec(norm)) !== null) {
    const pos = m.index + m[0].lastIndexOf(m[1]);
    addResult({ type: 'dmgDice' }, parseNum(m[1]), pos, m.index + m[0].length);
  }

  // 3. Extra damage dice term: "+1d6 de dano", "adiciona 2d8 de dano adicional", "recebe +1d4 de dano"
  // Strictly requires explicit "+" or bonus verb (adiciona/soma/acrescenta) or "adicional/extra" — NEVER matches "causa 3d8 de dano" or "dano 3d8"!
  const reExtA = /\+\s*(\d+d(?:4|6|8|10|12))\s*(?:de\s+dano(?:\s+adicional|\s+extra)?|dano\s+extra)/g;
  while ((m = reExtA.exec(norm)) !== null) {
    addResult({ type: 'extraDmgDice' }, m[1].toLowerCase(), m.index, m.index + m[0].length);
  }
  const reExtB = /\b(?:adiciona|soma|acrescenta|recebe\s+mais)\s+(?:\+\s*)?(\d+d(?:4|6|8|10|12))\s+(?:de\s+)?dano/g;
  while ((m = reExtB.exec(norm)) !== null) {
    const pos = m.index + m[0].indexOf(m[1]);
    addResult({ type: 'extraDmgDice' }, m[1].toLowerCase(), pos, m.index + m[0].length);
  }
  const reExtC = /\b(\d+d(?:4|6|8|10|12))\s+de\s+dano\s+(?:adicional|extra)\b/g;
  while ((m = reExtC.exec(norm)) !== null) {
    const pre = norm.slice(Math.max(0, m.index - 22), m.index);
    if (/\b(?:causa|causando|sofre|sofreu|recebeu|toma)\s*$/.test(pre)) continue;
    addResult({ type: 'extraDmgDice' }, m[1].toLowerCase(), m.index, m.index + m[0].length);
  }

  // 4. Crit margin improvement: "+1 na margem de critico", "valor de critico diminui em 1", "critico -1"
  const reCritA = /(?:\+\s*(\d+)|(\d+))\s*(?:de\s+|na\s+|em\s+)?margem\s+de\s+critico/g;
  while ((m = reCritA.exec(norm)) !== null) {
    const v = parseNum(m[1] || m[2]);
    addResult({ type: 'critBonus' }, Math.abs(v), m.index, m.index + m[0].length);
  }
  const reCritB = /\b(?:valor\s+de\s+|margem\s+de\s+)?critico\s+(?:diminui|reduz|cai|baixa)\s+(?:em\s+)?(\d+)|\b(?:diminui|reduz)\s+(?:o\s+)?(?:valor\s+de\s+)?critico\s+em\s+(\d+)/g;
  while ((m = reCritB.exec(norm)) !== null) {
    const v = parseNum(m[1] || m[2]);
    addResult({ type: 'critBonus' }, Math.abs(v), m.index, m.index + m[0].length);
  }

  // 5. Redução de Dano (RD): "+4 de redução de dano", "recebe 2 de redução de dano", "+3 de RD", "RD +2"
  const reRDA = /([+-]\s*\d+)\s*(?:de\s+|na\s+|em\s+)?(?:reducao\s+de\s+danos?|rd\b)/g;
  while ((m = reRDA.exec(norm)) !== null) {
    addResult({ type: 'derived', target: 'rd' }, parseNum(m[1].replace(/\s+/g, '')), m.index, m.index + m[0].length);
  }
  const reRDB = /\b(?:recebe|ganha|concede|possui|tem|adiciona|soma)\b[^.;,]{0,18}?\b(\d+)\s+de\s+(?:reducao\s+de\s+danos?|rd\b)/g;
  while ((m = reRDB.exec(norm)) !== null) {
    const pos = m.index + m[0].lastIndexOf(m[1]);
    addResult({ type: 'derived', target: 'rd' }, parseNum(m[1]), pos, m.index + m[0].length);
  }
  const reRDC = /\b(?:rd|reducao\s+de\s+danos?)\s*(?:\:\s*|em\s+)?([+-]\s*\d+)/g;
  while ((m = reRDC.exec(norm)) !== null) {
    addResult({ type: 'derived', target: 'rd' }, parseNum(m[1].replace(/\s+/g, '')), m.index, m.index + m[0].length);
  }

  // 6. Flat damage bonus: "+3 no dano", "+4 nas rolagens de dano", "+5 de dano", "aumenta o dano em 3"
  const reDmgFlatA = /([+-]\s*\d+)(?!\s*d\d)(?!\s*dados?)\s+(?:no|de|nas?|em)\s+(?:todas?\s+as?\s+)?(?:rolagens?\s+de\s+)?dano\b/g;
  while ((m = reDmgFlatA.exec(norm)) !== null) {
    const ctx = norm.slice(Math.max(0, m.index - 18), m.index);
    if (/\breducao\s+de\s*$/.test(ctx)) continue;
    addResult({ type: 'allDmgBonus' }, parseNum(m[1].replace(/\s+/g, '')), m.index, m.index + m[0].length);
  }
  const reDmgFlatB = /\b(?:aumenta|eleva|recebe|ganha|concede|adiciona|soma)\b[^.;,]{0,20}?\bdano\b\s+em\s+(?:\+\s*)?(\d+)(?!\s*d\d)(?!\s*passos?)(?!\s*dados?)/g;
  while ((m = reDmgFlatB.exec(norm)) !== null) {
    const pos = m.index + m[0].lastIndexOf(m[1]);
    addResult({ type: 'allDmgBonus' }, parseNum(m[1]), pos, m.index + m[0].length);
  }
  const reDmgFlatC = /\b(?:recebe|ganha|concede|adiciona|soma|bonus\s+de)\s+(?:\+\s*)?(\d+)(?!\s*d\d)(?!\s*dados?)\s+(?:de\s+|no\s+|nas?\s+)?(?:rolagens?\s+de\s+)?dano\b/g;
  while ((m = reDmgFlatC.exec(norm)) !== null) {
    const pre = norm.slice(Math.max(0, m.index - 15), m.index + m[0].indexOf(m[1]));
    if (/\breducao\b/.test(pre)) continue;
    const pos = m.index + m[0].lastIndexOf(m[1]);
    addResult({ type: 'allDmgBonus' }, parseNum(m[1]), pos, m.index + m[0].length);
  }

  // 7. Flat hit / attack bonus: melee-specific first, then general "+2 no acerto", "-2 nos ataques"
  const reMeleeHit = /([+-]\s*\d+)(?!\s*d\d)\s+(?:no|de|em|na|para|nas?|nos?)\s+(?:(?:rolagens?|testes?)\s+de\s+)?ataques?\s+corpo[\s-]a[\s-]corpo\b/g;
  while ((m = reMeleeHit.exec(norm)) !== null) {
    addResult({ type: 'meleeHitBonus' }, parseNum(m[1].replace(/\s+/g, '')), m.index, m.index + m[0].length);
  }
  const reHitA = /([+-]\s*\d+)(?!\s*d\d)\s+(?:no|de|em|na|para|nas?|nos?)\s+(?:(?:rolagens?|testes?)\s+de\s+)?(?:acerto|acertar|ataques?)\b(?!\s+de\s+tecnica)/g;
  while ((m = reHitA.exec(norm)) !== null) {
    addResult({ type: 'allHitBonus' }, parseNum(m[1].replace(/\s+/g, '')), m.index, m.index + m[0].length);
  }
  const reHitB = /\b(?:recebe|ganha|concede|da|adiciona|soma|bonus\s+de)\s+(?:\+\s*)?(\d+)(?!\s*d\d)\s+(?:no|de|em|para|nas?)\s+(?:(?:rolagens?|testes?)\s+de\s+)?(?:acerto|acertar|ataques?)\b(?!\s+de\s+tecnica)/g;
  while ((m = reHitB.exec(norm)) !== null) {
    const pos = m.index + m[0].lastIndexOf(m[1]);
    addResult({ type: 'allHitBonus' }, parseNum(m[1]), pos, m.index + m[0].length);
  }

  // v3.1: Detect skill cost increase BEFORE generic peMax target loop (prevents "+2 PE" false positive!)
  const reCostAddPre = /\bcusto\b[^.;]{0,36}?(?:aumenta(?:do)?\s+em\s+|\+\s*)\+?(\d+)\s*(?:pe|pontos?\s+de\s+energia|vigor)?\b/g;
  while ((m = reCostAddPre.exec(norm)) !== null) {
    addResult({ type: 'derived', target: 'extraSkillCost' }, parseNum(m[1]), m.index, m.index + m[0].length);
  }

  // --- GENERIC ATTRIBUTES, DERIVED STATS, AND SKILLS ---
  const targets = [
    // Attributes
    { re: 'forca', effect: { type: 'attr', target: 'for', raiseCap: true } },
    { re: 'destreza', effect: { type: 'attr', target: 'des', raiseCap: true } },
    { re: 'agilidade', effect: { type: 'attr', target: 'des', raiseCap: true } },
    { re: 'constituicao', effect: { type: 'attr', target: 'con', raiseCap: true } },
    { re: 'inteligencia', effect: { type: 'attr', target: 'int', raiseCap: true } },
    { re: 'sabedoria', effect: { type: 'attr', target: 'sab', raiseCap: true } },
    { re: 'carisma', effect: { type: 'attr', target: 'car', raiseCap: true } },
    // Derived stats
    { re: 'classe de armadura', effect: { type: 'derived', target: 'ca' } },
    { re: 'defesa', effect: { type: 'derived', target: 'ca' } },
    { re: 'pontos de vida por nivel', effect: { type: 'pvPerLevel' } },
    { re: 'pv por nivel', effect: { type: 'pvPerLevel' } },
    { re: 'vida por nivel', effect: { type: 'pvPerLevel' } },
    { re: 'pontos de vida maximos', effect: { type: 'derived', target: 'pvMax' } },
    { re: 'pontos de vida', effect: { type: 'derived', target: 'pvMax' } },
    { re: 'vida maxima', effect: { type: 'derived', target: 'pvMax' } },
    { re: 'maximo de energia amaldicoada', effect: { type: 'derived', target: 'peMax' } },
    { re: 'maximo de energia', effect: { type: 'derived', target: 'peMax' } },
    { re: 'pontos de energia amaldicoada', effect: { type: 'derived', target: 'peMax' } },
    { re: 'pontos de energia', effect: { type: 'derived', target: 'peMax' } },
    { re: 'energia amaldicoada', effect: { type: 'derived', target: 'peMax' } },
    { re: 'pontos de vigor', effect: { type: 'derived', target: 'vigorBonus' } },
    { re: 'vigor', effect: { type: 'derived', target: 'vigorBonus' } },
    { re: 'movimento', effect: { type: 'derived', target: 'movimento' } },
    { re: 'deslocamento', effect: { type: 'derived', target: 'movimento' } },
    { re: 'iniciativa', effect: { type: 'derived', target: 'iniciativa' } },
    { re: 'atencao', effect: { type: 'derived', target: 'atencao' } },
    { re: 'acerto de tecnica', effect: { type: 'derived', target: 'techHitBonus' } },
    { re: 'cd de tecnica', effect: { type: 'derived', target: 'cdBonus' } },
    { re: 'cd das suas habilidades', effect: { type: 'derived', target: 'cdBonus' } },
    { re: 'dificuldade', effect: { type: 'derived', target: 'cdBonus' } },
    { re: 'espacos de inventario', effect: { type: 'derived', target: 'espacosMax' } },
    { re: 'espacos', effect: { type: 'derived', target: 'espacosMax' } },
    { re: 'integridade da alma', effect: { type: 'derived', target: 'integridadeMax' } },
    { re: 'integridade', effect: { type: 'derived', target: 'integridadeMax' } },
    // Short codes
    { re: 'ca', effect: { type: 'derived', target: 'ca' } },
    { re: 'pv', effect: { type: 'derived', target: 'pvMax' } },
    { re: 'pe', effect: { type: 'derived', target: 'peMax' } },
    { re: 'cd', effect: { type: 'derived', target: 'cdBonus' } },
    { re: 'for', effect: { type: 'attr', target: 'for', raiseCap: true }, strictSign: true },
    { re: 'des', effect: { type: 'attr', target: 'des', raiseCap: true }, strictSign: true },
    { re: 'con', effect: { type: 'attr', target: 'con', raiseCap: true }, strictSign: true },
    { re: 'int', effect: { type: 'attr', target: 'int', raiseCap: true }, strictSign: true },
    { re: 'sab', effect: { type: 'attr', target: 'sab', raiseCap: true }, strictSign: true },
    { re: 'car', effect: { type: 'attr', target: 'car', raiseCap: true }, strictSign: true },
    { re: 'vida', effect: { type: 'derived', target: 'pvMax' } },
    { re: 'energia', effect: { type: 'derived', target: 'peMax' } },
    { re: 'alma', effect: { type: 'derived', target: 'integridadeMax' } }
  ];

  SKILLS_DEF.forEach(s => {
    const clean = normalizePt(s.name).replace(/\([^)]*\)/g, '').trim();
    if (clean && clean !== 'oficio') {
      targets.push({ re: clean, effect: { type: 'skillBonus', target: s.name } });
    }
  });
  targets.sort((a, b) => b.re.length - a.re.length);

  const numPat = '([+-]\\s*\\d+(?:[.,]\\d+)?)';
  const absNumPat = '(\\d+(?:[.,]\\d+)?)';

  for (const t of targets) {
    const tr = t.re.replace(/\s+/g, '\\s+');
    const unitPat = (t.effect.target === 'movimento') ? '(?:\\s*(?:m|metros?))?' : '';
    const notCostBefore = '(?<!custo\\s+)(?<!gasta\\s+)(?<!gastar\\s+)(?<!paga\\s+)(?<!pagar\\s+)(?<!consome\\s+)(?<!alcance\\s+)(?<!area\\s+)(?<!ate\\s+)';
    const notDamageAfter = '(?!\\s*d\\d)';

    // Pattern A: "+5 (em/de/na/no/para/a/o) [sua/seu] <stat>"
    const reA = new RegExp(`${notCostBefore}${numPat}${unitPat}${notDamageAfter}\\s+(?:pontos?\\s+de\\s+)?(?:em|de|na|no|nas|nos|para|a|o)?\\s*(?:sua|seu|seus|suas)?\\s*(?:valor\\s+de\\s+)?\\b${tr}\\b`, 'g');
    while ((m = reA.exec(norm)) !== null) {
      const ctx = norm.slice(Math.max(0, m.index - 14), m.index);
      if (/\b(custo|gasta|gastar|gasto|paga|pagar|consome|alcance|area|dano)\s*$/.test(ctx)) continue;
      if (t.effect.target === 'peMax' && /\b(custo|gasto|gasta|aumenta(?:do)?\s+o\s+custo)\b/.test(norm.slice(Math.max(0, m.index - 32), m.index + m[0].length + 12))) continue;
      addResult(t.effect, parseNum(m[1].replace(/\s+/g, '')), m.index, m.index + m[0].length);
    }

    // Pattern B: "<stat> +5"
    const reB = new RegExp(`\\b${tr}\\b\\s*(?:em\\s+|\\:\\s*)?${numPat}${unitPat}${notDamageAfter}(?![a-z])`, 'g');
    while ((m = reB.exec(norm)) !== null) {
      addResult(t.effect, parseNum(m[1].replace(/\s+/g, '')), m.index, m.index + m[0].length);
    }

    if (t.strictSign) continue;

    // Pattern C: "aumenta/concede/da/ganha/recebe/soma/adiciona <stat> em 5"
    const reC = new RegExp(`\\b(aumenta|aumentar|eleva|ganha|recebe|concede|da|adiciona|soma)\\b[^.;,]{0,24}?\\b${tr}\\b\\s+em\\s+(?:\\+\\s*)?${absNumPat}${unitPat}`, 'g');
    while ((m = reC.exec(norm)) !== null) {
      const pos = m.index + m[0].lastIndexOf(m[2]);
      addResult(t.effect, parseNum(m[2]), pos, m.index + m[0].length);
    }

    // Pattern D: "aumenta/concede/da/ganha/recebe em 5 <stat>"
    const reD = new RegExp(`\\b(aumenta|aumentar|eleva|ganha|recebe|concede|da|adiciona|soma|bonus\\s+de)\\b[^.;,]{0,12}?\\bem\\s+(?:\\+\\s*)?${absNumPat}${unitPat}\\s+(?:pontos?\\s+de\\s+)?(?:em|de|na|no|a|o)?\\s*(?:sua|seu|seus|suas)?\\s*\\b${tr}\\b`, 'g');
    while ((m = reD.exec(norm)) !== null) {
      const pos = m.index + m[0].lastIndexOf(m[2]);
      addResult(t.effect, parseNum(m[2]), pos, m.index + m[0].length);
    }

    // Pattern E: "penalidade/reduz/diminui de -3 / em 3 ... <stat>"
    const reE = new RegExp(`\\b(penalidade|reduz|diminui)\\b[^.;,]{0,20}?\\b(?:de|em)\\s+-?${absNumPat}${unitPat}\\s+(?:em|de|na|no|a|o)?\\s*(?:sua|seu)?\\s*\\b${tr}\\b`, 'g');
    while ((m = reE.exec(norm)) !== null) {
      const pos = m.index + m[0].lastIndexOf(m[2]);
      addResult(t.effect, -Math.abs(parseNum(m[2])), pos, m.index + m[0].length);
    }
    const reE2 = new RegExp(`\\b(reduz|diminui|reduzir)\\b[^.;,]{0,16}?\\b${tr}\\b\\s+em\\s+-?${absNumPat}${unitPat}`, 'g');
    while ((m = reE2.exec(norm)) !== null) {
      const pos = m.index + m[0].lastIndexOf(m[2]);
      addResult(t.effect, -Math.abs(parseNum(m[2])), pos, m.index + m[0].length);
    }

    // Pattern E3: "<stat> (é) (reduzido/diminuido/reduz/diminui) (em/de) 4"
    const reE3 = new RegExp(`\\b${tr}\\b[^.;,]{0,22}?\\b(?:e\\s+)?(?:reduzido|diminuido|reduz|diminui)\\s+(?:em|de)\\s+${absNumPat}${unitPat}`, 'g');
    while ((m = reE3.exec(norm)) !== null) {
      const pos = m.index + m[0].lastIndexOf(m[1]);
      addResult(t.effect, -Math.abs(parseNum(m[1])), pos, m.index + m[0].length);
    }

    // Pattern F: "da/concede/recebe/ganha 5 de <stat>" (and chained "e 2 de defesa")
    const reF = new RegExp(`\\b(da|concede|recebe|ganha|fornece|bonus\\s+de)\\s+(?:um\\s+)?(?:\\+\\s*)?${absNumPat}${unitPat}\\s+(?:pontos?\\s+)?(?:de|em|na|no)\\s+(?:sua|seu)?\\s*\\b${tr}\\b`, 'g');
    while ((m = reF.exec(norm)) !== null) {
      if (t.effect.target === 'peMax' && /\b(gasta|custo|recupera)\b/.test(m[0])) continue;
      const pos = m.index + m[0].lastIndexOf(m[2]);
      addResult(t.effect, parseNum(m[2]), pos, m.index + m[0].length);
    }
    const reF2 = new RegExp(`\\b(da|concede|recebe|ganha|fornece)\\b[^.;]{0,32}?\\be\\s+(?:\\+\\s*)?${absNumPat}${unitPat}\\s+(?:pontos?\\s+)?(?:de|em|na|no)\\s+(?:sua|seu)?\\s*\\b${tr}\\b`, 'g');
    while ((m = reF2.exec(norm)) !== null) {
      if (t.effect.target === 'peMax' && /\b(gasta|custo|recupera)\b/.test(m[0])) continue;
      const pos = m.index + m[0].lastIndexOf(m[2]);
      addResult(t.effect, parseNum(m[2]), pos, m.index + m[0].length);
    }
  }

  // Condition / debuff phrases (v3.1 custom conditions)
  if (/\b(?:imovel|(?:movimento|deslocamento)\s*(?:reduzido\s+a|se\s+torna|=|:)?\s*0\s*m?)\b/.test(norm)) {
    found.push({ type: 'setMoveZero', autoDetected: true });
  } else if (/\b(?:deslocamento|movimento)\s+(?:reduzido\s+a|cai\s+para\s+a?)\s+metade\b|\bmetade\s+do\s+(?:movimento|deslocamento)\b|\blento\b/.test(norm)) {
    found.push({ type: 'halveMove', autoDetected: true });
  }
  const reAllSk = /([+-]\s*\d+)\s+(?:em|nas?|nos?)\s+(?:tod[oa]s?\s+[oa]s?\s+)?(?:testes?\s+de\s+)?(?:pericias?|habilidades?)\b/g;
  while ((m = reAllSk.exec(norm)) !== null) {
    addResult({ type: 'allSkills' }, parseNum(m[1].replace(/\s+/g, '')), m.index, m.index + m[0].length);
  }
  if (/\b(?:sem\s+rd|incapaz\s+de\s+receber\s+(?:rd|resistencia)|fragilizado)\b/.test(norm)) {
    found.push({ type: 'disableRD', autoDetected: true });
  }
  if (/\bdesvantagem\s+em\s+(?:pericias|testes)\s+fisic/.test(norm)) {
    found.push({ type: 'physicalSkillsDisadvantage', autoDetected: true });
  }
  const reCapMv = /\b(?:movimento|deslocamento)\s+(?:maximo|max\.?|limitado\s+a)?\s*(?:de\s+)?(\d+(?:[.,]\d+)?)\s*m\b/;
  const mCapMv = reCapMv.exec(norm);
  if (mCapMv && !/\+|-/.test(mCapMv[0])) {
    const val = parseNum(mCapMv[1]);
    if (val > 0 && val <= 15) found.push({ type: 'capMove', value: val, autoDetected: true });
  }

  return found;
}

// ---------------- CENTRALIZED DICE & COMBAT FORMULA ENGINE ----------------
const DIE_LADDER = [4, 6, 8, 10, 12];

function stepDieSides(sides, steps) {
  let s = parseInt(sides, 10) || 4;
  let st = parseInt(steps, 10) || 0;
  let extraDice = 0;
  let idx = DIE_LADDER.indexOf(s);
  if (idx < 0) {
    idx = DIE_LADDER.findIndex(d => d >= s);
    if (idx < 0) idx = DIE_LADDER.length - 1;
  }
  idx += st;
  if (idx >= DIE_LADDER.length) {
    extraDice = idx - (DIE_LADDER.length - 1);
    idx = DIE_LADDER.length - 1;
  }
  if (idx < 0) idx = 0;
  return { sides: DIE_LADDER[idx], extraDice };
}

// Official Livro Básico v2.0 p. 390 Damage Step Table (+3 cap → +3 flat dmg per extra step, LB p. 151)
const WEAPON_DAMAGE_LADDER = ['1', '1d2', '1d3', '1d4', '1d6', '1d8', '1d10', '1d12', '2d8', '2d10', '2d12', '3d10', '3d12'];

function stepWeaponDiceFormula(baseDice, steps) {
  const clean = String(baseDice || '').replace(/\s+/g, '').toLowerCase();
  const st = parseInt(steps, 10) || 0;
  if (!st || !clean || clean === '-') return { dice: clean, flatBonus: 0 };
  const alias = clean === '2d4' ? '1d8' : clean === '2d6' ? '1d12' : clean;
  let idx = WEAPON_DAMAGE_LADDER.indexOf(alias);
  if (idx >= 0) {
    const cappedSteps = st > 3 ? 3 : st;
    const overCapSteps = st > 3 ? (st - 3) : 0;
    let nextIdx = idx + cappedSteps;
    let ladderOverflow = 0;
    if (nextIdx >= WEAPON_DAMAGE_LADDER.length) {
      ladderOverflow = nextIdx - (WEAPON_DAMAGE_LADDER.length - 1);
      nextIdx = WEAPON_DAMAGE_LADDER.length - 1;
    }
    if (nextIdx < 0) nextIdx = 0;
    return { dice: WEAPON_DAMAGE_LADDER[nextIdx], flatBonus: (overCapSteps + ladderOverflow) * 3 };
  }
  const dm = clean.match(/^(\d+)d(\d+)$/i);
  if (dm) {
    const stepped = stepDieSides(parseInt(dm[2], 10), Math.min(st, 3));
    const overCap = st > 3 ? (st - 3) : 0;
    return { dice: `${Math.max(1, parseInt(dm[1], 10) + stepped.extraDice)}d${stepped.sides}`, flatBonus: overCap * 3 };
  }
  return { dice: clean, flatBonus: 0 };
}

function doubleDiceForCrit(formula, extraCritDice = 0) {
  const clean = String(formula || '').replace(/\s+/g, '');
  if (!clean || clean === '-') return '-';
  const tokens = clean.match(/[+-]?[^+-]+/g);
  if (!tokens) return clean;
  let firstDoubled = false;
  const out = [];
  let flat = 0;
  for (const tok of tokens) {
    const sign = tok.startsWith('-') ? -1 : 1;
    const body = tok.replace(/^[+-]/, '');
    const dm = body.match(/^(\d+)d(\d+)$/i);
    if (dm) {
      let cnt = parseInt(dm[1], 10) * 2;
      const sides = parseInt(dm[2], 10);
      if (!firstDoubled) {
        firstDoubled = true;
        cnt += Math.max(0, parseInt(extraCritDice, 10) || 0);
      }
      out.push(`${sign < 0 ? '-' : (out.length ? '+' : '')}${cnt}d${sides}`);
    } else if (/^\d+$/.test(body)) {
      flat += sign * parseInt(body, 10);
    } else {
      out.push(tok);
    }
  }
  if (!out.length) return flat ? fmtSign(flat) : '0';
  return `${out.join('')}${flat ? fmtSign(flat) : ''}`;
}

function applySingleDiceFormula(formula, opts = {}) {
  const clean = String(formula || '').replace(/\s+/g, '');
  if (!clean || clean === '-') return '-';
  const extraDice = parseInt(opts.extraDice || 0, 10);
  const dieSteps = parseInt(opts.dieSteps || 0, 10);
  let flatBonus = parseInt(opts.flatBonus || 0, 10);
  const extraTerms = Array.isArray(opts.extraTerms) ? opts.extraTerms.filter(Boolean) : [];
  const minSides = parseInt(opts.minSides || 0, 10);
  const useWeaponTable = !!opts.useWeaponTable;

  // Special handling for flat "1" base unarmed damage with official table steps (LB p. 145/390)
  let workingClean = clean;
  if (useWeaponTable && clean === '1' && dieSteps > 0) {
    const st = stepWeaponDiceFormula('1', dieSteps);
    workingClean = st.dice;
    flatBonus += st.flatBonus;
  }

  // Tokenize dice + flat numbers
  const tokens = workingClean.match(/[+-]?[^+-]+/g);
  if (!tokens) return workingClean;

  let firstDieApplied = false;
  let flatSum = flatBonus;
  const outDice = [];

  for (const tok of tokens) {
    const sign = tok.startsWith('-') ? -1 : 1;
    const body = tok.replace(/^[+-]/, '');
    const dm = body.match(/^(\d+)d(\d+)$/i);
    if (dm) {
      let count = parseInt(dm[1], 10);
      let sides = parseInt(dm[2], 10);
      if (!firstDieApplied) {
        firstDieApplied = true;
        if (minSides && sides < minSides) sides = minSides;
        if (dieSteps && !(useWeaponTable && clean === '1')) {
          if (useWeaponTable) {
            const st = stepWeaponDiceFormula(`${count}d${sides}`, dieSteps);
            const sm = st.dice.match(/^(\d+)d(\d+)$/i);
            if (sm) { count = parseInt(sm[1], 10); sides = parseInt(sm[2], 10); }
            flatSum += st.flatBonus;
          } else {
            const stepped = stepDieSides(sides, dieSteps);
            sides = stepped.sides;
            count += stepped.extraDice;
          }
        }
        count = Math.max(1, count + extraDice);
      }
      outDice.push(`${sign < 0 ? '-' : (outDice.length ? '+' : '')}${count}d${sides}`);
    } else if (/^\d+$/.test(body)) {
      flatSum += sign * parseInt(body, 10);
    } else {
      outDice.push(tok);
    }
  }
  if (!firstDieApplied && extraDice > 0 && workingClean === '1') {
    outDice.length = 0;
    outDice.push(`${1 + extraDice}d2`);
    flatSum -= 1;
  }

  for (const term of extraTerms) {
    const ct = String(term).replace(/\s+/g, '').replace(/^\+/, '');
    if (ct) outDice.push(outDice.length ? `+${ct}` : ct);
  }
  const diceStr = outDice.join('');
  if (!diceStr) return `${Math.max(1, flatSum)}`;
  return `${diceStr}${flatSum ? fmtSign(flatSum) : ''}`;
}

function applyDiceModifiers(baseFormula, opts = {}) {
  const raw = String(baseFormula || '').trim();
  if (!raw || raw === '-') return { primary: '-', secondary: '', display: '-' };
  if (raw.includes('/')) {
    const [p1, p2] = raw.split('/').map(s => s.trim());
    const primary = applySingleDiceFormula(p1, opts);
    const secondary = applySingleDiceFormula(p2, opts);
    return { primary, secondary, display: `${primary} / ${secondary}` };
  }
  const primary = applySingleDiceFormula(raw, opts);
  return { primary, secondary: '', display: primary };
}

function getManejoWeaponTraining(w, c) {
  const empty = { matched: false, steps: [false, false, false, false, false], freeCursedProp: '', instId: '' };
  if (!w || !c) return empty;
  const wId = w.id || '';
  const wNameNorm = normalizePt(w.name || '');
  const list = Array.isArray(c.originChoices?.trainingInstances?.manejo_arma) ? c.originChoices.trainingInstances.manejo_arma : [];
  for (const inst of list) {
    if (!inst) continue;
    const matchById = wId && inst.weaponId && inst.weaponId === wId;
    const matchByName = wNameNorm && inst.weaponName && normalizePt(inst.weaponName) === wNameNorm;
    if (matchById || matchByName) {
      return {
        matched: true,
        steps: Array.isArray(inst.steps) ? inst.steps.map(Boolean) : [false, false, false, false, false],
        freeCursedProp: inst.freeCursedProp || '',
        instId: inst.id || ''
      };
    }
  }
  const legTarget = c.originChoices?.trainingTargets?.manejoArma || '';
  if (legTarget && (legTarget === w.id || (wNameNorm && normalizePt(legTarget) === wNameNorm))) {
    return {
      matched: true,
      steps: Array.isArray(c.trainings?.manejo_arma) ? c.trainings.manejo_arma.map(Boolean) : [false, false, false, false, false],
      freeCursedProp: c.originChoices?.trainingTargets?.manejoFreeProp || '',
      instId: 'legacy'
    };
  }
  return empty;
}

function isMaldicaoManipActive(c) {
  if (!c) return false;
  const ov = c.originChoices?.maldicaoModeOverride;
  if (ov === true) return true;
  if (ov === false) return false;
  const names = [c.technique?.name || '', ...(Array.isArray(c.extraTechniques) ? c.extraTechniques.map(t => t?.name || '') : [])];
  return names.some(nm => {
    const nn = normalizePt(nm);
    return nn.includes('manipulacao de maldico') || nn.includes('manipulacao de maldicao');
  });
}

function computeWeaponRoll(w, c, calc) {
  const wb = calc.weaponBonuses || {};
  const manejo = getManejoWeaponTraining(w, c);
  const tma = manejo.steps;
  const rawProps = [...(w.cursedProps || []), ...(wb.globalWeaponProps || [])];
  if (manejo.matched && tma[4] && manejo.freeCursedProp && !rawProps.includes(manejo.freeCursedProp)) {
    rawProps.push(manejo.freeCursedProp);
  }
  const props = Array.from(new Set(rawProps));
  const ownedSpecs = calc.ownedSpecs || [c.spec];

  // Adaptada / Técnicas de Combate / Letalidade Cirúrgica / Auto FOR/DES (Mestre da Luta / Ágil / Arremesso)
  let skNameEff = w.skill || 'Luta';
  const wPropTokTmp = String(w.props || '').toUpperCase().split(/[|,\s]+/).filter(Boolean);
  const ocW = c.originChoices || {};
  const isTechWeapon = (ocW.combateTechWeapons || []).includes(w.id);
  const isDedicatedWeapon = (ocW.dedicatedWeapons || []).includes(w.id);
  const isUnarmed = String(w.dmg || '').startsWith('Desarmado') || w.group === 'Pugilato';
  const isMartial = /marcial/i.test(w.cat || '') || wPropTokTmp.includes('M');
  const isAgileOrThrown = wPropTokTmp.includes('F') || wPropTokTmp.includes('A') || (w.cat || '').includes('Arremesso');
  const isLutadorFlex = ownedSpecs.includes('Lutador') && (isUnarmed || isMartial);

  const rawAttrSetting = (w.attr && (w.attr === 'auto' || calc.attrs[w.attr])) ? w.attr : (isUnarmed ? 'auto' : 'for');
  let attrKey = rawAttrSetting;
  if (attrKey === 'auto') {
    const forM = calc.attrs.for?.mod ?? -5;
    const desM = calc.attrs.des?.mod ?? -5;
    if (isUnarmed || isLutadorFlex || isAgileOrThrown || attrKey === 'auto') {
      attrKey = desM > forM ? 'des' : 'for';
    } else {
      attrKey = 'for';
    }
  }
  let attrMod = calc.attrs[attrKey]?.mod ?? 0;

  if (isTechWeapon) {
    skNameEff = 'Feitiçaria';
    const intM = calc.attrs.int?.mod ?? -5;
    const sabM = calc.attrs.sab?.mod ?? -5;
    attrKey = sabM > intM ? 'sab' : 'int';
    attrMod = Math.max(intM, sabM);
  } else if (calc.hasLetalidadeCirurgica && wPropTokTmp.includes('L')) {
    const carM = calc.attrs.car?.mod ?? -5;
    const sabM = calc.attrs.sab?.mod ?? -5;
    attrKey = sabM > carM ? 'sab' : 'car';
    attrMod = Math.max(carM, sabM);
  } else if (props.includes('Adaptada')) {
    ['for', 'des', 'con'].forEach(k => {
      if ((calc.attrs[k]?.mod ?? -5) > attrMod) {
        attrMod = calc.attrs[k].mod;
        attrKey = k;
      }
    });
  }

  const sk = calc.skills[skNameEff];
  const wPropTokens = wPropTokTmp;
  const isRanged = !!w.ranged || (w.cat || '').includes('Distância') || (w.cat || '').includes('Arremesso');
  const isThrown = (w.cat || '').includes('Arremesso');
  const isTwoHandOnly = wPropTokens.includes('D');
  const isHeavy = wPropTokens.includes('P');
  const isVersatile = String(w.dmg || '').includes('/') || wPropTokens.includes('V');

  const hitBreakdown = [];
  const dmgBreakdown = [];
  const breakdown = [];
  let propHit = 0, propDmg = 0, propDice = 0, propCrit = 0;

  // Grau de Ferramenta Amaldiçoada (LB pp. 172 e 390 — cumulativo)
  const wGradeDef = (typeof WEAPON_GRADES !== 'undefined' && WEAPON_GRADES.find(g => g.id === (w.grade || 'comum'))) || null;
  if (wGradeDef && (wGradeDef.hit || wGradeDef.dmg)) {
    propHit += wGradeDef.hit;
    propDmg += wGradeDef.dmg;
    hitBreakdown.push(`Grau (${wGradeDef.name}): ${fmtSign(wGradeDef.hit)}`);
    dmgBreakdown.push(`Grau (${wGradeDef.name}): ${fmtSign(wGradeDef.dmg)}`);
    breakdown.push(`Grau ${wGradeDef.name}: ${fmtSign(wGradeDef.hit)}/${fmtSign(wGradeDef.dmg)}`);
  }

  props.forEach(p => {
    if (p === 'Precisa') { propHit += 2; hitBreakdown.push('Precisa: +2'); breakdown.push('Precisa: +2 acerto'); }
    if (p === 'Fidedigna') { propDmg += 2; dmgBreakdown.push('Fidedigna: +2'); breakdown.push('Fidedigna: +2 dano'); }
    if (p === 'Infalível') { propDmg += 2; dmgBreakdown.push('Infalível: +2'); breakdown.push('Infalível: +2 dano'); }
    if (p === 'Potente') { propDice += 1; dmgBreakdown.push('Potente: +1 dado'); breakdown.push('Potente: +1 dado'); }
    if (p === 'Certeira') { propCrit += 1; breakdown.push('Certeira: Crit -1'); }
  });

  let autoHit = wb.allHit || 0;
  let autoDmg = wb.allDmg || 0;
  let explainedAutoHit = 0;
  let explainedAutoDmg = 0;
  let autoDice = (wb.allDice || 0) + (wb.weaponDice || 0);
  let autoDieSteps = wb.dieSteps || 0;
  // Manejo de Arma (1ª etapa) concede Maestria automaticamente se a arma não possuir
  const grantedMaestriaByManejo = !!(manejo.matched && tma[0] && w.hasMaestria === false);
  const effectiveHasMaestria = (w.hasMaestria !== false) || grantedMaestriaByManejo;

  // Golpes Potentes (Esp. Combate): só aplica se possuir maestria na arma (LB p. 75)
  if (wb.maestriaOnlyDieSteps && effectiveHasMaestria) {
    autoDieSteps += wb.maestriaOnlyDieSteps;
    dmgBreakdown.push(`Golpes Potentes (Maestria): ${fmtSign(wb.maestriaOnlyDieSteps)} passo`);
  }

  const gMap = wb.groups || {};
  const gDice = wb.groupDice || {};
  const gSteps = wb.groupDieSteps || {};
  const tSteps = wb.typeDieSteps || {};
  if (w.group && gMap[w.group]) { autoHit += gMap[w.group].hit || 0; autoDmg += gMap[w.group].dmg || 0; }
  if (isThrown && gMap.arremesso) { autoHit += gMap.arremesso.hit || 0; autoDmg += gMap.arremesso.dmg || 0; }
  if ((w.cat || '').includes('Distância') && gMap.distancia) { autoHit += gMap.distancia.hit || 0; autoDmg += gMap.distancia.dmg || 0; }

  if (w.group && gDice[w.group]) { autoDice += gDice[w.group]; breakdown.push(`${w.group}: ${fmtSign(gDice[w.group])} dado(s)`); }
  if (isThrown && gDice.arremesso) { autoDice += gDice.arremesso; breakdown.push(`Arremesso: ${fmtSign(gDice.arremesso)} dado(s)`); }
  if (w.group && gSteps[w.group]) { autoDieSteps += gSteps[w.group]; breakdown.push(`${w.group}: ${fmtSign(gSteps[w.group])} passo`); }
  if (isThrown && gSteps.arremesso) { autoDieSteps += gSteps.arremesso; breakdown.push(`Arremesso: ${fmtSign(gSteps.arremesso)} passo`); }
  const wTypeLow = String(w.type || '').toLowerCase();
  Object.entries(tSteps).forEach(([tpName, st]) => {
    if (st && wTypeLow.includes(String(tpName).toLowerCase())) {
      autoDieSteps += st;
      breakdown.push(`${tpName}: ${fmtSign(st)} passo`);
    }
  });

  // Combat Styles: Duelista (1M melee) & Massivo (2M / Pesada)
  let primaryStyleDmg = 0;
  let secondaryStyleDmg = 0;
  if (wb.duelistBonus > 0 && !isRanged && !isTwoHandOnly) {
    autoHit += wb.duelistBonus;
    explainedAutoHit += wb.duelistBonus;
    primaryStyleDmg += wb.duelistBonus;
    hitBreakdown.push(`Estilo do Duelista: +${wb.duelistBonus}`);
    dmgBreakdown.push(`Estilo do Duelista: +${wb.duelistBonus}`);
    breakdown.push(`Estilo do Duelista (1M): +${wb.duelistBonus} acerto/dano`);
  }
  if (wb.massiveDmg > 0) {
    if (isHeavy || isTwoHandOnly) {
      primaryStyleDmg += wb.massiveDmg;
      dmgBreakdown.push(`Estilo Massivo: +${wb.massiveDmg}`);
      breakdown.push(`Estilo Massivo: +${wb.massiveDmg} dano`);
    } else if (isVersatile) {
      secondaryStyleDmg += wb.massiveDmg;
      breakdown.push(`Estilo Massivo (2M): +${wb.massiveDmg} dano`);
    }
  }

  let baseDmg = String(w.dmg || '1').trim();
  let extraUnarmedFlat = 0;
  let minSides = 0;
  const extraTerms = [...(wb.extraDiceTerms || [])];
  if (isUnarmed) {
    autoDice += wb.unarmedDice || 0;
    if (wb.unarmedFlat) {
      extraUnarmedFlat += wb.unarmedFlat;
      dmgBreakdown.push(`Caminho da Mão Vazia / Bônus Desarm.: +${wb.unarmedFlat}`);
      breakdown.push(`Bônus Desarmado (Maestria/Efeitos): +${wb.unarmedFlat}`);
    }
    minSides = wb.unarmedDieMin || 0;
    if (wb.unarmedCritBonus) { propCrit += wb.unarmedCritBonus; breakdown.push(`Crit Desarmado: -${wb.unarmedCritBonus}`); }
  }
  if (baseDmg.startsWith('Desarmado')) {
    const plus = baseDmg.includes('+') ? parseInt(baseDmg.split('+')[1] || '0', 10) : 0;
    extraUnarmedFlat += plus;
    const lutLv = calc.specLevels?.['Lutador'] || 0;
    const uLv = calc.level || lutLv || 1;
    const dieRank = (d) => ({ '1': 1, '1d4': 4, '1d6': 6, '1d8': 8, '1d10': 10, '2d6': 12, '2d8': 16 }[d] || 1);
    // Opção A aprovada: dano desarmado base padrão 1d4 + mod (ou 1 literal p. 145 se c.unarmedLiteralRule = true)
    const defaultUnarmedBase = c.unarmedLiteralRule ? '1' : '1d4';
    const lutDie = lutLv >= 1 ? (uLv >= 17 ? '2d8' : uLv >= 13 ? '2d6' : uLv >= 9 ? '1d10' : uLv >= 5 ? '1d8' : '1d6') : defaultUnarmedBase;
    const pdDie = calc.hasPunhosDestruidores ? (uLv >= 17 ? '2d8' : uLv >= 14 ? '2d6' : uLv >= 10 ? '1d10' : uLv >= 6 ? '1d8' : '1d6') : defaultUnarmedBase;
    baseDmg = dieRank(pdDie) > dieRank(lutDie) ? pdDie : lutDie;
    // Manopla equipada (LB p. 148): eleva desarmado para 1d6 ou +1 passo se já maior
    const hasManopla = (c.weapons || []).some(wx => wx && wx.equipped && /\bmanopla\b/i.test(wx.name || ''))
      || (c.inventory || []).some(it => it && it.equipped && /\bmanopla\b/i.test(it.name || ''));
    if (hasManopla) {
      if (dieRank(baseDmg) <= 4) {
        baseDmg = '1d6';
        dmgBreakdown.push('Manopla: base 1d6');
        breakdown.push('Manopla: base 1d6');
      } else {
        autoDieSteps += 1;
        dmgBreakdown.push('Manopla: +1 passo');
        breakdown.push('Manopla: +1 passo');
      }
    }
    // Soco Inglês equipado (LB p. 148): 1d4 base se ≤1 + 1d4 a cada 2 pontos de mod FOR
    const hasSocoIngles = (c.weapons || []).some(wx => wx && wx.equipped && /soco\s+ingl[êe]s/i.test(wx.name || ''))
      || (c.inventory || []).some(it => it && it.equipped && /soco\s+ingl[êe]s/i.test(it.name || ''));
    if (hasSocoIngles) {
      if (baseDmg === '1') baseDmg = '1d4';
      const sExtra = Math.floor(Math.max(0, calc.attrs.for?.mod || 0) / 2);
      if (sExtra > 0) {
        extraTerms.push(`${sExtra}d4`);
        dmgBreakdown.push(`Soco Inglês: +${sExtra}d4`);
        breakdown.push(`Soco Inglês: +${sExtra}d4`);
      }
    }
    // Treino de Luta upgrades (etapas 1, 3, 4 — cumulativo, recalculando curSides a cada passo!)
    const tl = c.trainings?.luta || [];
    const getSides = (d) => d === '1' ? 1 : parseInt((String(d).match(/d(\d+)/) || [])[1] || '4', 10);
    if (tl[0]) {
      if (Math.max(getSides(baseDmg), minSides) >= 4) {
        extraUnarmedFlat += 1;
        dmgBreakdown.push('Treino de Luta (1ª): +1');
        breakdown.push('Treino de Luta (1ª): +1');
      } else {
        baseDmg = '1d4';
        minSides = Math.max(minSides, 4);
      }
    }
    if (tl[2]) {
      if (Math.max(getSides(baseDmg), minSides) >= 6) {
        extraUnarmedFlat += 2;
        dmgBreakdown.push('Treino de Luta (3ª): +2');
        breakdown.push('Treino de Luta (3ª): +2');
      } else {
        baseDmg = '1d6';
        minSides = Math.max(minSides, 6);
      }
    }
    if (tl[3]) {
      if (Math.max(getSides(baseDmg), minSides) >= 8) {
        extraUnarmedFlat += 2;
        dmgBreakdown.push('Treino de Luta (4ª): +2');
        breakdown.push('Treino de Luta (4ª): +2');
      } else {
        baseDmg = '1d8';
        minSides = Math.max(minSides, 8);
      }
    }
    if (wb.unarmedOverride?.dmg) {
      baseDmg = wb.unarmedOverride.dmg;
      dmgBreakdown.push(`Modo/Transformação: ${wb.unarmedOverride.dmg} ${wb.unarmedOverride.dmgType || ''}`);
      breakdown.push(`Transformação: ${wb.unarmedOverride.dmg} ${wb.unarmedOverride.dmgType || ''}`);
    }
  }
  // Dedicação em Arma (+1 passo de dado)
  if (isDedicatedWeapon) {
    autoDieSteps += 1;
    dmgBreakdown.push('Dedicação em Arma: +1 passo');
    breakdown.push('Dedicação em Arma: +1 passo');
  }
  // Treino: Manejo de Arma (multi-instância + match robusto por ID ou nome normalizado)
  if (manejo.matched) {
    if (tma[0]) {
      if (grantedMaestriaByManejo) {
        hitBreakdown.push('Manejo de Arma (1ª): concede Maestria');
        breakdown.push('Manejo de Arma (1ª): concede Maestria');
      } else {
        autoHit += 1; explainedAutoHit += 1;
        autoDmg += 1; explainedAutoDmg += 1;
        hitBreakdown.push('Manejo de Arma (1ª): +1');
        dmgBreakdown.push('Manejo de Arma (1ª): +1');
        breakdown.push('Manejo de Arma (1ª): +1/+1');
      }
    }
    if (tma[2]) {
      autoHit += 1; explainedAutoHit += 1;
      autoDmg += 2; explainedAutoDmg += 2;
      hitBreakdown.push('Manejo de Arma (3ª): +1');
      dmgBreakdown.push('Manejo de Arma (3ª): +2');
      breakdown.push('Manejo de Arma (3ª): +1/+2');
    }
    if (tma[4] && manejo.freeCursedProp) {
      breakdown.push(`Manejo Completo: +${manejo.freeCursedProp}`);
    }
  }
  // Melee & Firearm & Power Attack toggles + v3.0 meleeHitBonus (e.g. Caído -5 CaC)
  if (!isRanged && wb.meleeHit) {
    autoHit += wb.meleeHit; explainedAutoHit += wb.meleeHit;
    hitBreakdown.push(`Condição / CaC: ${fmtSign(wb.meleeHit)}`);
    breakdown.push(`Acerto Corpo-a-corpo: ${fmtSign(wb.meleeHit)}`);
  }
  if (!isRanged && wb.meleeDice) {
    autoDice += wb.meleeDice;
    breakdown.push(`Corpo-a-corpo: +${wb.meleeDice} dado(s)`);
  }
  if (isRanged && wb.rangedPowerAttack) {
    autoHit -= 5; explainedAutoHit -= 5;
    autoDmg += 10; explainedAutoDmg += 10;
    hitBreakdown.push('Atirador Preciso: -5');
    dmgBreakdown.push('Atirador Preciso: +10');
    breakdown.push('Atirador Preciso: -5 acerto / +10 dano');
  }
  if (wb.correrEAtirar && w.group === 'Tiro') {
    autoDice += 1;
    breakdown.push('Correr e Atirar: +1 dado (arma de fogo)');
  }
  if (props.includes('Longa')) {
    breakdown.push(isRanged ? 'Longa: +9m alcance' : 'Longa: +1,5m alcance');
  }
  if (props.includes('Mira') && isRanged) {
    breakdown.push('Mira: +12m alcance');
  }
  const wNameNorm = normalizePt(w.name || '');
  if (wNameNorm === 'nuvem brincalhona') {
    const nuvemDice = Math.floor(Math.max(0, calc.attrs.for?.mod || 0) / 2);
    if (nuvemDice > 0) {
      autoDice += nuvemDice;
      dmgBreakdown.push(`Nuvem Brincalhona (⌊FOR/2⌋): +${nuvemDice} dado(s)`);
      breakdown.push(`Potência Incomparável: +${nuvemDice} dado(s)`);
    }
  }

  // Combate Amaldiçoado (Especialista em Técnica): usa skNameEff (fix v2.8 p/ Técnicas de Combate!)
  if (calc.hasCombateAmaldicoado && skNameEff === 'Feitiçaria') {
    const caVal = calc.maestria || 2;
    autoDmg += caVal;
    explainedAutoDmg += caVal;
    dmgBreakdown.push(`Combate Amaldiçoado (Maestria): +${caVal}`);
    breakdown.push(`Combate Amaldiçoado: +${caVal} dano`);
  }

  // Optional table-rule toggle per weapon: add Maestria to damage
  if (w.addMaestriaToDmg && effectiveHasMaestria) {
    const mVal = calc.maestria || 2;
    autoDmg += mVal;
    explainedAutoDmg += mVal;
    dmgBreakdown.push(`Maestria no Dano (opcional): +${mVal}`);
    breakdown.push(`Maestria no Dano: +${mVal}`);
  }

  const customHit = parseInt(w.customBonusHit || 0, 10);
  const customDmg = parseInt(w.customBonusDmg || 0, 10);
  const customDice = parseInt(w.customBonusDice || 0, 10);

  // Aura Elemental, Aura Elemental Aprimorada, Afinidade Ampliada, Absorção Elemental & v3.0 Sintonizada/Lâmina da Totalidade
  const tunedElem = c.weaponElementTune?.[w.id] || '';
  let effectiveType = (tunedElem && (wNameNorm === 'lamina da totalidade' || props.includes('Elemental') || props.includes('Sintonizada'))) ? tunedElem : (w.type || '-');
  if (props.includes('Sintonizada') && baseDmg !== '-') {
    const auraMatch = calc.aura?.active && calc.aura.element && (!tunedElem || normalizePt(calc.aura.element) === normalizePt(tunedElem));
    if (tunedElem || auraMatch) {
      propDice += 1;
      dmgBreakdown.push(`Sintonizada (${tunedElem || calc.aura.element}): +1 dado`);
      breakdown.push(`Sintonizada (${tunedElem || calc.aura.element}): +1 dado`);
    }
  }
  if (calc.aura?.active && baseDmg !== '-') {
    if (calc.aura.element) {
      effectiveType = `${calc.aura.element} (Aura)`;
    }
    if (calc.aura.aprimorada && calc.aura.bonusDie) {
      extraTerms.push(calc.aura.bonusDie);
      dmgBreakdown.push(`Aura Elemental Aprim.: +${calc.aura.bonusDie}`);
      breakdown.push(`Aura Elemental Aprimorada (${calc.aura.element}): +${calc.aura.bonusDie}`);
    }
    if ((calc.aura.afinidades || []).some(el => normalizePt(el) === normalizePt(calc.aura.element || ''))) {
      const afVal = 1 + (calc.aptLevels?.energia || 0);
      autoDmg += afVal;
      explainedAutoDmg += afVal;
      dmgBreakdown.push(`Afinidade (${calc.aura.element}): +${afVal}`);
      breakdown.push(`Afinidade Ampliada (${calc.aura.element}): +${afVal}`);
    }
  }
  if (calc.aura?.absorcaoDice && baseDmg !== '-') {
    extraTerms.push(calc.aura.absorcaoDice);
    breakdown.push(`Absorção Elemental: +${calc.aura.absorcaoDice}`);
  }
  if (calc.concentrarAura?.bonusDice && baseDmg !== '-') {
    extraTerms.push(calc.concentrarAura.bonusDice);
    breakdown.push(`Concentrar Aura (${calc.concentrarAura.disabledList.length}): +${calc.concentrarAura.bonusDice} Força`);
  }
  if (!isRanged && wb.meleeExtraTerms?.length && baseDmg !== '-') {
    extraTerms.push(...wb.meleeExtraTerms);
    breakdown.push(`Revestimento Corpo-a-corpo: +${wb.meleeExtraTerms.join(' +')}`);
  }
  if (wb.weaponExtraTerms?.length && baseDmg !== '-') {
    extraTerms.push(...wb.weaponExtraTerms);
    breakdown.push(`Imbuir Arma: +${wb.weaponExtraTerms.join(' +')}`);
  }
  if (wb.imobilizacaoDie && baseDmg !== '-') {
    extraTerms.push(wb.imobilizacaoDie);
    breakdown.push(`Téc. Imobilização: +${wb.imobilizacaoDie}`);
  }
  if (wb.unarmedOverride?.dmgType && baseDmg !== '-' && !calc.aura?.active && String(w.dmg || '').startsWith('Desarmado')) {
    effectiveType = wb.unarmedOverride.dmgType;
  }

  // Independent damage attribute (optional override via w.dmgAttr)
  const rawDmgAttrSetting = (w.dmgAttr && w.dmgAttr !== 'same' && calc.attrs[w.dmgAttr]) ? w.dmgAttr : 'same';
  const dmgAttrKey = rawDmgAttrSetting === 'same' ? attrKey : rawDmgAttrSetting;
  const dmgAttrMod = calc.attrs[dmgAttrKey]?.mod ?? attrMod;

  // Hit bonus calculation (LB pp. 144 & 324): swap skill's base attribute mod for weapon's actual attrMod; without maestria, keep half-level & non-maestria bonuses!
  let hitBase = attrMod;
  if (effectiveHasMaestria && sk) {
    const skOrigAttrMod = calc.attrs[sk.attr]?.mod ?? 0;
    const skWithoutAttr = sk.total - skOrigAttrMod;
    hitBase = skWithoutAttr + attrMod;
    hitBreakdown.unshift(`${skNameEff} s/ atrib. (${fmtSign(skWithoutAttr)})`, `${attrKey.toUpperCase()}: ${fmtSign(attrMod)}`);
  } else if (sk) {
    const skOrigAttrMod = calc.attrs[sk.attr]?.mod ?? 0;
    const skNoMaestriaNoAttr = sk.total - (sk.mBonus || 0) - (sk.eBonus || 0) - skOrigAttrMod;
    hitBase = skNoMaestriaNoAttr + attrMod;
    hitBreakdown.unshift(`${skNameEff} s/ Maestria (${fmtSign(skNoMaestriaNoAttr)})`, `${attrKey.toUpperCase()}: ${fmtSign(attrMod)}`);
  } else {
    hitBreakdown.unshift(`Sem Maestria (${attrKey.toUpperCase()}): ${fmtSign(attrMod)}`);
  }
  const remAutoHit = autoHit - explainedAutoHit;
  const remAutoDmg = autoDmg - explainedAutoDmg;
  if (remAutoHit) hitBreakdown.push(`Auto/Efeitos: ${fmtSign(remAutoHit)}`);
  if (customHit) hitBreakdown.push(`Manual: ${fmtSign(customHit)}`);

  dmgBreakdown.unshift(`Base: ${baseDmg}`, `${dmgAttrKey.toUpperCase()}: ${fmtSign(dmgAttrMod)}`);
  if (autoDice) breakdown.push(`Auto/Efeitos: ${fmtSign(autoDice)} dado(s)`);
  if (customDice) breakdown.push(`Arma Manual: ${fmtSign(customDice)} dado(s)`);
  if (remAutoDmg) { dmgBreakdown.push(`Auto Dano: ${fmtSign(remAutoDmg)}`); breakdown.push(`Auto Dano: ${fmtSign(remAutoDmg)}`); }
  if (customDmg) dmgBreakdown.push(`Manual: ${fmtSign(customDmg)}`);
  if (autoDieSteps) breakdown.push(`Passo de Dado: ${fmtSign(autoDieSteps)}`);
  if (wb.extraDiceTerms?.length) breakdown.push(`Extra: +${wb.extraDiceTerms.join(' +')}`);

  const hitBonus = hitBase + propHit + autoHit + customHit;
  const baseDmgMod = dmgAttrMod + propDmg + autoDmg + extraUnarmedFlat + customDmg;
  const crit = clamp((parseInt(w.crit || 20, 10)) - propCrit - (wb.critBonus || 0), 1, 20);
  const critExtraDice = (wb.critExtraDice || 0) + (props.includes('Destruidora') ? 1 : 0);

  const commonOpts = {
    extraDice: propDice + autoDice + customDice,
    dieSteps: autoDieSteps,
    extraTerms,
    minSides,
    useWeaponTable: true
  };
  let autoRes;
  if (baseDmg.includes('/')) {
    const [p1, p2] = baseDmg.split('/').map(s => s.trim());
    const primary = applySingleDiceFormula(p1, { ...commonOpts, flatBonus: baseDmgMod + primaryStyleDmg });
    const secondary = applySingleDiceFormula(p2, { ...commonOpts, flatBonus: baseDmgMod + secondaryStyleDmg });
    autoRes = { primary, secondary, display: `${primary} / ${secondary}` };
  } else {
    const primary = baseDmg === '-' ? '-' : applySingleDiceFormula(baseDmg, { ...commonOpts, flatBonus: baseDmgMod + primaryStyleDmg });
    autoRes = { primary, secondary: '', display: primary };
  }

  const manual = String(w.manualDmgOverride || '').trim();
  const isManual = manual.length > 0;
  const finalDmg = isManual ? manual : autoRes.primary;
  return {
    hitBonus,
    dmgFormula: finalDmg,
    critDmgFormula: finalDmg === '-' ? '-' : doubleDiceForCrit(finalDmg, critExtraDice),
    secondaryDmgFormula: isManual ? '' : autoRes.secondary,
    displayDmg: isManual ? manual : autoRes.display,
    autoDmgFormula: autoRes.display,
    effectiveType,
    crit,
    attrKey,
    dmgAttrKey,
    hasCustomDmgAttr: dmgAttrKey !== attrKey,
    rawAttrSetting,
    rawDmgAttrSetting,
    skillUsed: skNameEff,
    hasMaestria: effectiveHasMaestria,
    grantedMaestriaByManejo,
    manejoInfo: {
      matched: manejo.matched,
      steps: tma,
      grantedMaestria: grantedMaestriaByManejo,
      hasStep2D10: !!(manejo.matched && tma[1]),
      hasStep4Crit: !!(manejo.matched && tma[3]),
      hasComplete: !!(manejo.matched && tma[4]),
      freeCursedProp: (manejo.matched && tma[4]) ? (manejo.freeCursedProp || '') : ''
    },
    critExtraDice,
    propsEffective: props,
    soulBladeDmg: wNameNorm === 'katana divisora de almas'
      ? `2d8${Math.max(calc.attrs.for?.mod || 0, calc.attrs.des?.mod || 0) ? fmtSign(Math.max(calc.attrs.for?.mod || 0, calc.attrs.des?.mod || 0)) : ''}`
      : '',
    hasArmazenadora: props.includes('Armazenadora'),
    hasElementTune: wNameNorm === 'lamina da totalidade' || props.includes('Sintonizada') || props.includes('Elemental'),
    hasVeuDaNoite: wNameNorm === 'veu da noite',
    hasDrenadora: props.includes('Drenadora'),
    hasHarmonizada: props.includes('Harmonizada'),
    isManual,
    hitBreakdown,
    dmgBreakdown,
    breakdown
  };
}

function getTechObjById(c, techId) {
  if (!techId || techId === 'primary') return c.technique || {};
  const found = (c.extraTechniques || []).find(t => t && t.id === techId);
  return found || c.technique || {};
}

function computeTechSkillDamage(sk, c, calc) {
  let base = String(sk.dmg || '').trim();
  const manual = String(sk.manualDmgOverride || '').trim();
  const wb = calc.weaponBonuses || {};
  const linkedTech = getTechObjById(c, sk.techId);
  const kAttr = linkedTech?.keyAttr || c.technique?.keyAttr || 'int';
  const breakdown = [];
  if (normalizePt(sk.name || '') === 'toque transfigurador' && (calc.tech?.toqueTier || 0) > 0) {
    const tTier = calc.tech.toqueTier;
    const tMod = calc.attrs[kAttr]?.mod || 0;
    base = tTier >= 3 ? `3d10${fmtSign(tMod * 2)}` : tTier === 2 ? `3d6${fmtSign(tMod)}` : `1d10${fmtSign(tMod)}`;
    breakdown.push(`Transfiguração Aprimorada (Tier ${tTier})`);
  }

  const _emptyResMode = sk.resourceActionMode || (/curativa\s*\(pv\s*temp/i.test(sk.type || '') ? 'healOverflowTemp' : /^pv\s*tempor/i.test(sk.type || '') ? 'pvTemp' : /^pe\s*tempor/i.test(sk.type || '') ? 'peTemp' : /curativa/i.test(sk.type || '') ? 'heal' : '');
  if (!base && !manual) {
    return { dmgFormula: '', autoDmgFormula: '', isManual: false, isResourceSkill: !!_emptyResMode, resourceMode: _emptyResMode, breakdown: [] };
  }
  const lv = parseInt(sk.level || 0, 10);
  const resMode = sk.resourceActionMode || (/curativa\s*\(pv\s*temp/i.test(sk.type || '') ? 'healOverflowTemp' : /^pv\s*tempor/i.test(sk.type || '') ? 'pvTemp' : /^pe\s*tempor/i.test(sk.type || '') ? 'peTemp' : /curativa/i.test(sk.type || '') ? 'heal' : '');
  const isResourceSkill = !!resMode;
  const isDamageSkill = !isResourceSkill && (/dano|marcial|m[áa]xima/i.test(sk.type || '') || /\d+d\d+/.test(base));
  let flatBonus = isDamageSkill ? ((wb.allDmg || 0) + (wb.techDmgFlat || 0)) : 0;
  let extraDice = isDamageSkill ? (wb.techDmgDice || 0) : 0;
  const dieSteps = isDamageSkill ? (wb.dieSteps || 0) : 0;
  const extraTerms = isDamageSkill ? (wb.extraDiceTerms || []) : [];

  if (isDamageSkill && sk.familiarMode === 'dmg') {
    extraDice += 2;
    breakdown.push('Familiaridade com Técnica: +2 dados');
  }

  // Afinidade Ampliada elemental bonus for matching technique skill descriptions
  if (isDamageSkill && (calc.aura?.afinidades || []).length) {
    const skTxt = normalizePt(`${sk.name || ''} ${sk.desc || ''}`);
    const elemSyn = {
      queimante: /queimant|fogo|chama|incendi/,
      chocante: /chocant|eletric|raio|relampag|trova/,
      congelante: /congelant|gelo|frio|geada/,
      acido: /acido|corros/,
      forca: /forca/,
      necrotico: /necrotic|morte|apodrec/,
      psiquico: /psiquic|mental/,
      radiante: /radiant|luz/,
      venenoso: /venen|toxi/
    };
    const matchedAf = calc.aura.afinidades.find(el => {
      const k = normalizePt(el);
      const rx = elemSyn[k];
      return rx ? rx.test(skTxt) : skTxt.includes(k);
    });
    if (matchedAf) {
      const afVal = 1 + (calc.aptLevels?.energia || 0);
      flatBonus += afVal;
      breakdown.push(`Afinidade Ampliada (${matchedAf}): +${afVal}`);
    }
  }

  // Especialista em Técnica: Conjuração Aprimorada & Foco: Destruição
  const tecLv = calc.specLevels?.['Especialista em Técnica'] || 0;
  if (isDamageSkill && tecLv >= 1 && lv >= 1 && /\d+d\d+/.test(base)) {
    const mod = Math.max(0, calc.attrs[kAttr]?.mod || 0);
    let conj = 0;
    if (lv <= 2) conj = mod;
    else if (lv === 3) conj = 2 * mod;
    else if (lv === 4) conj = 2 * mod + calc.level;
    else if (lv >= 5) conj = 2 * mod + 2 * calc.level;
    if (conj) { flatBonus += conj; breakdown.push(`Conjuração Aprimorada: +${conj}`); }
    if (tecLv >= 10 && c.originChoices?.focoAmaldicoado === 'Destruição') {
      const dm = base.match(/^(\d+)d\d+/i);
      const diceCnt = (dm ? parseInt(dm[1], 10) : 0) + Math.max(0, extraDice);
      const destr = calc.maestria + diceCnt;
      flatBonus += destr;
      breakdown.push(`Foco (Destruição): +${destr}`);
    }
  }
  if (extraDice) breakdown.push(`Bônus de Dados: ${fmtSign(extraDice)}`);
  if (dieSteps) breakdown.push(`Passo de Dado: ${fmtSign(dieSteps)}`);
  if (wb.allDmg && isDamageSkill) breakdown.push(`Bônus Dano: ${fmtSign(wb.allDmg)}`);
  if (wb.techDmgFlat && isDamageSkill) breakdown.push(`Bônus Dano Téc.: ${fmtSign(wb.techDmgFlat)}`);
  if (extraTerms.length) breakdown.push(`Extra: +${extraTerms.join(' +')}`);

  const isPlainNum = base && /^\d+$/.test(base.trim());
  const autoRes = base
    ? (isResourceSkill && isPlainNum ? { primary: base.trim(), display: base.trim() } : applyDiceModifiers(base, { extraDice, dieSteps, flatBonus, extraTerms }))
    : { primary: '', display: '' };
  const isManual = manual.length > 0;
  return {
    dmgFormula: isManual ? manual : autoRes.primary,
    autoDmgFormula: autoRes.display,
    isManual,
    isResourceSkill,
    resourceMode: resMode,
    breakdown
  };
}

// ---------------- SHIKIGAMI / INVOCATION AUTOMATION ENGINE ----------------
const SHIKI_GRADES = {
  '4º Grau': { idx: 1, pts: 10, maxAttr: 16, pvBase: 5, mult: 2, cost: 2, baseSlots: 2, maxExtraSlots: 1, maxActionCost: 2, minCtrlLv: 1 },
  '3º Grau': { idx: 2, pts: 15, maxAttr: 20, pvBase: 10, mult: 3, cost: 4, baseSlots: 2, maxExtraSlots: 2, maxActionCost: 4, minCtrlLv: 5 },
  '2º Grau': { idx: 3, pts: 20, maxAttr: 24, pvBase: 15, mult: 4, cost: 6, baseSlots: 3, maxExtraSlots: 3, maxActionCost: 6, minCtrlLv: 9 },
  '1º Grau': { idx: 4, pts: 30, maxAttr: 26, pvBase: 20, mult: 5, cost: 8, baseSlots: 3, maxExtraSlots: 4, maxActionCost: 8, minCtrlLv: 13 },
  'Grau Especial': { idx: 5, pts: 40, maxAttr: 30, pvBase: 30, mult: 6, cost: 12, baseSlots: 4, maxExtraSlots: 5, maxActionCost: 10, minCtrlLv: 17 }
};

// Livro Básico pp. 284–288 reference tables indexed by g.idx - 1 (0..4)
const SHIKI_ACTION_TABLES = {
  atkSingle: ['2d8', '2d12', '3d10', '4d10', '4d12'],
  atkArea: ['1d10', '2d8', '2d12', '3d12', '4d10'],
  trSingle: ['2d6', '2d10', '3d8', '3d12', '4d10'],
  trArea: ['1d8', '2d6', '2d10', '3d10', '4d8'],
  healSingle: ['2d6', '3d6', '3d10', '4d10', '5d10'],
  healArea: ['1d8', '2d8', '2d12', '3d10', '4d8'],
  tempSingle: ['2d8', '3d8', '3d12', '4d12', '5d12'],
  tempArea: ['1d10', '2d10', '2d12', '3d12', '4d10'],
  buffCa: [2, 4, 7, 10, 14],
  buffRd: [2, 4, 7, 10, 14],
  buffHit: [2, 4, 6, 8, 12],
  buffDmg: ['1d6', '1d10', '2d6', '2d8', '2d12']
};

const SHIKI_SCALE_LABELS = {
  '': 'Fixo (sem escala)',
  atkSingle: 'Ataque (Alvo Único)',
  atkArea: 'Ataque (Área/Múlt.)',
  trSingle: 'TR (Alvo Único)',
  trArea: 'TR (Área/Múlt.)',
  healSingle: 'Cura (Alvo Único)',
  healArea: 'Cura (Área/Múlt.)',
  tempSingle: 'PV Temp (Alvo Único)',
  tempArea: 'PV Temp (Área/Múlt.)',
  buffCa: 'Buff CA (+2..+14)',
  buffRd: 'Buff RD (+2..+14)',
  buffHit: 'Buff Acerto (+2..+12)',
  buffDmg: 'Buff Dano (+1d6..+2d12)'
};

function resolveItemEffects(kind, item, charSpec, shikiGrade = null) {
  if (!item) return [];
  if (item.customEffectsOverride && Array.isArray(item.effects)) {
    return item.effects.map(ef => ({ ...ef }));
  }
  if (Array.isArray(item.effects) && item.effects.length > 0) {
    return item.effects.map(ef => ({ ...ef }));
  }
  let catEffects = null;
  if (kind === 'talent') {
    const def = (window.CATALOG?.talents || []).find(x => x.name === item.name);
    catEffects = def?.auto?.effects || null;
  } else if (kind === 'specAbility') {
    const allSpecs = window.CATALOG?.specAbilities || {};
    let def = (item.spec && allSpecs[item.spec] || []).find(x => x.name === item.name);
    if (!def) def = (allSpecs[charSpec] || []).find(x => x.name === item.name);
    if (!def) {
      for (const arr of Object.values(allSpecs)) {
        def = (arr || []).find(x => x.name === item.name);
        if (def) break;
      }
    }
    catEffects = def?.effects || null;
  } else if (kind === 'aptitude') {
    const def = (window.CATALOG?.aptitudes || []).find(x => x.name === item.name);
    catEffects = def?.auto?.effects || def?.effects || null;
  } else if (kind === 'item') {
    const def = (window.CATALOG?.specialItems || []).find(x => x.name === item.name);
    catEffects = def?.auto?.effects || def?.effects || null;
  } else if (kind === 'anatomy') {
    const def = (window.CATALOG?.anatomies || []).find(x => x.name === item.name);
    catEffects = def?.effects || null;
  } else if (kind === 'dadiva') {
    const def = (window.CATALOG?.dadivas || []).find(x => x.name === item.name);
    catEffects = def?.auto?.effects || def?.effects || null;
  } else if (kind === 'techSkill') {
    if (Array.isArray(item.effects)) return item.effects.map(ef => ({ ...ef }));
    return parsePortugueseModifiers(item.desc || '');
  } else if (kind === 'shikiFeature') {
    const def = (window.CATALOG?.shikigamiFeatures || []).find(x => x.name === item.name);
    const gIdx = shikiGrade ? Math.max(0, Math.min(4, (SHIKI_GRADES[shikiGrade]?.idx || 1) - 1)) : 0;
    if (def?.gradeScale && shikiGrade) {
      const val = def.gradeScale.values[gIdx];
      if (def.gradeScale.type === 'critDice') return [{ type: 'critDice', value: val }];
      return [{ type: def.gradeScale.type, target: def.gradeScale.target, value: val }];
    }
    if (normalizePt(item.name || '') === 'perturbador' && shikiGrade) {
      const val = [2, 4, 6, 8, 10][gIdx];
      return [{ type: 'shikiAura', target: `Perturbador (3m): -${val} perícias inim.`, value: val }];
    }
    return parsePortugueseModifiers(item.desc || '');
  } else if (kind === 'shikiAction') {
    if (Array.isArray(item.effects)) return item.effects.map(ef => ({ ...ef }));
    return parsePortugueseModifiers(item.desc || '');
  } else if (kind === 'kit') {
    if (Array.isArray(item.effects)) return item.effects.map(ef => ({ ...ef }));
    if (item.isCustom && item.desc) return parsePortugueseModifiers(item.desc);
    return [];
  }
  if (catEffects) {
    const seenAttrCaps = new Set();
    const defForCap = kind === 'talent' ? (window.CATALOG?.talents || []).find(x => x.name === item.name) : null;
    const dedupeCap = !!defForCap?.auto?.allowSame;
    return catEffects
      .filter(ef => ef.type !== 'note')
      .map(ef => {
        const r = { ...ef };
        if (r.target === '$choice') r.target = item.choice || (r.type === 'attr' || r.type === 'caAddAttrLimitedByLevel' || r.type === 'iniciativaAddAttrMod' || r.type === 'pvAddAttrTotal' || r.type === 'rdAddAttrMod' || r.type === 'sentidosAgucados' || r.type === 'pvReplaceConAttrCap4' ? 'int' : r.type === 'aptitudeLevel' ? 'energia' : r.type === 'grantAlly' ? 'Analista' : r.type === 'auraElemental' || r.type === 'afinidadeAmpliada' ? 'Chocante' : r.type === 'grantResistance' ? 'Cortante' : 'Percepção');
        if (r.target === '$choice1') r.target = item.choice || (r.type === 'attr' ? 'for' : 'Percepção');
        if (r.target === '$choice2') r.target = item.choice2 || (r.type === 'attr' ? 'des' : 'Intuição');
        if (r.target === '$choice3') r.target = item.choice3 || (r.type === 'attr' ? 'con' : 'Ocultismo');
        if (r.target === '$choice4') r.target = item.choice4 || (r.type === 'grantImmunity' ? 'Cortante' : r.type === 'attr' ? 'int' : 'Percepção');
        if (r.attr === '$choice2') r.attr = item.choice2 || 'int';
        if (dedupeCap && r.type === 'attr' && r.capIncrease && r.target) {
          if (seenAttrCaps.has(r.target)) r.capIncrease = 0;
          else seenAttrCaps.add(r.target);
        }
        return r;
      });
  }
  if (Array.isArray(item.effects)) return [];
  if (item.isCustom && !Array.isArray(item.effects) && item.desc) {
    return parsePortugueseModifiers(item.desc);
  }
  return [];
}

function formatEffectBadge(eff) {
  if (!eff || !eff.type || eff.type === 'note') return '';
  const sign = (v) => (v >= 0 ? `+${v}` : `${v}`);
  const labels = {
    ca: 'CA', pvMax: 'PV', peMax: 'PE', vigorBonus: 'Vigor',
    movimento: 'm Mov.', iniciativa: 'Inic.', atencao: 'Atenção',
    cdBonus: 'CD', techHitBonus: 'Acerto Téc.', espacosMax: 'Espaços',
    integridadeMax: 'Alma', rd: 'RD', extraSkillCost: 'PE Custo/Hab.'
  };
  switch (eff.type) {
    case 'attr': return `${sign(eff.value)} ${String(eff.target || '').toUpperCase()}`;
    case 'derived': return `${sign(eff.value)} ${labels[eff.target] || eff.target}`;
    case 'pvPerLevel': return `${sign(eff.value)} PV/nív`;
    case 'peMultiplier': return `×${eff.value} PE`;
    case 'skillBonus': return `${sign(eff.value)} ${eff.target}`;
    case 'skillAddMaestria': return `+Maestria ${eff.target}`;
    case 'skillAddHalfLevel': return `+½ Nív. Pers. ${eff.target}`;
    case 'skillAddLevel': return `+Nív. Pers. ${eff.target}`;
    case 'skillGrantMaestria': return `Maestria: ${eff.target}`;
    case 'skillGrantEspecialista': return `Esp.: ${eff.target}`;
    case 'skillUpgrade': return `Up: ${eff.target}`;
    case 'skillUpgradeAndAttr': return `+${eff.value} & Up: ${eff.target}`;
    case 'skillDoubleMaestria': return `2× Maestria: ${eff.target}`;
    case 'aptitudeLevel': return `${sign(eff.value)} Apt. ${eff.target}`;
    case 'dualWieldCA': return `+${eff.value || 1} CA (2 armas)`;
    case 'caAddMaestriaIfMartial': return `+Maestria CA`;
    case 'caAddAttrLimitedByLevel': return `+${String(eff.target || '').toUpperCase()} CA (máx Nív. Pers.)`;
    case 'weaponGroupBonus': return `${eff.hit ? sign(eff.hit) + ' hit ' : ''}${eff.dmg ? sign(eff.dmg) + ' dano' : ''} (${eff.group})`;
    case 'weaponAllBonus': return `${sign(eff.hit || 0)} hit / ${sign(eff.dmg || 0)} dano`;
    case 'dmgDice': return `${sign(eff.value)} Dado(s) Dano`;
    case 'weaponDice': return `${sign(eff.value)} Dado(s) Arma`;
    case 'techDmgDice': return `${sign(eff.value)} Dado(s) Téc.`;
    case 'techDmgFlat': return `${sign(eff.value)} Dano Téc.`;
    case 'unarmedDice': return `${sign(eff.value)} Dado(s) Punho`;
    case 'dmgDieStep': return `${sign(eff.value)} Passo Dado`;
    case 'extraDmgDice': return `+${eff.value} Dano`;
    case 'allDmgBonus': return `${sign(eff.value)} Dano`;
    case 'allHitBonus': return `${sign(eff.value)} Acerto`;
    case 'critBonus': return `Crit ${eff.value >= 0 ? '-' + eff.value : '+' + Math.abs(eff.value)}`;
    case 'techHitScale4': return `+${eff.base || 2}+ (Nív. Pers./4) Acerto Téc.`;
    case 'skillBonusScale4': return `+${eff.base || 2}+ (Nív. Pers./4) ${eff.target}`;
    case 'allSkillsLevel10': return `+${eff.low}/${eff.high} (Nív. Pers. 10) Perícias`;
    case 'allSkills': return `${sign(eff.value)} Perícias`;
    case 'combatStyle': return eff.target;
    case 'clanSkillsUpgrade': return 'Up Perícias Clã';
    case 'maxTechSkills': return `${sign(eff.value)} Máx. Hab.`;
    case 'maxTechSkillsHalfMaestria': return `+⌊M/2⌋ Máx. Hab.`;
    case 'addLevelDerived': return `+Nív. Pers. ${labels[eff.target] || eff.target}`;
    case 'addHalfLevelDerived': return `+½ Nív. Pers. ${labels[eff.target] || eff.target}`;
    case 'addSpecLevelDerived': return `+Nív. ${eff.spec || 'Classe'} ${labels[eff.target] || eff.target}`;
    case 'addHalfSpecLevelDerived': return `+½ Nív. ${eff.spec || 'Classe'} ${labels[eff.target] || eff.target}`;
    case 'derivedLevel10': return `+${eff.low}/${eff.high} (Nív. Pers. 10) ${labels[eff.target] || eff.target}`;
    case 'extraCombatStyleSlot': return `+${eff.value || 1} Estilo de Combate`;
    case 'extraFundamentoSlot': return `+${eff.low || 1}/${eff.high || 2} (Nív. Pers. 12) Fundamento(s)`;
    case 'extraDadivaSlot': return `+${eff.value || 1} Dádiva(s) do Céu`;
    case 'infinitoScale': return `Infinito (+2..+10 CA/RD Nív. Pers.)`;
    case 'unarmedFlatAddMaestria': return `+Maestria dano desarm.`;
    case 'unarmedCritBonus': return `Crit desarm. -${eff.value || 1}`;
    case 'critBonusSetMin': return `Crit -${eff.value || 2}`;
    case 'weaponGroupDice': return `${sign(eff.value || 1)} dado(s) (${eff.group})`;
    case 'weaponGroupDieStep': return `${sign(eff.value || 1)} passo (${eff.group})`;
    case 'weaponTypeDieStep': return `${sign(eff.value || 1)} passo (${eff.target})`;
    case 'globalWeaponProp': return `Global: ${eff.target}`;
    case 'caAddAttrMod': return `+${String(eff.target || '').toUpperCase()} CA`;
    case 'pvAddSpecLevel': return `+Nív. ${eff.spec || 'Classe'} PV`;
    case 'pvAddAttrTotal': return `+Valor ${String(eff.target || '').toUpperCase()} PV`;
    case 'rdAddAttrMod': return `+${String(eff.target || '').toUpperCase()} RD`;
    case 'iniciativaAddAttrMod': return `+${String(eff.target || '').toUpperCase()} Inic.`;
    case 'skillAddAttrMod': return `+${String(eff.attr || '').toUpperCase()} ${eff.target}`;
    case 'sentidosAgucados': return `+½${String(eff.target || '').toUpperCase()} Atenç./Perc.`;
    case 'pvReplaceConAttrCap4': return `PV: ${String(eff.target || '').toUpperCase()} (máx +4)`;
    case 'shieldCAToTR': return `CA Escudo → Fort./Refl.`;
    case 'grantAlly': return `Aliado: ${eff.target || 'Companheiro'}`;
    case 'auraElemental': return `Aura Elemental (${eff.target || 'Elem.'})`;
    case 'auraElementalAprimorada': return `Aura Elemental Aprim. (+1d6..1d12 + Resist.)`;
    case 'caAddOnePlusApt': return `+1+Apt. ${eff.target || 'energia'} CA`;
    case 'caAddApt': return `+Apt. ${eff.target || 'controle'} CA`;
    case 'rdFisicaTwiceApt': return `RD Fís. = 2×Apt. ${eff.target || 'energia'}`;
    case 'rdRangedTwiceApt': return `RD Dist. = 2×Apt. ${eff.target || 'energia'}`;
    case 'rdFisicaMaestria': return `RD Fís. = Maestria`;
    case 'auraExcessiva': return `Aura Reforçada → Todo dano`;
    case 'resistPhysical': return `Resistência Física`;
    case 'immunePhysical': return `Imunidade Física`;
    case 'afinidadeAmpliada': return `Afinidade ${eff.target || ''} (+1+Apt. Energ.)`;
    case 'absorcaoElemental': return `Absorção Elemental (+Apt. Energ. d6)`;
    case 'shieldDefensiveTech': return `Escudo sem pen. & +CA em Refl.`;
    case 'cdAddHalfMaestria': return `+⌊Maestria/2⌋ CD`;
    case 'punhosDestruidores': return `Desarmado Escala (1d6→2d8)`;
    case 'shikiGlobalPVMaestria5': return `Invocações: +5×Maestria PV`;
    case 'shikiGlobalMovScale5': return `Invocações: +1,5m (esc. nív 5)`;
    case 'shikiGlobalCrit': return `Invocações: Crit -${eff.value || 1}`;
    case 'guardaViva': return `+2 CA / invocação próx.`;
    case 'redeDeteccao': return `+2 Perc./Atenç. / invocação próx.`;
    case 'surtoAdrenalina': return `Surto: RD +Nív., +M Fort./Refl., +½Nív. Perc.`;
    case 'adrenalinaAbsoluta': return `Adrenalina Abs.: +2 CA, +3m Mov., RD ½Nív.`;
    case 'ataqueInconsequente': return `Inconsequente: -5 CA, +5/+10 Dano`;
    case 'focoNoInimigo': return `Foco: +3 Acerto, +1d6..3d6 Dano`;
    case 'cacadorFeiticeiros': return `Caçador: +2 RD, +1 TR/Acerto, +1d6`;
    case 'espiritoDeLuta': return `Espírito de Luta (+2/+5 ${eff.target || 'Luta'})`;
    case 'erguerGuarda': return `Erguer Guarda (+RD Luta+½Esp.C.)`;
    case 'preparacaoRapida': return `+3 TRs (em postura)`;
    case 'estadoBrutalidade': return `Brutalidade (+1/+2 ou +2/+4)`;
    case 'ignorarDor': return `RD Empolgação (2× físico)`;
    case 'fluxoEmpolgacao': return `Acerto +(Empolgação-1)`;
    case 'soulRDHalfLevel': return `RD Alma = ½ Nível`;
    case 'soulRD': return `+${eff.value || 5} RD Alma`;
    case 'freeTechSkills': return `+${eff.value || 1} Hab. Téc. Livre`;
    case 'freeTechSkillsLevel10': return `+${eff.low || 1}/${eff.high || 2} (Nív. 10) Hab. Téc. Livre`;
    case 'familiaridadeTecnica': return `Familiaridade (-½M custo ou +2d)`;
    case 'combateAmaldicoado': return `+Maestria dano c/ Feitiçaria`;
    case 'skillReplaceAttrIfHigher': return `${eff.target}: usa ${String(eff.attr || 'des').toUpperCase()} se maior`;
    case 'grantImmunity': return `Imune: ${eff.target}`;
    case 'grantResistance': return `${eff.target}`;
    case 'grantNote': return `${eff.value}`;
    case 'critExtraDice': return `+${eff.value || 1}d Crítico`;
    case 'corpoSupremoRD': return `RD Nív. Fís.+${eff.target || 'Esc.'} (½Nív demais)`;
    case 'furiaVinganca': return `Fúria: +Nív. Dano / +4 CA`;
    case 'brutalidadeSanguinaria': return `Brut. Sang.: +1 acerto/stack`;
    case 'armasAbsolutas': return `Armas Absolutas`;
    case 'posturaDevastacao': return `Devastação: +1 acerto/-2 RD por golpe`;
    case 'controladorMelhoria': return `Melhoria: ${eff.target}`;
    case 'shikiGlobalCritDice': return `Invoc.: +${eff.value || 2}d Crítico`;
    case 'expandirRepertorio': return `Expandir (Maestria perícias + 1× +2)`;
    case 'letalidadeCirurgica': return `Letalidade: CAR/SAB armas leves`;
    case 'inimigoComum': return `Inimigo Comum: +⌊M/2⌋ acerto/dano`;
    case 'freeMartialTechs': return `+${eff.value || 2} Téc. Marciais`;
    case 'adrenalinaIntensificadora': return `+4 Atl./Acr. (Surto)`;
    case 'rangedPowerAttack': return `-5 acerto / +10 dano (dist.)`;
    case 'correrEAtirar': return `+DES RD & +1d arma de fogo`;
    case 'imobilizacaoDice': return `+1d6..4d6 (alvo agarrado)`;
    case 'investidaAprimorada': return `+3m mov. & +M acerto (investida)`;
    case 'nocaoPreparacao': return `+2..+5 TR vs aptidões`;
    case 'concentrarAura': return `Desabilita auras → +1d8 Força/cada`;
    case 'transferenciaAura': return `Transferir Aura`;
    case 'auraContencao': return `+3 Atletismo agarrar`;
    case 'seisOlhosCostRed': return `-⌊Apt.Energ./2⌋ PE (mín. 1)`;
    case 'toqueTier': return `Toque Transf. Tier ${eff.value}`;
    case 'meleeDice': return `+${eff.value || 1}d corpo-a-corpo`;
    case 'meleeExtraDie': return `+${eff.value} corpo-a-corpo`;
    case 'weaponExtraDie': return `+${eff.value} arma`;
    case 'revestimentoGelo': return `+1d10 Cong. / +4 RD`;
    case 'revestimentoEspinhos': return `+1d10 Perf. / espinhos`;
    case 'acumuloVelocidade': return `+3m × acúmulos`;
    case 'unarmedOverride': return `Desarm.: ${eff.dmg} ${eff.dmgType || ''}`;
    case 'doubleInfinito': return `Dobra CA/RD do Infinito`;
    case 'jackpotActive': return `Jackpot: PE máx. & +2 ER`;
    case 'armaNatural': return `Arma Natural (1d6→2d6)`;
    case 'carapacaLv10Immunity': return `Nív. 10: Imunidade física`;
    case 'indulgenteFeiticaria': return `RD 6/10/12 vs técnicas`;
    case 'critDice': return `+${eff.value || 1}d no crítico`;
    case 'shikiAura': return eff.target || `Aura ${eff.value || ''}`;
    case 'physicalSkillsDisadvantage': return 'Desvant. perícias físicas';
    case 'albatrozMode': return 'Canhão Imbuído (3d10)';
    case 'purificacaoAlma': return '+Maestria curas & Purificar Alma';
    case 'disableRD': return 'Sem RD (Fragilizado)';
    case 'capMove': return `Mov. máx ${eff.value ?? 4.5}m`;
    case 'meleeHitBonus': return `Acerto CaC ${sign(eff.value || 0)}`;
    case 'physSkillsPenalty': return `Perícias FOR/DES ${sign(eff.value || 0)}`;
    case 'setMoveZero': return 'Mov. 0m';
    case 'halveMove': return '½ Mov.';
    case 'allSkills': return `Todas Perícias ${sign(eff.value || 0)}`;
    case 'healPerDieBonus': return `+${eff.value || 1} cura/dado`;
    case 'extraSkillCost': return `Custo +${eff.value || 1} PE`;
    case 'levelSteps': {
      const steps = Array.isArray(eff.steps) ? eff.steps : [];
      if (!steps.length) return 'Escala p/ nível';
      const tgtLbl = eff.effectType === 'attr' ? String(eff.target || '').toUpperCase()
        : eff.effectType === 'skillBonus' ? eff.target
        : eff.effectType === 'allHitBonus' ? 'Acerto'
        : eff.effectType === 'allDmgBonus' ? 'Dano'
        : eff.effectType === 'dmgDice' ? 'Dados'
        : eff.effectType === 'techDmgDice' ? 'Dados Téc.'
        : eff.effectType === 'unarmedDice' ? 'Dados Punho'
        : eff.effectType === 'dmgDieStep' ? 'Passo Dado'
        : eff.effectType === 'critBonus' ? 'Crit'
        : eff.effectType === 'extraDmgDice' ? 'Dano Extra'
        : (labels[eff.target] || eff.target || eff.effectType);
      const spTxt = (eff.useSpecLevel && eff.spec) ? ` [${eff.spec}]` : '';
      if (eff.mode === 'replace') {
        return `${tgtLbl}${spTxt}: ${steps.map(s => `${typeof s.value === 'string' ? s.value : sign(s.value)}@${s.minLv}`).join('→')}`;
      }
      let run = 0;
      const isStr = typeof steps[0]?.value === 'string';
      const parts = isStr
        ? steps.map(s => `${s.value}@${s.minLv}`)
        : steps.map(s => { run += Number(s.value) || 0; return `${sign(run)}@${s.minLv}`; });
      return `${tgtLbl}${spTxt}: ${parts.join(', ')}`;
    }
    default: return '';
  }
}

function computeShikigami(sh, charCalc) {
  const grade = sh.grade || '4º Grau';
  const g = SHIKI_GRADES[grade] || SHIKI_GRADES['4º Grau'];
  const gIdx = Math.max(0, Math.min(4, (g.idx || 1) - 1));
  const halfLevel = charCalc?.halfLevel || 0;
  const maestria = charCalc?.maestria || 2;

  const attrs = {};
  ATTRS.forEach(a => {
    const base = parseInt(sh.attrs?.[a.key] ?? 8, 10);
    attrs[a.key] = { key: a.key, short: a.short, name: a.name, base, autoBonus: 0, total: base, mod: calcMod(base), sources: [`Base: ${base}`] };
  });

  const derived = { pvMax: 0, ca: 0, mov: 0, rd: 0, atencao: 0, iniciativa: 0, trAll: 0 };
  const combat = {
    hit: parseInt(sh.customBonusHit || 0, 10),
    dmg: parseInt(sh.customBonusDmg || 0, 10),
    dice: parseInt(sh.customBonusDice || 0, 10),
    dieSteps: 0,
    critBonus: 0,
    critDice: 0,
    cdBonus: 0,
    extraDiceTerms: [],
    sources: []
  };
  const skillAuto = {};
  let allSkillsMod = 0;
  let hasAlado = false;
  let hasCurandeira = false;
  let hasPerito = false;
  let hasImparavel = false;
  let size = 'Médio';
  let altCaAttr = null;
  const auras = [];

  function applyShEffect(ef, src) {
    if (!ef || !ef.type) return;
    if (ef.type === 'attr' && attrs[ef.target]) {
      attrs[ef.target].autoBonus += Number(ef.value) || 0;
      attrs[ef.target].sources.push(`${src}: ${fmtSign(ef.value)}`);
    } else if (ef.type === 'derived') {
      if (ef.target === 'pvMax') derived.pvMax += Number(ef.value) || 0;
      else if (ef.target === 'ca') derived.ca += Number(ef.value) || 0;
      else if (ef.target === 'movimento') derived.mov += Number(ef.value) || 0;
      else if (ef.target === 'rd') derived.rd += Number(ef.value) || 0;
      else if (ef.target === 'atencao') derived.atencao += Number(ef.value) || 0;
      else if (ef.target === 'iniciativa') derived.iniciativa += Number(ef.value) || 0;
    } else if (ef.type === 'dmgDice' || ef.type === 'weaponDice' || ef.type === 'techDmgDice' || ef.type === 'unarmedDice') {
      combat.dice += Number(ef.value) || 0;
      combat.sources.push(`${src}: ${fmtSign(ef.value)} dado(s)`);
    } else if (ef.type === 'dmgDieStep') {
      combat.dieSteps += Number(ef.value) || 0;
      combat.sources.push(`${src}: ${fmtSign(ef.value)} passo`);
    } else if (ef.type === 'extraDmgDice' && ef.value) {
      combat.extraDiceTerms.push(ef.value);
      combat.sources.push(`${src}: +${ef.value}`);
    } else if (ef.type === 'allDmgBonus') {
      combat.dmg += Number(ef.value) || 0;
      combat.sources.push(`${src}: ${fmtSign(ef.value)} dano`);
    } else if (ef.type === 'allHitBonus') {
      combat.hit += Number(ef.value) || 0;
      combat.sources.push(`${src}: ${fmtSign(ef.value)} acerto`);
    } else if (ef.type === 'critBonus') {
      combat.critBonus += Number(ef.value) || 0;
    } else if (ef.type === 'critDice') {
      combat.critDice += Number(ef.value) || 0;
      combat.sources.push(`${src}: +${ef.value || 1}d no crítico`);
    } else if (ef.type === 'skillBonus' && ef.target) {
      skillAuto[ef.target] = (skillAuto[ef.target] || 0) + (Number(ef.value) || 0);
    } else if (ef.type === 'allSkills') {
      allSkillsMod += Number(ef.value) || 0;
    }
  }

  const activeFeats = (sh.featuresList || []).filter(f => f && f.active !== false);
  const activeActs = (sh.actionsList || []).filter(a => a && a.active !== false);

  const attrNameMap = { forca: 'for', destreza: 'des', constituicao: 'con', inteligencia: 'int', sabedoria: 'sab', carisma: 'car' };
  activeFeats.forEach(f => {
    const fn = normalizePt(f.name || '');
    if (fn === 'alado') hasAlado = true;
    else if (fn === 'curandeira') hasCurandeira = true;
    else if (fn === 'perito') hasPerito = true;
    else if (fn === 'imparavel' || fn === 'imparável') hasImparavel = true;
    else if (fn === 'grande') size = 'Grande';
    else if (fn === 'pequeno') size = 'Pequeno';
    else if (fn === 'atento') auras.push(`Atento (3m): +${[2, 4, 6, 8, 10][gIdx]} Atenção`);
    else if (fn === 'defensor') auras.push(`Defensor (3m): +${[2, 4, 6, 8, 12][gIdx]} CA`);
    else if (fn === 'perturbador') auras.push(`Perturbador (3m): -${[2, 4, 6, 8, 10][gIdx]} perícias`);
    const da = fn.match(/defesa alternativa\s*\(([^)]+)\)/);
    if (da && attrNameMap[da[1].trim()]) altCaAttr = attrNameMap[da[1].trim()];
    const effs = resolveItemEffects('shikiFeature', f, '', grade);
    effs.forEach(ef => applyShEffect(ef, f.name));
  });
  activeActs.forEach(act => {
    const effs = resolveItemEffects('shikiAction', act, '', grade);
    effs.forEach(ef => applyShEffect(ef, act.name));
  });

  // Apply Controlador global/passive invocation modifiers (v2.5–v2.7)
  const sm = charCalc?.shikiMods;
  const cLv = charCalc?.level || 1;
  const ctrlLv = sm?.ctrlLv || 0;
  if (sm) {
    if (sm.pvBonus) derived.pvMax += sm.pvBonus;
    if (sm.movBonus) derived.mov += sm.movBonus;
    if (sm.critBonus) { combat.critBonus += sm.critBonus; combat.sources.push(`Crítico Aprimorado: -${sm.critBonus}`); }
    if (sm.critDice) { combat.critDice += sm.critDice; combat.sources.push(`Crítico Brutal: +${sm.critDice}d`); }
    if (sh.melhoriaActive !== false && Array.isArray(sm.melhorias)) {
      sm.melhorias.forEach(mName => {
        if (mName === 'Agressividade') {
          const d = 1 + (cLv >= 8 ? 1 : 0) + (cLv >= 18 ? 1 : 0);
          const f = (cLv >= 4 ? 3 : 0) + (cLv >= 12 ? 3 : 0);
          combat.extraDiceTerms.push(`${d}d6`);
          if (f) combat.dmg += f;
          combat.sources.push(`Agressividade: +${d}d6${f ? '+' + f : ''}`);
        } else if (mName === 'Resistência') {
          const caAdd = 2 + (cLv >= 8 ? 1 : 0) + (cLv >= 18 ? 2 : 0);
          const rdAdd = (cLv >= 4 ? 2 : 0) + (cLv >= 12 ? 3 : 0);
          derived.ca += caAdd;
          derived.rd += rdAdd;
          combat.sources.push(`Resistência: +${caAdd} CA${rdAdd ? `, +${rdAdd} RD` : ''}`);
        } else if (mName === 'Mobilidade') {
          const mvAdd = 3 + 1.5 * ((cLv >= 4 ? 1 : 0) + (cLv >= 8 ? 1 : 0) + (cLv >= 12 ? 1 : 0) + (cLv >= 16 ? 1 : 0));
          derived.mov += mvAdd;
        } else if (mName === 'Precisão') {
          const hitAdd = 2 + (cLv >= 8 ? 1 : 0) + (cLv >= 18 ? 2 : 0);
          combat.hit += hitAdd;
          combat.cdBonus += hitAdd;
          combat.sources.push(`Precisão: +${hitAdd} acerto/CD`);
        }
      });
    }
    if (sm.concentrarPoder && sh.concentrarActive !== false) {
      const cp = cLv >= 18 ? { d: 2, f: 10, pv: 50, ca: 6, tr: 6 }
        : cLv >= 12 ? { d: 2, f: 6, pv: 30, ca: 4, tr: 4 }
        : cLv >= 6 ? { d: 1, f: 4, pv: 15, ca: 2, tr: 2 }
        : { d: 1, f: 0, pv: 10, ca: 2, tr: 0 };
      combat.dice += cp.d;
      if (cp.f) combat.dmg += cp.f;
      derived.pvMax += cp.pv;
      derived.ca += cp.ca;
      derived.trAll += cp.tr;
      combat.sources.push(`Concentrar Poder: +${cp.d}d${cp.f ? '+' + cp.f : ''}, +${cp.pv} PV, +${cp.ca} CA${cp.tr ? `, +${cp.tr} TRs` : ''}`);
    }
  }

  ATTRS.forEach(a => {
    attrs[a.key].total = Math.max(1, attrs[a.key].base + attrs[a.key].autoBonus);
    attrs[a.key].mod = calcMod(attrs[a.key].total);
  });

  // Fantoche Supremo (Controlador Nív 10)
  let fantocheCost = 0;
  if (sh.isFantocheSupremo) {
    derived.pvMax += maestria * 5;
    derived.ca += maestria * 2;
    derived.mov += 4.5;
    fantocheCost = 10;
    combat.sources.push(`Fantoche Supremo: +${maestria * 5} PV, +${maestria * 2} CA, +4,5m (+10 PE)`);
  }
  const econCostRed = sh.isEconomica ? 2 : 0;
  const isCapturedCurse = !!sh.isCapturedCurse;
  const preserveStats = !!sh.preserveStats;
  const pvBaseUsed = isCapturedCurse ? (g.pvBase * 2) : g.pvBase;
  const rawPV = pvBaseUsed + attrs.con.total * g.mult;
  const pvMax = Math.max(5, Math.round(rawPV / 5) * 5) + parseInt(sh.pvBonus || 0, 10) + derived.pvMax;
  const caAttr = (sh.caAttr && sh.caAttr !== 'des') ? sh.caAttr : (altCaAttr || sh.caAttr || 'des');
  const hasCustomCa = preserveStats && sh.customCa !== null && sh.customCa !== undefined && sh.customCa !== '';
  const ca = hasCustomCa
    ? (parseInt(sh.customCa, 10) || 10) + parseInt(sh.caBonus || 0, 10) + derived.ca
    : 10 + Math.floor(attrs[caAttr].total / 2) + g.idx + parseInt(sh.caBonus || 0, 10) + derived.ca;
  const movAttr = sh.movAttr || 'des';
  const hasCustomMov = preserveStats && sh.customMov !== null && sh.customMov !== undefined && sh.customMov !== '';
  const mov = hasCustomMov
    ? Math.max(0, (parseFloat(sh.customMov) || 0) + parseFloat(sh.movBonus || 0) + derived.mov)
    : Math.max(0, 6 + 1.5 * attrs[movAttr].mod + parseFloat(sh.movBonus || 0) + derived.mov);
  const movMode = hasAlado ? 'Voo' : (hasImparavel ? 'Imparável' : 'Terrestre');
  const rd = parseInt(sh.rdBonus || 0, 10) + derived.rd;

  // Slots & Automatic Extra Action/Feature PE Cost (LB pp. 278–279)
  const baseSlots = g.baseSlots || 2;
  const maxExtraSlots = (g.maxExtraSlots || 1) + (sm?.visionario ? Math.floor(maestria / 2) : 0) + (ctrlLv >= 20 ? 3 : 0);
  const slotCosts = [
    ...activeActs.map(act => /complexa/i.test(act.actionType || 'Complexa') ? 2 : 1),
    ...activeFeats.map(() => 1)
  ].sort((a, b) => b - a);
  const usedSlots = slotCosts.length;
  const autoExtraCost = slotCosts.slice(baseSlots).reduce((acc, v) => acc + v, 0);
  const effExtraCost = sh.autoSlotCost === true ? autoExtraCost : (parseInt(sh.extraCost || 0, 10) || 0);
  const cost = Math.max(0, g.cost + effExtraCost + fantocheCost - econCostRed);

  // Attribute points (LB p. 276: starts at 8, reducing to 6 grants bonus pts)
  const spentPts = ATTRS.reduce((acc, a) => acc + (attrs[a.key].base - 8), 0);
  const remainingPts = g.pts - spentPts;

  // Skill mastery budget (LB p. 278)
  const ownedSkills = Array.isArray(sh.skills) ? sh.skills : [];
  const specSkills = Array.isArray(sh.especialistaSkills) ? sh.especialistaSkills : [];
  const skillBudget = 2 + Math.max(0, Math.max(attrs.int.mod, attrs.sab.mod)) + (g.idx - 1) + (hasPerito ? 2 : 0);
  const skills = {};
  const trSet = new Set(['Fortitude', 'Reflexos', 'Vontade', 'Astúcia']);
  SKILLS_DEF.forEach(s => {
    const isSpec = specSkills.includes(s.name) && !s.noEspec;
    const trained = ownedSkills.includes(s.name) || isSpec;
    const trAdd = trSet.has(s.name) ? derived.trAll : 0;
    const total = attrs[s.attr].mod + halfLevel + (trained ? maestria : 0) + (isSpec ? Math.floor(maestria / 2) : 0) + (skillAuto[s.name] || 0) + allSkillsMod + trAdd;
    skills[s.name] = { name: s.name, attr: s.attr, trained, especialista: isSpec, total };
  });
  const trainedCount = Object.values(skills).filter(s => s.trained).length;

  const autoScale = sh.autoScaleActions !== false;
  const actionsComputed = (sh.actionsList || []).map((act, actIdx) => {
    const isHeal = /cura|regen/i.test(act.dmgType || '') || (/\b(cur[ae]|curando|recupera|energia reversa)\b/i.test(`${act.name || ''} ${act.desc || ''}`) && !/de dano/i.test(act.desc || ''));
    const aKey = act.attr || (isHeal ? 'car' : (attrs.for.total >= attrs.des.total ? 'for' : 'des'));
    const aMod = attrs[aKey]?.mod || 0;
    const isComplex = /complexa/i.test(act.actionType || 'Complexa');
    const isEspecialDouble = g.idx === 5 && isComplex && (isHeal || /atk|tr|temp/i.test(act.scaleProfile || '') || !!act.dmg);
    const modForAction = isEspecialDouble ? aMod * 2 : aMod;

    // Auto-scale base dice/buff from LB pp. 284–288 tables when scaleProfile is set
    const sp = act.scaleProfile || '';
    const tableVal = (autoScale && sp && SHIKI_ACTION_TABLES[sp]) ? SHIKI_ACTION_TABLES[sp][gIdx] : null;
    const isBuffNum = typeof tableVal === 'number';
    const baseDmg = isBuffNum ? '' : (tableVal ? String(tableVal) : String(act.dmg || '').trim());
    const scaledBuffLabel = isBuffNum
      ? (sp === 'buffCa' ? `+${tableVal} CA` : sp === 'buffRd' ? `+${tableVal} RD` : sp === 'buffHit' ? `+${tableVal} Acerto` : '')
      : '';

    // Ação com Custo (LB p. 285): dmg (+1d up to g.idx, then +5), hit (+2/PE), cd (+2/PE)
    const rawActCost = clamp(parseInt(act.cost || 0, 10) || 0, 0, g.maxActionCost || 10);
    const costMode = act.costMode || 'dmg';
    const costExtraDice = (rawActCost > 0 && costMode === 'dmg') ? Math.min(rawActCost, g.idx) : 0;
    const costFlatDmg = (rawActCost > 0 && costMode === 'dmg') ? Math.max(0, rawActCost - g.idx) * 5 : 0;
    const costHitBonus = (rawActCost > 0 && costMode === 'hit') ? rawActCost * 2 : 0;
    const costCdBonus = (rawActCost > 0 && costMode === 'cd') ? rawActCost * 2 : 0;

    // Curandeira (+1 por dado de cura)
    let curandeiraAdd = 0;
    if (hasCurandeira && isHeal && baseDmg) {
      const dm = baseDmg.match(/(\d+)d\d+/i);
      const baseCnt = dm ? parseInt(dm[1], 10) : 0;
      curandeiraAdd = baseCnt + (isHeal ? 0 : combat.dice) + costExtraDice;
    }

    const skName = act.skill || '';
    const hitBase = skName && skills[skName] ? skills[skName].total : (aMod + halfLevel + maestria);
    const hitBonus = hitBase + combat.hit + costHitBonus + parseInt(act.customBonusHit || 0, 10);
    const isBuffDice = sp === 'buffDmg';
    const flatAdd = isBuffDice
      ? parseInt(act.customBonusDmg || 0, 10)
      : (isHeal
          ? (modForAction + curandeiraAdd + parseInt(act.customBonusDmg || 0, 10))
          : (modForAction + combat.dmg + costFlatDmg + parseInt(act.customBonusDmg || 0, 10)));
    const autoRes = baseDmg
      ? applyDiceModifiers(baseDmg, {
          extraDice: (isHeal || isBuffDice ? 0 : combat.dice) + costExtraDice + parseInt(act.customBonusDice || 0, 10),
          dieSteps: isHeal || isBuffDice ? 0 : combat.dieSteps,
          flatBonus: flatAdd,
          extraTerms: isHeal || isBuffDice ? [] : combat.extraDiceTerms
        })
      : { primary: '', display: '' };
    const manual = String(act.manualDmgOverride || '').trim();
    const effActCost = (sh.otimizadaActionIdx !== undefined && sh.otimizadaActionIdx !== null && Number(sh.otimizadaActionIdx) === actIdx && rawActCost > 0)
      ? Math.max(1, rawActCost - Math.floor(maestria / 2))
      : rawActCost;
    const saveAttr = act.saveAttr || '';
    const cd = saveAttr ? (10 + Math.max(1, halfLevel) + aMod + g.idx + (combat.cdBonus || 0) + costCdBonus) : null;
    return {
      hitBonus,
      dmgFormula: manual || autoRes.primary,
      autoDmgFormula: autoRes.display,
      scaledBuffLabel,
      isScaled: !!(autoScale && tableVal),
      isManual: manual.length > 0,
      isHeal,
      saveAttr,
      cd,
      crit: clamp((parseInt(act.crit || 20, 10)) - combat.critBonus, 1, 20),
      critDice: combat.critDice || 0,
      baseCost: rawActCost,
      effectiveCost: effActCost,
      attrKey: aKey
    };
  });

  const uzumakiDiceList = ['2d12', '4d12', '6d12', '8d12', '10d12'];
  const hasCurseTech = !!((sh.curseTechniqueName || '').trim() || (Array.isArray(sh.curseTechniqueSkills) && sh.curseTechniqueSkills.length > 0));
  return {
    grade, gIdx, attrs, pvMax, pvBaseUsed, ca, caAttr, mov, movAttr, movMode, size, rd,
    isCapturedCurse, preserveStats, hasCustomCa, hasCustomMov,
    uzumakiDice: uzumakiDiceList[gIdx] || '2d12',
    uzumakiCanExtractTech: gIdx >= 3 && hasCurseTech,
    cost, baseCost: g.cost, autoExtraCost,
    spentPts, ptsBudget: g.pts, remainingPts, maxAttrRef: g.maxAttr,
    skillBudget, trainedCount,
    baseSlots, maxExtraSlots, usedSlots,
    auras, hasCurandeira, hasAlado,
    combat, skills, actionsComputed
  };
}

function computeSheet(c, sharedNucleusBonuses = null, sharedPuppetContext = null) {
  const specDef = SPECS[c.spec] || SPECS['Lutador'];
  const specLevels = {};
  const mcList = Array.isArray(c.multiclass) ? c.multiclass.filter(m => m && SPECS[m.spec]) : [];
  let level;
  if (mcList.length > 0) {
    const pLv = Math.max(1, parseInt(c.primarySpecLevel || c.level || 1, 10));
    specLevels[c.spec] = pLv;
    mcList.forEach(mc => {
      const mLv = Math.max(1, parseInt(mc.level || 1, 10));
      specLevels[mc.spec] = (specLevels[mc.spec] || 0) + mLv;
    });
    level = clamp(Object.values(specLevels).reduce((a, b) => a + b, 0), 1, 40);
  } else {
    level = clamp(parseInt(c.level || 1, 10), 1, 40);
    specLevels[c.spec] = level;
  }
  const ownedSpecs = Object.keys(specLevels);
  const maestria = getMaestria(level);
  const halfLevel = Math.floor(level / 2);
  const isRestringido = (c.spec === 'Restringido' && mcList.length === 0)
    || (c.origin === 'Restringido' && ownedSpecs.every(s => s === 'Restringido'));

  // Non-blocking informational notices only (user can always customize freely!)
  const alerts = [];

  // 1. Attribute Calculations & Sources
  const attrs = {};
  ATTRS.forEach(a => {
    const base = parseInt(c.baseAttrs?.[a.key] ?? 10, 10);
    const lvUp = parseInt(c.levelAttrUps?.[a.key] || 0, 10);
    attrs[a.key] = {
      key: a.key,
      name: a.name,
      short: a.short,
      base,
      originBonus: 0,
      levelBonus: lvUp,
      autoBonus: 0,
      manualBonus: parseInt(c.manualAttrBonus?.[a.key] || 0, 10),
      cap: 20,
      hardMaxCap: 99,
      sources: [`Base: ${base}`]
    };
    if (lvUp) attrs[a.key].sources.push(`Nível: ${fmtSign(lvUp)}`);
  });

  // Level Attribute Ups Budget (p. 52: +2 every 4 levels — informational reference only)
  const levelAttrBudget = Math.floor(level / 4) * 2;
  const levelAttrSpent = ATTRS.reduce((acc, a) => acc + Math.max(0, parseInt(c.levelAttrUps?.[a.key] || 0, 10)), 0);

  // Origin attribute bonuses
  const oc = c.originChoices || {};
  if (c.origin === 'Inato' || c.origin === 'Derivado' || c.origin === 'Feto Amaldiçoado Híbrido') {
    const p2 = oc.attrPlus2 || 'int';
    const p1 = oc.attrPlus1 || 'des';
    attrs[p2].originBonus += 2;
    attrs[p2].sources.push(`Origem (${c.origin}): +2`);
    if (p1 !== p2) {
      attrs[p1].originBonus += 1;
      attrs[p1].sources.push(`Origem (${c.origin}): +1`);
    }
  } else if (c.origin === 'Herdado') {
    const clanDef = CLANS[c.clan];
    if (clanDef) {
      if (clanDef.attrPair) {
        const p2 = clanDef.attrPair.includes(oc.attrPlus2) ? oc.attrPlus2 : clanDef.attrPair[0];
        const p1 = clanDef.attrPair.find(x => x !== p2);
        attrs[p2].originBonus += 2;
        attrs[p2].sources.push(`${c.clan}: +2`);
        attrs[p1].originBonus += 1;
        attrs[p1].sources.push(`${c.clan}: +1`);
      } else {
        const p2 = oc.attrPlus2 || 'for';
        const p1 = oc.attrPlus1 || 'des';
        attrs[p2].originBonus += 2;
        attrs[p2].sources.push(`${c.clan}: +2`);
        if (p1 !== p2) {
          attrs[p1].originBonus += 1;
          attrs[p1].sources.push(`${c.clan}: +1`);
        }
      }
    }
  } else if (c.origin === 'Restringido') {
    ['for', 'des', 'con'].forEach(k => {
      const extra = parseInt(oc.restringidoPlus?.[k] || 0, 10);
      attrs[k].originBonus += 1 + extra;
      attrs[k].sources.push(`Restringido: +${1 + extra}`);
      attrs[k].cap = 26;
    });
  } else if (c.origin === 'Sem Técnica') {
    ATTRS.forEach(a => {
      const v = parseInt(oc.pick4?.[a.key] || 0, 10);
      if (v) {
        attrs[a.key].originBonus += v;
        attrs[a.key].sources.push(`Sem Técnica: +${v}`);
      }
    });
  } else if (c.origin === 'Corpo Amaldiçoado Mutante') {
    ATTRS.forEach(a => {
      const v = parseInt(oc.pick2?.[a.key] || 0, 10);
      if (v) {
        attrs[a.key].originBonus += v;
        attrs[a.key].sources.push(`Corpo Mutante: +${v}`);
      }
    });
  } else if (c.origin === 'Fantoche Definitivo') {
    ATTRS.forEach(a => {
      const v = parseInt(oc.pick3?.[a.key] || 0, 10);
      if (v) {
        attrs[a.key].originBonus += v;
        attrs[a.key].sources.push(`Fantoche Definitivo: +${v}`);
      }
    });
  }

  // Derivado cap increases every 4 levels
  if (c.origin === 'Derivado' && Array.isArray(oc.derivadoCapUps)) {
    oc.derivadoCapUps.forEach(k => {
      if (attrs[k]) {
        attrs[k].cap = Math.min(30, attrs[k].cap + 2);
      }
    });
  }

  // Accumulators for derived stats
  const derived = {
    ca: 0,
    iniciativa: 0,
    atencao: 0,
    movimento: 9,
    pvMax: 0,
    pvPerLevel: 0,
    peMax: 0,
    peMultiplier: 1,
    vigorBonus: 0,
    integridadeMax: 100,
    espacosMax: 0,
    cdBonus: 0,
    techHitBonus: 0,
    extraHitDice: 0,
    maxTechSkills: 0,
    maxTechSkillsHalfMaestria: 0,
    extraSkillCost: 0,
    rd: 0
  };
  const derivedSources = {
    ca: [], iniciativa: [], atencao: [], movimento: ['Base: 9m'],
    pvMax: [], peMax: [], integridadeMax: ['Base: 100'], espacosMax: [], cdBonus: [], rd: []
  };
  const weaponBonuses = {
    allHit: 0,
    allDmg: 0,
    allDice: 0,
    weaponDice: 0,
    techDmgDice: 0,
    techDmgFlat: 0,
    unarmedDice: 0,
    unarmedFlat: 0,
    unarmedDieMin: 0,
    unarmedCritBonus: 0,
    dieSteps: 0,
    maestriaOnlyDieSteps: 0,
    critBonus: 0,
    critBonusMin: 0,
    duelistBonus: 0,
    massiveDmg: 0,
    extraDiceTerms: [],
    globalWeaponProps: [],
    critExtraDice: 0,
    meleeDice: 0,
    meleeExtraTerms: [],
    weaponExtraTerms: [],
    unarmedOverride: null,
    rangedPowerAttack: false,
    correrEAtirar: false,
    imobilizacaoDie: '',
    groups: {}, // group -> { hit, dmg }
    groupDice: {},
    groupDieSteps: {},
    typeDieSteps: {},
    sources: []
  };
  let extraCombatStyleSlots = 0;
  let extraFundamentoSlots = 0;
  let extraDadivaSlots = 0;
  let rdFisicaExtra = 0;
  let rdRangedExtra = 0;
  let rdAlma = 0;
  const resistances = [];
  let hasShieldDefTech = false;
  let freeTechSkillsBonus = 0;
  let auraElementalOwned = false;
  const auraElementalChoices = [];
  let auraAprimoradaOwned = false;
  let auraExcessivaOn = false;
  let absorcaoOn = false;
  const afinidades = [];
  let hasPunhosDestruidores = false;
  let hasCombateAmaldicoado = false;
  const autoAllyGrants = [];
  const shikiMods = { pvBonus: 0, movBonus: 0, critBonus: 0, critDice: 0, melhorias: [], concentrarPoder: false, visionario: false, ctrlLv: 0 };
  const immunities = [];
  let seisOlhosCostRed = 0;
  let toqueTier = 0;
  let doubleInfinito = false;
  let jackpotActive = false;
  let hasLetalidadeCirurgica = false;
  let hasArmaNatural = false;
  let hasCarapacaMutante = false;
  let freeMartialTechs = 0;
  let hasFuriaVinganca = false;
  let hasBrutSanguinaria = false;
  let hasPosturaDevastacao = false;
  let hasInimigoComum = false;
  let hasAdrenalinaInt = false;
  let hasCorrerEAtirar = false;
  let hasInvestidaAprim = false;
  let hasExpandirRepertorio = false;
  let hasCorpoSupremoRD = false;
  let corpoSupremoChoice = '';
  let hasIndulgenteFeit = false;
  let hasNocaoPrep = false;
  let hasConcentrarAura = false;
  let hasPhysicalSkillsDisadvantage = false;
  let albatrozActive = false;
  let hasPurificacaoAlma = false;
  let infinitioScaleActive = false;
  let crObj = c.combatResources || {};
  let crStacks = crObj.stacks || {};
  // Forma de Vida Sintética (Corpo Amaldiçoado Mutante)
  if (c.origin === 'Corpo Amaldiçoado Mutante') {
    immunities.push('Venenoso / Envenenado (Forma de Vida Sintética)');
  }
  // Fantoche Amaldiçoado (Fantoche Definitivo — Enciclopédia p. 108)
  if (c.origin === 'Fantoche Definitivo') {
    immunities.push('Venenoso / Envenenado (Fantoche Amaldiçoado)');
    immunities.push('Dano na Alma (Fantoche Amaldiçoado)');
  }
  const postAptHooks = [];
  const postAttrHooks = [];
  let hasErguerGuarda = false;
  let hasEstadoBrutalidade = false;
  let espiritoDeLutaTargets = [];
  let hasSurtoAdrenalina = false;
  let hasAdrenalinaAbsoluta = false;
  let hasAtaqueInconsequente = false;
  let hasPreparacaoRapida = false;
  let disableRD = false;
  let capMoveVal = null;
  let physSkillsPenalty = 0;
  let healPerDieBonus = 0;

  const combatStylesActive = new Set();
  if (ownedSpecs.includes('Especialista em Combate')) {
    const csArr = Array.isArray(oc.combatStyles) && oc.combatStyles.length
      ? oc.combatStyles
      : (oc.combatStyle ? [oc.combatStyle] : []);
    csArr.forEach(st => { if (st) combatStylesActive.add(st); });
  }

  if (c.origin === 'Restringido') {
    derived.movimento += 3;
    derivedSources.movimento.push('Origem Restringido: +3m');
  }

  const skillAuto = {};
  const skillForcedState = {}; // 'maestria' | 'especialista'
  SKILLS_DEF.forEach(s => { skillAuto[s.name] = { bonus: 0, sources: [], doubleMaestria: false }; });

  const aptLevels = {
    energia: parseInt(c.aptitudeLevels?.energia || 0, 10),
    controle: parseInt(c.aptitudeLevels?.controle || 0, 10),
    barreira: parseInt(c.aptitudeLevels?.barreira || 0, 10),
    dominio: parseInt(c.aptitudeLevels?.dominio || 0, 10),
    reversa: parseInt(c.aptitudeLevels?.reversa || 0, 10)
  };
  const aptSources = { energia: [], controle: [], barreira: [], dominio: [], reversa: [] };
  let aptSharedFromMaster = false;
  if (sharedPuppetContext?.aptLevels) {
    aptSharedFromMaster = true;
    ['energia', 'controle', 'barreira', 'dominio', 'reversa'].forEach(k => {
      const mVal = parseInt(sharedPuppetContext.aptLevels[k] || 0, 10);
      if (mVal > aptLevels[k]) {
        aptLevels[k] = mVal;
        aptSources[k].push(`Mestre (${sharedPuppetContext.masterName}): ${mVal}`);
      }
    });
  }
  const aptPointsBudget = Math.floor(level / 2) + (level >= 10 ? 1 : 0) + (level >= 20 ? 1 : 0);
  const aptPointsSpent = Object.values(aptLevels).reduce((a, b) => a + b, 0);

  let allSkillsMod = 0;

  function upgradeSkill(skName, sourceLabel) {
    const skDef = SKILLS_DEF.find(s => s.name === skName);
    if (!skDef) return;
    const baseState = skillForcedState[skName] || c.skills?.[skName] || 'none';
    if (baseState === 'none') {
      skillForcedState[skName] = 'maestria';
      skillAuto[skName].sources.push(`${sourceLabel}: Maestria`);
    } else if (!skDef.noEspec) {
      skillForcedState[skName] = 'especialista';
      skillAuto[skName].sources.push(`${sourceLabel}: Especialista`);
    }
  }

  function applyEffect(eff, sourceLabel, specContext = null) {
    if (!eff) return;
    const effLv = (eff.useSpecLevel || eff.spec)
      ? (specLevels[eff.spec || specContext] || level)
      : level;
    switch (eff.type) {
      case 'attr': {
        const k = eff.target;
        if (attrs[k]) {
          attrs[k].autoBonus += eff.value;
          attrs[k].sources.push(`${sourceLabel}: ${fmtSign(eff.value)}`);
          if (eff.raiseCap) attrs[k].cap = Math.min(30, attrs[k].cap + eff.value);
          if (eff.capIncrease) attrs[k].cap = Math.min(30, attrs[k].cap + eff.capIncrease);
          if (eff.capTarget) attrs[k].cap = Math.max(attrs[k].cap, eff.capTarget);
        }
        break;
      }
      case 'attrMaxCap': {
        const k = eff.target;
        if (attrs[k]) {
          attrs[k].hardMaxCap = Math.min(attrs[k].hardMaxCap, eff.value);
          attrs[k].cap = Math.min(attrs[k].cap, eff.value);
          attrs[k].sources.push(`${sourceLabel}: máx ${eff.value}`);
        }
        break;
      }
      case 'attrCap': {
        const k = eff.target;
        if (attrs[k]) attrs[k].cap = Math.min(30, attrs[k].cap + eff.value);
        break;
      }
      case 'derived': {
        if (derived[eff.target] !== undefined) {
          derived[eff.target] += eff.value;
          if (derivedSources[eff.target]) {
            derivedSources[eff.target].push(`${sourceLabel}: ${fmtSign(eff.value)}`);
          }
        }
        break;
      }
      case 'addMaestriaDerived': {
        if (derived[eff.target] !== undefined) {
          derived[eff.target] += maestria;
          if (derivedSources[eff.target]) {
            derivedSources[eff.target].push(`${sourceLabel}: +${maestria}`);
          }
        }
        break;
      }
      case 'addLevelDerived': {
        if (derived[eff.target] !== undefined) {
          derived[eff.target] += level;
          if (derivedSources[eff.target]) {
            derivedSources[eff.target].push(`${sourceLabel}: +${level}`);
          }
        }
        break;
      }
      case 'addHalfLevelDerived': {
        if (derived[eff.target] !== undefined) {
          derived[eff.target] += halfLevel;
          if (derivedSources[eff.target]) {
            derivedSources[eff.target].push(`${sourceLabel}: +${halfLevel}`);
          }
        }
        break;
      }
      case 'addSpecLevelDerived': {
        const sLv = specLevels[eff.spec || specContext] || level;
        if (derived[eff.target] !== undefined && sLv) {
          derived[eff.target] += sLv;
          if (derivedSources[eff.target]) {
            derivedSources[eff.target].push(`${sourceLabel}: +${sLv}`);
          }
        }
        break;
      }
      case 'addHalfSpecLevelDerived': {
        const sLv = specLevels[eff.spec || specContext] || level;
        const val = Math.floor(sLv / 2);
        if (derived[eff.target] !== undefined && val) {
          derived[eff.target] += val;
          if (derivedSources[eff.target]) {
            derivedSources[eff.target].push(`${sourceLabel}: +${val}`);
          }
        }
        break;
      }
      case 'derivedLevel10': {
        const val = effLv >= 10 ? eff.high : eff.low;
        if (derived[eff.target] !== undefined && val) {
          derived[eff.target] += val;
          if (derivedSources[eff.target]) {
            derivedSources[eff.target].push(`${sourceLabel}: ${fmtSign(val)}`);
          }
        }
        break;
      }
      case 'per2LevelsDerived': {
        const val = Math.floor(level / 2) * (eff.value || 1);
        if (derived[eff.target] !== undefined && val) {
          derived[eff.target] += val;
          if (derivedSources[eff.target]) {
            derivedSources[eff.target].push(`${sourceLabel}: +${val}`);
          }
        }
        break;
      }
      case 'infinitoScale': {
        const v = 2 + (level >= 5 ? 2 : 0) + (level >= 9 ? 2 : 0) + (level >= 13 ? 2 : 0) + (level >= 17 ? 2 : 0);
        derived.ca += v;
        derivedSources.ca.push(`${sourceLabel}: +${v}`);
        derived.rd += v;
        derivedSources.rd.push(`${sourceLabel}: +${v}`);
        break;
      }
      case 'pvAddSpecLevel': {
        const sLv = specLevels[eff.spec || specContext] || level;
        if (sLv) {
          derived.pvMax += sLv;
          derivedSources.pvMax.push(`${sourceLabel}: +${sLv}`);
        }
        break;
      }
      case 'peMultiplier': {
        derived.peMultiplier *= eff.value;
        derivedSources.peMax.push(`${sourceLabel}: ×${eff.value}`);
        break;
      }
      case 'pvPerLevel': {
        derived.pvPerLevel += eff.value;
        derivedSources.pvMax.push(`${sourceLabel}: +${eff.value}/nível`);
        break;
      }
      case 'extraCombatStyleSlot': {
        extraCombatStyleSlots += eff.value || 1;
        break;
      }
      case 'extraFundamentoSlot': {
        extraFundamentoSlots += (effLv >= 12 ? (eff.high || 2) : (eff.low || 1));
        break;
      }
      case 'extraDadivaSlot': {
        extraDadivaSlots += eff.value || 1;
        break;
      }
      case 'skillBonus': {
        if (skillAuto[eff.target]) {
          skillAuto[eff.target].bonus += eff.value;
          skillAuto[eff.target].sources.push(`${sourceLabel}: ${fmtSign(eff.value)}`);
        }
        break;
      }
      case 'skillAddMaestria': {
        if (skillAuto[eff.target]) {
          skillAuto[eff.target].bonus += maestria;
          skillAuto[eff.target].sources.push(`${sourceLabel}: +${maestria}`);
        }
        break;
      }
      case 'skillAddHalfLevel': {
        if (skillAuto[eff.target] && halfLevel) {
          skillAuto[eff.target].bonus += halfLevel;
          skillAuto[eff.target].sources.push(`${sourceLabel}: +${halfLevel}`);
        }
        break;
      }
      case 'skillAddLevel': {
        if (skillAuto[eff.target] && level) {
          skillAuto[eff.target].bonus += level;
          skillAuto[eff.target].sources.push(`${sourceLabel}: +${level}`);
        }
        break;
      }
      case 'skillBonusScale4': {
        if (skillAuto[eff.target]) {
          const val = (eff.base || 2) + Math.floor(effLv / 4);
          skillAuto[eff.target].bonus += val;
          skillAuto[eff.target].sources.push(`${sourceLabel}: +${val}`);
        }
        break;
      }
      case 'skillBonusLevel10_20': {
        if (skillAuto[eff.target]) {
          const val = (eff.base || 2) + (effLv >= 10 ? 1 : 0) + (effLv >= 20 ? 1 : 0);
          skillAuto[eff.target].bonus += val;
          skillAuto[eff.target].sources.push(`${sourceLabel}: +${val}`);
        }
        break;
      }
      case 'allSkills': {
        allSkillsMod += eff.value;
        break;
      }
      case 'allSkillsLevel10': {
        allSkillsMod += effLv >= 10 ? (eff.high ?? 2) : (eff.low ?? 1);
        break;
      }
      case 'skillDoubleMaestria': {
        if (skillAuto[eff.target]) {
          skillAuto[eff.target].doubleMaestria = true;
          skillAuto[eff.target].sources.push(`${sourceLabel}: 2× Maestria`);
        }
        break;
      }
      case 'skillUpgrade': {
        upgradeSkill(eff.target, sourceLabel);
        break;
      }
      case 'skillGrantMaestria': {
        const sk = eff.target;
        if (skillAuto[sk]) {
          if (!skillForcedState[sk] && (c.skills?.[sk] || 'none') === 'none') {
            skillForcedState[sk] = 'maestria';
          }
          skillAuto[sk].sources.push(`${sourceLabel}: Maestria`);
        }
        break;
      }
      case 'skillGrantEspecialista': {
        const sk = eff.target;
        const skDef = SKILLS_DEF.find(s => s.name === sk);
        if (skDef && !skDef.noEspec) {
          skillForcedState[sk] = 'especialista';
          skillAuto[sk].sources.push(`${sourceLabel}: Especialista`);
        }
        break;
      }
      case 'skillUpgradeAndAttr': {
        const sk = eff.target;
        const skDef = SKILLS_DEF.find(s => s.name === sk);
        if (skDef) {
          attrs[skDef.attr].autoBonus += eff.value;
          attrs[skDef.attr].sources.push(`${sourceLabel}: +${eff.value}`);
          upgradeSkill(sk, sourceLabel);
        }
        break;
      }
      case 'clanSkillsUpgrade': {
        if (c.origin === 'Herdado') {
          const clanDef = CLANS[c.clan];
          const cSkills = clanDef?.skills || oc.clanSkills || [];
          cSkills.forEach(skName => upgradeSkill(skName, sourceLabel));
        }
        break;
      }
      case 'combatStyle': {
        if (eff.target) combatStylesActive.add(eff.target);
        break;
      }
      case 'dualWieldCA': {
        const eqCount = (c.weapons || []).filter(w => w.equipped).length;
        if (eqCount >= 2) {
          derived.ca += eff.value || 1;
          derivedSources.ca.push(`${sourceLabel}: +${eff.value || 1}`);
        }
        break;
      }
      case 'caAddMaestriaIfMartial': {
        const hasMartial = (c.weapons || []).some(w => w.equipped && ((w.cat || '').includes('Marcial') || w.skill === 'Luta' || (oc.dedicatedWeapons || []).includes(w.id)));
        if (hasMartial) {
          derived.ca += maestria;
          derivedSources.ca.push(`${sourceLabel}: +${maestria}`);
        }
        break;
      }
      case 'weaponGroupBonus': {
        const g = eff.group;
        weaponBonuses.groups[g] = weaponBonuses.groups[g] || { hit: 0, dmg: 0 };
        weaponBonuses.groups[g].hit += eff.hit || 0;
        weaponBonuses.groups[g].dmg += eff.dmg || 0;
        weaponBonuses.sources.push(`${sourceLabel} (${g})`);
        break;
      }
      case 'weaponGroupDice': {
        const g = eff.group;
        weaponBonuses.groupDice[g] = (weaponBonuses.groupDice[g] || 0) + (eff.value || 1);
        weaponBonuses.sources.push(`${sourceLabel}: ${fmtSign(eff.value || 1)} dado(s) (${g})`);
        break;
      }
      case 'weaponGroupDieStep': {
        const g = eff.group;
        weaponBonuses.groupDieSteps[g] = (weaponBonuses.groupDieSteps[g] || 0) + (eff.value || 1);
        weaponBonuses.sources.push(`${sourceLabel}: ${fmtSign(eff.value || 1)} passo (${g})`);
        break;
      }
      case 'weaponTypeDieStep': {
        const tp = eff.target;
        weaponBonuses.typeDieSteps[tp] = (weaponBonuses.typeDieSteps[tp] || 0) + (eff.value || 1);
        weaponBonuses.sources.push(`${sourceLabel}: ${fmtSign(eff.value || 1)} passo (${tp})`);
        break;
      }
      case 'globalWeaponProp': {
        const prop = eff.target;
        if (prop && !weaponBonuses.globalWeaponProps.includes(prop)) {
          weaponBonuses.globalWeaponProps.push(prop);
          weaponBonuses.sources.push(`${sourceLabel}: ${prop} (global)`);
          if (prop === 'Catalisadora') applyEffect({ type: 'derived', target: 'cdBonus', value: 3 }, `${sourceLabel} (${prop})`);
          else if (prop === 'Canalizadora') applyEffect({ type: 'derived', target: 'cdBonus', value: 1 }, `${sourceLabel} (${prop})`);
          else if (prop === 'Amplificadora') applyEffect({ type: 'techDmgDice', value: 1 }, `${sourceLabel} (${prop})`);
          else if (prop === 'Discreta') applyEffect({ type: 'skillBonus', target: 'Furtividade', value: 3 }, `${sourceLabel} (${prop})`);
          else if (prop === 'Defensora') applyEffect({ type: 'derived', target: 'ca', value: 2 }, `${sourceLabel} (${prop})`);
          else if (prop === 'Otimizada') applyEffect({ type: 'derived', target: 'iniciativa', value: 2 }, `${sourceLabel} (${prop})`);
          else if (prop === 'Balanceada') {
            applyEffect({ type: 'skillBonus', target: 'Atletismo', value: 2 }, `${sourceLabel} (${prop})`);
            applyEffect({ type: 'skillBonus', target: 'Acrobacia', value: 2 }, `${sourceLabel} (${prop})`);
          } else if (prop === 'Imponente') applyEffect({ type: 'skillBonus', target: 'Intimidação', value: 3 }, `${sourceLabel} (${prop})`);
        }
        break;
      }
      case 'weaponAllBonus': {
        weaponBonuses.allHit += eff.hit || 0;
        weaponBonuses.allDmg += eff.dmg || 0;
        weaponBonuses.sources.push(sourceLabel);
        break;
      }
      case 'dmgDice': {
        const v = Number(eff.value) || 0;
        weaponBonuses.allDice += v;
        weaponBonuses.techDmgDice += v;
        weaponBonuses.sources.push(`${sourceLabel}: ${fmtSign(v)} dado(s)`);
        break;
      }
      case 'weaponDice': {
        const v = Number(eff.value) || 0;
        weaponBonuses.weaponDice += v;
        weaponBonuses.sources.push(`${sourceLabel}: ${fmtSign(v)} dado(s) arma`);
        break;
      }
      case 'techDmgDice': {
        const v = Number(eff.value) || 0;
        weaponBonuses.techDmgDice += v;
        weaponBonuses.sources.push(`${sourceLabel}: ${fmtSign(v)} dado(s) téc.`);
        break;
      }
      case 'techDmgFlat': {
        const v = Number(eff.value) || 0;
        weaponBonuses.techDmgFlat += v;
        weaponBonuses.sources.push(`${sourceLabel}: ${fmtSign(v)} dano téc.`);
        break;
      }
      case 'unarmedDice': {
        const v = Number(eff.value) || 0;
        weaponBonuses.unarmedDice += v;
        weaponBonuses.sources.push(`${sourceLabel}: ${fmtSign(v)} dado(s) punho`);
        break;
      }
      case 'unarmedFlatAddMaestria': {
        weaponBonuses.unarmedFlat += maestria;
        weaponBonuses.sources.push(`${sourceLabel}: +${maestria} dano desarmado`);
        break;
      }
      case 'unarmedCritBonus': {
        const v = Number(eff.value) || 1;
        weaponBonuses.unarmedCritBonus += v;
        weaponBonuses.sources.push(`${sourceLabel}: crit desarmado -${v}`);
        break;
      }
      case 'dmgDieStep': {
        const v = Number(eff.value) || 0;
        if (eff.requireWeaponMaestria) {
          weaponBonuses.maestriaOnlyDieSteps = (weaponBonuses.maestriaOnlyDieSteps || 0) + v;
          weaponBonuses.sources.push(`${sourceLabel}: ${fmtSign(v)} passo (c/ maestria)`);
        } else {
          weaponBonuses.dieSteps += v;
          weaponBonuses.sources.push(`${sourceLabel}: ${fmtSign(v)} passo dado`);
        }
        break;
      }
      case 'extraDmgDice': {
        if (eff.value) {
          weaponBonuses.extraDiceTerms.push(String(eff.value).trim());
          weaponBonuses.sources.push(`${sourceLabel}: +${eff.value}`);
        }
        break;
      }
      case 'allDmgBonus': {
        const v = Number(eff.value) || 0;
        weaponBonuses.allDmg += v;
        weaponBonuses.sources.push(`${sourceLabel}: ${fmtSign(v)} dano`);
        break;
      }
      case 'allHitBonus': {
        const v = Number(eff.value) || 0;
        weaponBonuses.allHit += v;
        derived.techHitBonus += v;
        weaponBonuses.sources.push(`${sourceLabel}: ${fmtSign(v)} acerto`);
        break;
      }
      case 'critBonus': {
        const v = Number(eff.value) || 0;
        weaponBonuses.critBonus += v;
        weaponBonuses.sources.push(`${sourceLabel}: crit ${v >= 0 ? '-' + v : '+' + Math.abs(v)}`);
        break;
      }
      case 'critBonusSetMin': {
        const v = Number(eff.value) || 2;
        weaponBonuses.critBonusMin = Math.max(weaponBonuses.critBonusMin, v);
        weaponBonuses.sources.push(`${sourceLabel}: crit -${v}`);
        break;
      }
      case 'techHitScale4': {
        derived.techHitBonus += (eff.base || 2) + Math.floor(effLv / 4);
        break;
      }
      case 'aptitudeLevel': {
        if (aptLevels[eff.target] !== undefined) {
          aptLevels[eff.target] = clamp(aptLevels[eff.target] + eff.value, 0, 5);
          aptSources[eff.target].push(`${sourceLabel}: +${eff.value}`);
        }
        break;
      }
      case 'maxTechSkills': {
        derived.maxTechSkills += eff.value;
        break;
      }
      case 'maxTechSkillsHalfMaestria': {
        derived.maxTechSkillsHalfMaestria += Math.floor(maestria / 2);
        break;
      }
      case 'caAddAttrMod':
      case 'caAddAttrLimitedByLevel':
      case 'pvAddAttrTotal':
      case 'rdAddAttrMod':
      case 'iniciativaAddAttrMod':
      case 'skillAddAttrMod':
      case 'sentidosAgucados':
      case 'pvReplaceConAttrCap4':
      case 'shieldCAToTR': {
        postAttrHooks.push({ eff, sourceLabel, specContext });
        break;
      }
      case 'setMoveZero': {
        derived._moveZero = true;
        break;
      }
      case 'halveMove': {
        derived._halveMove = true;
        break;
      }
      case 'disableRD': {
        disableRD = true;
        break;
      }
      case 'capMove': {
        const mv = Number(eff.value);
        if (Number.isFinite(mv) && mv >= 0) {
          capMoveVal = capMoveVal === null ? mv : Math.min(capMoveVal, mv);
        }
        break;
      }
      case 'meleeHitBonus': {
        const mh = Number(eff.value) || 0;
        weaponBonuses.meleeHit = (weaponBonuses.meleeHit || 0) + mh;
        if (mh) weaponBonuses.sources.push(`${sourceLabel}: ${fmtSign(mh)} acerto CaC`);
        break;
      }
      case 'physSkillsPenalty': {
        physSkillsPenalty += Number(eff.value) || 0;
        break;
      }
      case 'healPerDieBonus': {
        healPerDieBonus += Number(eff.value) || 0;
        break;
      }
      case 'grantAlly': {
        autoAllyGrants.push({
          sourceKey: eff._sourceKey || `auto:${sourceLabel}:${autoAllyGrants.length}`,
          sourceLabel,
          defaultType: ALLY_TYPES_DEF[eff.target] ? eff.target : (eff.restricted ? 'Assassino' : 'Analista'),
          tierScale: eff.tierScale || '1_6_11',
          restricted: !!eff.restricted
        });
        break;
      }
      case 'auraElemental': {
        auraElementalOwned = true;
        if (eff.target) auraElementalChoices.push(eff.target);
        break;
      }
      case 'auraElementalAprimorada': {
        auraElementalOwned = true;
        auraAprimoradaOwned = true;
        break;
      }
      case 'auraExcessiva': {
        auraExcessivaOn = true;
        break;
      }
      case 'absorcaoElemental': {
        absorcaoOn = true;
        break;
      }
      case 'afinidadeAmpliada': {
        if (eff.target && !afinidades.includes(eff.target)) afinidades.push(eff.target);
        break;
      }
      case 'resistPhysical': {
        resistances.push('Resistência: Dano Físico (Aura Impenetrável)');
        break;
      }
      case 'immunePhysical': {
        resistances.push('Imunidade: Dano Físico (Casulo de Energia)');
        break;
      }
      case 'caAddOnePlusApt':
      case 'caAddApt':
      case 'rdFisicaTwiceApt':
      case 'rdRangedTwiceApt': {
        postAptHooks.push({ eff, sourceLabel });
        break;
      }
      case 'rdFisicaMaestria': {
        rdFisicaExtra += maestria;
        break;
      }
      case 'shieldDefensiveTech': {
        hasShieldDefTech = true;
        break;
      }
      case 'cdAddHalfMaestria': {
        const b = Math.floor(maestria / 2);
        derived.cdBonus += b;
        derivedSources.cdBonus.push(`${sourceLabel}: +${b}`);
        break;
      }
      case 'soulRDHalfLevel': {
        rdAlma += halfLevel;
        break;
      }
      case 'soulRD': {
        rdAlma += Number(eff.value) || 0;
        break;
      }
      case 'freeTechSkills': {
        freeTechSkillsBonus += Number(eff.value) || 1;
        break;
      }
      case 'freeTechSkillsLevel10': {
        freeTechSkillsBonus += level >= 10 ? (eff.high || 2) : (eff.low || 1);
        break;
      }
      case 'punhosDestruidores': {
        hasPunhosDestruidores = true;
        break;
      }
      case 'combateAmaldicoado': {
        hasCombateAmaldicoado = true;
        break;
      }
      case 'skillReplaceAttrIfHigher': {
        postAttrHooks.push({ eff, sourceLabel, specContext });
        break;
      }
      case 'ignorarDor': {
        const emp = clamp(parseInt(c.empolgacao || 1, 10) || 1, 1, 5);
        derived.rd += emp;
        rdFisicaExtra += emp;
        derivedSources.rd.push(`${sourceLabel} (Empolgação ${emp}): +${emp} geral / +${emp * 2} físico`);
        break;
      }
      case 'fluxoEmpolgacao': {
        const emp = clamp(parseInt(c.empolgacao || 1, 10) || 1, 1, 5);
        if (emp > 1) applyEffect({ type: 'allHitBonus', value: emp - 1 }, `${sourceLabel} (Empolgação ${emp})`);
        break;
      }
      case 'estadoBrutalidade': {
        hasEstadoBrutalidade = true;
        break;
      }
      case 'espiritoDeLuta': {
        espiritoDeLutaTargets.push({ target: eff.target || 'Luta', sourceLabel });
        break;
      }
      case 'erguerGuarda': {
        hasErguerGuarda = true;
        break;
      }
      case 'preparacaoRapida': {
        hasPreparacaoRapida = true;
        break;
      }
      case 'surtoAdrenalina': {
        hasSurtoAdrenalina = true;
        break;
      }
      case 'adrenalinaAbsoluta': {
        hasAdrenalinaAbsoluta = true;
        break;
      }
      case 'ataqueInconsequente': {
        hasAtaqueInconsequente = true;
        break;
      }
      case 'focoNoInimigo': {
        applyEffect({ type: 'allHitBonus', value: 3 }, sourceLabel);
        weaponBonuses.extraDiceTerms.push(level >= 15 ? '3d6' : level >= 7 ? '2d6' : '1d6');
        weaponBonuses.sources.push(`${sourceLabel}: +3 acerto / +${level >= 15 ? '3d6' : level >= 7 ? '2d6' : '1d6'}`);
        break;
      }
      case 'cacadorFeiticeiros': {
        derived.rd += 2;
        derivedSources.rd.push(`${sourceLabel}: +2`);
        applyEffect({ type: 'allHitBonus', value: 1 }, sourceLabel);
        ['Fortitude', 'Reflexos', 'Vontade', 'Astúcia'].forEach(sk => applyEffect({ type: 'skillBonus', target: sk, value: 1 }, sourceLabel));
        weaponBonuses.extraDiceTerms.push('1d6');
        weaponBonuses.sources.push(`${sourceLabel}: +1d6 vs feiticeiros`);
        break;
      }
      case 'shikiGlobalPVMaestria5': {
        shikiMods.pvBonus += maestria * 5;
        break;
      }
      case 'shikiGlobalMovScale5': {
        shikiMods.movBonus += 1.5 * (1 + Math.floor(level / 5));
        break;
      }
      case 'shikiGlobalCrit': {
        shikiMods.critBonus += Number(eff.value) || 1;
        break;
      }
      case 'guardaViva': {
        const ns = clamp(parseInt(c.nearbyShikis || 0, 10) || 0, 0, 10);
        if (ns > 0) {
          derived.ca += ns * 2;
          derivedSources.ca.push(`${sourceLabel} (${ns} inv.): +${ns * 2}`);
        }
        break;
      }
      case 'grantImmunity': {
        if (eff.target && !immunities.includes(eff.target)) immunities.push(eff.target);
        break;
      }
      case 'grantResistance': {
        if (eff.target && !resistances.includes(eff.target)) resistances.push(eff.target);
        break;
      }
      case 'grantNote': {
        if (eff.value && !resistances.includes(eff.value)) resistances.push(eff.value);
        break;
      }
      case 'critExtraDice': {
        weaponBonuses.critExtraDice += Number(eff.value) || 1;
        break;
      }
      case 'corpoSupremoRD': {
        hasCorpoSupremoRD = true;
        corpoSupremoChoice = eff.target && eff.target !== '$choice' ? eff.target : (oc.corpoSupremoResist || '');
        break;
      }
      case 'furiaVinganca': { hasFuriaVinganca = true; break; }
      case 'brutalidadeSanguinaria': { hasBrutSanguinaria = true; break; }
      case 'armasAbsolutas': {
        applyEffect({ type: 'dmgDieStep', value: 1 }, sourceLabel);
        applyEffect({ type: 'allHitBonus', value: 2 }, sourceLabel);
        break;
      }
      case 'posturaDevastacao': { hasPosturaDevastacao = true; break; }
      case 'controladorMelhoria': {
        const mn = eff.target && eff.target !== '$choice' ? eff.target : '';
        if (mn && !shikiMods.melhorias.includes(mn)) shikiMods.melhorias.push(mn);
        break;
      }
      case 'shikiGlobalCritDice': {
        shikiMods.critDice += Number(eff.value) || 2;
        break;
      }
      case 'expandirRepertorio': { hasExpandirRepertorio = true; break; }
      case 'letalidadeCirurgica': { hasLetalidadeCirurgica = true; break; }
      case 'inimigoComum': { hasInimigoComum = true; break; }
      case 'freeMartialTechs': { freeMartialTechs += Number(eff.value) || 2; break; }
      case 'adrenalinaIntensificadora': { hasAdrenalinaInt = true; break; }
      case 'rangedPowerAttack': { weaponBonuses.rangedPowerAttack = true; break; }
      case 'correrEAtirar': { hasCorrerEAtirar = true; weaponBonuses.correrEAtirar = true; break; }
      case 'imobilizacaoDice': {
        const imD = level >= 18 ? '4d6' : level >= 12 ? '3d6' : level >= 6 ? '2d6' : '1d6';
        weaponBonuses.imobilizacaoDie = imD;
        break;
      }
      case 'investidaAprimorada': { hasInvestidaAprim = true; break; }
      case 'nocaoPreparacao': { hasNocaoPrep = true; break; }
      case 'concentrarAura': { hasConcentrarAura = true; break; }
      case 'transferenciaAura': { break; }
      case 'auraContencao': {
        if (skillAuto['Atletismo']) skillAuto['Atletismo'].sources.push(`${sourceLabel}: +3 Agarrar`);
        break;
      }
      case 'seisOlhosCostRed': { seisOlhosCostRed = 1; break; }
      case 'toqueTier': { toqueTier = Math.max(toqueTier, Number(eff.value) || 0); break; }
      case 'meleeDice': { weaponBonuses.meleeDice += Number(eff.value) || 1; break; }
      case 'meleeExtraDie': { if (eff.value) weaponBonuses.meleeExtraTerms.push(eff.value); break; }
      case 'weaponExtraDie': { if (eff.value) weaponBonuses.weaponExtraTerms.push(eff.value); break; }
      case 'revestimentoGelo': {
        if (oc.revestimentoGeloMode === 'armadura') {
          derived.rd += 4;
          derivedSources.rd.push(`${sourceLabel} (Armadura): +4`);
        } else {
          weaponBonuses.meleeExtraTerms.push('1d10 Congelante');
        }
        break;
      }
      case 'revestimentoEspinhos': {
        if (oc.revestimentoEspinhosMode === 'armadura') {
          resistances.push('Espinhos (Armadura): atacante corpo-a-corpo sofre dano');
        } else {
          weaponBonuses.meleeExtraTerms.push('1d10 Perfurante');
        }
        break;
      }
      case 'acumuloVelocidade': {
        const vst = clamp(parseInt(crStacks.velocidade || 0, 10) || 0, 0, 10);
        if (vst > 0) {
          derived.movimento += vst * 3;
          derivedSources.movimento.push(`${sourceLabel} (${vst}×): +${vst * 3}m`);
        }
        break;
      }
      case 'unarmedOverride': {
        weaponBonuses.unarmedOverride = { dmg: eff.dmg || '1d6', dmgType: eff.dmgType || 'Perfurante' };
        break;
      }
      case 'doubleInfinito': { doubleInfinito = true; break; }
      case 'jackpotActive': { jackpotActive = true; break; }
      case 'armaNatural': { hasArmaNatural = true; break; }
      case 'carapacaLv10Immunity': { hasCarapacaMutante = true; break; }
      case 'indulgenteFeiticaria': { hasIndulgenteFeit = true; break; }
      case 'redeDeteccao': {
        const ns = clamp(parseInt(c.nearbyShikis || 0, 10) || 0, 0, 10);
        if (ns > 0) {
          derived.atencao += ns * 2;
          derivedSources.atencao.push(`${sourceLabel} (${ns} inv.): +${ns * 2}`);
          applyEffect({ type: 'skillBonus', target: 'Percepção', value: ns * 2 }, sourceLabel);
        }
        break;
      }
      case 'physicalSkillsDisadvantage': {
        hasPhysicalSkillsDisadvantage = true;
        break;
      }
      case 'albatrozMode': {
        albatrozActive = true;
        break;
      }
      case 'purificacaoAlma': {
        hasPurificacaoAlma = true;
        break;
      }
      case 'levelSteps': {
        const steps = Array.isArray(eff.steps) ? eff.steps : [];
        if (!steps.length) break;
        const activeSteps = steps.filter(s => s && effLv >= (parseInt(s.minLv, 10) || 1)).sort((a, b) => (parseInt(a.minLv, 10) || 1) - (parseInt(b.minLv, 10) || 1));
        if (!activeSteps.length) break;
        const subType = eff.effectType || 'derived';
        const subLbl = `${sourceLabel} (Nív. ${effLv})`;
        if (subType === 'extraDmgDice') {
          if (eff.mode === 'replace') {
            const top = activeSteps[activeSteps.length - 1];
            if (top?.value) applyEffect({ type: 'extraDmgDice', value: String(top.value) }, subLbl, specContext);
          } else {
            activeSteps.forEach(s => { if (s.value) applyEffect({ type: 'extraDmgDice', value: String(s.value) }, subLbl, specContext); });
          }
        } else {
          let totalVal = 0;
          if (eff.mode === 'replace') {
            totalVal = Number(activeSteps[activeSteps.length - 1]?.value) || 0;
          } else {
            totalVal = activeSteps.reduce((acc, s) => acc + (Number(s.value) || 0), 0);
          }
          if (totalVal !== 0) {
            applyEffect({ type: subType, target: eff.target, value: totalVal, raiseCap: subType === 'attr' }, subLbl, specContext);
          }
        }
        break;
      }
    }
  }

  // Apply Origin Anatomies (Feto Amaldiçoado Híbrido)
  if (c.origin === 'Feto Amaldiçoado Híbrido' && Array.isArray(oc.anatomies)) {
    oc.anatomies.forEach(an => {
      const obj = typeof an === 'string' ? { name: an } : an;
      if (obj.active === false) return;
      const effs = resolveItemEffects('anatomy', obj, c.spec);
      effs.forEach(ef => applyEffect(ef, `Anatomia (${obj.name})`));
    });
  }

  // Apply Origin Dádivas do Céu (Restringido)
  if (c.origin === 'Restringido' && Array.isArray(oc.dadivas)) {
    oc.dadivas.forEach(dn => {
      const obj = typeof dn === 'string' ? { name: dn } : dn;
      if (obj.active === false) return;
      const effs = resolveItemEffects('dadiva', obj, c.spec);
      effs.forEach(ef => applyEffect(ef, `Dádiva (${obj.name})`));
    });
  }

  // Apply Talents
  (c.talents || []).forEach((t, ti) => {
    if (t.active === false) return;
    const effs = resolveItemEffects('talent', t, c.spec);
    effs.forEach(ef => applyEffect(ef.type === 'grantAlly' ? { ...ef, _sourceKey: t.allyKey || `talent:${ti}:${t.name}` } : ef, `Talento (${t.name})`));
  });

  // Pre-scan Concentrar Aura so disabled Aura aptitudes are truly suppressed this round
  const ownConcentrarAura = (c.aptitudes || []).some(a => a && a.name === 'Concentrar Aura' && a.active !== false);
  const ownedAuraApts = (c.aptitudes || []).filter(a => {
    if (!a || a.name === 'Concentrar Aura' || a.name === 'Transferência de Aura') return false;
    const def = (window.CATALOG?.aptitudes || []).find(x => x.name === a.name);
    return (a.category || def?.category || '') === 'Aura';
  }).map(a => a.name);
  const _compEnBonus = (c.trainings?.compreensao?.[1] ? 1 : 0) + ((c.trainings?.compreensao?.[4] && oc.trainingTargets?.compreensaoApt === 'energia') ? 1 : 0);
  const maxConcentrarPre = 1 + Math.min(5, (parseInt(c.aptitudeLevels?.energia || 0, 10)) + _compEnBonus);
  const concDisabledValid = ownConcentrarAura
    ? Array.from(new Set((c.concentrarAuraDisabled || []).filter(n => ownedAuraApts.includes(n)))).slice(0, maxConcentrarPre)
    : [];
  const concDisabledSet = new Set(concDisabledValid);
  const transferredOutName = (c.transferredAura?.active && c.transferredAura?.name) ? c.transferredAura.name : '';

  // Apply Aptitudes (including inherited master aptitudes for Fantoche Definitivo; skipping suppressed auras)
  const effectiveAptitudes = [...(c.aptitudes || [])];
  if (Array.isArray(sharedPuppetContext?.aptitudes)) {
    const ownedAptNamesLower = new Set(effectiveAptitudes.map(a => normalizePt(a?.name || '')));
    sharedPuppetContext.aptitudes.forEach(ma => {
      if (ma && !ownedAptNamesLower.has(normalizePt(ma.name || ''))) {
        effectiveAptitudes.push({ ...ma, _fromMaster: true });
      }
    });
  }
  effectiveAptitudes.forEach(a => {
    if (a.active === false) return;
    if (concDisabledSet.has(a.name)) return;
    if (transferredOutName && a.name === transferredOutName) return;
    const effs = resolveItemEffects('aptitude', a, c.spec);
    const lbl = a._fromMaster ? `Aptidão Mestre (${a.name})` : `Aptidão (${a.name})`;
    effs.forEach(ef => applyEffect(ef, lbl));
  });

  // Apply Specialization Abilities (passes sa.spec || c.spec for accurate Multiclasse scaling!)
  const ownedSpecAbNames = new Set();
  let anyPosturaActive = false;
  let frenesiActive = false;
  (c.specAbilities || []).forEach((sa, si) => {
    if (!sa) return;
    ownedSpecAbNames.add(sa.name);
    if (sa.active === false) return;
    if (/^Postura\s+/i.test(sa.name)) anyPosturaActive = true;
    if (sa.name === 'Frenesi') frenesiActive = true;
    if (sa.name.startsWith('Melhoria de Controlador:')) {
      const mName = sa.name.replace('Melhoria de Controlador:', '').trim();
      if (mName && !shikiMods.melhorias.includes(mName)) shikiMods.melhorias.push(mName);
    }
    if (sa.name === 'Concentrar Poder') shikiMods.concentrarPoder = true;
    if (sa.name === 'Visionário') shikiMods.visionario = true;
    const spCtx = sa.spec || c.spec;
    const effs = resolveItemEffects('specAbility', sa, spCtx);
    effs.forEach(ef => applyEffect(ef.type === 'grantAlly' ? { ...ef, _sourceKey: sa.allyKey || `spec:${si}:${sa.name}` } : ef, `Habilidade (${sa.name})`, spCtx));
  });

  // Apply Technique Skills (Habilidades de Técnica — custom or book enhancements!)
  (c.technique?.skills || []).forEach(sk => {
    if (sk.active === false) return;
    const effs = resolveItemEffects('techSkill', sk, c.spec);
    effs.forEach(ef => applyEffect(ef, `Técnica (${sk.name})`));
  });

  // Apply Trainings
  TRAININGS.forEach(tr => {
    const states = c.trainings?.[tr.id] || [];
    tr.steps.forEach((st, idx) => {
      if (states[idx] && st.effects) {
        st.effects.forEach(ef => applyEffect(ef, `${tr.name} (${st.label})`));
      }
    });
  });
  // v3.0: Treino de Compreensão (Completo) aplicado ANTES dos postAptHooks / Aura Elemental Aprimorada / Absorção!
  const compAptTarget = oc.trainingTargets?.compreensaoApt || '';
  if (c.trainings?.compreensao?.[4] && compAptTarget && aptLevels[compAptTarget] !== undefined) {
    aptLevels[compAptTarget] = clamp(aptLevels[compAptTarget] + 1, 0, 5);
    aptSources[compAptTarget].push('Treino de Compreensão (Completo): +1 nível');
  }

  // Apply Equipped Special Items (Acessórios & Itens customizados)
  (c.inventory || []).forEach(it => {
    if (!it.equipped || it.active === false) return;
    const effs = resolveItemEffects('item', it, c.spec);
    effs.forEach(ef => applyEffect(ef, `Item (${it.name})`));
  });

  // Apply Equipped Weapons Cursed Properties (incl. v3.0 Manejo de Arma freeCursedProp + Reluzente)
  (c.weapons || []).forEach(w => {
    if (!w.equipped) return;
    const manejoW = getManejoWeaponTraining(w, c);
    const rawWProps = [...(w.cursedProps || [])];
    if (manejoW.matched && manejoW.steps[4] && manejoW.freeCursedProp && !rawWProps.includes(manejoW.freeCursedProp)) {
      rawWProps.push(manejoW.freeCursedProp);
    }
    const props = Array.from(new Set(rawWProps));
    if (props.includes('Catalisadora')) {
      applyEffect({ type: 'derived', target: 'cdBonus', value: 3 }, `Arma (${w.name}: Catalisadora)`);
    } else if (props.includes('Canalizadora')) {
      applyEffect({ type: 'derived', target: 'cdBonus', value: 1 }, `Arma (${w.name}: Canalizadora)`);
    }
    props.forEach(prop => {
      if (prop === 'Amplificadora') applyEffect({ type: 'techDmgDice', value: 1 }, `Arma (${w.name}: Amplificadora)`);
      if (prop === 'Discreta') applyEffect({ type: 'skillBonus', target: 'Furtividade', value: 3 }, `Arma (${w.name}: Discreta)`);
      if (prop === 'Defensora') applyEffect({ type: 'derived', target: 'ca', value: 2 }, `Arma (${w.name}: Defensora)`);
      if (prop === 'Otimizada') applyEffect({ type: 'derived', target: 'iniciativa', value: 2 }, `Arma (${w.name}: Otimizada)`);
      if (prop === 'Balanceada') {
        applyEffect({ type: 'skillBonus', target: 'Atletismo', value: 2 }, `Arma (${w.name}: Balanceada)`);
        applyEffect({ type: 'skillBonus', target: 'Acrobacia', value: 2 }, `Arma (${w.name}: Balanceada)`);
      }
      if (prop === 'Imponente') applyEffect({ type: 'skillBonus', target: 'Intimidação', value: 3 }, `Arma (${w.name}: Imponente)`);
      if (prop === 'Reluzente') applyEffect({ type: 'skillBonus', target: 'Enganação', value: 3 }, `Arma (${w.name}: Reluzente)`);
    });
  });

  // Apply Kits de Ferramentas (LB pp. 164-167): automatic Ofício maestria + custom effects + Armeiro/Cozinheiro buffs
  const rawKitsList = Array.isArray(c.kits) ? c.kits : [];
  const kitSkillMatches = [];
  rawKitsList.forEach((kEntry, origIdx) => {
    const kObj = typeof kEntry === 'string' ? { name: kEntry, active: true } : kEntry;
    if (!kObj) return;
    const isActive = kObj.active !== false;
    const kDef = (window.CATALOG?.kits || []).find(x => x.name === kObj.name);
    const ofName = kObj.skill || kDef?.oficio || kDef?.skill || '';
    let matchedSlot = null;
    if (ofName) {
      const ofNorm = normalizePt(ofName);
      for (const sd of SKILLS_DEF) {
        const slotDisplay = sd.editableName ? (c.customSkillNames?.[sd.slotKey] || sd.name) : sd.name;
        if (normalizePt(sd.name) === ofNorm || normalizePt(slotDisplay) === ofNorm) {
          matchedSlot = sd.name;
          break;
        }
      }
      if (isActive && matchedSlot) {
        applyEffect({ type: 'skillGrantMaestria', target: matchedSlot }, `Kit (${kObj.name})`);
      }
    }
    if (isActive && (kObj.isCustom || (Array.isArray(kObj.effects) && kObj.effects.length))) {
      const kEffs = resolveItemEffects('kit', kObj, c.spec);
      kEffs.forEach(ef => applyEffect(ef, `Kit (${kObj.name})`));
    }
    kitSkillMatches.push({ origIdx, kObj, kDef, ofName, matchedSlot });
  });

  const kitBuffs = c.kitBuffs || {};
  const armM = parseInt(kitBuffs.armeiroMaestria || 0, 10) || maestria;
  if (kitBuffs.armeiroWeapon) {
    applyEffect({ type: 'weaponAllBonus', hit: 0, dmg: armM }, 'Kit: Ferramentas de Armeiro (Arma)');
  }
  const cookM = parseInt(kitBuffs.cookMaestria || 0, 10) || maestria;
  const activeMeals = Array.isArray(kitBuffs.mealProps) ? kitBuffs.mealProps : [];
  if (activeMeals.includes('Leve')) {
    const mv = 1.5 * Math.floor(cookM / 2);
    if (mv) applyEffect({ type: 'derived', target: 'movimento', value: mv }, 'Refeição (Leve)');
  }
  if (activeMeals.includes('Picante')) {
    const hb = Math.floor(cookM / 2);
    if (hb) applyEffect({ type: 'allHitBonus', value: hb }, 'Refeição (Picante)');
  }
  if (activeMeals.includes('Reforçada')) {
    applyEffect({ type: 'derived', target: 'ca', value: cookM }, 'Refeição (Reforçada)');
  }

  // Apply Votos de Restrição (supports multi-effect `effects[]`, legacy `autoMod`, and combat/damage/RD types)
  let activeVotosCount = 0;
  (c.votos || []).forEach(v => {
    if (v.status !== 'Quebrado') activeVotosCount++;
    if (v.status !== 'Ativo') return;

    const effList = Array.isArray(v.effects) && v.effects.length
      ? v.effects
      : (v.autoMod && v.autoMod.type && v.autoMod.type !== 'none' ? [v.autoMod] : []);

    effList.forEach(ef => {
      if (!ef || !ef.type || ef.type === 'none') return;
      if (ef.type === 'horaExtra') {
        const mult = v.mode === 'trabalho' ? 0.8 : 1.2;
        applyEffect({ type: 'peMultiplier', value: mult }, `Voto (${v.name}: ${v.mode === 'trabalho' ? 'Trabalho' : 'Hora Extra'})`);
      } else if (ef.type === 'revelandoMaoCD') {
        const bonus = 1 + Math.floor(maestria / 2);
        applyEffect({ type: 'derived', target: 'cdBonus', value: bonus }, `Voto (${v.name})`);
      } else if (ef.type === 'attrMaxCap') {
        applyEffect(ef, `Voto (${v.name})`);
      } else if (ef.type === 'peMultiplier') {
        const val = parseFloat(ef.value || 1);
        if (val) applyEffect({ type: 'peMultiplier', value: val }, `Voto (${v.name})`);
      } else if (['peMax', 'pvMax', 'cdBonus', 'ca', 'movimento', 'iniciativa', 'atencao', 'rd', 'vigorBonus', 'techHitBonus', 'espacosMax', 'integridadeMax'].includes(ef.type)) {
        const val = parseFloat(ef.value || 0);
        if (val) applyEffect({ type: 'derived', target: ef.type, value: val }, `Voto (${v.name})`);
      } else if (ef.type === 'attr' && ef.target) {
        const val = parseFloat(ef.value || 0);
        if (val) applyEffect({ type: 'attr', target: ef.target, value: val, raiseCap: true, capTarget: ef.capTarget }, `Voto (${v.name})`);
      } else if (ef.type === 'skillBonus' && ef.target) {
        const val = parseFloat(ef.value || 0);
        if (val) applyEffect({ type: 'skillBonus', target: ef.target, value: val }, `Voto (${v.name})`);
      } else if (['dmgDice', 'weaponDice', 'techDmgDice', 'techDmgFlat', 'unarmedDice', 'dmgDieStep', 'allDmgBonus', 'allHitBonus', 'critBonus', 'pvPerLevel', 'extraDmgDice', 'maxTechSkills', 'addLevelDerived', 'addHalfLevelDerived', 'addSpecLevelDerived', 'addHalfSpecLevelDerived'].includes(ef.type)) {
        applyEffect(ef, `Voto (${v.name})`);
      }
    });
  });

  // Apply Active Conditions (v3.0: official + customConditions + stacks + cascading grantConditions, cycle-safe)
  const officialCondList = Array.isArray(window.CATALOG?.conditions) ? window.CATALOG.conditions : [];
  const customCondList = Array.isArray(c.customConditions) ? c.customConditions.filter(cc => cc && cc.name) : [];
  const condLookup = new Map();
  officialCondList.forEach(cd => { if (cd && cd.name) condLookup.set(cd.name, { kind: 'official', def: cd }); });
  customCondList.forEach(cc => {
    if (cc.id) condLookup.set(cc.id, { kind: 'custom', def: cc });
    condLookup.set(cc.name, { kind: 'custom', def: cc });
  });
  const condStacksMap = (c.conditionStacks && typeof c.conditionStacks === 'object') ? c.conditionStacks : {};
  const effectiveConditions = [];
  const inheritedCondMap = {};
  const resolvedCondIds = new Set();

  function recordInherited(targetKey, fromLabel) {
    if (!fromLabel) return;
    if (!inheritedCondMap[targetKey]) inheritedCondMap[targetKey] = [];
    if (!inheritedCondMap[targetKey].includes(fromLabel)) inheritedCondMap[targetKey].push(fromLabel);
  }

  function resolveConditionCascade(rawKey, inheritedFrom = null, activeStack = null) {
    if (!rawKey) return;
    const entry = condLookup.get(rawKey);
    if (!entry) return;
    const visitKey = entry.kind === 'custom' ? (entry.def.id || entry.def.name) : entry.def.name;
    const displayName = entry.def.name;
    if (inheritedFrom) {
      recordInherited(visitKey, inheritedFrom);
      recordInherited(displayName, inheritedFrom);
    }
    if (resolvedCondIds.has(visitKey)) return;
    if (activeStack && activeStack.has(visitKey)) return; // cycle guard (A -> B -> A)
    resolvedCondIds.add(visitKey);
    const nextStack = activeStack ? new Set(activeStack) : new Set();
    nextStack.add(visitKey);

    if (entry.kind === 'official') {
      effectiveConditions.push({ kind: 'official', key: visitKey, name: displayName, stacks: 1, inherited: !!inheritedFrom });
      const lbl = `Condição (${displayName}${inheritedFrom ? ` ← ${inheritedFrom}` : ''})`;
      (entry.def.effects || []).forEach(ef => applyEffect(ef, lbl));
      return;
    }

    const cc = entry.def;
    let stacks = 1;
    if (cc.hasStacks) {
      const rawS = parseInt(condStacksMap[cc.id] ?? condStacksMap[cc.name] ?? 0, 10) || 0;
      const maxS = Math.max(1, parseInt(cc.maxStacks || 10, 10) || 10);
      if (rawS <= 0 && !inheritedFrom) return;
      stacks = clamp(rawS > 0 ? rawS : 1, 1, maxS);
    }
    const labelWithStack = cc.hasStacks ? `${displayName} ×${stacks}` : displayName;
    const fullLbl = `Condição (${labelWithStack}${inheritedFrom ? ` ← ${inheritedFrom}` : ''})`;
    effectiveConditions.push({ kind: 'custom', key: visitKey, id: cc.id, name: displayName, stacks, hasStacks: !!cc.hasStacks, color: cc.color || 'crimson', inherited: !!inheritedFrom });

    // Base effects + base granted conditions
    (cc.effects || []).forEach(ef => applyEffect(ef, fullLbl));
    (cc.grantConditions || []).forEach(gKey => resolveConditionCascade(gKey, labelWithStack, nextStack));

    // Stack tiers
    if (cc.hasStacks && Array.isArray(cc.stackTiers) && cc.stackTiers.length) {
      const sorted = cc.stackTiers
        .filter(t => t && (parseInt(t.minStacks || 1, 10) || 1) <= stacks)
        .sort((a, b) => (parseInt(a.minStacks || 1, 10) || 1) - (parseInt(b.minStacks || 1, 10) || 1));
      const activeTiers = (cc.stackMode === 'replace' && sorted.length) ? [sorted[sorted.length - 1]] : sorted;
      activeTiers.forEach(tier => {
        const tLbl = `Condição (${displayName} ×${stacks}${inheritedFrom ? ` ← ${inheritedFrom}` : ''})`;
        (tier.effects || []).forEach(ef => applyEffect(ef, tLbl));
        (tier.grantConditions || []).forEach(gKey => resolveConditionCascade(gKey, `${displayName} ×${stacks}`, nextStack));
      });
    }
  }

  (c.activeConditions || []).forEach(condKey => resolveConditionCascade(condKey, null));
  customCondList.forEach(cc => {
    if (cc.hasStacks) {
      const s = parseInt(condStacksMap[cc.id] ?? condStacksMap[cc.name] ?? 0, 10) || 0;
      if (s > 0) resolveConditionCascade(cc.id || cc.name, null);
    }
  });

  // --- v2.5 POST-APTITUDE HOOKS, ELEMENTAL AURA, ALLIES & COMBAT STANCES ---
  // Innate Criatura Mística Âmbar (Enciclopédia p. 45)
  const _allTechLow = [c.technique?.name || '', ...(c.extraTechniques || []).map(et => et?.name || '')].map(normalizePt);
  const isAmber = _allTechLow.includes('criatura mistica ambar');
  let amberExtraSteps = 0;
  if (isAmber) {
    auraElementalOwned = true;
    if (!auraElementalChoices.length) auraElementalChoices.push('Chocante');
    if (level >= 5) auraAprimoradaOwned = true;
    amberExtraSteps = level >= 15 ? 3 : level >= 10 ? 2 : level >= 5 ? 1 : 0;
    if (level >= 10) resistances.push('Imunidade: Chocante (Criatura Mística Âmbar)');
  }

  // Evaluate Aptitude-dependent CA and RD hooks (Aura Maciça, Leitura Rápida, Aura Reforçada/Excessiva, Aura Movediça)
  postAptHooks.forEach(({ eff, sourceLabel }) => {
    const aLv = aptLevels[eff.target] || 0;
    if (eff.type === 'caAddOnePlusApt') {
      const val = 1 + aLv;
      derived.ca += val;
      derivedSources.ca.push(`${sourceLabel}: +${val}`);
    } else if (eff.type === 'caAddApt') {
      if (aLv > 0) {
        derived.ca += aLv;
        derivedSources.ca.push(`${sourceLabel}: +${aLv}`);
      }
    } else if (eff.type === 'rdFisicaTwiceApt') {
      const val = 2 * aLv;
      if (val > 0) {
        if (auraExcessivaOn) {
          derived.rd += val;
          derivedSources.rd.push(`${sourceLabel} + Aura Excessiva: +${val} geral`);
        } else {
          rdFisicaExtra += val;
        }
      }
    } else if (eff.type === 'rdRangedTwiceApt') {
      rdRangedExtra += 2 * aLv;
    }
  });

  // Elemental Aura finalized state
  const auraElement = (c.auraConfig?.element && AURA_ELEMENTS.includes(c.auraConfig.element))
    ? c.auraConfig.element
    : (auraElementalChoices[0] || (isAmber ? 'Chocante' : 'Queimante'));
  const auraActive = (auraElementalOwned || auraAprimoradaOwned) && (c.auraConfig?.active !== false);
  let auraBonusDie = '';
  if (auraAprimoradaOwned && auraActive) {
    const eLv = aptLevels.energia || 0;
    const baseDie = eLv >= 5 ? '1d12' : eLv >= 3 ? '1d10' : eLv >= 2 ? '1d8' : '1d6';
    auraBonusDie = amberExtraSteps > 0 ? applySingleDiceFormula(baseDie, { dieSteps: amberExtraSteps }) : baseDie;
    const hasImm = resistances.some(r => r.toLowerCase().includes('imunidade') && normalizePt(r).includes(normalizePt(auraElement)));
    if (!hasImm) resistances.push(`Resistência: ${auraElement} (Aura Elemental Aprimorada)`);
  }
  const absorcaoDice = (absorcaoOn && (aptLevels.energia || 0) > 0) ? `${aptLevels.energia}d6` : '';
  const auraState = {
    owned: auraElementalOwned || auraAprimoradaOwned,
    aprimorada: auraAprimoradaOwned,
    active: auraActive,
    element: auraElement,
    bonusDie: auraBonusDie,
    afinidades,
    absorcaoDice,
    isAmber,
    amberExtraSteps
  };

  // Allies & Companions System (LB pp. 176, 113, 365–367) + v3.1 shared autoAllies across Nuclei/Puppets
  [...(sharedNucleusBonuses?.autoAllies || []), ...(sharedPuppetContext?.autoAllies || [])].forEach(gr => {
    if (gr && gr.sourceKey && !autoAllyGrants.some(x => x.sourceKey === gr.sourceKey)) {
      autoAllyGrants.push(gr);
    }
  });
  const savedAllies = Array.isArray(c.allies) ? c.allies : [];
  const mergedAlliesRaw = [];
  const usedSavedIds = new Set();
  autoAllyGrants.forEach(gr => {
    const saved = savedAllies.find(x => x && x.sourceKey === gr.sourceKey);
    if (saved) usedSavedIds.add(saved.id || saved.sourceKey);
    const allowedTypes = gr.restricted
      ? ['Assassino', 'Combatente', 'Disparador', 'Elementalista', 'Médico', 'Protetor']
      : Object.keys(ALLY_TYPES_DEF);
    const chosenType = (saved?.type && allowedTypes.includes(saved.type)) ? saved.type : (allowedTypes.includes(gr.defaultType) ? gr.defaultType : allowedTypes[0]);
    mergedAlliesRaw.push({
      id: saved?.id || gr.sourceKey,
      sourceKey: gr.sourceKey,
      sourceLabel: gr.sourceLabel,
      isAuto: true,
      name: saved?.name || gr.sourceLabel.replace(/^(Talento|Habilidade)\s*\(|\)$/g, ''),
      type: chosenType,
      allowedTypes,
      tierMode: saved?.tierMode || 'auto',
      tierScale: gr.tierScale || '1_6_11',
      active: saved ? (saved.active !== false) : true,
      skills: Array.isArray(saved?.skills) && saved.skills.length ? saved.skills : ['Percepção', 'Intuição', 'Ocultismo'],
      element: saved?.element || 'Queimante'
    });
  });
  savedAllies.forEach(sa => {
    if (!sa) return;
    if (sa.sourceKey && sa.sourceKey !== 'manual') {
      if (usedSavedIds.has(sa.id || sa.sourceKey)) return;
      return; // auto-grant source was removed or deactivated
    }
    const allowedTypes = Object.keys(ALLY_TYPES_DEF);
    mergedAlliesRaw.push({
      id: sa.id || `manual:${mergedAlliesRaw.length}`,
      sourceKey: 'manual',
      sourceLabel: 'Aliado Adicional',
      isAuto: false,
      name: sa.name || 'Aliado',
      type: allowedTypes.includes(sa.type) ? sa.type : 'Analista',
      allowedTypes,
      tierMode: sa.tierMode || 'auto',
      tierScale: '1_6_11',
      active: sa.active !== false,
      skills: Array.isArray(sa.skills) && sa.skills.length ? sa.skills : ['Percepção', 'Intuição', 'Ocultismo'],
      element: sa.element || 'Queimante'
    });
  });
  const alliesComputed = mergedAlliesRaw.map(al => {
    const tier = (al.tierMode && al.tierMode !== 'auto')
      ? al.tierMode
      : (al.tierScale === '1_6_12'
        ? (level >= 12 ? 'mestre' : level >= 6 ? 'veterano' : 'iniciante')
        : (level >= 11 ? 'mestre' : level >= 6 ? 'veterano' : 'iniciante'));
    const tDef = ALLY_TYPES_DEF[al.type] || ALLY_TYPES_DEF.Analista;
    const tierDef = tDef[tier] || tDef.iniciante;
    const tierLabel = tier === 'mestre' ? 'Mestre' : tier === 'veterano' ? 'Veterano' : 'Iniciante';
    if (al.active) {
      const aLbl = `Aliado ${al.type} (${tierLabel})`;
      if (al.type === 'Analista') {
        if (tierDef.hit) applyEffect({ type: 'allHitBonus', value: tierDef.hit }, aLbl);
        if (tierDef.dmg) {
          applyEffect({ type: 'allDmgBonus', value: tierDef.dmg }, aLbl);
          applyEffect({ type: 'techDmgFlat', value: tierDef.dmg }, aLbl);
        }
      } else if (al.type === 'Protetor') {
        if (tierDef.ca) {
          derived.ca += tierDef.ca;
          derivedSources.ca.push(`${aLbl}: +${tierDef.ca}`);
        }
        if (tierDef.tr) {
          ['Fortitude', 'Reflexos', 'Vontade', 'Astúcia'].forEach(sk => applyEffect({ type: 'skillBonus', target: sk, value: tierDef.tr }, aLbl));
        }
      } else if (al.type === 'Auxiliar') {
        const picked = (al.skills || []).filter(sn => sn && sn !== 'Luta' && sn !== 'Pontaria' && skillAuto[sn]).slice(0, tierDef.skillCount);
        picked.forEach(sn => applyEffect({ type: 'skillBonus', target: sn, value: tierDef.skillBonus }, aLbl));
      } else if (al.type === 'Especialista') {
        const picked = (al.skills || []).filter(sn => sn && skillAuto[sn]).slice(0, tierDef.specCount);
        picked.forEach(sn => applyEffect({ type: 'skillGrantEspecialista', target: sn }, aLbl));
      }
    }
    return {
      ...al,
      tier,
      tierLabel,
      summary: tierDef.summary,
      desc: tDef.desc,
      skillCount: tierDef.skillCount || 0,
      specCount: tierDef.specCount || 0,
      actionFormula: tierDef.actionFormula || '',
      peCost: tierDef.peCost || 0,
      actionLabel: tierDef.actionLabel || '',
      actionKind: tierDef.kind || ''
    };
  });

  // Combat Stances & Active Specialization Abilities (v2.5)
  if (hasEstadoBrutalidade) {
    const brutAprim = ownedSpecAbNames.has('Brutalidade Aprimorada');
    applyEffect({ type: 'allHitBonus', value: brutAprim ? 2 : 1 }, brutAprim ? 'Brutalidade Aprimorada' : 'Brutalidade');
    applyEffect({ type: 'allDmgBonus', value: brutAprim ? 4 : 2 }, brutAprim ? 'Brutalidade Aprimorada' : 'Brutalidade');
  }
  if (espiritoDeLutaTargets.length) {
    const inc = ownedSpecAbNames.has('Espírito Incansável');
    espiritoDeLutaTargets.forEach(({ target, sourceLabel }) => {
      applyEffect({ type: 'skillBonus', target, value: inc ? 5 : 2 }, inc ? 'Espírito Incansável' : sourceLabel);
    });
  }
  if (hasPreparacaoRapida && anyPosturaActive) {
    ['Fortitude', 'Reflexos', 'Vontade', 'Astúcia'].forEach(sk => applyEffect({ type: 'skillBonus', target: sk, value: 3 }, 'Preparação Rápida'));
  }
  if (hasSurtoAdrenalina || hasAdrenalinaAbsoluta) {
    const absOn = hasAdrenalinaAbsoluta;
    const surtoRd = absOn ? Math.floor(level / 2) : level;
    derived.rd += surtoRd;
    derivedSources.rd.push(`${absOn ? 'Adrenalina Absoluta' : 'Surto de Adrenalina'}: +${surtoRd}`);
    applyEffect({ type: 'skillBonus', target: 'Fortitude', value: maestria }, 'Surto de Adrenalina');
    applyEffect({ type: 'skillBonus', target: 'Reflexos', value: maestria }, 'Surto de Adrenalina');
    applyEffect({ type: 'skillBonus', target: 'Percepção', value: halfLevel }, 'Surto de Adrenalina');
    if (absOn) {
      derived.ca += 2;
      derivedSources.ca.push('Adrenalina Absoluta: +2');
      derived.movimento += 3;
      derivedSources.movimento.push('Adrenalina Absoluta: +3m');
    }
    if (frenesiActive || ownedSpecAbNames.has('Frenesi')) {
      const fDmg = level >= 16 ? 8 : level >= 8 ? 5 : 3;
      applyEffect({ type: 'allDmgBonus', value: fDmg }, 'Frenesi (Surto)');
    }
  }
  if (hasAtaqueInconsequente) {
    const incAprim = ownedSpecAbNames.has('Ataque Inconsequente Aprimorado');
    derived.ca -= 5;
    derivedSources.ca.push('Ataque Inconsequente: -5');
    applyEffect({ type: 'allDmgBonus', value: incAprim ? 10 : 5 }, incAprim ? 'Ataque Inconsequente Aprim.' : 'Ataque Inconsequente');
  }

  // Expansão de Domínio (LB pp. 208–213, 265–268, 358): suporta múltiplas técnicas base!
  const primaryDomOn = !!c.technique?.domainActive;
  const extraDomOn = !primaryDomOn ? (c.extraTechniques || []).find(et => et && et.domainActive) : null;
  const viewExtraTech = (c.activeTechniqueId && c.activeTechniqueId !== 'primary') ? (c.extraTechniques || []).find(et => et && et.id === c.activeTechniqueId) : null;
  const tObj = primaryDomOn ? (c.technique || {}) : (extraDomOn || viewExtraTech || c.technique || {});
  const dType = tObj.domainType || 'Completa';
  const dAptDom = aptLevels.dominio || 0;
  const dAptBar = aptLevels.barreira || 0;
  const dTier = clamp(dAptDom || 1, 1, 5);
  const dIdx = dTier - 1;
  const dBaseCost = dType === 'Incompleta' ? 15 : dType === 'Completa' ? 20 : 25;
  const dOverrideRaw = tObj.domainCostOverride;
  const dPeCost = (dOverrideRaw !== null && dOverrideRaw !== undefined && dOverrideRaw !== '')
    ? Math.max(0, parseInt(dOverrideRaw, 10) || 0)
    : dBaseCost;
  const dDuration = (dType === 'Incompleta' ? 1 : 3) + dAptDom;
  const dBurnoutTurns = dType === 'Incompleta' ? 1 : dType === 'Completa' ? 2 : dType === 'Completa (Acerto Garantido)' ? 4 : 5;
  const ownedAptNames = new Set((c.aptitudes || []).filter(a => a && a.active !== false).map(a => a.name));
  const domainExpAptNames = ['Expansão de Domínio Incompleta', 'Expansão de Domínio Completa', 'Acerto Garantido', 'Expansão de Domínio Sem Barreiras'];
  const domainExpAptCount = domainExpAptNames.filter(n => ownedAptNames.has(n)).length;
  const td = c.trainings?.dominios || [];
  const tb = c.trainings?.barreiras || [];
  const dTreinoClash = (td[0] ? 1 : 0) + (td[2] ? 1 : 0);
  const dTreinoClashAdv = !!td[1];
  const dTreinoExtraEff = td[3] ? 1 : 0;
  const dHasModCompleta = !!td[4] || ownedAptNames.has('Modificação Completa');
  const dClashBonus = dAptDom + domainExpAptCount + dTreinoClash;
  const dMaxEffectsRef = (dAptDom >= 5 ? 3 : dAptDom >= 3 ? 2 : 1) + dTreinoExtraEff;
  const dWallBase = ownedAptNames.has('Paredes Resistentes') ? 20 : 10;
  const dWallPV = dWallBase + 5 * dAptBar + (tb[0] ? 5 : 0) + (tb[3] ? 5 : 0);
  const dHasBarrier = dType === 'Completa' || dType === 'Completa (Acerto Garantido)';
  const dSizeSteps = clamp(Math.round((parseFloat(tObj.domainSizeDelta || 0) || 0) / 1.5), -4, 12);
  const dSizeHpDelta = -dSizeSteps * 20;
  const dRawExt = dHasBarrier ? Math.max(10, 6 * dWallPV + dSizeHpDelta) : 0;
  const dRawInt = dHasBarrier ? Math.max(10, 12 * dWallPV + dSizeHpDelta) : 0;
  const dBarrierExtPV = tObj.domainInverted ? dRawInt : dRawExt;
  const dBarrierIntPV = tObj.domainInverted ? dRawExt : dRawInt;
  const dBarrierRD = tb[4] ? dAptBar : 0;
  const dAreaText = dType === 'Incompleta'
    ? `${(4.5 * maestria).toFixed(1).replace('.0', '')}m (4,5m × Maestria)`
    : dType === 'Sem Barreiras'
      ? `Até ${9 * maestria * (dHasModCompleta ? 2 : 1)}m do totem`
      : `Esfera ${clamp(9 + dSizeSteps * 1.5, 3, 27)}m`;
  const domainTablesAtTier = {
    ampDmg: DOMAIN_TABLES.ampDmg[dIdx],
    ampCD: DOMAIN_TABLES.ampCD[dIdx],
    ampIgnoreRD: DOMAIN_TABLES.ampIgnoreRD[dIdx],
    envDmg: DOMAIN_TABLES.envDmg[dIdx],
    envSlow: DOMAIN_TABLES.envSlow[dIdx],
    envCond: DOMAIN_TABLES.envCond[dIdx]
  };
  if (tObj.domainActive) {
    const domLabel = `Domínio (${tObj.domainName || dType})`;
    if (tObj.domainAmpCD) {
      applyEffect({ type: 'derived', target: 'cdBonus', value: domainTablesAtTier.ampCD }, `${domLabel}: +CD`);
    }
    if (tObj.domainAmpDmg) {
      applyEffect({ type: 'techDmgDice', value: domainTablesAtTier.ampDmg.dice }, `${domLabel}: +Dano`);
      applyEffect({ type: 'techDmgFlat', value: domainTablesAtTier.ampDmg.flat }, `${domLabel}: +Dano`);
    }
    (tObj.domainEffects || []).forEach(ef => applyEffect(ef, domLabel));
  }
  const ownBurnout = Math.max(0, parseInt(tObj.domainBurnout || 0, 10) || 0);
  const otherBurnoutTech = ownBurnout > 0
    ? null
    : [c.technique, ...(Array.isArray(c.extraTechniques) ? c.extraTechniques : [])].find(tk => tk && (parseInt(tk.domainBurnout || 0, 10) || 0) > 0);
  const effectiveBurnout = ownBurnout > 0 ? ownBurnout : (otherBurnoutTech ? Math.max(0, parseInt(otherBurnoutTech.domainBurnout || 0, 10) || 0) : 0);
  const burnoutTechName = ownBurnout > 0 ? (tObj.name || '') : (otherBurnoutTech ? (otherBurnoutTech.name || otherBurnoutTech.domainName || '') : '');
  const domainInfo = {
    active: !!tObj.domainActive,
    techId: primaryDomOn ? 'primary' : (extraDomOn ? extraDomOn.id : (viewExtraTech ? viewExtraTech.id : 'primary')),
    techName: tObj.name || '',
    ampCD: !!tObj.domainAmpCD,
    ampDmg: !!tObj.domainAmpDmg,
    ampIgnoreRD: !!tObj.domainAmpIgnoreRD,
    envDmg: !!tObj.domainEnvDmg,
    envSlow: !!tObj.domainEnvSlow,
    envCond: !!tObj.domainEnvCond,
    round: parseInt(tObj.domainRound || 0, 10) || 0,
    burnout: effectiveBurnout,
    burnoutTechName,
    name: tObj.domainName || '',
    type: dType,
    peCost: dPeCost,
    basePeCost: dBaseCost,
    duration: dDuration,
    burnoutTurns: dBurnoutTurns,
    areaText: dAreaText,
    hasBarrier: dHasBarrier,
    barrierExtPV: dBarrierExtPV,
    barrierIntPV: dBarrierIntPV,
    barrierRD: dBarrierRD,
    sizeMeters: clamp(9 + dSizeSteps * 1.5, 3, 27),
    inverted: !!tObj.domainInverted,
    clashBonus: dClashBonus,
    domainExpAptCount,
    treinoClash: dTreinoClash,
    treinoClashAdv: dTreinoClashAdv,
    maxEffectsRef: dMaxEffectsRef,
    domTier: dTier,
    aptDom: dAptDom,
    aptBar: dAptBar,
    hasModCompleta: dHasModCompleta,
    tables: domainTablesAtTier
  };

  // Apply Active Combat Styles (scales with GENERAL character level 4/8/12/16 per Livro Básico!)
  const combLv = specLevels['Especialista em Combate'] || 0;
  const styleScale = level >= 16 ? 4 : level >= 12 ? 3 : level >= 8 ? 2 : level >= 4 ? 1 : 0;
  if (combatStylesActive.has('Estilo Defensivo')) {
    applyEffect({ type: 'derived', target: 'ca', value: 2 + styleScale }, 'Estilo Defensivo');
  }
  if (combatStylesActive.has('Estilo Duplo')) {
    applyEffect({ type: 'derived', target: 'ca', value: 1 + styleScale }, 'Estilo Duplo');
  }
  if (combatStylesActive.has('Estilo do Arremessador')) {
    applyEffect({ type: 'weaponGroupBonus', group: 'arremesso', hit: 0, dmg: 2 + styleScale }, 'Estilo do Arremessador');
  }
  if (combatStylesActive.has('Estilo Distante')) {
    applyEffect({ type: 'weaponGroupBonus', group: 'distancia', hit: 2 + styleScale, dmg: 2 + styleScale }, 'Estilo Distante');
  }
  if (combatStylesActive.has('Estilo do Duelista')) {
    weaponBonuses.duelistBonus = Math.max(weaponBonuses.duelistBonus, 2 + styleScale);
    weaponBonuses.sources.push(`Estilo do Duelista (1M): +${2 + styleScale} acerto/dano`);
  }
  if (combatStylesActive.has('Estilo Massivo')) {
    weaponBonuses.massiveDmg = Math.max(weaponBonuses.massiveDmg, 1 + styleScale);
    weaponBonuses.sources.push(`Estilo Massivo (2M/Pesada): +${1 + styleScale} dano`);
  }

  // Reconcile critBonusMin (Crítico Aperfeiçoado sets total reduction to at least 2 without stacking to 3)
  if (weaponBonuses.critBonusMin > weaponBonuses.critBonus) {
    weaponBonuses.critBonus = weaponBonuses.critBonusMin;
  }

  // Per-specialization passive scaling:
  // General character level by default; specialization level ONLY where book explicitly specifies "nível de <Especialização>"!
  const lutLv = specLevels['Lutador'] || 0;
  if (lutLv >= 2) {
    // Reflexo Evasivo explicitly specifies "metade do seu nível de Lutador"
    applyEffect({ type: 'derived', target: 'rd', value: Math.floor(lutLv / 2) }, 'Reflexo Evasivo (Lutador)');
  }
  if (lutLv >= 5) {
    const gl = level >= 17 ? 4 : level >= 13 ? 3 : level >= 9 ? 2 : 1;
    applyEffect({ type: 'skillBonus', target: 'Fortitude', value: gl }, 'Gosto pela Luta');
    applyEffect({ type: 'skillBonus', target: 'Luta', value: gl }, 'Gosto pela Luta');
    applyEffect({ type: 'weaponAllBonus', hit: 0, dmg: gl }, 'Gosto pela Luta');
  }
  if (combLv >= 20) {
    applyEffect({ type: 'dmgDice', value: 1 }, 'Autossuficiente (Esp. Combate)');
  }
  const tecLv = specLevels['Especialista em Técnica'] || 0;
  if (tecLv >= 10 && oc.focoAmaldicoado === 'Economia') {
    applyEffect({ type: 'derived', target: 'peMax', value: maestria }, 'Foco: Economia');
  }
  if (tecLv >= 10 && oc.focoAmaldicoado === 'Refino') {
    applyEffect({ type: 'derived', target: 'cdBonus', value: maestria }, 'Foco: Refino');
  }
  if (tecLv >= 20) {
    applyEffect({ type: 'derived', target: 'cdBonus', value: 5 }, 'O Honrado (Esp. Técnica Nív 20)');
    applyEffect({ type: 'derived', target: 'techHitBonus', value: 5 }, 'O Honrado (Esp. Técnica Nív 20)');
  }
  const ctrlLv = specLevels['Controlador'] || 0;
  const supLv = specLevels['Suporte'] || 0;
  const restLv = specLevels['Restringido'] || 0;
  if (restLv >= 3) {
    const esq = level >= 16 ? 3 : level >= 9 ? 2 : 1;
    applyEffect({ type: 'derived', target: 'ca', value: esq }, 'Esquiva Sobre-humana');
    applyEffect({ type: 'skillBonus', target: 'Reflexos', value: esq }, 'Esquiva Sobre-humana');
    if (level >= 10) skillForcedState['Reflexos'] = 'especialista';
  }
  if (restLv >= 10) {
    applyEffect({ type: 'dmgDieStep', value: 1 }, 'Restrição Definitiva (Nív 10)');
    applyEffect({ type: 'derived', target: 'movimento', value: 3 }, 'Restrição Definitiva (Nív 10)');
  }
  if (restLv >= 20) {
    applyEffect({ type: 'weaponAllBonus', hit: 5, dmg: Math.floor(level / 2) }, 'Libertação do Destino');
  }

  // v2.6 Amplificação do Infinito (doubles Infinito CA & RD)
  if (doubleInfinito && infinitioScaleActive) {
    const infV = level >= 17 ? 10 : level >= 13 ? 8 : level >= 9 ? 6 : level >= 5 ? 4 : 2;
    derived.ca += infV;
    derived.rd += infV;
    derivedSources.ca.push(`Amplificação do Infinito: +${infV}`);
    derivedSources.rd.push(`Amplificação do Infinito: +${infV}`);
  }
  shikiMods.ctrlLv = ctrlLv;
  const activeShikisInField = (c.shikigamis || []).filter(s => s && s.inField).length;
  const effectiveCtrlLv = ctrlLv > 0 ? (ctrlLv + Math.floor(Math.max(0, level - ctrlLv) / 2)) : 0;
  const maxAllowedGrade = effectiveCtrlLv >= 17 ? 'Grau Especial'
    : effectiveCtrlLv >= 13 ? '1º Grau'
    : effectiveCtrlLv >= 9 ? '2º Grau'
    : effectiveCtrlLv >= 5 ? '3º Grau'
    : '4º Grau';
  const ctrlMaxActive = ctrlLv > 0 ? (2 + (level >= 6 ? 1 : 0) + (level >= 12 ? 1 : 0) + (level >= 18 ? 1 : 0)) : (1 + (level >= 6 ? 1 : 0) + (level >= 12 ? 1 : 0) + (level >= 18 ? 1 : 0));

  // v2.6/v2.7 Controlador Apogeu (Controle Sintonizado)
  if (ctrlLv >= 10 && oc.controladorApogeu === 'Controle Sintonizado') {
    const rawActSh = activeShikisInField > 0 ? activeShikisInField : (parseInt(crObj.activeShikis || 0, 10) || 0);
    const actSh = clamp(rawActSh, 0, ctrlMaxActive);
    if (actSh > 0) {
      applyEffect({ type: 'allHitBonus', value: actSh }, `Controle Sintonizado (${actSh} inv.)`);
      applyEffect({ type: 'allDmgBonus', value: actSh }, `Controle Sintonizado (${actSh} inv.)`);
    }
  }
  // v2.6 Lutador: Corpo Supremo (full level physical + chosen type RD, half level others)
  if (hasCorpoSupremoRD) {
    derived.rd += halfLevel;
    rdFisicaExtra += level - halfLevel;
    derivedSources.rd.push(`Corpo Supremo (demais): +${halfLevel}`);
    const csPick = corpoSupremoChoice || oc.corpoSupremoResist;
    if (csPick) resistances.push(`RD ${level} vs ${csPick} (Corpo Supremo)`);
    resistances.push(`RD Físico Total = ${level} (Corpo Supremo)`);
  }
  if (hasFuriaVinganca) {
    derived.ca += 4;
    derivedSources.ca.push('Fúria da Vingança: +4');
    applyEffect({ type: 'allDmgBonus', value: level }, 'Fúria da Vingança');
  }
  if (hasBrutSanguinaria && hasEstadoBrutalidade) {
    const bs = clamp(parseInt(crStacks.brutalidade || 0, 10) || 0, 0, halfLevel);
    if (bs > 0) applyEffect({ type: 'allHitBonus', value: bs }, `Brutalidade Sanguinária (${bs})`);
  }
  if (hasPosturaDevastacao) {
    const dv = clamp(parseInt(crStacks.devastacao || 0, 10) || 0, 0, 20);
    if (dv > 0) {
      applyEffect({ type: 'allHitBonus', value: dv }, `Postura da Devastação (${dv})`);
      weaponBonuses.sources.push(`Devastação ignora ${dv * 2} RD`);
    }
  }
  if (hasInimigoComum) {
    const icB = Math.floor(maestria / 2);
    applyEffect({ type: 'allHitBonus', value: icB }, 'Inimigo Comum');
    applyEffect({ type: 'allDmgBonus', value: icB }, 'Inimigo Comum');
  }
  if (hasInvestidaAprim) {
    derived.movimento += 3;
    derivedSources.movimento.push('Investida Aprimorada: +3m');
    applyEffect({ type: 'allHitBonus', value: maestria }, 'Investida Aprimorada');
  }
  if (hasAdrenalinaInt && (hasSurtoAdrenalina || hasAdrenalinaAbsoluta)) {
    const atlP = clamp(parseInt(oc.adrenalinaAtletismo ?? 2, 10) || 0, 0, 4);
    const acrP = 4 - atlP;
    if (atlP) applyEffect({ type: 'skillBonus', target: 'Atletismo', value: atlP }, 'Adrenalina Intensificadora');
    if (acrP) applyEffect({ type: 'skillBonus', target: 'Acrobacia', value: acrP }, 'Adrenalina Intensificadora');
  }
  // v2.6 Esp. Técnica Foco: Refino (+1 hab/apt), Resistência Elemental, Clã Gojo
  if (tecLv >= 10 && oc.focoAmaldicoado === 'Refino') {
    freeTechSkillsBonus += 1;
  }
  if (ownedSpecAbNames.has('Resistência Elemental')) {
    (oc.resistenciaElemPicks || []).filter(Boolean).forEach(el => resistances.push(`Resistência: ${el} (Resistência Elemental)`));
  }
  if (hasExpandirRepertorio) {
    (oc.expandirSkills || []).filter(Boolean).slice(0, maestria).forEach(sk => applyEffect({ type: 'skillGrantMaestria', target: sk }, 'Expandir Repertório'));
    if (oc.expandirPlus2) applyEffect({ type: 'skillBonus', target: oc.expandirPlus2, value: 2 }, 'Expandir Repertório');
  }
  if (ownedSpecAbNames.has('Táticas Defensivas') && oc.taticasDefResist) {
    resistances.push(`Resistência: ${oc.taticasDefResist} (Táticas Defensivas)`);
  }
  if (restLv >= 20) {
    resistances.push('Resistência: Dano Físico (Libertação do Destino)');
    if (oc.libertacaoResist) resistances.push(`Resistência: ${oc.libertacaoResist} (Libertação do Destino)`);
  }
  // v2.6 Origens & Clãs choices
  if (c.origin === 'Sem Técnica') {
    const es = oc.empenhoSkills || {};
    if (level >= 3) (es.lv3 || []).filter(Boolean).slice(0, 3).forEach(sk => applyEffect({ type: 'skillBonus', target: sk, value: 1 }, 'Empenho Implacável (Nív 3)'));
    if (level >= 13) (es.lv13 || []).filter(Boolean).slice(0, 2).forEach(sk => applyEffect({ type: 'skillBonus', target: sk, value: 2 }, 'Empenho Implacável (Nív 13)'));
    if (level >= 17) (es.lv17 || []).filter(Boolean).slice(0, 2).forEach(sk => applyEffect({ type: 'skillBonus', target: sk, value: 3 }, 'Empenho Implacável (Nív 17)'));
  }
  if (c.origin === 'Herdado') {
    const clanDef = CLANS[c.clan];
    const cPicked = (oc.clanSkillsPicked || []).filter(Boolean);
    if (oc.clanSkillsMode === 'one' && cPicked[0]) {
      applyEffect({ type: 'skillGrantEspecialista', target: cPicked[0] }, `Maestrias de Clã (${c.clan})`);
    } else if (cPicked.length) {
      cPicked.slice(0, 2).forEach(sk => applyEffect({ type: 'skillGrantMaestria', target: sk }, `Maestrias de Clã (${c.clan})`));
    }
    if (c.clan === 'Clã Gojo') {
      freeTechSkillsBonus += 1 + Math.floor(level / 5);
    } else if (c.clan === 'Clã Inumaki' && oc.inumakiSkill) {
      resistances.push(`Vantagem: ${oc.inumakiSkill} (Clã Inumaki)`);
    }
  }
  if (hasCarapacaMutante && level >= 10 && oc.carapacaImmunity) {
    immunities.push(`${oc.carapacaImmunity} (Carapaça Mutante)`);
  }
  if (hasIndulgenteFeit) {
    const indRd = level >= 15 ? 12 : level >= 10 ? 10 : 6;
    const indTr = level >= 15 ? '+2 Fort./Refl./Vont.' : '+1 Vontade';
    resistances.push(`RD ${indRd} & ${indTr} vs Técnicas (Indulgente)`);
  }
  if (hasNocaoPrep) {
    const npB = 2 + (level >= 19 ? 3 : level >= 14 ? 2 : level >= 9 ? 1 : 0);
    resistances.push(`+${npB} TR vs Aptidões (Noção e Preparação)`);
  }
  // v2.6 Uniform Resiliente / Shield Isolante / Treino de Perícia
  if ((c.uniform?.props || []).includes('Resiliente') && oc.uniformResilienteType) {
    resistances.push(`Resistência: ${oc.uniformResilienteType} (Uniforme Resiliente)`);
  }
  if ((c.shield?.props || []).includes('Isolante') && oc.shieldIsolanteElem) {
    resistances.push(`RD Escudo vs ${oc.shieldIsolanteElem} (Escudo Isolante)`);
  }
  // v2.9 Treinamentos completos: Treino de Perícia (multi-instância), Compreensão Completo, Potencial Físico (2ª/4ª/Completo)
  const trainedSkillsPerks = [];
  const periciaInstances = Array.isArray(oc.trainingInstances?.pericia) && oc.trainingInstances.pericia.length
    ? oc.trainingInstances.pericia
    : (oc.trainingTargets?.pericia ? [{ id: 'legacy', skill: oc.trainingTargets.pericia, steps: c.trainings?.pericia || [] }] : []);
  periciaInstances.forEach(inst => {
    const skT = inst?.skill;
    const tp = Array.isArray(inst?.steps) ? inst.steps : [];
    if (!skT || !skillAuto[skT]) return;
    const curState = skillForcedState[skT] || c.skills?.[skT] || 'none';
    if (tp[0]) {
      if (curState === 'none') applyEffect({ type: 'skillUpgrade', target: skT }, 'Treino de Perícia (1ª)');
      else {
        skillAuto[skT].bonus += 1;
        skillAuto[skT].sources.push('Treino de Perícia (1ª): +1');
      }
    }
    if (tp[2]) {
      const after1 = skillForcedState[skT] || c.skills?.[skT] || 'none';
      const skDefT = SKILLS_DEF.find(sd => sd.name === skT);
      if (after1 !== 'especialista' && skDefT && !skDefT.noEspec) {
        applyEffect({ type: 'skillGrantEspecialista', target: skT }, 'Treino de Perícia (3ª)');
      } else {
        skillAuto[skT].bonus += 2;
        skillAuto[skT].sources.push('Treino de Perícia (3ª): +2');
      }
    }
    if (tp[1] || tp[3] || tp[4]) {
      trainedSkillsPerks.push({ skill: skT, step2Adv: !!tp[1], step4Auto: !!tp[3], completeReroll5: !!tp[4] });
    }
  });
  // (v3.0: Treino de Compreensão Completo já aplicado antes de postAptHooks/Aura Elemental!)
  // Potencial Físico (Restringido): 2ª (+1 Dádiva), 4ª (+2 pts físicos superando limite), Completo (+⌊M/2⌋ Vigor/rodada)
  const pfSteps = c.trainings?.potencial_fisico || [];
  if (pfSteps[1]) {
    extraDadivaSlots += 1;
  }
  if (pfSteps[3]) {
    const pA = ['for', 'des', 'con'].includes(oc.trainingTargets?.potFisicoA) ? oc.trainingTargets.potFisicoA : 'for';
    const pB = ['for', 'des', 'con'].includes(oc.trainingTargets?.potFisicoB) ? oc.trainingTargets.potFisicoB : 'des';
    [pA, pB].forEach(pk => {
      attrs[pk].autoBonus += 1;
      attrs[pk].cap = (attrs[pk].cap || 20) + 1;
      attrs[pk].hardMaxCap = (attrs[pk].hardMaxCap || 30) + 1;
      attrs[pk].sources.push('Potencial Físico (4ª): +1 (supera limite)');
    });
  }
  const trainingCombatFlags = {
    lutaStep2: !!(c.trainings?.luta?.[1]),
    lutaComplete: !!(c.trainings?.luta?.[4]),
    controleStep2: !!(c.trainings?.controle_energia?.[1]),
    controleComplete: !!(c.trainings?.controle_energia?.[4]),
    potFisicoStep2: !!pfSteps[1],
    potFisicoComplete: !!pfSteps[4],
    dominiosStep1: !!(c.trainings?.dominios?.[0]),
    dominiosStep3: !!(c.trainings?.dominios?.[2]),
    trainedSkillsPerks
  };
  // v2.6 Shared Nucleus Bonuses (Corpo Amaldiçoado Mutante linked sheets)
  if (sharedNucleusBonuses) {
    if (sharedNucleusBonuses.hasNucleosReforcados) {
      derived.integridadeMax += 15;
      derivedSources.integridadeMax.push('Núcleos Reforçados (compartilhado): +15');
    }
    (sharedNucleusBonuses.immunities || []).forEach(im => { if (!immunities.includes(im)) immunities.push(im); });
    (sharedNucleusBonuses.doubleSkills || []).forEach(sk => { if (skillAuto[sk]) skillAuto[sk].doubleMaestria = true; });
  }

  // v2.8 Integridade da Alma (LB p. 330): penalidades em FOR, DES e CON conforme a alma cai!
  const soulImmune = (c.origin === 'Fantoche Definitivo') || immunities.some(im => /dano na alma|alma\b/i.test(String(im)));
  const soulCurVal = clamp(parseInt(c.integridadeCur ?? derived.integridadeMax, 10) || 0, 0, derived.integridadeMax);
  let soulTier = 'intact';
  let soulAttrPenalty = 0;
  let soulLabel = 'Íntegra';
  if (soulImmune) {
    soulTier = 'immune';
    soulLabel = '🛡️ Imune';
  } else if (soulCurVal <= 0) {
    soulTier = 'collapsed';
    soulAttrPenalty = -10;
    soulLabel = '☠️ 0: Alma Colapsada';
    if (c.soulCriticalEffect === 'moveZero') {
      derived._moveZero = true;
    }
    alerts.push('CRÍTICO — Integridade da Alma em 0: sua alma perdeu a forma original (1 rodada para reverter antes de perder o controle!).');
  } else if (soulCurVal <= 10) {
    soulTier = 'critical';
    soulAttrPenalty = -10;
    soulLabel = '≤10: -10 Fís.';
    if (c.soulCriticalEffect === 'moveZero') {
      derived._moveZero = true;
      alerts.push('CRÍTICO — Integridade ≤ 10: Movimento reduzido a 0m (efeito do atacante).');
    } else if (c.soulCriticalEffect === 'disadvantage') {
      alerts.push('CRÍTICO — Integridade ≤ 10: Desvantagem em TODAS as rolagens (efeito do atacante).');
    } else {
      alerts.push('CRÍTICO — Integridade ≤ 10: -10 em FOR/DES/CON (escolha 0m mov. ou desvantagem global).');
    }
  } else if (soulCurVal <= 25) {
    soulTier = 'severe';
    soulAttrPenalty = -6;
    soulLabel = '≤25: -6 Fís.';
    alerts.push('Integridade da Alma ≤ 25: -6 em FOR, DES e CON.');
  } else if (soulCurVal <= 50) {
    soulTier = 'damaged';
    soulAttrPenalty = -4;
    soulLabel = '≤50: -4 Fís.';
  } else if (soulCurVal <= 75) {
    soulTier = 'shaken';
    soulAttrPenalty = -2;
    soulLabel = '≤75: -2 Fís.';
  }
  const soulState = {
    cur: soulCurVal,
    max: derived.integridadeMax,
    immune: soulImmune,
    tier: soulTier,
    attrPenalty: soulAttrPenalty,
    label: soulLabel,
    criticalEffect: c.soulCriticalEffect || 'none'
  };

  // Finalize Attributes
  ATTRS.forEach(a => {
    const at = attrs[a.key];
    const isPhys = a.key === 'for' || a.key === 'des' || a.key === 'con';
    const soulPen = (isPhys && soulAttrPenalty) ? soulAttrPenalty : 0;
    if (soulPen) at.sources.push(`Integridade da Alma (${soulLabel}): ${soulPen}`);
    const rawTotal = at.base + at.originBonus + at.levelBonus + at.autoBonus + at.manualBonus + soulPen;
    at.total = clamp(rawTotal, 1, at.hardMaxCap);
    at.mod = calcMod(at.total);
  });

  // Finalize Uniform & Shield (needed before shieldCAToTR hook)
  const uniformDef = UNIFORM_MODS.find(u => u.id === (c.uniform?.modId || 'comum')) || UNIFORM_MODS[0];
  const uniformGradeDef = UNIFORM_GRADES.find(g => g.id === (c.uniform?.grade || 'comum')) || UNIFORM_GRADES[0];
  const shieldDef = SHIELDS.find(s => s.id === (c.shield?.id || 'nenhum')) || SHIELDS[0];
  const uniformProps = c.uniform?.props || [];
  const shieldProps = c.shield?.props || [];

  let uniformCA = uniformDef.ca + (uniformGradeDef.ca || 0);
  if (uniformProps.includes('Blindado')) uniformCA += 2;
  let uniformPenalty = uniformDef.penalty;
  if (uniformGradeDef.penaltyReduce && uniformPenalty < 0) uniformPenalty = Math.min(0, uniformPenalty + uniformGradeDef.penaltyReduce);
  if (uniformProps.includes('Ajustado') && uniformPenalty < 0) uniformPenalty = Math.min(0, uniformPenalty + 1);

  if (uniformDef.id === 'sob_medida') {
    applyEffect({ type: 'skillBonus', target: 'Acrobacia', value: 2 }, 'Uniforme Sob Medida');
    applyEffect({ type: 'skillBonus', target: 'Furtividade', value: 2 }, 'Uniforme Sob Medida');
    applyEffect({ type: 'skillBonus', target: 'Reflexos', value: 2 }, 'Uniforme Sob Medida');
  }
  if (uniformProps.includes('Propulsor')) {
    applyEffect({ type: 'derived', target: 'movimento', value: 3 }, 'Uniforme (Propulsor)');
  }
  if (uniformProps.includes('Marcial')) {
    applyEffect({ type: 'skillBonus', target: 'Atletismo', value: 2 }, 'Uniforme (Marcial)');
    applyEffect({ type: 'skillBonus', target: 'Acrobacia', value: 2 }, 'Uniforme (Marcial)');
  }
  if (uniformProps.includes('Furtivo') && skillAuto['Furtividade']) {
    skillAuto['Furtividade'].sources.push('Uniforme (Furtivo): Vantagem');
  }

  let shieldCA = shieldDef.ca;
  let shieldPenalty = hasShieldDefTech ? 0 : shieldDef.penalty;
  if (shieldDef.id !== 'nenhum' && shieldProps.includes('Reforçado')) {
    applyEffect({ type: 'derived', target: 'rd', value: 3 }, 'Escudo (Reforçado)');
  }
  if (kitBuffs.armeiroShield) {
    if (shieldDef.id !== 'nenhum') {
      shieldCA += armM;
      derivedSources.ca.push(`Kit: Armeiro (Escudo): +${armM}`);
    } else {
      derived.ca += armM;
      derivedSources.ca.push(`Kit: Armeiro (Escudo): +${armM}`);
    }
  }
  if (hasShieldDefTech && shieldDef.id !== 'nenhum' && shieldCA > 0 && skillAuto['Reflexos']) {
    skillAuto['Reflexos'].bonus += shieldCA;
    skillAuto['Reflexos'].sources.push(`Téc. Defensivas de Escudo: +${shieldCA}`);
  }

  // Execute deferred post-attribute hooks (uses finalized attrs[k].mod / attrs[k].total!)
  let pvConOverrideAttr = null;
  postAttrHooks.forEach(h => {
    const eff = h.eff;
    const lbl = h.sourceLabel;
    const capLv = (eff.useSpecLevel || eff.spec)
      ? (specLevels[eff.spec || h.specContext] || level)
      : level;
    if (eff.type === 'caAddAttrMod') {
      const val = Math.max(0, attrs[eff.target]?.mod || 0);
      if (val) { derived.ca += val; derivedSources.ca.push(`${lbl} (${String(eff.target).toUpperCase()}): +${val}`); }
    } else if (eff.type === 'caAddAttrLimitedByLevel') {
      const val = Math.min(capLv, Math.max(0, attrs[eff.target]?.mod || 0));
      if (val > 0) { derived.ca += val; derivedSources.ca.push(`${lbl} (${String(eff.target).toUpperCase()}): +${val}`); }
    } else if (eff.type === 'pvAddAttrTotal') {
      const val = Math.max(0, attrs[eff.target]?.total || 0);
      if (val) { derived.pvMax += val; derivedSources.pvMax.push(`${lbl} (${String(eff.target).toUpperCase()}): +${val}`); }
    } else if (eff.type === 'rdAddAttrMod') {
      const val = Math.max(0, attrs[eff.target]?.mod || 0);
      if (val) { derived.rd += val; derivedSources.rd.push(`${lbl} (${String(eff.target).toUpperCase()}): +${val}`); }
    } else if (eff.type === 'iniciativaAddAttrMod') {
      const val = attrs[eff.target]?.mod || 0;
      if (val) { derived.iniciativa += val; derivedSources.iniciativa.push(`${lbl} (${String(eff.target).toUpperCase()}): ${fmtSign(val)}`); }
    } else if (eff.type === 'skillAddAttrMod') {
      const val = attrs[eff.attr]?.mod || 0;
      if (skillAuto[eff.target] && val) {
        skillAuto[eff.target].bonus += val;
        skillAuto[eff.target].sources.push(`${lbl} (${String(eff.attr).toUpperCase()}): ${fmtSign(val)}`);
      }
    } else if (eff.type === 'skillReplaceAttrIfHigher') {
      const skDef = SKILLS_DEF.find(s => s.name === eff.target);
      if (skDef && skillAuto[eff.target]) {
        const diff = (attrs[eff.attr]?.mod || 0) - (attrs[skDef.attr]?.mod || 0);
        if (diff > 0) {
          skillAuto[eff.target].bonus += diff;
          skillAuto[eff.target].sources.push(`${lbl} (${String(eff.attr).toUpperCase()}): +${diff}`);
        }
      }
    } else if (eff.type === 'sentidosAgucados') {
      const val = Math.floor(Math.max(0, attrs[eff.target]?.mod || 0) / 2);
      if (val) {
        derived.atencao += val;
        derivedSources.atencao.push(`${lbl}: +${val}`);
        if (skillAuto['Percepção']) {
          skillAuto['Percepção'].bonus += val;
          skillAuto['Percepção'].sources.push(`${lbl}: +${val}`);
        }
      }
    } else if (eff.type === 'pvReplaceConAttrCap4') {
      if (attrs[eff.target]) pvConOverrideAttr = eff.target;
    } else if (eff.type === 'shieldCAToTR') {
      if (shieldCA > 0) {
        ['Fortitude', 'Reflexos'].forEach(sk => {
          skillAuto[sk].bonus += shieldCA;
          skillAuto[sk].sources.push(`${lbl}: +${shieldCA}`);
        });
      }
    }
  });

  // Restringido CA bonus (FOR or CON limited by general character level, LB p. 122)
  if (restLv > 0) {
    const rAttr = oc.restringidoCAAttr || 'con';
    const val = Math.min(level, Math.max(0, attrs[rAttr].mod));
    if (val > 0) {
      derived.ca += val;
      derivedSources.ca.push(`Restrito pelos Céus (${rAttr.toUpperCase()}): +${val}`);
    }
  }

  const caExtraManual = parseInt(c.caExtraManual || 0, 10);
  if (hasCorrerEAtirar && attrs.des.mod > 0) {
    derived.rd += attrs.des.mod;
    derivedSources.rd.push(`Correr e Atirar (DES): +${attrs.des.mod}`);
  }
  const caTotal = 10 + uniformCA + shieldCA + attrs.des.mod + derived.ca + caExtraManual;

  // Finalize PV Max (Multiclasse p. 53: secondary specs grant subsequent-level PV, NOT first-level pvBase)
  const conModForPV = pvConOverrideAttr ? Math.min(4, attrs[pvConOverrideAttr].mod) : attrs.con.mod;
  const pvBaseSources = [];
  const primaryLv = specLevels[c.spec] || level;
  let pvBaseCalc = specDef.pvBase + conModForPV;
  pvBaseSources.push(`${c.spec} Nív 1 (${specDef.pvBase}${fmtSign(conModForPV)}): ${specDef.pvBase + conModForPV}`);
  if (primaryLv > 1) {
    const subPV = (primaryLv - 1) * (specDef.pvLv + conModForPV);
    pvBaseCalc += subPV;
    pvBaseSources.push(`${c.spec} Nív 2–${primaryLv} (${primaryLv - 1}×(${specDef.pvLv}${fmtSign(conModForPV)})): +${subPV}`);
  }
  ownedSpecs.forEach(spName => {
    if (spName === c.spec) return;
    const spDef = SPECS[spName];
    const sLv = specLevels[spName] || 0;
    if (spDef && sLv > 0) {
      const addPV = sLv * (spDef.pvLv + conModForPV);
      pvBaseCalc += addPV;
      pvBaseSources.push(`Multiclasse ${spName} (${sLv}×(${spDef.pvLv}${fmtSign(conModForPV)})): +${addPV}`);
    }
  });
  derivedSources.pvMax.unshift(...pvBaseSources);
  if (c.origin === 'Herdado' && c.clan === 'Clã Kamo') {
    const kamoBonus = level + Math.max(0, level - 9);
    pvBaseCalc += kamoBonus;
    derivedSources.pvMax.push(`Clã Kamo (Valor do Sangue): +${kamoBonus}`);
  }
  const pvManual = parseInt(c.pvManual || 0, 10) || 0;
  if (pvManual) derivedSources.pvMax.push(`Manual: ${fmtSign(pvManual)}`);
  const pvMax = Math.max(1, pvBaseCalc + derived.pvPerLevel * level + derived.pvMax + pvManual);

  // Finalize PE Max / Vigor Max (Livro Básico v2.0 pp. 50, 52, 53, 55, 68, 83, 96, 110, 122)
  const peManual = parseInt(c.peManual || 0, 10) || 0;
  let peMax = 0;
  if (isRestringido) {
    const baseVig = 4 * level;
    derivedSources.peMax.unshift(`Restringido Vigor (4×${level}): ${baseVig}`);
    if (peManual) derivedSources.peMax.push(`Manual: ${fmtSign(peManual)}`);
    peMax = Math.max(0, Math.floor((baseVig + derived.vigorBonus + derived.peMax) * derived.peMultiplier) + peManual);
  } else {
    const keyAttr = c.technique?.keyAttr || 'int';
    let basePE = 0;
    let hasTechAttrPE = false;
    const peBaseSources = [];
    ownedSpecs.forEach(spName => {
      const spDef = SPECS[spName];
      const sLv = specLevels[spName] || 0;
      if (spDef && sLv > 0) {
        const addPE = spDef.peLv * sLv;
        basePE += addPE;
        peBaseSources.push(`${spName} (${sLv}×${spDef.peLv}): +${addPE}`);
        if (spDef.addTechAttrToPE) hasTechAttrPE = true;
      }
    });
    if (hasTechAttrPE) {
      const tMod = Math.max(0, attrs[keyAttr].mod);
      basePE += tMod;
      peBaseSources.push(`Atrib. Técnica (${keyAttr.toUpperCase()}, 1× p. 52): +${tMod}`);
    }
    derivedSources.peMax.unshift(...peBaseSources);
    let gojoBonus = 0;
    if (c.origin === 'Herdado' && c.clan === 'Clã Gojo') {
      gojoBonus = Math.floor(level / 2);
      derivedSources.peMax.push(`Clã Gojo (Potencial Lendário): +${gojoBonus}`);
    }
    if (peManual) derivedSources.peMax.push(`Manual: ${fmtSign(peManual)}`);
    peMax = Math.max(0, Math.floor((basePE + gojoBonus + derived.peMax + derived.vigorBonus) * derived.peMultiplier) + peManual);
  }
  if (sharedPuppetContext && Number.isFinite(sharedPuppetContext.peMax)) {
    peMax = sharedPuppetContext.peMax;
    derivedSources.peMax.length = 0;
    derivedSources.peMax.push(`Ligado ao Mestre (${sharedPuppetContext.masterName}): PE compartilhado (${peMax})`);
  }

  // Finalize Skills
  const totalEquipPenalty = uniformPenalty + shieldPenalty;
  const skillsComputed = {};
  SKILLS_DEF.forEach(s => {
    const isLuta = s.name === 'Luta';
    const ovAttrRaw = c.skillAttrOverrides?.[s.name];
    const validOvAttr = (ovAttrRaw && attrs[ovAttrRaw]) ? ovAttrRaw : null;
    const effAttr = validOvAttr
      ? validOvAttr
      : isLuta
        ? (c.lutaAttr === 'for' ? 'for' : c.lutaAttr === 'des' ? 'des' : ((attrs.for.mod >= attrs.des.mod) ? 'for' : 'des'))
        : s.attr;
    const isAttrCustom = !!((validOvAttr && validOvAttr !== s.attr) || (!validOvAttr && isLuta && c.lutaAttr && c.lutaAttr !== 'auto'));
    const rawState = c.skills?.[s.name] || 'none';
    const effState = skillForcedState[s.name] || rawState;
    const isMaestria = effState === 'maestria' || effState === 'especialista';
    const isEspec = effState === 'especialista' && !s.noEspec;
    const mBonus = isMaestria ? (skillAuto[s.name].doubleMaestria ? maestria * 2 : maestria) : 0;
    const eBonus = isEspec ? Math.floor(maestria / 2) : 0;
    const attrMod = attrs[effAttr].mod;
    const pen = (s.attr === 'des' && s.name !== 'Luta' && s.name !== 'Pontaria') ? totalEquipPenalty : 0;
    const outros = parseInt(c.skillOutros?.[s.name] || 0, 10);
    const autoB = skillAuto[s.name].bonus;
    const physPen = (physSkillsPenalty && (effAttr === 'for' || effAttr === 'des')) ? physSkillsPenalty : 0;
    const total = attrMod + halfLevel + mBonus + eBonus + pen + autoB + outros + allSkillsMod + physPen;
    const hasPhysDisadv = hasPhysicalSkillsDisadvantage && (effAttr === 'for' || effAttr === 'des' || effAttr === 'con');

    const sources = [
      `${effAttr.toUpperCase()}: ${fmtSign(attrMod)}${isAttrCustom ? ' (custom)' : ''}`,
      `½ Nível: +${halfLevel}`
    ];
    if (mBonus) sources.push(`Maestria: +${mBonus}`);
    if (eBonus) sources.push(`Especialista: +${eBonus}`);
    if (pen) sources.push(`Uniforme/Escudo: ${pen}`);
    if (allSkillsMod) sources.push(`Bônus/Condições Globais: ${fmtSign(allSkillsMod)}`);
    if (physPen) sources.push(`Condição (FOR/DES): ${fmtSign(physPen)}`);
    if (hasPhysDisadv) sources.push('Desvantagem (Restrição Congênita)');
    sources.push(...skillAuto[s.name].sources);
    if (outros) sources.push(`Outros: ${fmtSign(outros)}`);

    skillsComputed[s.name] = {
      name: s.editableName ? (c.customSkillNames?.[s.slotKey] || s.name) : s.name,
      rawName: s.name,
      attr: effAttr,
      defaultAttr: s.attr,
      isAttrCustom,
      attrLabel: isAttrCustom ? effAttr.toUpperCase() : (s.attrLabel || effAttr.toUpperCase()),
      col: s.col,
      isTR: !!s.isTR,
      noEspec: !!s.noEspec,
      disadvantage: hasPhysDisadv,
      state: effState,
      attrMod, halfLevel, mBonus, eBonus, pen, autoB, outros, total,
      sources
    };
  });

  // Extra Skills from INT or SAB (p. 305)
  const extraSkillAttr = c.skillExtraSourceAttr === 'sab' ? 'sab' : 'int';
  const extraSkillsFromAttr = Math.max(0, attrs[extraSkillAttr].mod);

  // Finalize Derived Stats
  const iniciativa = attrs.des.mod + derived.iniciativa + parseInt(c.iniciativaManual || 0, 10);
  const atencao = 10 + skillsComputed['Percepção'].total + derived.atencao + parseInt(c.atencaoManual || 0, 10);
  let movimento = derived.movimento + parseInt(c.movimentoManual || 0, 10);
  if (derived._halveMove) movimento = Math.floor((movimento / 2) * 2) / 2;
  if (capMoveVal !== null && movimento > capMoveVal) movimento = capMoveVal;
  if (derived._moveZero) movimento = 0;

  const espacosMax = Math.max(1, 8 + 2 * attrs.for.mod + derived.espacosMax + parseInt(c.espacosManual || 0, 10));
  const espacosUsed = (c.inventory || []).reduce((acc, it) => acc + (parseFloat(it.spaces || 0) * parseInt(it.qty || 1, 10)), 0)
    + (c.weapons || []).reduce((acc, w) => acc + parseFloat(w.spaces ?? 1), 0);

  // Technique & CDs
  const techKeyAttr = c.technique?.keyAttr || 'int';
  const techSkillName = c.technique?.skill || 'Feitiçaria';
  const techCD = 10 + halfLevel + attrs[techKeyAttr].mod + derived.cdBonus + parseInt(c.technique?.cdManual || 0, 10);
  const techAttackBonus = (skillsComputed[techSkillName]?.total ?? (attrs[techKeyAttr].mod + halfLevel)) + derived.techHitBonus + parseInt(c.technique?.hitManual || 0, 10);
  const specCD = 10 + halfLevel + attrs[c.specCDAttr || specDef.cdAttrs[0]].mod + derived.cdBonus;

  let maxTechBase = 0;
  if (specDef.maxTechFormula === 'intSabPlusLevel') {
    maxTechBase = Math.max(attrs.int.mod, attrs.sab.mod) + level;
  } else if (specDef.maxTechFormula === 'sabCarPlusHalfLevel') {
    maxTechBase = Math.max(attrs.sab.mod, attrs.car.mod) + Math.ceil(level / 2);
  } else if (specDef.maxTechFormula === 'halfOrAttrMaestria') {
    maxTechBase = Math.max(attrs.for.mod, attrs.des.mod) + maestria;
  }
  const hasDominioSimples = (c.aptitudes || []).some(a => a && a.name === 'Domínio Simples');
  const isEstiloMarcial = isRestringido;
  const isNovoEstilo = c.origin === 'Sem Técnica';
  const isMaldicaoManip = isMaldicaoManipActive(c);
  const maldicaoExtraInvocSlots = isMaldicaoManip ? Math.max(0, parseInt(oc.maldicaoExtraInvocSlots || 0, 10) || 0) : 0;
  const maxTechSkills = isRestringido
    ? Math.max(0, 2 + Math.floor(level / 3) + freeMartialTechs + derived.maxTechSkills)
    : c.origin === 'Sem Técnica'
      ? (hasDominioSimples && level >= 4 ? (1 + Math.floor((level - 4) / 4) + (parseInt(oc.novoEstiloCount || 0, 10) || 0) + freeTechSkillsBonus) : 0)
      : Math.max(0, maxTechBase + derived.maxTechSkills + derived.maxTechSkillsHalfMaestria + freeTechSkillsBonus - maldicaoExtraInvocSlots);

  const knownTechSkills = (c.technique?.skills || []).filter(sk => !sk.isMarca && !sk.isVariation).length;

  let maxTechSkillLevel = level >= 17 ? 5 : level >= 13 ? 4 : level >= 9 ? 3 : level >= 5 ? 2 : 1;
  if (tecLv >= 4) {
    const tecMax = level >= 15 ? 5 : level >= 11 ? 4 : level >= 7 ? 3 : 2;
    maxTechSkillLevel = Math.max(maxTechSkillLevel, tecMax);
  }

  // Hit Dice (Multiclasse p. 53: sum dice per owned specialization)
  const hitDice = { d12: 0, d10: 0, d8: 0 };
  ownedSpecs.forEach(spName => {
    const spDef = SPECS[spName];
    if (spDef && hitDice[spDef.hitDie] !== undefined) {
      hitDice[spDef.hitDie] += specLevels[spName] || 0;
    }
  });
  hitDice[specDef.hitDie] += derived.extraHitDice;

  // Votos Reference (informational ONLY — NO blocking limit or alert!)
  const votosLimit = isRestringido ? 0 : maestria;

  const nextLevelXP = level < 20 ? XP_TABLE[level] : XP_TABLE[19];

  // Anatomies / Dadivas reference counts (informational ONLY — general level unless explicit)
  const maxAnatomies = c.origin === 'Feto Amaldiçoado Híbrido' ? 1 + Math.floor(level / 5) : 0;
  const maxDadivas = ((restLv > 0 || c.origin === 'Restringido') ? Math.floor(level / 4) : 0) + extraDadivaSlots;

  // Erguer Guarda (Esp. Combate): RD = Luta total + floor(combLv / 2) — explicit "nível de especialista em combate"
  if (hasErguerGuarda) {
    const egVal = Math.max(0, (skillsComputed['Luta']?.total || 0) + Math.floor(combLv / 2));
    if (egVal > 0) {
      derived.rd += egVal;
      derivedSources.rd.push(`Erguer Guarda (Luta+½Esp.C.): +${egVal}`);
    }
  }
  let rdTotal = derived.rd + parseInt(c.rdManual || 0, 10);
  if (disableRD) {
    rdTotal = 0;
    rdFisicaExtra = 0;
    rdRangedExtra = 0;
    rdAlma = 0;
    alerts.push('Condição Fragilizado ativa: incapaz de receber RD de qualquer fonte.');
  }

  // v3.0 Shield Attack (Escudo Espinhoso / Destruidor / Avassalador — LB p. 176)
  let shieldAttack = null;
  if (shieldDef && shieldDef.id !== 'nenhum') {
    const shSteps = shieldProps.includes('Avassalador') ? 3 : shieldProps.includes('Destruidor') ? 2 : shieldProps.includes('Espinhoso') ? 1 : 0;
    if (shSteps > 0) {
      const shDiceRes = stepWeaponDiceFormula('1d4', shSteps);
      const shHit = (skillsComputed['Luta']?.total || 0) + (weaponBonuses.allHit || 0) + (weaponBonuses.meleeHit || 0);
      const shMod = (attrs.for?.mod || 0) + (weaponBonuses.allDmg || 0) + (shDiceRes.flatBonus || 0);
      shieldAttack = {
        name: shieldDef.name,
        steps: shSteps,
        hitBonus: shHit,
        dmgFormula: `${shDiceRes.dice}${shMod ? fmtSign(shMod) : ''}`,
        critDmgFormula: doubleDiceForCrit(`${shDiceRes.dice}${shMod ? fmtSign(shMod) : ''}`, weaponBonuses.critExtraDice || 0),
        propLabel: shSteps === 3 ? 'Avassalador' : shSteps === 2 ? 'Destruidor' : 'Espinhoso'
      };
    }
  }

  // Per-specialization dynamic progression trackers (pp. 55–123)
  // Character level by default; spec level ONLY where explicitly stated in book ("nível de <Especialização>")!
  const supAttrMod = Math.max(0, Math.max(attrs.car.mod, attrs.sab.mod));
  const supDice = level >= 16 ? '6d10' : level >= 12 ? '6d8' : level >= 8 ? '3d12' : level >= 4 ? '2d12' : '2d6';
  const supHealMod = (supLv >= 20 ? supAttrMod * 2 : supAttrMod) + (supLv >= 10 ? maestria : 0);
  const specProgression = {
    combatStyleSlots: (combLv > 0 ? (1 + (level >= 6 ? 1 : 0) + (level >= 12 ? 1 : 0)) : 0) + extraCombatStyleSlots,
    styleScale,
    preparoMax: combLv > 0 ? combLv + maestria : 0, // explicit "Nível de Esp. Combate + Maestria"
    execSilenciosaDice: combLv > 0 ? `${1 + Math.floor(level / 4)}d8` : '',
    fundamentoSlots: tecLv > 0 ? (2 + (level >= 6 ? 1 : 0) + (level >= 12 ? 1 : 0) + (level >= 18 ? 1 : 0) + extraFundamentoSlots) : 0,
    lutManobras: lutLv > 0 ? 2 + (level >= 6 ? 1 : 0) + (level >= 12 ? 1 : 0) + (level >= 18 ? 1 : 0) : 0,
    lutUnarmedDie: lutLv >= 1 ? (level >= 17 ? '2d8' : level >= 13 ? '2d6' : level >= 9 ? '1d10' : level >= 5 ? '1d8' : '1d6') : '1d4',
    ctrlActiveMax: ctrlLv > 0 ? 2 + (level >= 6 ? 1 : 0) + (level >= 12 ? 1 : 0) + (level >= 18 ? 1 : 0) : 0,
    ctrlCmdMax: ctrlLv > 0 ? 1 + (level >= 6 ? 1 : 0) + (level >= 12 ? 1 : 0) + (level >= 18 ? 1 : 0) : 0,
    ctrlEffectiveLv: ctrlLv > 0 ? ctrlLv + Math.floor((level - ctrlLv) / 2) : 0,
    supHealFormula: supLv > 0 ? `${supDice}${supHealMod ? fmtSign(supHealMod) : ''}` : '',
    supInspBonus: supLv >= 3 ? (level >= 17 ? 5 : level >= 13 ? 4 : level >= 9 ? 3 : level >= 5 ? 2 : 1) : 0,
    supMedInfalivelUses: supLv >= 10 ? Math.floor(level / 2) + maestria : 0,
    restSneakDice: restLv >= 2 ? (level >= 15 ? '6d8' : level >= 12 ? '5d8' : level >= 9 ? '4d8' : level >= 6 ? '3d8' : level >= 3 ? '2d8' : '1d8') : ''
  };

  // Compute Kits de Ferramentas roll bonuses & craft limits (LB pp. 164–167)
  const maxCraftCost = level >= 16 ? 4 : level >= 11 ? 3 : level >= 6 ? 2 : 1;
  const kitsComputed = kitSkillMatches.map(({ origIdx, kObj, kDef, ofName, matchedSlot }) => {
    let rollBonus = attrs.int.mod + halfLevel + (kObj.active !== false ? maestria : 0) + allSkillsMod;
    let sources = [`INT: ${fmtSign(attrs.int.mod)}`, `½ Nív: +${halfLevel}`, ...(kObj.active !== false ? [`Maestria (Kit): +${maestria}`] : ['Kit inativo'])];
    if (matchedSlot && skillsComputed[matchedSlot]) {
      rollBonus = skillsComputed[matchedSlot].total;
      sources = [...skillsComputed[matchedSlot].sources];
    } else if (allSkillsMod) {
      sources.push(`Globais: ${fmtSign(allSkillsMod)}`);
    }
    return {
      idx: origIdx,
      name: kObj.name,
      skill: ofName || 'Ofício',
      rollBonus,
      sources,
      craftCds: kDef?.craftCds || kObj.craftCds || null,
      craftType: kDef?.craftType || kObj.craftType || '',
      maxCraftCost,
      buffKind: kDef?.buffKind || kObj.buffKind || 'craft',
      desc: kObj.desc || kDef?.desc || '',
      isCustom: !!kObj.isCustom,
      active: kObj.active !== false
    };
  });

  // v2.8 Multi-technique computed metadata
  const extraTechsRaw = Array.isArray(c.extraTechniques) ? c.extraTechniques.filter(Boolean) : [];
  const techniquesComputed = [
    {
      id: 'primary',
      isPrimary: true,
      name: c.technique?.name || 'Técnica Inata',
      keyAttr: techKeyAttr,
      skill: techSkillName,
      cd: techCD,
      attackBonus: techAttackBonus,
      domainActive: !!c.technique?.domainActive
    },
    ...extraTechsRaw.map(et => {
      const ekAttr = et.keyAttr || 'int';
      const ekSkill = et.skill || 'Feitiçaria';
      return {
        id: et.id,
        isPrimary: false,
        name: et.name || 'Técnica Extra',
        keyAttr: ekAttr,
        skill: ekSkill,
        cd: 10 + halfLevel + (attrs[ekAttr]?.mod || 0) + derived.cdBonus + parseInt(et.cdManual || 0, 10),
        attackBonus: (skillsComputed[ekSkill]?.total ?? ((attrs[ekAttr]?.mod || 0) + halfLevel)) + derived.techHitBonus + parseInt(et.hitManual || 0, 10),
        domainActive: !!et.domainActive
      };
    })
  ];
  const allTechNamesNormalized = techniquesComputed.map(tc => normalizePt(tc.name));

  // v2.8 Alma Maldita (Feto Amaldiçoado anatomy)
  const hasAlmaMaldita = c.origin === 'Feto Amaldiçoado Híbrido' && (oc.anatomies || []).some(an => (typeof an === 'string' ? an : an?.name) === 'Alma Maldita' && (typeof an === 'string' || an?.active !== false));
  const almaMaldita = hasAlmaMaldita ? {
    maxUses: level >= 18 ? 5 : level >= 12 ? 4 : level >= 6 ? 3 : 2,
    cd: 12 + maestria + halfLevel + (attrs.con?.mod || 0)
  } : null;

  // v2.8 Purificação da Alma (Suporte Nív. 16): +Maestria nos usos de cura + CAR usos p/ curar 50% integridade
  const supUsesBase = supLv >= 1 ? (supLv >= 20 ? 2 : 1) * Math.max(1, Math.max(attrs.car.mod, attrs.sab.mod)) : 0;
  const supUsesTotal = supUsesBase + (hasPurificacaoAlma ? maestria : 0);

  return {
    level, maestria, halfLevel, isRestringido, specDef,
    specLevels, ownedSpecs,
    attrs,
    levelAttrBudget, levelAttrSpent,
    pvMax, peMax,
    rd: rdTotal,
    rdFisica: rdTotal + rdFisicaExtra,
    rdFisicaExtra,
    rdRanged: rdTotal + rdRangedExtra,
    rdRangedExtra,
    rdAlma,
    soulState,
    hasPurificacaoAlma,
    purificacaoAlmaUsesMax: hasPurificacaoAlma ? Math.max(1, attrs.car.mod) : 0,
    almaMaldita,
    physicalSkillsDisadvantage: hasPhysicalSkillsDisadvantage,
    albatrozActive,
    aptSharedFromMaster,
    puppetMasterMentalSkills: sharedPuppetContext?.mentalSkills || null,
    resistances,
    immunities,
    aura: auraState,
    concentrarAura: {
      owned: ownConcentrarAura || hasConcentrarAura,
      max: 1 + (aptLevels.energia || 0),
      availableAuras: ownedAuraApts,
      disabledList: concDisabledValid,
      bonusDice: concDisabledValid.length > 0 ? `${concDisabledValid.length}d8` : ''
    },
    armaNatural: hasArmaNatural ? {
      attr: oc.armaNaturalAttr === 'des' ? 'des' : 'for',
      type: oc.armaNaturalType || 'Cortante',
      dmg: level >= 18 ? '2d6' : level >= 12 ? '1d10' : level >= 6 ? '1d8' : '1d6'
    } : null,
    invocPeMax: ctrlLv >= 4 ? maestria : 0,
    effectiveCtrlLv,
    maxAllowedGrade,
    activeShikisInField,
    ctrlMaxActive,
    ctrlApogeu: ctrlLv >= 10 ? (oc.controladorApogeu || '') : '',
    ctrlCmdBonus: (ctrlLv >= 10 && oc.controladorApogeu === 'Controle Disperso') ? 1 : 0,
    supUsesMax: supUsesTotal,
    hasLetalidadeCirurgica,
    infinitoActive: infinitioScaleActive,
    jackpotActive,
    allies: alliesComputed,
    allyGradeLimit: ALLY_GRADE_LIMIT[c.grade] ?? 0,
    shikiMods,
    freeTechSkillsBonus,
    hasPunhosDestruidores,
    hasCombateAmaldicoado,
    integridadeMax: derived.integridadeMax,
    ca: {
      total: caTotal,
      natural: 10,
      uniform: uniformCA,
      shield: shieldCA,
      dex: attrs.des.mod,
      extra: derived.ca + caExtraManual,
      penalty: totalEquipPenalty,
      sources: derivedSources.ca
    },
    iniciativa, atencao, movimento,
    espacosMax, espacosUsed,
    skills: skillsComputed,
    extraSkillsFromAttr,
    aptLevels, aptSources, aptPointsBudget, aptPointsSpent,
    weaponBonuses,
    combatStylesActive: Array.from(combatStylesActive),
    specProgression,
    extraSkillCost: derived.extraSkillCost,
    techniques: techniquesComputed,
    allTechNamesNormalized,
    tech: {
      cd: techCD,
      attackBonus: techAttackBonus,
      maxSkills: maxTechSkills,
      knownSkills: knownTechSkills,
      maxSkillLevel: isRestringido ? (level >= 15 ? 4 : level >= 10 ? 3 : level >= 5 ? 2 : 1) : maxTechSkillLevel,
      freeBonus: freeTechSkillsBonus,
      seisOlhosCostRed: seisOlhosCostRed ? Math.floor((aptLevels.energia || 0) / 2) : 0,
      toqueTier,
      nivelPerfeitoLv: (ownedSpecAbNames.has('Nível Perfeito') && oc.nivelPerfeitoLv !== '' && oc.nivelPerfeitoLv !== undefined) ? parseInt(oc.nivelPerfeitoLv, 10) : null,
      dominanciaSkill: ownedSpecAbNames.has('Dominância em Habilidade') ? (oc.dominanciaSkill || '') : '',
      manipulacaoSkills: ownedSpecAbNames.has('Manipulação Perfeita') ? (oc.manipulacaoSkills || []).filter(Boolean) : [],
      isEstiloMarcial,
      isNovoEstilo
    },
    domain: domainInfo,
    kitsComputed,
    kitBuffsCalc: { armM, cookM, activeMeals },
    trainingCombatFlags,
    shieldAttack,
    conditionInfo: {
      effectiveConditions,
      inheritedMap: inheritedCondMap,
      disableRD
    },
    trainingRollPerks: {
      agilidadeCritRefl: !!(c.trainings?.agilidade?.[4]),
      resistenciaCritFort: !!(c.trainings?.resistencia?.[4]),
      resistenciaIgnoreDeath: !!(c.trainings?.resistencia?.[4]),
      periciaCompleteSkills: trainedSkillsPerks.filter(p => p.completeReroll5).map(p => p.skill),
      semblanteCativante: c.origin === 'Restringido' && (oc.dadivas || []).some(d => d && (typeof d === 'string' ? d === 'Semblante Cativante' : (d.name === 'Semblante Cativante' && d.active !== false))),
      healPerDieBonus
    },
    maldicaoManip: {
      active: isMaldicaoManip,
      extraInvocSlots: maldicaoExtraInvocSlots,
      extractedTechs: Array.isArray(oc.uzumakiExtractedTechs) ? oc.uzumakiExtractedTechs : []
    },
    shikiLimits: {
      maxActive: ctrlMaxActive,
      maxTotal: (ctrlLv > 0 ? (maestria + Math.max(0, Math.max(attrs.sab.mod, attrs.car.mod))) : ctrlMaxActive) + maldicaoExtraInvocSlots
    },
    specCD,
    hitDice,
    votosLimit,
    activeVotosCount,
    maxAnatomies,
    maxDadivas,
    nextLevelXP,
    alerts,
    derivedSources
  };
}
