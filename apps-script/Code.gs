/**
 * Recebe as respostas do questionário via POST e grava uma linha na planilha
 * ativa. Publicar como Web App: "Executar como: Eu" / "Quem tem acesso: Qualquer pessoa".
 * Ver README.md para o passo a passo de implantação.
 */

var CABECALHO = [
  "Timestamp",
  "Entrevistador",
  "Bairro/Comunidade",
  "Rua",
  "Numero",
  "Moradores",
  "Catolicos",
  "Evangelicos",
  "Outros",
  "Sem religiao",
  "Participacao na Missa",
  "Todos batizados",
  "Nao batizados (nome/idade)",
  "Todos fizeram 1a Comunhao",
  "Sem 1a Comunhao (nome/idade)",
  "Todos crismados",
  "Nao crismados (nome/idade)",
  "Casamento",
  "Participa de pastoral",
  "Qual pastoral e quem",
  "Tem idoso/cadeirante impossibilitado",
  "Acompanhado por Ministro da Comunhao",
];

function doPost(e) {
  try {
    var dados = JSON.parse(e.postData.contents);
    var erro = validar(dados);
    if (erro) {
      return respostaJson({ ok: false, erro: erro });
    }

    var planilha = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Respostas") ||
      criarAba();

    planilha.appendRow([
      new Date(),
      dados.entrevistador,
      dados.bairro,
      dados.rua,
      dados.numero,
      dados.moradores,
      dados.catolicos,
      dados.evangelicos,
      dados.outros,
      dados.semReligiao,
      dados.participacaoMissa,
      dados.todosBatizados,
      dados.naoBatizados || "",
      dados.todosComunhao,
      dados.semComunhao || "",
      dados.todosCrisma,
      dados.semCrisma || "",
      dados.casamento,
      dados.participaPastoral,
      dados.qualPastoral || "",
      dados.temIdosoImpossibilitado,
      dados.acompanhadoMinistro || "",
    ]);

    return respostaJson({ ok: true });
  } catch (err) {
    return respostaJson({ ok: false, erro: String(err) });
  }
}

function criarAba() {
  var planilha = SpreadsheetApp.getActiveSpreadsheet().insertSheet("Respostas");
  planilha.appendRow(CABECALHO);
  return planilha;
}

function respostaJson(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Revalida no servidor os mesmos guardrails aplicados no cliente,
 * já que o front-end é público e pode ser contornado.
 */
function validar(d) {
  if (!d.entrevistador || String(d.entrevistador).trim().length < 2) {
    return "Nome de quem preenche é obrigatório.";
  }
  if (!d.bairro || !d.rua || !d.numero) {
    return "Bairro, rua e número são obrigatórios.";
  }

  var moradores = Number(d.moradores);
  if (!Number.isFinite(moradores) || moradores <= 0) {
    return "Quantidade de moradores inválida.";
  }

  var soma = ["catolicos", "evangelicos", "outros", "semReligiao"]
    .map(function (k) { return Number(d[k]) || 0; })
    .reduce(function (a, b) { return a + b; }, 0);

  if (soma !== moradores) {
    return "A soma de Católicos + Evangélicos + Outros + Sem religião deve ser igual ao total de moradores.";
  }

  if (["Frequentemente", "Raramente", "Nunca"].indexOf(d.participacaoMissa) === -1) {
    return "Participação na Missa inválida.";
  }

  if (["Sim", "Nao"].indexOf(d.todosBatizados) === -1) return "Resposta de batismo inválida.";
  if (d.todosBatizados === "Nao" && (!d.naoBatizados || contarPessoas(d.naoBatizados) > moradores)) {
    return "Lista de não batizados inválida.";
  }

  if (["Sim", "Nao"].indexOf(d.todosComunhao) === -1) return "Resposta de 1ª Comunhão inválida.";
  if (d.todosComunhao === "Nao" && (!d.semComunhao || contarPessoas(d.semComunhao) > moradores)) {
    return "Lista de 1ª Comunhão inválida.";
  }

  if (["Sim", "Nao"].indexOf(d.todosCrisma) === -1) return "Resposta de Crisma inválida.";
  if (d.todosCrisma === "Nao" && (!d.semCrisma || contarPessoas(d.semCrisma) > moradores)) {
    return "Lista de Crisma inválida.";
  }

  if (["Civil", "Religioso", "Outro"].indexOf(d.casamento) === -1) {
    return "Resposta de casamento inválida.";
  }

  if (["Sim", "Nao"].indexOf(d.participaPastoral) === -1) return "Resposta de pastoral inválida.";
  if (d.participaPastoral === "Sim" && !d.qualPastoral) {
    return "Informe qual pastoral e quem participa.";
  }

  if (["Sim", "Nao"].indexOf(d.temIdosoImpossibilitado) === -1) {
    return "Resposta sobre idoso/cadeirante inválida.";
  }
  if (d.temIdosoImpossibilitado === "Sim" && ["Sim", "Nao"].indexOf(d.acompanhadoMinistro) === -1) {
    return "Resposta sobre acompanhamento do Ministro da Comunhão inválida.";
  }

  return null;
}

function contarPessoas(str) {
  return String(str).split(";").map(function (s) { return s.trim(); }).filter(Boolean).length;
}
