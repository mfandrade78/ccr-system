const num = v => (v === '' || v == null ? null : Number(String(v).replace(',', '.')));
const DIAS_LETIVOS_ANUAIS = 200;

export class CalculadoraNotas {
  constructor(estado) { this.estado = estado; }

  /** resto = fração de um décimo: 0.1 equivale a ,x1 e 0.51 a ,x51 */
  arredondar(v) {
    const limiar = this.estado.modo === 'planilha' ? 0.51 : 0.1;
    const x = v * 10, base = Math.floor(x + 1e-9);
    return (x - base >= limiar - 1e-9 ? base + 1 : base) / 10;
  }
  media(valores) {
    const n = valores.map(num);
    if (n.some(v => v === null || Number.isNaN(v))) return null;
    return this.arredondar(n.reduce((s, v) => s + v, 0) / n.length);
  }
  bimestre(aluno, b) {
    const n = aluno.notas[b] ?? {};
    const continua = this.media([n.freq, n.sala, n.part]);
    const extra = this.media([n.proj, n.indiv]);
    const final = this.media([continua, extra, n.prova]) ?? num(aluno.manual[b]?.media);
    return { ...n, continua, extra, media: final };
  }
  anual(aluno) {
    const notas = [1, 2, 3, 4].map(b => this.bimestre(aluno, b).media);
    if (notas.includes(null)) return { notas, total: null, media: null };
    const total = Math.round(notas.reduce((s, v) => s + v, 0) * 10) / 10;
    return { notas, total, media: this.arredondar(total / 4) };
  }
  frequencia(faltas) {
    return Math.max(0, Math.floor(((DIAS_LETIVOS_ANUAIS - faltas) / DIAS_LETIVOS_ANUAIS) * 100));
  }
}

export const fmt = v => (v === null || v === undefined ? '' : v.toFixed(1).replace('.', ','));