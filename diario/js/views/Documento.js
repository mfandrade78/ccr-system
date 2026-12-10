const esc = v => String(v ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

/** Classe base: cada documento implementa render(). */
export class Documento {
  orientacao = 'landscape';
  constructor(app) { this.app = app; }
  get turma() { return this.app.turma; }
  get bim() { return this.app.bim; }
  get calc() { return this.app.calc; }
  marcaEscola() {
    return `<div class="marca-escola"><img src="assets/logo-ccr.png" alt="">
      <div><strong>COLÉGIO CRISTO REDENTOR</strong><small>Diário de classe</small></div>
    </div>`;
  }
  /** caminho começa em "estado", ex.: turmas.6.alunos.0.nome */
  campo(caminho, valor, extra = '') {
    return `<input data-p="${caminho}" value="${esc(valor)}" ${extra}>`;
  }
  base(resto) { return `turmas.${this.turma.ano}.${resto}`; }
  linhas(n, fn) { return this.turma.alunos.slice(0, n).map(fn).join(''); }
  num(i) { return String(i + 1).padStart(2, '0'); }
  cabecalho() {
    return `<div class="linha"><b>Bimestre: ${this.bim}º</b><b>${this.turma.tipoEtapa}: ${this.turma.rotulo}</b><b>Turma: ÚNICA</b><b>Turno: VESPERTINO</b></div>`;
  }
}

export const fmt = v => (v === null || v === undefined ? '' : Number(v).toFixed(1).replace('.', ','));