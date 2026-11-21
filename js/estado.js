// estado do jogo + guardar/carregar

// valores iniciais do jogo. e tambem usado ao carregar, para preencher o que um save antigo nao tenha
const estadoInicial = () => ({
  // moedas (no ecra: polys = dinheiro, monos = premium)
  dinheiro: 0, premium: 0,

  // atributos
  danoClique: 1, multClique: 1, crit: 0, tempoBoss: 30, dropPremium: 0.01,

  // idle
  idleDesbloqueado: false, idleBase: 0, multIdle: 1,
  dpsMascotes: 0, // ainda nao ha mascotes, fica a 0

  // zonas e bosses
  zonaAtual: 0, zonasDesbloqueadas: [0], bossesDerrotados: [],

  // progresso geral
  mortes: 0, comprados: {}, ultimoSave: Date.now(),
  polysRun: 0,        // polys ganhos desde o ultimo prestigio (conta para a meta do prestigio)
  roletaProxima: 0,   // instante (ms) a partir do qual a roleta volta a estar disponivel

  // personagens (o "" inicial e uma entrada vazia, por isso as contagens usam a lista e nao este array)
  personagemAtual: "",
  personagensDesbloqueados: [""],

  // bangboos (igual aos personagens)
  bangbooAtual: "",
  bangboosDesbloqueados: [""],

  // bangboos equipados (varios slots). slotsBangboo = slots que ja tens (comeca com 1, maximo no extras.js)
  bangboosEquipados: [], slotsBangboo: 1,

  // pity: rolls seguidos sem sair algo bom, por banner (ver PITY no interface.js)
  // um contador por raridade (a partir do lendario), cada um conta os rolls sem sair essa raridade ou melhor
  pity: { pers: { lendario: 0, mitico: 0, secreto: 0 }, bang: { lendario: 0 } },

  // prestigio: estrelas ganhas e quantas vezes ja fez
  prestigio: { estrelas: 0, vezes: 0 },

  // opcoes do jogador
  opcoes: { numeros: true }, // numeros flutuantes ligados/desligados

  // perfil do jogador
  perfil: { nome: "Jogador", avatar: 0 }, // avatar e o numero da foto (ainda e so um placeholder)

  // conquistas: ids das que ja foram obtidas + contadores que as conquistas usam
  conquistas: [],
  stats: {
    cliques: 0, criticos: 0, seqCrit: 0, melhorSeqCrit: 0,
    inimigos: 0, elites: 0, maiorVida: 0,
    seqBoss: 0, melhorSeqBoss: 0, bossesFalhados: 0, bossApertado: false,
    bossesTotais: 0,                      // bosses derrotados no total (conta para as conquistas)
    rolls: 0, gastoRolls: 0, repetidos: 0, // gamble
    maiorDano: 0, bossAuto: false,         // dano mais alto num ataque / boss morto so com ataque automatico
    bossPorPouco: false, cliqueRapido: false, // secretas
    diasSeguidos: 0, ultimoDia: "",        // dias seguidos a jogar
    premiumNormal: false, maxOffline: 0,  // maxOffline em segundos
    dourados: 0,                          // inimigos dourados mortos
    estrelas: 0,                          // estrelas douradas apanhadas (evento do bonus.js)
    tempoJogado: 0,                       // em segundos
    totalPolys: 0, totalMonos: 0,         // total historico ganho (gastar nao desconta)
  },
});

let state = estadoInicial();
let inimigo = null; // inimigo atual (criado em combate.js)
let abaAtual = 0;   // separador da loja que esta aberto

// grava o jogo no browser (e chamado de 10 em 10 segundos e ao fechar a pagina)
function guardar() {
  state.ultimoSave = Date.now();
  localStorage.setItem("clickerSave2", JSON.stringify(state));
}

// le o save (se existir) e da o progresso offline
function carregar() {
  const raw = localStorage.getItem("clickerSave2");
  if (!raw) return;

  // junta o save ao estado inicial, assim campos novos (de versoes mais recentes) ficam com o valor por defeito
  state = { ...estadoInicial(), ...JSON.parse(raw) };
  state.stats = { ...estadoInicial().stats, ...state.stats };
  state.perfil = { ...estadoInicial().perfil, ...state.perfil };
  state.opcoes = { ...estadoInicial().opcoes, ...state.opcoes };
  // saves antigos tinham um unico numero de pity por banner: passa para o formato novo (um contador por raridade)
  ["pers", "bang"].forEach(chave => {
    state.pity[chave] = { ...estadoInicial().pity[chave], ...state.pity[chave] };
  });

  // progresso offline: 50% do idle, maximo 8h
  const segundos = Math.min((Date.now() - state.ultimoSave) / 1000, 8 * 3600);
  const ganho = segundos * idlePorSegundo() * 0.5;
  if (ganho >= 1) {
    ganharDinheiro(ganho);
    state.stats.maxOffline = Math.max(state.stats.maxOffline, segundos); // para a conquista de voltar depois de X horas
    setTimeout(() => alert("enquanto estiveste fora ganhaste " + formatarNumero(ganho)), 200);
  }
}

// ---------- ajudas relacionadas com o estado ----------

// todo o dinheiro/premium que o jogador GANHA deve passar por aqui (e nao por state.dinheiro += ...)
// assim o total historico fica certo, e mais tarde e so aqui que se aplicam bonus (ex: prestigio)
// semBonus = true nao aplica o frenesim (usado nos premios, para nao multiplicar duas vezes)
function ganharDinheiro(valor, semBonus = false) {
  if (!semBonus) valor *= multTemporario(); // frenesim da estrela dourada (esta no bonus.js)
  state.dinheiro += valor;
  state.stats.totalPolys += valor;
  state.polysRun += valor;
}

function ganharPremium(valor) {
  state.premium += valor;
  state.stats.totalMonos += valor;
}

const idlePorSegundo = () => state.idleBase * state.multIdle * multPrestigio(); // multPrestigio esta no extras.js

const estaDesbloqueadoPers = id => state.personagensDesbloqueados.includes(id);
const estaDesbloqueadoBangboo = id => state.bangboosDesbloqueados.includes(id);

// so adicionam se ainda nao tiver (assim um duplicado no gamble nao cria entradas repetidas)
function desbloquearPersonagem(id) {
  if (!estaDesbloqueadoPers(id)) state.personagensDesbloqueados.push(id);
}

function desbloquearBangboo(id) {
  if (!estaDesbloqueadoBangboo(id)) state.bangboosDesbloqueados.push(id);
}
