// cada conquista tem: id, grupo, nome, premio (em premium) e um "check"
// o "check" e uma funcao que devolve true quando a conquista ja foi cumprida
// atencao: os ids ficam guardados no save, nao os mudes depois de haver jogadores com progresso

// as conquistas em escaloes (ex: "Clicar 100 vezes", "Clicar 1.00K vezes") sao infinitas na maior parte:
// quando se completa o ultimo escalao escrito aqui, o interface.js cria os seguintes sozinho (ver SERIES_INFINITAS)
// por isso aqui so e preciso escrever os primeiros escaloes

const inicioSessao = Date.now(); // fora do state, so conta a sessao atual

// cria uma conquista por cada valor da lista. exemplo:
//   criarEscaloes("cliques", "cliques", [100, 1000], "Clicar {n} vezes", () => state.stats.cliques)
// gera duas conquistas: "Clicar 100 vezes" e "Clicar 1.00K vezes"
const criarEscaloes = (grupo, idBase, valores, textoModelo, medirProgresso, premio = 1) =>
  valores.map(valorAlvo => ({
    id: idBase + "_" + valorAlvo, 
    grupo, 
    premio,
    nome: textoModelo.replace("{n}", formatarNumero(valorAlvo)),
    check: () => medirProgresso() >= valorAlvo
  })
);

// ---------- ajudas para as conquistas de personagens e bangboos ----------

// quantos personagens da lista ja tem
// filtra pela lista em vez de usar o tamanho do array do save, porque o save traz uma entrada vazia "" que estragava a conta
const contarPersonagens = () => personagens.filter(p => estaDesbloqueadoPers(p.id)).length;
// o mesmo para os bangboos
const contarBangboos = () => bangboos.filter(b => estaDesbloqueadoBangboo(b.id)).length;

// nome de cada raridade no plural, usado no texto da conquista ("Ter todos os personagens raros")
const nomesRaridade = { comum: "comuns", raro: "raros", epico: "épicos", lendario: "lendários", mitico: "míticos", secreto: "secretos" };

// premio (em premium) de ter todos os personagens de cada raridade, quanto mais rara maior
const premioRaridade = { comum: 3, raro: 5, epico: 8, lendario: 12, mitico: 20, secreto: 30 };

// quantos personagens existem numa raridade
const totalDaRaridade = raridade => personagens.filter(p => p.raridade === raridade).length;

// quantos desses ja tens
const temDaRaridade = raridade => personagens.filter(p => p.raridade === raridade && estaDesbloqueadoPers(p.id)).length;


// os "check" usam sempre () => state... (e nao uma copia do valor) porque
// carregar() substitui o objeto state, e uma copia fica desatualizada
const conquistas = [
  // ---- cliques ----
  ...criarEscaloes("cliques", "cliques", [100, 1000, 10000, 100000], "Clicar {n} vezes", () => state.stats.cliques),
  { id: "crit1",     grupo: "cliques", nome: "Dar um crítico pela primeira vez", premio: 1, check: () => state.stats.criticos >= 1 },
  // dar X criticos no total (comeca em 10 porque o "primeiro critico" ja existe em cima)
  ...criarEscaloes("cliques", "critTotal", [10, 100, 1000], "Dar {n} críticos", () => state.stats.criticos),
  { id: "crit10seq", grupo: "cliques", nome: "Dar 10 críticos seguidos",         premio: 5, check: () => state.stats.melhorSeqCrit >= 10 },
  { id: "critMax",   grupo: "cliques", nome: "Chance de crítico no máximo",      premio: 5,
    check: () => (state.comprados.crit || 0) >= upgrades.find(upgrade => upgrade.id === "crit").max },

  // dano mais alto num so ataque (infinita, o interface.js cria os escaloes seguintes)
  ...criarEscaloes("cliques", "danoMax", [10, 100, 1000, 10000], "Dar {n} de dano num só ataque", () => state.stats.maiorDano),

  // ---- inimigos ----
  ...criarEscaloes("inimigos", "mortes", [10, 100, 1000, 10000], "Matar {n} inimigos", () => state.stats.inimigos),
  ...criarEscaloes("inimigos", "elites", [1, 10, 100], "Matar {n} elites", () => state.stats.elites),
  // inimigos dourados (raros, ver DOURADO_CHANCE no combate.js)
  ...criarEscaloes("inimigos", "dourados", [1, 10, 50], "Matar {n} inimigos dourados", () => state.stats.dourados),
  ...criarEscaloes("inimigos", "vida", [1e3, 1e6, 1e9], "Matar um inimigo com {n}+ de vida", () => state.stats.maiorVida),

  // ---- boss ----
  { id: "boss1", grupo: "boss", nome: "Derrotar o primeiro boss", premio: 2, check: () => state.bossesDerrotados.length >= 1 },
  // derrotar X bosses no total, em qualquer zona (comeca em 10 porque o "primeiro boss" ja existe em cima)
  ...criarEscaloes("boss", "bossTotal", [10, 100], "Derrotar {n} bosses", () => state.stats.bossesTotais),
  // derrotar um boss sem clicar (so com o ataque automatico do personagem)
  { id: "bossAuto", grupo: "boss", nome: "Derrotar um boss só com o ataque automático", premio: 5, check: () => state.stats.bossAuto },
  // uma conquista por zona
  ...zonas.map((zona, indiceZona) => ({
    id: "bossZona" + indiceZona, grupo: "boss", premio: 2,
    nome: "Derrotar o boss da " + zona.nome,
    check: () => state.bossesDerrotados.includes(indiceZona)
  })),
  { id: "bossApertado", grupo: "boss", nome: "Derrotar um boss com menos de 5s no timer", premio: 3, check: () => state.stats.bossApertado },
  { id: "bossFalha",    grupo: "boss", nome: "Falhar um boss pela primeira vez",           premio: 1, check: () => state.stats.bossesFalhados >= 1 },
  { id: "boss10seq",    grupo: "boss", nome: "Derrotar 10 bosses seguidos sem falhar",     premio: 5, check: () => state.stats.melhorSeqBoss >= 10 },

  // ---- dinheiro ----
  // (o texto diz "dinheiro" mas no ecra aparece "polys", o interface.js troca os nomes)
  ...criarEscaloes("dinheiro", "dinheiro", [1e3, 1e6, 1e9, 1e12], "Ter {n} de dinheiro", () => state.dinheiro),

  // ---- gamble ----
  ...criarEscaloes("gamble", "rolls", [10, 50, 100, 500], "Fazer {n} rolls", () => state.stats.rolls),
  ...criarEscaloes("gamble", "gastoRolls", [100, 500, 1000, 5000], "Gastar {n} premium em rolls", () => state.stats.gastoRolls),
  ...criarEscaloes("gamble", "repetidos", [5, 25, 100], "Ter {n} repetidos", () => state.stats.repetidos),
  { id: "persSecreto", grupo: "gamble", nome: "Obter um personagem secreto", premio: 10,
    check: () => personagens.some(p => p.raridade === "secreto" && estaDesbloqueadoPers(p.id)) },

  // ---- zonas ----
  // a zona 1 ja vem desbloqueada, por isso comecamos na segunda (slice(1))
  ...zonas.slice(1).map((zona, indice) => ({
    id: "zona" + (indice + 1), grupo: "zonas", premio: 2,
    nome: "Desbloquear a " + zona.nome,
    check: () => state.zonasDesbloqueadas.includes(indice + 1)
  })),
  { id: "zonaFinal", grupo: "zonas", nome: "Entrar na última zona", premio: 3, check: () => state.zonaAtual === zonas.length - 1 },

  // ---- idle ----
  { id: "idleComprar", grupo: "idle", nome: "Comprar a Azur (a primeira fairy)", premio: 1, check: () => state.idleDesbloqueado },
  // comprar cada uma das outras fairies (nomes e ordem em fairies.js), quanto mais cara maior o premio
  ...FAIRIES.slice(1).map((fairy, i) => ({
    id: "comprar-" + fairy.id, grupo: "idle", premio: [3, 10, 25][i], nome: "Comprar a " + fairy.nome,
    check: () => fairyComprada(fairy.id)
  })),
  ...criarEscaloes("idle", "idleDps", [100, 1000, 10000], "Chegar a {n}/s de idle", () => idlePorSegundo()),
  // o offline so conta ate 8h (limite do progresso offline), por isso esta serie nao e infinita
  ...criarEscaloes("idle", "offline", [1, 4, 8], "Voltar depois de {n}h fora", () => state.stats.maxOffline / 3600),
  // estrelas douradas (evento aleatorio, ver bonus.js)
  { id: "estrela1", grupo: "eventos", nome: "Apanhar a primeira estrela dourada", premio: 2, check: () => state.stats.estrelas >= 1 },
  ...criarEscaloes("eventos", "estrelas", [5, 25, 100], "Apanhar {n} estrelas douradas", () => state.stats.estrelas),

  // dias seguidos a abrir o jogo (nao e infinita, so tem estes escaloes)
  ...criarEscaloes("idle", "dias", [2, 3, 7, 14, 30, 60, 100], "Jogar {n} dias seguidos", () => state.stats.diasSeguidos),
  // as horas so contam a sessao atual (voltam a zero ao recarregar a pagina)
  ...criarEscaloes("idle", "sessao", [1, 2, 4], "Ter o jogo aberto {n}h seguidas", () => (Date.now() - inicioSessao) / 3600000),

  // ---- upgrades ----
  { id: "upg1", grupo: "upgrades", nome: "Comprar o primeiro upgrade", premio: 1,
    check: () => Object.values(state.comprados).some(nivel => nivel > 0) },
  ...criarEscaloes("upgrades", "upgMesmo", [10, 20, 30, 50, 100, 1000], "Comprar {n} do mesmo upgrade",
    () => Math.max(0, ...Object.values(state.comprados))),
  // so conta os upgrades que tem limite (os infinitos nunca chegam ao maximo)
  { id: "upgTodos", grupo: "upgrades", nome: "Ter todos os upgrades com limite no máximo", premio: 10,
    check: () => upgrades.filter(upgrade => upgrade.max).every(upgrade => (state.comprados[upgrade.id] || 0) >= upgrade.max) },

  // ---- premium ----
  // (o texto diz "premium" mas no ecra aparece "monos", o interface.js troca os nomes)
  { id: "prem1",      grupo: "premium", nome: "Ganhar a primeira moeda premium",           premio: 1, check: () => state.premium >= 1 },
  ...criarEscaloes("premium", "premTer", [100, 1000, 100000, 1000000], "Ter {n} premium", () => state.premium),
  { id: "premNormal", grupo: "premium", nome: "Ter um drop de premium num inimigo normal", premio: 1, check: () => state.stats.premiumNormal },

  // ---- prestigio ----
  { id: "prest1", grupo: "prestigio", nome: "Fazer o primeiro prestígio", premio: 10, check: () => state.prestigio.vezes >= 1 },
  ...criarEscaloes("prestigio", "prest", [5, 10, 25], "Fazer {n} prestígios", () => state.prestigio.vezes, 5),

  // ---- secretas (escondidas ate serem obtidas, "secreta: true") ----
  { id: "secRapido",   grupo: "secretas", secreta: true, nome: "Clicar 50 vezes em 10 segundos",                    premio: 5, check: () => state.stats.cliqueRapido },
  { id: "secCoruja",   grupo: "secretas", secreta: true, nome: "Jogar de madrugada (da meia-noite às 5h)",          premio: 5, check: () => new Date().getHours() < 5 },
  { id: "secPorPouco", grupo: "secretas", secreta: true, nome: "Falhar um boss com menos de 1% de vida",            premio: 5, check: () => state.stats.bossPorPouco },

  // ---- personagens ----

  // conquista solta para o primeiro (o escalao so comeca em 5 para nao dizer "Ter 1 personagens")
  { id: "pers1", grupo: "personagens", nome: "Obter o primeiro personagem", premio: 1, check: () => contarPersonagens() >= 1 },

  // ter 5, 10, 25 e 50 personagens (cada uma da 2 de premio)
  // o id fica "pers_5", "pers_10"... (a barra de progresso em interface.js le o numero a seguir ao "_")
  ...criarEscaloes("personagens", "pers", [5, 10, 25, 50], "Ter {n} personagens", contarPersonagens, 2),

  // uma conquista por raridade: ter todos os personagens dessa raridade
  // usa "-" no id (e nao "_") para o interface.js nao a confundir com um escalao
  ...Object.keys(nomesRaridade).map(raridade => ({
    id: "persRaridade-" + raridade,
    grupo: "personagens",
    premio: premioRaridade[raridade],
    nome: "Ter todos os personagens " + nomesRaridade[raridade],
    // o "> 0" evita dar a conquista logo se uma raridade ainda nao tiver nenhum personagem
    check: () => totalDaRaridade(raridade) > 0 && temDaRaridade(raridade) >= totalDaRaridade(raridade)
  })),

  // ter todos os personagens do jogo
  { id: "persTodos", grupo: "personagens", nome: "Ter todos os personagens", premio: 50, check: () => contarPersonagens() >= personagens.length },

  // ---- bangboos ----

  // o primeiro bangboo (solto, pelo mesmo motivo do plural)
  { id: "bang1", grupo: "bangboos", nome: "Obter o primeiro bangboo", premio: 1, check: () => contarBangboos() >= 1 },

  // ter 5, 10 e 25 bangboos (ha menos bangboos do que personagens, por isso o escalao maximo e mais baixo)
  ...criarEscaloes("bangboos", "bang", [5, 10, 25], "Ter {n} bangboos", contarBangboos, 2),

  // ter todos os bangboos do jogo
  { id: "bangTodos", grupo: "bangboos", nome: "Ter todos os bangboos", premio: 50, check: () => contarBangboos() >= bangboos.length },
];

// percorre todas as conquistas e desbloqueia as que ja foram cumpridas
// (esta versao e substituida pela do interface.js, que mostra notificacoes e cria os escaloes infinitos)
function verificarConquistas() {
  let desbloqueouAlguma = false;

  for (const conquista of conquistas) {
    const jaTinha = state.conquistas.includes(conquista.id);
    if (jaTinha || !conquista.check()) continue;

    state.conquistas.push(conquista.id);
    state.premium += conquista.premio || 0;
    flutuante("Conquista: " + conquista.nome, innerWidth / 2, 100, "#c90");
    desbloqueouAlguma = true;
  }

  // se o separador das conquistas estiver aberto, atualiza a lista
  if (desbloqueouAlguma && abaAtual === 3) desenharConquistas(porId("loja"));
}

// 1 vez por segundo chega, assim nao e preciso chamar a todo o momento (e evita problemas de performance se houver muitas conquistas)
// usa uma funcao a chamar a outra para ir buscar sempre a versao mais recente (a do interface.js)
setInterval(() => verificarConquistas(), 1000);
