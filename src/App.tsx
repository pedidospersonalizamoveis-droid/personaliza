import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  ClipboardList,
  PlusCircle,
  UserPlus,
  BarChart3,
  TrendingUp,
  FolderKanban,
  Shield,
  FileSpreadsheet,
  Bell,
  LogOut,
  Menu,
  X,
  Pencil,
} from 'lucide-react';
import {
  CategoriaCadastro,
  HistoricoMovimentacao,
  ItemCadastro,
  NotificacaoSistema,
  Pedido,
  PerfilUsuario,
  PermissoesUsuario,
  StatusPedido,
  UsuarioSistema,
} from './types/personaliza';
import {
  CADASTROS_INICIAIS,
  HISTORICO_DEMO_INICIAL,
  NOTIFICACOES_DEMO_INICIAIS,
  PEDIDOS_DEMO_TESTE,
  PERMISSOES_ADMIN,
  PERMISSOES_ANALISE,
  PERMISSOES_COMERCIAL,
  PERMISSOES_OPERACIONAL,
  SLOTS_INICIAIS_USUARIOS,
} from './data/demoData';
import { isFirebaseConfigured } from './lib/firebase';
import {
  autenticarComEmailSenha,
  autenticarComGoogle,
  buscarUsuarioAutorizado,
  criarNotificacaoFirebase,
  encerrarSessaoFirebase,
  observarCadastrosAuxiliares,
  observarMovimentacoes,
  observarPedidos,
  observarUsuarioAtual,
  observarUsuarios,
  registrarMovimentacaoFirebase,
  salvarCadastroAuxiliar,
  salvarPedidoFirebase,
  salvarUsuarioAutorizado,
} from './services/personalizaService';
import { LoginScreen } from './components/LoginScreen';
import { Dashboard } from './components/Dashboard';
import { AbaPedidos, PedidosList } from './components/PedidosList';
import { NovoPedidoForm } from './components/NovoPedidoForm';
import { ClientesPanel } from './components/ClientesPanel';
import { PedidoDetalhes } from './components/PedidoDetalhes';
import { CadastrosPanel } from './components/CadastrosPanel';
import { GerenciarAcessos } from './components/GerenciarAcessos';
import { PainelOperacional } from './components/PainelOperacional';
import { PainelVendas } from './components/PainelVendas';
import { RelatoriosPanel } from './components/RelatoriosPanel';

type TelaAtiva =
  | 'dashboard'
  | 'pedidos'
  | 'novo-pedido'
  | 'clientes'
  | 'detalhes'
  | 'operacional'
  | 'vendas'
  | 'cadastros'
  | 'relatorios'
  | 'acessos';

function obterDataLocalISO() {
  const d = new Date();
  const ano = d.getFullYear();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

function garantirPermissoes(usuario: UsuarioSistema): UsuarioSistema {
  const perfil = String(usuario.perfil || '').trim().toUpperCase();
  const padraoBase =
    perfil === 'ADMIN'
      ? PERMISSOES_ADMIN
      : perfil === 'OPERACIONAL'
      ? PERMISSOES_OPERACIONAL
      : perfil === 'ANALISE_TECNICA'
      ? PERMISSOES_ANALISE
      : PERMISSOES_COMERCIAL;

  const padrao: PermissoesUsuario = {
    ...padraoBase,
    clientes:
      typeof padraoBase.clientes === 'boolean'
        ? padraoBase.clientes
        : Boolean(padraoBase.cadastros || padraoBase.cadastrarPedido),
  };

  if (usuario.permissoes && typeof usuario.permissoes.pedidos === 'boolean') {
    return {
      ...usuario,
      permissoes: {
        ...padrao,
        ...usuario.permissoes,
      },
    };
  }

  return {
    ...usuario,
    permissoes: { ...padrao },
  };
}

export default function App() {
  const [usuarioAtual, setUsuarioAtual] = useState<UsuarioSistema | null>(null);
  const [modoDemo, setModoDemo] = useState(false);
  const [erroAuth, setErroAuth] = useState<string | null>(null);
  const [carregandoAuth, setCarregandoAuth] = useState(false);

  const [tela, setTela] = useState<TelaAtiva>('pedidos');
  const [abaPedidosInicial, setAbaPedidosInicial] = useState<AbaPedidos>('todos');
  const [menuAberto, setMenuAberto] = useState(false);
  const [mostrarNotificacoes, setMostrarNotificacoes] = useState(false);

  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [pedidoSelecionadoId, setPedidoSelecionadoId] = useState<string | null>(null);
  const [pedidoEmEdicao, setPedidoEmEdicao] = useState<Pedido | null>(null);
  const [historico, setHistorico] = useState<HistoricoMovimentacao[]>([]);
  const [cadastros, setCadastros] =
    useState<Record<CategoriaCadastro, ItemCadastro[]>>(CADASTROS_INICIAIS);
  const [usuarios, setUsuarios] = useState<UsuarioSistema[]>(() =>
    SLOTS_INICIAIS_USUARIOS.map(garantirPermissoes)
  );
  const [notificacoes, setNotificacoes] = useState<NotificacaoSistema[]>([]);

  const autoFinalizadosRef = useRef<Set<string>>(new Set());

  const emailLogado = usuarioAtual?.email || '';
  const podeGerenciarUsuarios = Boolean(usuarioAtual?.permissoes?.gerenciarUsuarios);

  useEffect(() => {
    if (!emailLogado || modoDemo || !isFirebaseConfigured) return;

    const unsubMeuUsuario = observarUsuarioAtual(emailLogado, (atualizado) => {
      if (!atualizado) return;
      const seguro = garantirPermissoes(atualizado);
      setUsuarioAtual((prev) => (prev ? { ...prev, ...seguro } : seguro));
    });

    const unsubPedidos = observarPedidos(setPedidos);
    const unsubMov = observarMovimentacoes(setHistorico);
    const unsubCad = observarCadastrosAuxiliares((mapa) => {
      setCadastros((prev) => ({ ...prev, ...mapa }));
    });
    const unsubUsers = podeGerenciarUsuarios
      ? observarUsuarios((lista) => {
          const normalizados = lista.map(garantirPermissoes);
          const mesclados = SLOTS_INICIAIS_USUARIOS.map((slot) => {
            const encontrado = normalizados.find(
              (u) =>
                u.id === slot.id ||
                (slot.email && u.email === slot.email.toLowerCase()) ||
                (slot.perfil === 'ADMIN' && u.perfil === 'ADMIN')
            );
            return garantirPermissoes(
              encontrado ? { ...slot, ...encontrado, id: slot.id } : slot
            );
          });

          normalizados.forEach((u) => {
            const jaExiste = mesclados.some(
              (m) => m.email && m.email.toLowerCase() === u.email.toLowerCase()
            );
            if (!jaExiste) {
              const idxVazio = mesclados.findIndex((m) => !m.email);
              if (idxVazio !== -1) {
                mesclados[idxVazio] = garantirPermissoes({
                  ...mesclados[idxVazio],
                  ...u,
                  id: mesclados[idxVazio].id,
                });
              } else {
                mesclados.push(garantirPermissoes(u));
              }
            }
          });

          setUsuarios(mesclados);
        })
      : () => {};

    return () => {
      unsubMeuUsuario();
      unsubPedidos();
      unsubMov();
      unsubCad();
      unsubUsers();
    };
  }, [emailLogado, podeGerenciarUsuarios, modoDemo]);

  useEffect(() => {
    if (tela === 'clientes' && usuarioAtual && !usuarioAtual.permissoes?.clientes) {
      setTela('pedidos');
    }
    if (
      tela === 'novo-pedido' &&
      pedidoEmEdicao &&
      usuarioAtual &&
      !usuarioAtual.permissoes?.editarPedido
    ) {
      setPedidoEmEdicao(null);
      setTela('pedidos');
    }
  }, [tela, pedidoEmEdicao, usuarioAtual]);

  useEffect(() => {
    if (!usuarioAtual) return;
    const podeAtualizar =
      usuarioAtual.permissoes?.entregas || usuarioAtual.permissoes?.editarPedido;
    if (!podeAtualizar) return;

    const hojeISO = obterDataLocalISO();
    const prontosParaFinalizar = pedidos.filter(
      (p) =>
        p.prontaEntrega &&
        p.modalidadeProntaEntrega === 'retirada' &&
        p.status === 'Em expedição' &&
        Boolean(p.dataRetirada) &&
        p.dataRetirada! <= hojeISO &&
        !autoFinalizadosRef.current.has(p.id)
    );

    if (prontosParaFinalizar.length === 0) return;

    prontosParaFinalizar.forEach((p) => {
      autoFinalizadosRef.current.add(p.id);
      const restante = Math.max(1, p.quantidadeTotalSolicitada - p.quantidadeTotalEntregue);
      void handleAvancarEtapa({
        pedido: p,
        novaEtapa: 'Entregue',
        acao: 'Retirada na loja finalizada na data agendada',
        observacao: 'Finalização automática no dia da retirada (pronta entrega).',
        quantidadeEntregueAgora: restante,
      });
    });
  }, [pedidos, usuarioAtual]);

  async function finalizarLoginFirebase(email: string) {
    const autorizado = await buscarUsuarioAutorizado(email);
    if (!autorizado) {
      await encerrarSessaoFirebase();
      setErroAuth(
        `Acesso bloqueado: o e-mail ${email} não está autorizado entre as 5 contas cadastradas.`
      );
      return;
    }
    const usuarioSeguro = garantirPermissoes(autorizado);
    setModoDemo(false);
    setUsuarioAtual(usuarioSeguro);
    setTela(
      usuarioSeguro.permissoes.pedidos
        ? 'pedidos'
        : usuarioSeguro.permissoes.dashboard
        ? 'dashboard'
        : 'vendas'
    );
  }

  async function handleLoginGoogle() {
    setErroAuth(null);
    setCarregandoAuth(true);
    try {
      const email = await autenticarComGoogle();
      await finalizarLoginFirebase(email);
    } catch (err) {
      setErroAuth(err instanceof Error ? err.message : 'Falha na autenticação.');
    } finally {
      setCarregandoAuth(false);
    }
  }

  async function handleLoginEmailSenha(email: string, senha: string) {
    setErroAuth(null);
    setCarregandoAuth(true);
    try {
      const emailOk = await autenticarComEmailSenha(email, senha);
      await finalizarLoginFirebase(emailOk);
    } catch (err) {
      setErroAuth(err instanceof Error ? err.message : 'E-mail ou senha inválidos.');
    } finally {
      setCarregandoAuth(false);
    }
  }

  function handleEntrarModoDemo(perfil: PerfilUsuario) {
    const perms =
      perfil === 'ADMIN'
        ? PERMISSOES_ADMIN
        : perfil === 'OPERACIONAL'
        ? PERMISSOES_OPERACIONAL
        : perfil === 'ANALISE_TECNICA'
        ? PERMISSOES_ANALISE
        : PERMISSOES_COMERCIAL;

    setModoDemo(true);
    setPedidos(PEDIDOS_DEMO_TESTE);
    setHistorico(HISTORICO_DEMO_INICIAL);
    setNotificacoes(NOTIFICACOES_DEMO_INICIAIS);
    setUsuarioAtual({
      id: `demo-${perfil}`,
      slotLabel: `Demonstração — ${perfil}`,
      nome: `Usuário ${perfil} (TESTE)`,
      email: `demo-${perfil.toLowerCase()}`,
      perfil,
      ativo: true,
      permissoes: {
        ...perms,
        clientes: Boolean(perms.cadastros || perms.cadastrarPedido),
      },
    });
    setTela('pedidos');
  }

  async function handleSair() {
    if (!modoDemo) await encerrarSessaoFirebase();
    setUsuarioAtual(null);
    setPedidoSelecionadoId(null);
    setPedidoEmEdicao(null);
  }

  async function handleSalvarPedido(novoPedido: Pedido, acaoDescricao: string) {
    if (!usuarioAtual) return;
    const pedidoAnterior = pedidos.find((p) => p.id === novoPedido.id);
    const ehEdicao = Boolean(pedidoAnterior && !novoPedido.id.startsWith('temp-'));
    const etapaAnterior: StatusPedido | 'Novo' =
      ehEdicao && pedidoAnterior ? pedidoAnterior.status : 'Novo';
    const dataMov = ehEdicao ? novoPedido.atualizadoEm : novoPedido.criadoEm;
    let idFinal = novoPedido.id;

    if (!modoDemo && isFirebaseConfigured) {
      idFinal = await salvarPedidoFirebase(novoPedido);
      await registrarMovimentacaoFirebase({
        pedidoId: idFinal,
        numeroPedido: novoPedido.numero,
        acao: acaoDescricao,
        etapaAnterior,
        novaEtapa: novoPedido.status,
        usuarioNome: usuarioAtual.nome,
        usuarioEmail: usuarioAtual.email,
        dataHora: dataMov,
      });
    } else {
      const salvo = { ...novoPedido, id: idFinal };
      setPedidos((prev) =>
        ehEdicao ? prev.map((p) => (p.id === idFinal ? salvo : p)) : [salvo, ...prev]
      );
      setHistorico((prev) => [
        {
          id: `hist-${Date.now()}`,
          pedidoId: idFinal,
          numeroPedido: novoPedido.numero,
          acao: acaoDescricao,
          etapaAnterior,
          novaEtapa: novoPedido.status,
          usuarioNome: usuarioAtual.nome,
          usuarioEmail: usuarioAtual.email,
          dataHora: dataMov,
        },
        ...prev,
      ]);
    }

    setPedidoEmEdicao(null);

    if (
      !ehEdicao &&
      novoPedido.prontaEntrega &&
      novoPedido.modalidadeProntaEntrega === 'entrega'
    ) {
      setAbaPedidosInicial('entregas');
      setTela('pedidos');
      return;
    }

    setPedidoSelecionadoId(idFinal);
    setTela('detalhes');
  }

  async function handleAvancarEtapa(params: {
    pedido: Pedido;
    novaEtapa: StatusPedido;
    acao: string;
    observacao?: string;
    prazoValidado?: string;
    quantidadeEntregueAgora?: number;
  }) {
    if (!usuarioAtual) return;
    const agora = new Date().toISOString();
    const { pedido, novaEtapa, acao, observacao, prazoValidado, quantidadeEntregueAgora } = params;

    const etapasAtualizadas = pedido.etapas.map((e, i) =>
      i === pedido.etapas.length - 1 && !e.conclusaoEm ? { ...e, conclusaoEm: agora } : e
    );

    etapasAtualizadas.push({
      etapa: novaEtapa,
      inicioEm: agora,
      conclusaoEm: novaEtapa === 'Entregue' || novaEtapa === 'Cancelado' ? agora : undefined,
      responsavelEmail: usuarioAtual.email,
      responsavelNome: usuarioAtual.nome,
      observacao,
    });

    const novasEntregas = [...pedido.entregas];
    let qtdEntregueTotal = pedido.quantidadeTotalEntregue;

    if (novaEtapa === 'Entregue' && quantidadeEntregueAgora) {
      qtdEntregueTotal += quantidadeEntregueAgora;
      novasEntregas.push({
        id: `ent-${Date.now()}`,
        dataEntrega: agora,
        quantidadeEntregue: quantidadeEntregueAgora,
        responsavelNome: usuarioAtual.nome,
        observacao,
      });
    }

    const pedidoAtualizado: Pedido = {
      ...pedido,
      status: novaEtapa,
      prazoValidado: prazoValidado || pedido.prazoValidado,
      motivoPendencia: novaEtapa === 'Pendente' ? observacao : pedido.motivoPendencia,
      motivoCancelamento: novaEtapa === 'Cancelado' ? observacao : pedido.motivoCancelamento,
      etapas: etapasAtualizadas,
      entregas: novasEntregas,
      quantidadeTotalEntregue: qtdEntregueTotal,
      dataEntregaEfetiva: novaEtapa === 'Entregue' ? agora : pedido.dataEntregaEfetiva,
      atualizadoEm: agora,
    };

    const mov: Omit<HistoricoMovimentacao, 'id'> = {
      pedidoId: pedido.id,
      numeroPedido: pedido.numero,
      acao,
      etapaAnterior: pedido.status,
      novaEtapa,
      usuarioNome: usuarioAtual.nome,
      usuarioEmail: usuarioAtual.email,
      dataHora: agora,
      justificativa: observacao,
    };

    if (!modoDemo && isFirebaseConfigured) {
      await salvarPedidoFirebase(pedidoAtualizado);
      await registrarMovimentacaoFirebase(mov);
      await criarNotificacaoFirebase({
        titulo: `${pedido.numero} — ${novaEtapa}`,
        mensagem: `${acao} por ${usuarioAtual.nome}.`,
        tipo: novaEtapa === 'Entregue' ? 'sucesso' : 'info',
        pedidoNumero: pedido.numero,
        permissaoAlvo: 'pedidos',
        lida: false,
        dataHora: agora,
      });
    } else {
      setPedidos((prev) => prev.map((p) => (p.id === pedido.id ? pedidoAtualizado : p)));
      setHistorico((prev) => [{ ...mov, id: `hist-${Date.now()}` }, ...prev]);
    }
  }

  async function handleAtualizarCadastro(
    categoria: CategoriaCadastro,
    itens: ItemCadastro[]
  ) {
    setCadastros((prev) => ({ ...prev, [categoria]: itens }));
    if (!modoDemo && isFirebaseConfigured) {
      await salvarCadastroAuxiliar(categoria, itens);
    }
  }

  async function handleSalvarUsuario(usuario: UsuarioSistema) {
    const seguro = garantirPermissoes(usuario);
    const emailAnterior = usuarios.find((u) => u.id === seguro.id)?.email || '';
    setUsuarios((prev) => prev.map((u) => (u.id === seguro.id ? seguro : u)));
    if (!modoDemo && isFirebaseConfigured && seguro.email) {
      await salvarUsuarioAutorizado(seguro, emailAnterior);
    }
  }

  if (!usuarioAtual) {
    return (
      <LoginScreen
        onLoginGoogle={handleLoginGoogle}
        onLoginEmailSenha={handleLoginEmailSenha}
        onEntrarModoDemo={handleEntrarModoDemo}
        erroAuth={erroAuth}
        carregando={carregandoAuth}
      />
    );
  }

  const perms: PermissoesUsuario = usuarioAtual.permissoes || {
    ...PERMISSOES_ADMIN,
    clientes: true,
  };
  const pedidoSelecionado = pedidos.find((p) => p.id === pedidoSelecionadoId) || null;
  const notifsVisiveis = notificacoes.filter(
    (n) => perms[n.permissaoAlvo] || perms.gerenciarUsuarios
  );
  const naoLidas = notifsVisiveis.filter((n) => !n.lida).length;

  const itensMenu: { id: TelaAtiva; label: string; icon: React.ReactNode; visivel: boolean }[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: <LayoutDashboard className="w-4 h-4" />,
      visivel: Boolean(perms.dashboard),
    },
    { id: 'pedidos', label: 'Pedidos', icon: <ClipboardList className="w-4 h-4" />, visivel: perms.pedidos },
    { id: 'novo-pedido', label: 'Novo pedido', icon: <PlusCircle className="w-4 h-4" />, visivel: perms.cadastrarPedido },
    {
      id: 'clientes',
      label: 'Cadastrar novo cliente',
      icon: <UserPlus className="w-4 h-4" />,
      visivel: Boolean(perms.clientes),
    },
    { id: 'operacional', label: 'Painel Operacional', icon: <BarChart3 className="w-4 h-4" />, visivel: perms.indicadores },
    { id: 'vendas', label: 'Painel de Vendas', icon: <TrendingUp className="w-4 h-4" />, visivel: perms.painelVendas },
    { id: 'cadastros', label: 'Cadastros', icon: <FolderKanban className="w-4 h-4" />, visivel: perms.cadastros },
    { id: 'relatorios', label: 'Relatórios', icon: <FileSpreadsheet className="w-4 h-4" />, visivel: perms.relatorios },
    { id: 'acessos', label: 'Gerenciar Acessos', icon: <Shield className="w-4 h-4" />, visivel: perms.gerenciarUsuarios },
  ];

  return (
    <div className="min-h-screen flex bg-[#F6F3EE]">
      {/* Menu lateral */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-30 w-64 bg-[#3E2723] text-white flex flex-col transition-transform lg:static lg:translate-x-0 ${
          menuAberto ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5 border-b border-white/10 flex items-center justify-between">
          <div>
            <div className="text-xl font-bold tracking-tight">Personaliza</div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-[#D7CCC8]">
              Central de Pedidos
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMenuAberto(false)}
            className="lg:hidden text-[#D7CCC8]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {itensMenu
            .filter((m) => m.visivel)
            .map((m) => {
              const ativo =
                tela === m.id && !(m.id === 'novo-pedido' && Boolean(pedidoEmEdicao));
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    if (m.id === 'pedidos') setAbaPedidosInicial('todos');
                    setPedidoEmEdicao(null);
                    setTela(m.id);
                    setMenuAberto(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                    ativo
                      ? 'bg-white text-[#3E2723]'
                      : 'text-[#EFE9E1] hover:bg-white/10'
                  }`}
                >
                  {m.icon}
                  {m.label}
                </button>
              );
            })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3 text-xs">
          <div>
            <div className="font-semibold text-white truncate">{usuarioAtual.nome}</div>
            <div className="text-[#D7CCC8] truncate">{usuarioAtual.perfil}</div>
          </div>
          <button
            type="button"
            onClick={handleSair}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium"
          >
            <LogOut className="w-3.5 h-3.5" /> Sair
          </button>
        </div>
      </aside>

      {/* Conteúdo principal */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print bg-white border-b border-[#E5DDD5] px-4 lg:px-8 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMenuAberto(true)}
              className="lg:hidden p-2 rounded-lg border border-[#E5DDD5] text-[#4E342E]"
            >
              <Menu className="w-4 h-4" />
            </button>
            {modoDemo && (
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-purple-100 text-purple-800">
                MODO DEMONSTRAÇÃO (DADOS TESTE)
              </span>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setMostrarNotificacoes((v) => !v)}
              className="relative p-2 rounded-lg border border-[#E5DDD5] text-[#4E342E] hover:bg-[#FAF7F4]"
            >
              <Bell className="w-4 h-4" />
              {naoLidas > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {naoLidas}
                </span>
              )}
            </button>

            {mostrarNotificacoes && (
              <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl border border-[#E5DDD5] shadow-lg p-3 z-40 space-y-2">
                <div className="text-xs font-bold text-[#3E2723]">Notificações</div>
                {notifsVisiveis.length === 0 ? (
                  <p className="text-xs text-[#8D6E63]">Nenhuma notificação.</p>
                ) : (
                  notifsVisiveis.slice(0, 6).map((n) => (
                    <div
                      key={n.id}
                      className="p-2.5 rounded-lg bg-[#FAF7F4] border border-[#EFE9E1] text-xs"
                    >
                      <div className="font-semibold text-[#3E2723]">{n.titulo}</div>
                      <div className="text-[#6D4C41] mt-0.5">{n.mensagem}</div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8">
          {tela === 'dashboard' && perms.dashboard && (
            <Dashboard
              pedidos={pedidos}
              onSelecionarPedido={(p) => {
                setPedidoSelecionadoId(p.id);
                setTela('detalhes');
              }}
            />
          )}

          {tela === 'pedidos' && (
            <PedidosList
              pedidos={pedidos}
              podeCadastrar={perms.cadastrarPedido}
              abaInicial={abaPedidosInicial}
              onNovoPedido={() => {
                setPedidoEmEdicao(null);
                setTela('novo-pedido');
              }}
              onSelecionarPedido={(p) => {
                setPedidoSelecionadoId(p.id);
                setTela('detalhes');
              }}
            />
          )}

          {tela === 'novo-pedido' &&
            (pedidoEmEdicao ? perms.editarPedido : perms.cadastrarPedido) && (
              <NovoPedidoForm
                key={pedidoEmEdicao ? pedidoEmEdicao.id : 'novo-pedido'}
                cadastros={cadastros}
                usuarioAtual={usuarioAtual}
                totalPedidosExistentes={pedidos.length}
                pedidoInicial={pedidoEmEdicao}
                onSalvarPedido={handleSalvarPedido}
                onCancelar={() => {
                  const estavaEditando = Boolean(pedidoEmEdicao);
                  setPedidoEmEdicao(null);
                  setTela(estavaEditando ? 'detalhes' : 'pedidos');
                }}
                onIrParaCadastrarCliente={perms.clientes ? () => setTela('clientes') : undefined}
              />
            )}

          {tela === 'clientes' && Boolean(perms.clientes) && (
            <ClientesPanel
              clientes={cadastros.clientes || []}
              podeEditar={Boolean(perms.clientes)}
              onSalvarClientes={(itens) => handleAtualizarCadastro('clientes', itens)}
            />
          )}

          {tela === 'detalhes' && pedidoSelecionado && (
            <div className="space-y-4">
              {perms.editarPedido && (
                <div className="no-print max-w-5xl flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setPedidoEmEdicao(pedidoSelecionado);
                      setTela('novo-pedido');
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#4E342E] hover:bg-[#3E2723] text-white text-sm font-medium shadow-sm transition"
                  >
                    <Pencil className="w-4 h-4" />
                    Editar pedido
                  </button>
                </div>
              )}

              <PedidoDetalhes
                pedido={pedidoSelecionado}
                historico={historico}
                usuarioAtual={usuarioAtual}
                onVoltar={() => setTela('pedidos')}
                onAvancarEtapa={handleAvancarEtapa}
              />
            </div>
          )}

          {tela === 'operacional' && perms.indicadores && (
            <PainelOperacional pedidos={pedidos} />
          )}

          {tela === 'vendas' && perms.painelVendas && <PainelVendas pedidos={pedidos} />}

          {tela === 'cadastros' && perms.cadastros && (
            <CadastrosPanel
              cadastros={cadastros}
              podeEditar={perms.cadastros}
              onAtualizarCategoria={handleAtualizarCadastro}
            />
          )}

          {tela === 'relatorios' && perms.relatorios && <RelatoriosPanel pedidos={pedidos} />}

          {tela === 'acessos' && perms.gerenciarUsuarios && (
            <GerenciarAcessos usuarios={usuarios} onSalvarUsuario={handleSalvarUsuario} />
          )}
        </main>
      </div>
    </div>
  );
}
