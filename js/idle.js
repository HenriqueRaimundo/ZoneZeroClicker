// coluna da esquerda: taxa passiva, rendimento idle e fairy

// polys por segundo do ataque automatico do personagem equipado
// (e uma media: conta com a chance de critico, que da o dobro do dano)
function rendimentoAtaque() {
  const personagem = getPersonagem();
  if (!personagem || personagem.speed <= 0) return 0;

  const intervalo = personagem.speed / (1 + (getBangboo()?.velocidade || 0)) / 1000; // segundos entre ataques
  const chanceCritico = Math.min(1, state.crit + (getBangboo()?.crit || 0));
  const polysPorAtaque = personagem.dano * (1 + chanceCritico) * state.multClique
    * zonas[state.zonaAtual].multDinheiro * multPrestigio() * multTemporario();
  return polysPorAtaque / intervalo;
}

// total que o jogador ganha sozinho por segundo (idle da fairy + ataque automatico)
const taxaPassivaTotal = () => idlePorSegundo() * multTemporario() + rendimentoAtaque();

// atualiza o bloqueio, a taxa passiva e a lista do rendimento (chamado nas compras e 1x por segundo)
function atualizarIdle() {
  // tira ou poe o bloqueio por cima da fairy, conforme o idle esteja comprado ou nao
  porId("bloqueio").classList.toggle("livre", state.idleDesbloqueado);

  porId("taxaPassiva").textContent = "+" + formatarNumero(taxaPassivaTotal()) + " polys / seg";

  porId("listaIdle").innerHTML =
    "<li><span>fairy</span><span>" + formatarNumero(idlePorSegundo() * multTemporario()) + "/s</span></li>" +
    "<li><span>ataque automático</span><span>" + formatarNumero(rendimentoAtaque()) + "/s</span></li>";
}
