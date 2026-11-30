// src/pages/Admin/PartnersApproval/index.tsx

import { useEffect, useState, useCallback } from "react";
import {
  adminParceiroService,
  type ListarParceirosResponse,
  type Parceiro,
  type StatusAprovacao,
} from "../../../../services/adminParceiroService";
import {
  authService,
  type ParceiroIndicador,
} from "../../../../services/authService";

import StatusBadge from "../../../../components/ui/StatusBadge";
import AdminTopNav from "../../../../components/layout/AdminTopNav";
import AdminFilterDropdown, {
  type FilterOption,
} from "../../../../components/ui/AdminFilterDropdown";
import {
  CriarParceiroModal,
  NovoParceiroPayload,
} from "../../../../components/modal/CriarParceiroModal";
import {
  User,
  Phone,
  Mail,
  Eye,
  X,
  Check,
  Search,
  Clock,
  CheckCircle2,
  XCircle,
  Plus,
  Pencil,
  Trash2,
} from "lucide-react";
import Button from "../../../../components/ui/Button";
import Footer from "../../../../components/layout/Footer";
import SummaryCard from "../../../../components/ui/SummaryCard";
import { IndicadoresAmbientais } from "../../../../components/dash/IndicadoresAmbientais";
import Pagination from "../../../../components/ui/Pagination";
import { ConfirmarExclusaoModal } from "../../../../components/modal/ConfirmarExclusaoModal";
import { useToast } from "../../../../hooks/useToast";

interface ContagensParceiros {
  pendentes: number;
  aprovados: number;
  rejeitados: number;
  total: number;
}

type ModalTipo = "aprovar" | "rejeitar" | "detalhes" | null;

function formatarData(iso?: string | null): string {
  if (!iso) return "—";
  const data = new Date(iso);
  return data.toLocaleDateString("pt-BR");
}

function extrairTotal(
  resposta: ListarParceirosResponse | Parceiro[]
): number {
  if (Array.isArray(resposta)) {
    return resposta.length;
  }
  return resposta.total ?? 0;
}

function extrairItens(
  resposta: ListarParceirosResponse | Parceiro[]
): Parceiro[] {
  if (Array.isArray(resposta)) {
    return resposta;
  }
  return resposta.items ?? [];
}

function obterNomeOuRazaoSocial(parceiro: Parceiro): string {
  if (
    parceiro.tipoParceiro === "SOLIDARIO" ||
    parceiro.tipoParceiro === "COMUNITARIO"
  ) {
    return parceiro.nome || "—";
  }
  return parceiro.razaoSocial || parceiro.nome || "—";
}

export function PartnersApproval() {
  const { addToast } = useToast();
  const [parceiros, setParceiros] = useState<Parceiro[]>([]);
  const [indicadores, setIndicadores] = useState<ParceiroIndicador[]>([]);
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [observacaoModal, setObservacaoModal] = useState("");
  const [contagens, setContagens] = useState<ContagensParceiros | null>(null);
  const [isModalCriarOpen, setIsModalCriarOpen] = useState(false);
  const [parceiroExclusao, setParceiroExclusao] = useState<Parceiro | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  const [novaSenhaEdicao, setNovaSenhaEdicao] = useState("");

  // ----------------------------------------------------------
  // Paginação
  // ----------------------------------------------------------
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // ----------------------------------------------------------
  // Edição
  // ----------------------------------------------------------
  const [modoEdicao, setModoEdicao] = useState(false);
  const [parceiroEditando, setParceiroEditando] =
    useState<Parceiro | null>(null);

  // ----------------------------------------------------------
  // Filtros
  // ----------------------------------------------------------
  const [statusFiltro, setStatusFiltro] = useState<StatusAprovacao | "">("");
  const [termoBusca, setTermoBusca] = useState("");

  const [modal, setModal] = useState<{
    tipo: ModalTipo;
    parceiro: Parceiro | null;
  }>({
    tipo: null,
    parceiro: null,
  });

  const statusOptions: FilterOption[] = [
    { value: "", label: "Todos os Status" },
    { value: "PENDENTE", label: "Pendente" },
    { value: "APROVADO", label: "Aprovado" },
    { value: "REJEITADO", label: "Rejeitado" },
  ];

  const [mostrarResumoAmbiental, setMostrarResumoAmbiental] = useState(false);

  // ==========================================================
  // CARREGAR PARCEIROS
  // ==========================================================

  const carregarParceiros = useCallback(async () => {
    setLoading(true);
    try {
      const resposta = await adminParceiroService.listarParceiros({
        page,
        limit,
        statusAprovacao: statusFiltro || undefined,
        busca: termoBusca.trim() || undefined,
      });

      const itens = extrairItens(resposta);
      setParceiros(itens);

      if (!Array.isArray(resposta)) {
        setTotalPages(resposta.totalPages || 1);
        setTotalItems(resposta.total ?? itens.length);
      } else {
        setTotalPages(Math.ceil(itens.length / limit) || 1);
        setTotalItems(itens.length);
      }
    } catch (error) {
      console.error("Erro ao carregar parceiros:", error);
    } finally {
      setLoading(false);
    }
  }, [page, limit, statusFiltro, termoBusca]);

  const carregarContagensParceiros = useCallback(async () => {
    try {
      const resposta = await adminParceiroService.listarParceiros();

      if (!Array.isArray(resposta) && resposta.items) {
        const [pendentes, aprovados, rejeitados] = await Promise.all([
          adminParceiroService.listarParceiros({
            statusAprovacao: "PENDENTE",
          }),
          adminParceiroService.listarParceiros({
            statusAprovacao: "APROVADO",
          }),
          adminParceiroService.listarParceiros({
            statusAprovacao: "REJEITADO",
          }),
        ]);

        setContagens({
          pendentes: extrairTotal(pendentes),
          aprovados: extrairTotal(aprovados),
          rejeitados: extrairTotal(rejeitados),
          total: resposta.total ?? extrairTotal(resposta),
        });
        return;
      }

      const lista = Array.isArray(resposta) ? resposta : [];

      setContagens({
        pendentes: lista.filter(
          (p) => p.statusAprovacaoParceiro === "PENDENTE"
        ).length,
        aprovados: lista.filter(
          (p) => p.statusAprovacaoParceiro === "APROVADO"
        ).length,
        rejeitados: lista.filter(
          (p) => p.statusAprovacaoParceiro === "REJEITADO"
        ).length,
        total: lista.length,
      });
    } catch (error) {
      console.error("Erro ao carregar contagens de parceiros:", error);
    }
  }, []);

  useEffect(() => {
    carregarParceiros();
  }, [carregarParceiros]);

  useEffect(() => {
    carregarContagensParceiros();
  }, [carregarContagensParceiros]);

  useEffect(() => {
    async function carregarIndicadores() {
      try {
        const lista = await authService.listarParceirosIndicadores();
        setIndicadores(lista);
      } catch (error) {
        console.error("Erro ao carregar Parceiros e Organizações:", error);
      }
    }
    carregarIndicadores();
  }, []);

  // ==========================================================
  // HANDLERS DE FILTRO / PAGINAÇÃO
  // ==========================================================

  const handleFilterChange = (val: StatusAprovacao | "") => {
    setStatusFiltro(val);
    setPage(1);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTermoBusca(e.target.value);
    setPage(1);
  };

  const handlePageChange = (novaPagina: number) => {
    setPage(novaPagina);
  };

  const handleItemsPerPageChange = (novoLimit: number) => {
    setLimit(novoLimit);
    setPage(1);
  };

  // ==========================================================
  // HELPERS
  // ==========================================================

  const obterNomeParceiroIndicador = (parceiro: Parceiro): string => {
    if (parceiro.parceiroIndicador?.nome) {
      return parceiro.parceiroIndicador.nome;
    }

    if (
      parceiro.parceiroIndicadorId !== null &&
      parceiro.parceiroIndicadorId !== undefined
    ) {
      const encontrado = indicadores.find(
        (ind) => String(ind.id) === String(parceiro.parceiroIndicadorId)
      );

      if (encontrado) {
        return encontrado.nome;
      }
    }

    if (parceiro.outroParceiro?.trim()) {
      return parceiro.outroParceiro;
    }

    return "CataUnidos";
  };

  // ==========================================================
  // CRIAR PARCEIRO
  // ==========================================================

  const handleAbrirModalCriar = () => {
    setIsModalCriarOpen(true);
  };

  const handleConfirmarExclusao = async () => {
    if (!parceiroExclusao) return;

    setExcluindo(true);
    try {
      await adminParceiroService.excluirParceiro(parceiroExclusao.id);
      addToast({
        type: "success",
        message: "Parceiro excluído com sucesso.",
      });
      setParceiroExclusao(null);

      if (parceiros.length <= 1 && page > 1) {
        setPage((prev) => prev - 1);
      } else {
        await carregarParceiros();
      }
      await carregarContagensParceiros();
    } catch (error: any) {
      console.error("Erro ao excluir parceiro:", error);
      const mensagem =
        error?.response?.data?.message ||
        error?.message ||
        "Não foi possível excluir o parceiro.";
      addToast({ type: "error", message: mensagem });
    } finally {
      setExcluindo(false);
    }
  };

  const handleCriarParceiro = async (dados: NovoParceiroPayload) => {
    setSalvando(true);
    try {
      await adminParceiroService.criarParceiro({
        tipoPessoa: dados.tipoPessoa || null,
        tipoParceiro: dados.tipoParceiro,
        razaoSocial: dados.razaoSocial || null,
        nome: dados.nome || null,
        email: dados.email?.trim() || null,
        senha: dados.senha?.trim() || null,
        documento: dados.documento?.trim() || null,
        telefone: dados.telefone || null,
        aceiteMarketing: dados.aceiteMarketing,
        responsavelLegal: dados.responsavelLegal || null,
        responsavelLegalCpf: dados.responsavelLegalCpf || null,
        cep: dados.cep,
        logradouro: dados.logradouro,
        numero: dados.numero,
        cidade: dados.cidade,
        bairro: dados.bairro,
        estado: dados.estado,
        complemento: dados.complemento,
        categoria: dados.categoria,
        expectativaGeracao: dados.expectativaGeracao,
        capacidadeBombona: dados.capacidadeBombona,

        // Redes sociais já vêm no formato { tipo, valor }[]
        redesSociais: dados.redesSociais.map((rede) => rede.valor),

        site: dados.site,
        aceiteDivulgacao: dados.aceiteDivulgacao,

        parceiroIndicadorId: dados.parceiroIndicadorId,
        outroParceiro: dados.outroParceiro,
        comoConheceu: dados.comoConheceu || "Criado pelo Administrador",
        observacao: dados.observacao,

        longitude: dados.longitude,
        latitude: dados.latitude,

        criadoPorAdmin: true,
      });

      addToast({
        type: "success",
        message: dados.email?.trim()
          ? "Parceiro cadastrado e aprovado com sucesso!"
          : "Local cadastrado com sucesso (sem perfil de acesso / notificações por e-mail).",
      });

      await Promise.all([carregarParceiros(), carregarContagensParceiros()]);
      setIsModalCriarOpen(false);
    } catch (error) {
      console.error("Erro ao criar parceiro:", error);
      throw error;
    } finally {
      setSalvando(false);
    }
  };

  // ==========================================================
  // FILTRAGEM LOCAL
  // ==========================================================

  const parceirosFiltrados = parceiros.filter((parceiro) => {
    const atendeStatus =
      !statusFiltro || parceiro.statusAprovacaoParceiro === statusFiltro;

    const termo = termoBusca.toLowerCase().trim();
    const nomeExibicao = obterNomeOuRazaoSocial(parceiro).toLowerCase();
    const atendeBusca =
      !termo ||
      nomeExibicao.includes(termo) ||
      parceiro.nome?.toLowerCase().includes(termo) ||
      parceiro.razaoSocial?.toLowerCase().includes(termo) ||
      parceiro.email?.toLowerCase().includes(termo) ||
      parceiro.documento?.includes(termo);

    return atendeStatus && atendeBusca;
  });

  // ==========================================================
  // MODAIS
  // ==========================================================

  const abrirModal = (tipo: ModalTipo, parceiro: Parceiro) => {
    setObservacaoModal("");
    setModoEdicao(false);
    setParceiroEditando(null);
    setMostrarResumoAmbiental(false);
    setModal({ tipo, parceiro });
  };

  const fecharModal = () => {
    setMostrarResumoAmbiental(false);
    setModoEdicao(false);
    setParceiroEditando(null);
    setModal({
      tipo: null,
      parceiro: null,
    });
  };

  const processarAcaoModal = async () => {
    if (!modal.tipo || !modal.parceiro) return;

    setSalvando(true);
    try {
      const novoStatus: StatusAprovacao =
        modal.tipo === "aprovar" ? "APROVADO" : "REJEITADO";

      await adminParceiroService.atualizarStatusParceiro({
        id: modal.parceiro.id,
        status: novoStatus,
        observacao: observacaoModal.trim() || undefined,
      });

      await Promise.all([carregarParceiros(), carregarContagensParceiros()]);
      fecharModal();
    } catch (error) {
      console.error("Erro ao atualizar status do parceiro:", error);
    } finally {
      setSalvando(false);
    }
  };

  // ==========================================================
  // EDIÇÃO
  // ==========================================================

  const handleEditarParceiro = () => {
    if (modal.parceiro) {
      setParceiroEditando({ ...modal.parceiro });
      setNovaSenhaEdicao("");
      setModoEdicao(true);
    }
  };

  const handleCancelarEdicao = () => {
    setModoEdicao(false);
    setParceiroEditando(null);
    setNovaSenhaEdicao("");
  };

  const handleSalvarEdicao = async () => {
    if (!parceiroEditando) return;

    const emailEditado = parceiroEditando.email?.trim() || null;
    const senhaEditada = novaSenhaEdicao.trim();

    if (senhaEditada && senhaEditada.length < 6) {
      addToast({
        type: "error",
        message: "A senha deve ter no mínimo 6 caracteres.",
      });
      return;
    }

    if (senhaEditada && !emailEditado) {
      addToast({
        type: "error",
        message: "Informe um e-mail para definir uma senha de acesso.",
      });
      return;
    }

    setSalvando(true);
    try {
      const atualizado = await adminParceiroService.atualizarParceiro(
        parceiroEditando.id,
        {
          razaoSocial: parceiroEditando.razaoSocial,
          nome: parceiroEditando.nome,
          email: emailEditado,
          telefone: parceiroEditando.telefone,
          documento: parceiroEditando.documento?.trim() || null,
          responsavelLegal: parceiroEditando.responsavelLegal,
          ...(senhaEditada ? { senha: senhaEditada } : {}),
        }
      );

      await Promise.all([carregarParceiros(), carregarContagensParceiros()]);

      setModal((prev) => ({
        ...prev,
        parceiro: { ...parceiroEditando, ...atualizado },
      }));

      addToast({
        type: "success",
        message:
          emailEditado && senhaEditada
            ? "Parceiro atualizado e acesso à área do parceiro habilitado!"
            : "Dados do parceiro atualizados com sucesso.",
      });

      setModoEdicao(false);
      setParceiroEditando(null);
      setNovaSenhaEdicao("");
    } catch (error: any) {
      console.error("Erro ao atualizar parceiro:", error);
      const mensagem =
        error?.response?.data?.message ||
        error?.message ||
        "Erro ao salvar as alterações. Tente novamente.";
      addToast({ type: "error", message: mensagem });
    } finally {
      setSalvando(false);
    }
  };

  const handleInputEditChange = (campo: keyof Parceiro, valor: any) => {
    if (parceiroEditando) {
      setParceiroEditando((prev) => ({
        ...prev!,
        [campo]: valor,
      }));
    }
  };

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <AdminTopNav />

      <main className="w-full max-w-[1440px] mx-auto p-6 flex-1">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-green-primary mt-2 sm:mt-5 mb-1">
              Aprovação de Parceiros
            </h1>
            <p className="text-sm sm:text-base text-white-500">
              Analise, filtre e aprove os parceiros cadastrados.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative w-full sm:w-64">
              <input
                type="text"
                placeholder="Buscar parceiro..."
                value={termoBusca}
                onChange={handleSearchChange}
                className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-white-200 rounded-lg text-black-primary focus:outline-none focus:border-green-primary"
              />
              <Search className="w-4 h-4 text-white-400 absolute left-3 top-2.5" />
            </div>

             <div className="flex flex-row items-center gap-2 w-full sm:w-auto">

              <AdminFilterDropdown
                placeholder="Filtros"
                options={statusOptions}
                value={statusFiltro}
                onChange={(val) =>
                  handleFilterChange(val as StatusAprovacao | "")
                }
                />
              </div>
          </div>
        </div>

        {/* CARDS DE RESUMO */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          <SummaryCard
            label="Pendentes"
            value={contagens?.pendentes}
            subtext="Parceiros"
            labelColor="text-orange-primary"
            iconBgColor="bg-orange-200"
            icon={<Clock className="w-5 h-5 sm:w-6 sm:h-6 text-orange-primary" />}
          />

          <SummaryCard
            label="Aprovados"
            value={contagens?.aprovados}
            subtext="Parceiros"
            labelColor="text-green-primary"
            iconBgColor="bg-green-bg-card"
            icon={<CheckCircle2 className="w-5 h-5 sm:w-6 sm:h-6 text-green-primary" />}
          />

          <SummaryCard
            label="Rejeitados"
            value={contagens?.rejeitados}
            subtext="Parceiros"
            labelColor="text-red-primary"
            iconBgColor="bg-red-200"
            icon={<XCircle className="w-5 h-5 sm:w-6 sm:h-6 text-red-primary" />}
          />

          <SummaryCard
            label="Total de Parceiros"
            value={contagens?.total}
            subtext="Cadastrados"
            labelColor="text-green-primary"
            iconBgColor="bg-green-100"
            icon={<User className="w-5 h-5 sm:w-6 sm:h-6 text-green-primary" />}
          />
        </div>

        {/* BOTÃO NOVO PARCEIRO */}
        <div className="flex justify-end mb-4">
          <div className="inline-block">
            <Button
              variant="primary"
              size="sm"
              onClick={handleAbrirModalCriar}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-full"
            >
              <Plus className="w-3.5 h-3.5" />
              Novo Parceiro
            </Button>
          </div>
        </div>

        {/* TABELA */}
        <div className="bg-white rounded-xl shadow-sm border border-white-200 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-white bg-green-primary text-sm font-semibold">
                <th className="p-3 w-16">ID</th>
                <th className="p-3 w-64">Nome / Razão Social</th>
                <th className="p-3 w-48">Parceiro Indicador</th>
                <th className="p-3 w-48">E-mail / Telefone</th>
                <th className="p-3 w-32">Status</th>
                <th className="p-3 w-36">Ações</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-white-500">
                    Carregando parceiros...
                  </td>
                </tr>
              ) : parceirosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-white-500">
                    Nenhum parceiro encontrado com os filtros aplicados.
                  </td>
                </tr>
              ) : (
                parceirosFiltrados.map((parceiro) => {
                  const status = parceiro.statusAprovacaoParceiro || "PENDENTE";
                  const nomeExibicao = obterNomeOuRazaoSocial(parceiro);

                  return (
                    <tr
                      key={parceiro.id}
                      className="border-b border-white-100 last:border-0 hover:bg-white-50 transition-colors"
                    >
                      <td className="p-4 font-medium text-sm text-black-primary">
                        #{parceiro.id}
                      </td>

                      <td className="p-4">
                        <p className="font-semibold text-sm text-black-primary">
                          {nomeExibicao}
                        </p>
                        <span className="text-xs text-white-400">
                          {parceiro.tipoParceiro}
                          {parceiro.tipoPessoa ? ` (${parceiro.tipoPessoa})` : ""}
                        </span>
                      </td>

                      <td className="p-4 text-sm text-black-primary font-medium whitespace-nowrap">
                        {obterNomeParceiroIndicador(parceiro)}
                      </td>

                      <td className="p-4">
                        <p className="text-black-primary text-sm font-medium">
                          {parceiro.email || (
                            <span className="text-xs font-normal text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                              Sem e-mail (sem perfil)
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-white-500 mt-0.5">
                          {parceiro.telefone || "—"}
                        </p>
                      </td>

                      <td className="p-4 whitespace-nowrap">
                        <StatusBadge status={status} tipo="parceiro" />
                      </td>

                      <td className="p-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          {status === "PENDENTE" && (
                            <>
                              <button
                                onClick={() => abrirModal("aprovar", parceiro)}
                                className="p-1.5 rounded-lg border border-green-primary text-green-primary hover:bg-green-100 transition-colors cursor-pointer"
                                title="Aprovar Parceiro"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => abrirModal("rejeitar", parceiro)}
                                className="p-1.5 rounded-lg border border-red-primary text-red-primary hover:bg-red-100 transition-colors cursor-pointer"
                                title="Rejeitar Parceiro"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => abrirModal("detalhes", parceiro)}
                            className="p-1.5 rounded-lg border border-white-200 text-white-600 hover:text-black-primary hover:bg-green-100 transition-colors cursor-pointer"
                            title="Ver Detalhes"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setParceiroExclusao(parceiro)}
                            className="p-1.5 rounded-lg border border-red-primary text-red-primary hover:bg-red-100 transition-colors cursor-pointer"
                            title="Excluir Parceiro"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINAÇÃO */}
        {!loading && parceirosFiltrados.length > 0 && (
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            totalItems={totalItems}
            itemsPerPage={limit}
            onPageChange={handlePageChange}
            onItemsPerPageChange={handleItemsPerPageChange}
            itemsPerPageOptions={[10, 20, 50]}
          />
        )}

        {/* MODAL DE CONFIRMAÇÃO (APROVAR/REJEITAR) */}
        {(modal.tipo === "aprovar" || modal.tipo === "rejeitar") &&
          modal.parceiro && (
            <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-xl p-6 w-full max-w-sm shadow-xl animate-slide-down">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-bold text-lg text-green-primary">
                    {modal.tipo === "aprovar"
                      ? "Confirmar Aprovação"
                      : "Confirmar Rejeição"}
                  </h2>
                  <button
                    onClick={fecharModal}
                    className="text-red-primary hover:text-red-hover cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <p className="text-sm text-white-600 mb-4">
                  Deseja{" "}
                  {modal.tipo === "aprovar" ? "aprovar" : "rejeitar"} o
                  parceiro{" "}
                  <strong>{obterNomeOuRazaoSocial(modal.parceiro)}</strong>?
                </p>

                <label className="block mb-4">
                  <span className="text-sm text-white-600 font-medium">
                    Observações (opcional)
                  </span>
                  <textarea
                    rows={3}
                    placeholder="Escreva um comentário..."
                    value={observacaoModal}
                    onChange={(e) => setObservacaoModal(e.target.value)}
                    className="w-full border border-white-200 rounded-lg p-2 mt-1 text-sm focus:outline-none focus:border-green-primary resize-none"
                  />
                </label>

                <div className="mt-6 flex gap-2">
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={fecharModal}
                    disabled={loading}
                    fullWidth
                    >
                      Cancelar
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    loading={salvando}
                    onClick={processarAcaoModal}
                    fullWidth
                    className="rounded-full"
                  >
                    Confirmar
                  </Button>
                </div>
              </div>
            </div>
          )}

        {/* MODAL DETALHES COM EDIÇÃO */}
        {modal.tipo === "detalhes" && modal.parceiro && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl p-6 w-full max-w-xl shadow-xl animate-slide-down max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-3 border-b border-white-100 mb-4">
                <div>
                  <h2 className="font-bold text-xl text-green-primary">
                    {modoEdicao ? "Editar Parceiro" : "Detalhes do Parceiro"}
                  </h2>
                  <p className="text-xs text-white-500">
                    ID do Parceiro: #{modal.parceiro.id}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {!modoEdicao && (
                    <button
                      onClick={handleEditarParceiro}
                      className="p-2 rounded-lg border border-green-500 text-green-500 hover:bg-green-50 transition-colors cursor-pointer"
                      title="Editar Parceiro"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                {/* STATUS */}
                <div className="flex items-center justify-between bg-white-50 p-3 rounded-lg border border-white-100">
                  <div>
                    <span className="text-xs text-white-500 block">
                      Status de Cadastro
                    </span>
                    <StatusBadge
                      status={
                        modal.parceiro.statusAprovacaoParceiro || "PENDENTE"
                      }
                      tipo="parceiro"
                    />
                  </div>

                  <div className="text-right">
                    <span className="text-xs text-white-500 block">
                      Data de Cadastro
                    </span>
                    <span className="text-xs font-semibold text-black-primary">
                      {formatarData(modal.parceiro.criadoEm)}
                    </span>
                  </div>
                </div>

                {/* IDENTIFICAÇÃO */}
                <div className="border border-white-100 rounded-lg p-3">
                  <h3 className="text-xs font-bold text-green-primary uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5" />
                    Identificação
                  </h3>

                  {modoEdicao && parceiroEditando ? (
                    <div className="space-y-2">
                      <div>
                        <label className="text-xs text-white-500">
                          {modal.parceiro.tipoPessoa === "JURIDICA"
                            ? "Razão Social"
                            : "Nome Completo"}
                        </label>
                        <input
                          type="text"
                          value={
                            parceiroEditando.razaoSocial ||
                            parceiroEditando.nome ||
                            ""
                          }
                          onChange={(e) => {
                            if (
                              modal.parceiro?.tipoPessoa === "JURIDICA"
                            ) {
                              handleInputEditChange(
                                "razaoSocial",
                                e.target.value
                              );
                            } else {
                              handleInputEditChange("nome", e.target.value);
                            }
                          }}
                          className="w-full border border-white-200 rounded-lg p-2 mt-1 text-sm focus:outline-none focus:border-green-primary"
                        />
                      </div>

                      <div>
                        <label className="text-xs text-white-500">
                          E-mail de Acesso (opcional)
                        </label>
                        <input
                          type="email"
                          value={parceiroEditando.email || ""}
                          onChange={(e) =>
                            handleInputEditChange("email", e.target.value)
                          }
                          placeholder="nome@exemplo.com"
                          className="w-full border border-white-200 rounded-lg p-2 mt-1 text-sm focus:outline-none focus:border-green-primary"
                        />
                      </div>

                      {Boolean((parceiroEditando.email || "").trim()) && (
                        <div>
                          <label className="text-xs text-white-500">
                            {modal.parceiro?.email
                              ? "Redefinir Senha de Acesso (opcional)"
                              : "Definir Senha de Acesso (habilita login na área do parceiro)"}
                          </label>
                          <input
                            type="password"
                            value={novaSenhaEdicao}
                            onChange={(e) => setNovaSenhaEdicao(e.target.value)}
                            placeholder="Mínimo 6 caracteres (deixe vazio para manter)"
                            className="w-full border border-white-200 rounded-lg p-2 mt-1 text-sm focus:outline-none focus:border-green-primary"
                          />
                          <p className="text-[11px] text-white-400 mt-1">
                            Ao definir e-mail e senha, o parceiro já poderá acessar a área do parceiro. Se informar apenas o e-mail, ele poderá criar a senha em &quot;Esqueci minha senha&quot;.
                          </p>
                        </div>
                      )}

                      <div>
                        <label className="text-xs text-white-500">
                          Telefone
                        </label>
                        <input
                          type="text"
                          value={parceiroEditando.telefone || ""}
                          onChange={(e) =>
                            handleInputEditChange("telefone", e.target.value)
                          }
                          className="w-full border border-white-200 rounded-lg p-2 mt-1 text-sm focus:outline-none focus:border-green-primary"
                        />
                      </div>

                      <div>
                        <label className="text-xs text-white-500">
                          CPF/CNPJ
                        </label>
                        <input
                          type="text"
                          value={parceiroEditando.documento || ""}
                          onChange={(e) =>
                            handleInputEditChange("documento", e.target.value)
                          }
                          className="w-full border border-white-200 rounded-lg p-2 mt-1 text-sm focus:outline-none focus:border-green-primary"
                        />
                      </div>

                      <div>
                        <label className="text-xs text-white-500">
                          Responsável Legal
                        </label>
                        <input
                          type="text"
                          value={parceiroEditando.responsavelLegal || ""}
                          onChange={(e) =>
                            handleInputEditChange(
                              "responsavelLegal",
                              e.target.value
                            )
                          }
                          className="w-full border border-white-200 rounded-lg p-2 mt-1 text-sm focus:outline-none focus:border-green-primary"
                        />
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className="text-sm font-semibold text-black-primary">
                        {obterNomeOuRazaoSocial(modal.parceiro)}
                      </p>

                      {modal.parceiro.tipoParceiro !== "SOLIDARIO" &&
                        modal.parceiro.nome && (
                          <p className="text-xs text-white-500">
                            Nome Fantasia / Nome: {modal.parceiro.nome}
                          </p>
                        )}

                      {modal.parceiro.responsavelLegal && (
                        <p className="text-xs text-white-500 mt-1">
                          Responsável Legal: {modal.parceiro.responsavelLegal}
                        </p>
                      )}

                      <p className="text-xs text-white-500 mt-1">
                        Tipo: <strong>{modal.parceiro.tipoPessoa}</strong> (
                        {modal.parceiro.tipoParceiro})
                      </p>

                      <div className="mt-3 pt-3 border-t border-white-100 space-y-1">
                        <p className="text-xs text-white-500">
                          Parceiro Indicador:{" "}
                          <strong className="text-black-primary">
                            {obterNomeParceiroIndicador(modal.parceiro)}
                          </strong>
                        </p>

                        <p className="text-xs text-white-500">
                          Como conheceu o Óleo Circular:{" "}
                          <strong className="text-black-primary">
                            {modal.parceiro.comoConheceu?.trim()
                              ? modal.parceiro.comoConheceu
                              : "—"}
                          </strong>
                        </p>
                      </div>

                      <p className="text-xs text-white-500 mt-0.5">
                        CPF/CNPJ: {modal.parceiro.documento || "—"}
                      </p>
                    </>
                  )}
                </div>

                {/* CONTATO - Modo Visualização */}
                {!modoEdicao && (
                  <div className="border border-white-100 rounded-lg p-3">
                    <h3 className="text-xs font-bold text-green-primary uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5" />
                      Contato
                    </h3>

                    <p className="text-xs text-white-500 flex items-center gap-1">
                      <Mail className="w-3 h-3" />
                      {modal.parceiro.email || "Não informado (sem perfil de acesso)"}
                    </p>

                    <p className="text-xs text-white-500 flex items-center gap-1 mt-1">
                      <Phone className="w-3 h-3" />
                      {modal.parceiro.telefone || "—"}
                    </p>
                  </div>
                )}

                {/* IMPACTO AMBIENTAL */}
                {modal.parceiro.statusAprovacaoParceiro === "APROVADO" &&
                  !modoEdicao && (
                    <div className="border border-green-100 rounded-lg overflow-hidden">
                      <button
                        type="button"
                        onClick={() =>
                          setMostrarResumoAmbiental((valorAtual) => !valorAtual)
                        }
                        className="w-full flex items-center justify-between p-4 bg-green-50 hover:bg-green-100 transition-colors cursor-pointer"
                      >
                        <div className="text-left">
                          <p className="text-sm font-bold text-green-primary">
                            Resumo Ambiental
                          </p>
                          <p className="text-xs text-white-500 mt-0.5">
                            Consulte o impacto gerado pelas coletas deste
                            parceiro
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-green-primary">
                          {mostrarResumoAmbiental ? "Ocultar" : "Visualizar"}
                        </span>
                      </button>

                      {mostrarResumoAmbiental && (
                        <div className="p-4 border-t border-green-100">
                          <IndicadoresAmbientais
                            tipo="admin-parceiro"
                            parceiroId={modal.parceiro.id}
                            titulo="Impacto Ambiental do Parceiro"
                            variant="modal"
                          />
                        </div>
                      )}
                    </div>
                  )}
              </div>

              {/* BOTÕES DE AÇÃO */}
              {modoEdicao ? (
                <div className="flex gap-3 mt-6 pt-4 border-t border-white-100">
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={handleCancelarEdicao}
                    disabled={salvando}
                    fullWidth
                  >
                    Cancelar
                  </Button>

                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleSalvarEdicao}
                    loading={salvando}
                    fullWidth
                  >
                    Salvar Alterações
                  </Button>
                </div>
              ) : (
                <div className="mt-6 pt-4 border-t border-white-100">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={fecharModal}
                    fullWidth
                    className="rounded-full"
                  >
                    Fechar
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* MODAL CRIAR PARCEIRO */}
        <CriarParceiroModal
          isOpen={isModalCriarOpen}
          onClose={() => setIsModalCriarOpen(false)}
          onSubmit={handleCriarParceiro}
          indicadores={indicadores}
          loading={salvando}
        />

        {/* MODAL EXCLUIR PARCEIRO */}
        <ConfirmarExclusaoModal
          isOpen={Boolean(parceiroExclusao)}
          descricao={
            parceiroExclusao ? (
              <>
                Deseja excluir o parceiro{" "}
                <strong>{obterNomeOuRazaoSocial(parceiroExclusao)}</strong>?
              </>
            ) : null
          }
          avisoCascata="Atenção: ao excluir este parceiro, todos os pontos de coleta vinculados a ele e todas as suas solicitações de coleta (tanto em curso quanto concluídas) também serão excluídos, o que pode impactar o histórico e os indicadores ambientais."
          excluindo={excluindo}
          onCancelar={() => setParceiroExclusao(null)}
          onConfirmar={handleConfirmarExclusao}
        />
      </main>

      <Footer />
    </div>
  );
}

export default PartnersApproval;
