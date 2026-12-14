/* Offline-only controller. The production menu and guide render this view contract.
   No real XMLHttpRequest, sockets, storage, device commands or network requests. */
(function () {
  'use strict';
  const channels = [
    ['2', 'ABC TV', ['Australian Story', 'Back Roads', 'Gardening Australia', 'ABC News']],
    ['20', 'ABC HD', ['Grand Designs', 'Restoration Australia', 'A Taste of Australia', 'The Art Of']],
    ['22', 'ABC Kids', ['Bluey', 'Play School', 'Hey Duggee', 'Shaun the Sheep']],
    ['24', 'ABC NEWS', ['ABC News', 'The World', 'News Breakfast', 'The Business']],
    ['3', 'SBS', ['Great Australian Walks', 'The Cook Up', 'World News', 'Coastal Journeys']],
    ['7', 'Seven', ['Better Homes and Gardens', 'The Chase Australia', 'Seven News', 'Travel Guides']],
    ['9', 'Nine', ['Lego Masters', 'The Garden Gurus', 'Nine News', 'Getaway']],
    ['10', '10', ['MasterChef Australia', 'The Living Room', '10 News', 'The Project']],
    ['32', 'SBS VICELAND', ['Destination Flavour', 'The Feed', 'Travel Man', 'World Movies']],
    ['23', 'ABC Entertains', ['QI', 'Would I Lie to You?', 'Spicks and Specks', 'Fisk']]
  ].map((c, i) => ({ number: c[0], name: c[1], shows: c[2], uuid: 'demo-' + i, icon: '' }));
  const descriptions = [
    'Discover the people, places and stories that make Australia unique. Sample programme information for this offline demonstration.',
    'A fresh perspective, an unexpected adventure and a story worth sharing. Sample programme information for this offline demonstration.',
    'Join familiar faces for another episode of this much-loved series. Sample programme information for this offline demonstration.'
  ];
  const state = { page: 'home', selection: 0, stack: [], revision: 1, message: '', playback: false, overlay: false,
    standby: false, resume: false, continuous: false, gb: null, draft: 8, scheduled: [],
    recordings: ['Australian Story', 'Grand Designs', 'Back Roads'].map((title, i) => ({ id: i, title, episodes: [1, 2, 3] })),
    folder: 0, episode: 1, current: null, playing: null, updateBusy: false, updateDone: false };
  let updateTimer, digits = '', digitTimer;
  function time(t) { return new Date(t * 1000).toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' }); }
  function event(ch, start) {
    const n = Math.floor(start / 1800), title = ch.shows[((n % 4) + 4) % 4];
    return { id: ch.uuid + ':' + start, start, stop: start + 1800, title,
      desc: descriptions[((n % 3) + 3) % 3], episode: 'Sample episode', rec: state.scheduled.some(x => x.id === ch.uuid + ':' + start) };
  }
  function findEvent(channel, id) { return event(channels.find(c => c.uuid === channel) || channels[0], Number(String(id).split(':')[1]) || Math.floor(Date.now()/1800000)*1800); }
  function rows() {
    switch (state.page) {
      case 'home': return ['Live TV', 'Programme guide', 'Recordings', 'Scheduled recordings', 'Settings'];
      case 'live': return channels.map(c => c.number + ' ' + c.name);
      case 'guide': return [];
      case 'recordings': return state.recordings.map(r => r.title + ' (' + r.episodes.length + ')');
      case 'episodes': return state.recordings[state.folder].episodes.map(n => 'Sun 13 19:30 S01E0' + n + ' - ' + state.recordings[state.folder].title);
      case 'resume': return ['Resume from 12:30', 'Play from beginning', 'Back'];
      case 'scheduled': return state.scheduled.length ? state.scheduled.map(x => time(x.start) + ' ' + x.title) : ['No scheduled recordings'];
      case 'scheduled-options': return ['Cancel recording', 'Back'];
      case 'delete-recording': return ['Back', 'Delete this episode'];
      case 'confirm': return ['Watch channel', 'Record this programme', 'Record series', 'Back'];
      case 'settings': return ['Device info', 'EPG settings', 'Network configuration', 'Restart', 'Power off', 'Resume last channel on reboot: ' + (state.resume ? 'On' : 'Off'), 'Check for Updates', 'Live TV Timeshift Options'];
      case 'device-info': return ['Phoenix version: ' + '2026.12.13-build44', 'Offline web demonstration', 'Storage: 1 TB (sample)', 'Available: 640 GB (sample)', 'Tuners: 4 (simulated)', 'Back'];
      case 'epg-settings': return ['EPG source: Broadcast + XMLTV (sample)', 'EPG feed: Australia (sample)', 'Refresh programme guide', 'Back'];
      case 'network': return ['Ethernet: Connected (simulated)', 'Wi-Fi: Demo network (simulated)', 'Back'];
      case 'net-iface': return ['Address: 192.0.2.10 (sample)', 'Gateway: 192.0.2.1 (sample)', 'Connection: Simulated', 'Back'];
      case 'updates': return state.updateBusy ? ['Back'] : ['Check again', 'Back'];
      case 'timeshift-options': return ['Size of buffer: ' + (state.gb ? state.gb + ' GB' : 'Default (4 hours)'), 'Continue Recording to Buffer 24/7' + (state.continuous ? ' [selected]' : ''), 'Buffer only while watching (default)' + (!state.continuous ? ' [selected]' : ''), 'Back'];
      case 'timeshift-size': return ['Default (4 hours)', 'Custom', 'Back'];
      case 'timeshift-custom': return ['Save buffer size: ' + state.draft + ' GB'];
      case 'restart': return ['Back', 'Restart now'];
      case 'power-off': return ['Back', 'Power off now'];
      default: return ['Back'];
    }
  }
  const titles = { home: 'PHOENIX', live: 'LIVE TV', guide: 'GUIDE - SELECT CHANNEL', recordings: 'RECORDINGS', scheduled: 'SCHEDULED RECORDINGS', settings: 'SETTINGS', 'device-info': 'DEVICE INFO', 'epg-settings': 'EPG SETTINGS', network: 'NETWORK CONFIGURATION', 'net-iface': 'CONNECTION DETAILS', updates: 'PHOENIX UPDATES', 'timeshift-options': 'LIVE TV TIMESHIFT OPTIONS', 'timeshift-size': 'SIZE OF BUFFER', 'timeshift-custom': 'CUSTOM BUFFER SIZE', resume: 'PLAY RECORDING', 'delete-recording': 'DELETE RECORDING', restart: 'RESTART', 'power-off': 'POWER OFF', 'scheduled-options': 'SCHEDULED RECORDING' };
  function enter(page) { state.stack.push({ page: state.page, selection: state.selection }); state.page = page; state.selection = 0; state.message = ''; }
  function back() {
    const old = state.stack.pop();
    state.page = old ? old.page : 'home'; state.selection = old ? old.selection : 0; state.message = '';
    if (state.page === 'home' && state.playback) state.overlay = false;
  }
  function home() { state.page = 'home'; state.selection = 0; state.stack = []; state.message = ''; }
  function status() {
    if (state.message) return state.message;
    if (state.page === 'updates') return state.updateBusy ? 'Simulating an update check… Please wait.' : state.updateDone ? 'Demo check complete. No network request was made.' : 'Offline demo. Check for a simulated result.';
    if (state.page === 'timeshift-custom') return 'Up/Down: change GB. OK: save. Back: cancel. Maximum: 576 GB (sample).';
    if (state.page === 'timeshift-options') return state.continuous ? 'Keeps the last channel buffering in standby and during recordings.' : 'Stops in standby/recording playback; menus time out after 10 minutes.';
    if (state.page === 'confirm') return state.current.event.title + ' · ' + time(state.current.event.start);
    if (['network', 'net-iface', 'epg-settings', 'device-info'].includes(state.page)) return 'Sample device information. All actions stay in this demo.';
    return rows().length ? (state.selection + 1) + ' of ' + rows().length : 'No items. Press Back to return.';
  }
  function view() {
    const all = rows(); state.selection = Math.max(0, Math.min(state.selection, Math.max(0, all.length - 1)));
    const start = Math.floor(state.selection / 6) * 6;
    const v = { revision: state.revision++, page: state.page === 'episodes' ? 'recordings' : state.page, title: titles[state.page] || (state.page === 'episodes' ? state.recordings[state.folder].title : state.current ? state.current.event.title : state.page), rows: all.slice(start, start + 6), selected: state.selection - start, status: status(), clock: time(Date.now()/1000), playback: state.playback, overlay: state.overlay, standby: state.standby, update_busy: state.updateBusy };
    if (state.playback) {
      const p = state.playing;
      if (p.live) {
        const start = Math.floor(Date.now()/1800000)*1800;
        p.now = event(channels[p.channelIndex], start); p.now.times = time(start) + ' – ' + time(start + 1800);
        p.next = event(channels[p.channelIndex], start + 1800); p.next.start_time = time(start + 1800);
      }
      v.playing = p;
    }
    const scene = document.getElementById('demoScene');
    if (scene) { scene.style.display = state.playback && !state.standby ? 'block' : 'none'; scene.classList.toggle('paused', !!state.playing && state.playing.player.rate === 0); document.getElementById('sceneTitle').textContent = state.playing ? state.playing.title : ''; }
    return JSON.parse(JSON.stringify(v));
  }
  function play(index, recording) {
    const ch = channels[index];
    state.playback = true; state.overlay = false;
    state.playing = { title: recording || event(ch, Math.floor(Date.now()/1800000)*1800).title, channelIndex: index, live: !recording, channel: ch.uuid, channel_name: ch.name, number: ch.number, duration: 1800, buffer: 1200, buffer_from: 0, indexed: true, osd: Date.now(), player: { state: 1, rate: 1000, pos: recording ? 0 : 1200000 } };
  }
  function schedule(ch, ev, series) {
    if (!state.scheduled.some(x => x.id === ev.id)) state.scheduled.push({ ...ev, channel: ch, series: !!series });
    state.message = series ? 'Series recording scheduled (demo).' : 'Recording scheduled (demo).';
  }
  function checkUpdates() {
    clearTimeout(updateTimer); state.updateBusy = true; state.updateDone = false; state.message = '';
    updateTimer = setTimeout(() => { state.updateBusy = false; state.updateDone = true; }, 2200);
  }
  function command(cmd) {
    if (cmd === 'BACK') return back();
    if (state.page === 'timeshift-custom' && (cmd === 'UP' || cmd === 'DOWN')) { state.draft = Math.max(1, Math.min(576, state.draft + (cmd === 'UP' ? 1 : -1))); return; }
    if (cmd !== 'OK') { state.selection = Math.max(0, Math.min(rows().length - 1, state.selection + ({ UP: -1, DOWN: 1, LEFT: -6, RIGHT: 6 }[cmd] || 0))); state.message = ''; return; }
    const i = state.selection;
    switch (state.page) {
      case 'home': return enter(['live', 'guide', 'recordings', 'scheduled', 'settings'][i]);
      case 'live': return play(i);
      case 'recordings': if (!state.recordings.length) return; state.folder = i; return enter('episodes');
      case 'episodes': state.episode = i; return enter('resume');
      case 'resume': if (i === 2) return back(); play(0, state.recordings[state.folder].title); if (i === 0) state.playing.player.pos = 750000; return;
      case 'delete-recording': if (i === 0) return back(); state.recordings[state.folder].episodes.splice(state.episode, 1); back(); if (!state.recordings[state.folder].episodes.length) { state.recordings.splice(state.folder, 1); back(); } return;
      case 'scheduled': if (state.scheduled.length) { state.scheduledIndex = i; enter('scheduled-options'); } return;
      case 'scheduled-options': if (i === 0) state.scheduled.splice(state.scheduledIndex, 1); return back();
      case 'settings': if (i === 5) { state.resume = !state.resume; return; } enter(['device-info', 'epg-settings', 'network', 'restart', 'power-off', '', 'updates', 'timeshift-options'][i]); if (i === 6) checkUpdates(); return;
      case 'network': return i === 2 ? back() : enter('net-iface');
      case 'net-iface': case 'device-info': return back();
      case 'epg-settings': if (i === 3) return back(); state.message = i === 2 ? 'Sample programme guide refreshed.' : 'Offline demo uses sample Australian programme data.'; return;
      case 'updates': if (state.updateBusy || i === 1) return back(); return checkUpdates();
      case 'timeshift-options': if (i === 0) return enter('timeshift-size'); if (i === 3) return back(); state.continuous = i === 1; return;
      case 'timeshift-size': if (i === 2) return back(); if (i === 0) { state.gb = null; return back(); } state.draft = state.gb || 8; return enter('timeshift-custom');
      case 'timeshift-custom': state.gb = state.draft; back(); return back();
      case 'confirm': if (i === 3) return back(); if (i === 0) return play(channels.findIndex(c => c.uuid === state.current.channel)); schedule(state.current.channel, state.current.event, i === 2); return;
      case 'restart': if (i === 0) return back(); state.playback = false; state.overlay = false; state.standby = false; home(); state.message = 'Demo restarted. Display is on.'; return;
      case 'power-off': if (i === 0) return back(); state.standby = true; return;
      default: return back();
    }
  }
  function handle(url, body) {
    if (url.startsWith('/api/epg?')) {
      const start = Number(new URL(url, 'https://demo.invalid').searchParams.get('start'));
      const events = {}; channels.forEach(ch => { events[ch.uuid] = Array.from({ length: 4 }, (_, i) => event(ch, start + i*1800)); });
      return { now: Date.now()/1000, offset: -new Date().getTimezoneOffset()*60, slot: 1800, span: 7200, start, channels, events };
    }
    switch (url) {
      case '/api/command': command(body.command); break;
      case '/api/guide-key': enter('guide'); state.overlay = state.playback; break;
      case '/api/menu-key': if (state.overlay) state.overlay = false; else { home(); state.overlay = state.playback; } break;
      case '/api/guide': state.current = { channel: body.channel, event: findEvent(body.channel, body.event) }; enter('confirm'); break;
      case '/api/guide-record': schedule(body.channel, findEvent(body.channel, body.event)); return { ok: true, message: 'Recording scheduled (demo)' };
      case '/api/delete-key': if (state.page === 'episodes') { state.episode = state.selection; enter('delete-recording'); } else state.message = 'Open a programme folder to delete an episode.'; break;
      case '/api/power': state.standby = !state.standby; break;
      case '/api/live-stop': state.playback = false; state.overlay = false; home(); break;
      case '/api/live-pause': if (state.playing) { state.playing.player.rate = state.playing.player.rate ? 0 : 1000; state.playing.player.state = state.playing.player.rate ? 1 : 2; state.playing.osd = Date.now(); } break;
      case '/api/live-key': if (!state.playing) break;
        if (body.key === 'CH_UP' || body.key === 'CH_DOWN') play((state.playing.channelIndex + (body.key === 'CH_UP' ? 1 : channels.length - 1)) % channels.length);
        else if (body.key === 'RECORD') { schedule(state.playing.channel, state.playing.now || event(channels[state.playing.channelIndex], Math.floor(Date.now()/1800000)*1800)); state.playing.notice = 'Recording scheduled (demo)'; }
        else if (/^D\d$/.test(body.key)) { digits += body.key.slice(1); state.playing.digits = digits; clearTimeout(digitTimer); digitTimer = setTimeout(() => { const index = channels.findIndex(c => c.number === digits); if (index >= 0) play(index); else { state.playing.digits = ''; state.playing.notice = 'No channel ' + digits; } digits = ''; }, 800); }
        state.playing.osd = Date.now(); break;
      case '/demo/seek': if (state.playing) { const p = state.playing; p.player.pos = Math.max(0, Math.min((p.live ? p.buffer : p.duration)*1000, p.player.pos + body.delta*1000)); p.osd = Date.now(); } break;
    }
    return view();
  }
  class OfflineRequest {
    open(method, url) { this.url = url; }
    setRequestHeader() {}
    send(body) { setTimeout(() => { this.responseText = JSON.stringify(handle(this.url, body ? JSON.parse(body) : {})); this.status = 200; this.readyState = 4; if (this.onreadystatechange) this.onreadystatechange(); }, 0); }
  }
  window.XMLHttpRequest = OfflineRequest;
  window.Demo = { view, state, handle, channels, command };
  // The device normally forwards these keys to its native player. Supply that
  // player behavior here, ahead of the menu's own keyboard listener.
  document.addEventListener('keydown', e => {
    if (!state.playback || state.overlay || state.standby) return;
    const code=e.keyCode;
    if (![13,19,32,179,415,37,39,27,8,413].includes(code)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if ([27,8,413].includes(code)) handle('/api/live-stop',{});
    else if (code===37 || code===39) handle('/demo/seek',{delta:code===37?-30:30});
    else handle('/api/live-pause',{});
    document.dispatchEvent(new KeyboardEvent('keydown',{keyCode:209,which:209,bubbles:true}));
  },true);
  setInterval(() => { if (!state.playing || state.standby) return; const p = state.playing; if (p.live) p.buffer += 1; if (p.player.rate) p.player.pos = Math.min((p.live ? p.buffer : p.duration)*1000, p.player.pos + 1000); }, 1000);
}());
