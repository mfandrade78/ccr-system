export class Aula {
  constructor(d = {}) {
    this.data = d.data ?? '';
    this.qtd = d.qtd ?? 1;
    this.conteudo = d.conteudo ?? '';
  }
}
