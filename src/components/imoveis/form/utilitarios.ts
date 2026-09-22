export function somenteNumeros(valor: string) {
    return valor.replace(/\D/g, "");
  }
  
  export function formatarCep(valor: string) {
    const numeros = somenteNumeros(valor).slice(0, 8);
  
    if (numeros.length <= 5) {
      return numeros;
    }
  
    return `${numeros.slice(0, 5)}-${numeros.slice(5)}`;
  }
  
  export function converterCoordenada(valor: string) {
    const normalizado = valor.trim().replace(",", ".");
  
    if (!normalizado) {
      return null;
    }
  
    const numero = Number(normalizado);
  
    return Number.isFinite(numero) ? numero : null;
  }
  
  export function mensagemErroGeolocalizacao(
    erro: GeolocationPositionError,
  ) {
    switch (erro.code) {
      case erro.PERMISSION_DENIED:
        return "A permissão de localização foi negada. Autorize o acesso à localização no navegador e tente novamente.";
  
      case erro.POSITION_UNAVAILABLE:
        return "Não foi possível determinar sua localização atual.";
  
      case erro.TIMEOUT:
        return "O tempo para obter a localização foi excedido. Tente novamente.";
  
      default:
        return "Não foi possível obter sua localização.";
    }
  }