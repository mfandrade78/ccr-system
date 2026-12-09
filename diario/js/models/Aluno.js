export class Aluno {
  constructor(numero, d = {}) {
    this.numero = numero;
    this.nome = d.nome ?? '';
    this.notas = d.notas ?? {};
    this.manual = d.manual ?? {};
    this.ausencias = d.ausencias ?? {};
  }
}
