#APICache = {
    users: {},
    chats: {},
    messages: {}
}
#Cache(CacheName, Value) {
    if (this.#APICache[CacheName] == undefined) this.#APICache[CacheName] = {}

    if (this.#APICache[CacheName][Value] == undefined) {
      
    }
}

#SetCache() {
    
}