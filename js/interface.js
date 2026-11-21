// interface nova: notificacoes, nomes das moedas, grids, banners e conquistas com progresso
// carrega depois de loja.js e gabling.js e redefine algumas funcoes deles
// (as versoes antigas ficam la, mas deixam de ser usadas)

// ================= nomes das moedas =================

// so muda o texto que aparece, os nomes internos (state.dinheiro, state.premium) ficam iguais
const NOME_DINHEIRO = "polys";
const NOME_PREMIUM = "monos";

// troca as palavras antigas pelas novas num texto qualquer
const renomear = texto => String(texto)
  .replace(/\bdinheiros?\b/gi, NOME_DINHEIRO)
  .replace(/\bpremium\b/gi, NOME_PREMIUM);

// os numeros a subir tambem passam a usar os nomes novos
const flutuanteBase = window.flutuante;
window.flutuante = (texto, x, y, cor) => flutuanteBase(renomear(texto), x, y, cor);

// nomes dos separadores de gamble
abas[1] = "Banner personagens";
abas[2] = "Banner bangboos";

// ================= notificacoes =================

// caixa no canto do ecra que fica 3 segundos e desaparece (varias empilham-se)
function notificar(titulo, texto = "") {
  const caixa = document.createElement("div");
  caixa.className = "notificacao";
  caixa.innerHTML = "<b>" + renomear(titulo) + "</b><span>" + renomear(texto) + "</span>";
  porId("notificacoes").appendChild(caixa);
  setTimeout(() => caixa.classList.add("sai"), 3000); // comeca a desvanecer
  setTimeout(() => caixa.remove(), 3400);             // sai de vez
}

// ================= upgrades em grid (2 por linha) =================

// cria um cartao de upgrade: nome, descricao, preco e barra de progresso para o conseguir comprar
function cartaoUpgrade(grade, id, titulo, desc, custoNum, noMax, aoComprar) {
  const b = document.createElement("button");
  b.className = "cartao";
  b.id = id;
  b.dataset.custo = custoNum;       // guardado aqui para o atualizarLoja ler sem recalcular
  b.dataset.max = noMax ? "1" : ""; // "1" se ja chegou ao nivel maximo
  b.innerHTML = "<strong>" + renomear(titulo) + "</strong><small>" + renomear(desc) + "</small>" +
    "<span class='preco'>" + (noMax ? "max" : formatarNumero(custoNum)) + "</span>" +
    "<div class='barra'><div></div></div>";
  b.onclick = aoComprar;
  grade.appendChild(b);
}

// redesenha a loja de upgrades (so quando se compra algo, os botoes sao atualizados em atualizarLoja)
function desenharLoja() {
  const loja = porId("loja");
  const scroll = loja.scrollTop; // guarda o scroll para nao saltar para o topo ao comprar
  loja.innerHTML = "";
  const grade = document.createElement("div");
  grade.className = "grade g2";
  loja.appendChild(grade);

  // enquanto o idle nao for comprado, aparece este cartao
  if (!state.idleDesbloqueado) {
    cartaoUpgrade(grade, "up-desbloqueio", "comprar idle", "desbloqueia a parte da esquerda", CUSTO_IDLE, false, () => {
      if (state.dinheiro < CUSTO_IDLE) return;
      state.dinheiro -= CUSTO_IDLE;
      state.idleDesbloqueado = true;
      state.idleBase = 1;
      atualizarIdle();
      desenharLoja();
    });
  }

  upgrades.forEach(upgrade => {
    // os upgrades de idle so aparecem depois de comprar o idle
    if (upgrade.idle && !state.idleDesbloqueado) return;
    const noMax = upgrade.max && nivel(upgrade) >= upgrade.max;
    const titulo = upgrade.nome + " (" + nivel(upgrade) + (upgrade.max ? "/" + upgrade.max : "") + ")";
    cartaoUpgrade(grade, "up-" + upgrade.id, titulo, upgrade.desc, custo(upgrade), noMax, () => {
      if (noMax || state.dinheiro < custo(upgrade)) return;
      state.dinheiro -= custo(upgrade);
      state.comprados[upgrade.id] = nivel(upgrade) + 1;
      upgrade.efeito(state); // aplica o efeito do upgrade ao estado
      atualizarIdle();
      desenharLoja();
    });
  });

  loja.scrollTop = scroll;
  atualizarLoja();
}

// chamado em cada frame: atualiza a barra e o disabled sem redesenhar (senao os cliques falhavam)
function atualizarLoja() {
  if (abaAtual !== 0) return;
  porId("loja").querySelectorAll(".cartao").forEach(b => {
    const noMax = b.dataset.max === "1";
    const preco = Number(b.dataset.custo);
    b.querySelector(".barra div").style.width = (noMax ? 100 : Math.min(100, state.dinheiro / preco * 100)) + "%";
    b.disabled = noMax || state.dinheiro < preco;
  });
}

// ================= gambles =================

// chances dos bangboos em %, da mais rara para a mais comum (tem de somar 100)
const TAB_BANGBOO = [["lendario", 1], ["epico", 9], ["raro", 40], ["comum", 50]];

// sorteia um item da lista pela tabela de chances acima
function sortear(lista, tabela) {
  const r = Math.random() * 100;
  let acumulado = 0;
  let raridade = tabela[tabela.length - 1][0]; // se algo falhar, fica a mais comum
  for (const [nome, chance] of tabela) {
    acumulado += chance;
    if (r < acumulado) { raridade = nome; break; }
  }
  const possiveis = lista.filter(item => item.raridade === raridade);
  return possiveis.length ? possiveis[Math.floor(Math.random() * possiveis.length)] : null;
}

// personagens: cada um e mais raro que o anterior da lista, o ultimo e o mais raro de todos
// RARIDADE_DECAI = quanto a chance cai de um para o seguinte
// (0.9 = cada um tem 90% da chance do anterior. mais perto de 1 = menos diferenca entre eles)
const RARIDADE_DECAI = 0.9;

// sorteia pela posicao na lista (o 1o tem mais chance, o ultimo menos)
function sortearPorPosicao(lista) {
  const pesos = lista.map((_, i) => Math.pow(RARIDADE_DECAI, i));
  let r = Math.random() * pesos.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lista.length; i++) {
    r -= pesos[i];
    if (r < 0) return lista[i];
  }
  return lista[lista.length - 1];
}

// agora os rolls devolvem o que saiu (e se ja o tinhas), para a notificacao
function rollPers() {
  const item = sortearPorPosicao(personagens);
  if (!item) return null;
  const repetido = estaDesbloqueadoPers(item.id);
  desbloquearPersonagem(item.id);
  return { item, repetido };
}

function rollBangboo() {
  const item = sortear(bangboos, TAB_BANGBOO);
  if (!item) return null;
  const repetido = estaDesbloqueadoBangboo(item.id);
  desbloquearBangboo(item.id);
  return { item, repetido };
}

// ================= banner + index (serve para personagens e bangboos) =================

// cfg diz o que muda entre os dois: que lista, como fazer o roll, como equipar, que buffs mostrar
function desenharIndex(cfg) {
  const loja = porId("loja");
  const scroll = loja.scrollTop;
  loja.innerHTML = "";

  // parte de cima: titulo, subtexto e botao de gamble
  const banner = document.createElement("div");
  banner.className = "banner";
  banner.innerHTML = "<h2>Banner</h2><p>Try your luck :)</p>";
  const gamble = document.createElement("button");
  gamble.className = "gamble " + cfg.classe;
  gamble.textContent = renomear("tentar a sorte (" + CUSTO_GAMBLE + " premium)");
  gamble.onclick = () => {
    if (state.premium < CUSTO_GAMBLE) {
      notificar("Sem premium suficiente", "cada roll custa " + CUSTO_GAMBLE + " premium");
      return;
    }
    state.premium -= CUSTO_GAMBLE;
    const r = cfg.roll();
    if (r) notificar(r.repetido ? "Repetido" : cfg.novo, r.item.nome + " (" + r.item.raridade + ")");
    desenharIndex(cfg); // redesenha para o novo aparecer a cores
  };
  banner.appendChild(gamble);
  loja.appendChild(banner);

  // lista (index): todos aparecem, os que nao tens ficam a cinzento e sem nome
  const grade = document.createElement("div");
  grade.className = "grade g3";
  cfg.lista.forEach(item => {
    const tem = cfg.desbloqueado(item.id);
    const b = document.createElement("button");
    b.className = "cartao3" + (tem ? "" : " bloqueado") + (cfg.atual() === item.id ? " equipado" : "");
    b.disabled = !tem;
    // enquanto nao houver imagem, mostra um quadrado cinzento
    const imagem = tem && item.img ? "<img src='" + item.img + "' alt=''>" : "<div class='img'></div>";
    b.innerHTML = "<strong class='nome'>" + (tem ? item.nome : "???") + "</strong>" + imagem +
      "<small class='buffs'>" + (tem ? cfg.buffs(item) : "???") + "</small>";
    b.onclick = () => {
      cfg.equipar(item.id);
      idleDamageEnemies(); // reinicia o ataque automatico com os valores novos
      desenharIndex(cfg);  // redesenha para mostrar quem esta equipado
    };
    grade.appendChild(b);
  });
  loja.appendChild(grade);
  loja.scrollTop = scroll;
}

// transforma os stats de um bangboo em texto, so mostra os que ele tem
const buffsBangboo = b => [
  b.dano && "+" + Math.round(b.dano * 100) + "% dano",
  b.crit && "+" + Math.round(b.crit * 100) + "% crit",
  b.velocidade && "+" + Math.round(b.velocidade * 100) + "% veloc.",
  b.tempoBoss && "+" + b.tempoBoss + "s boss",
  b.dropPremium && "+" + Math.round(b.dropPremium * 100) + "% drop",
].filter(Boolean).join("<br>");

// configuracao dos personagens para o desenharIndex
const cfgPers = {
  classe: "personagemGablingButton", novo: "Novo personagem!", roll: () => rollPers(),
  lista: personagens, desbloqueado: id => estaDesbloqueadoPers(id),
  atual: () => state.personagemAtual, equipar: id => setPersonagemAtual(id),
  buffs: p => "dano " + p.dano + "<br>ataque " + p.speed / 1000 + "s",
};

// configuracao dos bangboos para o desenharIndex
const cfgBangboo = {
  classe: "bangbooGablingButton", novo: "Novo bangboo!", roll: () => rollBangboo(),
  lista: bangboos, desbloqueado: id => estaDesbloqueadoBangboo(id),
  atual: () => state.bangbooAtual, equipar: id => setBangbooAtual(id),
  buffs: buffsBangboo,
};

// os nomes das funcoes sao os que o loja.js ja chama nos separadores
function desenharPers() { desenharIndex(cfgPers); }
function desenharBangboos() { desenharIndex(cfgBangboo); }

// ================= conquistas com barra de progresso =================

// o que cada escalao mede. os ids dos escaloes sao "base_valor" (ex: cliques_1000),
// por isso o alvo sai do proprio id e aqui so diz de onde vem o valor atual
const medidas = {
  cliques: () => state.stats.cliques,
  mortes: () => state.stats.inimigos,
  elites: () => state.stats.elites,
  vida: () => state.stats.maiorVida,
  dinheiro: () => state.dinheiro,
  idleDps: () => idlePorSegundo(),
  offline: () => state.stats.maxOffline / 3600, // em horas
  sessao: () => (Date.now() - inicioSessao) / 3600000, // em horas
  upgMesmo: () => Math.max(0, ...Object.values(state.comprados)),
  premTer: () => state.premium,
  pers: contarPersonagens,
  bang: contarBangboos,
  critTotal: () => state.stats.criticos,    // criticos dados com cliques
  bossTotal: () => state.stats.bossesTotais, // bosses derrotados (no total, nao so por zona)
};

// conquistas soltas que tambem contam algo: [valor atual, alvo]
const medidasSoltas = {
  crit10seq: [() => state.stats.melhorSeqCrit, 10],
  boss10seq: [() => state.stats.melhorSeqBoss, 10],
  persTodos: [contarPersonagens, personagens.length],
  bangTodos: [contarBangboos, bangboos.length],
};

// uma conquista por raridade (ex: "persRaridade-raro" -> 2/3)
Object.keys(nomesRaridade).forEach(raridade => {
  medidasSoltas["persRaridade-" + raridade] = [() => temDaRaridade(raridade), totalDaRaridade(raridade)];
});

// devolve [atual, alvo] de uma conquista. as de sim/nao ficam 0/1
function progresso(conquista) {
  const [base, alvoTexto] = conquista.id.split("_");
  let par;
  if (medidas[base] && alvoTexto) par = [medidas[base](), Number(alvoTexto)];
  else if (medidasSoltas[conquista.id]) par = [medidasSoltas[conquista.id][0](), medidasSoltas[conquista.id][1]];
  else par = [conquista.check() ? 1 : 0, 1];
  return [Math.min(par[0], par[1]), par[1]]; // nunca passa do alvo
}

// ---------- series (um escalao de cada vez) ----------

// estas series aparecem como UMA linha so, que passa para o escalao seguinte quando completas
// para juntar outra serie e so acrescentar aqui o id base dela (a parte antes do "_", ex: "cliques")
const SERIES_AGRUPADAS = [
  "cliques", "critTotal", "mortes", "elites", "vida", "bossTotal",
  "dinheiro", "premTer", "idleDps", "offline", "sessao", "upgMesmo",
  "pers", "bang",
];

// devolve o id base da serie a que a conquista pertence, ou null se for uma conquista solta
function serieDe(conquista) {
  const [base, valor] = conquista.id.split("_");
  return valor && SERIES_AGRUPADAS.includes(base) ? base : null;
}

// estado de uma serie: o escalao atual (o primeiro por fazer), quantos ja estao feitos e quantos existem
function dadosSerie(base) {
  const lista = conquistas.filter(c => serieDe(c) === base);
  const feitas = lista.filter(c => state.conquistas.includes(c.id)).length;
  const atual = lista.find(c => !state.conquistas.includes(c.id)) || lista[lista.length - 1];
  const infinita = base in SERIES_INFINITAS;
  // uma serie infinita nunca esta concluida (ha sempre um escalao a seguir)
  return { base, atual, feitas, total: lista.length, infinita, concluida: !infinita && feitas === lista.length };
}

// ---------- series infinitas ----------

// estas series nunca acabam: quando completas o ultimo escalao, e criado o seguinte automaticamente
// fator = por quanto se multiplica o alvo a cada escalao novo (10 = 100, 1K, 10K, 100K...)
// premio = o que dao os escaloes criados (os que estao escritos no achivements.js mantem o premio deles)
// ficam de fora: personagens e bangboos (a lista e finita) e o offline (o jogo so conta ate 8h)
// para tornar outra serie infinita: acrescenta aqui e garante que existe em "medidas" e no achivements.js
const SERIES_INFINITAS = {
  cliques:   { grupo: "cliques",  texto: "Clicar {n} vezes",                 fator: 10,   premio: 3 },
  critTotal: { grupo: "cliques",  texto: "Dar {n} críticos",                 fator: 10,   premio: 3 },
  mortes:    { grupo: "inimigos", texto: "Matar {n} inimigos",               fator: 10,   premio: 3 },
  elites:    { grupo: "inimigos", texto: "Matar {n} elites",                 fator: 10,   premio: 3 },
  vida:      { grupo: "inimigos", texto: "Matar um inimigo com {n}+ de vida", fator: 1000, premio: 3 },
  bossTotal: { grupo: "boss",     texto: "Derrotar {n} bosses",              fator: 10,   premio: 3 },
  dinheiro:  { grupo: "dinheiro", texto: "Ter {n} de dinheiro",              fator: 1000, premio: 3 },
  premTer:   { grupo: "premium",  texto: "Ter {n} premium",                  fator: 10,   premio: 3 },
  idleDps:   { grupo: "idle",     texto: "Chegar a {n}/s de idle",           fator: 10,   premio: 3 },
  sessao:    { grupo: "idle",     texto: "Ter o jogo aberto {n}h seguidas",  fator: 2,    premio: 3 },
  upgMesmo:  { grupo: "upgrades", texto: "Comprar {n} do mesmo upgrade",     fator: 2,    premio: 3 },
};

// cria o proximo escalao de cada serie infinita enquanto o ultimo estiver feito
// (tambem recupera os escaloes de saves em que o jogador ja passou os que estao no achivements.js)
// devolve true se criou algum
function expandirSeries() {
  let criou = false;
  for (const base in SERIES_INFINITAS) {
    const cfg = SERIES_INFINITAS[base];
    const lista = conquistas.filter(c => c.id.split("_")[0] === base);
    if (!lista.length) continue; // serie que nao existe no achivements.js
    let ultima = lista[lista.length - 1];

    // o limite de 100 e so seguranca contra um ciclo infinito (ex: se o valor medido fosse Infinity)
    for (let i = 0; i < 100 && state.conquistas.includes(ultima.id); i++) {
      const valor = Number(ultima.id.split("_")[1]) * cfg.fator;
      if (!isFinite(valor)) break;
      ultima = {
        id: base + "_" + valor,
        grupo: cfg.grupo,
        premio: cfg.premio,
        nome: cfg.texto.replace("{n}", formatarNumero(valor)),
        check: () => medidas[base]() >= valor,
      };
      conquistas.push(ultima);
      criou = true;
    }
  }
  return criou;
}

// ---------- desenhar ----------

// uma linha de conquista. se for de uma serie recebe os dados dela (escalao atual + quantas ja foram feitas)
function linhaConquista(conquista, serie = null) {
  const feita = serie ? serie.concluida : state.conquistas.includes(conquista.id);
  const [a, alvo] = progresso(conquista);
  const atual = feita ? alvo : a;
  // data-serie / data-id servem para atualizarBarrasConquistas saber que linha e qual
  const atributo = serie ? `data-serie="${serie.base}"` : `data-id="${conquista.id}"`;
  // nas infinitas nao ha total, so diz quantas ja foram feitas
  const textoFeitas = serie ? (serie.infinita ? serie.feitas + " concluídas" : serie.feitas + "/" + serie.total + " concluídas") : "";
  const infoSerie = serie ? `<small class="conq-serie">${textoFeitas}</small>` : "";
  return `
    <div class="conq ${feita ? "feita" : ""}" ${atributo}>
      <span class="conq-caixa"></span>
      <div class="conq-meio">
        <span class="conq-nome">${renomear(conquista.nome)}</span>
        ${infoSerie}
        <div class="conq-bar"><div style="width:${atual / alvo * 100}%"></div></div>
      </div>
      <span class="conq-num">${formatarNumero(atual)}/${formatarNumero(alvo)}</span>
      <span class="conq-premio">${renomear("+" + conquista.premio + " premium")}</span>
    </div>`;
}

// desenha a lista toda, agrupada por grupo, com a barra geral no topo
function desenharConquistas(container) {
  expandirSeries(); // garante que as series infinitas ja tem o escalao atual criado
  const feitas = conquistas.filter(c => state.conquistas.includes(c.id)).length;
  const grupos = [...new Set(conquistas.map(c => c.grupo))];

  const topo = `
    <div class="conq-topo">
      <div class="conq-topo-texto"><strong>Conquistas</strong><span>${feitas}/${conquistas.length}</span></div>
      <div class="conq-barra"><div style="width:${feitas / conquistas.length * 100}%"></div></div>
    </div>`;

  const corpo = grupos.map(grupo => {
    const doGrupo = conquistas.filter(c => c.grupo === grupo);
    const feitasGrupo = doGrupo.filter(c => state.conquistas.includes(c.id)).length;

    // uma serie ocupa so uma linha (no sitio do 1o escalao), os restantes escaloes saltam-se
    const jaDesenhadas = [];
    const linhas = doGrupo.map(c => {
      const base = serieDe(c);
      if (!base) return linhaConquista(c);
      if (jaDesenhadas.includes(base)) return "";
      jaDesenhadas.push(base);
      const serie = dadosSerie(base);
      return linhaConquista(serie.atual, serie);
    }).join("");

    return `
      <section class="conq-grupo">
        <h3><span>${renomear(grupo)}</span><small>${feitasGrupo}/${doGrupo.length}</small></h3>
        ${linhas}
      </section>`;
  }).join("");

  const scroll = container.scrollTop; // evita saltar para o topo quando a lista e redesenhada
  container.innerHTML = topo + corpo;
  container.scrollTop = scroll;
}

// so atualiza as barras e os numeros, sem redesenhar a lista (chamado 1x por segundo)
// quando um escalao e completo, o verificarConquistas redesenha a lista e a serie passa para o seguinte
function atualizarBarrasConquistas() {
  porId("loja").querySelectorAll(".conq").forEach(el => {
    let conquista, feita;
    if (el.dataset.serie) {
      const serie = dadosSerie(el.dataset.serie);
      conquista = serie.atual;
      feita = serie.concluida;
    } else {
      conquista = conquistas.find(c => c.id === el.dataset.id);
      feita = conquista && state.conquistas.includes(conquista.id);
    }
    if (!conquista) return;
    const [a, alvo] = progresso(conquista);
    const atual = feita ? alvo : a;
    el.querySelector(".conq-bar div").style.width = atual / alvo * 100 + "%";
    el.querySelector(".conq-num").textContent = formatarNumero(atual) + "/" + formatarNumero(alvo);
  });
}

// ---------- verificar ----------

// substitui a antiga: agora mostra uma notificacao em vez do texto a subir
function verificarConquistas() {
  let novas = false;
  let mudou = true;

  // repete ate nao haver nada novo: completar um escalao pode criar o seguinte (series infinitas),
  // e esse pode ja estar cumprido (ex: depois de carregar um save adiantado)
  while (mudou) {
    mudou = expandirSeries();
    for (const conquista of conquistas) {
      if (state.conquistas.includes(conquista.id) || !conquista.check()) continue;
      state.conquistas.push(conquista.id);
      state.premium += conquista.premio || 0;
      notificar("Conquista obtida", conquista.nome + " (+" + conquista.premio + " premium)");
      novas = true;
      mudou = true;
    }
  }

  // com o separador aberto: se houve conquista nova redesenha (as series passam ao escalao seguinte), senao so atualiza as barras
  if (abaAtual === 3) {
    if (novas) desenharConquistas(porId("loja"));
    else atualizarBarrasConquistas();
  }
}
