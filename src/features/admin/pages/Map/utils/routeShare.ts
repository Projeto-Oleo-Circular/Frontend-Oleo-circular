export interface PontoRotaShare {
  id: number;
  nomePontoColeta: string;
  logradouro: string;
  numero: string;
  bairro: string;
  cidade: string;
  estado?: string;
  latlng?: [number, number];
  parceiro?: {
    razaoSocial?: string;
  };
}

export interface RotaShareInfo {
  distanciaKm: number;
  duracaoMin: number;
  pontosOrdenados: PontoRotaShare[];
}

export const LIMITE_PARADAS_GOOGLE_MAPS = 11; // 1 origem + 9 waypoints + 1 destino

export function formatarDuracao(duracaoMin: number): string {
  const minutosTotais = Math.max(0, Math.round(duracaoMin));

  if (minutosTotais < 60) {
    return `${minutosTotais} min`;
  }

  const horas = Math.floor(minutosTotais / 60);
  const minutos = minutosTotais % 60;

  return minutos > 0 ? `${horas}h ${minutos}min` : `${horas}h`;
}

export function formatarEnderecoPonto(ponto: PontoRotaShare): string {
  const estado = ponto.estado ? ` - ${ponto.estado}` : "";
  return `${ponto.logradouro}, ${ponto.numero} - ${ponto.bairro}, ${ponto.cidade}${estado}`;
}

export function gerarUrlWazePonto(lat: number, lng: number): string {
  return `https://waze.com/ul?ll=${lat},${lng}&navigate=yes`;
}

export function gerarUrlGoogleMapsPonto(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

export function gerarUrlGoogleMapsRota(
  pontos: PontoRotaShare[],
): string | null {
  const pontosComCoordenadas = pontos.filter(
    (ponto): ponto is PontoRotaShare & { latlng: [number, number] } =>
      Array.isArray(ponto.latlng) && ponto.latlng.length === 2,
  );

  if (pontosComCoordenadas.length < 2) {
    return null;
  }

  const pontosLimitados = pontosComCoordenadas.slice(
    0,
    LIMITE_PARADAS_GOOGLE_MAPS,
  );

  const origem = pontosLimitados[0].latlng;
  const destino = pontosLimitados[pontosLimitados.length - 1].latlng;
  const intermediarios = pontosLimitados.slice(1, -1);

  const params = new URLSearchParams({
    api: "1",
    origin: `${origem[0]},${origem[1]}`,
    destination: `${destino[0]},${destino[1]}`,
    travelmode: "driving",
  });

  if (intermediarios.length > 0) {
    params.set(
      "waypoints",
      intermediarios
        .map((ponto) => `${ponto.latlng[0]},${ponto.latlng[1]}`)
        .join("|"),
    );
  }

  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function gerarTextoResumoRota(
  rota: RotaShareInfo,
  formato: "texto" | "whatsapp" = "texto",
): string {
  const negrito = (texto: string) =>
    formato === "whatsapp" ? `*${texto}*` : texto;

  const distanciaFormatada = rota.distanciaKm.toFixed(2).replace(".", ",");
  const duracaoFormatada = formatarDuracao(rota.duracaoMin);
  const urlGoogleMaps = gerarUrlGoogleMapsRota(rota.pontosOrdenados);

  const linhas: string[] = [
    negrito("Resumo da Rota - Óleo Circular"),
    "",
    `${negrito("Distância total:")} ${distanciaFormatada} km`,
    `${negrito("Tempo estimado:")} ${duracaoFormatada}`,
    `${negrito("Paradas:")} ${rota.pontosOrdenados.length}`,
    "",
    negrito("Ordem de passagem:"),
  ];

  rota.pontosOrdenados.forEach((ponto, index) => {
    const parceiro = ponto.parceiro?.razaoSocial
      ? ` (${ponto.parceiro.razaoSocial})`
      : "";
    linhas.push(`${index + 1}. ${negrito(ponto.nomePontoColeta)}${parceiro}`);
    linhas.push(`   ${formatarEnderecoPonto(ponto)}`);

    if (ponto.latlng) {
      linhas.push(
        `   Waze: ${gerarUrlWazePonto(ponto.latlng[0], ponto.latlng[1])}`,
      );
    }
  });

  if (urlGoogleMaps) {
    linhas.push("");
    linhas.push(`${negrito("Rota completa no Google Maps:")}`);
    linhas.push(urlGoogleMaps);
  }

  return linhas.join("\n");
}

export function gerarUrlWhatsApp(texto: string): string {
  return `https://wa.me/?text=${encodeURIComponent(texto)}`;
}

export async function copiarParaAreaDeTransferencia(
  texto: string,
): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(texto);
      return true;
    }
  } catch {
    // Fallback abaixo
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = texto;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    textarea.style.pointerEvents = "none";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const copiado = document.execCommand("copy");
    document.body.removeChild(textarea);
    return copiado;
  } catch {
    return false;
  }
}

