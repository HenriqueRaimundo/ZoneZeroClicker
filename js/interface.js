// interface nova: notificacoes, nomes das moedas, grids, banners e conquistas com progresso
// carrega depois de loja.js e gabling.js e redefine algumas funcoes deles
// (as versoes antigas ficam la, mas deixam de ser usadas)

// ----- nomes das moedas -----
// so muda o texto que aparece, os nomes internos (state.dinheiro, state.premium) ficam iguais
const NOME_DINHEIRO = "polys";
const NOME_PREMIUM = "monos";
const renomear = texto => String(texto)
  .replace(/\bdinheiros?\b/gi, NOME_DINHEIRO)
  .replace(/\bpremium\b/gi, NOME_PREMIUM);

// os numeros a subir tambem passam a usar os nomes novos
const flutuanteBase = window.flutuante;
window.flutuante = (texto, x, y, cor) => flutuanteBase(renomear(texto), x, y, cor);

// nomes dos separadores de gamble
abas[1] = "Banner personagens";
abas[2] = "Banner bangboos";

// ----- notificacoes -----
function notificar(titulo, texto = "") {
  const caixa = document.createElement("div");
  caixa.className = "notificacao";
  caixa.innerHTML = "<b>" + renomear(titulo) + "</b><span>" + renomear(texto) + "</span>";
  porId("notificacoes").appendChild(caixa);
  setTimeout(() => caixa.classList.add("sai"), 3000);
  setTimeout(() => caixa.remove(), 3400);
}

// ----- upgrades em grid (2 por linha) -----
function cartaoUpgrade(grade, id, titulo, desc, custoNum, noMax, aoComprar) {
  const b = document.createElement("button");
  b.className = "cartao";
  b.id = id;
  b.dataset.custo = custoNum;
  b.dataset.max = noMax ? "1" : "";
  b.innerHTML = "<strong>" + renomear(titulo) + "</strong><small>" + renomear(desc) + "</small>" +
    "<span class='preco'>" + (noMax ? "max" : formatarNumero(custoNum)) + "</span>" +
    "<div class='barra'><div></div></div>";
  b.onclick = aoComprar;
  grade.appendChild(b);
}

function desenharLoja() {
  const loja = porId("loja");
  const scroll = loja.scrollTop;
  loja.innerHTML = "";
  const grade = document.createElement("div");
  grade.className = "grade g2";
  loja.appendChild(grade);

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
    if (upgrade.idle && !state.idleDesbloqueado) return;
    const noMax = upgrade.max && nivel(upgrade) >= upgrade.max;
    const titulo = upgrade.nome + " (" + nivel(upgrade) + (upgrade.max ? "/" + upgrade.max : "") + ")";
    cartaoUpgrade(grade, "up-" + upgrade.id, titulo, upgrade.desc, custo(upgrade), noMax, () => {
      if (noMax || state.dinheiro < custo(upgrade)) return;
      state.dinheiro -= custo(upgrade);
      state.comprados[upgrade.id] = nivel(upgrade) + 1;
      upgrade.efeito(state);
      atualizarIdle();
      desenharLoja();
    });
  });

  loja.scrollTop = scroll;
  atualizarLoja();
}

// chamado em cada frame: atualiza a barra e o disabled sem redesenhar
function atualizarLoja() {
  if (abaAtual !== 0) return;
  porId("loja").querySelectorAll(".cartao").forEach(b => {
    const noMax = b.dataset.max === "1";
    const preco = Number(b.dataset.custo);
    b.querySelector(".barra div").style.width = (noMax ? 100 : Math.min(100, state.dinheiro / preco * 100)) + "%";
    b.disabled = noMax || state.dinheiro < preco;
  });
}

// ----- gambles -----
// chances em %, da mais rara para a mais comum (tem de somar 100)
const TAB_BANGBOO = [["lendario", 1], ["epico", 9], ["raro", 40], ["comum", 50]];

function sortear(lista, tabela) {
  const r = Math.random() * 100;
  let acumulado = 0;
  let raridade = tabela[tabela.length - 1][0];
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

// ----- banner + index (serve para personagens e bangboos) -----
function desenharIndex(cfg) {
  const loja = porId("loja");
  const scroll = loja.scrollTop;
  loja.innerHTML = "";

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
    desenharIndex(cfg);
  };
  banner.appendChild(gamble);
  loja.appendChild(banner);

  // todos aparecem; os que nao tens ficam a cinzento e sem nome
  const grade = document.createElement("div");
  grade.className = "grade g3";
  cfg.lista.forEach(item => {
    const tem = cfg.desbloqueado(item.id);
    const b = document.createElement("button");
    b.className = "cartao3" + (tem ? "" : " bloqueado") + (cfg.atual() === item.id ? " equipado" : "");
    b.disabled = !tem;
    const imagem = tem && item.img ? "<img src='" + item.img + "' alt=''>" : "<div class='img'></div>";
    b.innerHTML = "<strong class='nome'>" + (tem ? item.nome : "???") + "</strong>" + imagem +
      "<small class='buffs'>" + (tem ? cfg.buffs(item) : "???") + "</small>";
    b.onclick = () => {
      cfg.equipar(item.id);
      idleDamageEnemies(); // reinicia o ataque automatico com os valores novos
      desenharIndex(cfg);
    };
    grade.appendChild(b);
  });
  loja.appendChild(grade);
  loja.scrollTop = scroll;
}

const buffsBangboo = b => [
  b.dano && "+" + Math.round(b.dano * 100) + "% dano",
  b.crit && "+" + Math.round(b.crit * 100) + "% crit",
  b.velocidade && "+" + Math.round(b.velocidade * 100) + "% veloc.",
  b.tempoBoss && "+" + b.tempoBoss + "s boss",
  b.dropPremium && "+" + Math.round(b.dropPremium * 100) + "% drop",
].filter(Boolean).join("<br>");

const cfgPers = {
  classe: "personagemGablingButton", novo: "Novo personagem!", roll: () => rollPers(),
  lista: personagens, desbloqueado: id => estaDesbloqueadoPers(id),
  atual: () => state.personagemAtual, equipar: id => setPersonagemAtual(id),
  buffs: p => "dano " + p.dano + "<br>ataque " + p.speed / 1000 + "s",
};
const cfgBangboo = {
  classe: "bangbooGablingButton", novo: "Novo bangboo!", roll: () => rollBangboo(),
  lista: bangboos, desbloqueado: id => estaDesbloqueadoBangboo(id),
  atual: () => state.bangbooAtual, equipar: id => setBangbooAtual(id),
  buffs: buffsBangboo,
};

function desenharPers() { desenharIndex(cfgPers); }
function desenharBangboos() { desenharIndex(cfgBangboo); }

// ----- conquistas com barra de progresso -----
// os ids dos escaloes sao "base_valor" (ex: cliques_1000), por isso o alvo sai do proprio id
const medidas = {
  cliques: () => state.stats.cliques,
  mortes: () => state.stats.inimigos,
  elites: () => state.stats.elites,
  vida: () => state.stats.maiorVida,
  dinheiro: () => state.dinheiro,
  idleDps: () => idlePorSegundo(),
  offline: () => state.stats.maxOffline / 3600,
  sessao: () => (Date.now() - inicioSessao) / 3600000,
  upgMesmo: () => Math.max(0, ...Object.values(state.comprados)),
  premTer: () => state.premium,
};
// conquistas soltas que tambem contam algo
const medidasSoltas = {
  crit10seq: [() => state.stats.melhorSeqCrit, 10],
  boss10seq: [() => state.stats.melhorSeqBoss, 10],
  pers: contarPersonagens,  // escaloes "pers_5", "pers_10"...
  bang: contarBangboos,     // escaloes "bang_5", "bang_10"...
};

// uma por raridade (ex: "persRaridade-raro" -> 2/3)
Object.keys(nomesRaridade).forEach(raridade => {
  medidasSoltas["persRaridade-" + raridade] = [() => temDaRaridade(raridade), totalDaRaridade(raridade)];
});

// ter todos os personagens
medidasSoltas.persTodos = [contarPersonagens, personagens.length];

// devolve [atual, alvo]. as sim/nao ficam 0/1
function progresso(conquista) {
  const [base, alvoTexto] = conquista.id.split("_");
  let par;
  if (medidas[base] && alvoTexto) par = [medidas[base](), Number(alvoTexto)];
  else if (medidasSoltas[conquista.id]) par = [medidasSoltas[conquista.id][0](), medidasSoltas[conquista.id][1]];
  else par = [conquista.check() ? 1 : 0, 1];
  return [Math.min(par[0], par[1]), par[1]];
}

function linhaConquista(conquista) {
  const feita = state.conquistas.includes(conquista.id);
  const [a, alvo] = progresso(conquista);
  const atual = feita ? alvo : a;
  return `
    <div class="conq ${feita ? "feita" : ""}" data-id="${conquista.id}">
      <span class="conq-caixa"></span>
      <div class="conq-meio">
        <span class="conq-nome">${renomear(conquista.nome)}</span>
        <div class="conq-bar"><div style="width:${atual / alvo * 100}%"></div></div>
      </div>
      <span class="conq-num">${formatarNumero(atual)}/${formatarNumero(alvo)}</span>
      <span class="conq-premio">${renomear("+" + conquista.premio + " premium")}</span>
    </div>`;
}

function desenharConquistas(container) {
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
    return `
      <section class="conq-grupo">
        <h3><span>${grupo}</span><small>${feitasGrupo}/${doGrupo.length}</small></h3>
        ${doGrupo.map(linhaConquista).join("")}
      </section>`;
  }).join("");

  const scroll = container.scrollTop;
  container.innerHTML = topo + corpo;
  container.scrollTop = scroll;
}

// so atualiza as barras e os numeros, sem redesenhar a lista
function atualizarBarrasConquistas() {
  porId("loja").querySelectorAll(".conq[data-id]").forEach(el => {
    const conquista = conquistas.find(c => c.id === el.dataset.id);
    if (!conquista) return;
    const [a, alvo] = progresso(conquista);
    const atual = state.conquistas.includes(conquista.id) ? alvo : a;
    el.querySelector(".conq-bar div").style.width = atual / alvo * 100 + "%";
    el.querySelector(".conq-num").textContent = formatarNumero(atual) + "/" + formatarNumero(alvo);
  });
}

// substitui a antiga: agora mostra uma notificacao em vez do texto a subir
function verificarConquistas() {
  let novas = false;
  for (const conquista of conquistas) {
    if (state.conquistas.includes(conquista.id) || !conquista.check()) continue;
    state.conquistas.push(conquista.id);
    state.premium += conquista.premio || 0;
    notificar("Conquista obtida", conquista.nome + " (+" + conquista.premio + " premium)");
    novas = true;
  }
  if (abaAtual === 3) {
    if (novas) desenharConquistas(porId("loja"));
    else atualizarBarrasConquistas();
  }
}
