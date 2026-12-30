// 端末同士を直接つなぐ通信（WebRTC）。つなぐための最初のやりとりだけ、部屋の中継（net.js）を通す。
// つながらない回線では up() が false のままなので、使う側が中継に切りかえる。
(function () {
  const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] }, now = () => performance.now() / 1000;
  const off = new URLSearchParams(location.search).get('p2p') === '0' || typeof RTCPeerConnection === 'undefined';      // p2p=0 は中継の動作確認用
  // send: 中継で送る  on(相手, メッセージ): 直接届いたもの
  function make(me, send, on) {
    let peers = {}, dead = false, beat = 0; const made = now();
    const drop = id => { const p = peers[id]; if (p) { p.pc.onconnectionstatechange = null; p.pc.close(); delete peers[id]; } };
    function bind(p, id, ch) {
      p.ch = ch; ch.onopen = () => { p.at = now(); p.tries = 0; };
      ch.onmessage = e => { p.at = now(); try { const m = JSON.parse(e.data); if (!m || typeof m !== 'object') return;
        if (m.t === 'p') { if (m.T) ch.send(JSON.stringify({ t: 'q', T: m.T })); } else if (m.t === 'q') { const r = now() - m.T; if (r >= 0 && r < 5) p.rtt = p.rtt == null ? r : p.rtt + (r - p.rtt) * .3; } else on(id, m); } catch { /* こわれた分は捨てる */ } };
    }
    const gather = pc => new Promise(ok => { const t = setTimeout(ok, 1500); pc.onicegatheringstatechange = () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }; });
    async function describe(p, id) { const g = gather(p.pc); await p.pc.setLocalDescription(); await g; if (!dead && peers[id] === p) send({ t: 'rtc', from: me, to: id, k: p.k, d: { type: p.pc.localDescription.type, sdp: p.pc.localDescription.sdp } }); }
    const fresh = (id, k, tries) => { drop(id); return peers[id] = { pc: new RTCPeerConnection(ICE), k, tries, at: 0, born: now(), ch: null }; };
    const up = id => { const p = peers[id]; return !!(p && p.ch && p.ch.readyState === 'open' && now() - p.at < 2.5); };
    return {
      up,
      // 部屋で見せるつながり方。直接なら往復の時間、試している間は 'try'、だめなら 'no'（中継）
      state(id) { if (up(id)) return peers[id].rtt || 0; const p = peers[id]; return !off && (p ? p.tries < 3 && now() - p.born < 8 : now() - made < 12) ? 'try' : 'no'; },
      to(id, m) { if (!up(id)) return false; const c = peers[id].ch; if (c.bufferedAmount < 60000) try { c.send(JSON.stringify(m)); } catch { return false; } return true; },
      // 部屋を作った人が呼ぶ：この人たちとつなぐ。だめなら4回試し、そのあとは30秒ごとに試す
      want(ids) {
        if (off || dead) return; Object.keys(peers).forEach(id => { if (!ids.includes(id)) drop(id); });
        ids.forEach(id => { const p = peers[id]; if (up(id) || (p && now() - p.born < (p.tries < 4 ? 8 : 30))) return; const q = fresh(id, Math.random().toString(36).slice(2), p ? p.tries + 1 : 1); bind(q, id, q.pc.createDataChannel('g', { ordered: false, maxRetransmits: 0 })); describe(q, id).catch(e => console.warn(e)); });
      },
      ping() { if (now() - beat > .8) { beat = now(); Object.values(peers).forEach(p => { if (p.ch && p.ch.readyState === 'open') try { p.ch.send(JSON.stringify({ t: 'p', T: now() })); } catch { /* 次で送る */ } }); } },
      async signal(m, host) {
        if (off || dead || m.to !== me || !m.d) return;
        try {
          if (host) { const p = peers[m.from]; if (p && p.k === m.k && m.d.type === 'answer' && p.pc.signalingState === 'have-local-offer') await p.pc.setRemoteDescription(m.d); }
          else if (m.d.type === 'offer') { const id = m.from, p = fresh(id, m.k, 1); p.pc.ondatachannel = e => bind(p, id, e.channel); await p.pc.setRemoteDescription(m.d); await describe(p, id); }
        } catch (e) { console.warn(e); }
      },
      close() { dead = true; Object.keys(peers).forEach(drop); }
    };
  }
  window.P2P = { make };
})();
