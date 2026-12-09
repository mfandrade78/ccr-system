import { Turma } from '../models/Turma.js';

export class Repositorio {
  chave = 'ccr-diario-v1';

  padrao() {
    const turmas = {};
    for (const ano of [6, 7, 8, 9]) turmas[ano] = new Turma(ano);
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

  carregar() {
    try {
      const salvo = JSON.parse(localStorage.getItem(this.chave));
      if (salvo) return this.montar(salvo);
    } catch {}
    return this.padrao();
  }

  montar(d) {
    const base = this.padrao();
    const estado = { ...base, ...d, turmas: base.turmas };
    for (const ano of [6, 7, 8, 9]) {
      estado.turmas[ano] = new Turma(ano, d.turmas?.[ano]);
    }
    return estado;
  }

  salvar(estado) {
    localStorage.setItem(this.chave, JSON.stringify(estado));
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
