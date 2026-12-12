const Database = require("better-sqlite3");
const path = require("path");

// Define the database location
const dbPath = "./data/database.sqlite";

// Open the database in the new folder
const db = new Database(dbPath);

db.exec(`
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE,
    password TEXT,
    display TEXT,
    description TEXT DEFAULT '',
    status TEXT DEFAULT '',
    created_at INTEGER
    chats ARRAY
);

CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    chat_id TEXT,
    sender TEXT,
    text TEXT,
    timestamp INTEGER
);

CREATE TABLE IF NOT EXISTS chats (
    id TEXT PRIMARY KEY,
    members TEXT
);
`);

module.exports = db;