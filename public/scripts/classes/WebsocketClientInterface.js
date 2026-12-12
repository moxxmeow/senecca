// Client Websocket interface for communicating with server
// CC: moxx

class WebsocketInterface {
     constructor(URL) {
        this.Websocket = new WebSocket(URL)
        this.OPEN = false
        this.EventListeners = {}
        this.OnOpenCallbacks = []
        this.OnCloseCallbacks = []
        
        this.Websocket.onopen = (event) => {
           console.log("[WEBSOCKET] Connected to server")
           this.OPEN = true

           this.OnOpenCallbacks.forEach(function(value) {
               if (typeof value == "function") value()
           })
        }

        this.Websocket.onclose = (event) => {
            this.OPEN = false
            console.log("[WEBSOCKET] Connection closed")

            this.OnCloseCallbacks.forEach(function(value) {
               if (typeof value == "function") value()
           })

           console.log("[WEBSOCKET] Attempting reconnect...")
          // this = new WebsocketInterface(URL)
        }

        

        this.Websocket.onmessage = (event) => {
            let message = SocketMessage.fromString(event.data)
            if (!message) {
                console.log("[WEBSOCKET: Server] " + event.data)
                return
            }

            if (this.EventListeners[message.Header]) {
                this.EventListeners[message.Header](message)
            }
        }
     }

     OnClose(callback) {
        this.OnCloseCallbacks.push(callback)
     }

     OnOpen(callback) {
        this.OnOpenCallbacks.push(callback)
     }

     OnHeader(header, callback) {
        this.EventListeners[header] = callback
     }

     Send(SocketMessage) {
        this.Websocket.send(SocketMessage.raw)
     }

     register(token) {
        this.Send(new SocketMessage("REGISTER", token))
     }

     ping() {
        this.Send(new SocketMessage("PING", new Date().getTime()))
     }
}

class SocketMessage {
    constructor(header, text) {
        this.Header = header
        this.Text = text

    }

    textJSON() {
       return JSON.parse(this.Text)
    }


    toJSON() {
        return JSON.stringify(this.Text)
    }

    static parseString(data) {
        if (!data.startsWith("::")) return

         let header = ""
         let text = ""
         for (let i = 0; i < data.length; i++) {
            let char = data[i]
            if (char == ":" && data[i+1] == ":") {
                
                for (let c = 0; c < 100; c++) {
                    let bit = data[i+2+c]
                    if (bit !== "#") {
                        header = header + bit
                    } else {
                        text = data.slice(i+2+c+1, data.length)
                        break
                    }
                }
                break
            }
         }

         return {"header": header,"text": text}
    }

    static fromString(string) {
         if (!this.validateString(string)) {
            // Invalid string
           // console.warn("[SocketMessage.fromString] String isn't valid")
            return
         }
         let parsed = SocketMessage.parseString(string)
         let SM = new SocketMessage(parsed.header, parsed.text)
         return SM
    }

    static validateString(string) {
        if (!string.startsWith("::")) {
            return false
        } else {
            return true
        }
    }

    static validateMessage(message) {
        if (message.Header !== undefined || message.Text !== undefined) {
            return true
        } else {
            return false
        }
    }

    get raw () {
        return "::" + this.Header + "#" + this.Text
    }

}