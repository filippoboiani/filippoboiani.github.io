// Wires the camera, scene, music and controls together, and runs the frame loop.
import { Camera, ZONES } from './camera.js';
import { Scene } from './scene.js';
import { Ambient } from './ambient.js';
import { Spotify, settings, parseContext, redirectUri } from './spotify.js';

const $ = (id) => document.getElementById(id);
const cv = $('scene'), MAX_W = 2560;

/* ---------- Camera and navigation ---------- */
export const camera = new Camera(paintNav, matchMedia('(prefers-reduced-motion: reduce)').matches);
ZONES.forEach((z, i) => {
  const b = document.createElement('button'), k = document.createElement('kbd');
  k.textContent = (i + 1) % 10; b.append(k, z.name); b.onclick = () => camera.goTo(i); $('nav').append(b);
});
function paintNav() {
  [...$('nav').children].forEach((b, i) => b.setAttribute('aria-current', i === camera.zone));
  $('resume').hidden = camera.auto;
}
paintNav();
$('resume').onclick = () => camera.resume();
const fullscreen = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())?.catch(() => {});
$('fullscreen').onclick = fullscreen;
document.addEventListener('fullscreenchange', () => { $('fullscreen').textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen'; });

/* ---------- Frame loop ---------- */
export let scene;
try { scene = new Scene(cv); } catch (e) {
  console.error(e);
  const p = document.createElement('p'); p.id = 'no-3d'; p.textContent = 'This browser cannot draw the 3D village. Turn on hardware acceleration in the browser settings, then reload the page.'; document.body.append(p);
}
export const stats = { ms: 16, quality: 1 };
function resize() {
  const w = innerWidth * Math.min(devicePixelRatio || 1, MAX_W / innerWidth) * stats.quality;
  scene?.resize(Math.max(2, Math.round(w)), Math.max(2, Math.round((w * innerHeight) / innerWidth)));
}
addEventListener('resize', resize); resize();
let last = performance.now(), slow = 0;
function frame(now) {
  const raw = (now - last) / 1000, dt = Math.min(raw, 1); last = now;
  camera.update(dt);
  scene.draw(camera.view(innerWidth / innerHeight), camera.t, camera.zone, dt);
  if (raw < 0.25) {
    stats.ms += (raw * 1000 - stats.ms) * 0.05;
    // Lower the resolution a step if frames stay slow for 3 seconds. Motion stays smooth on weak machines.
    slow = stats.ms > 21 ? slow + dt : 0;
    if (slow > 3 && stats.quality > 0.45) { stats.quality *= 0.8; slow = 0; resize(); }
  }
  requestAnimationFrame(frame);
}
if (scene) requestAnimationFrame(frame);

/* ---------- Auto-hide and screen wake lock ---------- */
let idleTimer;
function wake() {
  document.body.classList.remove('idle'); camera.touch(); clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { if ($('setup').open) return wake(); document.activeElement?.blur(); document.body.classList.add('idle'); }, 5000);
}
for (const e of ['pointermove', 'pointerdown', 'keydown', 'wheel']) addEventListener(e, wake, { passive: true });
wake();
const stayAwake = () => { if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').catch(() => {}); };
document.addEventListener('visibilitychange', stayAwake); stayAwake();

/* ---------- Music ---------- */
let source = 'ambient';
const status = (m) => { $('p-status').textContent = m; };
const attempt = (fn) => async () => { try { status(''); await fn(); } catch (e) { status(e.message); } };
export const ambient = new Ambient(paintPlayer);
export const spotify = new Spotify(() => {
  if (spotify.state.playing && source !== 'spotify') { source = 'spotify'; ambient.stop(); }
  if (!spotify.connected) source = 'ambient';
  paintPlayer();
}, status);

function paintPlayer() {
  const on = source === 'spotify', s = on ? spotify.state : ambient.state;
  $('p-title').textContent = s.title || 'Nothing playing'; $('p-artist').textContent = s.artist || 'Press play for your Christmas playlist';
  $('pill-title').textContent = s.title; $('pill-artist').textContent = s.artist;
  $('pill').classList.toggle('empty', !s.playing || !s.title);
  $('play').classList.toggle('playing', s.playing); $('play').setAttribute('aria-label', s.playing ? 'Pause' : 'Play');
  $('ambient').setAttribute('aria-pressed', ambient.playing);
  $('connect').textContent = spotify.connected ? 'Spotify settings' : 'Connect Spotify';
}
const togglePlay = attempt(() => (source === 'spotify' ? spotify.toggle() : ambient.toggle()));
$('play').onclick = togglePlay;
$('prev').onclick = attempt(() => (source === 'spotify' ? spotify : ambient).skip(-1));
$('next').onclick = attempt(() => (source === 'spotify' ? spotify : ambient).skip(1));
$('ambient').onclick = attempt(async () => {
  if (ambient.playing) return ambient.stop();
  const pausing = spotify.state.playing && spotify.pause();
  source = 'ambient'; ambient.play(); await pausing;
});
$('playlist').onclick = attempt(async () => {
  if (!spotify.connected) return openSetup();
  await spotify.playContext(); ambient.stop(); source = 'spotify'; paintPlayer();
});
const setVolume = (final) => { const v = $('volume').value / 100; ambient.setVolume(v); settings.write({ volume: v }); return spotify.setVolume(v, final); };
$('volume').value = Math.round((settings.read().volume ?? 0.6) * 100);
$('volume').oninput = () => setVolume(false);
$('volume').onchange = attempt(() => setVolume(true));
ambient.volume = spotify.volume = $('volume').value / 100;

/* ---------- Spotify setup ---------- */
function openSetup() {
  const local = location.hostname === 'localhost';
  $('host-warning').hidden = !local; if (local) $('host-link').href = location.href.replace('//localhost', '//127.0.0.1');
  $('redirect').textContent = redirectUri().replace('//localhost', '//127.0.0.1');
  $('client-id').value = settings.read().clientId || ''; $('playlist-uri').value = spotify.playlist;
  $('disconnect').hidden = !spotify.connected;
  document.querySelector('#setup .primary').textContent = spotify.connected ? 'Save' : 'Save and connect';
  if (!$('setup').open) $('setup').showModal();
}
$('connect').onclick = openSetup;
$('close').onclick = () => $('setup').close();
$('disconnect').onclick = () => { spotify.disconnect(); $('setup').close(); status('Spotify is disconnected.'); };
$('copy').onclick = async () => { try { await navigator.clipboard.writeText($('redirect').textContent); $('copy').textContent = 'Copied'; setTimeout(() => { $('copy').textContent = 'Copy'; }, 2000); } catch { getSelection().selectAllChildren($('redirect')); } };
$('playlist-uri').oninput = () => $('playlist-uri').setCustomValidity('');
$('setup-form').onsubmit = (e) => {
  e.preventDefault();
  const playlist = parseContext($('playlist-uri').value.trim()), clientId = $('client-id').value.trim();
  if (!playlist) { $('playlist-uri').setCustomValidity('Paste a Spotify playlist or album link'); $('playlist-uri').reportValidity(); return; }
  const same = clientId === settings.read().clientId;
  settings.write({ playlist, clientId }); $('setup').close();
  if (!spotify.connected || !same) spotify.login(clientId).catch((err) => status(err.message));
};

/* ---------- Keyboard ---------- */
addEventListener('keydown', (e) => {
  if ($('setup').open || e.metaKey || e.ctrlKey || e.altKey) return;
  if (/^\d$/.test(e.key)) camera.goTo((Number(e.key) + 9) % 10);
  else if (e.key === 'r' && !camera.auto) camera.resume();
  else if (e.key === 'f') fullscreen();
  else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); togglePlay(); }
});

paintPlayer();
spotify.finishLogin().then(() => { spotify.start(); paintPlayer(); }, (e) => { status(e.message); spotify.start(); });
