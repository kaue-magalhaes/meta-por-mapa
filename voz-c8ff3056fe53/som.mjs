// O som que vai para o Whisper: 16.000 Hz, 1 canal, 16 bits, em base64. A conversão é feita aqui porque
// a Worker grátis tem 10 ms de processador por pedido. Só conta: quem ouve é o ouvido.mjs.
export const HZ = 16000;
const MAXIMO_S = 10; // A Worker recusa acima disso.

/** Os últimos 10 segundos: o nome que faltou costuma estar no fim da frase. */
export const fim = (amostras) => amostras.subarray(Math.max(0, amostras.length - MAXIMO_S * HZ));

/** @param {Float32Array} amostras de -1 a 1, já em 16.000 Hz */
export function wavBase64(amostras) {
  const dados = amostras.length * 2, bytes = new Uint8Array(44 + dados), v = new DataView(bytes.buffer);
  const letras = (onde, texto) => { for (let i = 0; i < texto.length; i++) bytes[onde + i] = texto.charCodeAt(i); };
  letras(0, 'RIFF'); v.setUint32(4, 36 + dados, true); letras(8, 'WAVEfmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, HZ, true); v.setUint32(28, HZ * 2, true);
  v.setUint16(32, 2, true); v.setUint16(34, 16, true); letras(36, 'data'); v.setUint32(40, dados, true);
  amostras.forEach((a, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, a)) * 32767, true));
  // Em pedaços: passar 320 mil argumentos de uma vez estoura a pilha.
  let texto = '';
  for (let i = 0; i < bytes.length; i += 0x8000) texto += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(texto);
}
