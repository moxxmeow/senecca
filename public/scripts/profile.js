document.addEventListener("DOMContentLoaded", async function() {


   var UserCache = {}
   async function GetUser(id) {
       if (UserCache[id] == undefined) {
          let promise = await fetch("/users/get", {
             method: "GET",
             headers: {
                "lookup_id": id,
             },
           })
           let res = await promise.json()
           UserCache[id] = res.user
           return res.user
       } else {
          return UserCache[id]
       }
   }

 
   var cookies = document.cookie.split(/[;] */).reduce(function(result, pairStr) {
       var arr = pairStr.split('=');
       if (arr.length === 2) { result[arr[0]] = arr[1]; }
       return result;
    }, {});


    if (cookies.id !== undefined) {
     var user = await GetUser(cookies.id)
    } else {
      console.log("Not logged in")
    }
    //console.log(user)

    var urlParams = new URLSearchParams(window.location.search)

    var lookup = urlParams.get("id")
    if (lookup == cookies.id) lookup = undefined
    if (lookup) {
      lookup = await GetUser(lookup)
    }

    var URL_edit_mode = urlParams.get("edit")
    if (URL_edit_mode == "true") {
      URL_edit_mode = true
      //window.location.replace("profile")
    }

    var profile = document.body.querySelector(".profile")
 
    var edit_banner = document.getElementById("edit-banner")
    var edit_display_name = document.getElementById("edit-display")
    var edit_username = document.getElementById("edit-username")
    var edit_pfp = document.getElementById("edit-pfp")
    var edit_description = document.getElementById("edit-description")
    var edit_toggle_elm = document.getElementById("edit-toggle")

    var upload_editor_container = document.querySelector(".fileupload-container")
    var upload_editor_file = document.getElementById("file")
    var upload_editor_submit = document.getElementById("upload-editor-submit")
    var upload_editor_preview = document.getElementById("upload-preview")
    var upload_editor_text = document.getElementById("upload-mode-text")

    var pfp_container = profile.querySelector(".profile-picture")
    var pfp = document.getElementById("pfp")
    var banner = document.getElementById("banner")
    var description = document.getElementById("description")
    var description_input = document.getElementById("description-input")

    if (lookup) {
      console.log("lookup url, user profile:",lookup)

      SetProfileView(lookup)
    } else {
     if (!cookies.token) return
     var edit_toggle = false
   
     SetProfileView(user)

     edit_toggle_elm.style.visibility = "visible"


     // Toggle edit mode
     edit_toggle_elm.addEventListener("click", function() {
        edit_toggle = !edit_toggle
        ToggleEditButtons()
     })

     // Edit display name
     edit_display_name.addEventListener("click", async function() {
         PopupInput("display name", async function(value) {
            if (!value) return
            console.log(value)
            let status = await HTTPRequest("users/changedisplay", {
               "newdisplay": value
            }, "POST", function(data) {
               if (data["result"] == "success") {
                  profile.querySelector(".display-name").querySelector(".text").textContent = value
                  user.display = value
                  UserCache[user.id]["display"] = value
                  new Popup("Success", "Successfully changed display name").show()
                } else {
                  new Popup("Error", "Something went wrong while trying to change display name: " + data["error-message"]).show()
                }
            })
         })
     })

     // Edit username
     edit_username.addEventListener("click", async function() {
      PopupInput("username", async function(value) {
         if (!value) return
         console.log(value)
         let status = await HTTPRequest("users/changeusername", {
            "newusername": value
         }, "POST", function(data) {
             if (data["result"] == "success") {
               profile.querySelector(".username").querySelector(".text").textContent = "@" + value
               user.username = value
               UserCache[user.id]["username"] = value
               new Popup("Success", "Successfully changed username").show()
             } else {
              new Popup("Error", "Error while changing username: " + data["error-message"]).show()
               console.warn("something went wrong while trying to change username", data)
             }
         })
      })
  })


  var uploadeditor_visible = false
  var uploadeditor_selectedfile
  var uploadeditor_type = "pfp"
  var uploadeditor_typefull = "profile picture"

  function DisplayPreviewImage() {
   const files = upload_editor_file.files[0];
   if (files) {
     const fileReader = new FileReader();
     fileReader.readAsDataURL(files);
     fileReader.addEventListener("load", function () {
        upload_editor_preview.src = this.result
     });    
   }
 }

  // Upload editor open (pfp)
  edit_pfp.addEventListener("click", function() {
     if (uploadeditor_visible) return

     uploadeditor_visible = true
     
     uploadeditor_type  = "pfp"
     uploadeditor_typefull = "profile picture"

     upload_editor_preview.src = "uploads/pfps/pfp-" + cookies.id + ".png"
     upload_editor_preview.className = "pfp-preview"
     upload_editor_text.className = "pfp-text-mode"

     upload_editor_container.style.visibility = "visible"

     upload_editor_file.onchange = function(event) {
        uploadeditor_selectedfile = upload_editor_file.files[0];
        DisplayPreviewImage()
     }
  })

  // Upload editor open (banner)
  edit_banner.addEventListener("click", function() {
     if (uploadeditor_visible) return

     uploadeditor_visible = true
     
     uploadeditor_type  = "banner"
     uploadeditor_typefull = "banner"

     upload_editor_preview.src = "uploads/banners/banner-" + cookies.id + ".png"
     upload_editor_preview.className = "banner-preview"
     upload_editor_text.className = "banner-text-mode"

     upload_editor_container.style.visibility = "visible"

     upload_editor_file.onchange = function(event) {
        uploadeditor_selectedfile = upload_editor_file.files[0];
        DisplayPreviewImage()
     }
  })

  // Upload editor upload button
  upload_editor_submit.addEventListener("click", async function() {
      if (!uploadeditor_selectedfile || !uploadeditor_visible) return

      const formData = new FormData();
      formData.append("image", uploadeditor_selectedfile)

      fetch("/profile/" + uploadeditor_type, {
         method: "POST",
         body: formData,
         headers: {
            upload_type: uploadeditor_type,
            token: cookies.token
         }
       }).then(function(res) {
          if (res.ok) {
            new Popup("Success", "Updated " + uploadeditor_typefull).show()
            if (uploadeditor_type == "pfp") {
              pfp.src = "uploads/pfps/pfp-" + cookies.id + ".png?" + new Date().getTime()
            } else if (uploadeditor_type == "banner") {
              banner.src = "uploads/banners/banner-" + cookies.id + ".png?refresh" + new Date().getTime()
            }
          }
       }).catch(function(reason) {
         new Popup("Error", "Error while uploading " + uploadeditor_typefull + ": " + reason).show()
         console.warn("failed to post " + uploadeditor_typefull + ":", reason)
       })

       uploadeditor_selectedfile = undefined
       uploadeditor_visible = false

       upload_editor_container.style.visibility = "hidden"
  })

  // Upload editor close
  upload_editor_container.querySelector(".close").addEventListener("click", function() {
     uploadeditor_visible = false
     uploadeditor_selectedfile = undefined
     upload_editor_container.style.visibility = "hidden"
   })


     function SaveEditChanges() {
        let editeddescription = description_input.value

        // Only save description if it is not the same as old one
        if (editeddescription !== user.description) {

           fetch("/users/description", {
              method: "POST",
              headers: {
                 "description": editeddescription
              }
           }).then((res) => {
              if (res.ok) {
                description.textContent = editeddescription
                user.description = editeddescription

                new Popup("Success", "Saved changes").show()
              } else {
                new Popup("Error", "Something went wrong when saving changes *sad*").show()
              }
           })
        }
     }


     function ToggleEditButtons() {
        let style
        if (edit_toggle) {
            style = ""
            edit_toggle_elm.innerText = "Save"

             description.style.visibility = "hidden"

             description_input.value = user.description ?? ""
             description_input.style.visibility = "visible"
             description_input.ariaReadOnly = false

        } else {
            style = "none"
            edit_toggle_elm.innerText = "Edit"

            description.style.visibility = "visible"
             description_input.style.visibility = "hidden"
             description_input.ariaReadOnly = true

             SaveEditChanges()
        }

        edit_banner.style.display = style
        edit_display_name.style.display = style
        edit_username.style.display = style
        edit_pfp.style.display = style
        //edit_description.style.display = style

     }

     if (URL_edit_mode == true) {
        edit_toggle = true
        ToggleEditButtons()
     }
  }

    function SetProfileView(User) {
       profile.querySelector(".username").querySelector(".text").textContent = "@" + User.username

       if (User.display && User.display !== "") {
          profile.querySelector(".display-name").querySelector(".text").textContent = User.display
       } else {
          profile.querySelector(".display-name").querySelector(".text").textContent = User.username
       }

       if (User.description && User.description !== "") {
         description.textContent = User.description
      } else {
         description.textContent = (User.display ?? User.username) + " has no description"
      }

       pfp.src = "uploads/pfps/pfp-" + User.id + ".png"
       banner.src = "uploads/banners/banner-" + User.id + ".png"

       document.title = "@" + User.username

       SetUserOnlineStatus(pfp_container, User.id)
    }

    function CapitalizeFirstLetter(val) {
      return String(val).charAt(0).toUpperCase() + String(val).slice(1);
    }

    function PopupInput(field, callback) {
       PopupHide()
       document.body.querySelector(".input-container").querySelector("#ff").querySelector(".user-box").querySelector(".placeholder").textContent = CapitalizeFirstLetter(field)
       document.body.querySelector(".input-container").querySelector(".pfield").textContent = "Edit " + field
       document.body.querySelector(".input-container").style.display = ""

       function confirm_onclick() {
         callback(document.body.querySelector(".input-container").querySelector("#ff").querySelector(".user-box").querySelector("#input-value").value)
         document.body.querySelector(".input-container").querySelector("#ff").querySelector("#input-confirm").removeEventListener("click", confirm_onclick)
         document.body.querySelector(".input-container").querySelector("#ff").querySelector("#input-cancel").removeEventListener("click", cancel_onclick)
         PopupHide()
       }

       function cancel_onclick() {
         PopupHide()
         document.body.querySelector(".input-container").querySelector("#ff").querySelector("#input-confirm").removeEventListener("click", confirm_onclick)
         document.body.querySelector(".input-container").querySelector("#ff").querySelector("#input-cancel").removeEventListener("click", cancel_onclick)
       }

       document.body.querySelector(".input-container").querySelector("#ff").querySelector("#input-confirm").addEventListener("click", confirm_onclick)
       document.body.querySelector(".input-container").querySelector("#ff").querySelector("#input-cancel").addEventListener("click", cancel_onclick)
    }

    function PopupHide() {
       document.body.querySelector(".input-container").style.display = "none"
    }

   
   async function HTTPRequest(URL, Headers, Method, Callback) {
         return fetch(URL, {
           method: Method,
           headers: Headers,
         })
         .then((response) => {
           if (!response.ok) {
              throw new Error("Network response was not ok:" + response);
           }
       
           // If the response is 200 OK, return the response in JSON format.
           return response.json();
         })
         .then((data) => Callback(data)) // You can continue to do something to the response.
         .catch((error) => console.error("Fetch error:", error)); // In case of an error, it will be captured and logged.
   }

   async function SetUserOnlineStatus(element, userid) {
       let target = await GetUser(userid)
       if (!target) return

       let onlineindicator = element.querySelector(".online-indicator")
       //console.log("target:", target.online, target)
       if (target.online == true) {
         onlineindicator.className = "online-indicator online"
       } else {
         onlineindicator.classNamze = "online-indicator offline"
       }
   }
})