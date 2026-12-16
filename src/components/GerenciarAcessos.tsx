import React, { useEffect, useState } from 'react';
import { Shield, Save, Check } from 'lucide-react';
import { PermissoesUsuario, UsuarioSistema } from '../types/personaliza';

interface GerenciarAcessosProps {
  usuarios: UsuarioSistema[];
  onSalvarUsuario: (usuario: UsuarioSistema) => Promise<void>;
}

const LISTA_PERMISSOES: { key: keyof PermissoesUsuario; label: string }[] = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'pedidos', label: 'Visualizar Pedidos' },
  { key: 'cadastrarPedido', label: 'Cadastrar Pedido' },
  { key: 'editarPedido', label: 'Editar Pedido' },
  { key: 'analiseTecnica', label: 'Análise Técnica' },
  { key: 'aprovacaoTecnica', label: 'Aprovação Técnica' },
  { key: 'liberarProducao', label: 'Liberar p/ Produção' },
  { key: 'atualizarEtapas', label: 'Atualizar Produção' },
  { key: 'expedicao', label: 'Expedição' },
  { key: 'entregas', label: 'Confirmar Entregas' },
  { key: 'painelVendas', label: 'Painel de Vendas' },
  { key: 'indicadores', label: 'Painel Operacional / OTIF' },
  { key: 'relatorios', label: 'Relatórios' },
  { key: 'clientes', label: 'Aba Clientes' },
  { key: 'cadastros', label: 'Cadastros' },
  { key: 'gerenciarUsuarios', label: 'Gerenciar Acessos' },
];

function formatarSlotLabel(label: string) {
  return String(label || '').replace(/operacional/gi, 'GESTÃO');
}

function formatarPerfil(perfil: string) {
  return String(perfil || '').trim().toUpperCase() === 'OPERACIONAL'
    ? 'GESTÃO'
    : perfil;
}

export function GerenciarAcessos({ usuarios, onSalvarUsuario }: GerenciarAcessosProps) {
  const [editando, setEditando] = useState<Record<string, UsuarioSistema>>(() => {
    const mapa: Record<string, UsuarioSistema> = {};
    usuarios.forEach((u) => {
      mapa[u.id] = { ...u, permissoes: { ...u.permissoes } };
    });
    return mapa;
  });
  const [salvoId, setSalvoId] = useState<string | null>(null);

  useEffect(() => {
    const mapa: Record<string, UsuarioSistema> = {};
    usuarios.forEach((u) => {
      mapa[u.id] = { ...u, permissoes: { ...u.permissoes } };
    });
    setEditando(mapa);
  }, [usuarios]);

  function atualizarCampo(id: string, campo: keyof UsuarioSistema, valor: unknown) {
    setEditando((prev) => ({
      ...prev,
      [id]: { ...prev[id], [campo]: valor },
    }));
  }

  function alternarPermissao(id: string, perm: keyof PermissoesUsuario) {
    setEditando((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        permissoes: {
          ...prev[id].permissoes,
          [perm]: !prev[id].permissoes[perm],
        },
      },
    }));
  }

  async function salvar(id: string) {
    const usuario = editando[id];
    if (!usuario) return;
    await onSalvarUsuario(usuario);
    setSalvoId(id);
    setTimeout(() => setSalvoId(null), 2000);
  }

  return (
    <div className="space-y-5 max-w-6xl">
      <div>
        <h1 className="text-2xl font-bold text-[#3E2723] flex items-center gap-2">
          <Shield className="w-6 h-6 text-[#6D4C41]" />
          Gerenciar Acessos (5 Contas Autorizadas + Admin)
        </h1>
        <p className="text-sm text-[#795548]">
          Cadastre os endereços Gmail autorizados e personalize as permissões sem alterar o código.
        </p>
      </div>

      <div className="space-y-4">
        {usuarios.map((u) => {
          const item = editando[u.id] || u;
          return (
            <div
              key={u.id}
              className="bg-white rounded-xl border border-[#E5DDD5] p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#8D6E63]">
                    {formatarSlotLabel(item.slotLabel)}
                  </span>
                  <div className="text-sm font-semibold text-[#3E2723]">
                    Perfil: {formatarPerfil(item.perfil)}
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#5D4037] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.ativo}
                      onChange={(e) => atualizarCampo(u.id, 'ativo', e.target.checked)}
                      className="rounded accent-[#4E342E]"
                    />
                    Conta ativa
                  </label>

                  <button
                    type="button"
                    onClick={() => salvar(u.id)}
                    className="inline-flex items-center gap-1.5 bg-[#4E342E] hover:bg-[#3E2723] text-white text-xs font-semibold px-3.5 py-2 rounded-lg transition"
                  >
                    {salvoId === u.id ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Salvo
                      </>
                    ) : (
                      <>
                        <Save className="w-3.5 h-3.5" /> Salvar vaga
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#5D4037] mb-1">
                    Nome do usuário
                  </label>
                  <input
                    type="text"
                    value={item.nome}
                    onChange={(e) => atualizarCampo(u.id, 'nome', e.target.value)}
                    className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5D4037] mb-1">
                    Endereço Gmail autorizado
                  </label>
                  <input
                    type="email"
                    value={item.email}
                    onChange={(e) => atualizarCampo(u.id, 'email', e.target.value)}
                    placeholder="Informe o Gmail definitivo aqui..."
                    className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 pt-2 border-t border-[#EFE9E1]">
                {LISTA_PERMISSOES.map((p) => (
                  <label
                    key={p.key}
                    className="inline-flex items-center gap-2 text-xs text-[#5D4037] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(item.permissoes[p.key])}
                      onChange={() => alternarPermissao(u.id, p.key)}
                      className="rounded accent-[#4E342E]"
                    />
                    {p.label}
                  </label>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
