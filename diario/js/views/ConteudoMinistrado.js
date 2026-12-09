import { Documento } from './Documento.js';

export class ConteudoMinistrado extends Documento {
  titulo = 'Conteúdo ministrado';
  render() {
    const aulas = this.turma.bimestres[this.bim].aulas;
    return `<section class="folha-diario">
      ${this.cabecalhoConteudo()}
      <table class="tabela conteudo"><thead><tr><th>Data</th><th>Aula</th><th>Conteúdo ministrado</th></tr></thead>
      <tbody>${aulas.map((a, i) => `<tr>
        <td>${this.campo(`turmas.${this.turma.ano}.bimestres.${this.bim}.aulas.${i}.data`, a.data, 'type="date"')}</td>
        <td>${this.campo(`turmas.${this.turma.ano}.bimestres.${this.bim}.aulas.${i}.qtd`, a.qtd, 'type="number" min="1" max="3" class="aula-qtd"')}</td>
        <td>${this.campo(`turmas.${this.turma.ano}.bimestres.${this.bim}.aulas.${i}.conteudo`, a.conteudo, 'class="conteudo-aula"')}</td>
      </tr>`).join('')}</tbody></table>
    </section>`;
  }
  cabecalhoConteudo() {
    return `<header class="cabecalho-folha"><div><strong>COLÉGIO CRISTO REDENTOR</strong><small>Diário de classe</small></div>
      <h2>CONTEÚDO MINISTRADO</h2><div class="dados-folha">${this.cabecalho()}</div></header>`;
  }
}
