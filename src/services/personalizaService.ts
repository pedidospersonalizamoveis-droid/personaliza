import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  PERMISSOES_ADMIN,
  PERMISSOES_ANALISE,
  PERMISSOES_COMERCIAL,
  PERMISSOES_OPERACIONAL,
} from '../data/demoData';
import { auth, db, googleProvider, isFirebaseConfigured, storage } from '../lib/firebase';
import {
  AnexoProduto,
  CategoriaCadastro,
  HistoricoMovimentacao,
  ItemCadastro,
  NotificacaoSistema,
  Pedido,
  UsuarioSistema,
} from '../types/personaliza';

function limparUndefined<T>(valor: T): T {
  if (Array.isArray(valor)) {
    return valor.map((item) => limparUndefined(item)) as unknown as T;
  }
  if (valor !== null && typeof valor === 'object') {
    const limpo: Record<string, unknown> = {};
    for (const [chave, val] of Object.entries(valor)) {
      if (val !== undefined) {
        limpo[chave] = limparUndefined(val);
      }
    }
    return limpo as T;
  }
  return valor;
}

function obterPermissoesPorPerfil(perfil?: string): UsuarioSistema['permissoes'] {
  const normalizado = String(perfil || '').trim().toUpperCase();
  if (normalizado === 'ADMIN') return { ...PERMISSOES_ADMIN };
  if (normalizado === 'OPERACIONAL') return { ...PERMISSOES_OPERACIONAL };
  if (normalizado === 'ANALISE_TECNICA') return { ...PERMISSOES_ANALISE };
  return { ...PERMISSOES_COMERCIAL };
}

function normalizarUsuario(dados: UsuarioSistema, emailChave: string): UsuarioSistema {
  const email = emailChave.trim().toLowerCase();
  const base = obterPermissoesPorPerfil(dados.perfil);
  const temPermissoesValidas =
    dados.permissoes && typeof dados.permissoes.pedidos === 'boolean';

  return {
    ...dados,
    email,
    permissoes: temPermissoesValidas
      ? { ...base, ...dados.permissoes }
      : base,
  };
}

// --- Autenticação ---

export async function autenticarComGoogle(): Promise<string> {
  if (!isFirebaseConfigured || !auth || !googleProvider) {
    throw new Error('Firebase não configurado. Use o Modo Demonstração ou configure o .env.');
  }
  const cred = await signInWithPopup(auth, googleProvider);
  const email = cred.user.email?.trim().toLowerCase();
  if (!email) throw new Error('Conta Google sem e-mail válido.');
  return email;
}

export async function autenticarComEmailSenha(email: string, senha: string): Promise<string> {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Firebase não configurado.');
  }
  const cred = await signInWithEmailAndPassword(auth, email.trim(), senha);
  const userEmail = cred.user.email?.trim().toLowerCase();
  if (!userEmail) throw new Error('E-mail inválido.');
  return userEmail;
}

export async function encerrarSessaoFirebase(): Promise<void> {
  if (auth) {
    await signOut(auth);
  }
}

// --- Usuários ---

export async function buscarUsuarioAutorizado(email: string): Promise<UsuarioSistema | null> {
  if (!db) return null;
  const emailNormalizado = email.trim().toLowerCase();
  const snap = await getDoc(doc(db, 'usuarios', emailNormalizado));
  if (!snap.exists()) return null;

  const dados = snap.data() as UsuarioSistema;
  if (!dados.ativo) return null;

  return normalizarUsuario(dados, emailNormalizado);
}

export function observarUsuarioAtual(
  email: string,
  callback: (usuario: UsuarioSistema | null) => void
) {
  if (!db || !email) return () => {};
  const emailNormalizado = email.trim().toLowerCase();
  return onSnapshot(
    doc(db, 'usuarios', emailNormalizado),
    (snap) => {
      if (!snap.exists()) {
        callback(null);
        return;
      }
      const dados = snap.data() as UsuarioSistema;
      callback(normalizarUsuario(dados, emailNormalizado));
    },
    (err) => console.error('Erro ao observar usuário atual:', err)
  );
}

export function observarUsuarios(callback: (lista: UsuarioSistema[]) => void) {
  if (!db) return () => {};
  return onSnapshot(
    collection(db, 'usuarios'),
    (snap) => {
      const lista = snap.docs.map((d) =>
        normalizarUsuario(d.data() as UsuarioSistema, d.id)
      );
      callback(lista);
    },
    (err) => console.error('Erro ao observar usuários:', err)
  );
}

export async function salvarUsuarioAutorizado(
  usuario: UsuarioSistema,
  emailAnterior?: string
): Promise<void> {
  if (!db) return;
  const chave = usuario.email.trim().toLowerCase();
  if (!chave) throw new Error('Informe um endereço Gmail válido.');

  const usuarioSeguro = limparUndefined(normalizarUsuario(usuario, chave));
  await setDoc(
    doc(db, 'usuarios', chave),
    {
      ...usuarioSeguro,
      atualizadoEm: serverTimestamp(),
    },
    { merge: true }
  );

  const anterior = (emailAnterior || '').trim().toLowerCase();
  if (anterior && anterior !== chave) {
    try {
      await deleteDoc(doc(db, 'usuarios', anterior));
    } catch (err) {
      console.error('Erro ao remover e-mail anterior:', err);
    }
  }
}

// --- Pedidos ---

export function observarPedidos(callback: (lista: Pedido[]) => void) {
  if (!db) return () => {};
  const q = query(collection(db, 'pedidos'), orderBy('criadoEm', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      const lista = snap.docs.map((d) => ({
        ...(d.data() as Pedido),
        id: d.id,
      }));
      callback(lista);
    },
    (err) => console.error('Erro ao observar pedidos:', err)
  );
}

export async function salvarPedidoFirebase(pedido: Pedido): Promise<string> {
  if (!db) return pedido.id;
  const dadosLimpos = limparUndefined(pedido);

  if (pedido.id && !pedido.id.startsWith('temp-')) {
    await setDoc(
      doc(db, 'pedidos', pedido.id),
      { ...dadosLimpos, atualizadoEmServidor: serverTimestamp() },
      { merge: true }
    );
    return pedido.id;
  }

  const refDoc = await addDoc(collection(db, 'pedidos'), {
    ...dadosLimpos,
    criadoEmServidor: serverTimestamp(),
    atualizadoEmServidor: serverTimestamp(),
  });
  return refDoc.id;
}

// --- Movimentações ---

export async function registrarMovimentacaoFirebase(
  mov: Omit<HistoricoMovimentacao, 'id'>
): Promise<void> {
  if (!db) return;
  await addDoc(collection(db, 'movimentacoes'), {
    ...limparUndefined(mov),
    registradoEmServidor: serverTimestamp(),
  });
}

export function observarMovimentacoes(callback: (lista: HistoricoMovimentacao[]) => void) {
  if (!db) return () => {};
  const q = query(collection(db, 'movimentacoes'), orderBy('dataHora', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      const lista = snap.docs.map((d) => ({
        ...(d.data() as HistoricoMovimentacao),
        id: d.id,
      }));
      callback(lista);
    },
    (err) => console.error('Erro ao observar movimentações:', err)
  );
}

// --- Cadastros Auxiliares ---

export async function salvarCadastroAuxiliar(
  categoria: CategoriaCadastro,
  itens: ItemCadastro[]
): Promise<void> {
  if (!db) return;
  await setDoc(doc(db, 'cadastros', categoria), {
    itens: limparUndefined(itens),
    atualizadoEm: serverTimestamp(),
  });
}

export function observarCadastrosAuxiliares(
  callback: (mapa: Partial<Record<CategoriaCadastro, ItemCadastro[]>>) => void
) {
  if (!db) return () => {};
  return onSnapshot(
    collection(db, 'cadastros'),
    (snap) => {
      const resultado: Partial<Record<CategoriaCadastro, ItemCadastro[]>> = {};
      snap.docs.forEach((d) => {
        const data = d.data() as { itens?: ItemCadastro[] };
        if (data.itens) {
          resultado[d.id as CategoriaCadastro] = data.itens;
        }
      });
      callback(resultado);
    },
    (err) => console.error('Erro ao observar cadastros:', err)
  );
}

// --- Notificações ---

export async function criarNotificacaoFirebase(
  notif: Omit<NotificacaoSistema, 'id'>
): Promise<void> {
  if (!db) return;
  await addDoc(collection(db, 'notificacoes'), {
    ...limparUndefined(notif),
    criadoEmServidor: serverTimestamp(),
  });
}

export async function marcarNotificacaoLidaFirebase(id: string): Promise<void> {
  if (!db) return;
  await updateDoc(doc(db, 'notificacoes', id), { lida: true });
}

// --- Storage (Anexos) ---

export async function enviarAnexoProduto(
  pedidoId: string,
  arquivo: File
): Promise<AnexoProduto> {
  if (!storage) {
    return {
      nome: arquivo.name,
      url: URL.createObjectURL(arquivo),
      tipo: arquivo.type,
      tamanho: arquivo.size,
    };
  }

  const caminho = `pedidos/${pedidoId}/${Date.now()}_${arquivo.name}`;
  const storageRef = ref(storage, caminho);
  await uploadBytes(storageRef, arquivo);
  const url = await getDownloadURL(storageRef);

  return {
    nome: arquivo.name,
    url,
    tipo: arquivo.type,
    tamanho: arquivo.size,
  };
}
