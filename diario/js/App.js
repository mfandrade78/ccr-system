import { Repositorio } from './services/Repositorio.js';
import { CalculadoraNotas } from './services/CalculadoraNotas.js';
import { ExportadorPlanilha } from './services/ExportadorPlanilha.js';
import { Lancamento } from './views/Lancamento.js';
import { ConteudoMinistrado } from './views/ConteudoMinistrado.js';
import { Frequencia } from './views/Frequencia.js';
import { Canhoto } from './views/Canhoto.js';

const $ = s => document.querySelector(s);

class App {
  repo = new Repositorio();
  exportador = new ExportadorPlanilha();
  ano = '6'; bim = 4; aluno = 0;
  constructor() {
    this.usar(this.repo.carregar());
    this.docs = [Lancamento, ConteudoMinistrado, Frequencia, Canhoto].map(C => new C(this));
    window.addEventListener('resize', () => this.ajustarFolha());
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
    const foco = document.activeElement?.dataset?.p;
    const abertos = new Set([...$('#doc').querySelectorAll('details[open]')].map(el => el.dataset.documento));
    const rolagens = new Map([...$('#doc').querySelectorAll('.documento-conteudo')].map((el, i) => [String(i), el.scrollLeft]));
    const scrollY = window.scrollY;
    $('#doc').innerHTML = this.docs.map((doc, i) => `
      <details class="secao-documento" data-documento="${i}" ${abertos.has(String(i)) ? 'open' : ''}>
        <summary>${doc.titulo}</summary>
        <div class="documento-conteudo">
          <div class="visualizador ${doc.orientacao}">${doc.render()}</div>
        </div>
      </details>`).join('');
    for (const [indice, esquerda] of rolagens) {
      const conteudo = $(`[data-documento="${indice}"] .documento-conteudo`);
      if (conteudo) conteudo.scrollLeft = esquerda;
    }
    this.ajustarFolha();
    if (foco) {
      $(`[data-p="${foco}"]`)?.focus({ preventScroll: true });
      window.scrollTo(0, scrollY);
    }
  }
  ajustarFolha() {
    const area = $('#doc');
    const mobile = window.matchMedia('(max-width: 640px)').matches;
    for (const visualizador of area.querySelectorAll('.visualizador')) {
      visualizador.style.zoom = '1';
      if (mobile) continue;
      const folha = visualizador.querySelector('.lancamento, .folha-diario');
      if (!folha) continue;
      const largura = parseFloat(getComputedStyle(folha).width);
      const disponivel = document.documentElement.clientWidth - 64;
      visualizador.style.zoom = String(Math.max(0.1, disponivel / largura));
    }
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
      if (el.tagName === 'BUTTON' && el.dataset.falta) this.falta(el.dataset.falta);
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