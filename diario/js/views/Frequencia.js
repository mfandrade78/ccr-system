import { Documento } from './Documento.js';

export class Frequencia extends Documento {
  titulo = 'Frequência';
  render() {
    const aulas = this.turma.bimestres[this.bim].aulas;
    const cols = aulas.map((a, i) => {
      const dataVisivel = /^\d{4}-\d{2}-\d{2}$/.test(a.data)
        ? `${a.data.slice(8, 10)}/${a.data.slice(5, 7)}`
        : '';
      return `<th>
        <span class="data-aula-controle${dataVisivel ? ' com-data' : ''}">
          ${this.campo(`turmas.${this.turma.ano}.bimestres.${this.bim}.aulas.${i}.data`, a.data, 'type="date" class="data-aula" aria-label="Data da aula"')}
          ${dataVisivel
            ? `<span class="data-aula-valor" aria-hidden="true">${dataVisivel}</span>`
            : '<span class="data-aula-seta" aria-hidden="true"></span>'}
        </span>
      </th>`;
    }).join('');
    return `<section class="folha-diario frequencia-folha">
      <header class="cabecalho-folha">${this.marcaEscola()}
      <h2>REGISTRO DE FREQUÊNCIA</h2><div class="dados-folha">${this.cabecalho()}</div></header>
      <div class="legenda">Presença: verde (P). Clique para registrar falta: vermelho (F).</div>
      <table class="tabela frequencia"><thead><tr><th>Nº</th><th>Aluno</th>${cols}<th>Total</th></tr></thead>
      <tbody>${this.linhas(25, (a, i) => `<tr><td>${this.num(i)}</td>
        <td>${this.campo(`turmas.${this.turma.ano}.alunos.${i}.nome`, a.nome, 'class="nome-aluno"')}</td>
        ${aulas.map((_, j) => {
          const ausente = a.ausencias[`${this.bim}-${j}-${0}`];
          return `<td><button type="button" class="falta ${ausente ? 'marcada' : 'presente'}" data-falta="${i}|${this.bim}-${j}-0" aria-label="${ausente ? 'Marcar presença' : 'Registrar falta'}" aria-pressed="${Boolean(ausente)}">${ausente ? 'F' : 'P'}</button></td>`;
        }).join('')}
        <td class="calculado">${this.turma.faltas(a, this.bim)}</td></tr>`)}</tbody></table>
    </section>`;
  }
}
