# Questionário — Paróquia de Nossa Senhora da Conceição

Formulário web/mobile, sem servidor próprio, que grava as respostas diretamente
numa planilha Google Sheets na conta Google da paróquia (exportável como CSV a
qualquer momento).

## Como funciona

- `index.html` + `style.css` + `app.js`: formulário estático que roda em
  qualquer navegador (celular ou computador), sem instalação.
- `apps-script/Code.gs`: script que roda na conta Google da paróquia,
  recebe as respostas e grava uma linha por resposta numa planilha.
- Quem preenche **não precisa fazer login** — o script funciona em nome da
  conta da paróquia, mas exige que a pessoa se identifique pelo nome no
  próprio formulário.

## Passo a passo de implantação

### 1. Criar a planilha e o Apps Script

1. Na conta Google da paróquia, acesse [Google Sheets](https://sheets.google.com)
   e crie uma planilha nova. Dê um nome, por exemplo "Questionário Paróquia NS Conceição".
2. No menu, vá em **Extensões → Apps Script**.
3. Apague o conteúdo padrão do arquivo `Code.gs` e cole o conteúdo do arquivo
   [`apps-script/Code.gs`](apps-script/Code.gs) deste projeto.
4. Salve o projeto (ícone de disquete ou `Ctrl/Cmd+S`).

### 2. Publicar como Web App

1. No editor do Apps Script, clique em **Implantar → Nova implantação**.
2. Em "Selecionar tipo", escolha **App da Web**.
3. Configure:
   - **Executar como:** Eu (sua conta / conta da paróquia)
   - **Quem pode acessar:** Qualquer pessoa
4. Clique em **Implantar** e autorize as permissões solicitadas (é normal
   aparecer um aviso de "app não verificado" — clique em Avançado → Acessar
   [nome do projeto] (não seguro), pois o script é seu).
5. Copie a **URL do app da Web** gerada (algo como
   `https://script.google.com/macros/s/AKfycb.../exec`).

### 3. Conectar o formulário à planilha

A URL do Web App fica num arquivo `config.js`, separado de `app.js` para
não misturar configuração com lógica.

1. Copie o arquivo de exemplo:
   ```bash
   cp config.example.js config.js
   ```
2. Abra `config.js` e substitua:
   ```js
   window.APPS_SCRIPT_URL = "COLE_AQUI_A_URL_DO_SEU_WEB_APP";
   ```
   pela URL copiada no passo anterior.
3. Salve o arquivo e **commite `config.js` normalmente** — `index.html`
   já carrega `config.js` antes de `app.js`.

> Nota sobre segurança: essa URL **não é um segredo** — como o
> formulário roda no navegador de quem preenche, qualquer pessoa que
> acessa o site consegue ver essa URL pelo DevTools/aba Network, esteja
> ela no código-fonte ou não. Por isso `config.js` é versionado como
> qualquer outro arquivo: não há proteção real em escondê-la do
> repositório, e escondê-la só quebraria o deploy em hosts estáticos
> como o GitHub Pages (que não injeta segredos em tempo de build sem
> configuração extra). A separação em `config.js` existe só por
> organização, não por sigilo.

### 4. Publicar/hospedar o formulário

Como é só HTML/CSS/JS estático, qualquer opção gratuita funciona:

- **GitHub Pages**: suba este repositório no GitHub (incluindo
  `config.js` já preenchido) e ative Pages nas configurações do
  repositório (branch `main`, pasta raiz).
- **Google Sites / Drive**: também é possível hospedar arquivos estáticos
  simples em outros serviços gratuitos.

Depois de publicado, compartilhe o link com os voluntários/catequistas —
eles podem abrir direto no celular.

### 5. Exportar os dados como CSV

Na planilha "Questionário Paróquia NS Conceição":

- **Arquivo → Fazer download → Valores separados por vírgula (.csv)**

Como a planilha já vive no Google Drive da paróquia, os dados ficam
salvos e sincronizados automaticamente — o CSV é só uma exportação
sob demanda sempre que for preciso analisar os dados em outra ferramenta
(Excel, Python, etc.).

## Guardrails de consistência

O formulário impede respostas contraditórias antes de deixar enviar:

- A soma de Católicos + Evangélicos + Outros + Sem religião precisa ser
  **exatamente igual** ao total de moradores informado.
- Se a família não é toda batizada / não fez 1ª Comunhão / não é toda
  crismada, é obrigatório listar nome e idade de cada pessoa, e essa lista
  não pode ter mais pessoas do que o total de moradores.
- Perguntas condicionais (ex: qual pastoral, acompanhamento de Ministro da
  Comunhão) só aparecem e só são exigidas quando fazem sentido pela
  resposta anterior.
- Essas mesmas regras são revalidadas no `Code.gs` (servidor), como segunda
  camada de proteção, já que o formulário é público e alguém poderia tentar
  enviar dados manipulados.

## Testando localmente

Basta abrir `index.html` diretamente no navegador (duplo clique ou
`open index.html`). Sem `APPS_SCRIPT_URL` configurada, o envio mostra um
aviso de configuração pendente — todos os guardrails de validação, porém,
já funcionam nesse modo.
