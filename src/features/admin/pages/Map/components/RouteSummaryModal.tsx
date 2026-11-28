import { useEffect, useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  Link2,
  MapPin,
  MessageCircle,
  Navigation,
  Share2,
  X,
} from "lucide-react";

import Button from "../../../../../components/ui/Button";
import {
  LIMITE_PARADAS_GOOGLE_MAPS,
  copiarParaAreaDeTransferencia,
  formatarDuracao,
  formatarEnderecoPonto,
  gerarTextoResumoRota,
  gerarUrlGoogleMapsPonto,
  gerarUrlGoogleMapsRota,
  gerarUrlWazePonto,
  gerarUrlWhatsApp,
  type RotaShareInfo,
} from "../utils/routeShare";

interface RouteSummaryModalProps {
  rota: RotaShareInfo;
  onClose: () => void;
  onClearRoute: () => void;
  onNotify: (
    message: string,
    type?: "success" | "error" | "warning" | "info",
  ) => void;
}

export default function RouteSummaryModal({
  rota,
  onClose,
  onClearRoute,
  onNotify,
}: RouteSummaryModalProps) {
  const [copiadoResumo, setCopiadoResumo] = useState(false);
  const [copiadoLinkMaps, setCopiadoLinkMaps] = useState(false);

  const urlGoogleMapsRota = gerarUrlGoogleMapsRota(rota.pontosOrdenados);
  const primeiroPontoComCoordenada = rota.pontosOrdenados.find(
    (ponto) => Boolean(ponto.latlng),
  );
  const urlWazePrimeiroPonto = primeiroPontoComCoordenada?.latlng
    ? gerarUrlWazePonto(
        primeiroPontoComCoordenada.latlng[0],
        primeiroPontoComCoordenada.latlng[1],
      )
    : null;

  const excedeLimiteGoogleMaps =
    rota.pontosOrdenados.length > LIMITE_PARADAS_GOOGLE_MAPS;

  useEffect(() => {
    if (!copiadoResumo) return;
    const timeout = setTimeout(() => setCopiadoResumo(false), 2500);
    return () => clearTimeout(timeout);
  }, [copiadoResumo]);

  useEffect(() => {
    if (!copiadoLinkMaps) return;
    const timeout = setTimeout(() => setCopiadoLinkMaps(false), 2500);
    return () => clearTimeout(timeout);
  }, [copiadoLinkMaps]);

  const handleCopiarResumo = async () => {
    const texto = gerarTextoResumoRota(rota, "texto");
    const sucesso = await copiarParaAreaDeTransferencia(texto);

    if (sucesso) {
      setCopiadoResumo(true);
      onNotify("Resumo da rota copiado para a área de transferência!", "success");
    } else {
      onNotify("Não foi possível copiar o resumo da rota.", "error");
    }
  };

  const handleCopiarLinkGoogleMaps = async () => {
    if (!urlGoogleMapsRota) {
      onNotify("Não foi possível gerar o link do Google Maps.", "warning");
      return;
    }

    const sucesso = await copiarParaAreaDeTransferencia(urlGoogleMapsRota);

    if (sucesso) {
      setCopiadoLinkMaps(true);
      onNotify("Link do Google Maps copiado!", "success");
    } else {
      onNotify("Não foi possível copiar o link do Google Maps.", "error");
    }
  };

  const handleCompartilharWhatsApp = () => {
    const texto = gerarTextoResumoRota(rota, "whatsapp");
    const url = gerarUrlWhatsApp(texto);
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleAbrirGoogleMaps = () => {
    if (!urlGoogleMapsRota) {
      onNotify("Não foi possível gerar a rota no Google Maps.", "warning");
      return;
    }

    window.open(urlGoogleMapsRota, "_blank", "noopener,noreferrer");
  };

  const handleAbrirWaze = () => {
    if (!urlWazePrimeiroPonto) {
      onNotify("Nenhum ponto com coordenadas válidas para abrir no Waze.", "warning");
      return;
    }

    window.open(urlWazePrimeiroPonto, "_blank", "noopener,noreferrer");
  };

  return (
    <div
      className="
        fixed
        inset-0
        bg-black/50
        backdrop-blur-xs
        flex
        items-center
        justify-center
        z-[2000]
        p-2
        sm:p-4
      "
      onClick={onClose}
    >
      <div
        className="
          bg-white
          rounded-xl
          sm:rounded-2xl
          shadow-2xl
          w-full
          max-w-xl
          p-4
          sm:p-6
          relative
          max-h-[95dvh]
          sm:max-h-[90dvh]
          overflow-y-auto
        "
        onClick={(event) => event.stopPropagation()}
      >
        {/* FECHAR */}
        <button
          type="button"
          aria-label="Fechar modal"
          onClick={onClose}
          className="
            absolute
            top-3
            right-3
            sm:top-4
            sm:right-4
            text-white-400
            hover:text-white-600
            cursor-pointer
            p-1
            z-10
          "
        >
          <X className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>

        {/* TÍTULO */}
        <h2
          className="
            text-lg
            sm:text-xl
            md:text-2xl
            font-bold
            text-green-700
            mb-4
            flex
            items-center
            gap-2
            pr-10
          "
        >
          <Navigation className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
          Resumo da Rota
        </h2>

        {/* RESUMO NUMÉRICO */}
        <div
          className="
            grid
            grid-cols-1
            sm:grid-cols-2
            gap-3
            sm:gap-4
            mb-5
          "
        >
          <div className="bg-gray-50 border border-white-200 rounded-lg p-3 min-w-0">
            <span className="text-xs sm:text-sm text-white-500">
              Distância total
            </span>

            <p className="text-lg sm:text-xl font-bold text-black-200 break-words">
              {rota.distanciaKm.toFixed(2).replace(".", ",")} km
            </p>
          </div>

          <div className="bg-gray-50 border border-white-200 rounded-lg p-3 min-w-0">
            <span className="text-xs sm:text-sm text-white-500">
              Tempo estimado
            </span>

            <p className="text-lg sm:text-xl font-bold text-black-200 break-words">
              {formatarDuracao(rota.duracaoMin)}
            </p>
          </div>
        </div>

        {/* COMPARTILHAR E NAVEGAR */}
        <div className="mb-5 rounded-xl border border-white-200 bg-gray-50/70 p-3 sm:p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="font-semibold text-white-600 text-sm flex items-center gap-1.5">
              <Share2 className="w-4 h-4 text-green-primary shrink-0" />
              Compartilhar e navegar
            </h3>

            {urlGoogleMapsRota && (
              <button
                type="button"
                onClick={handleCopiarLinkGoogleMaps}
                className="
                  inline-flex
                  items-center
                  gap-1
                  text-xs
                  font-semibold
                  text-blue-primary
                  hover:text-blue-500
                  cursor-pointer
                  transition-colors
                "
              >
                {copiadoLinkMaps ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-green-primary shrink-0" />
                    <span className="text-green-primary">Link copiado!</span>
                  </>
                ) : (
                  <>
                    <Link2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Copiar link Maps</span>
                  </>
                )}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {/* COPIAR RESUMO */}
            <button
              type="button"
              onClick={handleCopiarResumo}
              className="
                flex
                items-center
                justify-center
                gap-2
                px-3
                py-2.5
                rounded-lg
                text-xs
                sm:text-sm
                font-semibold
                border
                border-green-primary
                bg-white
                text-green-primary
                hover:bg-green-100
                transition-colors
                cursor-pointer
              "
            >
              {copiadoResumo ? (
                <>
                  <Check className="w-4 h-4 shrink-0" />
                  Resumo copiado!
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 shrink-0" />
                  Copiar resumo
                </>
              )}
            </button>

            {/* WHATSAPP */}
            <button
              type="button"
              onClick={handleCompartilharWhatsApp}
              className="
                flex
                items-center
                justify-center
                gap-2
                px-3
                py-2.5
                rounded-lg
                text-xs
                sm:text-sm
                font-semibold
                bg-emerald-600
                text-white
                hover:bg-emerald-700
                transition-colors
                cursor-pointer
              "
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              Enviar no WhatsApp
            </button>

            {/* GOOGLE MAPS */}
            <button
              type="button"
              onClick={handleAbrirGoogleMaps}
              disabled={!urlGoogleMapsRota}
              className="
                flex
                items-center
                justify-center
                gap-2
                px-3
                py-2.5
                rounded-lg
                text-xs
                sm:text-sm
                font-semibold
                bg-blue-primary
                text-white
                hover:bg-blue-500
                disabled:opacity-50
                disabled:cursor-not-allowed
                transition-colors
                cursor-pointer
              "
            >
              <MapPin className="w-4 h-4 shrink-0" />
              Abrir no Google Maps
              <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-80" />
            </button>

            {/* WAZE */}
            <button
              type="button"
              onClick={handleAbrirWaze}
              disabled={!urlWazePrimeiroPonto}
              className="
                flex
                items-center
                justify-center
                gap-2
                px-3
                py-2.5
                rounded-lg
                text-xs
                sm:text-sm
                font-semibold
                bg-sky-500
                text-white
                hover:bg-sky-600
                disabled:opacity-50
                disabled:cursor-not-allowed
                transition-colors
                cursor-pointer
              "
            >
              <Navigation className="w-4 h-4 shrink-0" />
              Abrir no Waze (1ª parada)
              <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-80" />
            </button>
          </div>

          <p className="mt-2.5 text-[11px] sm:text-xs text-white-600 leading-relaxed">
            O Google Maps abre o trajeto completo com todas as paradas. No Waze,
            a navegação é feita parada por parada — use os atalhos abaixo para
            abrir cada ponto diretamente.
          </p>

          {excedeLimiteGoogleMaps && (
            <p className="mt-2 text-[11px] sm:text-xs text-orange-600 bg-orange-100 border border-orange-300 rounded-md px-2.5 py-1.5">
              O link do Google Maps suporta até {LIMITE_PARADAS_GOOGLE_MAPS}{" "}
              paradas por vez. O resumo copiado e o envio no WhatsApp incluem
              todos os {rota.pontosOrdenados.length} pontos.
            </p>
          )}
        </div>

        {/* ORDEM DE PASSAGEM */}
        <h3 className="font-semibold text-white-600 mb-2 text-sm sm:text-base">
          Ordem de passagem ({rota.pontosOrdenados.length} pontos)
        </h3>

        <ol
          className="
            space-y-3
            mb-6
            max-h-[34vh]
            sm:max-h-56
            overflow-y-auto
            pr-1
          "
        >
          {rota.pontosOrdenados.map((ponto, index) => (
            <li
              key={ponto.id}
              className="
                flex
                gap-3
                items-start
                justify-between
                min-w-0
                p-2
                rounded-lg
                bg-gray-50/80
                border
                border-white-200/70
              "
            >
              <div className="flex gap-2.5 items-start min-w-0 flex-1">
                <span
                  className="
                    bg-green-primary
                    text-white
                    w-6
                    h-6
                    rounded-full
                    flex
                    items-center
                    justify-center
                    text-xs
                    font-bold
                    shrink-0
                    mt-0.5
                  "
                >
                  {index + 1}
                </span>

                <div className="min-w-0 flex-1">
                  <p className="font-medium text-sm text-black-200 break-words">
                    {ponto.nomePontoColeta}
                  </p>

                  {ponto.parceiro?.razaoSocial && (
                    <p className="text-xs text-white-600 break-words">
                      {ponto.parceiro.razaoSocial}
                    </p>
                  )}

                  <p className="text-xs text-white-500 break-words">
                    {formatarEnderecoPonto(ponto)}
                  </p>
                </div>
              </div>

              {ponto.latlng && (
                <div className="flex items-center gap-1 shrink-0">
                  <a
                    href={gerarUrlWazePonto(ponto.latlng[0], ponto.latlng[1])}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`Abrir ${ponto.nomePontoColeta} no Waze`}
                    className="
                      inline-flex
                      items-center
                      gap-1
                      px-2
                      py-1
                      rounded-md
                      text-[11px]
                      font-semibold
                      bg-sky-100
                      text-sky-700
                      hover:bg-sky-200
                      transition-colors
                    "
                  >
                    Waze
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>

                  <a
                    href={gerarUrlGoogleMapsPonto(
                      ponto.latlng[0],
                      ponto.latlng[1],
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`Abrir ${ponto.nomePontoColeta} no Google Maps`}
                    className="
                      inline-flex
                      items-center
                      gap-1
                      px-2
                      py-1
                      rounded-md
                      text-[11px]
                      font-semibold
                      bg-blue-100
                      text-blue-primary
                      hover:bg-blue-200
                      transition-colors
                    "
                  >
                    Maps
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                </div>
              )}
            </li>
          ))}
        </ol>

        {/* BOTÕES DO MODAL */}
        <div
          className="
            flex
            flex-col-reverse
            sm:flex-row
            justify-end
            gap-2
          "
        >
          <Button
            onClick={onClose}
            variant="secondary"
            size="sm"
            fullWidth={false}
            className="w-full sm:w-auto cursor-pointer"
          >
            Fechar
          </Button>

          <Button
            onClick={() => {
              onClearRoute();
              onClose();
            }}
            variant="primary"
            size="sm"
            fullWidth={false}
            className="w-full sm:w-auto cursor-pointer"
          >
            Limpar Rota
          </Button>
        </div>
      </div>
    </div>
  );
}

