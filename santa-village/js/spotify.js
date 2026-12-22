// Spotify: PKCE login (no secret, no backend), Web Playback SDK, and Web API control of any other active device.
const AUTH = 'https://accounts.spotify.com', API = 'https://api.spotify.com/v1';
const SCOPES = 'streaming user-read-email user-read-private user-read-playback-state user-modify-playback-state user-read-currently-playing';
export const DEFAULT_PLAYLIST = 'spotify:playlist:37i9dQZF1DX0Yxoavh5qJV'; // Christmas Hits, by Spotify

/** Accepts a share link or a URI. Returns a clean URI, or null. */
export function parseContext(text) {
  const m = String(text).match(/(?:^|\/\/)\s*(?:spotify:|open\.spotify\.com\/(?:intl-[a-z-]+\/)?)(playlist|album|artist)[:/]([A-Za-z0-9]{22})(?![A-Za-z0-9])/);
  return m && `spotify:${m[1]}:${m[2]}`;
}
const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const randomString = (n = 48) => b64url(crypto.getRandomValues(new Uint8Array(n)));
export const challenge = async (verifier) => b64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));

const KEY = 'village.spotify';
export const settings = {
  read() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } },
  write(patch) { localStorage.setItem(KEY, JSON.stringify({ ...this.read(), ...patch })); },
};
export const redirectUri = () => location.origin + location.pathname;

export class Spotify {
  state = { title: '', artist: '', playing: false };
  local = false; device = null; remote = null; player = null; volume = 0.6; epoch = 0;

  constructor(onChange, onStatus) { this.onChange = onChange; this.onStatus = onStatus; }
  get connected() { return !!settings.read().refresh; }
  get playlist() { return settings.read().playlist || DEFAULT_PLAYLIST; }

  /* ----- Login ----- */
  async login(clientId) {
    const verifier = randomString(), state = randomString(16);
    sessionStorage.setItem(KEY, JSON.stringify({ verifier, state, clientId }));
    location.assign(`${AUTH}/authorize?${new URLSearchParams({
      client_id: clientId, response_type: 'code', redirect_uri: redirectUri(), scope: SCOPES, state, code_challenge_method: 'S256', code_challenge: await challenge(verifier),
    })}`);
  }
  /** Finishes a login if this page load is the way back from Spotify. */
  async finishLogin() {
    const q = new URLSearchParams(location.search);
    if (!q.has('code') && !q.has('error')) return;
    history.replaceState(null, '', location.pathname);
    let saved = null;
    try { saved = JSON.parse(sessionStorage.getItem(KEY)); } catch { /* handled below */ }
    sessionStorage.removeItem(KEY);
    if (q.has('error')) throw new Error(q.get('error') === 'access_denied' ? 'Spotify access was declined. Connect again to allow it.' : 'Spotify could not log you in. Check the Client ID and redirect URI.');
    if (!saved || saved.state !== q.get('state')) throw new Error('The login did not match this tab. Connect again.');
    await this.grant({ grant_type: 'authorization_code', code: q.get('code'), redirect_uri: redirectUri(), client_id: saved.clientId, code_verifier: saved.verifier });
  }
  async grant(body) {
    const r = await fetch(`${AUTH}/api/token`, { method: 'POST', body: new URLSearchParams(body) });
    if (!r.ok) {
      if (r.status < 500 && r.status !== 429) this.disconnect();
      throw new Error(r.status < 500 && r.status !== 429 ? 'The Spotify login has expired. Connect again.' : 'Spotify is not responding. Try again in a minute.');
    }
    const j = await r.json();
    settings.write({ access: j.access_token, expires: Date.now() + j.expires_in * 1000, ...(j.refresh_token && { refresh: j.refresh_token }) });
    return j.access_token;
  }
  /** Refresh tokens rotate, so parallel callers must share one refresh. */
  async token(force = false) {
    const s = settings.read();
    if (!s.refresh) throw new Error('Connect Spotify first.');
    if (!force && s.access && s.expires - Date.now() > 60000) return s.access;
    this.refreshing ??= this.grant({ grant_type: 'refresh_token', refresh_token: s.refresh, client_id: s.clientId }).finally(() => { this.refreshing = null; });
    return this.refreshing;
  }
  disconnect() {
    this.epoch++; clearTimeout(this.timer); this.player?.disconnect();
    settings.write({ access: null, refresh: null, expires: 0 });
    Object.assign(this, { player: null, device: null, remote: null, local: false, started: false });
    this.set({ title: '', artist: '', playing: false });
  }

  /* ----- Web API ----- */
  async api(method, path, body, retry = true) {
    const r = await fetch(API + path, { method, headers: { Authorization: `Bearer ${await this.token()}`, ...(body && { 'Content-Type': 'application/json' }) }, body: body && JSON.stringify(body) });
    if (r.status === 401 && retry) { await this.token(true); return this.api(method, path, body, false); }
    const text = await r.text();
    let j = null; try { j = JSON.parse(text); } catch { /* some player calls answer with an empty or non-JSON body */ }
    if (r.ok) return j;
    const wait = Number(r.headers.get('Retry-After')) || 30;
    const e = new Error({ 403: 'Spotify refused this. It needs Premium, and your account must be allowed in the app’s user list.', 404: 'No Spotify player is ready. Open Spotify on a device, then try again.', 429: `Spotify asked for a pause. Try again in ${wait} seconds.` }[r.status] || j?.error?.message || `Spotify error ${r.status}.`);
    throw Object.assign(e, { status: r.status, wait });
  }

  /* ----- Players ----- */
  start() {
    if (this.started || !this.connected) return;
    this.started = true;
    this.poll();
    const boot = () => this.bootSdk();
    if (window.Spotify) return boot();
    window.onSpotifyWebPlaybackSDKReady = boot;
    if (document.getElementById('spotify-sdk')) return;
    const s = Object.assign(document.createElement('script'), { id: 'spotify-sdk', src: 'https://sdk.scdn.co/spotify-player.js' });
    s.onerror = () => { s.remove(); this.onStatus('The in-page player did not load. You can still control Spotify on another device.'); };
    document.head.append(s);
  }
  bootSdk() {
    if (!this.started) return;
    const p = (this.player = new window.Spotify.Player({ name: 'Santa’s Living Village', volume: this.volume, getOAuthToken: (cb) => this.token().then(cb, (e) => this.onStatus(e.message)) }));
    p.addListener('ready', ({ device_id }) => { this.device = device_id; this.onStatus(''); });
    p.addListener('not_ready', () => { this.device = null; });
    p.addListener('player_state_changed', (s) => {
      this.local = !!s;
      if (!s) { this.poll(); return; }
      const tr = s.track_window.current_track;
      this.set({ title: tr?.name || '', artist: (tr?.artists || []).map((a) => a.name).join(', '), playing: !s.paused });
    });
    p.addListener('autoplay_failed', () => this.onStatus('The browser blocked the sound. Press play once more.'));
    const fallback = (msg) => () => this.onStatus(msg);
    p.addListener('initialization_error', fallback('This browser cannot play Spotify in the page. You can still control another device.'));
    p.addListener('authentication_error', fallback('Spotify did not accept the login. Disconnect, then connect again.'));
    p.addListener('account_error', fallback('Playback in this page needs Spotify Premium.'));
    p.addListener('playback_error', fallback('Spotify could not play this track. Try the next one.'));
    p.connect();
  }
  /** Reads the state of other devices while this page is not the one that plays. */
  async poll() {
    clearTimeout(this.timer);
    const epoch = this.epoch; let wait = 5;
    if (!this.local) try {
      const s = await this.api('GET', '/me/player');
      if (epoch !== this.epoch) return;
      if (!this.local) {
        this.remote = s?.device?.id && s.device.id !== this.device ? s.device : null;
        this.set({ title: s?.item?.name || '', artist: (s?.item?.artists || []).map((a) => a.name).join(', '), playing: !!s?.is_playing });
      }
    } catch (e) { wait = e.wait || 15; if (epoch === this.epoch && e.status) this.onStatus(e.message); }
    if (epoch === this.epoch && this.started) { clearTimeout(this.timer); this.timer = setTimeout(() => this.poll(), wait * 1000); }
  }
  set(s) { this.state = s; this.onChange(); }

  /** Must run inside the click, so the browser lets the SDK make sound. */
  unlock() { this.player?.activateElement?.(); }
  async toggle() {
    this.unlock();
    if (this.local) return this.player.togglePlay();
    if (!this.remote) return this.playContext();
    await this.api('PUT', this.state.playing ? '/me/player/pause' : '/me/player/play');
    this.set({ ...this.state, playing: !this.state.playing });
  }
  async pause() { if (this.state.playing) await this.toggle(); }
  async skip(d) {
    this.unlock();
    if (this.local) return d > 0 ? this.player.nextTrack() : this.player.previousTrack();
    await this.api('POST', d > 0 ? '/me/player/next' : '/me/player/previous');
    clearTimeout(this.timer); this.timer = setTimeout(() => this.poll(), 700);
  }
  async setVolume(v, final) {
    this.volume = v;
    if (this.player) this.player.setVolume(v);
    if (final && !this.local && this.remote?.supports_volume) await this.api('PUT', `/me/player/volume?volume_percent=${Math.round(v * 100)}`);
  }
  async playContext(uri = this.playlist) {
    this.unlock();
    const id = this.remote?.id || this.device, path = `/me/player/play${id ? `?device_id=${encodeURIComponent(id)}` : ''}`;
    try { await this.api('PUT', path, { context_uri: uri }); } catch (e) {
      if (e.status !== 404 || !id) throw e;
      await new Promise((ok) => setTimeout(ok, 1200)); // a new SDK device takes a moment to register
      await this.api('PUT', path, { context_uri: uri });
    }
    clearTimeout(this.timer); this.timer = setTimeout(() => this.poll(), 900);
  }
}
