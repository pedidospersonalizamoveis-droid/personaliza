import React, { useMemo, useState } from 'react';
import {
  Users,
  Plus,
  Search,
  Pencil,
  CheckCircle2,
  XCircle,
  Phone,
  MapPin,
  Mail,
  Save,
  X,
} from 'lucide-react';
import { ItemCadastro, Pedido } from '../types/personaliza';

interface ClientesPanelProps {
  clientes: ItemCadastro[];
  pedidos: Pedido[];
  podeEditar: boolean;
  onSalvarClientes: (itens: ItemCadastro[]) => Promise<void>;
}

export function ClientesPanel({
  clientes,
  pedidos,
  podeEditar,
  onSalvarClientes,
}: ClientesPanelProps) {
  const [busca, setBusca] = useState('');
  const [mostrarInativos, setMostrarInativos] = useState(false);

  const [formAberto, setFormAberto] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');
  const [cpfCnpj, setCpfCnpj] = useState('');
  const [endereco, setEndereco] = useState('');
  const [observacao, setObservacao] = useState('');
  const [ativo, setAtivo] = useState(true);

  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);

  const pedidosPorCliente = useMemo(() => {
    const mapa = new Map<string, number>();
    pedidos.forEach((p) => {
      if (p.modoTeste || p.status === 'Cancelado') return;
      const chave = p.cliente.trim().toLowerCase();
      if (!chave) return;
      mapa.set(chave, (mapa.get(chave) || 0) + 1);
    });
    return mapa;
  }, [pedidos]);

  const clientesFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return clientes
      .filter((c) => {
        if (!mostrarInativos && !c.ativo) return false;
        if (!termo) return true;
        return (
          c.nome.toLowerCase().includes(termo) ||
          (c.telefone || '').toLowerCase().includes(termo) ||
          (c.email || '').toLowerCase().includes(termo) ||
          (c.cpfCnpj || '').toLowerCase().includes(termo) ||
          (c.endereco || '').toLowerCase().includes(termo)
        );
      })
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  }, [clientes, busca, mostrarInativos]);

  function abrirNovoCadastro() {
    setErro(null);
    setEditandoId(null);
    setNome('');
    setTelefone('');
    setEmail('');
    setCpfCnpj('');
    setEndereco('');
    setObservacao('');
    setAtivo(true);
    setFormAberto(true);
  }

  function abrirEdicao(cliente: ItemCadastro) {
    setErro(null);
    setEditandoId(cliente.id);
    setNome(cliente.nome || '');
    setTelefone(cliente.telefone || '');
    setEmail(cliente.email || '');
    setCpfCnpj(cliente.cpfCnpj || '');
    setEndereco(cliente.endereco || '');
    setObservacao(cliente.observacao || '');
    setAtivo(cliente.ativo);
    setFormAberto(true);
  }

  function fecharFormulario() {
    setFormAberto(false);
    setEditandoId(null);
    setErro(null);
  }

  async function handleSalvar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);

    const nomeLimpo = nome.trim();
    if (!nomeLimpo) {
      setErro('Informe o nome do cliente.');
      return;
    }

    const duplicado = clientes.some(
      (c) => c.id !== editandoId && c.nome.trim().toLowerCase() === nomeLimpo.toLowerCase()
    );
    if (duplicado) {
      setErro('Já existe um cliente cadastrado com este nome.');
      return;
    }

    setSalvando(true);
    try {
      const registroLimpo: ItemCadastro = {
        id: editandoId || `cli-${Date.now()}`,
        nome: nomeLimpo,
        ativo,
        telefone: telefone.trim(),
        email: email.trim(),
        cpfCnpj: cpfCnpj.trim(),
        endereco: endereco.trim(),
        observacao: observacao.trim(),
      };

      const novaLista = editandoId
        ? clientes.map((c) => (c.id === editandoId ? registroLimpo : c))
        : [registroLimpo, ...clientes];

      await onSalvarClientes(novaLista);
      setMensagemSucesso(
        editandoId
          ? 'Dados do cliente atualizados no banco de dados.'
          : 'Cliente cadastrado com sucesso no banco de dados.'
      );
      setTimeout(() => setMensagemSucesso(null), 3000);
      fecharFormulario();
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao salvar cliente no banco de dados.');
    } finally {
      setSalvando(false);
    }
  }

  async function alternarStatus(cliente: ItemCadastro) {
    if (!podeEditar) return;
    const novaLista = clientes.map((c) =>
      c.id === cliente.id ? { ...c, ativo: !c.ativo } : c
    );
    await onSalvarClientes(novaLista);
  }

  const totalAtivos = clientes.filter((c) => c.ativo).length;

  return (
    <div className="space-y-5 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#3E2723] flex items-center gap-2">
            <Users className="w-6 h-6 text-[#6D4C41]" />
            Clientes
          </h1>
          <p className="text-sm text-[#795548]">
            Cadastre e mantenha os dados dos clientes salvos no banco de dados.
          </p>
        </div>

        {podeEditar && !formAberto && (
          <button
            type="button"
            onClick={abrirNovoCadastro}
            className="inline-flex items-center justify-center gap-2 bg-[#4E342E] hover:bg-[#3E2723] text-white text-sm font-medium px-4 py-2.5 rounded-xl transition"
          >
            <Plus className="w-4 h-4" />
            Novo cliente
          </button>
        )}
      </div>

      {mensagemSucesso && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium">
          {mensagemSucesso}
        </div>
      )}

      {/* Formulário de Cadastro / Edição */}
      {formAberto && podeEditar && (
        <form
          onSubmit={handleSalvar}
          className="bg-white rounded-xl border border-[#D7CCC8] p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#3E2723]">
              {editandoId ? 'Editar cliente' : 'Cadastrar novo cliente'}
            </h2>
            <button
              type="button"
              onClick={fecharFormulario}
              className="p-1.5 rounded-lg text-[#8D6E63] hover:bg-[#FAF7F4]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {erro && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs">
              {erro}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2">
              <label className="block text-xs font-medium text-[#5D4037] mb-1">
                Nome completo / Razão social *
              </label>
              <input
                type="text"
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex.: Maria Fernanda Silva"
                className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
              />
            </div>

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
              <label className="block text-xs font-medium text-[#5D4037] mb-1">E-mail</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="cliente@email.com"
                className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5D4037] mb-1">CPF / CNPJ</label>
              <input
                type="text"
                value={cpfCnpj}
                onChange={(e) => setCpfCnpj(e.target.value)}
                placeholder="000.000.000-00"
                className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5D4037] mb-1">Status</label>
              <select
                value={ativo ? 'ativo' : 'inativo'}
                onChange={(e) => setAtivo(e.target.value === 'ativo')}
                className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm bg-white"
              >
                <option value="ativo">Ativo</option>
                <option value="inativo">Inativo</option>
              </select>
            </div>

            <div className="md:col-span-2 lg:col-span-3">
              <label className="block text-xs font-medium text-[#5D4037] mb-1">
                Endereço completo
              </label>
              <input
                type="text"
                value={endereco}
                onChange={(e) => setEndereco(e.target.value)}
                placeholder="Rua, número, complemento, bairro, cidade - UF"
                className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
              />
            </div>

            <div className="md:col-span-2 lg:col-span-3">
              <label className="block text-xs font-medium text-[#5D4037] mb-1">
                Observações do cliente
              </label>
              <textarea
                rows={2}
                value={observacao}
                onChange={(e) => setObservacao(e.target.value)}
                placeholder="Preferências, ponto de referência, dados de contato adicional..."
                className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="submit"
              disabled={salvando}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#4E342E] hover:bg-[#3E2723] text-white text-sm font-medium"
            >
              <Save className="w-4 h-4" />
              {salvando ? 'Salvando...' : 'Salvar cliente'}
            </button>
            <button
              type="button"
              onClick={fecharFormulario}
              className="px-4 py-2 rounded-lg border border-[#D7CCC8] text-sm text-[#5D4037] hover:bg-[#FAF7F4]"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {/* Barra de Busca e Filtros */}
      <div className="bg-white rounded-xl border border-[#E5DDD5] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-[#8D6E63] absolute left-3 top-2.5" />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar cliente por nome, telefone, CPF/CNPJ ou endereço..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#D7CCC8] focus:outline-none focus:border-[#4E342E]"
          />
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-[#5D4037] cursor-pointer">
          <input
            type="checkbox"
            checked={mostrarInativos}
            onChange={(e) => setMostrarInativos(e.target.checked)}
            className="rounded accent-[#4E342E]"
          />
          Mostrar clientes inativos
        </label>

        <span className="text-xs text-[#8D6E63]">
          {clientesFiltrados.length} exibido(s) • {totalAtivos} ativo(s)
        </span>
      </div>

      {/* Lista de Clientes */}
      <div className="bg-white rounded-xl border border-[#E5DDD5] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#FAF7F4] text-[#5D4037] border-b border-[#E5DDD5] text-xs uppercase">
              <tr>
                <th className="py-3 px-4">Cliente</th>
                <th className="py-3 px-4">Contato</th>
                <th className="py-3 px-4">Endereço</th>
                <th className="py-3 px-4 text-center">Pedidos</th>
                <th className="py-3 px-4">Status</th>
                {podeEditar && <th className="py-3 px-4 text-right">Ações</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE9E1]">
              {clientesFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={podeEditar ? 6 : 5} className="py-10 text-center text-[#8D6E63]">
                    Nenhum cliente encontrado. Clique em <strong>Novo cliente</strong> para
                    cadastrar.
                  </td>
                </tr>
              ) : (
                clientesFiltrados.map((c) => {
                  const qtdPedidos = pedidosPorCliente.get(c.nome.trim().toLowerCase()) || 0;
                  return (
                    <tr key={c.id} className="hover:bg-[#FCFBF9]">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#3E2723]">{c.nome}</div>
                        {c.cpfCnpj && (
                          <div className="text-xs text-[#8D6E63]">Doc.: {c.cpfCnpj}</div>
                        )}
                        {c.observacao && (
                          <div className="text-xs text-[#795548] mt-0.5">{c.observacao}</div>
                        )}
                      </td>

                      <td className="py-3 px-4 text-xs text-[#5D4037] space-y-1">
                        {c.telefone ? (
                          <div className="flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-[#8D6E63]" />
                            {c.telefone}
                          </div>
                        ) : (
                          <span className="text-[#8D6E63]">Sem telefone</span>
                        )}
                        {c.email && (
                          <div className="flex items-center gap-1.5">
                            <Mail className="w-3.5 h-3.5 text-[#8D6E63]" />
                            {c.email}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 text-xs text-[#5D4037] max-w-xs">
                        {c.endereco ? (
                          <div className="flex items-start gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#8D6E63] shrink-0 mt-0.5" />
                            <span>{c.endereco}</span>
                          </div>
                        ) : (
                          <span className="text-[#8D6E63]">—</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-center text-xs font-semibold text-[#3E2723]">
                        {qtdPedidos}
                      </td>

                      <td className="py-3 px-4">
                        <button
                          type="button"
                          disabled={!podeEditar}
                          onClick={() => alternarStatus(c)}
                          className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-0.5 rounded-full border ${
                            c.ativo
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-stone-100 text-stone-600 border-stone-200'
                          }`}
                        >
                          {c.ativo ? (
                            <>
                              <CheckCircle2 className="w-3 h-3" /> Ativo
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3 h-3" /> Inativo
                            </>
                          )}
                        </button>
                      </td>

                      {podeEditar && (
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => abrirEdicao(c)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#4E342E] hover:underline"
                          >
                            <Pencil className="w-3.5 h-3.5" /> Editar
                          </button>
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
