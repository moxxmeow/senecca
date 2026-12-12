// Interface for communicating with the whiskr API.
// Dependencies: HTTPRequest.js
// CC: moxx

class API {
    #url = "http://localhost:27000/"
    
    static async GetUser(id) {
        let response = await HTTPRequest.request("users/get", "GET", {
            "lookup_id": id
        })
        return response
    }
}