import { Aluno } from './Aluno.js';
import { Aula } from './Aula.js';

export const SERIES = [
  { id: 'infantil-i', rotulo: 'Infantil I' },
  { id: 'infantil-ii', rotulo: 'Infantil II' },
  { id: 'infantil-iii', rotulo: 'Infantil III' },
  { id: 'infantil-iv', rotulo: 'Infantil IV' },
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => ({ id: String(n), rotulo: `${n}º ano` })),
];

const ROTULOS = new Map(SERIES.map(({ id, rotulo }) => [id, rotulo]));

export class Turma {
  constructor(ano, d = {}) {
    this.ano = ano;
    this.rotulo = ROTULOS.get(String(ano)) ?? `${ano}º ano`;
    this.tipoEtapa = String(ano).startsWith('infantil-') ? 'Etapa' : 'Ano';
    this.alunos = Array.from({ length: 25 }, (_, i) => new Aluno(i + 1, d.alunos?.[i]));
    this.bimestres = {};
    for (const b of [1, 2, 3, 4]) {
      const s = d.bimestres?.[b] ?? {};
      this.bimestres[b] = {
        previstas: 20, de: '', ate: '', encerrado: '', ...s,
        aulas: Array.from({ length: 25 }, (_, i) => new Aula(s.aulas?.[i])),
      };
    }
  }
  /** Uma coluna por aula dada (aula dupla = 2 colunas). */
  colunas(b) {
    return this.bimestres[b].aulas.flatMap((a, i) =>
      a.data ? Array.from({ length: Number(a.qtd) || 0 }, (_, k) => ({ data: a.data, chave: `${b}-${i}-${k}` })) : []);
  }
  aulasDadas(b) { return this.colunas(b).length; }
  /** Usa a chamada; sem aulas lançadas, usa o valor digitado no boletim. */
  faltas(aluno, b) {
    const cols = this.colunas(b);
    if (!cols.length) return Number(aluno.manual[b]?.faltas) || 0;
    return cols.filter(c => aluno.ausencias[c.chave]).length;
  }
}