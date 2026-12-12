class HTTPRequest {
    static requestCallback(callback, url, method, headers) {
        fetch(url, {
            method: method,
            headers: headers
        }).then((data) => callback(data))
    }

    static async request(url, method, headers) {
        let promise = await fetch(url, {
            method: method,
            headers: headers
          })
          let res = await promise.json()
          return res.user
    }

    static async promise(url, method, headers) {
        let promise = await fetch(url, {
            method: method,
            headers: headers
        })
        return promise
    }
}