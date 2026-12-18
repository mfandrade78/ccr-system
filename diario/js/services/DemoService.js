import { SERIES, Turma } from '../models/Turma.js';
import { Repositorio } from './Repositorio.js';

const DEMO_KEY = 'ccr-diario-demo-v1';
const DATAS_DEMO = ['2026-10-05', '2026-10-12', '2026-10-19', '2026-10-26', '2026-11-02'];

export class DemoService {
  isDemo = true;

  constructor() {
    this.schema = new Repositorio();
    this.subscribers = new Set();
    const saved = localStorage.getItem(DEMO_KEY);
    this.data = saved ? JSON.parse(saved) : this.criarDemonstracao();
    if (!this.data.diarios || !this.data.atividades) {
      throw new Error('Os dados locais da demonstração estão inválidos.');
    }
    if (!saved) this.gravar();
  }

  estadoPadrao(classId) {
    const state = {
      modo: 'exemplo',
      escola: 'COLÉGIO CRISTO REDENTOR',
      disciplina: 'Matemática',
      professor: 'Professor(a) demonstrativo',
      turma: 'TURMA DEMONSTRAÇÃO',
      turno: 'VESPERTINO',
      turmas: { [classId]: new Turma(classId) },
    };
    const turma = state.turmas[classId];
    turma.bimestres[4].de = '2026-10-01';
    turma.bimestres[4].ate = '2026-11-30';
    turma.bimestres[4].encerrado = '2026-11-30';
    for (let i = 0; i < DATAS_DEMO.length; i += 1) {
      turma.bimestres[4].aulas[i].data = DATAS_DEMO[i];
      turma.bimestres[4].aulas[i].conteudo = [
        'Números racionais e frações',
        'Operações com números decimais',
        'Resolução de problemas',
        'Geometria: perímetro e área',
        'Revisão e atividades de consolidação',
      ][i];
    }
    for (let i = 0; i < 5; i += 1) {
      const aluno = turma.alunos[i];
      aluno.nome = `Aluno demonstrativo ${String(i + 1).padStart(2, '0')}`;
      for (let bim = 1; bim <= 4; bim += 1) {
        aluno.notas[bim] = {
          freq: 7 + (i % 3) * 0.5,
          sala: 8,
          part: 8 + (i % 2) * 0.5,
          proj: 7.5 + (i % 2) * 0.5,
          indiv: 8,
          prova: 7.5 + (i % 3) * 0.5,
        };
      }
    }
    turma.alunos[0].ausencias['4-1-0'] = true;
    turma.alunos[2].ausencias['4-3-0'] = true;
    return state;
  }

  criarDemonstracao() {
    const diarios = {};
    for (const { id } of SERIES) {
      diarios[id] = this.estadoPadrao(id);
    }
    return { diarios, atividades: {} };
  }

  gravar() {
    localStorage.setItem(DEMO_KEY, JSON.stringify(this.data));
  }

  async carregarDiarios(classIds) {
    return new Map(classIds.map(id => [
      id,
      this.schema.montar(this.data.diarios[id] || this.estadoPadrao(id)),
    ]));
  }

  async listarProfessores() {
    return SERIES.map(({ id }) => ({
      uid: `demo-professor-${id}`,
      email: `professor.${id}@demonstracao.invalid`,
      classId: id,
    }));
  }

  atualizarAtividade(user, classId, action, field = '') {
    this.data.atividades[user.uid] = {
      actorUid: user.uid,
      actorEmail: user.email,
      classId,
      action,
      field: String(field).slice(0, 300),
      revision: 0,
      createdAt: new Date().toISOString(),
    };
    this.gravar();
    for (const callback of this.subscribers) callback(this.listarAtividades());
  }

  async registrarAcesso(user, classId) {
    this.atualizarAtividade(user, classId, 'session-start');
  }

  async salvarDiario(classId, state, user, action, field = '') {
    if (!SERIES.some(({ id }) => id === classId)) {
      throw new Error('Turma de demonstração inválida.');
    }
    this.data.diarios[classId] = {
      ...state,
      turmas: { [classId]: state.turmas[classId] },
    };
    this.atualizarAtividade(user, classId, action, field);
  }

  listarAtividades() {
    return Object.values(this.data.atividades);
  }

  observarAtividades(onData) {
    this.subscribers.add(onData);
    onData(this.listarAtividades());
    return () => this.subscribers.delete(onData);
  }

  static limpar() {
    localStorage.removeItem(DEMO_KEY);
  }
}
