// La sala: jugadores, peticiones para entrar y partidas en curso. Puede haber una
// partida abierta de cada juego a la vez. El servidor es el único que decide;
// los móviles solo envían acciones y pintan lo que reciben.
import { randomUUID } from 'node:crypto';

// Diez colores fáciles de distinguir, uno por plaza de cada juego.
const COLORS = ['#8fce5a', '#b98cff', '#ffd23f', '#ff7d9c', '#4fd0e6', '#ff9440', '#f4ead6', '#6f9bff', '#c99368', '#ff6fe0'];
export const MAX_PLAYERS = 40; // en la sala
export const MAX_IN_GAME = 10; // dentro de cada juego
const AWAY_MS = 60_000; // con el juego lleno, quien lleva más de esto fuera cede su plaza
const MAX_HOSTS = 5; // sesiones de admin recordadas

export const cleanName = (raw) =>
  typeof raw === 'string' ? raw.normalize('NFC').replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, 16).trim() : '';

const sameName = (a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }) === 0;

// Quien maneja la pantalla principal. No es un jugador: no tiene id ni puntos.
const HOST = { id: null, name: 'Marc', isAdmin: true };

export class RoomError extends Error {}

export class Room {
  constructor({ games, saved = null, onChange = () => {} }) {
    this.games = games;
    this.onChange = onChange;
    this.players = new Map(); // id -> { id, token, name, color, score, online, awaySince, gameId, request }
    this.tables = new Map(); // idJuego -> { instance }
    this.hostTokens = saved?.hostTokens ?? [];
    for (const p of saved?.players ?? []) {
      if (p.isAdmin) continue; // formato antiguo
      const known = (id) => (games.has(id) ? id : null);
      this.players.set(p.id, { ...p, online: false, awaySince: Date.now(), gameId: known(p.gameId), request: known(p.request) });
    }
    for (const p of this.players.values()) if (p.gameId) this.#table(p.gameId);
  }

  /* ---------- Entrar en la sala ---------- */
  addHost() {
    const token = randomUUID();
    this.hostTokens = [...this.hostTokens, token].slice(-MAX_HOSTS);
    this.onChange();
    return token;
  }
  isHostToken(token) { return typeof token === 'string' && this.hostTokens.includes(token); }
  removeHost(token) { this.hostTokens = this.hostTokens.filter((t) => t !== token); this.onChange(); }

  addGuest(rawName) {
    const name = cleanName(rawName);
    if (!name) throw new RoomError('Escribe tu nombre para entrar.');
    if ([...this.players.values()].some((p) => sameName(p.name, name))) {
      throw new RoomError('Ya hay alguien con ese nombre. Prueba con otro.');
    }
    if (this.players.size >= MAX_PLAYERS) throw new RoomError('La sala está llena.');
    const player = {
      id: randomUUID().slice(0, 8), token: randomUUID(), name,
      color: this.#freeColor(), score: 0, online: false, awaySince: Date.now(), gameId: null, request: null,
    };
    this.players.set(player.id, player);
    this.onChange();
    return player;
  }

  // El color que menos gente lleva ahora mismo.
  #freeColor() {
    const uses = (c) => [...this.players.values()].filter((p) => p.color === c).length;
    return COLORS.reduce((best, c) => (uses(c) < uses(best) ? c : best));
  }

  byToken(token) {
    return typeof token === 'string' ? [...this.players.values()].find((p) => p.token === token) : undefined;
  }

  setOnline(id, online) {
    const p = this.players.get(id);
    if (!p) return;
    p.online = online;
    p.awaySince = online ? null : Date.now();
    if (online && p.gameId) this.tables.get(p.gameId)?.instance.onJoin?.(id);
    this.onChange();
  }

  remove(id) {
    if (!this.players.has(id)) return;
    this.leaveGame(id);
    this.players.delete(id);
    this.onChange();
  }

  /* ---------- Pedir permiso y entrar en un juego ---------- */
  request(id, gameId) {
    const p = this.players.get(id);
    if (!p || p.gameId) return;
    if (!this.games.has(gameId)) throw new RoomError('Ese juego no existe.');
    if (this.#full(gameId)) throw new RoomError(`Ese juego ya está lleno: son ${MAX_IN_GAME} como mucho.`);
    p.request = gameId;
    this.onChange();
  }
  cancelRequest(id) {
    const p = this.players.get(id);
    if (p?.request) { p.request = null; this.onChange(); }
  }
  // Devuelve el juego rechazado para poder avisar al jugador.
  reject(id) {
    const gameId = this.players.get(id)?.request ?? null;
    this.cancelRequest(id);
    return gameId;
  }
  accept(id) {
    const p = this.players.get(id);
    if (!p?.request) return;
    if (this.#full(p.request)) throw new RoomError(`No cabe nadie más: son ${MAX_IN_GAME} por juego como mucho.`);
    if (this.#members(p.request).length >= MAX_IN_GAME) this.leaveGame(this.#absent(p.request).id);
    p.gameId = p.request;
    p.request = null;
    const table = this.#table(p.gameId);
    if (p.online) table.instance.onJoin?.(id);
    this.onChange();
  }
  // Entran todos los que quepan; el resto sigue esperando.
  acceptAll() { for (const p of this.players.values()) if (p.request && !this.#full(p.request)) this.accept(p.id); }

  leaveGame(id) {
    const p = this.players.get(id);
    if (!p?.gameId) return;
    const { gameId } = p;
    p.gameId = null;
    this.tables.get(gameId)?.instance.onLeave?.(id);
    if (!this.#members(gameId).length) this.endGame(gameId);
    this.onChange();
  }

  /* ---------- Partidas ---------- */
  #absent(gameId) {
    return this.#members(gameId).filter((p) => !p.online && Date.now() - p.awaySince > AWAY_MS).sort((a, b) => a.awaySince - b.awaySince)[0];
  }
  #full(gameId) { return this.#members(gameId).length >= MAX_IN_GAME && !this.#absent(gameId); }
  #members(gameId) { return [...this.players.values()].filter((p) => p.gameId === gameId); }

  #table(gameId) {
    if (this.tables.has(gameId)) return this.tables.get(gameId);
    const table = { instance: null };
    const alive = () => this.tables.get(gameId) === table;
    this.tables.set(gameId, table);
    table.instance = this.games.get(gameId).create({
      players: () => this.#members(gameId).map(({ id, name, color, online }) => ({ id, name, color, online })),
      addPoints: (id, points) => alive() && this.addPoints(id, points),
      update: () => alive() && this.onChange(),
      // setTimeout que se ignora si la partida ya ha terminado.
      after: (ms, fn) => setTimeout(() => { if (alive()) { fn(); this.onChange(); } }, ms),
    });
    return table;
  }

  endGame(gameId) {
    const table = this.tables.get(gameId);
    if (!table) return;
    this.tables.delete(gameId);
    table.instance.onEnd?.();
    for (const p of this.#members(gameId)) p.gameId = null;
    this.onChange();
  }

  action(id, action) {
    const p = this.players.get(id);
    if (p?.gameId) this.#act(p.gameId, { id, name: p.name, isAdmin: false }, action);
  }
  hostAction(gameId, action) { this.#act(gameId, HOST, action); }
  #act(gameId, who, action) {
    const table = this.tables.get(gameId);
    if (!table || !action || typeof action !== 'object') return;
    table.instance.onAction(who, action);
    this.onChange();
  }

  /* ---------- Puntos ---------- */
  addPoints(id, points) {
    const p = this.players.get(id);
    if (p && Number.isFinite(points)) { p.score += points; this.onChange(); }
  }
  resetScores() {
    for (const p of this.players.values()) p.score = 0;
    this.onChange();
  }

  /* ---------- Lo que ve cada uno ---------- */
  #games() { return [...this.games.values()].map(({ id, name, description }) => ({ id, name, description, max: MAX_IN_GAME, full: this.#full(id) })); }

  viewForPlayer(id) {
    const me = this.players.get(id);
    const table = me?.gameId && this.tables.get(me.gameId);
    return {
      players: [...this.players.values()].map(({ token, request, awaySince, ...visible }) => visible),
      games: this.#games(),
      request: me?.request ?? null,
      game: table ? { id: me.gameId, state: table.instance.view(id) } : null,
    };
  }
  // La pantalla del PC la ve todo el mundo: view(null) no debe incluir secretos.
  viewForHost() {
    return {
      players: [...this.players.values()].map(({ token, awaySince, ...visible }) => visible),
      games: this.#games(),
      tables: Object.fromEntries([...this.tables].map(([id, t]) => [id, t.instance.view(null)])),
    };
  }

  toJSON() {
    return {
      hostTokens: this.hostTokens,
      players: [...this.players.values()].map(({ online, awaySince, ...p }) => p),
    };
  }
}
