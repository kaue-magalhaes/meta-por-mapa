import test from 'node:test';
import assert from 'node:assert/strict';
import { criarOuvido } from './ouvido.mjs';

// Um Chrome de mentira: só o que o ouvido usa. Nada aqui abre microfone.
function chrome() {
  const faixa = new EventTarget(); faixa.readyState = 'live'; faixa.stop = () => { faixa.readyState = 'ended'; };
  const abertos = [];
  globalThis.SpeechRecognition = class {
    static available = async () => 'available';
    start(f) { if (f.readyState !== 'live') throw new DOMException('x', 'InvalidStateError'); abertos.push(this); }
    abort() {}
  };
  const no = () => ({ connect() {} });
  globalThis.AudioContext = class { sampleRate = 48000; createMediaStreamSource = no; createScriptProcessor = no; createAnalyser = no; async resume() {} async close() {} };
  const fluxo = { getTracks: () => [faixa], getAudioTracks: () => [faixa] };
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { mediaDevices: { getUserMedia: async () => fluxo } } });
  return { faixa, abertos };
}
async function ligado() {
  const c = chrome(), erros = [], falas = [];
  const ouvido = criarOuvido({ aoParcial() {}, aoFinal: (f) => falas.push(f.texto), aoErro: (m) => erros.push(m), aoBaixar() {} });
  assert.equal(await ouvido.ligar(), true);
  return { ...c, ouvido, erros, falas };
}
const respirar = (ms) => new Promise((ok) => setTimeout(ok, ms));

test('microfone tirado da tomada avisa e solta tudo', async () => {
  const t = await ligado(); t.faixa.readyState = 'ended'; t.faixa.dispatchEvent(new Event('ended'));
  assert.deepEqual(t.erros, ['O microfone parou de responder.']);
});
test('a volta do reconhecimento com o microfone morto também avisa', async () => {
  const t = await ligado(); t.faixa.readyState = 'ended'; t.abertos[0].onend(); await respirar(90);
  assert.deepEqual(t.erros, ['O microfone parou de responder.']);
});
test('sessão que cai no silêncio volta sozinha, e desligar solta o microfone sem avisar erro', async () => {
  const t = await ligado(), antes = t.abertos.length; t.abertos[0].onend(); await respirar(90);
  assert.equal(t.abertos.length, antes + 1);
  t.ouvido.desligar(); assert.equal(t.faixa.readyState, 'ended'); assert.deepEqual(t.erros, []);
});
