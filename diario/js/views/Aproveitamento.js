import { Documento, fmt } from './Documento.js';

export class Aproveitamento extends Documento {
  titulo = 'Aproveitamento';
  render() {
    return `<section class="folha-diario">
      <header class="cabecalho-folha"><div><strong>COLÉGIO CRISTO REDENTOR</strong><small>Diário de classe</small></div>
      <h2>APROVEITAMENTO BIMESTRAL</h2><div class="dados-folha">${this.cabecalho()}</div></header>
      <table class="tabela aproveitamento"><thead><tr><th>Nº</th><th>Aluno</th>
        <th>Média<br>contínua</th><th>Média<br>extra</th><th>Prova</th><th>Média do<br>bimestre</th><th>Total anual</th></tr></thead>
      <tbody>${this.linhas(25, (a, i) => {
        const b = this.calc.bimestre(a, this.bim);
        const anual = this.calc.anual(a);
        return `<tr><td>${this.num(i + 1)}</td>
          <td>${this.campo(`turmas.${this.turma.ano}.alunos.${i}.nome`, a.nome, 'class="nome-aluno"')}</td>
          <td class="calculado">${fmt(b.continua)}</td><td class="calculado">${fmt(b.extra)}</td>
          <td>${this.campo(`turmas.${this.turma.ano}.alunos.${i}.notas.${this.bim}.prova`, b.prova ?? '', 'class="nota"')}</td>
          <td class="calculado destaque">${fmt(b.media)}</td><td class="calculado">${fmt(anual.media)}</td></tr>`;
      })}</tbody></table>
    </section>`;
  }
}
