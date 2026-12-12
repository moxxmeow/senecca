setTimeout(function login() {
    var username = document.getElementById("username")
    var password = document.getElementById("password")
    var password2 = document.getElementById("password2")
    var error = document.getElementById("error")
    var submit = document.getElementById("submit")
    
    function do_signup() {
       if (!username.value || !password.value || !password2.value) return
       error.style.display = "none"

       if (password.value !== password2.value) {
          error.style.display = ""
          error.innerText = "Passwords do not match"
          return
       }

       fetch("/new",{
          method: "POST",
           headers: {
              "username": username.value,
              "password": password.value,
           }
       })
       .then(resp => resp.json())
       .then(data => {
          if (data["creation-result"] == "created") {
             window.location.replace('/chat')
          } else {
             error.style.display = ""
             error.innerText = data["error-message"]
          }
       })
    }

    submit.addEventListener("click",do_signup)

  },1)