import type { ReactNode } from "react";
import { AlertTriangle, X } from "lucide-react";
import Button from "../ui/Button";

interface ConfirmarExclusaoModalProps {
  isOpen: boolean;
  titulo?: string;
  descricao: ReactNode;
  avisoCascata: string;
  excluindo: boolean;
  onCancelar: () => void;
  onConfirmar: () => void;
}

export function ConfirmarExclusaoModal({
  isOpen,
  titulo = "Confirmar Exclusão",
  descricao,
  avisoCascata,
  excluindo,
  onCancelar,
  onConfirmar,
}: ConfirmarExclusaoModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl animate-slide-down">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-lg text-green-primary">{titulo}</h2>
          <button
            type="button"
            onClick={onCancelar}
            disabled={excluindo}
            aria-label="Fechar modal"
            className="text-red-primary hover:text-red-hover cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-white-600 mb-4">{descricao}</p>

        <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 mb-4">
          <AlertTriangle className="w-4 h-4 text-red-primary shrink-0 mt-0.5" />
          <p className="text-xs text-red-700 leading-relaxed">{avisoCascata}</p>
        </div>

        <p className="text-xs text-red-primary mb-5">
          Essa ação não poderá ser desfeita.
        </p>

        <div className="flex gap-3">
          <Button
            variant="secondary"
            size="sm"
            onClick={onCancelar}
            disabled={excluindo}
            fullWidth
          >
            Cancelar
          </Button>
          <Button
            variant="danger"
            size="sm"
            loading={excluindo}
            onClick={onConfirmar}
            fullWidth
          >
            Excluir
          </Button>
        </div>
      </div>
    </div>
  );
}

