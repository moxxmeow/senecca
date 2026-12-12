const { QuickDB } = require("quick.db");
const memory_storage = new QuickDB({ filePath: "data/memory_storage.sqlite" });
const users = new QuickDB({ filePath: "data/users.sqlite" });

const TIMEOUT_MS = 100000; // 100 seconds
const timers = {}; // userId -> setTimeout()


// ---------------------------------------------
// Load timeouts from DB when server starts
// ---------------------------------------------
async function loadPresenceData() {
    const allPresence = await memory_storage.all("presence_timeouts") || [];

    const now = Date.now();
    
    // The data is in an array, extract the value object
    const presence = allPresence.length > 0 ? allPresence[0].value : {};

    for (let userId in presence) {
        const expireAt = presence[userId];
        //console.log(expireAt)

        // If expired, mark offline immediately
        if (!expireAt || expireAt <= now) {
            await setUserOffline(userId);
            continue;
        }

        // Not expired → restore timeout
        const remaining = expireAt - now;

        heartbeat(userId)

        timers[userId] = setTimeout(() => {
            setUserOffline(userId);
        }, remaining);

        console.log("loaded " + userId + "'s lost presence data")
    }
}


// ---------------------------------------------
// Called when we receive a heartbeat from client
// ---------------------------------------------
async function heartbeat(userId) {
    const now = Date.now();
    const expireAt = now + TIMEOUT_MS;

    try {
        // Update field INSIDE the user object
        const user = await users.get(`users.${userId}`);
        if (user) {
            user.online = true;
            user.last_online = now;

            await users.set("users." + userId, user)
            //db.set(`users.${userId}`, user);
        }

        // Save timeout expiration for crash recovery
        memory_storage.set(`presence_timeouts.${userId}`, expireAt);

        // Refresh timeout
        if (timers[userId]) clearTimeout(timers[userId]);

        timers[userId] = setTimeout(() => {
            setUserOffline(userId);
        }, TIMEOUT_MS);

        //console.log("marked user as online")
    } catch (error) {
        console.error(`Error in heartbeat for user ${userId}:`, error);
    }
}


// ---------------------------------------------
// Mark user offline + cleanup timers
// ---------------------------------------------
async function setUserOffline(userId) {
    const now = Date.now();

    try {
        // update user main data
        const user = await users.get(`users.${userId}`);
        if (user) {
            user.online = false;
            user.last_online = now;
            await users.set(`users.${userId}`, user);
        }

        if (timers[userId]) {
            clearTimeout(timers[userId]);
            delete timers[userId];
        }

        await memory_storage.delete(`presence_timeouts.${userId}`);

        console.log("marked user as offline")
    } catch (error) {
        console.error(`Error marking user ${userId} offline:`, error);
    }
}


module.exports = {
    heartbeat,
    loadPresenceData,
    setUserOffline
};
