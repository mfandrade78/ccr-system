import { Repositorio } from './services/Repositorio.js';
import { CalculadoraNotas } from './services/CalculadoraNotas.js';
import { ExportadorPlanilha } from './services/ExportadorPlanilha.js';
import { Lancamento } from './views/Lancamento.js';
import { QuadroRendimento } from './views/QuadroRendimento.js';
import { ConteudoMinistrado } from './views/ConteudoMinistrado.js';
import { Frequencia } from './views/Frequencia.js';
import { Aproveitamento } from './views/Aproveitamento.js';
import { Canhoto } from './views/Canhoto.js';

const $ = s => document.querySelector(s);

class App {
  repo = new Repositorio();
  exportador = new ExportadorPlanilha();
  ano = '6'; bim = 4; aluno = 0; atual = 0;
  constructor() {
    this.usar(this.repo.carregar());
    this.docs = [Lancamento, QuadroRendimento, ConteudoMinistrado, Frequencia, Aproveitamento, Canhoto].map(C => new C(this));
    this.pagina = document.head.appendChild(document.createElement('style'));
    this.fitScale = null;
    this.fitOrientation = null;
    this.basePixelRatio = window.devicePixelRatio;
    window.addEventListener('resize', () => {
      this.ajustarFolha(window.devicePixelRatio === this.basePixelRatio);
    });
    this.eventos();
    this.render();
  }
  get turma() { return this.estado.turmas[this.ano]; }
  usar(estado) {
    this.estado = estado;
    this.calc = new CalculadoraNotas(estado);
    $('#modo').value = estado.modo;
  }
  definir(caminho, valor) {
    const chaves = caminho.split('.'), ultima = chaves.pop();
    chaves.reduce((o, k) => (o[k] ??= {}), this.estado)[ultima] = valor;
  }
  atualizar() { this.repo.salvar(this.estado); this.render(); }
  render() {
    const doc = this.docs[this.atual];
    const foco = document.activeElement?.dataset?.p;
    $('#abas').innerHTML = this.docs.map((d, i) => `<button data-aba="${i}" ${i === this.atual ? 'aria-current="page"' : ''}>${d.titulo}</button>`).join('');
    $('#doc').innerHTML = `<div class="visualizador ${doc.orientacao}">${doc.render()}</div>`;
    this.pagina.textContent = `@page{size:A4 ${doc.orientacao};margin:7mm}`;
    this.ajustarFolha(this.fitScale === null || (
      this.fitOrientation !== doc.orientacao && window.devicePixelRatio === this.basePixelRatio
    ));
    if (foco) $(`[data-p="${foco}"]`)?.focus();
  }
  ajustarFolha(recalcular = false) {
    const area = $('#doc');
    const folha = area.querySelector('.lancamento, .folha-diario');
    const visualizador = area.querySelector('.visualizador');
    if (!folha || !visualizador) return;

    if (window.matchMedia('(max-width: 640px)').matches) {
      visualizador.style.zoom = '1';
      area.style.minHeight = '';
      area.style.alignItems = '';
      return;
    }

    visualizador.style.zoom = '1';
    const cabecalho = document.querySelector('header.tela').getBoundingClientRect().height;
    area.style.minHeight = `${Math.max(0, window.innerHeight - cabecalho)}px`;
    if (recalcular) {
      const bounds = folha.getBoundingClientRect();
      const escalaLargura = (window.innerWidth - 48) / bounds.width;
      this.fitScale = Math.max(0.1, escalaLargura);
      this.fitOrientation = visualizador.classList.contains('portrait') ? 'portrait' : 'landscape';
    }
    visualizador.style.zoom = String(this.fitScale);
    area.style.alignItems = visualizador.getBoundingClientRect().height > area.clientHeight
      ? 'flex-start'
      : 'center';
  }
  eventos() {
    document.addEventListener('change', async e => {
      const el = e.target;
      if (el.dataset.p) this.definir(el.dataset.p, el.value.trim());
      else if (el.dataset.falta) return this.falta(el.dataset.falta);
      else if (el.id === 'ano') this.ano = el.value;
      else if (el.id === 'bim') this.bim = +el.value;
      else if (el.id === 'aluno') this.aluno = +el.value;
      else if (el.id === 'modo') this.estado.modo = el.value;
      else if (el.id === 'importar') {
        try { this.usar(this.repo.montar(JSON.parse(await el.files[0].text()))); }
        catch { return alert('Arquivo de backup inválido.'); }
      } else return;
      setTimeout(() => this.atualizar()); // deixa o foco passar ao próximo campo
    });
    document.addEventListener('click', e => {
      const el = e.target;
      if (!el.closest('.acoes-saida')) $('.acoes-saida').open = false;
      if (el.dataset.aba) { this.atual = +el.dataset.aba; this.render(); }
      else if (el.tagName === 'BUTTON' && el.dataset.falta) this.falta(el.dataset.falta);
      else if (el.id === 'imprimir') {
        $('.acoes-saida').open = false;
        window.print();
      } else if (el.id === 'exportar-planilha') {
        $('.acoes-saida').open = false;
        try { this.exportador.exportar(this.estado, this.turma, this.bim, this.calc); }
        catch (error) {
          console.error('Falha ao exportar a planilha do diário.', error);
          alert('Não foi possível exportar a planilha. Tente novamente.');
        }
      }
      else if (el.id === 'exportar') this.repo.exportar(this.estado);
      else if (el.id === 'aplicar') {
        $('#lista').value.split('\n').map(n => n.trim()).filter(Boolean).slice(0, 25)
          .forEach((n, i) => (this.turma.alunos[i].nome = n));
        this.atualizar();
      }
    });
  }
  falta(info) {
    const [i, chave] = info.split('|'), a = this.turma.alunos[i];
    a.ausencias[chave] = !a.ausencias[chave];
    this.atualizar();
  }
}
new App();