"use strict";

const { EventHub } = require("./eventHub");

class MultiEventHub {
  constructor({ replay = 300, bufferSize = 1500, log = () => {} } = {}) {
    this.replay = replay;
    this.log = log;
    this.fanout = new EventHub({ client: null, bufferSize, log });
    this.servers = new Map();
    // 浏览器页数变化时，让每个服务器hub带新的 viewers 重连上游
    this.fanout.on("viewers-changed", () => {
      for (const hub of this.servers.values()) hub._refreshViewers();
    });
  }

  addServer(serverId, client, { sanitize = (payload) => payload } = {}) {
    if (typeof serverId !== "string" || !serverId)
      throw new Error("A valid server ID is required.");
    if (this.servers.has(serverId))
      throw new Error("The server already has an event stream.");
    const hub = new EventHub({
      client,
      replay: this.replay,
      log: this.log,
      sanitize,
      forward: (event, payload) => {
        this.fanout.broadcast(event, { ...payload, serverId });
      },
    });
    hub.viewersProvider = () => this.fanout.clients.size;
    // 语言由 fanout 统一收集；切换语言时带新 locale 重连各上游
    hub.localeProvider = () => this.fanout.locale;
    this.fanout.on("locale-changed", () => hub._refreshViewers());
    this.servers.set(serverId, hub);
    return hub;
  }

  removeServer(serverId) {
    const hub = this.servers.get(serverId);
    if (!hub) return false;
    this.servers.delete(serverId);
    hub.stop();
    return true;
  }

  broadcast(event, payload) {
    this.fanout.broadcast(event, payload);
  }

  addClient(req, res, snapshot, connections = null, locale = null) {
    this.fanout.addClient(req, res, snapshot, locale);
    if (connections)
      res.write(`event: connections\ndata: ${JSON.stringify({ connections })}\n\n`);
  }

  stop() {
    for (const id of this.servers.keys()) this.removeServer(id);
    this.fanout.stop();
  }
}

module.exports = { MultiEventHub };
