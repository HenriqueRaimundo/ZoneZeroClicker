// desafios extra: efeitos sonoros, estrela dourada (evento aleatorio) e roleta (mini-jogo de sorte)
// carrega depois do extras.js e antes do main.js

// ================= efeitos sonoros (Web Audio) =================

let contextoAudio = null; // so e criado no primeiro som (os browsers exigem um clique antes)
const som = { volume: 0.5, mudo: false }; // as opcoes do som ficam guardadas a parte do save
try { Object.assign(som, JSON.parse(localStorage.getItem("clickerSom") || "{}")); } catch (erro) {}
const guardarSom = () => { try { localStorage.setItem("clickerSom", JSON.stringify(som)); } catch (erro) {} };

// toca uma nota curta: frequencia (Hz), duracao (s), atraso (s) e tipo de onda
function nota(frequencia, duracao, atraso = 0, onda = "square") {
  if (som.mudo || som.volume <= 0) return;
  contextoAudio = contextoAudio || new (window.AudioContext || window.webkitAudioContext)();
  if (contextoAudio.state === "suspended") contextoAudio.resume();

  const inicio = contextoAudio.currentTime + atraso;
  const oscilador = contextoAudio.createOscillator();
  const ganho = contextoAudio.createGain();
  oscilador.type = onda;
  oscilador.frequency.value = frequencia;
  ganho.gain.setValueAtTime(0.15 * som.volume, inicio);
  ganho.gain.exponentialRampToValueAtTime(0.0001, inicio + duracao); // desvanece para nao fazer "clique"
  oscilador.connect(ganho).connect(contextoAudio.destination);
  oscilador.start(inicio);
  oscilador.stop(inicio + duracao);
}

// os sons do jogo (so sao notas, nao ha ficheiros de audio)
const SONS = {
  clique:    () => nota(520, 0.05),
  compra:    () => { nota(440, 0.07); nota(660, 0.1, 0.06); },
  conquista: () => [523, 659, 784, 1047].forEach((f, i) => nota(f, 0.16, i * 0.1, "triangle")),
  gamble:    () => [330, 392, 494, 659].forEach((f, i) => nota(f, 0.12, i * 0.07, "triangle")),
  estrela:   () => [880, 1175, 1568].forEach((f, i) => nota(f, 0.12, i * 0.06, "sine")),
  roleta:    () => nota(300 + Math.random() * 300, 0.04, 0, "sawtooth"),
};
function tocarSom(nome) { try { SONS[nome](); } catch (erro) {} }

// clicar no inimigo
porId("inimigo").addEventListener("click", () => tocarSom("clique"));

// comprar (upgrades, max, gamble): ouve os cliques na loja ANTES do botao (fase de captura),
// assim o som toca mesmo que o botao seja redesenhado logo a seguir. botoes desativados nao disparam cliques
porId("loja").addEventListener("click", evento => {
  if (evento.target.closest(".cartao-comprar, .cartao-max, .gamble")) tocarSom("compra");
}, true);

// notificacoes: as de conquista e de gamble tem o seu proprio som
const notificarBase = window.notificar;
window.notificar = (titulo, texto) => {
  notificarBase(titulo, texto);
  if (/^Conquista/.test(titulo)) tocarSom("conquista");
  else if (/^(Novo|Repetido)/.test(titulo)) tocarSom("gamble");
};

// controlos visuais: botao de silenciar e volume (na barra de baixo da coluna da direita)
const botaoMudo = document.createElement("button");
const sliderVolume = document.createElement("input");
sliderVolume.type = "range";
sliderVolume.min = 0;
sliderVolume.max = 100;
sliderVolume.title = "volume";
sliderVolume.className = "volume";

function atualizarControlosSom() {
  botaoMudo.textContent = som.mudo ? "som: desligado" : "som: ligado";
  sliderVolume.value = Math.round(som.volume * 100);
}
botaoMudo.onclick = () => { som.mudo = !som.mudo; guardarSom(); atualizarControlosSom(); tocarSom("compra"); };
sliderVolume.oninput = () => { som.volume = sliderVolume.value / 100; som.mudo = false; guardarSom(); atualizarControlosSom(); tocarSom("clique"); };
atualizarControlosSom();
porId("barraBotoes").append(botaoMudo, sliderVolume);

// ================= estrela dourada (evento aleatorio) =================

const ESTRELA_ESPERA = [40, 90]; // segundos ate aparecer (minimo e maximo)
const ESTRELA_DURACAO = 10;      // segundos que fica no ecra
const FRENESIM_MULT = 5;         // premio: polys x5...
const FRENESIM_TEMPO = 20;       // ...durante 20 segundos
let frenesimAte = 0;             // instante (ms) em que o frenesim acaba

// multiplicador temporario aplicado aos polys ganhos (1 se nao houver frenesim)
const multTemporario = () => Date.now() < frenesimAte ? FRENESIM_MULT : 1;

// escolhe e entrega o premio da estrela
function premioEstrela() {
  const sorte = Math.random();
  if (sorte < 0.5) { // 50%: frenesim
    frenesimAte = Date.now() + FRENESIM_TEMPO * 1000;
    notificar("Estrela dourada", "frenesim: polys x" + FRENESIM_MULT + " durante " + FRENESIM_TEMPO + "s");
  } else if (sorte < 0.9) { // 40%: uma boa quantia de polys (2 minutos de rendimento ou 100 cliques, o que for mais)
    const porClique = state.danoClique * state.multClique * zonas[state.zonaAtual].multDinheiro * multPrestigio();
    const bonus = Math.floor(Math.max(100, taxaPassivaTotal() * 120, porClique * 100));
    ganharDinheiro(bonus, true);
    notificar("Estrela dourada", "+" + formatarNumero(bonus) + " polys");
  } else { // 10%: monos
    ganharPremium(3);
    notificar("Estrela dourada", "+3 premium");
  }
}

// faz aparecer a estrela numa posicao aleatoria; some sozinha ao fim de alguns segundos
function aparecerEstrela() {
  const estrela = document.createElement("button");
  estrela.id = "estrelaDourada";
  estrela.textContent = "★";
  estrela.style.left = (20 + Math.random() * (innerWidth - 100)) + "px";
  estrela.style.top = (70 + Math.random() * (innerHeight - 170)) + "px";
  document.body.appendChild(estrela);

  const sumir = setTimeout(() => estrela.remove(), ESTRELA_DURACAO * 1000);
  estrela.onclick = () => {
    clearTimeout(sumir);
    estrela.remove();
    state.stats.estrelas++;
    tocarSom("estrela");
    premioEstrela();
  };
  agendarEstrela();
}

// marca a proxima aparicao
function agendarEstrela() {
  const [minimo, maximo] = ESTRELA_ESPERA;
  setTimeout(aparecerEstrela, (minimo + Math.random() * (maximo - minimo)) * 1000);
}
setTimeout(aparecerEstrela, (20 + Math.random() * 20) * 1000); // a primeira aparece mais cedo

// mostra o frenesim ativo por baixo da taxa passiva
setInterval(() => {
  const restante = Math.ceil((frenesimAte - Date.now()) / 1000);
  porId("buffAtivo").textContent = restante > 0 ? "frenesim x" + FRENESIM_MULT + ": " + restante + "s" : "";
}, 250);

// ================= roleta (mini-jogo de sorte) =================

// [multiplicador, chance %]: perde-se a aposta 60% das vezes, mas as vezes multiplica bastante
// (o valor esperado e cerca de 1.04, ou seja, quase "justo")
const ROLETA_PREMIOS = [[0, 60], [1.5, 20], [2, 12], [5, 6], [10, 2]];
const ROLETA_APOSTAS = [0.1, 0.25, 0.5]; // fracao dos polys que se arrisca
const ROLETA_ESPERA = 45;                // segundos entre giros
let roletaAposta = 0.1;
let roletaAGirar = false;

const painelRoleta = porId("roleta");
painelRoleta.innerHTML = `
  <h4>roleta da sorte</h4>
  <div class="roleta-apostas" id="roletaApostas"></div>
  <button id="girarRoleta">girar</button>
  <div id="resultadoRoleta">escolhe quanto apostar</div>`;

// botoes de aposta (10% / 25% / 50% dos polys)
ROLETA_APOSTAS.forEach(fracao => {
  const botao = document.createElement("button");
  botao.textContent = Math.round(fracao * 100) + "%";
  botao.dataset.fracao = fracao;
  botao.onclick = () => { roletaAposta = fracao; atualizarRoleta(); };
  porId("roletaApostas").appendChild(botao);
});

// sorteia o multiplicador pela tabela de chances
function sortearRoleta() {
  let r = Math.random() * 100;
  for (const [multiplicador, chance] of ROLETA_PREMIOS) {
    r -= chance;
    if (r < 0) return multiplicador;
  }
  return 0;
}

function girarRoleta() {
  const espera = state.roletaProxima - Date.now();
  const aposta = Math.floor(state.dinheiro * roletaAposta);
  if (roletaAGirar || espera > 0) return;
  if (aposta < 1) { notificar("Roleta", "ainda não tens polys para apostar"); return; }

  roletaAGirar = true;
  state.dinheiro -= aposta;
  state.roletaProxima = Date.now() + ROLETA_ESPERA * 1000;
  const multiplicador = sortearRoleta();

  // animacao simples: mostra multiplicadores ao acaso durante um segundo e meio e depois o verdadeiro
  const ecra = porId("resultadoRoleta");
  const animacao = setInterval(() => {
    ecra.textContent = "x" + ROLETA_PREMIOS[Math.floor(Math.random() * ROLETA_PREMIOS.length)][0];
    tocarSom("roleta");
  }, 90);

  setTimeout(() => {
    clearInterval(animacao);
    roletaAGirar = false;
    if (multiplicador > 0) {
      const ganho = Math.floor(aposta * multiplicador);
      state.dinheiro += ganho; // o premio nao leva o frenesim (so conta como ganho o que passa da aposta)
      state.stats.totalPolys += Math.max(0, ganho - aposta);
      state.polysRun += Math.max(0, ganho - aposta);
      ecra.textContent = "x" + multiplicador + "! apostaste " + formatarNumero(aposta) + " e recebeste " + formatarNumero(ganho);
      if (multiplicador >= 2) tocarSom("estrela");
    } else {
      ecra.textContent = "x0... perdeste " + formatarNumero(aposta);
    }
  }, 1500);
}
porId("girarRoleta").onclick = girarRoleta;

// destaca a aposta escolhida e mostra a espera (chamado 4x por segundo)
function atualizarRoleta() {
  porId("roletaApostas").querySelectorAll("button").forEach(b => {
    b.className = Number(b.dataset.fracao) === roletaAposta ? "ativo" : "";
  });
  const espera = Math.ceil((state.roletaProxima - Date.now()) / 1000);
  const botao = porId("girarRoleta");
  botao.disabled = roletaAGirar || espera > 0;
  botao.textContent = roletaAGirar ? "a girar..." : espera > 0 ? "girar (" + espera + "s)" : "girar";
}
setInterval(atualizarRoleta, 250);
atualizarRoleta();
