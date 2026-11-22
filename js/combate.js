// inimigos, cliques e boss

// ================= criar e desenhar inimigos =================

// vida do boss: igual a de um inimigo normal mas x5
const vidaBoss = () => Math.ceil(VIDA_BASE * (state.mortes + 1) * zonas[state.zonaAtual].multVida * 5);

// inimigo dourado: raro, tem pouco tempo e da muitos polys (nao aparece como boss nem como elite)
const DOURADO_CHANCE = 0.02; // 2% dos inimigos
const DOURADO_TEMPO = 8;     // segundos para o matar (se fugir nao ha penalizacao)
const DOURADO_MULT = 10;     // a recompensa e esta vezes a vida dele (um inimigo normal da 0.5x)

// cria o inimigo seguinte (normal, elite, dourado ou boss) e desenha-o
function novoInimigo(ehBoss = false) {
  const zona = zonas[state.zonaAtual];
  const ehElite = !ehBoss && Math.random() < 0.1; // 10% de chance de ser elite
  const ehDourado = !ehBoss && !ehElite && Math.random() < DOURADO_CHANCE;
  const tipo = ehBoss ? "boss" : ehElite ? "elite" : ehDourado ? "dourado" : "normal";

  // a vida sobe sempre: 10, 20, 30... (usa o numero de mortes), o elite tem o dobro
  const vida = ehBoss
    ? vidaBoss()
    : Math.ceil(VIDA_BASE * (state.mortes + 1) * zona.multVida * (ehElite ? 2 : 1));

  // o boss e o dourado tem timer (segundos para o matar), o bangboo pode dar tempo extra ao boss
  const tempoExtraBangboo = getBangboo()?.tempoBoss || 0;
  const timer = ehBoss ? state.tempoBoss + tempoExtraBangboo : ehDourado ? DOURADO_TEMPO : null;

  inimigo = { tipo, vidaMax: vida, vida, timer };
  porId("inimigo").className = tipo; // o css usa a classe para mudar a cor/tamanho
  desenharInimigo();
}

// atualiza a barra de vida e os textos do inimigo
function desenharInimigo() {
  porId("vida").style.width = (inimigo.vida / inimigo.vidaMax * 100) + "%";
  porId("textoVida").textContent = formatarNumero(inimigo.vida) + "/" + formatarNumero(inimigo.vidaMax);
  porId("infoInimigo").textContent = inimigo.tipo;
  if (inimigo.timer === null) porId("timerBoss").textContent = "";
}

// ================= dano, dinheiro e critico =================

// tira vida ao inimigo e devolve o dano que foi realmente causado
function aplicarDano(danoBase) {
  const danoTotal = danoBase * state.multClique * (1 + (getBangboo()?.dano || 0)) * multPrestigio();
  state.stats.maiorDano = Math.max(state.stats.maiorDano, danoTotal); // para as conquistas de dano
  inimigo.vida = Math.max(0, inimigo.vida - danoTotal);

  if (inimigo.vida <= 0) {
    matar();
  } else {
    desenharInimigo();
  }

  return danoTotal;
}

// cada ataque da dinheiro, e o dinheiro depende da zona onde estas
function darDinheiroPorAtaque(danoBase) {
  const zona = zonas[state.zonaAtual];
  ganharDinheiro(danoBase * state.multClique * zona.multDinheiro * multPrestigio());
}

// devolve o multiplicador de dano: 2 se foi critico, 1 se nao foi
// (para saber SE foi critico usa multiplicador > 1, porque 1 tambem conta como "verdadeiro")
function processarCritico() {
  const critico = Math.random() < (state.crit + (getBangboo()?.crit || 0)) ? 2 : 1;
  return critico;
}

// ================= matar inimigos =================

// chamado quando a vida chega a 0: recompensas, contadores das conquistas e inimigo novo
function matar() {
  const zona = zonas[state.zonaAtual];
  const retangulo = porId("inimigo").getBoundingClientRect();
  const centroX = retangulo.left + retangulo.width / 2;

  // dinheiro extra ao matar (o boss da o dobro dos outros e o dourado muito mais)
  const fatorTipo = { boss: 1, dourado: DOURADO_MULT }[inimigo.tipo] ?? 0.5;
  const recompensa = Math.floor(inimigo.vidaMax * fatorTipo * zona.multDinheiro * multPrestigio());
  ganharDinheiro(recompensa);
  flutuante("+" + formatarNumero(recompensa), centroX, retangulo.top, "#a60");

  // drop de premium: o boss da sempre, o elite tem 5x mais chance
  const dropPremium = state.dropPremium + (getBangboo()?.dropPremium || 0);
  const chanceDrop = inimigo.tipo === "boss" ? 1 : (inimigo.tipo === "elite" || inimigo.tipo === "dourado") ? dropPremium * 5 : dropPremium;

  if (Math.random() < chanceDrop) {
    const premiosGanhos = inimigo.tipo === "boss" ? 3 : 1;
    ganharPremium(premiosGanhos);
    flutuante("+" + premiosGanhos + " premium", centroX, retangulo.top - 20, "#06c");
    if (inimigo.tipo === "normal") {
      state.stats.premiumNormal = true; // para a conquista do drop num inimigo normal
    }
  }

  // matar o boss desbloqueia a proxima zona (falta pagar)
  if (inimigo.tipo === "boss" && !state.bossesDerrotados.includes(state.zonaAtual)) {
    state.bossesDerrotados.push(state.zonaAtual);
  }
  state.mortes++;

  // contadores para as conquistas (tem de ser antes do novoInimigo, que substitui o inimigo)
  const estatisticas = state.stats;
  estatisticas.inimigos++;
  if (inimigo.tipo === "elite") {
    estatisticas.elites++;
  }
  if (inimigo.tipo === "dourado") {
    estatisticas.dourados++;
  }
  estatisticas.maiorVida = Math.max(estatisticas.maiorVida, inimigo.vidaMax);

  if (inimigo.tipo === "boss") {
    estatisticas.bossesTotais++; // total de bosses derrotados (qualquer zona)
    estatisticas.seqBoss++;      // bosses seguidos sem falhar
    if (!inimigo.clicou && getPersonagem()) estatisticas.bossAuto = true; // matou sem nenhum clique
    estatisticas.melhorSeqBoss = Math.max(estatisticas.melhorSeqBoss, estatisticas.seqBoss);
    if (inimigo.timer < 5) {
      estatisticas.bossApertado = true; // matou com menos de 5s no timer
    }
  }

  novoInimigo();
  desenharZonas();
}

// ================= boss =================

// o boss custa uma parte do custo da proxima zona
function custoBoss() {
  const proximaZona = zonas[state.zonaAtual + 1];
  // na ultima zona nao ha proxima, usa o custo dela x10
  const custoReferencia = proximaZona ? proximaZona.custo : zonas[state.zonaAtual].custo * 10;
  return Math.floor(custoReferencia * CUSTO_BOSS);
}

// paga o custo e troca o inimigo atual por um boss
function lutarBoss() {
  if (inimigo.tipo === "boss" || state.dinheiro < custoBoss()) return;

  state.dinheiro -= custoBoss();
  novoInimigo(true);
  desenharZonas();
}

porId("btnBoss").addEventListener("click", lutarBoss);

// chamado pelo loop quando o timer do boss chega a 0
function falhouBoss() {
  // o dourado que foge nao tem penalizacao: desaparece e aparece o seguinte
  if (inimigo.tipo === "dourado") {
    novoInimigo();
    return;
  }

  const perda = Math.floor(state.dinheiro * PERDA_BOSS);
  state.dinheiro -= perda;
  
  const retangulo = porId("inimigo").getBoundingClientRect();
  flutuante("-" + formatarNumero(perda), retangulo.left + retangulo.width / 2, retangulo.top, "#c00");

  state.stats.bossesFalhados++;
  if (inimigo.vida / inimigo.vidaMax < 0.01) state.stats.bossPorPouco = true; // falhou com menos de 1% de vida (secreta)
  state.stats.seqBoss = 0; // falhar acaba a sequencia de bosses

  novoInimigo();
  desenharZonas();
}

// texto e estado do botao do boss
function atualizarBotaoBoss() {
  const aLutarComBoss = inimigo.tipo === "boss";
  porId("btnBoss").textContent = aLutarComBoss ? "a lutar com o boss..." : "lutar com o boss (" + formatarNumero(custoBoss()) + ")";
  porId("btnBoss").disabled = aLutarComBoss || state.dinheiro < custoBoss();
}

// ================= ataques do jogador =================

// clicar no inimigo: da dinheiro e dano
porId("inimigo").addEventListener("click", evento => {
  inimigo.clicou = true; // para a conquista do boss so com ataque automatico
  const multiplicadorCritico = processarCritico();
  const foiCritico = multiplicadorCritico > 1;
  const danoBase = state.danoClique * multiplicadorCritico * registarClique(); // registarClique (extras.js) da o combo

  darDinheiroPorAtaque(danoBase);
  const danoCausado = aplicarDano(danoBase); // so uma vez, senao o dano era aplicado a dobrar
  
  // numero do dano a subir junto ao rato (vermelho se for critico)
  flutuante(
  (foiCritico ? "crit " : "") + "-" + formatarNumero(danoCausado),
  evento.clientX + Math.random() * 40 - 20, 
  evento.clientY - 10, 
  foiCritico ? "#c00" : "#000"
  );

  // contadores para as conquistas
  const estatisticas = state.stats;
  estatisticas.cliques++;
  if (foiCritico) {
    estatisticas.criticos++;
    estatisticas.seqCrit++; // criticos seguidos
    estatisticas.melhorSeqCrit = Math.max(estatisticas.melhorSeqCrit, estatisticas.seqCrit);
  } else {
    estatisticas.seqCrit = 0; // um clique normal acaba a sequencia
  }
});

// o personagem atual ataca sozinho de X em X milissegundos (a speed dele, reduzida pelo bangboo)
let idIntervaloAtaque = null; // guarda o setInterval para o conseguirmos reiniciar

// (re)inicia o ataque automatico do personagem equipado
function idleDamageEnemies() {
  const personagem = getPersonagem();

  // sem personagem equipado (ou com speed invalida) nao ha ataque automatico
  if (!personagem || personagem.id === "default" || personagem.speed <= 0) return;

  // se ja havia um ataque automatico a correr (ex: trocar de personagem), para-o primeiro
  if (idIntervaloAtaque) {
    clearInterval(idIntervaloAtaque);
  }

  // posicao do inimigo, usada para mostrar o dano (fica guardada quando a funcao e chamada)
  const retangulo = document.getElementById("inimigo").getBoundingClientRect();
  // o bangboo pode acelerar os ataques (velocidade 0.10 = 10% mais rapido)
  const intervaloMs = intervaloDoPersonagem(personagem); // com os upgrades de treino e o bangboo (balanco.js)

  idIntervaloAtaque = setInterval(() => {
      const multiplicadorCritico = processarCritico();
      const foiCritico = multiplicadorCritico > 1;
      const danoBase = danoDoPersonagem(personagem) * multiplicadorCritico;

      darDinheiroPorAtaque(danoBase);
      const danoCausado = aplicarDano(danoBase);
      
      flutuante(
        (foiCritico ? "crit " : "") + "-" + formatarNumero(danoCausado),
        retangulo.left + (retangulo.width / 2),
        retangulo.top,
        foiCritico ? "#c00" : "#000"
      );
    }, intervaloMs
  );
}
