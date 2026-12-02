const pedidos = [
  { cliente: "Bia", valor: 120, status: "pago" },
  { cliente: "", valor: 80, status: "pago" },
  { cliente: "Caio", valor: -50, status: "pago" },
  { cliente: "Duda", valor: 200, status: "pendente" },
  { cliente: "Eva", valor: 60.5, status: "pago" },
];

function pedidoValido(pedido) {
  return (
    pedido.cliente.trim() !== "" &&
    typeof pedido.valor === "number" &&
    pedido.valor > 0
  );
}

const pedidosValidos = pedidos.filter(pedidoValido);
const pedidosPagos = pedidosValidos.filter((pedido) => pedido.status === "pago");
const totalFaturado = pedidosPagos.reduce(
  (acumulador, pedido) => acumulador + pedido.valor,
  0
);

pedidosPagos.forEach((pedido) => {
  console.log(`${pedido.cliente} — R$ ${pedido.valor.toFixed(2)}`);
});

console.log("Total faturado:", totalFaturado.toFixed(2));

function tempoLimite(ms) {
  if (typeof AbortSignal !== "undefined" && AbortSignal.timeout) {
    return AbortSignal.timeout(ms);
  }
  const controle = new AbortController();
  setTimeout(() => controle.abort(), ms);
  return controle.signal;
}

function elemento(tag, texto, classe) {
  const el = document.createElement(tag);
  if (texto !== undefined) el.textContent = texto;
  if (classe) el.className = classe;
  return el;
}

const historicoCeps = [];
let buscaCepAtual = 0;

function renderizarCampos(campos) {
  const resultadoCep = document.querySelector("#resultado-cep");
  resultadoCep.replaceChildren();

  campos.forEach(([rotulo, valor]) => {
    resultadoCep.append(elemento("dt", rotulo), elemento("dd", valor || "-"));
  });
}

function renderizarHistoricoCep() {
  const historicoLista = document.querySelector("#historico-cep");
  historicoLista.replaceChildren();

  historicoCeps.forEach((item) => {
    historicoLista.append(elemento("li", `${item.cep} — ${item.cidade}/${item.uf}`));
  });
}

function formatarCep(cep) {
  return cep.length > 5 ? `${cep.slice(0, 5)}-${cep.slice(5, 8)}` : cep;
}

async function buscarCep(cep) {
  const statusCep = document.querySelector("#status-cep");
  const botaoCep = document.querySelector("#botao-cep");
  const idBusca = ++buscaCepAtual;

  statusCep.textContent = "Buscando...";
  statusCep.classList.remove("erro");
  botaoCep.disabled = true;

  try {
    const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`, {
      signal: tempoLimite(5000),
    });

    if (!resposta.ok) {
      throw new Error("Erro na requisição");
    }

    const dados = await resposta.json();

    if (idBusca !== buscaCepAtual) return;

    if (dados.erro) {
      statusCep.textContent = "CEP não encontrado.";
      statusCep.classList.add("erro");
      renderizarCampos(CAMPOS_VAZIOS);
      return;
    }

    statusCep.textContent = "";

    renderizarCampos([
      ["Rua", dados.logradouro],
      ["Bairro", dados.bairro],
      ["Cidade", dados.localidade],
      ["Estado", dados.estado ? `${dados.estado} (${dados.uf})` : dados.uf],
      ["Região", dados.regiao],
      ["DDD", dados.ddd],
    ]);

    historicoCeps.push({ cep: formatarCep(cep), cidade: dados.localidade, uf: dados.uf });
    renderizarHistoricoCep();
  } catch (erro) {
    if (idBusca !== buscaCepAtual) return;
    statusCep.textContent = "Falha na conexão. Tente novamente.";
    statusCep.classList.add("erro");
  } finally {
    if (idBusca === buscaCepAtual) botaoCep.disabled = false;
  }
}

const CAMPOS_VAZIOS = [["Rua"], ["Bairro"], ["Cidade"], ["Estado"]];

const formularioCep = document.querySelector("#formulario-cep");
const inputCep = document.querySelector("#input-cep");

inputCep.addEventListener("input", () => {
  inputCep.value = formatarCep(inputCep.value.replace(/\D/g, ""));
});

formularioCep.addEventListener("submit", (evento) => {
  evento.preventDefault();

  const statusCep = document.querySelector("#status-cep");
  const cep = inputCep.value.replace(/\D/g, "");

  if (!/^\d{8}$/.test(cep)) {
    statusCep.textContent = "CEP inválido. Digite 8 números.";
    statusCep.classList.add("erro");
    return;
  }

  inputCep.blur();
  buscarCep(cep);
});

renderizarCampos(CAMPOS_VAZIOS);

const CORES_TIPOS = {
  normal: "#A8A77A",
  fire: "#EE8130",
  water: "#6390F0",
  electric: "#F7D02C",
  grass: "#7AC74C",
  ice: "#96D9D6",
  fighting: "#C22E28",
  poison: "#A33EA1",
  ground: "#E2BF65",
  flying: "#A98FF3",
  psychic: "#F95587",
  bug: "#A6B91A",
  rock: "#B6A136",
  ghost: "#735797",
  dragon: "#6F35FC",
  dark: "#705746",
  steel: "#B7B7CE",
  fairy: "#D685AD",
};

const NOMES_STATS = {
  hp: "HP",
  attack: "ATK",
  defense: "DEF",
  "special-attack": "S.ATK",
  "special-defense": "S.DEF",
  speed: "SPD",
};

const TOTAL_POKEMON = 1025;
let buscaPokemonAtual = 0;
let audioAtual = null;

function navegarPara(id) {
  inputPokemon.value = String(id);
  buscarPokemon(String(id));
}

function semHifen(texto) {
  return texto.replace(/-/g, " ");
}

function criarColuna(titulo, itens, classe) {
  const coluna = elemento("div", undefined, `coluna ${classe}`);
  const lista = elemento("ul");
  itens.forEach((item) => lista.append(elemento("li", item)));
  coluna.append(elemento("h4", titulo), lista);
  return coluna;
}

function criarInfo(rotulo, valor) {
  const item = elemento("div");
  item.append(elemento("dt", rotulo), elemento("dd", String(valor)));
  return item;
}

function renderizarPokemon(dados, especie) {
  const resultado = document.querySelector("#resultado-pokemon");
  resultado.replaceChildren();

  const cabecalho = elemento("div", undefined, "poke-cabecalho");
  const titulo = elemento("div");
  titulo.append(elemento("h3", dados ? semHifen(dados.name) : "???"));

  if (dados) {
    titulo.prepend(elemento("span", `Nº ${String(dados.id).padStart(4, "0")}`, "poke-numero"));

    const anterior = elemento("button", "◀", "nav");
    anterior.type = "button";
    anterior.title = "Pokémon anterior";
    anterior.dataset.limite = String(dados.id <= 1);
    anterior.disabled = dados.id <= 1;
    anterior.addEventListener("click", () => navegarPara(dados.id - 1));

    const proximo = elemento("button", "▶", "nav");
    proximo.type = "button";
    proximo.title = "Próximo Pokémon";
    proximo.dataset.limite = String(dados.id >= TOTAL_POKEMON);
    proximo.disabled = dados.id >= TOTAL_POKEMON;
    proximo.addEventListener("click", () => navegarPara(dados.id + 1));

    cabecalho.append(anterior, titulo, proximo);
  } else {
    cabecalho.append(titulo);
  }

  const stats = dados
    ? dados.stats.map((s) => `${NOMES_STATS[s.stat.name] || s.stat.name}:${String(s.base_stat).padStart(3, "0")}`)
    : Object.values(NOMES_STATS).map((nome) => `${nome}:000`);

  const golpes = dados && dados.moves.length
    ? dados.moves.slice(0, 5).map((m) => semHifen(m.move.name))
    : ["-"];

  const circulo = elemento("div", undefined, "circulo");
  const sprite = dados && (dados.sprites.front_default || dados.sprites.other?.["official-artwork"]?.front_default);
  if (sprite) {
    const imagem = elemento("img");
    imagem.src = sprite;
    imagem.alt = dados.name;
    imagem.addEventListener("error", () => imagem.remove());
    circulo.append(imagem);
  }

  const tipos = elemento("div", undefined, "tipos");
  if (dados) {
    dados.types.forEach((tipoInfo) => {
      const nomeTipo = tipoInfo.type.name;
      const badge = elemento("span", nomeTipo, "tipo-badge");
      badge.style.backgroundColor = CORES_TIPOS[nomeTipo] || "#777777";
      tipos.append(badge);
    });
  }

  const botaoOuvir = elemento("button", "Ouvir", "botao-ouvir");
  botaoOuvir.type = "button";
  const grito = dados && (dados.cries?.latest || dados.cries?.legacy);
  botaoOuvir.disabled = !grito;
  botaoOuvir.addEventListener("click", () => {
    if (audioAtual) audioAtual.pause();
    audioAtual = new Audio(grito);
    audioAtual.volume = 0.4;
    const tocando = audioAtual.play();
    if (tocando) tocando.catch(() => {});
  });

  const centro = elemento("div", undefined, "centro");
  centro.append(circulo, tipos, botaoOuvir);

  const corpo = elemento("div", undefined, "poke-corpo");
  corpo.append(
    criarColuna("Status:", stats, "coluna-status"),
    centro,
    criarColuna("Golpes:", golpes, "coluna-golpes")
  );

  resultado.append(cabecalho, corpo);

  if (!dados) return;

  const extra = elemento("div", undefined, "poke-extra");
  const infos = elemento("dl", undefined, "info-grade");
  const habilidade = dados.abilities.find((h) => !h.is_hidden) || dados.abilities[0];
  infos.append(
    criarInfo("Altura", `${(dados.height / 10).toFixed(1)} m`),
    criarInfo("Peso", `${(dados.weight / 10).toFixed(1)} kg`),
    criarInfo("Habilidade", habilidade ? semHifen(habilidade.ability.name) : "-")
  );
  extra.append(infos);

  const entrada = especie?.flavor_text_entries?.find((f) => f.language.name === "en");
  if (entrada) {
    extra.append(elemento("p", entrada.flavor_text.replace(/[\n\f­]/g, " "), "descricao"));
  }

  resultado.append(extra);
}

async function buscarPokemon(nome) {
  const statusPokemon = document.querySelector("#status-pokemon");
  const botaoPokemon = document.querySelector("#botao-pokemon");
  const idBusca = ++buscaPokemonAtual;
  const ativa = () => idBusca === buscaPokemonAtual;

  statusPokemon.textContent = "Buscando...";
  statusPokemon.classList.remove("erro");
  botaoPokemon.disabled = true;
  document.querySelectorAll("#resultado-pokemon .nav").forEach((b) => (b.disabled = true));

  try {
    const resposta = await fetch(`https://pokeapi.co/api/v2/pokemon/${encodeURIComponent(nome)}`, {
      signal: tempoLimite(8000),
    });

    if (!ativa()) return;

    if (resposta.status === 404) {
      statusPokemon.textContent = "Pokémon não encontrado.";
      statusPokemon.classList.add("erro");
      return;
    }

    if (!resposta.ok) {
      throw new Error("Erro na requisição");
    }

    const dados = await resposta.json();

    let especie = null;
    try {
      const respostaEspecie = await fetch(dados.species.url, { signal: tempoLimite(8000) });
      if (respostaEspecie.ok) especie = await respostaEspecie.json();
    } catch (erro) {
      especie = null;
    }

    if (!ativa()) return;

    statusPokemon.textContent = "";
    renderizarPokemon(dados, especie);
  } catch (erro) {
    if (!ativa()) return;
    statusPokemon.textContent = "Falha na conexão. Tente novamente.";
    statusPokemon.classList.add("erro");
  } finally {
    if (ativa()) {
      botaoPokemon.disabled = false;
      document.querySelectorAll("#resultado-pokemon .nav").forEach((b) => {
        b.disabled = b.dataset.limite === "true";
      });
    }
  }
}

const formularioPokemon = document.querySelector("#formulario-pokemon");
const inputPokemon = document.querySelector("#input-pokemon");

formularioPokemon.addEventListener("submit", (evento) => {
  evento.preventDefault();

  const statusPokemon = document.querySelector("#status-pokemon");
  const nome = inputPokemon.value.trim().toLowerCase();

  if (nome === "") {
    statusPokemon.textContent = "Digite um nome ou número.";
    statusPokemon.classList.add("erro");
    return;
  }

  inputPokemon.blur();
  buscarPokemon(nome);
});

renderizarPokemon(null, null);
