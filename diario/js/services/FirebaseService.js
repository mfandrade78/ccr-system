import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithRedirect,
  signOut,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { Repositorio } from './Repositorio.js';
import { SERIES } from '../models/Turma.js';

export class FirebaseService {
  constructor(config) {
    const app = initializeApp(config);
    this.auth = getAuth(app);
    this.db = getFirestore(app);
    this.schema = new Repositorio();
    this.revisions = new Map();
  }

  entrarComGoogle() {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    return signInWithRedirect(this.auth, provider);
  }

  sair() { return signOut(this.auth); }
  aoMudarAutenticacao(callback) { return onAuthStateChanged(this.auth, callback); }
  usuarioAtual() { return this.auth.currentUser; }

  async carregarPerfil(user) {
    const snapshot = await getDoc(doc(this.db, 'perfis', user.uid));
    return snapshot.exists() ? snapshot.data() : null;
  }

  async listarProfessores() {
    const snapshot = await getDocs(collection(this.db, 'perfis'));
    const classes = new Set(SERIES.map(({ id }) => id));
    return snapshot.docs.flatMap(item => {
      const profile = item.data();
      if (
        profile.role !== 'professor' ||
        profile.active !== true ||
        !Array.isArray(profile.classIds) ||
        profile.classIds.length !== 1 ||
        !classes.has(profile.classIds[0]) ||
        typeof profile.email !== 'string'
      ) return [];
      return [{ uid: item.id, email: profile.email, classId: profile.classIds[0] }];
    });
  }

  async carregarDiarios(classIds) {
    const entries = await Promise.all(classIds.map(async id => {
      const snapshot = await getDoc(doc(this.db, 'diarios', id));
      const saved = snapshot.exists() ? snapshot.data().estado : null;
      const state = this.schema.montar(saved || this.schema.padrao());
      this.revisions.set(id, snapshot.exists() ? snapshot.data().revision : 0);
      return [id, state];
    }));
    return new Map(entries);
  }

  async registrarAcesso(user, classId) {
    await setDoc(doc(this.db, 'atividade', user.uid), {
      actorUid: user.uid,
      actorEmail: user.email.toLowerCase(),
      classId,
      action: 'session-start',
      field: '',
      revision: 0,
      createdAt: serverTimestamp(),
    });
  }

  async salvarDiario(classId, state, user, action, field = '') {
    const journalRef = doc(this.db, 'diarios', classId);
    const activityRef = doc(this.db, 'atividade', user.uid);
    const expectedRevision = this.revisions.get(classId) ?? 0;
    const scopedState = {
      ...state,
      turmas: { [classId]: state.turmas[classId] },
    };

    await runTransaction(this.db, async transaction => {
      const current = await transaction.get(journalRef);
      const currentRevision = current.exists() ? current.data().revision : 0;
      if (currentRevision !== expectedRevision) {
        const error = new Error('Este diário foi alterado em outra sessão.');
        error.code = 'journal/conflict';
        throw error;
      }
      const revision = expectedRevision + 1;
      transaction.set(journalRef, {
        estado: scopedState,
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
        revision,
      });
      transaction.set(activityRef, {
        actorUid: user.uid,
        actorEmail: user.email.toLowerCase(),
        classId,
        action,
        field: String(field).slice(0, 300),
        revision,
        createdAt: serverTimestamp(),
      });
    });
    this.revisions.set(classId, expectedRevision + 1);
  }

  observarAtividades(onData, onError) {
    return onSnapshot(collection(this.db, 'atividade'), snapshot => {
      onData(snapshot.docs.map(item => ({ id: item.id, ...item.data() })));
    }, onError);
  }
}
