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
  { id: "persDano1", personagens: true, nome: "Treino: combate",    desc: "+25% de dano dos personagens",              base: 400,   cresc: 1.3,  efeito: e => e.persDano += 0.25 },
  { id: "persVel1",  personagens: true, nome: "Treino: reflexos",   desc: "+5% de velocidade de ataque",               base: 1500,  cresc: 1.45, max: 30, efeito: e => { e.persVelocidade += 0.05; idleDamageEnemies(); } },
  { id: "persDano2", personagens: true, nome: "Treino: técnica",    desc: "+100% de dano dos personagens",             base: 2e7,   cresc: 1.5,  efeito: e => e.persDano += 1 },
  { id: "persVel2",  personagens: true, nome: "Treino: instinto",   desc: "+10% de velocidade de ataque",              base: 5e8,   cresc: 1.6,  max: 20, efeito: e => { e.persVelocidade += 0.1; idleDamageEnemies(); } },
];
upgrades.push(...upgradesTreino);
