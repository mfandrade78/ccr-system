import { Documento, fmt } from './Documento.js';

export class Lancamento extends Documento {
  titulo = 'Lançamento';
  orientacao = 'portrait';

  render() {
    const bimestre = this.turma.bimestres[this.bim];
    const temFrequenciaRegistrada = [1, 2, 3, 4].some(bi => this.turma.aulasDadas(bi) > 0);
    return `<section class="lancamento">
      <div class="titulo-formulario">
        ${this.marcaEscola()}
        <label class="disciplina-identificacao">DISCIPLINA${this.campo('disciplina', this.app.estado.disciplina, 'class="campo-disciplina"')}</label>
      </div>
      <div class="identidade">
        ${this.identidade()}
        ${this.campoLinha('PROFESSOR(A)', 'professor')}
      </div>
      <div class="meta-bimestre lancamento-meta">
        <label>Aulas previstas ${this.campo(`turmas.${this.turma.ano}.bimestres.${this.bim}.previstas`, bimestre.previstas, 'type="number" min="0"')}</label>
        <label>Período de ${this.campo(`turmas.${this.turma.ano}.bimestres.${this.bim}.de`, bimestre.de, 'type="date"')} a ${this.campo(`turmas.${this.turma.ano}.bimestres.${this.bim}.ate`, bimestre.ate, 'type="date"')}</label>
        <label>Encerrado em ${this.campo(`turmas.${this.turma.ano}.bimestres.${this.bim}.encerrado`, bimestre.encerrado, 'type="date"')}</label>
      </div>
      <h2>LANÇAMENTO DE NOTAS</h2>
      <table class="tabela notas">
        <thead><tr>
          <th class="col-num">Nº</th><th class="col-aluno">ALUNO</th><th>Faltas<small>no bim.</small></th><th>%<small>freq. anual</small></th>
          <th>Freq.<small>atív. contínua</small></th><th>Sala<small>atív. contínua</small></th><th>Part.<small>atív. contínua</small></th>
          <th>Média<small>contínua</small></th><th>Proj.<small>prod. extra</small></th><th>Indiv.<small>prod. extra</small></th>
          <th>Média<small>extra</small></th><th>Prova</th><th>Média<small>bimestre</small></th>
        </tr></thead>
        <tbody>${this.linhas(25, (a, i) => {
          const r = this.calc.bimestre(a, this.bim);
          const p = `turmas.${this.turma.ano}.alunos.${i}`;
          const faltas = this.turma.faltas(a, this.bim);
          const faltasAno = [1, 2, 3, 4].reduce((total, bi) => total + this.turma.faltas(a, bi), 0);
          const frequencia = temFrequenciaRegistrada ? this.calc.frequencia(faltasAno) : null;
          return `<tr>
            <td>${this.num(i)}</td>
            <td>${this.campo(`${p}.nome`, a.nome, 'class="nome-aluno"')}</td>
            <td class="calculado">${faltas}</td><td class="calculado">${frequencia == null ? '' : `${frequencia}%`}</td>
            ${this.nota(p, 'freq', r.freq)}${this.nota(p, 'sala', r.sala)}${this.nota(p, 'part', r.part)}
            <td class="calculado">${fmt(r.continua)}</td>
            ${this.nota(p, 'proj', r.proj)}${this.nota(p, 'indiv', r.indiv)}
            <td class="calculado">${fmt(r.extra)}</td>${this.nota(p, 'prova', r.prova)}
            <td class="calculado destaque">${fmt(r.media)}</td>
          </tr>`;
        })}</tbody>
      </table>
      <div class="rodape-lancamento">
        <span>Pode colar uma lista de nomes:</span>
        <textarea id="lista" placeholder="Um nome por linha"></textarea>
        <button id="aplicar" type="button">Aplicar nomes</button>
      </div>
    </section>`;
  }

  identidade() {
    return `<div class="linha-identidade">
      <label>BIMESTRE ${this.campo(`turmas.${this.turma.ano}.bimestres.${this.bim}.bimestre`, this.bim, 'class="mini" readonly')}</label>
      <label>${this.turma.tipoEtapa.toUpperCase()} <span class="mini">${this.turma.rotulo}</span></label>
      <label>TURMA ${this.campo('turma', this.app.estado.turma, 'class="mini"')}</label>
      <label>TURNO ${this.campo('turno', this.app.estado.turno, 'class="mini"')}</label>
    </div>`;
  }

  campoLinha(rotulo, chave) {
    return `<div class="linha-professor"><span>${rotulo}</span>${this.campo(chave, this.app.estado[chave], 'class="campo-longo"')}</div>`;
  }

  nota(p, chave, valor) {
    return `<td>${this.campo(`${p}.notas.${this.bim}.${chave}`, valor ?? '', 'class="nota" inputmode="decimal"')}</td>`;
  }
}
