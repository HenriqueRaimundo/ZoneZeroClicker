// imagens: fotos dos personagens e icones das moedas
// os caminhos sao relativos ao index.html (a pasta Assets fica ao lado dele)

// ---------- personagens ----------
// id do personagem (dados.js) -> nome do ficheiro em Assets/Characters (sem o .webp)
// os que nao estao aqui (severian, draceane, lindvern, eldreda) ficam com o quadrado cinzento
const PASTA_PERSONAGENS = "Assets/Characters/";
const IMAGENS_PERSONAGENS = {
  nekomata: "nekomiyamana", billy: "billykid", ben: "benbigger", corin: "corinwickes", anton: "antonivanov",
  zhuyuan: "zhuyuan", caesar: "caesarking", lucy: "lucianademontefio", soldier11: "soldier11", grace: "gracehoward",
  piper: "piperwheel", seth: "sethlowell", anby: "anbydemara",
  yanagi: "tsukishiroyanagi", burnice: "burnicewhite", ellen: "ellenjoe", qingyi: "qingyi", manato: "komanomanato",
  koleda: "koledabelobog", rina: "alexandrinasebastiane", nicole: "nicoledemara", harumasa: "asabaharumasa",
  lycaon: "vonlycaon", pulchra: "pulchrafellini", soukaku: "soukaku", panyinhu: "panyinhu",
  promeia: "promeia", zhao: "zhao", roxy: "roxyifritapryce", evelyn: "evelynchevalier", vivian: "vivianbanshee",
  sigrid: "sigriddelazur", seed: "seed", aria: "aria", alice: "alicethymefield", yidhari: "yidharimurphy",
  soldier0anby: "soldier0anby", starlightbilly: "starlightbillykid", jane: "janedoe", banyue: "banyue",
  pyrois: "pyrois", cissia: "cissia", orphiemagus: "orphiemagnussonandmagus", jufufu: "jufufu", lighter: "lighter", hugo: "hugovlad",
  yixuan: "yixuan", yuzuha: "ukinamiyuzuha", sunna: "sunna", lucia: "luciaelowen", astra: "astrayao", dialyn: "dialyn",
  norma: "normahollowell", nangongyu: "nangongyu", velina: "velinaairgid", claret: "claretflint", trigger: "trigger",
  yeshunguang: "yeshunguang", phoenix: "phoenixreffaella", miyabi: "hoshimimiyabi", remielle: "remielledan",
};

// poe o caminho da imagem em cada personagem (o desenharIndex ja usa o campo "img")
personagens.forEach(personagem => {
  const ficheiro = IMAGENS_PERSONAGENS[personagem.id];
  if (ficheiro) personagem.img = PASTA_PERSONAGENS + ficheiro + ".webp";
});

// ---------- bangboos ----------
// id do bangboo (dados.js) -> nome do ficheiro em Assets/Bangboos (sem o .png)
const PASTA_BANGBOOS = "Assets/Bangboos/";
const IMAGENS_BANGBOOS = {
  devilboo: "Devilboo", boollseye: "Boollseye", cryboo: "Cryboo", sumoboo: "Sumoboo", bagboo: "Bagboo", luckyboo: "Luckyboo", overtimeboo: "Overtimeboo",
  knightboo: "Knightboo", booressure: "Booressure", electroboo: "Electroboo", avocaboo: "Avocaboo", paperboo: "Paperboo", exploreboo: "Exploreboo",
  penguinboo: "Penguinboo", magnetiboo: "Magnetiboo", excaliboo: "Excaliboo",
  rocketboo: "Rocketboo", bangvolver: "Bangvolver", baddieboo: "Baddieboo", brawlerboo: "Brawlerboo", bildnboolok: "BildN.Boolok", sprout: "Sprout", booltergeist: "Booltergeist",
  amillion: "Amillion", butler: "Butler", safety: "Safety", sharkboo: "Sharkboo", plugboo: "Plugboo", resonaboo: "Resonaboo", officercui: "OfficerCui",
  redmoccus: "RedMoccus", agentgulliver: "AgentGulliver", snap: "Snap", robin: "Robin", belion: "Belion", missesme: "MissEsme", mercury: "Mercury",
  birkblick: "Birkblick", biggestfan: "BiggestFan", ultrajake: "UltraJake", ariel: "Ariel",
};

// poe o caminho da imagem em cada bangboo (igual aos personagens, o desenharIndex ja usa o campo "img")
bangboos.forEach(bangboo => {
  const ficheiro = IMAGENS_BANGBOOS[bangboo.id];
  if (ficheiro) bangboo.img = PASTA_BANGBOOS + ficheiro + ".png";
});

// ---------- icones das moedas ----------
// a seguir a cada palavra "polys" ou "monos" que aparece no ecra e posta a imagem da moeda
// (funciona em qualquer texto, mesmo nos que o jogo reescreve a toda a hora, porque fica a observar a pagina)
const ICONES_MOEDAS = { polys: "Assets/poly.png", monos: "Assets/mono.png" };

function juntarIcones(raiz) {
  if (!raiz || raiz.nodeType !== 1) return;
  const passeio = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  const textos = [];
  while (passeio.nextNode()) textos.push(passeio.currentNode);

  textos.forEach(texto => {
    const pai = texto.parentElement;
    if (!pai || /^(SCRIPT|STYLE|TEXTAREA|INPUT)$/.test(pai.tagName)) return;
    if (texto.nextSibling && texto.nextSibling.classList && texto.nextSibling.classList.contains("moeda")) return; // ja tem icone
    const partes = texto.nodeValue.split(/\b(polys|monos)\b/); // as palavras ficam nas posicoes impares
    if (partes.length === 1) return;

    const fragmento = document.createDocumentFragment();
    partes.forEach((parte, i) => {
      fragmento.append(parte);
      if (i % 2 === 1) {
        const icone = document.createElement("img");
        icone.className = "moeda";
        icone.src = ICONES_MOEDAS[parte];
        icone.alt = "";
        icone.onerror = () => icone.remove(); // se a imagem nao existir, nao deixa o icone partido
        fragmento.append(icone);
      }
    });
    texto.replaceWith(fragmento);
  });
}

// observa a pagina: sempre que algo muda, poe os icones. desliga-se enquanto trabalha para nao reagir as proprias alteracoes
const opcoesObservador = { childList: true, subtree: true, characterData: true };
const observadorMoedas = new MutationObserver(mutacoes => {
  observadorMoedas.disconnect();
  mutacoes.forEach(m => {
    if (m.type === "characterData") juntarIcones(m.target.parentElement);
    m.addedNodes.forEach(no => juntarIcones(no.nodeType === 1 ? no : no.parentElement));
  });
  observadorMoedas.observe(document.body, opcoesObservador);
});
juntarIcones(document.body);
observadorMoedas.observe(document.body, opcoesObservador);
