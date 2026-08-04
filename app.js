// URL do Web App do Google Apps Script, definida em config.js (não versionado).
// Ver config.example.js e README.md para como configurar.
const APPS_SCRIPT_URL = window.APPS_SCRIPT_URL || "";

const form = document.getElementById("questionario");
const fieldsetEntrevistador = document.getElementById("fieldset-entrevistador");
const fieldsetForm = document.getElementById("fieldset-form");
const entrevistadorInput = document.getElementById("entrevistador");

const listas = {
  naoBatizados: { max: () => totalMoradores(), itens: [] },
  semComunhao: { max: () => totalMoradores(), itens: [] },
  semCrisma: { max: () => totalMoradores(), itens: [] },
};

function totalMoradores() {
  const v = parseInt(document.getElementById("moradores").value, 10);
  return Number.isFinite(v) ? v : 0;
}

function mostrarErro(id, msg) {
  const el = document.getElementById(`erro-${id}`);
  if (el) el.textContent = msg || "";
}

// --- Libera o formulário assim que o entrevistador se identifica ---
entrevistadorInput.addEventListener("input", () => {
  const nome = entrevistadorInput.value.trim();
  if (nome.length >= 2) {
    fieldsetForm.disabled = false;
    mostrarErro("entrevistador", "");
  } else {
    fieldsetForm.disabled = true;
  }
});

// --- Bairro: campo "Outro" libera texto livre ---
const bairroSelect = document.getElementById("bairro");
const campoBairroOutro = document.getElementById("campo-bairro-outro");
const bairroOutroInput = document.getElementById("bairroOutro");

bairroSelect.addEventListener("change", () => {
  const outro = bairroSelect.value === "Outro";
  campoBairroOutro.hidden = !outro;
  if (!outro) bairroOutroInput.value = "";
  mostrarErro("bairro", "");
});

// --- Guardrail: soma de religiões não pode ultrapassar total de moradores ---
const camposReligiao = ["moradores", "catolicos", "evangelicos", "outros", "semReligiao"];
const contadorReligiao = document.getElementById("contador-religiao");

function validarReligiao() {
  const moradores = totalMoradores();
  const soma = ["catolicos", "evangelicos", "outros", "semReligiao"]
    .map((id) => parseInt(document.getElementById(id).value, 10) || 0)
    .reduce((a, b) => a + b, 0);

  const restante = moradores - soma;

  if (moradores <= 0) {
    contadorReligiao.textContent = "Informe o total de moradores.";
    contadorReligiao.className = "contador";
  } else if (soma > moradores) {
    contadorReligiao.textContent = `A soma (${soma}) ultrapassa o total de moradores (${moradores}).`;
    contadorReligiao.className = "contador excedido";
  } else if (soma < moradores) {
    contadorReligiao.textContent = `Faltam ${restante} pessoa(s) para completar o total de moradores.`;
    contadorReligiao.className = "contador";
  } else {
    contadorReligiao.textContent = `Soma confere com o total de moradores (${moradores}).`;
    contadorReligiao.className = "contador ok";
  }

  const valido = moradores > 0 && soma === moradores;
  mostrarErro("religiao", valido ? "" : "A soma de Católicos + Evangélicos + Outros + Sem religião deve ser igual ao total de moradores.");
  return valido;
}

camposReligiao.forEach((id) => {
  document.getElementById(id).addEventListener("input", () => {
    validarReligiao();
    atualizarLimitesListas();
  });
});

// --- Listas dinâmicas de "Nome e idade" (não batizados / sem comunhão / sem crisma) ---
function criarItemPessoa(chave) {
  const wrapper = document.createElement("div");
  wrapper.className = "item-pessoa";

  const nome = document.createElement("input");
  nome.type = "text";
  nome.placeholder = "Nome";
  nome.className = "nome";

  const idade = document.createElement("input");
  idade.type = "number";
  idade.min = "0";
  idade.placeholder = "Idade";
  idade.className = "idade";

  const remover = document.createElement("button");
  remover.type = "button";
  remover.className = "btn-remover";
  remover.textContent = "×";
  remover.setAttribute("aria-label", "Remover pessoa");
  remover.addEventListener("click", () => {
    wrapper.remove();
    validarLista(chave);
  });

  nome.addEventListener("input", () => validarLista(chave));
  idade.addEventListener("input", () => validarLista(chave));

  wrapper.appendChild(nome);
  wrapper.appendChild(idade);
  wrapper.appendChild(remover);
  return wrapper;
}

function validarLista(chave) {
  const container = document.getElementById(`itens-${chave}`);
  const qtd = container.children.length;
  const max = listas[chave].max();

  if (qtd === 0) {
    mostrarErro(chave, "Adicione ao menos uma pessoa.");
    return false;
  }
  if (max > 0 && qtd > max) {
    mostrarErro(chave, `Não é possível ter mais pessoas (${qtd}) do que o total de moradores (${max}).`);
    return false;
  }

  let todosPreenchidos = true;
  for (const item of container.children) {
    const nome = item.querySelector(".nome").value.trim();
    const idade = item.querySelector(".idade").value;
    if (!nome || idade === "") todosPreenchidos = false;
  }
  if (!todosPreenchidos) {
    mostrarErro(chave, "Preencha nome e idade de todas as pessoas listadas.");
    return false;
  }

  mostrarErro(chave, "");
  return true;
}

function atualizarLimitesListas() {
  Object.keys(listas).forEach((chave) => {
    const div = document.getElementById(`lista-${chave === "naoBatizados" ? "naoBatizados" : chave}`);
    if (div && !div.hidden) validarLista(chave);
  });
}

document.querySelectorAll(".btn-add").forEach((btn) => {
  btn.addEventListener("click", () => {
    const chave = btn.dataset.lista;
    const max = listas[chave].max();
    const container = document.getElementById(`itens-${chave}`);
    if (max > 0 && container.children.length >= max) {
      mostrarErro(chave, `Não é possível adicionar mais pessoas do que o total de moradores (${max}).`);
      return;
    }
    container.appendChild(criarItemPessoa(chave));
    validarLista(chave);
  });
});

// --- Perguntas condicionais (Sim/Não que abrem sub-campos) ---
function ligarCondicional(nomeRadio, valorQueAbre, elementoAlvo, aoAbrir, aoFechar) {
  document.querySelectorAll(`input[name="${nomeRadio}"]`).forEach((radio) => {
    radio.addEventListener("change", () => {
      const abrir = radio.value === valorQueAbre && radio.checked;
      elementoAlvo.hidden = !abrir;
      if (abrir && aoAbrir) aoAbrir();
      if (!abrir && aoFechar) aoFechar();
      mostrarErro(nomeRadio, "");
    });
  });
}

ligarCondicional("todosBatizados", "Nao", document.getElementById("lista-naoBatizados"),
  () => validarLista("naoBatizados"),
  () => { document.getElementById("itens-naoBatizados").innerHTML = ""; mostrarErro("naoBatizados", ""); });

ligarCondicional("todosComunhao", "Nao", document.getElementById("lista-semComunhao"),
  () => validarLista("semComunhao"),
  () => { document.getElementById("itens-semComunhao").innerHTML = ""; mostrarErro("semComunhao", ""); });

ligarCondicional("todosCrisma", "Nao", document.getElementById("lista-semCrisma"),
  () => validarLista("semCrisma"),
  () => { document.getElementById("itens-semCrisma").innerHTML = ""; mostrarErro("semCrisma", ""); });

ligarCondicional("participaPastoral", "Sim", document.getElementById("campo-pastoral"),
  null,
  () => { document.getElementById("qualPastoral").value = ""; mostrarErro("qualPastoral", ""); });

ligarCondicional("temIdosoImpossibilitado", "Sim", document.getElementById("campo-ministro"),
  null,
  () => {
    document.querySelectorAll('input[name="acompanhadoMinistro"]').forEach((r) => (r.checked = false));
    mostrarErro("acompanhadoMinistro", "");
  });

// --- Validação completa no envio ---
function radioMarcado(nome) {
  const el = document.querySelector(`input[name="${nome}"]:checked`);
  return el ? el.value : null;
}

function coletarLista(chave) {
  const container = document.getElementById(`itens-${chave}`);
  return Array.from(container.children).map((item) => {
    const nome = item.querySelector(".nome").value.trim();
    const idade = item.querySelector(".idade").value;
    return `${nome} (${idade})`;
  }).join("; ");
}

function validarFormularioCompleto() {
  let valido = true;
  mostrarErro("geral", "");

  const nomeEntrevistador = entrevistadorInput.value.trim();
  if (nomeEntrevistador.length < 2) {
    mostrarErro("entrevistador", "Informe seu nome para continuar.");
    valido = false;
  }

  ["rua", "numero"].forEach((id) => {
    const val = document.getElementById(id).value.trim();
    if (!val) {
      mostrarErro(id, "Campo obrigatório.");
      valido = false;
    } else {
      mostrarErro(id, "");
    }
  });

  if (!bairroSelect.value) {
    mostrarErro("bairro", "Selecione o bairro/comunidade.");
    valido = false;
  } else if (bairroSelect.value === "Outro" && !bairroOutroInput.value.trim()) {
    mostrarErro("bairro", "Informe o nome do bairro.");
    valido = false;
  } else {
    mostrarErro("bairro", "");
  }

  if (!validarReligiao()) valido = false;

  if (!radioMarcado("participacaoMissa")) {
    mostrarErro("participacaoMissa", "Selecione uma opção.");
    valido = false;
  }

  const batizados = radioMarcado("todosBatizados");
  if (!batizados) {
    mostrarErro("todosBatizados", "Selecione uma opção.");
    valido = false;
  } else if (batizados === "Nao" && !validarLista("naoBatizados")) {
    valido = false;
  }

  const comunhao = radioMarcado("todosComunhao");
  if (!comunhao) {
    mostrarErro("todosComunhao", "Selecione uma opção.");
    valido = false;
  } else if (comunhao === "Nao" && !validarLista("semComunhao")) {
    valido = false;
  }

  const crisma = radioMarcado("todosCrisma");
  if (!crisma) {
    mostrarErro("todosCrisma", "Selecione uma opção.");
    valido = false;
  } else if (crisma === "Nao" && !validarLista("semCrisma")) {
    valido = false;
  }

  if (!radioMarcado("casamento")) {
    mostrarErro("casamento", "Selecione uma opção.");
    valido = false;
  }

  const pastoral = radioMarcado("participaPastoral");
  if (!pastoral) {
    mostrarErro("participaPastoral", "Selecione uma opção.");
    valido = false;
  } else if (pastoral === "Sim" && !document.getElementById("qualPastoral").value.trim()) {
    mostrarErro("qualPastoral", "Informe qual pastoral e quem participa.");
    valido = false;
  }

  const idoso = radioMarcado("temIdosoImpossibilitado");
  if (!idoso) {
    mostrarErro("temIdosoImpossibilitado", "Selecione uma opção.");
    valido = false;
  } else if (idoso === "Sim" && !radioMarcado("acompanhadoMinistro")) {
    mostrarErro("acompanhadoMinistro", "Selecione uma opção.");
    valido = false;
  }

  return valido;
}

function montarPayload() {
  const batizados = radioMarcado("todosBatizados");
  const comunhao = radioMarcado("todosComunhao");
  const crisma = radioMarcado("todosCrisma");
  const pastoral = radioMarcado("participaPastoral");
  const idoso = radioMarcado("temIdosoImpossibilitado");

  return {
    entrevistador: entrevistadorInput.value.trim(),
    bairro: bairroSelect.value === "Outro" ? bairroOutroInput.value.trim() : bairroSelect.value,
    rua: document.getElementById("rua").value.trim(),
    numero: document.getElementById("numero").value.trim(),
    moradores: totalMoradores(),
    catolicos: parseInt(document.getElementById("catolicos").value, 10) || 0,
    evangelicos: parseInt(document.getElementById("evangelicos").value, 10) || 0,
    outros: parseInt(document.getElementById("outros").value, 10) || 0,
    semReligiao: parseInt(document.getElementById("semReligiao").value, 10) || 0,
    participacaoMissa: radioMarcado("participacaoMissa"),
    todosBatizados: batizados,
    naoBatizados: batizados === "Nao" ? coletarLista("naoBatizados") : "",
    todosComunhao: comunhao,
    semComunhao: comunhao === "Nao" ? coletarLista("semComunhao") : "",
    todosCrisma: crisma,
    semCrisma: crisma === "Nao" ? coletarLista("semCrisma") : "",
    casamento: radioMarcado("casamento"),
    participaPastoral: pastoral,
    qualPastoral: pastoral === "Sim" ? document.getElementById("qualPastoral").value.trim() : "",
    temIdosoImpossibilitado: idoso,
    acompanhadoMinistro: idoso === "Sim" ? radioMarcado("acompanhadoMinistro") : "",
  };
}

function resetarFormulario() {
  form.reset();
  document.getElementById("itens-naoBatizados").innerHTML = "";
  document.getElementById("itens-semComunhao").innerHTML = "";
  document.getElementById("itens-semCrisma").innerHTML = "";
  document.getElementById("lista-naoBatizados").hidden = true;
  document.getElementById("lista-semComunhao").hidden = true;
  document.getElementById("lista-semCrisma").hidden = true;
  document.getElementById("campo-pastoral").hidden = true;
  document.getElementById("campo-ministro").hidden = true;
  campoBairroOutro.hidden = true;
  contadorReligiao.textContent = "";
  contadorReligiao.className = "contador";
  fieldsetForm.disabled = true;
  document.querySelectorAll(".erro").forEach((el) => (el.textContent = ""));
}

const statusEnvio = document.getElementById("status-envio");
const btnEnviar = document.getElementById("btn-enviar");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  statusEnvio.textContent = "";
  statusEnvio.className = "status";

  if (!validarFormularioCompleto()) {
    mostrarErro("geral", "Corrija os campos destacados antes de enviar.");
    return;
  }

  if (!APPS_SCRIPT_URL) {
    statusEnvio.textContent = "Configuração pendente: defina APPS_SCRIPT_URL em config.js (veja config.example.js e README.md).";
    statusEnvio.className = "status erro";
    return;
  }

  const payload = montarPayload();

  btnEnviar.disabled = true;
  statusEnvio.textContent = "Enviando...";

  try {
    await fetch(APPS_SCRIPT_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
    });
    // mode "no-cors" impede ler a resposta; assumimos sucesso se não houve exceção de rede.
    statusEnvio.textContent = "Resposta enviada com sucesso! Obrigado.";
    statusEnvio.className = "status ok";
    resetarFormulario();
  } catch (err) {
    statusEnvio.textContent = "Falha ao enviar. Verifique sua conexão e tente novamente.";
    statusEnvio.className = "status erro";
  } finally {
    btnEnviar.disabled = false;
  }
});
