const list = await (await fetch('http://127.0.0.1:9333/json/list')).json();
for (const t of list.filter((x) => x.type === 'page')) {
  console.log('page', t.url.slice(0, 80));
  await new Promise((res) => {
    const ws = new WebSocket(t.webSocketDebuggerUrl); let id = 0;
    const send = (method, params = {}) => ws.send(JSON.stringify({ id: ++id, method, params }));
    ws.onopen = () => { send('Page.enable'); send('Page.handleJavaScriptDialog', { accept: true }); };
    ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id === 2) { console.log(' dialog:', d.error ? d.error.message : 'kapatıldı'); ws.close(); res(); } if (d.method === 'Page.javascriptDialogOpening') console.log(' açık dialog:', d.params.message); };
    ws.onerror = () => res(); setTimeout(res, 8000);
  });
}
