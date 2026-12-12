class User {
    constructor(id, username) {
        this.id = id
        this.username = username
        this.display = undefined
        this.status = ""
        this.description = ""
        this.created_at = undefined
        this.chats = {}
    }

    static fromDictionary(dict) {
        
    }

}