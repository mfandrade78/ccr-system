import { Documento } from './Documento.js';

export class Frequencia extends Documento {
  titulo = 'Frequência';
  render() {
    const aulas = this.turma.bimestres[this.bim].aulas;
    const cols = aulas.map((a, i) => `<th>
      ${this.campo(`turmas.${this.turma.ano}.bimestres.${this.bim}.aulas.${i}.data`, a.data, 'type="date" class="data-aula"')}
      <small>${this.campo(`turmas.${this.turma.ano}.bimestres.${this.bim}.aulas.${i}.qtd`, a.qtd, 'type="number" min="1" max="3" class="aula-qtd"')}</small>
    </th>`).join('');
    return `<section class="folha-diario frequencia-folha">
      <header class="cabecalho-folha"><div><strong>COLÉGIO CRISTO REDENTOR</strong><small>Diário de classe</small></div>
      <h2>REGISTRO DE FREQUÊNCIA</h2><div class="dados-folha">${this.cabecalho()}</div></header>
      <div class="legenda">Clique no quadrado para marcar falta.</div>
      <table class="tabela frequencia"><thead><tr><th>Nº</th><th>Aluno</th>${cols}<th>Total</th></tr></thead>
      <tbody>${this.linhas(25, (a, i) => `<tr><td>${this.num(i + 1)}</td>
        <td>${this.campo(`turmas.${this.turma.ano}.alunos.${i}.nome`, a.nome, 'class="nome-aluno"')}</td>
        ${aulas.map((_, j) => {
          const ausente = a.ausencias[`${this.bim}-${j}-${0}`];
          return `<td><button type="button" class="falta ${ausente ? 'marcada' : ''}" data-falta="${i}|${this.bim}-${j}-0" aria-label="Alternar falta">${ausente ? 'F' : ''}</button></td>`;
        }).join('')}
        <td class="calculado">${this.turma.faltas(a, this.bim)}</td></tr>`).join('')}</tbody></table>
    </section>`;
  }
}
