import { CG_REGIONS, fetchCatalog, gameArt, ensureAccount, startStream, type CgGame } from './cgapi'
import { CgPlayer } from './cg-player'
const $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T
const grid = $('#grid'), q = $<HTMLInputElement>('#q'), regions = $<HTMLSelectElement>('#region'), note = $('#note')
const stage = $<HTMLDialogElement>('#stage'), video = $<HTMLVideoElement>('video'), status = $('#status')
let games: CgGame[] = [], player: CgPlayer | null = null, abort = new AbortController(), loadNo = 0
for (const r of CG_REGIONS) regions.add(new Option(r.short, r.id))
const region = () => CG_REGIONS.find((r) => r.id === regions.value)!
function card(g: CgGame) {
  const b = document.createElement('button'), art = document.createElement('span'), name = document.createElement('b')
  b.className = 'card'; art.className = 'art'; art.dataset.t = g.title; name.textContent = g.title
  const src = gameArt(g)
  if (src) { const i = new Image(); i.loading = 'lazy'; i.alt = ''; i.src = src.replace('https://', '/p/https/'); i.onerror = () => i.remove(); art.append(i) }
  b.append(art, name); b.onclick = () => play(g); return b
}
let genre = ''
const chips = () => {
  const names = [...new Set(games.flatMap((g) => (g.genres || []).map((x) => x.name)))].sort()
  $('#chips').replaceChildren(...(names.length ? ['', ...names] : []).map((n) => {
    const b = document.createElement('button'); b.textContent = n || 'All'; b.setAttribute('aria-pressed', String(n === genre))
    b.onclick = () => { genre = n; render() }; return b
  }))
}
const render = () => {
  chips()
  const list = games.filter((g) => (!genre || (g.genres || []).some((x) => x.name === genre)) && g.title.toLowerCase().includes(q.value.trim().toLowerCase()))
  grid.replaceChildren(...list.map(card)); note.textContent = games.length ? `${list.length} games` : 'No games came back.'
}
async function load() {
  const n = ++loadNo; note.textContent = 'Loading games…'; grid.replaceChildren(); games = []; genre = ''; chips()
  try { const list = await fetchCatalog(region(), AbortSignal.timeout(15000)); if (n === loadNo) { games = list; render() } }
  catch (e) { if (n === loadNo) note.textContent = `Could not load ${region().short}: ${(e as Error).message}. Try another region.` }
}
async function play(g: CgGame) {
  const at = region(); abort = new AbortController(); const { signal } = abort
  $('#title').textContent = g.title; status.textContent = 'Signing in…'; stage.showModal()
  try {
    const account = await ensureAccount(at)
    if (signal.aborted) return
    let s
    for (let round = 1; !s; round++) {
      try { s = await startStream(at, account, { id: g.game_id, name: g.title }, { signal, onQueue: (p) => (status.textContent = `In line, position ${p.position}`) }) }
      catch (e) {
        if (signal.aborted || round >= 3) throw e
        status.textContent = `Trying again (${round + 1} of 3)…`
        await new Promise((r) => setTimeout(r, 2000 * round))
        if (signal.aborted) return
      }
    }
    if (signal.aborted) return
    status.textContent = 'Connecting…'
    player = new CgPlayer({ region: at, server: s.server, token: s.execToken, game: g.title, video,
      onPhase: (p) => { if (p === 'connected') status.textContent = '' }, onError: (m) => (status.textContent = m) })
    player.start()
  } catch (e) { if (!signal.aborted) status.textContent = `${at.short} server said: ${(e as Error).message}. Close this and try another region.` }
}
stage.onclose = () => { abort.abort(); player?.close(); player = null; video.srcObject = null }
$('#end').onclick = () => stage.close()
$('#full').onclick = () => void stage.requestFullscreen()
video.onclick = () => void video.play()
q.oninput = render; regions.onchange = load; load()
