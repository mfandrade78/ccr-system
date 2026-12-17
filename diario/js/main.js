import { resolverAcesso } from './auth/permissions.js';
import { firebaseConfig, firebaseConfigured } from './firebase-config.js';
import { App } from './App.js';

const $ = selector => document.querySelector(selector);
const setupScreen = $('#configuracao-firebase');
const loginScreen = $('#tela-login');
const appScreen = $('#aplicacao');
const loginMessage = $('#mensagem-login');
const loginButton = $('#entrar-google');
const loginSignOutButton = $('#sair-login');
const retryButton = $('#tentar-login-novamente');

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
} else {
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
    $('#sair-aplicacao').addEventListener('click', encerrarSessao);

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
