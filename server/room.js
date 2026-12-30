// La sala: jugadores, puntos y juego en curso. El servidor es el único que decide;
// los móviles solo envían acciones y pintan lo que reciben.
import { randomUUID } from 'node:crypto';

const COLORS = ['#8fce5a', '#c9a2ff', '#ffd166', '#ff8fa3', '#6fd3e8', '#ffb067', '#b8e986', '#e29bff', '#7fb4ff', '#f7e27a'];
export const MAX_PLAYERS = 40;

export const cleanName = (raw) =>
  typeof raw === 'string' ? raw.normalize('NFC').replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, 16).trim() : '';

const sameName = (a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }) === 0;

export class RoomError extends Error {}

export class Room {
  constructor({ games, adminName = 'Admin', saved = null, onChange = () => {} }) {
    this.games = games;
    this.adminName = adminName;
    this.onChange = onChange;
    this.players = new Map();
    this.game = null;
    this.nextColor = saved?.nextColor ?? 0;
    for (const p of saved?.players ?? []) this.players.set(p.id, { ...p, online: false });
  }

  addGuest(rawName) {
    const name = cleanName(rawName);
    if (!name) throw new RoomError('Escribe tu nombre para entrar.');
    if (sameName(name, this.adminName)) throw new RoomError('Ese nombre está reservado. Elige otro.');
    if ([...this.players.values()].some((p) => sameName(p.name, name))) {
      throw new RoomError('Ya hay alguien con ese nombre. Prueba con otro.');
    }
    if (this.players.size >= MAX_PLAYERS) throw new RoomError('La sala está llena.');
    return this.#add(name, false);
  }

  addAdmin() {
    const existing = [...this.players.values()].find((p) => p.isAdmin);
    // Token nuevo en cada login: cierra cualquier sesión de admin anterior.
    if (existing) { existing.token = randomUUID(); this.onChange(); return existing; }
    return this.#add(this.adminName, true);
  }

  #add(name, isAdmin) {
    const player = {
      id: randomUUID().slice(0, 8), token: randomUUID(), name, isAdmin,
      color: COLORS[this.nextColor++ % COLORS.length], score: 0, online: false,
    };
    this.players.set(player.id, player);
    this.onChange();
    return player;
  }

  byToken(token) {
    return typeof token === 'string' ? [...this.players.values()].find((p) => p.token === token) : undefined;
  }

  setOnline(id, online) {
    const p = this.players.get(id);
    if (!p) return;
    p.online = online;
    if (online) this.game?.instance.onJoin?.(id);
    this.onChange();
  }

  remove(id) {
    if (!this.players.delete(id)) return;
    this.game?.instance.onLeave?.(id);
    this.onChange();
  }

  addPoints(id, points) {
    const p = this.players.get(id);
    if (p && Number.isFinite(points)) { p.score += points; this.onChange(); }
  }

  resetScores() {
    for (const p of this.players.values()) p.score = 0;
    this.onChange();
  }

  startGame(gameId) {
    const def = this.games.get(gameId);
    if (!def) throw new RoomError('Ese juego no existe.');
    this.endGame();
    const game = { id: gameId, instance: null };
    const alive = () => this.game === game;
    this.game = game;
    game.instance = def.create({
      players: () => [...this.players.values()].map(({ id, name, color, online, isAdmin }) => ({ id, name, color, online, isAdmin })),
      addPoints: (id, points) => alive() && this.addPoints(id, points),
      update: () => alive() && this.onChange(),
      // setTimeout que se ignora si el juego ya ha terminado.
      after: (ms, fn) => setTimeout(() => { if (alive()) { fn(); this.onChange(); } }, ms),
    });
    this.onChange();
  }

  endGame() {
    if (!this.game) return;
    this.game.instance?.onEnd?.();
    this.game = null;
    this.onChange();
  }

  action(id, action) {
    const player = this.players.get(id);
    if (!this.game || !player || !action || typeof action !== 'object') return;
    this.game.instance.onAction({ id, name: player.name, isAdmin: player.isAdmin }, action);
    this.onChange();
  }

  // Lo que ve un jugador concreto. view(id) permite que cada juego oculte secretos.
  viewFor(id) {
    return {
      players: [...this.players.values()].map(({ token, ...visible }) => visible),
      games: [...this.games.values()].map(({ id, name, description }) => ({ id, name, description })),
      game: this.game?.instance ? { id: this.game.id, state: this.game.instance.view(id) } : null,
    };
  }

  toJSON() {
    return { nextColor: this.nextColor, players: [...this.players.values()].map(({ online, ...p }) => p) };
  }
}
