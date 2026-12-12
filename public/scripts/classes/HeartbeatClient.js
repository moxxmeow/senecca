const HEARTBEAT_INTERVAL = 30000 // 30s

SendHeartbeart()

async function SendHeartbeart() {
    //console.log("a")
    let promise = await fetch("/api/heartbeat", {
      method: "POST",
    })
    let res = await promise.json()
    if (promise.status !== 200 || res.success == false) {
        console.warn("[HEARTBEATCLIENT] Heartbeat failed:", res.message)
    } else {
        //console.log("[HEARTBEATCLIENT] Sent heartbeart successfully")
    }
}

setInterval(SendHeartbeart, HEARTBEAT_INTERVAL)