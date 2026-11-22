// coluna da esquerda: taxa passiva, rendimento idle e fairy

// segundos entre ataques automaticos do personagem (ja com a velocidade dos bangboos, igual ao idleDamageEnemies)
const intervaloAtaque = personagem => personagem.speed / (1 + (getBangboo()?.velocidade || 0)) / 1000;

// multiplicador medio do critico (um critico da o dobro, por isso com 10% de chance a media e 1.1)
const criticoMedio = () => 1 + Math.min(1, state.crit + (getBangboo()?.crit || 0));

// DANO por segundo do ataque automatico (e o que tira de vida ao inimigo)
// usa as mesmas contas que o aplicarDano (combate.js)
function danoAtaquePorSegundo() {
  const personagem = getPersonagem();
  if (!personagem || personagem.speed <= 0) return 0;

  const danoPorAtaque = personagem.dano * criticoMedio() * state.multClique
    * (1 + (getBangboo()?.dano || 0)) * multPrestigio();
  return danoPorAtaque / intervaloAtaque(personagem);
}

// POLYS por segundo do ataque automatico (usa as mesmas contas que o darDinheiroPorAtaque)
// atencao: nao e igual ao dano, porque os polys dependem da zona e o dano dos bangboos nao
function rendimentoAtaque() {
  const personagem = getPersonagem();
  if (!personagem || personagem.speed <= 0) return 0;

  const polysPorAtaque = personagem.dano * criticoMedio() * state.multClique
    * zonas[state.zonaAtual].multDinheiro * multPrestigio() * multTemporario();
  return polysPorAtaque / intervaloAtaque(personagem);
}

// total que o jogador ganha sozinho por segundo (idle da fairy + ataque automatico)
const taxaPassivaTotal = () => idlePorSegundo() * multTemporario() + rendimentoAtaque();

// atualiza o bloqueio, a taxa passiva e a lista do rendimento (chamado nas compras e 1x por segundo)
function atualizarIdle() {
  // tira ou poe o bloqueio por cima da fairy, conforme o idle esteja comprado ou nao
  porId("bloqueio").classList.toggle("livre", state.idleDesbloqueado);

  porId("taxaPassiva").textContent = "+" + formatarNumero(taxaPassivaTotal()) + " polys / seg";

  porId("listaIdle").innerHTML =
    "<li><span>fairy</span><span>" + formatarNumero(idlePorSegundo() * multTemporario()) + " polys/s</span></li>" +
    "<li><span>ataque automático (dano)</span><span>" + formatarNumero(danoAtaquePorSegundo()) + "/s</span></li>" +
    "<li><span>ataque automático (polys)</span><span>" + formatarNumero(rendimentoAtaque()) + "/s</span></li>";
}
