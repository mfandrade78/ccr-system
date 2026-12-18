import { CalculadoraNotas } from './services/CalculadoraNotas.js';
import { ExportadorPlanilha } from './services/ExportadorPlanilha.js';
import { Repositorio } from './services/Repositorio.js';
import { SERIES } from './models/Turma.js';
import { Lancamento } from './views/Lancamento.js';
import { ConteudoMinistrado } from './views/ConteudoMinistrado.js';
import { Frequencia } from './views/Frequencia.js';
import { Canhoto } from './views/Canhoto.js';

const $ = selector => document.querySelector(selector);
const dataAtividade = value => value?.toDate?.() ?? (value ? new Date(value) : null);

const ROTULOS_ACAO = {
  'session-start': 'Iniciou uma sessão',
  edit: 'Editou um campo',
  attendance: 'Alterou uma presença/falta',
  settings: 'Alterou uma configuração',
  'backup-import': 'Restaurou um backup',
};

class App {
  constructor({ service, user, access, states }) {
    this.repo = service;
    this.schema = new Repositorio();
    this.exportador = new ExportadorPlanilha();
    this.user = user;
    this.access = access;
    this.states = states;
    this.ano = access.role === 'admin' ? '6' : access.classIds[0];
    this.bim = 4;
    this.aluno = 0;
    this.pendingWrites = 0;
    this.pendingSave = null;
    this.saveQueue = Promise.resolve();
    this.professores = [];
    this.atividades = [];
    this.visualizandoProfessor = null;
    this.anoVisaoGeral = this.ano;
    this.abortController = new AbortController();
    this.usar(this.states.get(this.ano));
    this.docs = [Lancamento, ConteudoMinistrado, Frequencia, Canhoto].map(View => new View(this));
    this.configurarTurmas();
    $('#email-usuario').textContent = user.email;
    $('#painel-atividades').hidden = access.role !== 'admin';
    window.addEventListener('resize', () => this.ajustarFolha(), { signal: this.abortController.signal });
    this.eventos();
    this.render();
    this.observarAtividades();
    this.definirStatus(this.repo.isDemo ? 'Salvo neste navegador (demonstração).' : 'Dados sincronizados.');
  }

  get turma() { return this.estado.turmas[this.ano]; }

  usar(estado) {
    this.estado = estado;
    this.calc = new CalculadoraNotas(estado);
    $('#modo').value = estado.modo;
  }

  configurarTurmas() {
    const permitidas = new Set(
      this.visualizandoProfessor ? [this.visualizandoProfessor.classId] : this.access.classIds,
    );
    for (const option of $('#ano').options) {
      option.disabled = !permitidas.has(option.value);
      option.hidden = !permitidas.has(option.value);
    }
    $('#ano').value = this.ano;
    $('#ano').disabled = Boolean(this.visualizandoProfessor);
  }

  definir(caminho, valor) {
    const chaves = caminho.split('.'), ultima = chaves.pop();
    chaves.reduce((objeto, chave) => (objeto[chave] ??= {}), this.estado)[ultima] = valor;
  }

  clonarEstado(estado) {
    return JSON.parse(JSON.stringify(estado));
  }

  definirStatus(mensagem, erro = false) {
    $('#estado-sincronizacao').textContent = mensagem;
    $('#tentar-salvar').hidden = !erro;
  }

  atualizar(acao, campo = '', classId = this.ano) {
    this.pendingWrites += 1;
    this.definirStatus(this.repo.isDemo ? 'Salvando demonstração…' : 'Salvando…');
    const gravar = async () => {
      const estado = this.clonarEstado(this.states.get(classId));
      await this.repo.salvarDiario(classId, estado, this.user, acao, campo);
    };
    this.saveQueue = this.saveQueue.then(gravar, gravar).then(() => {
      this.pendingWrites -= 1;
      this.pendingSave = null;
      if (this.pendingWrites === 0) {
        this.definirStatus(this.repo.isDemo ? 'Salvo neste navegador (demonstração).' : 'Dados sincronizados.');
      }
      this.render();
    }, error => {
      this.pendingWrites -= 1;
      const conflito = error.code === 'journal/conflict';
      this.pendingSave = conflito ? null : { acao, campo, classId };
      console.error(
        this.repo.isDemo ? 'Não foi possível salvar a demonstração neste navegador.' : 'Não foi possível salvar o diário no Firestore.',
        error,
      );
      this.definirStatus(
        this.repo.isDemo
          ? 'Falha ao salvar a demonstração neste navegador.'
          : conflito
            ? 'Este diário mudou em outra sessão. Recarregue a página; a última alteração não foi salva.'
            : 'Falha ao sincronizar. A alteração ainda não foi salva.',
        !conflito,
      );
    });
    return this.saveQueue;
  }

  render() {
    const foco = document.activeElement?.dataset?.p;
    const abertos = new Set([...$('#doc').querySelectorAll('details[open]')].map(el => el.dataset.documento));
    const rolagens = new Map([...$('#doc').querySelectorAll('.documento-conteudo')].map((el, i) => [String(i), el.scrollLeft]));
    const scrollY = window.scrollY;
    $('#doc').innerHTML = this.docs.map((doc, i) => `
      <details class="secao-documento" data-documento="${i}" ${abertos.has(String(i)) ? 'open' : ''}>
        <summary>${doc.titulo}</summary>
        <div class="documento-conteudo">
          <div class="visualizador ${doc.orientacao}">${doc.render()}</div>
        </div>
      </details>`).join('');
    if (this.visualizandoProfessor) {
      for (const control of $('#doc').querySelectorAll('input, textarea, select, button')) {
        control.disabled = true;
      }
    }
    for (const [indice, esquerda] of rolagens) {
      const conteudo = $(`[data-documento="${indice}"] .documento-conteudo`);
      if (conteudo) conteudo.scrollLeft = esquerda;
    }
    this.ajustarFolha();
    if (foco) {
      $(`[data-p="${foco}"]`)?.focus({ preventScroll: true });
      window.scrollTo(0, scrollY);
    }
  }

  ajustarFolha() {
    const mobile = window.matchMedia('(max-width: 640px)').matches;
    for (const visualizador of $('#doc').querySelectorAll('.visualizador')) {
      visualizador.style.zoom = '1';
      if (mobile) continue;
      const folha = visualizador.querySelector('.lancamento, .folha-diario');
      if (!folha) continue;
      const largura = parseFloat(getComputedStyle(folha).width);
      const disponivel = document.documentElement.clientWidth - 64;
      visualizador.style.zoom = String(Math.max(0.1, disponivel / largura));
    }
  }

  observarAtividades() {
    if (this.access.role !== 'admin') return;
    void this.carregarProfessores();
    this.unsubscribeAtividades = this.repo.observarAtividades(
      atividades => this.renderizarAtividades(atividades),
      error => {
        console.error('Não foi possível carregar o registro de atividades.', error);
        $('#estado-atividades').textContent = 'Não foi possível carregar as atividades. Verifique a conexão.';
      },
    );
  }

  async carregarProfessores() {
    try {
      this.professores = await this.repo.listarProfessores();
      this.renderizarSelecaoProfessores();
    } catch (error) {
      console.error('Não foi possível carregar a lista de professores.', error);
      $('#professor-diario').replaceChildren(new Option('Não foi possível carregar professores', ''));
      $('#visualizar-diario').disabled = true;
      $('#estado-visualizacao').textContent = 'Não foi possível carregar os professores. Verifique a conexão e as permissões.';
    }
  }

  renderizarSelecaoProfessores() {
    const select = $('#professor-diario');
    const selecionado = select.value;
    select.replaceChildren(new Option('Selecione um professor', ''));
    const atividadesPorUid = new Map(this.atividades.map(item => [item.actorUid, item]));
    for (const professor of [...this.professores].sort((a, b) => a.email.localeCompare(b.email, 'pt-BR'))) {
      const classe = SERIES.find(({ id }) => id === professor.classId)?.rotulo ?? professor.classId;
      const atividade = atividadesPorUid.get(professor.uid);
      const instante = dataAtividade(atividade?.createdAt);
      const ultimaAtividade = instante && !Number.isNaN(instante.getTime())
        ? new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(instante)
        : '';
      const sufixo = atividade
        ? ` — última atividade ${ultimaAtividade || 'registrada'}`
        : ' — ainda sem atividade';
      select.add(new Option(`${professor.email} — ${classe}${sufixo}`, professor.uid));
    }
    if (this.professores.some(({ uid }) => uid === selecionado)) select.value = selecionado;
    $('#visualizar-diario').disabled = !select.value;
  }

  async visualizarDiarioDoProfessor(uid) {
    if (this.access.role !== 'admin') return;
    const professor = this.professores.find(item => item.uid === uid);
    if (!professor) {
      $('#estado-visualizacao').textContent = 'Selecione um professor válido.';
      return;
    }

    const button = $('#visualizar-diario');
    button.disabled = true;
    $('#estado-visualizacao').textContent = `Carregando o diário de ${professor.email}…`;
    try {
      const diarios = await this.repo.carregarDiarios([professor.classId]);
      const estado = diarios.get(professor.classId);
      if (!estado) throw new Error('O diário da turma selecionada não foi retornado.');
      if (!this.visualizandoProfessor) this.anoVisaoGeral = this.ano;
      this.states.set(professor.classId, estado);
      this.visualizandoProfessor = professor;
      this.ano = professor.classId;
      this.usar(estado);
      this.configurarTurmas();
      this.render();
      const classe = SERIES.find(({ id }) => id === professor.classId)?.rotulo ?? professor.classId;
      const aviso = `Diário de ${professor.email} — ${classe}. Visualização somente leitura.`;
      $('#estado-visualizacao').textContent = `Visualizando o diário de ${professor.email} — ${classe}, em modo somente leitura.`;
      $('#texto-diario-professor').textContent = aviso;
      $('#diario-professor-aberto').hidden = false;
      $('#encerrar-visualizacao').hidden = false;
    } catch (error) {
      console.error('Não foi possível carregar o diário do professor.', error);
      $('#estado-visualizacao').textContent = 'Não foi possível carregar este diário. Verifique a conexão e tente novamente.';
    } finally {
      button.disabled = !$('#professor-diario').value;
    }
  }

  encerrarVisualizacaoProfessor() {
    if (!this.visualizandoProfessor) return;
    this.visualizandoProfessor = null;
    this.ano = this.anoVisaoGeral;
    this.usar(this.states.get(this.ano));
    this.configurarTurmas();
    this.render();
    $('#encerrar-visualizacao').hidden = true;
    $('#estado-visualizacao').textContent = '';
    $('#diario-professor-aberto').hidden = true;
    $('#texto-diario-professor').textContent = '';
  }

  renderizarAtividades(atividades) {
    this.atividades = atividades;
    this.renderizarSelecaoProfessores();
    const lista = $('#lista-atividades');
    lista.replaceChildren();
    if (!atividades.length) {
      $('#estado-atividades').textContent = 'Nenhuma atividade registrada ainda.';
      return;
    }
    const ordenadas = [...atividades].sort((a, b) =>
      (dataAtividade(b.createdAt)?.getTime() ?? 0) - (dataAtividade(a.createdAt)?.getTime() ?? 0));
    $('#estado-atividades').textContent = `Última atividade de ${atividades.length} contas.`;
    for (const atividade of ordenadas) {
      const classe = SERIES.find(({ id }) => id === atividade.classId)?.rotulo ?? 'Todas as turmas';
      const instante = dataAtividade(atividade.createdAt);
      const data = instante
        && !Number.isNaN(instante.getTime())
        ? new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(instante)
        : 'Registrando horário…';
      const campo = atividade.field ? ` — campo ${atividade.field}` : '';
      const item = document.createElement('li');
      item.textContent = `${atividade.actorEmail} — ${data} — ${classe} — ${ROTULOS_ACAO[atividade.action] ?? 'Atividade'}${campo}`;
      lista.append(item);
    }
  }

  eventos() {
    const { signal } = this.abortController;
    document.addEventListener('change', async event => {
      const el = event.target;
      if (el.id === 'professor-diario') {
        $('#visualizar-diario').disabled = !el.value;
      } else if (el.dataset.p) {
        const classId = this.ano;
        this.definir(el.dataset.p, el.value.trim());
        setTimeout(() => this.atualizar('edit', el.dataset.p, classId));
      } else if (el.dataset.falta) {
        return this.falta(el.dataset.falta);
      } else if (el.id === 'ano') {
        if (!this.states.has(el.value)) return;
        this.ano = el.value;
        this.usar(this.states.get(this.ano));
        this.render();
        return;
      } else if (el.id === 'bim') {
        this.bim = +el.value;
        this.render();
        return;
      } else if (el.id === 'aluno') {
        this.aluno = +el.value;
        this.render();
        return;
      } else if (el.id === 'modo') {
        this.estado.modo = el.value;
        this.atualizar('settings', 'modo');
      } else if (el.id === 'importar') {
        try {
          const destino = this.repo.isDemo
            ? 'A demonstração será atualizada apenas neste navegador.'
            : 'O backup será enviado ao Firestore para a turma selecionada.';
          if (!el.files[0] || !confirm(`${destino} Continuar?`)) return;
          const imported = this.schema.montar(JSON.parse(await el.files[0].text()));
          imported.turmas = { ...this.schema.padrao().turmas, [this.ano]: imported.turmas[this.ano] };
          this.states.set(this.ano, imported);
          this.usar(imported);
          await this.atualizar('backup-import', 'restauração');
        } catch (error) {
          console.error('Não foi possível restaurar o backup.', error);
          alert('Arquivo inválido ou não foi possível restaurar o backup.');
        } finally {
          el.value = '';
        }
      } else return;
    }, { signal });

    document.addEventListener('click', event => {
      const el = event.target;
      if (!el.closest('.acoes-saida')) $('.acoes-saida').open = false;
      if (el.id === 'visualizar-diario') {
        void this.visualizarDiarioDoProfessor($('#professor-diario').value);
      } else if (el.id === 'encerrar-visualizacao') {
        this.encerrarVisualizacaoProfessor();
      } else if (el.tagName === 'BUTTON' && el.dataset.falta) this.falta(el.dataset.falta);
      else if (el.id === 'imprimir') {
        $('.acoes-saida').open = false;
        window.print();
      } else if (el.id === 'exportar-planilha') {
        $('.acoes-saida').open = false;
        try { this.exportador.exportar(this.estado, this.turma, this.bim, this.calc); }
        catch (error) {
          console.error('Falha ao exportar a planilha do diário.', error);
          alert('Não foi possível exportar a planilha. Tente novamente.');
        }
      } else if (el.id === 'exportar') {
        this.schema.exportar({ ...this.estado, turmas: { [this.ano]: this.turma } });
      } else if (el.id === 'aplicar') {
        $('#lista').value.split('\n').map(nome => nome.trim()).filter(Boolean).slice(0, 25)
          .forEach((nome, i) => (this.turma.alunos[i].nome = nome));
        this.atualizar('edit', 'lista de alunos');
      } else if (el.id === 'tentar-salvar' && this.pendingSave) {
        const { acao, campo, classId } = this.pendingSave;
        this.atualizar(acao, campo, classId);
      }
    }, { signal });
  }

  falta(info) {
    const [indice, chave] = info.split('|'), aluno = this.turma.alunos[indice];
    aluno.ausencias[chave] = !aluno.ausencias[chave];
    this.atualizar('attendance', info);
  }

  dispose() {
    this.abortController.abort();
    this.unsubscribeAtividades?.();
  }
}

export { App };
