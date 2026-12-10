import React, { useState } from 'react';
import { Plus, CheckCircle2, XCircle, Pencil, Check, X } from 'lucide-react';
import { CategoriaCadastro, ItemCadastro } from '../types/personaliza';

interface CadastrosPanelProps {
  cadastros: Record<CategoriaCadastro, ItemCadastro[]>;
  podeEditar: boolean;
  onAtualizarCategoria: (categoria: CategoriaCadastro, itens: ItemCadastro[]) => Promise<void>;
}

const ABAS_CADASTRO: { key: CategoriaCadastro; label: string; temContato?: boolean }[] = [
  { key: 'vendedores', label: 'Vendedores', temContato: true },
  { key: 'clientes', label: 'Clientes', temContato: true },
  { key: 'produtos', label: 'Produtos' },
  { key: 'materiais', label: 'Materiais' },
  { key: 'cores', label: 'Cores' },
  { key: 'acabamentos', label: 'Acabamentos' },
  { key: 'componentes', label: 'Componentes' },
  { key: 'canaisVenda', label: 'Canais de Venda' },
  { key: 'formasEntrega', label: 'Formas de Entrega' },
  { key: 'tiposMontagem', label: 'Montagem' },
];

export function CadastrosPanel({
  cadastros,
  podeEditar,
  onAtualizarCategoria,
}: CadastrosPanelProps) {
  const [abaAtiva, setAbaAtiva] = useState<CategoriaCadastro>('vendedores');
  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');
  const [salvando, setSalvando] = useState(false);

  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [editNome, setEditNome] = useState('');
  const [editTelefone, setEditTelefone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [salvandoEdicao, setSalvandoEdicao] = useState(false);

  const configAba = ABAS_CADASTRO.find((a) => a.key === abaAtiva)!;
  const itens = cadastros[abaAtiva] || [];

  function trocarAba(novaAba: CategoriaCadastro) {
    setAbaAtiva(novaAba);
    setEditandoId(null);
  }

  async function handleAdicionar(e: React.FormEvent) {
    e.preventDefault();
    if (!nome.trim() || !podeEditar) return;
    setSalvando(true);
    try {
      const novo: ItemCadastro = {
        id: `${abaAtiva}-${Date.now()}`,
        nome: nome.trim(),
        telefone: telefone.trim() || undefined,
        email: email.trim().toLowerCase() || undefined,
        ativo: true,
      };
      await onAtualizarCategoria(abaAtiva, [...itens, novo]);
      setNome('');
      setTelefone('');
      setEmail('');
    } finally {
      setSalvando(false);
    }
  }

  function iniciarEdicao(item: ItemCadastro) {
    setEditandoId(item.id);
    setEditNome(item.nome || '');
    setEditTelefone(item.telefone || '');
    setEditEmail(item.email || '');
  }

  function cancelarEdicao() {
    setEditandoId(null);
    setEditNome('');
    setEditTelefone('');
    setEditEmail('');
  }

  async function handleSalvarEdicao(id: string) {
    if (!editNome.trim() || !podeEditar) return;
    setSalvandoEdicao(true);
    try {
      const atualizados = itens.map((it) => {
        if (it.id !== id) return it;
        const atualizado: ItemCadastro = {
          ...it,
          nome: editNome.trim(),
        };
        if (configAba.temContato) {
          atualizado.telefone = editTelefone.trim() || undefined;
          atualizado.email = editEmail.trim().toLowerCase() || undefined;
        }
        return atualizado;
      });
      await onAtualizarCategoria(abaAtiva, atualizados);
      cancelarEdicao();
    } finally {
      setSalvandoEdicao(false);
    }
  }

  async function handleAlternarStatus(id: string) {
    if (!podeEditar) return;
    const atualizados = itens.map((it) =>
      it.id === id ? { ...it, ativo: !it.ativo } : it
    );
    await onAtualizarCategoria(abaAtiva, atualizados);
  }

  return (
    <div className="space-y-5 max-w-6xl">
      <div>
        <h1 className="text-2xl font-bold text-[#3E2723]">Cadastros</h1>
        <p className="text-sm text-[#795548]">
          Gerencie vendedores, clientes, produtos e especificações. Itens inativos não aparecem em
          novos pedidos, mas ficam preservados no histórico.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {ABAS_CADASTRO.map((aba) => (
          <button
            key={aba.key}
            type="button"
            onClick={() => trocarAba(aba.key)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
              abaAtiva === aba.key
                ? 'bg-[#4E342E] text-white border-[#4E342E]'
                : 'bg-white text-[#5D4037] border-[#E5DDD5] hover:bg-[#FAF7F4]'
            }`}
          >
            {aba.label} ({(cadastros[aba.key] || []).filter((x) => x.ativo).length})
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-[#E5DDD5] p-6 space-y-5">
        <h2 className="text-base font-bold text-[#3E2723]">{configAba.label}</h2>

        {podeEditar && (
          <form
            onSubmit={handleAdicionar}
            className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
          >
            <div className={configAba.temContato ? '' : 'md:col-span-3'}>
              <label className="block text-xs font-medium text-[#5D4037] mb-1">
                Nome *
              </label>
              <input
                type="text"
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder={`Adicionar em ${configAba.label.toLowerCase()}...`}
                className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
              />
            </div>

            {configAba.temContato && (
              <>
                <div>
                  <label className="block text-xs font-medium text-[#5D4037] mb-1">
                    Telefone / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={telefone}
                    onChange={(e) => setTelefone(e.target.value)}
                    placeholder="(32) 99999-9999"
                    className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5D4037] mb-1">
                    E-mail
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="contato@empresa.com"
                    className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={salvando}
              className="inline-flex items-center justify-center gap-2 bg-[#4E342E] hover:bg-[#3E2723] text-white text-sm font-medium px-4 py-2 rounded-lg transition disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              {salvando ? 'Salvando...' : 'Adicionar'}
            </button>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#FAF7F4] text-[#5D4037] border-b border-[#E5DDD5] text-xs uppercase">
              <tr>
                <th className="py-2.5 px-3">Nome</th>
                {configAba.temContato && <th className="py-2.5 px-3">Telefone</th>}
                {configAba.temContato && <th className="py-2.5 px-3">E-mail</th>}
                <th className="py-2.5 px-3">Situação</th>
                {podeEditar && <th className="py-2.5 px-3 text-right">Ações</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE9E1]">
              {itens.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-[#8D6E63]">
                    Nenhum registro cadastrado nesta categoria.
                  </td>
                </tr>
              ) : (
                itens.map((it) => {
                  const emEdicao = editandoId === it.id;

                  return (
                    <tr key={it.id} className="hover:bg-[#FCFBF9]">
                      <td className="py-2.5 px-3 font-medium text-[#3E2723]">
                        {emEdicao ? (
                          <input
                            type="text"
                            value={editNome}
                            onChange={(e) => setEditNome(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSalvarEdicao(it.id);
                              if (e.key === 'Escape') cancelarEdicao();
                            }}
                            autoFocus
                            className="w-full rounded-lg border border-[#8D6E63] px-2.5 py-1.5 text-sm bg-white focus:outline-none focus:ring-1 focus:ring-[#4E342E]"
                          />
                        ) : (
                          it.nome
                        )}
                      </td>

                      {configAba.temContato && (
                        <td className="py-2.5 px-3 text-[#5D4037]">
                          {emEdicao ? (
                            <input
                              type="text"
                              value={editTelefone}
                              onChange={(e) => setEditTelefone(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSalvarEdicao(it.id);
                                if (e.key === 'Escape') cancelarEdicao();
                              }}
                              placeholder="(32) 99999-9999"
                              className="w-full rounded-lg border border-[#D7CCC8] px-2.5 py-1.5 text-sm bg-white"
                            />
                          ) : (
                            it.telefone || '—'
                          )}
                        </td>
                      )}

                      {configAba.temContato && (
                        <td className="py-2.5 px-3 text-[#5D4037]">
                          {emEdicao ? (
                            <input
                              type="email"
                              value={editEmail}
                              onChange={(e) => setEditEmail(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSalvarEdicao(it.id);
                                if (e.key === 'Escape') cancelarEdicao();
                              }}
                              placeholder="contato@empresa.com"
                              className="w-full rounded-lg border border-[#D7CCC8] px-2.5 py-1.5 text-sm bg-white"
                            />
                          ) : (
                            it.email || '—'
                          )}
                        </td>
                      )}

                      <td className="py-2.5 px-3">
                        {it.ativo ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Ativo
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-stone-600 bg-stone-100 px-2 py-0.5 rounded-full">
                            <XCircle className="w-3.5 h-3.5" /> Inativo
                          </span>
                        )}
                      </td>

                      {podeEditar && (
                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                          {emEdicao ? (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                disabled={salvandoEdicao || !editNome.trim()}
                                onClick={() => handleSalvarEdicao(it.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#4E342E] hover:bg-[#3E2723] text-white text-xs font-medium disabled:opacity-50"
                              >
                                <Check className="w-3.5 h-3.5" />
                                {salvandoEdicao ? 'Salvando...' : 'Salvar'}
                              </button>
                              <button
                                type="button"
                                disabled={salvandoEdicao}
                                onClick={cancelarEdicao}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#D7CCC8] text-[#5D4037] hover:bg-[#FAF7F4] text-xs font-medium"
                              >
                                <X className="w-3.5 h-3.5" /> Cancelar
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => iniciarEdicao(it)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-[#6D4C41] hover:text-[#3E2723] hover:underline"
                              >
                                <Pencil className="w-3.5 h-3.5" /> Editar
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAlternarStatus(it.id)}
                                className="text-xs font-medium text-[#4E342E] hover:underline"
                              >
                                {it.ativo ? 'Inativar' : 'Reativar'}
                              </button>
                            </div>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}