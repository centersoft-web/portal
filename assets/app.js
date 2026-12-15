
"use strict";
const $ = (s) => document.querySelector(s);
const moeda = new Intl.NumberFormat("pt-BR", {style:"currency", currency:"BRL"});
const texto = (v, padrao="-") => (v === null || v === undefined || v === "") ? padrao : String(v);
const seguro = (v) => texto(v).replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
const valor = (v) => Number.isFinite(Number(v)) ? Number(v) : 0;
const pago = (item) => String(item.status || "").toLowerCase() === "pago";
const totalPago = (lista=[]) => lista.filter(pago).reduce((s,i)=>s+valor(i.valor),0);
const classeStatus = (s) => String(s||"pendente").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/\s+/g,"-");

function renderTabela(alvo, titulo, lista, rotulo="Mês / parcela") {
  const itens = Array.isArray(lista) ? lista : [];
  const linhas = itens.length ? itens.map(i => `<tr><td>${seguro(i.referencia)}</td><td class="valor">${moeda.format(valor(i.valor))}</td><td>${seguro(i.vencimento)}</td><td>${seguro(i.dataPagamento)}</td><td><span class="status ${classeStatus(i.status)}">${seguro(i.status,"Pendente")}</span></td></tr>`).join("") : `<tr><td colspan="5">Nenhum lançamento cadastrado.</td></tr>`;
  alvo.innerHTML = `<div class="secao-cabecalho"><div><p class="eyebrow">Demonstrativo anual</p><h2>${seguro(titulo)}</h2></div><p>Total pago: <strong>${moeda.format(totalPago(itens))}</strong></p></div><div class="tabela-scroll"><table><thead><tr><th>${seguro(rotulo)}</th><th class="valor">Valor</th><th>Vencimento</th><th>Pagamento</th><th>Situação</th></tr></thead><tbody>${linhas}</tbody></table></div>`;
}

async function iniciar(){
  const estado = $("#estado");
  const id = new URLSearchParams(location.search).get("id");
  if(!id || !/^[a-zA-Z0-9_-]+$/.test(id)){
    estado.classList.add("erro");
    estado.innerHTML = "Link incompleto. Use o endereço individual fornecido pelo responsável, contendo <strong>?id=identificador</strong>.";
    return;
  }
  try{
    const resposta = await fetch(`dados/${encodeURIComponent(id)}.json`, {cache:"no-store"});
    if(!resposta.ok) throw new Error("Cadastro não encontrado");
    const d = await resposta.json();
    document.title = `Portal | ${texto(d.nome,"Inquilino")}`;
    $("#nome").textContent = texto(d.nome);
    $("#imovel").textContent = texto(d.imovel);
    $("#ano").textContent = texto(d.ano);
    $("#contrato").textContent = texto(d.contrato);
    $("#atualizacao").textContent = texto(d.ultimaAtualizacao);
    const listas = [d.aluguel||[], d.condominio||[], d.iptu||[]];
    const totais = listas.map(totalPago);
    $("#total-aluguel").textContent = moeda.format(totais[0]);
    $("#total-condominio").textContent = moeda.format(totais[1]);
    $("#total-iptu").textContent = moeda.format(totais[2]);
    $("#total-geral").textContent = moeda.format(totais.reduce((a,b)=>a+b,0));
    $("#pendencias").textContent = listas.flat().filter(i=>!pago(i)).length;
    renderTabela($("#secao-aluguel"), "Pagamento de aluguel", d.aluguel, "Mês");
    renderTabela($("#secao-condominio"), "Pagamento de condomínio", d.condominio, "Mês");
    renderTabela($("#secao-iptu"), "Pagamento de IPTU", d.iptu, "Parcela");
    $("#observacoes").textContent = texto(d.observacoes,"Nenhuma observação registrada.");
    estado.hidden = true;
    $("#portal").hidden = false;
  }catch(e){
    estado.classList.add("erro");
    estado.textContent = "Não foi possível abrir este cadastro. Confira o link e se o arquivo existe na pasta dados.";
  }
}
$("#imprimir").addEventListener("click",()=>window.print());
iniciar();
