// ---------- constantes de balanceamento ----------

const VIDA_BASE = 10;    // vida do 1o inimigo, depois vai 2x, 3x, 4x...
const CUSTO_BOSS = 0.5;  // boss custa isto vezes o custo da proxima zona
const PERDA_BOSS = 0.15; // % do dinheiro que se perde se falhar o boss
const CUSTO_IDLE = 150;  // preco para desbloquear o idle
const CUSTO_GAMBLE = 10; // premium gasto em cada roll (personagens e bangboos) (este ja nao é usado, passou para o balanco.js)

// ---------- zonas ----------

const zonas = [
  { nome: "Zona 1", multDinheiro: 1,  multVida: 1,    custo: 0 },
  { nome: "Zona 2", multDinheiro: 2,  multVida: 3,    custo: 800 },
  { nome: "Zona 3", multDinheiro: 4,  multVida: 10,   custo: 8000 },
  { nome: "Zona 4", multDinheiro: 8,  multVida: 50,   custo: 80000 },
  { nome: "Zona 5", multDinheiro: 16, multVida: 200,  custo: 800000 },
  { nome: "Zona 6", multDinheiro: 32, multVida: 1000, custo: 8000000 },
];

// ---------- upgrades da loja ----------
// base = preco do 1o nivel, cresc = quanto o preco multiplica a cada nivel comprado
// max = limite de niveis (se nao tiver, e infinito)
// os que tem idle igual a true so aparecem depois de comprar o idle
// efeito = o que acontece ao estado quando se compra um nivel

const upgrades = [
  { id: "dano",     nome: "dano do clique",             desc: "+1 de dano e dinheiro por clique",      base: 20,  cresc: 1.25, efeito: estado => estado.danoClique += 1 },
  { id: "multC",    nome: "dano e dinheiro por clique", desc: "+25% de dano e dinheiro por clique",    base: 120, cresc: 1.4,  efeito: estado => estado.multClique += 0.25 },
  { id: "crit",     nome: "chance de critico",          desc: "+2% de chance (dano x2)",               base: 200, cresc: 1.5,  max: 20, efeito: estado => estado.crit += 0.02 },
  { id: "tempo",    nome: "tempo do boss",              desc: "+3 segundos",                           base: 250, cresc: 1.6,  max: 10, efeito: estado => estado.tempoBoss += 3 },
  { id: "drop",     nome: "drop de premium",            desc: "+0.5% de chance nos normais",           base: 600, cresc: 1.8,  max: 10, efeito: estado => estado.dropPremium += 0.005 },
  { id: "idle1",    nome: "idle da fairy",              desc: "+1 por segundo",                        base: 40,  cresc: 1.2,  idle: true, efeito: estado => estado.idleBase += 1 },
  { id: "idleMult", nome: "multiplicador idle",         desc: "+20% de idle",                          base: 300, cresc: 1.5,  idle: true, efeito: estado => estado.multIdle += 0.2 },
];

// ---------- personagens ----------
// speed e o intervalo entre ataques em milissegundos (menor = mais rapido)
// se o personagem esta desbloqueado ou nao fica no state (personagensDesbloqueados)

const personagens = [
// o dps (dano a dividir pela speed em segundos) sobe sempre de cima para baixo: cada um e mais forte que o anterior

  // ---- Tier 4 -> comum ----
  { id: "nekomata", nome: "Nekomata", dano: 1, speed: 1000, img: "", raridade: "comum" },
  { id: "billy", nome: "Billy", dano: 1, speed: 500, img: "", raridade: "comum" },

  // ---- Tier 3 -> raro ----
  { id: "ben", nome: "Ben", dano: 3.2, speed: 1500, img: "", raridade: "raro" },
  { id: "corin", nome: "Corin", dano: 2.3, speed: 1000, img: "", raridade: "raro" },
  { id: "anton", nome: "Anton", dano: 3.8, speed: 1500, img: "", raridade: "raro" },

  // ---- Tier 2 -> epico ----
  { id: "zhuyuan", nome: "Zhu Yuan", dano: 1.9, speed: 700, img: "", raridade: "epico" },
  { id: "caesar", nome: "Caesar", dano: 3, speed: 1000, img: "", raridade: "epico" },
  { id: "lucy", nome: "Lucy", dano: 4.8, speed: 1500, img: "", raridade: "epico" },
  { id: "soldier11", nome: "Soldier 11", dano: 2.4, speed: 700, img: "", raridade: "epico" },
  { id: "grace", nome: "Grace", dano: 2.6, speed: 700, img: "", raridade: "epico" },
  { id: "piper", nome: "Piper", dano: 2.9, speed: 700, img: "", raridade: "epico" },
  { id: "seth", nome: "Seth", dano: 6.6, speed: 1500, img: "", raridade: "epico" },
  { id: "anby", nome: "Anby", dano: 4.8, speed: 1000, img: "", raridade: "epico" },

  // ---- Tier 1 -> lendario ----
  { id: "yanagi", nome: "Yanagi", dano: 3.6, speed: 700, img: "", raridade: "lendario" },
  { id: "burnice", nome: "Burnice", dano: 3.9, speed: 700, img: "", raridade: "lendario" },
  { id: "ellen", nome: "Ellen", dano: 4.3, speed: 700, img: "", raridade: "lendario" },
  { id: "qingyi", nome: "Qingyi", dano: 6.6, speed: 1000, img: "", raridade: "lendario" },
  { id: "manato", nome: "Manato", dano: 5, speed: 700, img: "", raridade: "lendario" },
  { id: "koleda", nome: "Koleda", dano: 7.7, speed: 1000, img: "", raridade: "lendario" },
  { id: "rina", nome: "Rina", dano: 13, speed: 1500, img: "", raridade: "lendario" },
  { id: "nicole", nome: "Nicole", dano: 14, speed: 1500, img: "", raridade: "lendario" },
  { id: "harumasa", nome: "Harumasa", dano: 6.9, speed: 700, img: "", raridade: "lendario" },
  { id: "lycaon", nome: "Lycaon", dano: 11, speed: 1000, img: "", raridade: "lendario" },
  { id: "pulchra", nome: "Pulchra", dano: 12, speed: 1000, img: "", raridade: "lendario" },
  { id: "soukaku", nome: "Soukaku", dano: 19, speed: 1500, img: "", raridade: "lendario" },
  { id: "panyinhu", nome: "Pan Yinhu", dano: 20, speed: 1500, img: "", raridade: "lendario" },

  // ---- Tier 1+ -> mitico ----
  { id: "promeia", nome: "Promeia", dano: 10, speed: 700, img: "", raridade: "mitico" },
  { id: "severian", nome: "Severian", dano: 11, speed: 700, img: "", raridade: "mitico" },
  { id: "zhao", nome: "Zhao", dano: 26, speed: 1500, img: "", raridade: "mitico" },
  { id: "roxy", nome: "Roxy", dano: 19, speed: 1000, img: "", raridade: "mitico" },
  { id: "evelyn", nome: "Evelyn", dano: 14, speed: 700, img: "", raridade: "mitico" },
  { id: "vivian", nome: "Vivian", dano: 15, speed: 700, img: "", raridade: "mitico" },
  { id: "sigrid", nome: "Sigrid", dano: 16, speed: 700, img: "", raridade: "mitico" },
  { id: "seed", nome: "Seed", dano: 18, speed: 700, img: "", raridade: "mitico" },
  { id: "aria", nome: "Aria", dano: 19, speed: 700, img: "", raridade: "mitico" },
  { id: "alice", nome: "Alice", dano: 21, speed: 700, img: "", raridade: "mitico" },
  { id: "yidhari", nome: "Yidhari", dano: 23, speed: 700, img: "", raridade: "mitico" },
  { id: "soldier0anby", nome: "Soldier 0 Anby", dano: 25, speed: 700, img: "", raridade: "mitico" },
  { id: "starlightbilly", nome: "Starlight Billy", dano: 27, speed: 700, img: "", raridade: "mitico" },
  { id: "jane", nome: "Jane", dano: 29, speed: 700, img: "", raridade: "mitico" },
  { id: "banyue", nome: "Banyue", dano: 31, speed: 700, img: "", raridade: "mitico" },
  { id: "pyrois", nome: "Pyrois", dano: 34, speed: 700, img: "", raridade: "mitico" },
  { id: "cissia", nome: "Cissia", dano: 37, speed: 700, img: "", raridade: "mitico" },
  { id: "orphiemagus", nome: "Orphie e Magus", dano: 40, speed: 700, img: "", raridade: "mitico" },
  { id: "jufufu", nome: "Ju Fufu", dano: 61, speed: 1000, img: "", raridade: "mitico" },
  { id: "lighter", nome: "Lighter", dano: 66, speed: 1000, img: "", raridade: "mitico" },
  { id: "hugo", nome: "Hugo", dano: 50, speed: 700, img: "", raridade: "mitico" },

  // ---- Tier 0 -> secreto ----
  { id: "yixuan", nome: "Yixuan", dano: 54, speed: 700, img: "", raridade: "secreto" },
  { id: "Draceane", nome: "Draceane(Sunbringuer)", dano: 59, speed: 700, img: "", raridade: "secreto" },
  { id: "yuzuha", nome: "Yuzuha", dano: 136, speed: 1500, img: "", raridade: "secreto" },
  { id: "sunna", nome: "Sunna", dano: 148, speed: 1500, img: "", raridade: "secreto" },
  { id: "lucia", nome: "Lucia", dano: 160, speed: 1500, img: "", raridade: "secreto" },
  { id: "Lindvern", nome: "Lindvern(Sunbringuer)", dano: 139, speed: 1200, img: "", raridade: "secreto" },
  { id: "astra", nome: "Astra", dano: 188, speed: 1500, img: "", raridade: "secreto" },
  { id: "dialyn", nome: "Dialyn", dano: 145, speed: 1067, img: "", raridade: "secreto" },
  { id: "norma", nome: "Norma", dano: 147, speed: 1000, img: "", raridade: "secreto" },
  { id: "nangongyu", nome: "Nangong Yu", dano: 159, speed: 1000, img: "", raridade: "secreto" },
  { id: "velina", nome: "Velina", dano: 120, speed: 700, img: "", raridade: "secreto" },
  { id: "claret", nome: "Claret", dano: 130, speed: 700, img: "", raridade: "secreto" },
  { id: "trigger", nome: "Trigger", dano: 202, speed: 1000, img: "", raridade: "secreto" },
  { id: "yeshunguang", nome: "Ye Shunguang", dano: 153, speed: 700, img: "", raridade: "secreto" },
  { id: "phoenix", nome: "Phoenix", dano: 165, speed: 700, img: "", raridade: "secreto" },
  { id: "miyabi", nome: "Miyabi", dano: 179, speed: 700, img: "", raridade: "secreto" },
  { id: "Eldreda", nome: "Eldreda(Sunbringuer)", dano: 194, speed: 700, img: "", raridade: "secreto" },
  { id: "remielle", nome: "Remielle", dano: 200, speed: 500, img: "", raridade: "secreto" },
];

function setPersonagemAtual(id) {
  if (!estaDesbloqueadoPers(id)) return; // nao deixa escolher um personagem bloqueado
  state.personagemAtual = id;
}

function getPersonagem() {
  return personagens.find(personagem => personagem.id === state.personagemAtual);
}

// ---------- bangboos ----------
// funcionam como buffs. os stats que nao estiverem escritos contam como 0:
//   dano        -> +% de dano            (0.10 = +10%)
//   crit        -> + chance de critico   (0.03 = +3%)
//   tempoBoss   -> + segundos no boss
//   velocidade  -> +% velocidade de ataque (0.10 = ataques 10% mais rapidos)
//   dropPremium -> + chance de drop de premium (0.01 = +1%)

const bangboos = [
  // ---- Tier 3 -> comum ----
  { id: "devilboo",    nome: "Devilboo",    img: "", raridade: "comum", dano: 0.05, crit: 0.01 },
  { id: "boollseye",   nome: "Boollseye",   img: "", raridade: "comum", dano: 0.05 },
  { id: "cryboo",      nome: "Cryboo",      img: "", raridade: "comum", dano: 0.05, crit: 0.01 },
  { id: "sumoboo",     nome: "Sumoboo",     img: "", raridade: "comum", dano: 0.04, velocidade: 0.03 },
  { id: "bagboo",      nome: "Bagboo",      img: "", raridade: "comum", dano: 0.05 },
  { id: "luckyboo",    nome: "Luckyboo",    img: "", raridade: "comum", dano: 0.03, dropPremium: 0.01 },
  { id: "overtimeboo", nome: "Overtimeboo", img: "", raridade: "comum", dano: 0.05 },

  // ---- Tier 2 -> raro ----
  { id: "knightboo",  nome: "Knightboo",  img: "", raridade: "raro", dano: 0.10 },
  { id: "booressure", nome: "Booressure", img: "", raridade: "raro", velocidade: 0.10 },
  { id: "electroboo", nome: "Electroboo", img: "", raridade: "raro", dano: 0.08, crit: 0.02 },
  { id: "avocaboo",   nome: "Avocaboo",   img: "", raridade: "raro", tempoBoss: 3 },
  { id: "paperboo",   nome: "Paperboo",   img: "", raridade: "raro", tempoBoss: 2, dano: 0.04 },
  { id: "exploreboo", nome: "Exploreboo", img: "", raridade: "raro", tempoBoss: 2, dropPremium: 0.01 },
  { id: "penguinboo", nome: "Penguinboo", img: "", raridade: "raro", dano: 0.08, crit: 0.02 },
  { id: "magnetiboo", nome: "Magnetiboo", img: "", raridade: "raro", velocidade: 0.08, dano: 0.04 },
  { id: "excaliboo",  nome: "Excaliboo",  img: "", raridade: "raro", dano: 0.10 },

  // ---- Tier 1 -> epico ----
  { id: "rocketboo",    nome: "Rocketboo",      img: "", raridade: "epico", dano: 0.15, crit: 0.03 },
  { id: "bangvolver",   nome: "Bangvolver",     img: "", raridade: "epico", dano: 0.15, crit: 0.03 },
  { id: "baddieboo",    nome: "Baddieboo",      img: "", raridade: "epico", dano: 0.15, crit: 0.02 },
  { id: "brawlerboo",   nome: "Brawlerboo",     img: "", raridade: "epico", dano: 0.20 },
  { id: "bildnboolok",  nome: "Bild N. Boolok", img: "", raridade: "epico", dano: 0.20 },
  { id: "sprout",       nome: "Sprout",         img: "", raridade: "epico", dano: 0.20, crit: 0.02 },
  { id: "booltergeist", nome: "Booltergeist",   img: "", raridade: "epico", dano: 0.15, crit: 0.03 },

  // ---- Tier 0 -> lendario ----
  { id: "amillion",      nome: "Amillion",       img: "", raridade: "lendario", dano: 0.40 },
  { id: "butler",        nome: "Butler",         img: "", raridade: "lendario", velocidade: 0.25, dano: 0.10 },
  { id: "safety",        nome: "Safety",         img: "", raridade: "lendario", dano: 0.35, crit: 0.03 },
  { id: "sharkboo",      nome: "Sharkboo",       img: "", raridade: "lendario", dano: 0.25, crit: 0.05 },
  { id: "plugboo",       nome: "Plugboo",        img: "", raridade: "lendario", dano: 0.25, crit: 0.05 },
  { id: "resonaboo",     nome: "Resonaboo",      img: "", raridade: "lendario", dano: 0.25, crit: 0.05 },
  { id: "officercui",    nome: "Officer Cui",    img: "", raridade: "lendario", dano: 0.30, crit: 0.05 },
  { id: "redmoccus",     nome: "Red Moccus",     img: "", raridade: "lendario", dano: 0.35 },
  { id: "agentgulliver", nome: "Agent Gulliver", img: "", raridade: "lendario", dano: 0.30, crit: 0.05 },
  { id: "snap",          nome: "Snap",           img: "", raridade: "lendario", dano: 0.25, velocidade: 0.10 },
  { id: "robin",         nome: "Robin",          img: "", raridade: "lendario", dano: 0.30, crit: 0.05 },
  { id: "belion",        nome: "Belion",         img: "", raridade: "lendario", dano: 0.35, velocidade: 0.05 },
  { id: "missesme",      nome: "Miss Esme",      img: "", raridade: "lendario", velocidade: 0.20, tempoBoss: 3 },
  { id: "mercury",       nome: "Mercury",        img: "", raridade: "lendario", dano: 0.40 },
  { id: "birkblick",     nome: "Birkblick",      img: "", raridade: "lendario", dano: 0.30, velocidade: 0.05 },
  { id: "biggestfan",    nome: "Biggest Fan",    img: "", raridade: "lendario", dano: 0.20, tempoBoss: 3, crit: 0.03 },
  { id: "ultrajake",     nome: "Ultra Jake",     img: "", raridade: "lendario", dano: 0.30, velocidade: 0.10 },
  { id: "ariel",         nome: "Ariel",          img: "", raridade: "lendario", dano: 0.25, crit: 0.03, velocidade: 0.05 },
];

function setBangbooAtual(id) {
  if (!estaDesbloqueadoBangboo(id)) return; // nao deixa escolher um bangboo bloqueado
  state.bangbooAtual = id;
}

// devolve undefined se nao houver bangboo equipado (por isso usamos getBangboo()?.stat || 0)
function getBangboo() {
  return bangboos.find(bangboo => bangboo.id === state.bangbooAtual);
}

// ---------- separadores da loja ----------
// a ordem daqui e a ordem usada em desenharAbas() (loja.js)
const abas = ["upgrades garantidos", "gamble personagem", "bangboos gamble", "achievements"];