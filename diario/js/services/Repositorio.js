import { SERIES, Turma } from '../models/Turma.js';

export class Repositorio {
  padrao() {
    const turmas = {};
    for (const { id } of SERIES) turmas[id] = new Turma(id);
    return {
      modo: 'exemplo',
      escola: 'COLÉGIO CRISTO REDENTOR',
      disciplina: '',
      professor: '',
      turma: 'ÚNICA',
      turno: 'VESPERTINO',
      turmas,
    };
  }

  montar(d) {
    const base = this.padrao();
    const estado = { ...base, ...d, turmas: base.turmas };
    for (const { id } of SERIES) {
      estado.turmas[id] = new Turma(id, d.turmas?.[id]);
    }
    return estado;
  }

  exportar(estado) {
    const blob = new Blob([JSON.stringify(estado, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'backup-diario.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
