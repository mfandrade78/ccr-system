import { Documento, fmt } from './Documento.js';

export class QuadroRendimento extends Documento {
  titulo = 'Quadro de rendimento';
  render() {
    const b = this.turma.bimestres[this.bim];
    const temFrequenciaRegistrada = [1, 2, 3, 4].some(bi => this.turma.aulasDadas(bi) > 0);
    return `<section class="folha-diario">
      ${this.cabecalhoFolha('QUADRO DE RENDIMENTO')}
      <div class="meta-bimestre">
        <label>Aulas previstas ${this.campo(`turmas.${this.turma.ano}.bimestres.${this.bim}.previstas`, b.previstas, 'type="number"')}</label>
        <label>Período de ${this.campo(`turmas.${this.turma.ano}.bimestres.${this.bim}.de`, b.de, 'type="date"')} a ${this.campo(`turmas.${this.turma.ano}.bimestres.${this.bim}.ate`, b.ate, 'type="date"')}</label>
        <label>Encerrado em ${this.campo(`turmas.${this.turma.ano}.bimestres.${this.bim}.encerrado`, b.encerrado, 'type="date"')}</label>
      </div>
      <table class="tabela rendimento"><thead><tr><th>Nº</th><th>Nome do aluno</th>
        <th>Faltas no bim.</th><th>% freq. anual</th><th>Média</th><th>Resultado</th></tr></thead>
        <tbody>${this.linhas(25, (a, i) => {
          const faltas = this.turma.faltas(a, this.bim);
          const faltasAno = [1, 2, 3, 4].reduce((total, bi) => total + this.turma.faltas(a, bi), 0);
          const pct = temFrequenciaRegistrada ? this.calc.frequencia(faltasAno) : null;
          const media = this.calc.bimestre(a, this.bim).media;
          const resultado = media == null ? '' : media >= 7 ? 'Aprovado' : 'Pendente';
          return `<tr><td>${this.num(i)}</td><td>${this.campo(`turmas.${this.turma.ano}.alunos.${i}.nome`, a.nome, 'class="nome-aluno"')}</td>
            <td class="calculado">${faltas}</td><td class="calculado">${pct == null ? '' : pct + '%'}</td>
            <td class="calculado">${fmt(media)}</td><td class="calculado">${resultado}</td></tr>`;
        })}</tbody></table>
    </section>`;
  }

  cabecalhoFolha(titulo) {
    return `<header class="cabecalho-folha">${this.marcaEscola()}
      <h2>${titulo}</h2><div class="dados-folha">${this.cabecalho()}</div></header>`;
  }
}
