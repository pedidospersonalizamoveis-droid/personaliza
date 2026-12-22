import React, { useMemo, useState } from 'react';
import {
  Plus,
  Trash2,
  Paperclip,
  Save,
  Send,
  CheckCircle,
  PackageCheck,
  Store,
  Truck,
  Calendar,
} from 'lucide-react';
import {
  AnexoProduto,
  CategoriaCadastro,
  EntregaParcial,
  ItemCadastro,
  ItemPedido,
  Pedido,
  RegistroEtapa,
  StatusPedido,
  UsuarioSistema,
} from '../types/personaliza';
import { formatarDataCurta, formatarMoeda } from '../utils/metrics';
import { enviarAnexoProduto } from '../services/personalizaService';

interface NovoPedidoFormProps {
  cadastros: Record<CategoriaCadastro, ItemCadastro[]>;
  usuarioAtual: UsuarioSistema;
  totalPedidosExistentes: number;
  pedidoInicial?: Pedido | null;
  onSalvarPedido: (pedido: Pedido, acaoDescricao: string) => Promise<void>;
  onCancelar: () => void;
  onIrParaCadastrarCliente?: () => void;
}

function obterDataLocalISO() {
  const d = new Date();
  const ano = d.getFullYear();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

function isoParaDataInput(valor?: string): string {
  if (!valor) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) return valor;
  const d = new Date(valor);
  if (Number.isNaN(d.getTime())) return valor.slice(0, 10);
  const ano = d.getFullYear();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

function dataInputParaISO(dataStr: string): string {
  return `${dataStr}T15:00:00.000Z`;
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
  pedidoInicial = null,
  onSalvarPedido,
  onCancelar,
  onIrParaCadastrarCliente,
}: NovoPedidoFormProps) {
  const estaEditando = Boolean(pedidoInicial);
  const ehRascunhoEmEdicao = pedidoInicial?.status === 'Rascunho';

  const dataEntregaInicialRaw =
    pedidoInicial?.dataEntregaEfetiva ||
    pedidoInicial?.entregas?.[pedidoInicial.entregas.length - 1]?.dataEntrega ||
    pedidoInicial?.etapas?.find((e) => e.etapa === 'Entregue')?.conclusaoEm ||
    '';
  const dataEntregaInicialInput = isoParaDataInput(dataEntregaInicialRaw);
  const prazoValidadoInicialInput = isoParaDataInput(pedidoInicial?.prazoValidado);
  const pedidoFoiEntregue = Boolean(
    pedidoInicial?.status === 'Entregue' || dataEntregaInicialRaw
  );

  const [etapa, setEtapa] = useState<1 | 2 | 3 | 4>(1);
  const [salvando, setSalvando] = useState(false);
  const [erroValidacao, setErroValidacao] = useState<string | null>(null);

  const [dataVenda, setDataVenda] = useState(pedidoInicial?.dataVenda || obterDataLocalISO());
  const [cliente, setCliente] = useState(pedidoInicial?.cliente || '');
  const [telefone, setTelefone] = useState(pedidoInicial?.telefone || '');
  const [vendedor, setVendedor] = useState(pedidoInicial?.vendedor || '');
  const [canalVenda, setCanalVenda] = useState(pedidoInicial?.canalVenda || '');
  const [valorTotalVendido, setValorTotalVendido] = useState<number>(
    pedidoInicial?.valorTotalVendido || 0
  );
  const [observacoesVenda, setObservacoesVenda] = useState(
    pedidoInicial?.observacoesVenda || ''
  );
  const [modoTeste, setModoTeste] = useState(Boolean(pedidoInicial?.modoTeste));

  const [itens, setItens] = useState<ItemPedido[]>(() =>
    pedidoInicial?.itens && pedidoInicial.itens.length > 0
      ? pedidoInicial.itens.map((it) => ({
          ...it,
          anexos: [...(it.anexos || [])],
        }))
      : [criarItemVazio()]
  );

  // Fluxo Pronta Entrega na Loja
  const [prontaEntrega, setProntaEntrega] = useState(Boolean(pedidoInicial?.prontaEntrega));
  const [modalidadeProntaEntrega, setModalidadeProntaEntrega] = useState<'retirada' | 'entrega'>(
    pedidoInicial?.modalidadeProntaEntrega || 'retirada'
  );
  const [dataRetirada, setDataRetirada] = useState(
    pedidoInicial?.dataRetirada || obterDataLocalISO()
  );

  // Fluxo normal (produção) e datas do OTIF
  const [prazoSolicitado, setPrazoSolicitado] = useState(pedidoInicial?.prazoSolicitado || '');
  const [prazoValidado, setPrazoValidado] = useState(prazoValidadoInicialInput);
  const [dataEntregaEfetiva, setDataEntregaEfetiva] = useState(dataEntregaInicialInput);
  const [tipoEntrega, setTipoEntrega] = useState(pedidoInicial?.tipoEntrega || '');
  const [montagem, setMontagem] = useState(pedidoInicial?.montagem || '');
  const [enderecoEntrega, setEnderecoEntrega] = useState(pedidoInicial?.enderecoEntrega || '');
  const [observacoesEntrega, setObservacoesEntrega] = useState(
    pedidoInicial?.observacoesEntrega || ''
  );
  const [clienteAprovouEspecificacoes, setClienteAprovouEspecificacoes] = useState(
    Boolean(pedidoInicial?.clienteAprovouEspecificacoes)
  );

  const hojeISO = obterDataLocalISO();

  const ativos = (cat: CategoriaCadastro) =>
    (cadastros[cat] || []).filter((item) => item.ativo);

  const clientesAtivosOrdenados = useMemo(
    () =>
      (cadastros.clientes || [])
        .filter((item) => item.ativo)
        .slice()
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
    [cadastros.clientes]
  );

  const clienteAtualForaDaLista = Boolean(
    cliente && !clientesAtivosOrdenados.some((c) => c.nome === cliente)
  );
  const vendedorAtualForaDaLista = Boolean(
    vendedor && !ativos('vendedores').some((v) => v.nome === vendedor)
  );
  const canalAtualForaDaLista = Boolean(
    canalVenda && !ativos('canaisVenda').some((c) => c.nome === canalVenda)
  );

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

  const prazoReferenciaOtif =
    prazoValidado || (prontaEntrega && modalidadeProntaEntrega === 'retirada' ? dataRetirada : '');
  const qtdEntregueAtual = pedidoInicial?.quantidadeTotalEntregue || 0;
  const otifNoPrazoPrevisto =
    Boolean(dataEntregaEfetiva && prazoReferenciaOtif) &&
    dataEntregaEfetiva <= prazoReferenciaOtif;
  const otifCompletoPrevisto = qtdEntregueAtual >= quantidadeTotal;

  function handleAlterarPrazoValidado(novaData: string) {
    setPrazoValidado(novaData);
    if (prontaEntrega && modalidadeProntaEntrega === 'retirada') {
      setDataRetirada(novaData);
    }
  }

  function handleSelecionarCliente(nomeSelecionado: string) {
    setCliente(nomeSelecionado);
    const cadastrado = clientesAtivosOrdenados.find((c) => c.nome === nomeSelecionado);
    if (cadastrado) {
      setTelefone(cadastrado.telefone || '');
      setEnderecoEntrega(cadastrado.endereco || '');
    } else {
      setTelefone('');
      setEnderecoEntrega('');
    }
  }

  function alternarProntaEntrega(marcado: boolean) {
    setProntaEntrega(marcado);
    setErroValidacao(null);
    if (marcado) {
      setItens((prev) => prev.map((it) => ({ ...it, natureza: 'Pronta entrega' })));
    }
  }

  function atualizarItem(id: string, campo: keyof ItemPedido, valor: unknown) {
    setItens((prev) => {
      const atualizados = prev.map((it) => (it.id === id ? { ...it, [campo]: valor } : it));
      if (campo === 'natureza') {
        const todosPronta = atualizados.every((it) => it.natureza === 'Pronta entrega');
        if (todosPronta) {
          setProntaEntrega(true);
        }
      }
      return atualizados;
    });
  }

  async function handleAnexarArquivos(itemId: string, files: FileList | null) {
    if (!files || files.length === 0) return;
    const selecionados = Array.from(files).slice(0, 5);
    const novosAnexos: AnexoProduto[] = [];
    for (const file of selecionados) {
      if (file.size > 5 * 1024 * 1024) continue;
      const anexo = await enviarAnexoProduto(
        pedidoInicial?.id || `rascunho-${Date.now()}`,
        file
      );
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

  function validarFormulario(ignorarObrigatorios: boolean): boolean {
    if (ignorarObrigatorios) return true;

    if (!cliente.trim() || !vendedor || !canalVenda) {
      setErroValidacao('Selecione Cliente, Vendedor e Canal da venda na Etapa 1 antes de salvar.');
      setEtapa(1);
      return false;
    }
    if (itens.length === 0 || itens.some((it) => !it.produto)) {
      setErroValidacao('Selecione o produto em todos os itens da Etapa 2.');
      setEtapa(2);
      return false;
    }

    if (prontaEntrega) {
      if (modalidadeProntaEntrega === 'retirada' && !dataRetirada) {
        setErroValidacao('Informe a data da retirada na loja na Etapa 3.');
        setEtapa(3);
        return false;
      }
      if (modalidadeProntaEntrega === 'entrega' && !enderecoEntrega.trim()) {
        setErroValidacao('Informe o endereço de entrega do cliente na Etapa 3.');
        setEtapa(3);
        return false;
      }
    }

    return true;
  }

  async function salvarEdicao() {
    if (!pedidoInicial) return;
    setErroValidacao(null);
    if (!validarFormulario(ehRascunhoEmEdicao)) return;

    setSalvando(true);
    try {
      const agora = new Date().toISOString();
      const valorFinal = valorTotalVendido > 0 ? valorTotalVendido : somaItens;
      const prazoValidadoFinal =
        prazoValidado ||
        (prontaEntrega && modalidadeProntaEntrega === 'retirada' ? dataRetirada : '');

      const alterouDataEntrega =
        Boolean(dataEntregaEfetiva) && dataEntregaEfetiva !== dataEntregaInicialInput;
      const novaDataEntregaISO = dataEntregaEfetiva
        ? alterouDataEntrega
          ? dataInputParaISO(dataEntregaEfetiva)
          : pedidoInicial.dataEntregaEfetiva || dataInputParaISO(dataEntregaEfetiva)
        : pedidoInicial.dataEntregaEfetiva;

      let entregasAtualizadas = pedidoInicial.entregas || [];
      if (alterouDataEntrega && novaDataEntregaISO && entregasAtualizadas.length > 0) {
        entregasAtualizadas = entregasAtualizadas.map((ent, idx) => {
          const ehUltima = idx === entregasAtualizadas.length - 1;
          const dataEntInput = isoParaDataInput(ent.dataEntrega);
          if (ehUltima || (dataEntInput && dataEntInput > dataEntregaEfetiva)) {
            return { ...ent, dataEntrega: novaDataEntregaISO };
          }
          return ent;
        });
      }

      let etapasAtualizadas = pedidoInicial.etapas || [];
      if (alterouDataEntrega && novaDataEntregaISO && etapasAtualizadas.length > 0) {
        etapasAtualizadas = etapasAtualizadas.map((et) =>
          et.etapa === 'Entregue'
            ? {
                ...et,
                inicioEm: novaDataEntregaISO,
                conclusaoEm: novaDataEntregaISO,
              }
            : et
        );
      }

      const pedidoAtualizado: Pedido = {
        ...pedidoInicial,
        modoTeste,
        prontaEntrega,
        modalidadeProntaEntrega: prontaEntrega ? modalidadeProntaEntrega : undefined,
        dataRetirada:
          prontaEntrega && modalidadeProntaEntrega === 'retirada' ? dataRetirada : undefined,
        dataVenda,
        cliente: cliente.trim(),
        telefone: telefone.trim(),
        vendedor,
        canalVenda,
        valorTotalVendido: valorFinal,
        observacoesVenda: observacoesVenda.trim(),
        itens,
        prazoSolicitado: prontaEntrega
          ? modalidadeProntaEntrega === 'retirada'
            ? dataRetirada
            : dataVenda
          : prazoSolicitado,
        prazoValidado: prazoValidadoFinal,
        tipoEntrega: prontaEntrega
          ? modalidadeProntaEntrega === 'retirada'
            ? 'Retirada na Loja'
            : 'Entrega (Pronta Entrega)'
          : tipoEntrega,
        montagem: prontaEntrega ? 'Não se aplica' : montagem,
        enderecoEntrega:
          prontaEntrega && modalidadeProntaEntrega === 'retirada'
            ? 'Retirada na loja'
            : enderecoEntrega.trim(),
        observacoesEntrega: observacoesEntrega.trim(),
        clienteAprovouEspecificacoes: prontaEntrega ? true : clienteAprovouEspecificacoes,
        etapas: etapasAtualizadas,
        entregas: entregasAtualizadas,
        dataEntregaEfetiva: novaDataEntregaISO,
        quantidadeTotalSolicitada: quantidadeTotal,
        atualizadoEm: agora,
      };

      const partesAcao = ['Dados do pedido editados'];
      if (alterouDataEntrega) {
        partesAcao.push(`entrega ajustada para ${formatarDataCurta(dataEntregaEfetiva)}`);
      }
      if (prazoValidadoFinal !== prazoValidadoInicialInput) {
        partesAcao.push(
          `prazo validado ajustado para ${formatarDataCurta(prazoValidadoFinal)}`
        );
      }

      await onSalvarPedido(pedidoAtualizado, partesAcao.join(' • '));
    } finally {
      setSalvando(false);
    }
  }

  async function finalizar(statusDestino: StatusPedido) {
    setErroValidacao(null);
    if (!validarFormulario(statusDestino === 'Rascunho')) return;

    setSalvando(true);
    try {
      const agora = new Date().toISOString();
      const ano = new Date().getFullYear();
      const seq = String(totalPedidosExistentes + 1).padStart(3, '0');
      const prefixo = modoTeste ? 'TESTE' : 'PED';
      const numero = pedidoInicial?.numero || `${prefixo}-${ano}-${seq}`;
      const valorFinal = valorTotalVendido > 0 ? valorTotalVendido : somaItens;

      let statusFinal: StatusPedido = statusDestino;
      let etapasIniciais: RegistroEtapa[] = [];
      let entregasIniciais: EntregaParcial[] = [];
      let qtdEntregueInicial = 0;
      let dataEntregaEfetivaInicial: string | undefined = undefined;
      let acaoTexto = 'Pedido registrado';

      if (statusDestino === 'Rascunho') {
        statusFinal = 'Rascunho';
        etapasIniciais = pedidoInicial?.etapas?.length
          ? pedidoInicial.etapas
          : [
              {
                etapa: 'Rascunho',
                inicioEm: agora,
                responsavelEmail: usuarioAtual.email,
                responsavelNome: usuarioAtual.nome,
              },
            ];
        acaoTexto = pedidoInicial ? 'Rascunho atualizado' : 'Rascunho salvo';
      } else if (prontaEntrega) {
        if (modalidadeProntaEntrega === 'retirada') {
          const retiradaHojeOuPassada = Boolean(dataRetirada && dataRetirada <= hojeISO);
          if (retiradaHojeOuPassada) {
            statusFinal = 'Entregue';
            qtdEntregueInicial = quantidadeTotal;
            dataEntregaEfetivaInicial = agora;
            entregasIniciais = [
              {
                id: `ent-${Date.now()}`,
                dataEntrega: agora,
                quantidadeEntregue: quantidadeTotal,
                responsavelNome: usuarioAtual.nome,
                observacao: 'Venda pronta entrega finalizada com retirada na loja.',
              },
            ];
            etapasIniciais = [
              {
                etapa: 'Registrado',
                inicioEm: agora,
                conclusaoEm: agora,
                responsavelEmail: usuarioAtual.email,
                responsavelNome: usuarioAtual.nome,
                observacao: 'Pronta entrega — Retirada na loja',
              },
              {
                etapa: 'Entregue',
                inicioEm: agora,
                conclusaoEm: agora,
                responsavelEmail: usuarioAtual.email,
                responsavelNome: usuarioAtual.nome,
                observacao: `Retirada na loja em ${formatarDataCurta(dataRetirada)}`,
              },
            ];
            acaoTexto = 'Venda pronta entrega finalizada (Retirada na loja)';
          } else {
            statusFinal = 'Em expedição';
            etapasIniciais = [
              {
                etapa: 'Registrado',
                inicioEm: agora,
                conclusaoEm: agora,
                responsavelEmail: usuarioAtual.email,
                responsavelNome: usuarioAtual.nome,
                observacao: 'Pronta entrega — Retirada agendada na loja',
              },
              {
                etapa: 'Em expedição',
                inicioEm: agora,
                responsavelEmail: usuarioAtual.email,
                responsavelNome: usuarioAtual.nome,
                observacao: `Retirada agendada para ${formatarDataCurta(dataRetirada)}`,
              },
            ];
            acaoTexto = `Pronta entrega registrada — Retirada agendada para ${formatarDataCurta(
              dataRetirada
            )}`;
          }
        } else {
          statusFinal = 'Em expedição';
          etapasIniciais = [
            {
              etapa: 'Registrado',
              inicioEm: agora,
              conclusaoEm: agora,
              responsavelEmail: usuarioAtual.email,
              responsavelNome: usuarioAtual.nome,
              observacao: 'Pronta entrega — Enviado direto para entrega',
            },
            {
              etapa: 'Em expedição',
              inicioEm: agora,
              responsavelEmail: usuarioAtual.email,
              responsavelNome: usuarioAtual.nome,
              observacao: `Endereço: ${enderecoEntrega.trim()}`,
            },
          ];
          acaoTexto = 'Pronta entrega registrada e enviada direto para Entrega';
        }
      } else {
        etapasIniciais =
          statusDestino === 'Em análise técnica'
            ? [
                {
                  etapa: 'Registrado',
                  inicioEm: agora,
                  conclusaoEm: agora,
                  responsavelEmail: usuarioAtual.email,
                  responsavelNome: usuarioAtual.nome,
                },
                {
                  etapa: 'Em análise técnica',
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

        acaoTexto =
          statusDestino === 'Em análise técnica'
            ? 'Pedido registrado e enviado para análise técnica'
            : 'Pedido registrado';
      }

      const novoPedido: Pedido = {
        id: pedidoInicial?.id || `temp-${Date.now()}`,
        numero,
        modoTeste,
        prontaEntrega,
        modalidadeProntaEntrega: prontaEntrega ? modalidadeProntaEntrega : undefined,
        dataRetirada:
          prontaEntrega && modalidadeProntaEntrega === 'retirada' ? dataRetirada : undefined,
        dataVenda,
        cliente: cliente.trim(),
        telefone: telefone.trim(),
        vendedor,
        canalVenda,
        valorTotalVendido: valorFinal,
        observacoesVenda: observacoesVenda.trim(),
        itens,
        prazoSolicitado: prontaEntrega
          ? modalidadeProntaEntrega === 'retirada'
            ? dataRetirada
            : dataVenda
          : prazoSolicitado,
        prazoValidado: prontaEntrega
          ? modalidadeProntaEntrega === 'retirada'
            ? dataRetirada
            : ''
          : '',
        tipoEntrega: prontaEntrega
          ? modalidadeProntaEntrega === 'retirada'
            ? 'Retirada na Loja'
            : 'Entrega (Pronta Entrega)'
          : tipoEntrega,
        montagem: prontaEntrega ? 'Não se aplica' : montagem,
        enderecoEntrega:
          prontaEntrega && modalidadeProntaEntrega === 'retirada'
            ? 'Retirada na loja'
            : enderecoEntrega.trim(),
        observacoesEntrega: observacoesEntrega.trim(),
        clienteAprovouEspecificacoes: prontaEntrega ? true : clienteAprovouEspecificacoes,
        status: statusFinal,
        etapas: etapasIniciais,
        entregas: entregasIniciais,
        dataEntregaEfetiva: dataEntregaEfetivaInicial,
        quantidadeTotalSolicitada: quantidadeTotal,
        quantidadeTotalEntregue: qtdEntregueInicial,
        criadoPor: pedidoInicial?.criadoPor || usuarioAtual.nome,
        criadoEm: pedidoInicial?.criadoEm || agora,
        atualizadoEm: agora,
      };

      await onSalvarPedido(novoPedido, acaoTexto);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#3E2723]">
            {estaEditando ? `Editar pedido ${pedidoInicial?.numero}` : 'Novo pedido'}
          </h1>
          <p className="text-sm text-[#795548]">
            {estaEditando
              ? `Editando informações do pedido (status atual: ${pedidoInicial?.status}). O histórico e as etapas serão preservados.`
              : 'Do atendimento à produção, sem perder os detalhes.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {prontaEntrega && (
            <span className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full bg-emerald-100 text-emerald-800">
              <PackageCheck className="w-3.5 h-3.5" /> PRONTA ENTREGA
            </span>
          )}
          <span
            className={`text-xs font-bold px-3 py-1 rounded-full ${
              modoTeste ? 'bg-purple-100 text-purple-800' : 'bg-[#EFE9E1] text-[#4E342E]'
            }`}
          >
            {modoTeste ? 'MODO TESTE' : 'REAL'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { num: 1, label: '1. Venda' },
          { num: 2, label: '2. Produtos' },
          { num: 3, label: prontaEntrega ? '3. Retirada / Entrega' : '3. Entrega' },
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

      {estaEditando && (
        <div className="bg-amber-50/70 rounded-xl border border-amber-200 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#3E2723]">
              <Calendar className="w-4 h-4 text-amber-800" />
              Datas e cálculo do OTIF
            </div>

            {pedidoFoiEntregue && prazoReferenciaOtif && dataEntregaEfetiva && (
              <span
                className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                  otifNoPrazoPrevisto && otifCompletoPrevisto
                    ? 'bg-emerald-100 text-emerald-800'
                    : otifNoPrazoPrevisto
                    ? 'bg-amber-100 text-amber-900'
                    : 'bg-red-100 text-red-800'
                }`}
              >
                {otifNoPrazoPrevisto && otifCompletoPrevisto
                  ? 'OTIF previsto: No prazo e completo'
                  : otifNoPrazoPrevisto
                  ? `No prazo • Atenção: qtd. entregue (${qtdEntregueAtual}) < solicitada (${quantidadeTotal})`
                  : `OTIF previsto: Fora do prazo (meta ${formatarDataCurta(prazoReferenciaOtif)})`}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block text-xs font-medium text-[#5D4037] mb-1">
                Prazo validado (meta do OTIF)
              </label>
              <input
                type="date"
                value={prazoValidado}
                onChange={(e) => handleAlterarPrazoValidado(e.target.value)}
                className="w-full rounded-lg border border-[#D7CCC8] bg-white px-3 py-2 text-sm"
              />
            </div>

            {pedidoFoiEntregue && (
              <div>
                <label className="block text-xs font-medium text-[#5D4037] mb-1">
                  Data efetiva de entrega / conclusão
                </label>
                <input
                  type="date"
                  value={dataEntregaEfetiva}
                  onChange={(e) => setDataEntregaEfetiva(e.target.value)}
                  className="w-full rounded-lg border border-[#D7CCC8] bg-white px-3 py-2 text-sm"
                />
              </div>
            )}

            <div>
              <button
                type="button"
                disabled={salvando}
                onClick={salvarEdicao}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium"
              >
                <Save className="w-4 h-4" />
                {salvando ? 'Salvando...' : 'Salvar datas e alterações'}
              </button>
            </div>
          </div>

          {pedidoFoiEntregue && (
            <p className="text-xs text-[#6D4C41]">
              Você pode ajustar a data efetiva de entrega mesmo após o pedido estar finalizado ou
              atrasado. Ao salvar, a data de entrega, o registro em <code>entregas</code> e a etapa{' '}
              <strong>Entregue</strong> são atualizados juntos para recalcular o OTIF.
            </p>
          )}
        </div>
      )}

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
                value={pedidoInicial?.numero || 'Gerado automaticamente ao salvar'}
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
              <select
                value={cliente}
                onChange={(e) => handleSelecionarCliente(e.target.value)}
                className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm bg-white"
              >
                <option value="">Selecione um cliente cadastrado</option>
                {clienteAtualForaDaLista && (
                  <option value={cliente}>{cliente} (atual do pedido)</option>
                )}
                {clientesAtivosOrdenados.map((c) => (
                  <option key={c.id} value={c.nome}>
                    {c.nome}
                  </option>
                ))}
              </select>
              {onIrParaCadastrarCliente && (
                <button
                  type="button"
                  onClick={onIrParaCadastrarCliente}
                  className="mt-1 text-xs font-medium text-[#6D4C41] hover:text-[#3E2723] hover:underline"
                >
                  Cliente não encontrado? Ir para Cadastrar novo cliente
                </button>
              )}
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
                {vendedorAtualForaDaLista && <option value={vendedor}>{vendedor}</option>}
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
                {canalAtualForaDaLista && <option value={canalVenda}>{canalVenda}</option>}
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
            {estaEditando ? (
              <button
                type="button"
                disabled={salvando}
                onClick={salvarEdicao}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium"
              >
                <Save className="w-4 h-4" /> {salvando ? 'Salvando...' : 'Salvar alterações'}
              </button>
            ) : (
              <button
                type="button"
                disabled={salvando}
                onClick={() => finalizar('Rascunho')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#D7CCC8] text-sm text-[#4E342E] hover:bg-[#FAF7F4]"
              >
                <Save className="w-4 h-4" /> Salvar rascunho
              </button>
            )}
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
                    {item.produto && !ativos('produtos').some((p) => p.nome === item.produto) && (
                      <option value={item.produto}>{item.produto}</option>
                    )}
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
                    {item.material &&
                      !ativos('materiais').some((m) => m.nome === item.material) && (
                        <option value={item.material}>{item.material}</option>
                      )}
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
                    {item.cor && !ativos('cores').some((c) => c.nome === item.cor) && (
                      <option value={item.cor}>{item.cor}</option>
                    )}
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
                    {item.acabamento &&
                      !ativos('acabamentos').some((a) => a.nome === item.acabamento) && (
                        <option value={item.acabamento}>{item.acabamento}</option>
                      )}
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
                    {item.componentes &&
                      !ativos('componentes').some((c) => c.nome === item.componentes) && (
                        <option value={item.componentes}>{item.componentes}</option>
                      )}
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

          <div className="bg-emerald-50/70 rounded-xl border border-emerald-200 p-4">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={prontaEntrega}
                onChange={(e) => alternarProntaEntrega(e.target.checked)}
                className="mt-1 rounded accent-emerald-700"
              />
              <div>
                <div className="text-sm font-bold text-emerald-900 flex items-center gap-1.5">
                  <PackageCheck className="w-4 h-4" />
                  Este produto já está a pronta entrega na loja
                </div>
                <p className="text-xs text-emerald-800 mt-0.5">
                  Pula aprovação técnica e produção — na próxima etapa você escolhe apenas Retirada
                  na loja ou Entrega.
                </p>
              </div>
            </label>
          </div>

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

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setEtapa(1)}
                className="px-4 py-2 rounded-lg border border-[#D7CCC8] text-sm text-[#5D4037]"
              >
                Voltar
              </button>
              {estaEditando && (
                <button
                  type="button"
                  disabled={salvando}
                  onClick={salvarEdicao}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium"
                >
                  <Save className="w-4 h-4" /> {salvando ? 'Salvando...' : 'Salvar alterações'}
                </button>
              )}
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
          <div className="bg-emerald-50/70 rounded-xl border border-emerald-200 p-4">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={prontaEntrega}
                onChange={(e) => alternarProntaEntrega(e.target.checked)}
                className="mt-1 rounded accent-emerald-700"
              />
              <div>
                <div className="text-sm font-bold text-emerald-900 flex items-center gap-1.5">
                  <PackageCheck className="w-4 h-4" />
                  Produto a pronta entrega na loja
                </div>
                <p className="text-xs text-emerald-800 mt-0.5">
                  Marque se o produto já está disponível em estoque na loja. O pedido vai pular
                  análise técnica, aprovação e produção.
                </p>
              </div>
            </label>
          </div>

          {prontaEntrega ? (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-bold text-[#3E2723]">3. Forma de retirada</h2>
                <p className="text-xs text-[#795548]">
                  Escolha como o cliente vai receber o produto a pronta entrega.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setModalidadeProntaEntrega('retirada')}
                  className={`p-4 rounded-xl border text-left transition flex items-start gap-3 ${
                    modalidadeProntaEntrega === 'retirada'
                      ? 'border-emerald-700 bg-emerald-50 ring-1 ring-emerald-700/20'
                      : 'border-[#E5DDD5] bg-white hover:bg-[#FAF7F4]'
                  }`}
                >
                  <Store
                    className={`w-5 h-5 mt-0.5 ${
                      modalidadeProntaEntrega === 'retirada'
                        ? 'text-emerald-700'
                        : 'text-[#8D6E63]'
                    }`}
                  />
                  <div>
                    <div className="text-sm font-bold text-[#3E2723]">Retirada na loja</div>
                    <div className="text-xs text-[#6D4C41] mt-0.5">
                      Informe a data da retirada. A venda é finalizada no dia da retirada.
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setModalidadeProntaEntrega('entrega')}
                  className={`p-4 rounded-xl border text-left transition flex items-start gap-3 ${
                    modalidadeProntaEntrega === 'entrega'
                      ? 'border-emerald-700 bg-emerald-50 ring-1 ring-emerald-700/20'
                      : 'border-[#E5DDD5] bg-white hover:bg-[#FAF7F4]'
                  }`}
                >
                  <Truck
                    className={`w-5 h-5 mt-0.5 ${
                      modalidadeProntaEntrega === 'entrega'
                        ? 'text-emerald-700'
                        : 'text-[#8D6E63]'
                    }`}
                  />
                  <div>
                    <div className="text-sm font-bold text-[#3E2723]">Entrega</div>
                    <div className="text-xs text-[#6D4C41] mt-0.5">
                      Vai direto para a aba de Entregas e entra no Painel de Vendas após a
                      confirmação.
                    </div>
                  </div>
                </button>
              </div>

              {modalidadeProntaEntrega === 'retirada' ? (
                <div className="max-w-sm space-y-2">
                  <label className="block text-xs font-medium text-[#5D4037]">
                    Data da retirada na loja *
                  </label>
                  <input
                    type="date"
                    required
                    value={dataRetirada}
                    onChange={(e) => {
                      const novaData = e.target.value;
                      setDataRetirada(novaData);
                      if (estaEditando && prontaEntrega && modalidadeProntaEntrega === 'retirada') {
                        setPrazoValidado(novaData);
                      }
                    }}
                    className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
                  />
                  <p className="text-xs text-[#795548]">
                    {dataRetirada && dataRetirada <= hojeISO
                      ? 'Como a retirada é hoje, a venda já será finalizada ao concluir o cadastro.'
                      : 'A venda ficará agendada e será finalizada automaticamente no dia da retirada.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-[#5D4037] mb-1">
                      Endereço de entrega *
                    </label>
                    <input
                      type="text"
                      required
                      value={enderecoEntrega}
                      onChange={(e) => setEnderecoEntrega(e.target.value)}
                      placeholder="Rua, número, bairro, ponto de referência, cidade"
                      className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5D4037] mb-1">
                      Observações da entrega (opcional)
                    </label>
                    <textarea
                      rows={2}
                      value={observacoesEntrega}
                      onChange={(e) => setObservacoesEntrega(e.target.value)}
                      placeholder="Melhor horário, contato no local..."
                      className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              <div>
                <h2 className="text-lg font-bold text-[#3E2723]">3. Entrega e montagem</h2>
                <p className="text-xs text-[#795548]">
                  O prazo validado para cálculo do OTIF é definido na aprovação técnica (e pode ser
                  ajustado no quadro de Datas acima durante a edição).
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
                    {tipoEntrega &&
                      !ativos('formasEntrega').some((f) => f.nome === tipoEntrega) && (
                        <option value={tipoEntrega}>{tipoEntrega}</option>
                      )}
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
                    {montagem && !ativos('tiposMontagem').some((m) => m.nome === montagem) && (
                      <option value={montagem}>{montagem}</option>
                    )}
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
            </>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => setEtapa(2)}
              className="px-4 py-2 rounded-lg border border-[#D7CCC8] text-sm text-[#5D4037]"
            >
              Voltar
            </button>
            {estaEditando && (
              <button
                type="button"
                disabled={salvando}
                onClick={salvarEdicao}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium"
              >
                <Save className="w-4 h-4" /> {salvando ? 'Salvando...' : 'Salvar alterações'}
              </button>
            )}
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
            <h2 className="text-lg font-bold text-[#3E2723]">
              {estaEditando ? '4. Revisão das alterações' : '4. Revisão e envio'}
            </h2>
            <p className="text-xs text-[#795548]">
              {estaEditando
                ? 'Confira os dados atualizados antes de salvar no pedido.'
                : prontaEntrega
                ? 'Pedido a pronta entrega: pula análise técnica, aprovação e produção.'
                : 'Confira os dados antes de registrar ou enviar diretamente para análise técnica.'}
            </p>
          </div>

          <div className="bg-emerald-50/70 rounded-xl border border-emerald-200 p-3.5 flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-emerald-900 cursor-pointer">
              <input
                type="checkbox"
                checked={prontaEntrega}
                onChange={(e) => {
                  const marcado = e.target.checked;
                  alternarProntaEntrega(marcado);
                  if (marcado) setEtapa(3);
                }}
                className="rounded accent-emerald-700"
              />
              Produto a pronta entrega na loja
            </label>
            {prontaEntrega && (
              <button
                type="button"
                onClick={() => setEtapa(3)}
                className="text-xs font-semibold text-emerald-800 hover:underline"
              >
                Alterar retirada / endereço
              </button>
            )}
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

            {prontaEntrega ? (
              <>
                <div>
                  <span className="text-xs text-[#8D6E63] block">Modalidade</span>
                  <span className="font-semibold text-emerald-800">
                    {modalidadeProntaEntrega === 'retirada'
                      ? 'Pronta entrega — Retirada na loja'
                      : 'Pronta entrega — Entrega'}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-[#8D6E63] block">
                    {modalidadeProntaEntrega === 'retirada'
                      ? 'Data da retirada'
                      : 'Endereço de entrega'}
                  </span>
                  <span className="font-medium">
                    {modalidadeProntaEntrega === 'retirada'
                      ? formatarDataCurta(dataRetirada)
                      : enderecoEntrega || 'Não informado'}
                  </span>
                </div>
              </>
            ) : (
              <>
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
              </>
            )}

            {estaEditando && (
              <>
                <div>
                  <span className="text-xs text-[#8D6E63] block">Prazo validado (OTIF)</span>
                  <span className="font-medium">{formatarDataCurta(prazoReferenciaOtif)}</span>
                </div>
                {pedidoFoiEntregue && (
                  <div>
                    <span className="text-xs text-[#8D6E63] block">
                      Data efetiva de entrega
                    </span>
                    <span className="font-medium">{formatarDataCurta(dataEntregaEfetiva)}</span>
                  </div>
                )}
              </>
            )}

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

            {estaEditando && !ehRascunhoEmEdicao ? (
              <>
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
                  onClick={salvarEdicao}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium"
                >
                  <Save className="w-4 h-4" />
                  {salvando ? 'Salvando...' : 'Salvar alterações do pedido'}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  disabled={salvando}
                  onClick={() => finalizar('Rascunho')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#D7CCC8] text-sm text-[#4E342E] hover:bg-[#FAF7F4]"
                >
                  <Save className="w-4 h-4" /> Salvar rascunho
                </button>

                {prontaEntrega ? (
                  modalidadeProntaEntrega === 'retirada' ? (
                    <button
                      type="button"
                      disabled={salvando}
                      onClick={() => finalizar('Entregue')}
                      className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium"
                    >
                      <Store className="w-4 h-4" />
                      {dataRetirada && dataRetirada <= hojeISO
                        ? 'Finalizar venda (Retirada na loja)'
                        : 'Confirmar retirada agendada'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={salvando}
                      onClick={() => finalizar('Em expedição')}
                      className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium"
                    >
                      <Truck className="w-4 h-4" /> Enviar direto para Entregas
                    </button>
                  )
                ) : (
                  <>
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
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
