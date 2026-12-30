/** Uma vila, uma aba: a última a abrir fica com ela, e as outras param de salvar por cima. */
export function onlyTab(key: string, onTaken: () => void): void {
  if (typeof BroadcastChannel === 'undefined') return;
  const channel = new BroadcastChannel(key);
  channel.postMessage('aberta');
  channel.onmessage = () => {
    channel.close();
    onTaken();
  };
}
