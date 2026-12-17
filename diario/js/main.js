import { resolverAcesso } from './auth/permissions.js';
import { firebaseConfig, firebaseConfigured } from './firebase-config.js';
import { SERIES } from './models/Turma.js';
import { App } from './App.js';

const $ = selector => document.querySelector(selector);
const setupScreen = $('#configuracao-firebase');
const loginScreen = $('#tela-login');
const appScreen = $('#aplicacao');
const loginMessage = $('#mensagem-login');
const loginButton = $('#entrar-google');
const loginSignOutButton = $('#sair-login');
const retryButton = $('#tentar-login-novamente');
let sairDaAplicacao = () => {};

$('#sair-aplicacao').addEventListener('click', () => sairDaAplicacao());

function mostrarLogin(message, signedIn = false) {
  setupScreen.hidden = true;
  appScreen.hidden = true;
  loginScreen.hidden = false;
  loginMessage.textContent = message;
  loginButton.hidden = signedIn;
  loginSignOutButton.hidden = !signedIn;
  retryButton.hidden = !signedIn;
}

if (!firebaseConfigured) {
  setupScreen.hidden = false;
  let demoApp = null;

  async function voltarAoModoApresentacao() {
    demoApp?.dispose();
    demoApp = null;
    appScreen.hidden = true;
    $('#selo-demo').hidden = true;
    $('#mensagem-demo').textContent = '';
    setupScreen.hidden = false;
  }

  async function iniciarDemo(role) {
    const buttons = [$('#demo-professor'), $('#demo-secretaria')];
    buttons.forEach(button => { button.disabled = true; });
    $('#mensagem-demo').textContent = 'Preparando dados fictícios…';
    try {
      const { DemoService } = await import('./services/DemoService.js');
      const service = new DemoService();
      const classId = role === 'admin' ? 'all' : $('#demo-turma').value;
      const classIds = role === 'admin' ? SERIES.map(({ id }) => id) : [classId];
      const user = role === 'admin'
        ? { uid: 'demo-secretaria', email: 'secretaria@demonstracao.invalid' }
        : { uid: `demo-professor-${classId}`, email: `professor.${classId}@demonstracao.invalid` };
      const access = { role, classIds };
      const states = await service.carregarDiarios(classIds);
      await service.registrarAcesso(user, classId);
      demoApp = new App({ service, user, access, states });
      $('#selo-demo').hidden = false;
      setupScreen.hidden = true;
      appScreen.hidden = false;
      sairDaAplicacao = voltarAoModoApresentacao;
    } catch (error) {
      console.error('Não foi possível iniciar o modo de demonstração.', error);
      $('#mensagem-demo').textContent = 'Não foi possível abrir a demonstração. Tente limpar os dados locais e iniciar novamente.';
    } finally {
      buttons.forEach(button => { button.disabled = false; });
    }
  }

  $('#demo-professor').addEventListener('click', () => iniciarDemo('professor'));
  $('#demo-secretaria').addEventListener('click', () => iniciarDemo('admin'));
  $('#limpar-demo').addEventListener('click', async () => {
    if (!confirm('Apagar somente os dados fictícios salvos neste navegador?')) return;
    try {
      const { DemoService } = await import('./services/DemoService.js');
      DemoService.limpar();
      $('#mensagem-demo').textContent = 'Dados da demonstração apagados. Ao entrar novamente, os exemplos serão recriados.';
    } catch (error) {
      console.error('Não foi possível limpar os dados da demonstração.', error);
      $('#mensagem-demo').textContent = 'Não foi possível limpar os dados da demonstração.';
    }
  });
} else {
  $('#demo-acesso').hidden = true;
  try {
    const { FirebaseService } = await import('./services/FirebaseService.js');
    const service = new FirebaseService(firebaseConfig);
    let activeApp = null;
    let activeUid = null;
    let processingUid = null;

    async function encerrarSessao() {
      try {
        await service.sair();
      } catch (error) {
        console.error('Não foi possível encerrar a sessão.', error);
        const message = 'Não foi possível encerrar a sessão. Verifique a conexão e tente novamente.';
        if (appScreen.hidden) loginMessage.textContent = message;
        else $('#estado-sincronizacao').textContent = message;
      }
    }

    async function iniciarAplicacao(user) {
      if (!user || processingUid === user.uid || activeUid === user.uid) return;
      processingUid = user.uid;
      try {
        const profile = await service.carregarPerfil(user);
        const access = resolverAcesso(user, profile);
        if (!access) {
          mostrarLogin('Conta sem autorização ativa. Peça à secretaria para cadastrar seu perfil no Firebase.', true);
          return;
        }

        const states = await service.carregarDiarios(access.classIds);
        await service.registrarAcesso(user, access.role === 'admin' ? 'all' : access.classIds[0]);
        activeApp = new App({ service, user, access, states });
        activeUid = user.uid;
        setupScreen.hidden = true;
        loginScreen.hidden = true;
        appScreen.hidden = false;
      } catch (error) {
        console.error('Não foi possível iniciar o diário autenticado.', error);
        mostrarLogin('Não foi possível carregar o diário com segurança. Verifique a configuração Firebase e as regras publicadas e tente novamente.', true);
      } finally {
        processingUid = null;
      }
    }

    loginButton.addEventListener('click', async () => {
      loginButton.disabled = true;
      loginMessage.textContent = 'Abrindo o acesso seguro do Google…';
      try {
        await service.entrarComGoogle();
      } catch (error) {
        console.error('Falha ao iniciar o login Google.', error);
        loginMessage.textContent = 'Não foi possível iniciar o login. Verifique se o domínio do site está autorizado no Firebase.';
        loginButton.disabled = false;
      }
    });
    loginSignOutButton.addEventListener('click', encerrarSessao);
    retryButton.addEventListener('click', () => iniciarAplicacao(service.usuarioAtual()));
    sairDaAplicacao = encerrarSessao;

    service.aoMudarAutenticacao(user => {
      if (!user) {
        activeApp?.dispose();
        activeApp = null;
        activeUid = null;
        mostrarLogin('Entre com a conta Google autorizada pela secretaria.');
        return;
      }
      void iniciarAplicacao(user);
    });
    mostrarLogin('Entre com a conta Google autorizada pela secretaria.');
  } catch (error) {
    console.error('Falha ao inicializar a integração Firebase.', error);
    setupScreen.hidden = false;
  }
}
