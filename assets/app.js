"use strict";

const $ = (s) => document.querySelector(s);
const moeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL"
});

const texto = (v, padrao = "-") =>
  (v === null || v === undefined || v === "")
    ? padrao
    : String(v);

const seguro = (v) =>
  texto(v).replace(
    /[&<>'"]/g,
    c => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "'": "&#39;",
      '"': "&quot;"
    })[c]
  );

const valor = (v) =>
  Number.isFinite(Number(v)) ? Number(v) : 0;

const pago = (item) =>
  String(item.status || "").toLowerCase() === "pago";

const totalPago = (lista = []) =>
  lista
    .filter(pago)
    .reduce((s, i) => s + valor(i.valor), 0);

const totalAluguelLiquidoPago = (lista = []) =>
  lista
    .filter(pago)
    .reduce(
      (s, i) =>
        s + valor(i.valor) - valor(i.irFonte),
      0
    );

const classeStatus = (s) =>
  String(s || "pendente")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "-");

function renderTabela(
  alvo,
  titulo,
  lista,
  rotulo = "Mês / parcela",
  mostrarIR = false
) {
  const itens = Array.isArray(lista) ? lista : [];
  const totalDaTabela = mostrarIR
    ? totalAluguelLiquidoPago(itens)
    : totalPago(itens);

  const linhas = itens.length
    ? itens.map(i => {
        const colunaIR = mostrarIR
          ? `<td class="valor">${moeda.format(
              valor(i.irFonte)
            )}</td>`
          : "";

        return `<tr><td>${seguro(
          i.referencia
        )}</td><td class="valor">${moeda.format(
          valor(i.valor)
        )}</td>${colunaIR}<td>${seguro(
          i.vencimento
        )}</td><td>${seguro(
          i.dataPagamento
        )}</td><td><span class="status ${classeStatus(
          i.status
        )}">${seguro(
          i.status,
          "Pendente"
        )}</span></td></tr>`;
      }).join("")
    : `<tr><td colspan="${mostrarIR ? 6 : 5}">Nenhum lançamento cadastrado.</td></tr>`;

  const cabecalhoIR = mostrarIR
    ? '<th class="valor">IR na Fonte</th>'
    : "";

  alvo.innerHTML = `<div class="secao-cabecalho"><div><p class="eyebrow">Demonstrativo anual</p><h2>${seguro(
    titulo
  )}</h2></div><p>${
    mostrarIR ? "Total líquido pago" : "Total pago"
  }: <strong>${moeda.format(
    totalDaTabela
  )}</strong></p></div><div class="tabela-scroll"><table><thead><tr><th>${seguro(
    rotulo
  )}</th><th class="valor">Valor</th>${cabecalhoIR}<th>Vencimento</th><th>Pagamento</th><th>Situação</th></tr></thead><tbody>${linhas}</tbody></table></div>`;
}

function base64ParaBytes(base64) {
  const binario = atob(base64);
  return Uint8Array.from(
    binario,
    caractere => caractere.charCodeAt(0)
  );
}

async function derivarChave(senha, salt, iteracoes) {
  const material = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(senha),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt,
      iterations: iteracoes,
      hash: "SHA-256"
    },
    material,
    {name: "AES-GCM", length: 256},
    false,
    ["decrypt"]
  );
}

async function descriptografarJSON(pacote, senha) {
  if (
    !pacote || pacote.versao !== 1 ||
    pacote.algoritmo !== "AES-GCM" ||
    pacote.derivacao !== "PBKDF2-SHA-256" ||
    !pacote.salt || !pacote.iv || !pacote.conteudo
  ) {
    throw new Error("Arquivo criptografado inválido");
  }
  const salt = base64ParaBytes(pacote.salt);
  const iv = base64ParaBytes(pacote.iv);
  const chave = await derivarChave(
    senha,
    salt,
    Number(pacote.iteracoes)
  );
  const aberto = await crypto.subtle.decrypt(
    {name: "AES-GCM", iv},
    chave,
    base64ParaBytes(pacote.conteudo)
  );
  return JSON.parse(new TextDecoder().decode(aberto));
}

async function pedirSenhaEDescriptografar(pacote) {
  if (!window.crypto || !window.crypto.subtle) {
    throw new Error("Criptografia indisponível neste navegador");
  }
  const senha = window.prompt(
    "Digite a senha deste inquilino para acessar o portal:"
  );
  if (senha === null) throw new Error("Acesso cancelado");
  if (!senha) throw new Error("A senha não pode ficar vazia");
  try {
    return await descriptografarJSON(pacote, senha);
  }
  catch (erro) {
    throw new Error("Senha incorreta ou arquivo inválido");
  }
}

async function iniciar() {
  const estado = $("#estado");
  const id = new URLSearchParams(location.search).get("id");

  if (!id || !/^[a-zA-Z0-9_-]+$/.test(id)) {
    estado.classList.add("erro");
    estado.innerHTML =
      "Link incompleto. Use o endereço individual fornecido pelo responsável, contendo <strong>?id=identificador</strong>.";
    return;
  }

  const senha = window.prompt(
    "Digite a senha deste inquilino para acessar o portal:"
  );

  if (senha === null) {
    estado.classList.add("erro");
    estado.textContent =
      "Acesso cancelado. Recarregue a página para tentar novamente.";
    return;
  }

  if (!senha) {
    estado.classList.add("erro");
    estado.textContent =
      "A senha não pode ficar vazia. Recarregue a página para tentar novamente.";
    return;
  }

  try {
    const caminho =
      `dados/${encodeURIComponent(id)}.enc.json`;
    const resposta = await fetch(
      caminho,
      {cache: "no-store"}
    );

    if (!resposta.ok) {
      throw new Error(
        `Arquivo não localizado: ${caminho} (HTTP ${resposta.status})`
      );
    }

    const pacote = await resposta.json();
    let d;
    try {
      d = await descriptografarJSON(pacote, senha);
    }
    catch (erro) {
      throw new Error("Senha incorreta ou arquivo inválido");
    }

    document.title = `Portal | ${texto(
      d.nome,
      "Inquilino"
    )}`;

    $("#nome").textContent = texto(d.nome);
    $("#imovel").textContent = texto(d.imovel);
    $("#ano").textContent = texto(d.ano);
    $("#contrato").textContent = texto(d.contrato);
    $("#atualizacao").textContent = texto(
      d.ultimaAtualizacao
    );

    const aluguel = Array.isArray(d.aluguel)
      ? d.aluguel
      : [];
    const condominio = Array.isArray(d.condominio)
      ? d.condominio
      : [];
    const iptu = Array.isArray(d.iptu)
      ? d.iptu
      : [];

    const listas = [aluguel, condominio, iptu];
    const totalAluguel =
      totalAluguelLiquidoPago(aluguel);
    const totalCondominio = totalPago(condominio);
    const totalIPTU = totalPago(iptu);
    const totalGeral =
      totalAluguel + totalCondominio + totalIPTU;

    $("#total-aluguel").textContent =
      moeda.format(totalAluguel);
    $("#total-condominio").textContent =
      moeda.format(totalCondominio);
    $("#total-iptu").textContent =
      moeda.format(totalIPTU);
    $("#total-geral").textContent =
      moeda.format(totalGeral);

    $("#pendencias").textContent = listas
      .flat()
      .filter(i => !pago(i))
      .length;

    renderTabela(
      $("#secao-aluguel"),
      "Pagamento de aluguel",
      aluguel,
      "Mês",
      true
    );

    renderTabela(
      $("#secao-condominio"),
      "Pagamento de condomínio",
      condominio,
      "Mês"
    );

    renderTabela(
      $("#secao-iptu"),
      "Pagamento de IPTU",
      iptu,
      "Parcela"
    );

    $("#observacoes").textContent = texto(
      d.observacoes,
      "Nenhuma observação registrada."
    );

    estado.hidden = true;
    $("#portal").hidden = false;
  }
  catch (e) {
    estado.classList.add("erro");
    estado.textContent =
      e.message === "Senha incorreta ou arquivo inválido"
        ? "Senha incorreta. O cadastro não foi aberto."
        : `Não foi possível abrir este cadastro. ${e.message}`;
  }
}

$("#imprimir").addEventListener(
  "click",
  () => window.print()
);

iniciar();
