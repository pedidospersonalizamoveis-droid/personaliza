import React, { useMemo, useState } from 'react';
import { Plus, Trash2, Paperclip, Save, Send, CheckCircle } from 'lucide-react';
import {
  AnexoProduto,
  CategoriaCadastro,
  ItemCadastro,
  ItemPedido,
  Pedido,
  StatusPedido,
  UsuarioSistema,
} from '../types/personaliza';
import { formatarDataCurta, formatarMoeda } from '../utils/metrics';
import { enviarAnexoProduto } from '../services/personalizaService';

interface NovoPedidoFormProps {
  cadastros: Record<CategoriaCadastro, ItemCadastro[]>;
  usuarioAtual: UsuarioSistema;
  totalPedidosExistentes: number;
  onSalvarPedido: (pedido: Pedido, acaoDescricao: string) => Promise<void>;
  onCancelar: () => void;
}

function criarItemVazio(): ItemPedido {
  return {
    id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    produto: '',
    natureza: 'Personalizado',
    quantidade: 1,
    valorUnitario: 0,
    desconto: 0,
    larguraCm: '',
    alturaCm: '',
    profundidadeCm: '',
    espessuraMm: '',
    material: '',
    cor: '',
    acabamento: '',
    componentes: '',
    tecido: '',
    iluminacao: '',
    medidasAdicionais: '',
    detalhes: '',
    exigeAprovacaoCliente: false,
    anexos: [],
  };
}

export function NovoPedidoForm({
  cadastros,
  usuarioAtual,
  totalPedidosExistentes,
  onSalvarPedido,
  onCancelar,
}: NovoPedidoFormProps) {
  const [etapa, setEtapa] = useState<1 | 2 | 3 | 4>(1);
  const [salvando, setSalvando] = useState(false);
  const [erroValidacao, setErroValidacao] = useState<string | null>(null);

  const [dataVenda, setDataVenda] = useState(new Date().toISOString().slice(0, 10));
  const [cliente, setCliente] = useState('');
  const [telefone, setTelefone] = useState('');
  const [vendedor, setVendedor] = useState('');
  const [canalVenda, setCanalVenda] = useState('');
  const [valorTotalVendido, setValorTotalVendido] = useState<number>(0);
  const [observacoesVenda, setObservacoesVenda] = useState('');
  const [modoTeste, setModoTeste] = useState(false);

  const [itens, setItens] = useState<ItemPedido[]>([criarItemVazio()]);

  const [prazoSolicitado, setPrazoSolicitado] = useState('');
  const [tipoEntrega, setTipoEntrega] = useState('');
  const [montagem, setMontagem] = useState('');
  const [enderecoEntrega, setEnderecoEntrega] = useState('');
  const [observacoesEntrega, setObservacoesEntrega] = useState('');
  const [clienteAprovouEspecificacoes, setClienteAprovouEspecificacoes] = useState(false);

  const ativos = (cat: CategoriaCadastro) =>
    (cadastros[cat] || []).filter((item) => item.ativo);

  const somaItens = useMemo(() => {
    return itens.reduce((acc, it) => {
      const subtotal = Math.max(0, it.quantidade * it.valorUnitario - it.desconto);
      return acc + subtotal;
    }, 0);
  }, [itens]);

  const quantidadeTotal = useMemo(
    () => itens.reduce((acc, it) => acc + (Number(it.quantidade) || 0), 0),
    [itens]
  );

  function atualizarItem(id: string, campo: keyof ItemPedido, valor: unknown) {
    setItens((prev) =>
      prev.map((it) => (it.id === id ? { ...it, [campo]: valor } : it))
    );
  }

  async function handleAnexarArquivos(itemId: string, files: FileList | null) {
    if (!files || files.length === 0) return;
    const selecionados = Array.from(files).slice(0, 5);
    const novosAnexos: AnexoProduto[] = [];
    for (const file of selecionados) {
      if (file.size > 5 * 1024 * 1024) continue;
      const anexo = await enviarAnexoProduto(`rascunho-${Date.now()}`, file);
      novosAnexos.push(anexo);
    }
    setItens((prev) =>
      prev.map((it) =>
        it.id === itemId
          ? { ...it, anexos: [...it.anexos, ...novosAnexos].slice(0, 5) }
          : it
      )
    );
  }

  async function finalizar(statusDestino: StatusPedido) {
    setErroValidacao(null);

    if (statusDestino !== 'Rascunho') {
      if (!cliente.trim() || !vendedor || !canalVenda) {
        setErroValidacao('Preencha Cliente, Vendedor e Canal da venda na Etapa 1 antes de registrar.');
        setEtapa(1);
        return;
      }
      if (itens.length === 0 || itens.some((it) => !it.produto)) {
        setErroValidacao('Selecione o produto em todos os itens da Etapa 2.');
        setEtapa(2);
        return;
      }
    }

    setSalvando(true);
    try {
      const agora = new Date().toISOString();
      const ano = new Date().getFullYear();
      const seq = String(totalPedidosExistentes + 1).padStart(3, '0');
      const prefixo = modoTeste ? 'TESTE' : 'PED';
      const numero = `${prefixo}-${ano}-${seq}`;
      const valorFinal = valorTotalVendido > 0 ? valorTotalVendido : somaItens;

      const etapasIniciais =
        statusDestino === 'Em análise técnica'
          ? [
              {
                etapa: 'Registrado' as StatusPedido,
                inicioEm: agora,
                conclusaoEm: agora,
                responsavelEmail: usuarioAtual.email,
                responsavelNome: usuarioAtual.nome,
              },
              {
                etapa: 'Em análise técnica' as StatusPedido,
                inicioEm: agora,
                responsavelEmail: usuarioAtual.email,
                responsavelNome: usuarioAtual.nome,
              },
            ]
          : [
              {
                etapa: statusDestino,
                inicioEm: agora,
                responsavelEmail: usuarioAtual.email,
                responsavelNome: usuarioAtual.nome,
              },
            ];

      const novoPedido: Pedido = {
        id: `temp-${Date.now()}`,
        numero,
        modoTeste,
        dataVenda,
        cliente: cliente.trim(),
        telefone: telefone.trim(),
        vendedor,
        canalVenda,
        valorTotalVendido: valorFinal,
        observacoesVenda: observacoesVenda.trim(),
        itens,
        prazoSolicitado,
        prazoValidado: '',
        tipoEntrega,
        montagem,
        enderecoEntrega: enderecoEntrega.trim(),
        observacoesEntrega: observacoesEntrega.trim(),
        clienteAprovouEspecificacoes,
        status: statusDestino,
        etapas: etapasIniciais,
        entregas: [],
        quantidadeTotalSolicitada: quantidadeTotal,
        quantidadeTotalEntregue: 0,
        criadoPor: usuarioAtual.nome,
        criadoEm: agora,
        atualizadoEm: agora,
      };

      const acaoTexto =
        statusDestino === 'Rascunho'
          ? 'Rascunho salvo'
          : statusDestino === 'Em análise técnica'
          ? 'Pedido registrado e enviado para análise técnica'
          : 'Pedido registrado';

      await onSalvarPedido(novoPedido, acaoTexto);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#3E2723]">Novo pedido</h1>
          <p className="text-sm text-[#795548]">
            Do atendimento à produção, sem perder os detalhes.
          </p>
        </div>
        <span
          className={`text-xs font-bold px-3 py-1 rounded-full ${
            modoTeste ? 'bg-purple-100 text-purple-800' : 'bg-[#EFE9E1] text-[#4E342E]'
          }`}
        >
          {modoTeste ? 'MODO TESTE' : 'REAL'}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { num: 1, label: '1. Venda' },
          { num: 2, label: '2. Produtos' },
          { num: 3, label: '3. Entrega' },
          { num: 4, label: '4. Revisão' },
        ].map((step) => (
          <button
            key={step.num}
            type="button"
            onClick={() => setEtapa(step.num as 1 | 2 | 3 | 4)}
            className={`py-2.5 px-3 rounded-xl text-sm font-medium border transition ${
              etapa === step.num
                ? 'bg-[#E8DDD1] border-[#8D6E63] text-[#3E2723] font-semibold'
                : 'bg-white border-[#E5DDD5] text-[#6D4C41] hover:bg-[#FAF7F4]'
            }`}
          >
            {step.label}
          </button>
        ))}
      </div>

      {erroValidacao && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">
          {erroValidacao}
        </div>
      )}

      {etapa === 1 && (
        <div className="bg-white rounded-xl border border-[#E5DDD5] p-6 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-[#3E2723]">1. Dados da venda</h2>
            <p className="text-xs text-[#795548]">
              Registre o combinado comercial. Especificações podem ser completadas na etapa seguinte.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5D4037] mb-1">
                Número do pedido
              </label>
              <input
                type="text"
                disabled
                value="Gerado automaticamente ao salvar"
                className="w-full rounded-lg border border-[#E5DDD5] bg-[#FAF7F4] px-3 py-2 text-sm text-[#8D6E63]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5D4037] mb-1">
                Data da venda *
              </label>
              <input
                type="date"
                value={dataVenda}
                onChange={(e) => setDataVenda(e.target.value)}
                className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5D4037] mb-1">Cliente *</label>
              <input
                type="text"
                list="lista-clientes-cadastrados"
                value={cliente}
                onChange={(e) => setCliente(e.target.value)}
                placeholder="Nome do cliente"
                className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
              />
              <datalist id="lista-clientes-cadastrados">
                {ativos('clientes').map((c) => (
                  <option key={c.id} value={c.nome} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5D4037] mb-1">
                Contato (DDD + telefone)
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
              <label className="block text-xs font-medium text-[#5D4037] mb-1">Vendedor *</label>
              <select
                value={vendedor}
                onChange={(e) => setVendedor(e.target.value)}
                className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm bg-white"
              >
                <option value="">Selecione</option>
                {ativos('vendedores').map((v) => (
                  <option key={v.id} value={v.nome}>
                    {v.nome}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5D4037] mb-1">
                Canal da venda *
              </label>
              <select
                value={canalVenda}
                onChange={(e) => setCanalVenda(e.target.value)}
                className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm bg-white"
              >
                <option value="">Selecione</option>
                {ativos('canaisVenda').map((c) => (
                  <option key={c.id} value={c.nome}>
                    {c.nome}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5D4037] mb-1">
                Valor total vendido (R$)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={valorTotalVendido || ''}
                onChange={(e) => setValorTotalVendido(Number(e.target.value))}
                placeholder={somaItens > 0 ? String(somaItens) : '0,00'}
                className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5D4037] mb-1">
                Observações comerciais
              </label>
              <input
                type="text"
                value={observacoesVenda}
                onChange={(e) => setObservacoesVenda(e.target.value)}
                placeholder="Condições combinadas com o cliente"
                className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-[#5D4037] cursor-pointer">
            <input
              type="checkbox"
              checked={modoTeste}
              onChange={(e) => setModoTeste(e.target.checked)}
              className="rounded accent-purple-700"
            />
            Modo TESTE — não representa uma venda real
          </label>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={onCancelar}
              className="px-4 py-2 rounded-lg border border-[#D7CCC8] text-sm text-[#5D4037] hover:bg-[#FAF7F4]"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={salvando}
              onClick={() => finalizar('Rascunho')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#D7CCC8] text-sm text-[#4E342E] hover:bg-[#FAF7F4]"
            >
              <Save className="w-4 h-4" /> Salvar rascunho
            </button>
            <button
              type="button"
              onClick={() => setEtapa(2)}
              className="px-5 py-2 rounded-lg bg-[#4E342E] hover:bg-[#3E2723] text-white text-sm font-medium"
            >
              Continuar
            </button>
          </div>
        </div>
      )}

      {etapa === 2 && (
        <div className="space-y-4">
          {itens.map((item, idx) => (
            <div
              key={item.id}
              className="bg-white rounded-xl border border-[#E5DDD5] p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#3E2723]">Produto {idx + 1}</h3>
                {itens.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setItens((prev) => prev.filter((x) => x.id !== item.id))}
                    className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:underline"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remover produto
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="lg:col-span-2">
                  <label className="block text-xs font-medium text-[#5D4037] mb-1">Produto *</label>
                  <select
                    value={item.produto}
                    onChange={(e) => atualizarItem(item.id, 'produto', e.target.value)}
                    className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm bg-white"
                  >
                    <option value="">Selecione</option>
                    {ativos('produtos').map((p) => (
                      <option key={p.id} value={p.nome}>
                        {p.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#5D4037] mb-1">Natureza</label>
                  <select
                    value={item.natureza}
                    onChange={(e) => atualizarItem(item.id, 'natureza', e.target.value)}
                    className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm bg-white"
                  >
                    <option value="Personalizado">Personalizado</option>
                    <option value="Padrão">Padrão</option>
                    <option value="Pronta entrega">Pronta entrega</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#5D4037] mb-1">
                    Quantidade
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={item.quantidade}
                    onChange={(e) => atualizarItem(item.id, 'quantidade', Number(e.target.value))}
                    className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#5D4037] mb-1">
                    Valor unitário (R$)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={item.valorUnitario || ''}
                    onChange={(e) =>
                      atualizarItem(item.id, 'valorUnitario', Number(e.target.value))
                    }
                    className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#5D4037] mb-1">
                    Desconto do item (R$)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={item.desconto || ''}
                    onChange={(e) => atualizarItem(item.id, 'desconto', Number(e.target.value))}
                    className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#5D4037] mb-1">
                    Largura (cm)
                  </label>
                  <input
                    type="text"
                    value={item.larguraCm}
                    onChange={(e) => atualizarItem(item.id, 'larguraCm', e.target.value)}
                    className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#5D4037] mb-1">
                    Altura (cm)
                  </label>
                  <input
                    type="text"
                    value={item.alturaCm}
                    onChange={(e) => atualizarItem(item.id, 'alturaCm', e.target.value)}
                    className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#5D4037] mb-1">
                    Profundidade (cm)
                  </label>
                  <input
                    type="text"
                    value={item.profundidadeCm}
                    onChange={(e) => atualizarItem(item.id, 'profundidadeCm', e.target.value)}
                    className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#5D4037] mb-1">
                    Espessura (mm)
                  </label>
                  <input
                    type="text"
                    value={item.espessuraMm}
                    onChange={(e) => atualizarItem(item.id, 'espessuraMm', e.target.value)}
                    className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#5D4037] mb-1">Material</label>
                  <select
                    value={item.material}
                    onChange={(e) => atualizarItem(item.id, 'material', e.target.value)}
                    className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm bg-white"
                  >
                    <option value="">Selecione</option>
                    {ativos('materiais').map((m) => (
                      <option key={m.id} value={m.nome}>
                        {m.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#5D4037] mb-1">Cor</label>
                  <select
                    value={item.cor}
                    onChange={(e) => atualizarItem(item.id, 'cor', e.target.value)}
                    className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm bg-white"
                  >
                    <option value="">Selecione</option>
                    {ativos('cores').map((c) => (
                      <option key={c.id} value={c.nome}>
                        {c.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#5D4037] mb-1">
                    Acabamento
                  </label>
                  <select
                    value={item.acabamento}
                    onChange={(e) => atualizarItem(item.id, 'acabamento', e.target.value)}
                    className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm bg-white"
                  >
                    <option value="">Selecione</option>
                    {ativos('acabamentos').map((a) => (
                      <option key={a.id} value={a.nome}>
                        {a.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#5D4037] mb-1">
                    Componentes
                  </label>
                  <select
                    value={item.componentes}
                    onChange={(e) => atualizarItem(item.id, 'componentes', e.target.value)}
                    className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm bg-white"
                  >
                    <option value="">Selecione</option>
                    {ativos('componentes').map((c) => (
                      <option key={c.id} value={c.nome}>
                        {c.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#5D4037] mb-1">Tecido</label>
                  <input
                    type="text"
                    value={item.tecido}
                    onChange={(e) => atualizarItem(item.id, 'tecido', e.target.value)}
                    className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#5D4037] mb-1">
                    Iluminação
                  </label>
                  <input
                    type="text"
                    value={item.iluminacao}
                    onChange={(e) => atualizarItem(item.id, 'iluminacao', e.target.value)}
                    className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#5D4037] mb-1">
                    Medidas adicionais / desenho técnico
                  </label>
                  <textarea
                    rows={2}
                    value={item.medidasAdicionais}
                    onChange={(e) => atualizarItem(item.id, 'medidasAdicionais', e.target.value)}
                    className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5D4037] mb-1">
                    Detalhes / especificação do produto
                  </label>
                  <textarea
                    rows={2}
                    value={item.detalhes}
                    onChange={(e) => atualizarItem(item.id, 'detalhes', e.target.value)}
                    className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="inline-flex items-center gap-2 text-sm text-[#5D4037] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={item.exigeAprovacaoCliente}
                    onChange={(e) =>
                      atualizarItem(item.id, 'exigeAprovacaoCliente', e.target.checked)
                    }
                    className="rounded accent-[#4E342E]"
                  />
                  Este item exige aprovação do cliente
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#4E342E] bg-[#FAF7F4] border border-[#D7CCC8] px-3 py-2 rounded-lg cursor-pointer hover:bg-[#EFE9E1]">
                  <Paperclip className="w-3.5 h-3.5" />
                  Anexar imagens / PDF (máx. 5)
                  <input
                    type="file"
                    multiple
                    accept="image/*,application/pdf"
                    onChange={(e) => handleAnexarArquivos(item.id, e.target.files)}
                    className="hidden"
                  />
                </label>
              </div>

              {item.anexos.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {item.anexos.map((anexo, i) => (
                    <span
                      key={i}
                      className="text-xs bg-[#EFE9E1] text-[#4E342E] px-2.5 py-1 rounded-md"
                    >
                      {anexo.nome}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}

          <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-xl border border-[#E5DDD5] p-4">
            <button
              type="button"
              onClick={() => setItens((prev) => [...prev, criarItemVazio()])}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#D7CCC8] text-sm font-medium text-[#4E342E] hover:bg-[#FAF7F4]"
            >
              <Plus className="w-4 h-4" /> Adicionar produto
            </button>

            <div className="text-sm font-semibold text-[#3E2723]">
              Soma dos itens: {formatarMoeda(somaItens)} ({quantidadeTotal} un.)
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEtapa(1)}
                className="px-4 py-2 rounded-lg border border-[#D7CCC8] text-sm text-[#5D4037]"
              >
                Voltar
              </button>
              <button
                type="button"
                onClick={() => setEtapa(3)}
                className="px-5 py-2 rounded-lg bg-[#4E342E] hover:bg-[#3E2723] text-white text-sm font-medium"
              >
                Continuar
              </button>
            </div>
          </div>
        </div>
      )}

      {etapa === 3 && (
        <div className="bg-white rounded-xl border border-[#E5DDD5] p-6 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-[#3E2723]">3. Entrega e montagem</h2>
            <p className="text-xs text-[#795548]">
              O prazo validado para cálculo do OTIF é definido na aprovação técnica, não nesta etapa.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5D4037] mb-1">
                Prazo solicitado pelo cliente (não é promessa)
              </label>
              <input
                type="date"
                value={prazoSolicitado}
                onChange={(e) => setPrazoSolicitado(e.target.value)}
                className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5D4037] mb-1">
                Tipo de entrega
              </label>
              <select
                value={tipoEntrega}
                onChange={(e) => setTipoEntrega(e.target.value)}
                className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm bg-white"
              >
                <option value="">Selecione</option>
                {ativos('formasEntrega').map((f) => (
                  <option key={f.id} value={f.nome}>
                    {f.nome}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5D4037] mb-1">Montagem</label>
              <select
                value={montagem}
                onChange={(e) => setMontagem(e.target.value)}
                className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm bg-white"
              >
                <option value="">Selecione</option>
                {ativos('tiposMontagem').map((m) => (
                  <option key={m.id} value={m.nome}>
                    {m.nome}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5D4037] mb-1">
                Endereço de entrega
              </label>
              <input
                type="text"
                value={enderecoEntrega}
                onChange={(e) => setEnderecoEntrega(e.target.value)}
                placeholder="Rua, número, bairro, cidade"
                className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5D4037] mb-1">
              Observações gerais de entrega
            </label>
            <textarea
              rows={2}
              value={observacoesEntrega}
              onChange={(e) => setObservacoesEntrega(e.target.value)}
              className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-[#5D4037] cursor-pointer">
            <input
              type="checkbox"
              checked={clienteAprovouEspecificacoes}
              onChange={(e) => setClienteAprovouEspecificacoes(e.target.checked)}
              className="rounded accent-[#4E342E]"
            />
            Cliente aprovou as especificações apresentadas
          </label>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setEtapa(2)}
              className="px-4 py-2 rounded-lg border border-[#D7CCC8] text-sm text-[#5D4037]"
            >
              Voltar
            </button>
            <button
              type="button"
              onClick={() => setEtapa(4)}
              className="px-5 py-2 rounded-lg bg-[#4E342E] hover:bg-[#3E2723] text-white text-sm font-medium"
            >
              Revisar pedido
            </button>
          </div>
        </div>
      )}

      {etapa === 4 && (
        <div className="bg-white rounded-xl border border-[#E5DDD5] p-6 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-[#3E2723]">4. Revisão e envio</h2>
            <p className="text-xs text-[#795548]">
              Confira os dados antes de registrar ou enviar diretamente para análise técnica.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm bg-[#FAF7F4] p-4 rounded-xl border border-[#EFE9E1]">
            <div>
              <span className="text-xs text-[#8D6E63] block">Cliente</span>
              <span className="font-medium">{cliente || 'Não informado'}</span>
            </div>
            <div>
              <span className="text-xs text-[#8D6E63] block">Vendedor / Canal</span>
              <span className="font-medium">
                {vendedor || '—'} • {canalVenda || '—'}
              </span>
            </div>
            <div>
              <span className="text-xs text-[#8D6E63] block">Valor vendido</span>
              <span className="font-bold text-[#3E2723]">
                {formatarMoeda(valorTotalVendido > 0 ? valorTotalVendido : somaItens)}
              </span>
            </div>
            <div>
              <span className="text-xs text-[#8D6E63] block">Prazo solicitado</span>
              <span className="font-medium">{formatarDataCurta(prazoSolicitado)}</span>
            </div>
            <div>
              <span className="text-xs text-[#8D6E63] block">Entrega / Montagem</span>
              <span className="font-medium">
                {tipoEntrega || '—'} • {montagem || '—'}
              </span>
            </div>
            <div>
              <span className="text-xs text-[#8D6E63] block">Total de itens</span>
              <span className="font-medium">
                {itens.length > 0
                  ? itens
                      .map(
                        (it) =>
                          `${it.produto || 'Produto não selecionado'} • ${it.quantidade} unidade(s)`
                      )
                      .join(', ')
                  : `${quantidadeTotal} unidade(s)`}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => setEtapa(3)}
              className="px-4 py-2 rounded-lg border border-[#D7CCC8] text-sm text-[#5D4037]"
            >
              Voltar
            </button>
            <button
              type="button"
              disabled={salvando}
              onClick={() => finalizar('Rascunho')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#D7CCC8] text-sm text-[#4E342E] hover:bg-[#FAF7F4]"
            >
              <Save className="w-4 h-4" /> Salvar rascunho
            </button>
            <button
              type="button"
              disabled={salvando}
              onClick={() => finalizar('Registrado')}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#4E342E] hover:bg-[#3E2723] text-white text-sm font-medium"
            >
              <CheckCircle className="w-4 h-4" /> Registrar pedido
            </button>
            <button
              type="button"
              disabled={salvando}
              onClick={() => finalizar('Em análise técnica')}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-sm font-medium"
            >
              <Send className="w-4 h-4" /> Enviar para análise técnica
            </button>
          </div>
        </div>
      )}
    </div>
  );
}