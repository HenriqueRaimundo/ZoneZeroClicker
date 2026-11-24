// balanco dos personagens: a curva de dano (os mais raros ficam para o fim do jogo) e os upgrades de treino
// carrega depois do dados.js e do fairies.js (usa a lista de personagens e a de upgrades)

// ================= curva de dano =================

// o dano por segundo (dano a dividir pela speed em segundos) sobe sempre de cima para baixo na lista,
// sempre na mesma proporcao: o 1o da lista da DPS_PRIMEIRO e o ultimo (o mais raro) da DPS_ULTIMO
// com isto os primeiros servem para o inicio e os secretos so valem a pena no fim do jogo
// o dano que esta escrito no dados.js passa a ser ignorado: e calculado aqui. a speed continua a ser a do dados.js
// para ajustar: mais DPS_ULTIMO = mais diferenca entre os primeiros e os ultimos
const DPS_PRIMEIRO = 1.5;
const DPS_ULTIMO = 15000000; // 15 milhoes

// 3 algarismos significativos (e uma casa decimal nos numeros pequenos), para ficar legivel
const arredondarDano = x => x < 10 ? Math.max(0.1, Math.round(x * 10) / 10) : Number(x.toPrecision(3));

personagens.forEach((personagem, i) => {
  const dps = DPS_PRIMEIRO * Math.pow(DPS_ULTIMO / DPS_PRIMEIRO, i / (personagens.length - 1));
  personagem.dano = arredondarDano(dps * personagem.speed / 1000);
});

// ================= upgrades de treino dos personagens =================

// dano e intervalo entre ataques de um personagem, ja com os upgrades de treino (e o bangboo, na velocidade)
// o dano e a velocidade de treino somam-se (cada nivel de +25% dano soma 0.25 a state.persDano)
const danoDoPersonagem = p => p.dano * (1 + state.persDano);
const intervaloDoPersonagem = p => p.speed / (1 + state.persVelocidade + (getBangboo()?.velocidade || 0)); // em ms

// "personagens: true" faz o upgrade so aparecer depois de teres o primeiro personagem (ver upgradeBloqueado)
// os de velocidade reiniciam o ataque automatico, porque o intervalo mudou
const upgradesTreino = [
  { id: "persDano1", personagens: true, nome: "Treino: combate",    desc: "+25% de dano dos personagens",              base: 1600,  cresc: 1.5,  efeito: e => e.persDano += 0.25 },
  { id: "persVel1",  personagens: true, nome: "Treino: reflexos",   desc: "+5% de velocidade de ataque",               base: 6000,  cresc: 1.65, max: 30, efeito: e => { e.persVelocidade += 0.05; idleDamageEnemies(); } },
  { id: "persDano2", personagens: true, nome: "Treino: técnica",    desc: "+100% de dano dos personagens",             base: 8e7,   cresc: 1.7,  efeito: e => e.persDano += 1 },
  { id: "persVel2",  personagens: true, nome: "Treino: instinto",   desc: "+10% de velocidade de ataque",              base: 2e9,   cresc: 1.8,  max: 20, efeito: e => { e.persVelocidade += 0.1; idleDamageEnemies(); } },
];
upgrades.push(...upgradesTreino);

// ================= precos =================
// calibrados com uma simulacao de um jogador eficiente (cliques + compra do upgrade mais barato + repetir bosses para ganhar monos):
//   Azur logo ao inicio, zona 2 e Ember a meia hora, zona 3 a ~5h, zona 4 a ~8h, Crimson a ~8h, zona 5 a ~10h, Umbra e zona 6 a ~15h
// um jogador normal demora bastante mais. se ficar curto ou longo demais, e so mexer nestes numeros

// preco de cada zona (as vidas e os multiplicadores continuam no dados.js)
const CUSTO_ZONAS = [0, 1e4, 3e6, 5e7, 2e10, 3e11];
zonas.forEach((zona, i) => { if (CUSTO_ZONAS[i] !== undefined) zona.custo = CUSTO_ZONAS[i]; });

// upgrades do dados.js: id -> [preco base, quanto o preco multiplica a cada nivel]
// (os das fairies e os de treino tem os precos nos proprios ficheiros)
const PRECOS_UPGRADES = {
  dano: [80, 1.45], multC: [480, 1.6], crit: [800, 1.7], tempo: [1000, 1.8], drop: [2400, 2.0], idle1: [40, 1.4], idleMult: [300, 1.7],
};
upgrades.forEach(upgrade => {
  const preco = PRECOS_UPGRADES[upgrade.id];
  if (preco) { upgrade.base = preco[0]; upgrade.cresc = preco[1]; }
});

// monos que custa cada roll do banner (o CUSTO_GAMBLE do dados.js ja nao e usado)
// mais caro que antes porque os monos vem depressa de repetir bosses
const CUSTO_ROLL = 50;
