/* progress.js — progresso do estudante salvo em localStorage.
 *
 * Tudo protegido por try/catch: em navegação privada ou com armazenamento
 * bloqueado, o site continua funcionando sem salvar nada.
 */

const CHAVE = 'mci.progresso.v1';

const vazio = () => ({ versao: 1, aulas: {}, quizzes: {} });

function ler() {
  try {
    const bruto = localStorage.getItem(CHAVE);
    if (!bruto) return vazio();
    const dados = JSON.parse(bruto);
    if (!dados || typeof dados !== 'object') return vazio();
    return {
      versao: 1,
      aulas: dados.aulas && typeof dados.aulas === 'object' ? dados.aulas : {},
      quizzes: dados.quizzes && typeof dados.quizzes === 'object' ? dados.quizzes : {},
    };
  } catch (e) {
    return vazio();
  }
}

function gravar(dados) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(dados));
    return true;
  } catch (e) {
    return false;
  }
}

/** Indica se o navegador conseguiu salvar (para avisos na interface). */
export function armazenamentoDisponivel() {
  try {
    const teste = '__mci_teste__';
    localStorage.setItem(teste, '1');
    localStorage.removeItem(teste);
    return true;
  } catch (e) {
    return false;
  }
}

/** Uma aula foi marcada como concluída? */
export function estaConcluida(idAula) {
  const dados = ler();
  const registro = dados.aulas[idAula];
  return Boolean(registro && registro.concluida);
}

/**
 * Marca ou desmarca uma aula como concluída.
 * Devolve o novo estado, ou null se não foi possível salvar.
 */
export function definirConcluida(idAula, concluida) {
  const dados = ler();
  if (concluida) {
    dados.aulas[idAula] = {
      concluida: true,
      desde: new Date().toISOString().slice(0, 10),
    };
  } else {
    delete dados.aulas[idAula];
  }
  if (!gravar(dados)) return null;
  return Boolean(concluida);
}

/** Ids das aulas marcadas como concluídas. */
export function aulasConcluidas() {
  const dados = ler();
  return Object.keys(dados.aulas).filter((id) => dados.aulas[id]?.concluida);
}

/** Melhor resultado já salvo em um quiz: { acertos, total } ou null. */
export function melhorQuiz(idQuiz) {
  const dados = ler();
  const registro = dados.quizzes[idQuiz];
  if (!registro || !Number.isFinite(registro.acertos)) return null;
  return { acertos: registro.acertos, total: registro.total };
}

/**
 * Registra o resultado de um quiz quando ele é completo.
 * Mantém o melhor número de acertos (e o total correspondente).
 * Devolve o melhor resultado ou null se não foi possível salvar.
 */
export function registrarQuiz(idQuiz, acertos, total) {
  const dados = ler();
  const anterior = dados.quizzes[idQuiz];
  const melhor =
    anterior && Number.isFinite(anterior.acertos) && anterior.acertos >= acertos
      ? anterior
      : { acertos, total };
  dados.quizzes[idQuiz] = melhor;
  if (!gravar(dados)) return null;
  return melhor;
}
