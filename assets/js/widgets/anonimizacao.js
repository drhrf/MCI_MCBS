/* anonimizacao.js — Figura 12.3.
 *
 * Registro de prontuário fictício. O estudante marca os campos que identifica
 * como rastreáveis e aplica remoção, generalização ou pseudonimização. O painel
 * de risco mostra o que resta depois da transformação.
 */

import { criar, criarBotao } from './_comum.js';
import { anunciar, focar } from '../core/a11y.js';

const CAMPOS = [
  { id: 'nome', rotulo: 'Nome', valor: 'Maria da Silva', tipo: 'direto', generalizado: '[reduzido]' },
  { id: 'cpf', rotulo: 'CPF', valor: '123.456.789-00', tipo: 'direto', generalizado: '[reduzido]' },
  { id: 'cartao', rotulo: 'Cartão SUS', valor: '898 0000 1234 5678', tipo: 'direto', generalizado: '[reduzido]' },
  { id: 'prontuario', rotulo: 'Número do prontuário', valor: 'PRT-0042', tipo: 'direto', generalizado: '[reduzido]' },
  { id: 'telefone', rotulo: 'Telefone', valor: '(22) 99999-0000', tipo: 'direto', generalizado: '[reduzido]' },
  { id: 'endereco', rotulo: 'Endereço', valor: 'Rua das Flores, 120', tipo: 'direto', generalizado: '[reduzido]' },
  { id: 'nascimento', rotulo: 'Data de nascimento', valor: '12/03/1958', tipo: 'quasi', generalizado: '1958' },
  { id: 'idade', rotulo: 'Idade', valor: '67 anos', tipo: 'quasi', generalizado: '60–69 anos' },
  { id: 'sexo', rotulo: 'Sexo', valor: 'F', tipo: 'quasi', generalizado: 'F' },
  { id: 'bairro', rotulo: 'Bairro', valor: 'Jardim Esperança', tipo: 'quasi', generalizado: 'Zona urbana' },
  { id: 'atendimento', rotulo: 'Data do atendimento', valor: '14/05/2025', tipo: 'quasi', generalizado: 'maio de 2025' },
  { id: 'profissao', rotulo: 'Profissão', valor: 'Professora', tipo: 'quasi', generalizado: 'Setor de serviços' },
  { id: 'diagnostico', rotulo: 'Diagnóstico', valor: 'Diabetes tipo 2', tipo: 'sensivel', generalizado: 'Doença crônica' },
];

const CLASSIFICACAO = {
  direto: {
    rotulo: 'Identificador direto',
    explicacao: 'Aponta para a pessoa: nome, CPF, cartão SUS, prontuário, telefone, endereço.',
  },
  quasi: {
    rotulo: 'Quase-identificador',
    explicacao: 'Sozinho pode não identificar, mas a combinação com outros campos estreita o grupo até uma pessoa.',
  },
  sensivel: {
    rotulo: 'Dado sensível',
    explicacao: 'Informação de saúde protegida pela LGPD. Não é identificador direto, mas exige finalidade, segurança e base legal.',
  },
};

export function init(raiz) {
  raiz.innerHTML = '';

  const selecionados = new Set();
  const transformacoes = new Map();
  const valores = new Map(CAMPOS.map((campo) => [campo.id, campo.valor]));

  const wrap = criar('div', 'anon');

  const intro = criar('p', 'anon-intro');
  intro.textContent =
    'Este é o registro fictício de uma paciente. Marque os campos que, na sua avaliação, identificam a pessoa ou permitem chegar até ela. Depois aplique uma técnica e observe o que muda.';

  const registro = criar('div', 'anon-registro');
  registro.setAttribute('role', 'group');
  registro.setAttribute('aria-label', 'Campos do prontuário');

  const linhas = new Map();
  CAMPOS.forEach((campo) => {
    const linha = criar('div', 'anon-campo');
    const label = document.createElement('label');
    label.className = 'anon-check';
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.id = `anon-${campo.id}`;
    check.addEventListener('change', () => {
      if (check.checked) selecionados.add(campo.id);
      else selecionados.delete(campo.id);
      atualizarSelecao();
    });
    const nome = criar('span', 'anon-rotulo', campo.rotulo);
    label.append(check, nome);

    const valor = criar('span', 'anon-valor', campo.valor);
    linha.append(label, valor);
    registro.appendChild(linha);
    linhas.set(campo.id, { linha, valor, check });
  });

  const acoes = criar('div', 'acao-linha');
  const remover = criarBotao('Remover selecionados', { classe: 'botao botao--acento' });
  const generalizar = criarBotao('Generalizar selecionados', { classe: 'botao' });
  const pseudonimizar = criarBotao('Pseudonimizar identificadores', { classe: 'botao' });
  const restaurar = criarBotao('Restaurar registro', { classe: 'botao botao--texto' });
  acoes.append(remover, generalizar, pseudonimizar, restaurar);

  const status = criar('p', 'anon-status');
  status.setAttribute('aria-live', 'polite');

  const risco = criar('div', 'anon-risco');
  risco.setAttribute('aria-live', 'polite');

  const detalhes = document.createElement('details');
  detalhes.className = 'anon-detalhes';
  const sumario = document.createElement('summary');
  sumario.textContent = 'Por que estes campos identificam?';
  detalhes.appendChild(sumario);
  const listaClassificacao = document.createElement('dl');
  Object.entries(CLASSIFICACAO).forEach(([tipo, info]) => {
    const dt = document.createElement('dt');
    dt.textContent = info.rotulo;
    const dd = document.createElement('dd');
    dd.textContent = info.explicacao;
    listaClassificacao.append(dt, dd);
  });
  detalhes.appendChild(listaClassificacao);

  wrap.append(intro, registro, acoes, status, risco, detalhes);
  raiz.appendChild(wrap);

  function atualizarSelecao() {
    status.textContent = selecionados.size === 0
      ? 'Nenhum campo selecionado. Marque os campos que você considera identificadores ou rastreáveis.'
      : `${selecionados.size} ${selecionados.size === 1 ? 'campo selecionado' : 'campos selecionados'}.`;
    remover.disabled = selecionados.size === 0;
    generalizar.disabled = selecionados.size === 0;
    pseudonimizar.disabled = selecionados.size === 0;
  }

  function renderizarValores() {
    CAMPOS.forEach((campo) => {
      const item = linhas.get(campo.id);
      const valorAtual = valores.get(campo.id);
      const transformacao = transformacoes.get(campo.id);
      item.valor.textContent = valorAtual;
      item.linha.classList.toggle('anon-campo--transformado', Boolean(transformacao));
      item.valor.classList.toggle('anon-valor--removido', valorAtual === '[removido]');
    });
    avaliarRisco();
  }

  function avaliarRisco() {
    const diretosRestantes = CAMPOS.filter((campo) => {
      if (campo.tipo !== 'direto') return false;
      const t = transformacoes.get(campo.id);
      return t !== 'removido' && t !== 'pseudonimizado';
    });
    const quasiRestantes = CAMPOS.filter((campo) => {
      if (campo.tipo !== 'quasi') return false;
      return transformacoes.get(campo.id) !== 'removido';
    });
    const quasiGeneralizados = CAMPOS.filter(
      (campo) => campo.tipo === 'quasi' && transformacoes.get(campo.id) === 'generalizado',
    );

    let nivel = 'Registro original';
    let texto = 'Nenhuma transformação aplicada. O registro contém identificadores diretos e quase-identificadores.';
    if (transformacoes.size > 0) {
      if (diretosRestantes.length > 0) {
        nivel = 'Risco alto';
        texto = `Ainda há ${diretosRestantes.length} ${diretosRestantes.length === 1 ? 'identificador direto' : 'identificadores diretos'} no registro. A remoção dos demais campos não resolve esse risco.`;
      } else if (quasiRestantes.length >= 4) {
        nivel = 'Risco moderado';
        texto = `Não restam identificadores diretos, mas ${quasiRestantes.length} quase-identificadores continuam no registro${quasiGeneralizados.length > 0 ? ', alguns generalizados' : ''}. A combinação de idade, sexo, bairro e data pode ser suficiente para reidentificar.`;
      } else {
        nivel = 'Risco menor, mas não nulo';
        texto = `Restam ${quasiRestantes.length} ${quasiRestantes.length === 1 ? 'quase-identificador' : 'quase-identificadores'}. A chance diminui, mas depende do contexto e de outras bases disponíveis.`;
      }
    }

    risco.innerHTML = '';
    risco.appendChild(criar('p', 'rotulo', 'Avaliação do registro'));
    risco.appendChild(criar('p', 'anon-nivel', nivel));
    risco.appendChild(criar('p', null, texto));
    const nota = criar('p', 'nota-controlo');
    nota.textContent =
      'Anonimizar não é apenas apagar o nome. A LGPD trata dados de saúde como sensíveis e exige avaliar a possibilidade de reidentificação, inclusive por combinação com outras fontes.';
    risco.appendChild(nota);
  }

  function aplicarRemocao() {
    if (selecionados.size === 0) {
      anunciar('Marque ao menos um campo antes de aplicar a técnica.');
      return;
    }
    selecionados.forEach((id) => {
      valores.set(id, '[removido]');
      transformacoes.set(id, 'removido');
    });
    finalizarAcao(`Campos removidos: ${selecionados.size}.`);
  }

  function aplicarGeneralizacao() {
    if (selecionados.size === 0) {
      anunciar('Marque ao menos um campo antes de aplicar a técnica.');
      return;
    }
    const diretos = [];
    selecionados.forEach((id) => {
      const campo = CAMPOS.find((c) => c.id === id);
      if (!campo) return;
      if (campo.tipo === 'direto') {
        valores.set(id, campo.generalizado);
        transformacoes.set(id, 'generalizado');
        diretos.push(campo.rotulo);
      } else {
        valores.set(id, campo.generalizado);
        transformacoes.set(id, 'generalizado');
      }
    });
    finalizarAcao(
      diretos.length > 0
        ? `Campos generalizados. Atenção: ${diretos.join(', ')} ${diretos.length === 1 ? 'é identificador direto' : 'são identificadores diretos'}; generalizar não elimina o vínculo.`
        : 'Campos generalizados.',
    );
  }

  function aplicarPseudonimizacao() {
    const diretosSelecionados = [...selecionados].filter((id) => {
      const campo = CAMPOS.find((c) => c.id === id);
      return campo && campo.tipo === 'direto';
    });
    if (diretosSelecionados.length === 0) {
      anunciar('Selecione ao menos um identificador direto para pseudonimizar.');
      return;
    }
    diretosSelecionados.forEach((id, indice) => {
      valores.set(id, `ID-${String(indice + 1).padStart(3, '0')}`);
      transformacoes.set(id, 'pseudonimizado');
    });
    finalizarAcao(
      `Identificadores diretos substituídos por códigos. A chave que liga o código à pessoa precisa ficar separada e protegida; por isso o dado continua pessoal.`,
    );
  }

  function finalizarAcao(mensagem) {
    selecionados.clear();
    CAMPOS.forEach((campo) => {
      const item = linhas.get(campo.id);
      item.check.checked = false;
    });
    atualizarSelecao();
    renderizarValores();
    status.textContent = mensagem;
    anunciar(mensagem);
  }

  function restaurarRegistro() {
    selecionados.clear();
    transformacoes.clear();
    CAMPOS.forEach((campo) => {
      valores.set(campo.id, campo.valor);
      const item = linhas.get(campo.id);
      item.check.checked = false;
    });
    atualizarSelecao();
    renderizarValores();
    status.textContent = 'Registro restaurado ao original.';
    anunciar('Registro restaurado ao original.');
    focar(registro);
  }

  remover.addEventListener('click', aplicarRemocao);
  generalizar.addEventListener('click', aplicarGeneralizacao);
  pseudonimizar.addEventListener('click', aplicarPseudonimizacao);
  restaurar.addEventListener('click', restaurarRegistro);

  atualizarSelecao();
  renderizarValores();
}
