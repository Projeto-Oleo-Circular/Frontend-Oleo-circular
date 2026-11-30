import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Search } from "lucide-react";
import AdminTopNav from "../../../../components/layout/AdminTopNav";
import Footer from "../../../../components/layout/Footer";
import Pagination from "../../../../components/ui/Pagination";
import useToast from "../../../../hooks/useToast";
import {
  adminHistoricoService,
  type AcaoHistoricoAdmin,
  type EntidadeHistoricoAdmin,
  type HistoricoMovimentacao,
} from "../../../../services/adminHistoricoService";

const ACAO_META: Record<AcaoHistoricoAdmin, { label: string; badgeClass: string }> = {
  CRIAR: {
    label: "Criou",
    badgeClass: "bg-green-100 text-green-700 border-green-200",
  },
  APROVAR: {
    label: "Aprovou",
    badgeClass: "bg-emerald-100 text-emerald-700 border-emerald-200",
  },
  EDITAR: {
    label: "Editou",
    badgeClass: "bg-blue-100 text-blue-700 border-blue-200",
  },
  ATUALIZAR_STATUS: {
    label: "Status",
    badgeClass: "bg-violet-100 text-violet-700 border-violet-200",
  },
  REJEITAR: {
    label: "Rejeitou",
    badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
  },
  EXCLUIR: {
    label: "Excluiu",
    badgeClass: "bg-red-100 text-red-700 border-red-200",
  },
};

const ENTIDADE_LABEL: Record<EntidadeHistoricoAdmin, string> = {
  PARCEIRO: "Parceiro",
  PONTO_COLETA: "Ponto de Coleta",
  SOLICITACAO_COLETA: "Solicitação de Coleta",
  PARCEIRO_INDICADOR: "Parceiro Indicador",
  ADMIN: "Administrador",
};

function formatarDataHora(iso: string): string {
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return "—";
  const dia = data.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
  const hora = data.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  });
  return `${dia} às ${hora}`;
}

export function AdminHistory() {
  const { addToast } = useToast();

  const [historico, setHistorico] = useState<HistoricoMovimentacao[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtroEntidade, setFiltroEntidade] = useState<EntidadeHistoricoAdmin | "">("");
  const [filtroAcao, setFiltroAcao] = useState<AcaoHistoricoAdmin | "">("");
  const [busca, setBusca] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const carregarHistorico = useCallback(async () => {
    setLoading(true);
    try {
      const resposta = await adminHistoricoService.listar({
        entidade: filtroEntidade,
        acao: filtroAcao,
        busca: busca.trim() || undefined,
        page,
        limit,
      });
      setHistorico(resposta.items || []);
      setTotalItems(resposta.total || 0);
      setTotalPages(resposta.totalPages || 1);
    } catch (error) {
      console.error("Erro ao carregar histórico de movimentações:", error);
      addToast("Erro ao carregar histórico de movimentações", "error");
    } finally {
      setLoading(false);
    }
  }, [filtroEntidade, filtroAcao, busca, page, limit, addToast]);

  useEffect(() => {
    carregarHistorico();
  }, [carregarHistorico]);

  return (
    <div className="min-h-screen flex flex-col bg-background overflow-x-hidden">
      <AdminTopNav />

      <main className="w-full max-w-[1440px] mx-auto p-5 flex-1">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-green-primary mt-2 sm:mt-5 mb-1">
              Histórico de Movimentações
            </h1>
            <p className="text-sm sm:text-base text-white-500">
              Acompanhe todas as ações realizadas pelos administradores na plataforma.
            </p>
          </div>
        </div>

        {/* FILTROS */}
        <div className="bg-white rounded-xl p-4 shadow-sm border border-white-100 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center mb-5">
          <div className="relative sm:col-span-5">
            <Search className="w-4 h-4 text-white-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={busca}
              onChange={(e) => {
                setBusca(e.target.value);
                setPage(1);
              }}
              placeholder="Buscar por administrador, e-mail ou descrição..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-white-200 rounded-lg focus:outline-none focus:border-green-primary"
            />
          </div>

          <select
            value={filtroEntidade}
            onChange={(e) => {
              setFiltroEntidade(e.target.value as EntidadeHistoricoAdmin | "");
              setPage(1);
            }}
            className="sm:col-span-3 py-2 px-3 text-sm bg-white border border-white-200 rounded-lg focus:outline-none focus:border-green-primary"
          >
            <option value="">Todas as entidades</option>
            <option value="PARCEIRO">Parceiro</option>
            <option value="PONTO_COLETA">Ponto de Coleta</option>
            <option value="SOLICITACAO_COLETA">Solicitação de Coleta</option>
            <option value="PARCEIRO_INDICADOR">Parceiro Indicador</option>
            <option value="ADMIN">Administrador</option>
          </select>

          <select
            value={filtroAcao}
            onChange={(e) => {
              setFiltroAcao(e.target.value as AcaoHistoricoAdmin | "");
              setPage(1);
            }}
            className="sm:col-span-3 py-2 px-3 text-sm bg-white border border-white-200 rounded-lg focus:outline-none focus:border-green-primary"
          >
            <option value="">Todas as ações</option>
            <option value="CRIAR">Criação</option>
            <option value="EDITAR">Edição</option>
            <option value="APROVAR">Aprovação</option>
            <option value="REJEITAR">Rejeição</option>
            <option value="ATUALIZAR_STATUS">Alteração de Status</option>
            <option value="EXCLUIR">Exclusão</option>
          </select>

          <button
            type="button"
            onClick={carregarHistorico}
            disabled={loading}
            title="Atualizar histórico"
            className="sm:col-span-1 flex items-center justify-center p-2 rounded-lg border border-white-200 text-green-primary hover:bg-green-50 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>

        {/* LISTA DE MOVIMENTAÇÕES */}
        <div className="bg-white rounded-xl shadow-sm border border-white-100 overflow-hidden mb-5">
          {loading ? (
            <div className="p-12 flex justify-center">
              <div className="w-8 h-8 border-4 border-green-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : historico.length === 0 ? (
            <div className="p-12 text-center text-sm text-white-500">
              Nenhuma movimentação encontrada para os filtros selecionados.
            </div>
          ) : (
            <ul className="divide-y divide-white-100">
              {historico.map((item) => {
                const meta = ACAO_META[item.acao] ?? {
                  label: item.acao,
                  badgeClass: "bg-gray-100 text-gray-700 border-gray-200",
                };
                const entidadeLabel = ENTIDADE_LABEL[item.entidade] ?? item.entidade;

                return (
                  <li
                    key={item.id}
                    className="p-4 sm:px-6 hover:bg-green-50/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                        <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-white-100 text-white-600">
                          {entidadeLabel}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-black-primary">
                        {item.descricao}
                      </p>
                      <p className="text-xs text-white-500">
                        Realizado por{" "}
                        <strong className="text-black-primary">{item.adminNome}</strong>{" "}
                        ({item.adminEmail})
                      </p>
                    </div>

                    <span className="text-xs text-white-500 whitespace-nowrap shrink-0">
                      {formatarDataHora(item.criadoEm)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {!loading && totalItems > 0 && (
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            totalItems={totalItems}
            itemsPerPage={limit}
            onPageChange={(novaPagina) => setPage(novaPagina)}
            onItemsPerPageChange={(novoLimite) => {
              setLimit(novoLimite);
              setPage(1);
            }}
            itemsPerPageOptions={[10, 15, 30, 50]}
          />
        )}
      </main>

      <Footer />
    </div>
  );
}

export default AdminHistory;

