// as 4 fairies: geradores de polys por segundo que funcionam TODOS ao mesmo tempo (nao sao atualizacoes)
// cada uma tem o seu tema de cores, o seu custo (cada uma custa muito mais que a anterior) e os seus upgrades
// carrega depois do dados.js (usa os upgrades e o CUSTO_IDLE de la)

// fase do jogo: azul = inicio, laranja = meio, vermelha = meio-fim, roxa = fim do jogo
// producao = polys por segundo que ela da logo ao ser comprada (os upgrades aumentam isto)
const FAIRIES = [
  { id: "azur",    nome: "Azur",    custo: CUSTO_IDLE,    producao: 1 },
  { id: "ember",   nome: "Ember",   custo: 70000,         producao: 80 },
  { id: "crimson", nome: "Crimson", custo: 100000000,     producao: 60000 },
  { id: "umbra",   nome: "Umbra",   custo: 300000000000,  producao: 90000000 },
];

// upgrades proprios de cada fairy (so aparecem depois de a comprar). "fairy" diz a que fairy pertencem
// os da Azur continuam no dados.js (idle1 e idleMult) e as outras tem tambem bonus fora do idle
const upgradesFairies = [
  // Ember (meio do jogo): mais producao e um bonus para os cliques
  { id: "emberBase",   fairy: "ember",   nome: "Ember: brasas",  desc: "+75 polys/s",                     base: 55000,   cresc: 1.38, efeito: e => e.fairies.ember.base += 75 },
  { id: "emberMult",   fairy: "ember",   nome: "Ember: chama",   desc: "+25% da Ember",                   base: 4e5,     cresc: 1.7,  efeito: e => e.fairies.ember.mult += 0.25 },
  { id: "emberCalor",  fairy: "ember",   nome: "Ember: calor",   desc: "+10% de dano e polys por clique", base: 1.4e6,   cresc: 1.8,  max: 20, efeito: e => e.multClique += 0.1 },
  // Crimson (meio-fim do jogo): ligada aos bosses
  { id: "crimsonBase", fairy: "crimson", nome: "Crimson: rubis", desc: "+60K polys/s",                    base: 9e7,     cresc: 1.37, efeito: e => e.fairies.crimson.base += 60000 },
  { id: "crimsonMult", fairy: "crimson", nome: "Crimson: brilho", desc: "+30% da Crimson",                base: 6.5e8,   cresc: 1.75, efeito: e => e.fairies.crimson.mult += 0.3 },
  { id: "crimsonCaca", fairy: "crimson", nome: "Crimson: caça",  desc: "+5 segundos no boss",             base: 2.1e8,   cresc: 1.9,  max: 10, efeito: e => e.tempoBoss += 5 },
  { id: "crimsonSorte", fairy: "crimson", nome: "Crimson: sorte", desc: "+1% de drop de premium",         base: 1.1e9,   cresc: 2.2,  max: 10, efeito: e => e.dropPremium += 0.01 },
  // Umbra (fim do jogo): numeros enormes
  { id: "umbraBase",   fairy: "umbra",   nome: "Umbra: vazio",   desc: "+90M polys/s",                    base: 2.5e11,  cresc: 1.36, efeito: e => e.fairies.umbra.base += 90000000 },
  { id: "umbraMult",   fairy: "umbra",   nome: "Umbra: eclipse", desc: "+40% da Umbra",                   base: 2.5e12,  cresc: 1.8,  efeito: e => e.fairies.umbra.mult += 0.4 },
  { id: "umbraSombra", fairy: "umbra",   nome: "Umbra: sombra",  desc: "+50% de dano e polys por clique", base: 8e11,    cresc: 2.0,  max: 15, efeito: e => e.multClique += 0.5 },
];
upgrades.push(...upgradesFairies); // entram na mesma lista, por isso a loja, o "max" e as conquistas funcionam sem mudar mais nada

// ---------- ajudas ----------

// a Azur usa os campos antigos do state (idleDesbloqueado, idleBase, multIdle), as outras ficam em state.fairies
const fairyComprada = id => id === "azur" ? state.idleDesbloqueado : state.fairies[id].comprada;
const producaoFairy = id => id === "azur" ? state.idleBase * state.multIdle : state.fairies[id].base * state.fairies[id].mult;

// a proxima fairy por comprar (as compras sao por ordem), ou undefined se ja tem todas
const proximaFairy = () => FAIRIES.find(f => !fairyComprada(f.id));

// um upgrade esta bloqueado se a fairy dele ainda nao foi comprada (os do idle antigo contam como da Azur)
// os de treino dos personagens (balanco.js) so aparecem depois de teres o primeiro personagem
const upgradeBloqueado = u => u.fairy ? !fairyComprada(u.fairy)
  : u.personagens ? contarPersonagens() === 0
  : Boolean(u.idle && !state.idleDesbloqueado);

// paga e desbloqueia a fairy, e passa logo para o tema dela
function comprarFairy(fairy) {
  if (fairyComprada(fairy.id) || state.dinheiro < fairy.custo) return;
  state.dinheiro -= fairy.custo;
  if (fairy.id === "azur") {
    state.idleDesbloqueado = true;
    state.idleBase = fairy.producao;
  } else {
    state.fairies[fairy.id] = { comprada: true, base: fairy.producao, mult: 1 };
  }
  state.temaFairy = fairy.id;
  notificar("Nova fairy", fairy.nome + " desbloqueada");
  atualizarIdle();
  desenharLoja();
}

// ---------- tema e botoes por cima da fairy ----------

// o css muda as cores conforme o atributo data-fairy do <html> (azul, laranja, vermelho, roxo)
function aplicarTemaFairy() {
  document.documentElement.dataset.fairy = state.temaFairy;
}

// cria os 4 botoes (so uma vez) e depois so atualiza o estado deles, senao os cliques falhavam
function atualizarFairyBotoes() {
  const caixa = porId("fairyBotoes");
  if (!caixa.children.length) {
    FAIRIES.forEach(fairy => {
      const botao = document.createElement("button");
      botao.dataset.fairy = fairy.id;
      botao.textContent = fairy.nome;
      botao.onclick = () => { state.temaFairy = fairy.id; atualizarIdle(); }; // muda a fairy mostrada e o tema
      caixa.appendChild(botao);
    });
  }
  caixa.querySelectorAll("button").forEach(botao => {
    const fairy = FAIRIES.find(f => f.id === botao.dataset.fairy);
    const comprada = fairyComprada(fairy.id);
    botao.disabled = !comprada;
    botao.className = state.temaFairy === fairy.id ? "ativo" : "";
    botao.title = comprada ? "" : "bloqueada: custa " + formatarNumero(fairy.custo) + " polys";
  });
}
