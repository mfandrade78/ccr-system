import { Documento, fmt } from './Documento.js';

export class Canhoto extends Documento {
  titulo = 'Canhoto';
  render() {
    return `<section class="folha-diario canhoto-folha">
      <header class="cabecalho-folha"><div><strong>COLÉGIO CRISTO REDENTOR</strong><small>Diário de classe</small></div>
      <h2>CANHOTO / RESUMO FINAL</h2><div class="dados-folha">${this.cabecalho()}</div></header>
      <table class="tabela canhoto"><thead><tr><th>Nº</th><th>Aluno</th><th>1º</th><th>2º</th><th>3º</th><th>4º</th><th>Total</th><th>Média anual</th></tr></thead>
      <tbody>${this.linhas(25, (a, i) => {
        const anual = this.calc.anual(a);
        return `<tr><td>${this.num(i + 1)}</td>
          <td>${this.campo(`turmas.${this.turma.ano}.alunos.${i}.nome`, a.nome, 'class="nome-aluno"')}</td>
          ${anual.notas.map(v => `<td class="calculado">${fmt(v)}</td>`).join('')}
          <td class="calculado">${fmt(anual.total)}</td><td class="calculado destaque">${fmt(anual.media)}</td></tr>`;
      })}</tbody></table>
      <div class="assinaturas"><div>Professor(a): ______________________________</div><div>Coordenação: ______________________________</div></div>
    </section>`;
  }
}
