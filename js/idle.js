// coluna da esquerda: taxa passiva, rendimento idle e fairy

// segundos entre ataques automaticos do personagem (ja com a velocidade dos bangboos, igual ao idleDamageEnemies)
const intervaloAtaque = personagem => intervaloDoPersonagem(personagem) / 1000; // (balanco.js: inclui treino e bangboo)

// multiplicador medio do critico (um critico da o dobro, por isso com 10% de chance a media e 1.1)
const criticoMedio = () => 1 + Math.min(1, state.crit + (getBangboo()?.crit || 0));

// DANO por segundo do ataque automatico (e o que tira de vida ao inimigo)
// usa as mesmas contas que o aplicarDano (combate.js)
function danoAtaquePorSegundo() {
  const personagem = getPersonagem();
  if (!personagem || personagem.speed <= 0) return 0;

  const danoPorAtaque = danoDoPersonagem(personagem) * criticoMedio() * state.multClique
    * (1 + (getBangboo()?.dano || 0)) * multPrestigio();
  return danoPorAtaque / intervaloAtaque(personagem);
}

// POLYS por segundo do ataque automatico (usa as mesmas contas que o darDinheiroPorAtaque)
// atencao: nao e igual ao dano, porque os polys dependem da zona e o dano dos bangboos nao
function rendimentoAtaque() {
  const personagem = getPersonagem();
  if (!personagem || personagem.speed <= 0) return 0;

  const polysPorAtaque = danoDoPersonagem(personagem) * criticoMedio() * state.multClique
    * zonas[state.zonaAtual].multDinheiro * multPrestigio() * multTemporario();
  return polysPorAtaque / intervaloAtaque(personagem);
}

// total que o jogador ganha sozinho por segundo (idle da fairy + ataque automatico)
const taxaPassivaTotal = () => idlePorSegundo() * multTemporario() + rendimentoAtaque();

// atualiza o bloqueio, o tema, a taxa passiva e a lista do rendimento (chamado nas compras e 1x por segundo)
function atualizarIdle() {
  // tira ou poe o bloqueio por cima da fairy, conforme a Azur (a primeira) esteja comprada ou nao
  porId("bloqueio").classList.toggle("livre", state.idleDesbloqueado);
  aplicarTemaFairy();        // as cores do jogo seguem a fairy escolhida (fairies.js)
  atualizarFairyBotoes();

  porId("taxaPassiva").textContent = "+" + formatarNumero(taxaPassivaTotal()) + " polys / seg";

  // uma linha por fairy comprada (com o nome dela); se ainda nao ha nenhuma mostra a Azur a zero
  const compradas = FAIRIES.filter(f => fairyComprada(f.id));
  const bonus = multPrestigio() * multTemporario();
  let linhas = (compradas.length ? compradas : [FAIRIES[0]]).map(f =>
    "<li><span>" + f.nome + "</span><span>" + formatarNumero(producaoFairy(f.id) * bonus) + " polys/s</span></li>").join("");

  // com mais de uma fairy, uma linha a somar o rendimento de todas
  if (compradas.length > 1) {
    linhas += "<li class='total'><span>total das fairies</span><span>" + formatarNumero(idlePorSegundo() * multTemporario()) + " polys/s</span></li>";
  }

  porId("listaIdle").innerHTML = linhas +
    "<li><span>ataque automático (dano)</span><span>" + formatarNumero(danoAtaquePorSegundo()) + "/s</span></li>" +
    "<li><span>ataque automático (polys)</span><span>" + formatarNumero(rendimentoAtaque()) + "/s</span></li>";
}
