// extras: combo de cliques, slots de bangboo, prestigio, dias seguidos e opcoes
// carrega depois do interface.js e antes do main.js

// ================= opcoes =================

// texto do botao dos numeros flutuantes (a opcao fica guardada no save, em state.opcoes)
function atualizarTextoNumeros() {
  porId("btnNumeros").textContent = "números: " + (state.opcoes.numeros ? "ligados" : "desligados");
}
porId("btnNumeros").addEventListener("click", () => {
  state.opcoes.numeros = !state.opcoes.numeros; // o flutuante() do interface.js ja le isto
  atualizarTextoNumeros();
});
setTimeout(atualizarTextoNumeros, 0); // depois de o main.js carregar o save

// ================= combo de cliques =================

const COMBO_JANELA = 700;  // ms para o clique seguinte manter o combo
const COMBO_MAX = 30;      // maximo de acumulacoes
const COMBO_BONUS = 0.03;  // cada acumulacao da +3% (maximo +90%)

let comboAcumulacoes = 0;
let comboUltimo = 0;      // instante do ultimo clique
let temposCliques = [];   // cliques dos ultimos 10s (conquista secreta)

const multCombo = () => 1 + comboAcumulacoes * COMBO_BONUS;

// chamado em cada clique no inimigo: atualiza o combo e devolve o multiplicador a aplicar
function registarClique() {
  const agora = Date.now();
  // se o clique veio dentro da janela o combo sobe, senao recomeca
  comboAcumulacoes = agora - comboUltimo <= COMBO_JANELA ? Math.min(comboAcumulacoes + 1, COMBO_MAX) : 0;
  comboUltimo = agora;

  // conquista secreta: 50 cliques em 10 segundos
  temposCliques.push(agora);
  temposCliques = temposCliques.filter(t => agora - t <= 10000);
  if (temposCliques.length >= 50) state.stats.cliqueRapido = true;

  return multCombo();
}

// mostra o combo no ecra (e esconde-o quando acaba)
setInterval(() => {
  const ativo = comboAcumulacoes > 0 && Date.now() - comboUltimo <= COMBO_JANELA;
  porId("combo").textContent = ativo ? "combo x" + multCombo().toFixed(2) : "";
}, 100);

// ================= slots de bangboo =================

const SLOTS_BANGBOO_MAX = 3;
const CUSTO_SLOT_BANGBOO = [50, 150]; // premium para o slot 2 e para o slot 3

// ids dos bangboos equipados (tambem migra o save antigo, que so tinha um bangboo)
function bangbooEquipados() {
  const lista = state.bangboosEquipados;
  if (!lista.length && state.bangbooAtual) {
    lista.push(state.bangbooAtual);
    state.bangbooAtual = "";
  }
  return lista;
}

// substitui o getBangboo do dados.js: devolve a SOMA dos buffs de todos os equipados
// (undefined se nao houver nenhum, por isso o resto do codigo continua a usar getBangboo()?.stat || 0)
function getBangboo() {
  const equipados = bangbooEquipados().map(id => bangboos.find(b => b.id === id)).filter(Boolean);
  if (!equipados.length) return undefined;
  const soma = campo => equipados.reduce((total, b) => total + (b[campo] || 0), 0);
  return { dano: soma("dano"), crit: soma("crit"), velocidade: soma("velocidade"), tempoBoss: soma("tempoBoss"), dropPremium: soma("dropPremium") };
}

// substitui o setBangbooAtual do dados.js: clicar num equipado tira-o, senao equipa
// (se os slots estiverem cheios sai o que foi equipado primeiro)
function setBangbooAtual(id) {
  if (!estaDesbloqueadoBangboo(id)) return;
  const lista = bangbooEquipados();
  const posicao = lista.indexOf(id);
  if (posicao >= 0) lista.splice(posicao, 1);
  else {
    if (lista.length >= state.slotsBangboo) lista.shift();
    lista.push(id);
  }
}

// bloco por baixo do banner dos bangboos: slots usados e botao de comprar mais
function blocoSlotsBangboo(container) {
  const bloco = document.createElement("div");
  bloco.className = "slots";
  bloco.innerHTML = "<span>slots: " + bangbooEquipados().length + "/" + state.slotsBangboo + " (maximo " + SLOTS_BANGBOO_MAX + ")</span>";

  if (state.slotsBangboo < SLOTS_BANGBOO_MAX) {
    const custoSlot = CUSTO_SLOT_BANGBOO[state.slotsBangboo - 1];
    const botao = document.createElement("button");
    botao.textContent = renomear("comprar slot " + (state.slotsBangboo + 1) + " (" + custoSlot + " premium)");
    botao.onclick = () => {
      if (state.premium < custoSlot) { notificar("Sem premium suficiente", "o slot custa " + custoSlot + " premium"); return; }
      state.premium -= custoSlot;
      state.slotsBangboo++;
      notificar("Slot comprado", "ja podes equipar " + state.slotsBangboo + " bangboos");
      desenharBangboos();
    };
    bloco.appendChild(botao);
  }
  container.appendChild(bloco);
}

// ================= prestigio =================

const PRESTIGIO_META = 50000000000; // 50 mil milhoes de polys ganhos nesta run (a meta elevada, ao fim de ~8h numa boa run)
const PRESTIGIO_BONUS = 0.1;      // cada estrela da +10% de dano, polys e idle

const multPrestigio = () => 1 + state.prestigio.estrelas * PRESTIGIO_BONUS;

// os polys ganhos nesta run convertem-se em estrelas (permanentes): 1M = 1, 4M = 2, 100M = 10...
// (0 se ainda nao chegou a meta)
const ganhoPrestigio = () => state.polysRun < PRESTIGIO_META ? 0 : Math.floor(Math.sqrt(state.polysRun / PRESTIGIO_META));

// recomeca o jogo mas guarda as estrelas. fica: premium, personagens, bangboos, conquistas, stats, pity, opcoes e perfil
function fazerPrestigio() {
  const ganho = ganhoPrestigio();
  if (ganho < 1 || !confirm("recomecar e ganhar " + ganho + " estrelas?")) return;

  const novo = estadoInicial();
  const manter = ["premium", "personagemAtual", "personagensDesbloqueados", "bangbooAtual", "bangboosDesbloqueados",
                  "bangboosEquipados", "slotsBangboo", "conquistas", "stats", "pity", "contagemBanner", "opcoes", "perfil"];
  manter.forEach(chave => novo[chave] = state[chave]);

  novo.prestigio = { estrelas: state.prestigio.estrelas + ganho, vezes: state.prestigio.vezes + 1 };
  novo.idleDesbloqueado = state.idleDesbloqueado; // o idle fica desbloqueado
  novo.idleBase = state.idleDesbloqueado ? 1 : 0;

  state = novo;
  guardar();
  location.reload();
}

// separador do prestigio
function desenharPrestigio() {
  const loja = porId("loja");
  loja.innerHTML = "";
  const ganho = ganhoPrestigio();

  const caixa = document.createElement("div");
  caixa.className = "banner";
  caixa.innerHTML = "<h2>Prestígio</h2>" +
    "<p>estrelas: " + state.prestigio.estrelas + " (bónus de +" + Math.round(state.prestigio.estrelas * PRESTIGIO_BONUS * 100) + "% a dano, polys e idle)</p>" +
    "<p>" + (ganho >= 1 ? "se fizeres agora ganhas +" + ganho + " estrelas" : "precisas de " + formatarNumero(PRESTIGIO_META) + " polys ganhos nesta run (tens " + formatarNumero(state.polysRun) + ")") + "</p>" +
    "<p>recomeças sem polys, upgrades e zonas. ficas com monos, personagens, bangboos e conquistas.</p>";

  const botao = document.createElement("button");
  botao.className = "gamble";
  botao.textContent = "fazer prestígio";
  botao.disabled = ganho < 1;
  botao.onclick = fazerPrestigio;
  caixa.appendChild(botao);
  loja.appendChild(caixa);
}

// ================= dias seguidos =================

// chamado a cada verificacao das conquistas: conta os dias seguidos em que o jogo foi aberto
function registarDia() {
  const hoje = new Date().toLocaleDateString("sv"); // formato 2026-11-21
  const stats = state.stats;
  if (stats.ultimoDia === hoje) return;

  const ontem = new Date(Date.now() - 86400000).toLocaleDateString("sv");
  stats.diasSeguidos = stats.ultimoDia === ontem ? stats.diasSeguidos + 1 : 1; // se falhou um dia recomeca
  stats.ultimoDia = hoje;
}

// ================= separadores (agora com o prestigio) =================

abas.push("prestígio"); // 5o separador

// substitui o desenharAbas do loja.js para tratar do separador novo
function desenharAbas() {
  porId("abas").innerHTML = "";
  // a ordem tem de bater certo com a lista "abas"
  const desenhos = [desenharLoja, desenharPers, desenharBangboos, () => desenharConquistas(porId("loja")), desenharPrestigio];

  abas.forEach((nomeAba, indice) => {
    const botao = document.createElement("button");
    botao.textContent = nomeAba;
    botao.className = indice === abaAtual ? "ativo" : "";
    botao.onclick = () => {
      abaAtual = indice;
      desenharAbas(); // redesenha para mudar qual botao esta "ativo"
      desenhos[indice]();
    };
    porId("abas").appendChild(botao);
  });
}

// ================= tema escuro, perfil e estatisticas =================

const botaoTema = document.createElement("button");
const botaoPerfil = document.createElement("button"); // mostra a inicial do nome (a foto vem depois)
botaoPerfil.id = "botaoPerfil";
botaoPerfil.title = "perfil e estatísticas";
document.body.appendChild(botaoPerfil);              // fica no canto superior esquerdo (ver css)
porId("barraBotoes").prepend(botaoTema);            // o do tema fica na barra de baixo da coluna da direita

// o tema e uma paleta de cores no css (variaveis): o escuro e o normal e a classe "claro" no <html> troca os valores
// a escolha fica guardada no localStorage, a parte do save
function aplicarTema(escuro) {
  document.documentElement.classList.toggle("claro", !escuro);
  botaoTema.textContent = escuro ? "modo claro" : "modo escuro";
  try { localStorage.setItem("clickerTema", escuro ? "escuro" : "claro"); } catch (erro) {}
}
botaoTema.onclick = () => aplicarTema(document.documentElement.classList.contains("claro")); // se esta claro, passa a escuro

let temaGuardado = null;
try { temaGuardado = localStorage.getItem("clickerTema"); } catch (erro) {}
aplicarTema(temaGuardado !== "claro"); // escuro por defeito

// painel que abre ao clicar no botao do perfil: nome, avatar (placeholder) e estatisticas
const painel = document.createElement("div");
painel.id = "painelPerfil";
painel.innerHTML = `
  <h3>Perfil</h3>
  <div class="perfil-linha">
    <div class="avatar-grande">?</div>
    <div class="perfil-form">
      <label>nome <input id="inputNome" maxlength="16"></label>
      <small>foto: escolhe um dos teus personagens</small>
      <button id="guardarPerfil">guardar</button>
    </div>
  </div>
  <div id="gradeAvatares"></div>
  <button id="semFoto">usar a inicial do nome</button>
  <h3>Estatísticas</h3>
  <ul id="listaStats"></ul>`;
document.body.appendChild(painel);

// 3725 -> "1h 02m 05s"
function formatarTempo(segundos) {
  const h = Math.floor(segundos / 3600);
  const m = Math.floor(segundos % 3600 / 60);
  const s = Math.floor(segundos % 60);
  return h + "h " + String(m).padStart(2, "0") + "m " + String(s).padStart(2, "0") + "s";
}

// preenche a lista de estatisticas e a inicial do avatar (chamado 1x por segundo)
function atualizarPainel() {
  const s = state.stats;
  const linhas = [
    ["cliques manuais", formatarNumero(s.cliques)],
    ["tempo jogado", formatarTempo(s.tempoJogado)],
    ["polys acumulados (total)", formatarNumero(s.totalPolys)],
    ["monos acumulados (total)", formatarNumero(s.totalMonos)],
    ["inimigos mortos", formatarNumero(s.inimigos)],
    ["bosses derrotados", formatarNumero(s.bossesTotais)],
    ["críticos", formatarNumero(s.criticos)],
    ["maior dano num ataque", formatarNumero(s.maiorDano)],
    ["rolls feitos", formatarNumero(s.rolls)],
    ["dias seguidos", s.diasSeguidos],
  ];
  porId("listaStats").innerHTML = linhas.map(([nome, valor]) => "<li><span>" + nome + "</span><b>" + valor + "</b></li>").join("");

  atualizarAvatar(); // foto (ou inicial) no botao e no painel
  if (painel.classList.contains("aberto")) desenharAvatares();
}

botaoPerfil.onclick = () => {
  painel.classList.toggle("aberto");
  porId("inputNome").value = state.perfil.nome; // so preenche ao abrir, para nao apagar o que se esta a escrever
  desenharAvatares(true);
  atualizarPainel();
};
porId("guardarPerfil").onclick = () => {
  state.perfil.nome = porId("inputNome").value.trim() || "Jogador";
  atualizarPainel();
  notificar("Perfil guardado", "nome: " + state.perfil.nome);
};

// tempo jogado (conta de segundo a segundo; o limite de 5 evita saltos se o computador adormecer)
let ultimoTick = Date.now();
setInterval(() => {
  const agora = Date.now();
  state.stats.tempoJogado += Math.min((agora - ultimoTick) / 1000, 5);
  ultimoTick = agora;
  atualizarPainel();
  atualizarIdle(); // a taxa passiva muda com a zona, o personagem equipado, etc.
}, 1000);

// ================= confirmacao do botao de reiniciar =================

// o main.js ja tem um listener com um confirm simples, por isso depois de tudo carregar
// troca-se o botao por uma copia (sem listeners) e abre-se uma caixa propria
const caixaReset = document.createElement("div");
caixaReset.id = "caixaReset";
caixaReset.innerHTML = `
  <div class="caixa">
    <b>Reiniciar o jogo?</b>
    <p>Isto apaga todo o progresso (polys, monos, personagens, conquistas, prestígio) e não dá para desfazer.</p>
    <div class="botoes"><button id="resetCancelar">cancelar</button><button id="resetConfirmar">apagar tudo</button></div>
  </div>`;
document.body.appendChild(caixaReset);

window.addEventListener("load", () => {
  const antigo = porId("btnReset");
  const novo = antigo.cloneNode(true);
  antigo.replaceWith(novo);
  novo.onclick = () => caixaReset.classList.add("aberta");
});
porId("resetCancelar").onclick = () => caixaReset.classList.remove("aberta");
porId("resetConfirmar").onclick = () => {
  aReiniciar = true; // flag do main.js: impede que o save ao fechar volte a gravar o progresso
  localStorage.removeItem("clickerSave2");
  location.reload();
};

// ================= foto de perfil (uma das imagens dos personagens que ja tens) =================

// o personagem escolhido para a foto (undefined se nao ha, ou se um save antigo tinha um numero em vez de um id)
const personagemAvatar = () => personagens.find(p => p.id === state.perfil.avatar && p.img);

// poe a foto (ou a inicial do nome) no botao e no painel. so mexe quando algo muda, senao a imagem piscava a cada segundo
let ultimaChaveAvatar = "";
function atualizarAvatar() {
  const personagem = personagemAvatar();
  const inicial = (state.perfil.nome || "?").charAt(0).toUpperCase();
  const chave = (personagem ? personagem.id : "") + "|" + inicial;
  if (chave === ultimaChaveAvatar) return;
  ultimaChaveAvatar = chave;

  const conteudo = personagem ? "<img src='" + personagem.img + "' alt=''>" : inicial;
  botaoPerfil.innerHTML = conteudo;
  painel.querySelector(".avatar-grande").innerHTML = conteudo;
}

// grade com os personagens desbloqueados que tem imagem, clicar num escolhe-o para a foto
// (so e redesenhada quando muda a lista ou a escolha, para nao perder o scroll nem os cliques)
let ultimaChaveGrade = "";
function desenharAvatares(forcar = false) {
  const disponiveis = personagens.filter(p => p.img && estaDesbloqueadoPers(p.id));
  const chave = disponiveis.map(p => p.id).join(",") + "|" + state.perfil.avatar;
  if (!forcar && chave === ultimaChaveGrade) return;
  ultimaChaveGrade = chave;

  const grade = porId("gradeAvatares");
  grade.innerHTML = "";
  if (!disponiveis.length) {
    grade.innerHTML = "<small style='grid-column: 1 / -1'>ainda não tens personagens com foto</small>";
    return;
  }
  disponiveis.forEach(personagem => {
    const botao = document.createElement("button");
    botao.className = "avatar-opcao" + (personagem.id === state.perfil.avatar ? " selecionado" : "");
    botao.title = personagem.nome;
    botao.innerHTML = "<img src='" + personagem.img + "' alt=''>";
    botao.onclick = () => {
      state.perfil.avatar = personagem.id;
      atualizarAvatar();
      desenharAvatares(true);
    };
    grade.appendChild(botao);
  });
}

porId("semFoto").onclick = () => {
  state.perfil.avatar = "";
  atualizarAvatar();
  desenharAvatares(true);
};

// ================= botoes de teste (apagar quando o jogo estiver pronto) =================
// ficam na barra de baixo da coluna da direita, numa linha propria

// "infinitos": enquanto estiver ligado, o saldo e reposto para um valor enorme (um Infinity a serio estragava as contas)
const testeInfinito = { polys: false, monos: false };

const caixaTestes = document.createElement("div");
caixaTestes.className = "testes";
const botaoPolysInf = document.createElement("button");
const botaoMonosInf = document.createElement("button");
const botaoTudo = document.createElement("button");
botaoTudo.textContent = "desbloquear todos";
caixaTestes.append("teste:", botaoPolysInf, botaoMonosInf, botaoTudo);
porId("barraBotoes").append(caixaTestes);

function textoTestes() {
  botaoPolysInf.textContent = "polys infinitos: " + (testeInfinito.polys ? "sim" : "não");
  botaoMonosInf.textContent = "monos infinitos: " + (testeInfinito.monos ? "sim" : "não");
  botaoPolysInf.classList.toggle("ativo", testeInfinito.polys);
  botaoMonosInf.classList.toggle("ativo", testeInfinito.monos);
}
botaoPolysInf.onclick = () => { testeInfinito.polys = !testeInfinito.polys; textoTestes(); };
botaoMonosInf.onclick = () => { testeInfinito.monos = !testeInfinito.monos; textoTestes(); };
textoTestes();

// repoe o saldo 10 vezes por segundo
setInterval(() => {
  if (testeInfinito.polys && state.dinheiro < 1e15) state.dinheiro = 1e15;
  if (testeInfinito.monos && state.premium < 1e12) state.premium = 1e12;
}, 100);

// desbloqueia todos os personagens e bangboos (e redesenha a lista se estiver aberta)
botaoTudo.onclick = () => {
  personagens.forEach(p => desbloquearPersonagem(p.id));
  bangboos.forEach(b => desbloquearBangboo(b.id));
  if (abaAtual === 1) desenharPers();
  else if (abaAtual === 2) desenharBangboos();
  notificar("Teste", "todos os personagens e bangboos desbloqueados");
};
