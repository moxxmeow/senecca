var typing_disabled = false

document.addEventListener("DOMContentLoaded", async function() {
  var chat_container = document.getElementById("chat-container")
  var chats_container = document.getElementById("chats-container")
  var chat_template = document.getElementById("chat-item-template")
  var chat_name = document.getElementById("chat-name")
  var chat_image = document.getElementsByClassName("chat-pfp")[0]
  
  
  var message_template = document.getElementById("message-template")
  var message_area = document.getElementById("messages-area")
  var containerthathasthemessages = message_area.querySelector(".card")
  var send = document.getElementById("send")
  var message_input = document.getElementById("message-input")
  var typing_indicator = document.getElementById("typing-indicator")
  var nomessagestip = message_area.querySelector(".no-messsages-tip")

  var image_input = document.getElementById("image-input")
  var image_add_btn = document.getElementById("image-add-btn")
  var image_preview_container = document.getElementById("image-preview-container")
  var image_preview = document.getElementById("image-preview")
  var image_remove_btn = document.getElementById("image-remove-btn")
  var current_message_attachment = null

  var create_dm = document.getElementById("create-dm")
  var create_dm_form = document.getElementById("create-dm-form")
  var button_dm_create = document.getElementById("button-dm-create")
  var button_dm_cancel = document.getElementById("button-dm-cancel")
  var p_dm_error = document.getElementById("p-dm-error")
  var dm_create_input = document.getElementById("dm-username")

  var contextmenu = document.getElementById("contextmenu")
  var contextmenu_addfriend = document.getElementById("contextmenu-addfriend")
  var contextmenu_copytext = document.getElementById("contextmenu-copytext")
  var contextmenu_delete = document.getElementById("contextmenu-delete")
  var context = undefined

  var profile_preview = this.body.querySelector(".profile-preview")
  var preview_display = profile_preview.querySelector(".preview-display")
  var preview_username = profile_preview.querySelector(".preview-username")
  var preview_banner = profile_preview.querySelector(".preview-banner")
  var preview_pfp = profile_preview.querySelector(".preview-pfp")
  var preview_description = profile_preview.querySelector(".preview-description")
  var preview_friendship_status = profile_preview.querySelector(".preview-friendship-status")
  var svg_add_friend = document.getElementById("svg.add-friend")
  var svg_friendship = document.getElementById("svg.friendship")

  var friends_container = document.getElementById("friends-container")
  var friend_template = document.getElementById("friend-template")
  var friends_card = friends_container.querySelector(".messages-area").querySelector(".card")
  var nofriendstip = friends_container.querySelector(".messages-area").querySelector(".no-messsages-tip")
  var friend_display_friends = document.getElementById("mode_friends")
   var friend_display_requests = document.getElementById("mode_requests")
    var friend_display_pending = document.getElementById("mode_pending")
   var friends_open = document.getElementById("friends-open")

   var navbar = document.body.querySelector(".main-navbar")
   var navbar_userfield = navbar.querySelector(".user")
  
  var cookies = document.cookie.split(/[;] */).reduce(function(result, pairStr) {
      var arr = pairStr.split('=');
      if (arr.length === 2) { result[arr[0]] = arr[1]; }
      return result;
   }, {});

   const _Badger = new Badger({})



   var currentchat
   var chatopen = false
   var current_typing = {}

   var current_friend_tab_mode = "Friends"

   var friends = undefined
   // fetch friends
   HTTPRequest("/friends/friends", {}, "GET", function(data) {
      if (data.result == "success") {
         friends = data.friends
         console.log("Friends", data.friends)
      } else {
         new Popup("Error", "Failed to fetch friends").show()
      }
   })

   var notifications = undefined
   // fetch notifcations
    HTTPRequest("/users/notifications", {}, "GET", function(data) {
      if (data.result == "success") {
         notifications = data.notifications
         _Badger.value = data.notifications.length
      } else {
         new Popup("Error", "Failed to fetch notifications").show()
      }
   })

   function UpdateNotifications() {
      _Badger.value = notifications.length

      if (notifications.length == 0) {
          document.head.querySelector("title").textContent = "senecca"
      } else {
          document.head.querySelector("title").textContent = "(" + notifications.length + ") senecca"
      }
      DisplayDMS(currentchats)
   }

   function SearchForValueInArray(value, array) {
      let found = false;
      let i = 0;
      while (i < array.length) {
         if (array[i] == value) {
            found = true
            break
         }
         i++;
      }
      return found
   }

   function IsFriendsWith(id) {
      let found = false
      let i = 0;
      while (i < friends.length) {
         if (friends[i].id == id) {
            found = true
            break
         }
         i++
      }
      return found
   }

   function NotificationsFromChat(chatid) {
      if (notifications == undefined) return

      let amount = 0
      let i = 0;
      while (i < notifications.length) {
         if (notifications[i].type == "new-message" && notifications[i].chatid == chatid) {
            amount++
         }
         i++
      }
      return amount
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

  async function GetMessages(chatid) {
   let promise = await fetch("/chats/messages", {
      method: "GET",
      headers: {
         "chatid": chatid,
         "token": cookies.token
      },
    })
    let res = await promise.json()
    return res.messages
  }

  function DM_OtherMember(members) {
     let otheruser
     for (let i = 0; i < members.length; i++) {
        let member = members[i]
        if (member.id !== user.id) {
            otheruser = member
        }
     }
     if (otheruser == undefined) {
       otheruser = user
     }
     return otheruser
  }


  var sendmessageconnection
  var emterconnection
  async function DisplayChat(chat) {
      if (previewid !== undefined) {
         previewid = undefined
         profile_preview.style.display = "none"
      }
      if (friends_container.style.visibility == "visible") {
         friends_container.style.visibility = "hidden"
      }
      
      nomessagestip.textContent = "Loading ^^"
      let messages = await GetMessages(chat["chat-id"])


      let otheruser = DM_OtherMember(chat.members)
      chat_name.innerText = otheruser.display

      chat_image.src = "/uploads/pfps/pfp-" + otheruser.id + ".png"

      function open_profile_small() {
         let rect = chat_image.getBoundingClientRect()

          profile_preview.style.left = (rect.left + 55) + "px"
          profile_preview.style.top = rect.top + "px"
         PreviewUserProfile(otheruser.id)
      }

      chat_image.removeEventListener("click", open_profile_small)
      chat_image.addEventListener("click", open_profile_small)

      currentchat = chat
       chatopen = true

      UpdateCurrentChannelMessages(messages)
      
     chat_container.style.display = ""
     if (sendmessageconnection) {
        send.removeEventListener(sendmessageconnection)
     }
     sendmessageconnection = send.addEventListener("click", SendMessage)
  }

  async function UpdateCurrentChannelMessages(messages) {
   console.log("updated")
   // clear previous messages
     containerthathasthemessages.innerHTML = ""

     if (messages.length == undefined || messages.length == 0) {
       nomessagestip.textContent = "No messages yet. Type to start the conversation :3"
       nomessagestip.style.visibility = "visible"
     } else {
       nomessagestip.style.visibility = "hidden"
     }

     for (let i = 0; i < messages.length; i++) {
       let message = messages[i]
       let node = message_template.cloneNode(true)
       node.id = crypto.randomUUID()

       if (message.attachments) {
         node.classList
       }
 
       let author = await GetUser(message.author_id)

       node.querySelector(".message-info").querySelector(".message-content").innerText = message.text
       node.querySelector(".message-info").querySelector(".message-header").querySelector(".message-title").innerText = author.username
       node.querySelector(".message-info").querySelector(".message-header").querySelector(".message-time").innerText = timeAgo(new Date(message.sent_at))
       node.querySelector(".message-icon").src = "/uploads/pfps/pfp-" + message.author_id + ".png"

       // display preview profile on click
       node.querySelector(".message-icon").addEventListener("click", function() {
         if (previewid !== author.id) {
            let rect = node.querySelector(".message-icon").getBoundingClientRect()

            profile_preview.style.left = (rect.left + 45) + "px"
            profile_preview.style.top = rect.top + "px"
            PreviewUserProfile(author.id)
         } else {
            previewid = undefined
            profile_preview.style.display = "none"
         }

       })


       node.dataset.message_object = message

       node.style.display = ""
       message_area.querySelector(".card").appendChild(node)
     }

      // scroll to bottom (delayed because it takes some ms to load and therefore can happen that it only scrolls halfway)
      setTimeout(function() {
         message_area.querySelector(".card").scrollTo(0,message_area.querySelector(".card").scrollHeight)
      },10)
  }

  // open full profile external
  profile_preview.querySelector(".open-external").addEventListener("click", function() {
     window.location.replace("/profile?id=" + previewid)
  })

  // Image button click handler
  image_add_btn.addEventListener("click", function() {
     image_input.click()
  })

  // Image file selection handler
  image_input.addEventListener("change", function(event) {
     if (event.target.files && event.target.files[0]) {
        current_message_attachment = event.target.files[0]
        const reader = new FileReader()
        
        reader.onload = function(e) {
           image_preview.src = e.target.result
           image_preview_container.style.display = "flex"
           
           // Scale sender area with image
           message_area.classList.add("with-image")
           document.querySelector(".sender-area").classList.add("with-image")
        }
        
        reader.readAsDataURL(current_message_attachment)
     }
  })

  // Image remove button handler
  image_remove_btn.addEventListener("click", function() {
     current_message_attachment = null
     image_input.value = ""
     image_preview_container.style.display = "none"
     
     // Reset sender area size
     message_area.classList.remove("with-image")
     document.querySelector(".sender-area").classList.remove("with-image")
  })

  async function POSTSendMessage(chatid, text) {
    let data = {
         method: "POST",
         headers: {
            chatid: chatid,
            text: text,
            token: cookies.token,
         }
      }

      if (current_message_attachment) {
          const formData = new FormData();
          formData.append("image", current_message_attachment)
          

          data.body = formData
          data.headers.has_attachments = true
          console.log("sending message with attachment")
      }


      fetch("/chats/sendmessage", data).then(function(res) {
          if (res.ok) {
            //new Popup("Success", "Updated " + uploadeditor_typefull).show()
          }
       }).catch(function(reason) {
         new Popup("Error", "Error while sending message: " + reason).show()
         console.warn("failed to post " + "message" + ":", reason)
       })
  }

  function SendMessage() {
     if ((message_input.value == undefined || message_input.value == "") && !current_message_attachment) return
     if (chatopen == false || currentchat == undefined) return
     
     POSTSendMessage(currentchat["chat-id"], message_input.value)
     message_input.value = ""
     
     // Clear image after sending
     if (current_message_attachment) {
        current_message_attachment = null
        image_input.value = ""
        image_preview_container.style.display = "none"
        
        // Reset sender area size
        message_area.classList.remove("with-image")
        document.querySelector(".sender-area").classList.remove("with-image")
     }
     
     Websocket.Send(new SocketMessage("STOP_TYPING",currentchat["chat-id"]))
  }
  
  async function DisplayDMS(chats) {
      // clear all old dm elements
      let old = document.querySelector("#chats-container").querySelectorAll(".info")
      for (let d = 0; d < old.length; d++) {
         old[d].remove()
      }

     for (let i = 0; i < chats.length; i++) {


        let chatobject = chats[i]
        let otheruser = DM_OtherMember(chatobject.members)
        if (!chatobject || !otheruser) {
           console.warn("error while trying to display dm")
           return
        }

        let chat_node = chat_template.cloneNode(true)
        chat_node.id = crypto.randomUUID()
        chat_node.childNodes[3].innerText = otheruser.username
        chat_node.querySelector(".info__icon").querySelector(".chat-item-pfp").src = "/uploads/pfps/pfp-" + otheruser.id + ".png"

        let notifs_fromchat = NotificationsFromChat(chatobject["chat-id"])
        if (notifs_fromchat > 0) {
           chat_node.style.backgroundColor = "#ffe7f4ff"
        }

        chat_node.style.display = ""
        chats_container.appendChild(chat_node)

        chat_node.addEventListener("click",async function() {
            DisplayChat(chatobject)
        })
     }
  }

  var previewid = undefined
  async function PreviewUserProfile(id) {
     let targetuser = await GetUser(id)
      if (!targetuser) { warn("PreviewUserProfile failed: user with id " + id + " wasn't found") ; return }
  
      preview_display.textContent = targetuser.display
      preview_username.textContent = "@" + targetuser.username

      if (targetuser.description && targetuser.description !== "") {
         preview_description.textContent = targetuser.description
      } else {
         preview_description.textContent = (targetuser.display ?? targetuser.username) + " has no description"
      }
      
      preview_pfp.src = "uploads/pfps/pfp-" + targetuser.id + ".png"
      preview_banner.src = "uploads/banners/banner-" + targetuser.id + ".png"

      profile_preview.style.display = ""
      previewid = id

      function AddFriend() {
          fetch("/friends/addfriend", {
            method: "POST",
            headers: {
               id: targetuser.id,
            }
          }).then((response) => response.json())
          .then((data) => {
              if (data.result == "success") {
                new Popup("Success", "Sent friend request to " + targetuser.username).show()
              } else {
                new Popup("Error", data["error-message"]).show()
              }
          })
          .catch((reason) => {
            new Popup("Error", "Error:" + reason).show()
          })
      }

      preview_friendship_status.removeEventListener("click", AddFriend)
      if (IsFriendsWith(targetuser.id)) {
           preview_friendship_status.title = "You're friends"
           svg_add_friend.style.display = "none"
           svg_friendship.style.display = ""
      } else {
          preview_friendship_status.addEventListener("click", AddFriend)

          preview_friendship_status.title = "Add Friend"
          svg_add_friend.style.display = ""
          svg_friendship.style.display = "none"
      }

      if (targetuser.id == user.id) {
        svg_add_friend.style.display = "none"
        svg_friendship.style.display = "none"
      }
  }

  function UpdateNavBarUser() {
     if (user == undefined) {
      console.warn("user = undefined")
      return
     }
     
     let navbar = document.body.querySelector(".main-navbar")
     let usercontainer = navbar.querySelector(".user")

     usercontainer.querySelector(".display").textContent = user.display
     usercontainer.querySelector(".pfp").src = "uploads/pfps/pfp-" + user.id + ".png"
  }

  async  function UpdateFriendContainer() {
   let list = {}
   if (current_friend_tab_mode == "Friends") {
      list = user.friends
   } else if (current_friend_tab_mode == "Requests") {
      list = Object.keys(user.friend_requests)//user.friend_requests.keys(user.friend_requests)
   } else if (current_friend_tab_mode == "Pending") {
      list = Object.keys(user.pending_requests)
   }

    friend_display_friends.innerText = "Friends (" + user.friends.length + ")"
   friend_display_requests.innerText = "Requests (" + Object.keys(user.friend_requests).length + ")"
   friend_display_pending.innerText = "Pending (" + Object.keys(user.pending_requests).length + ")"


      chat_container.style.display = "none"
      friends_container.style.display = ""
      friends_card.innerHTML = ""

     if (list.length == undefined || list.length == 0) {
       nofriendstip.textContent = "You have no friends (YET) :("
       nofriendstip.style.visibility = "visible"
     } else {
       nofriendstip.style.visibility = "hidden"
     }

     for (let i = 0; i < list.length; i++) {
       let entry = list[i]
       let node = friend_template.cloneNode(true)
       node.id = crypto.randomUUID()
 
       let target_user = await GetUser(entry)

       node.querySelector(".friend-info").querySelector(".friend-header").querySelector(".friend-title").innerText = target_user.username
       node.querySelector(".friend-icon").src = "/uploads/pfps/pfp-" + target_user.id + ".png"

       if (current_friend_tab_mode == "Requests") {
            node.querySelectorAll(".friend-decision-button").forEach(function(value, index) {
               value.addEventListener("click", function() {
                   if (value.dataset.type == "accept") {
                      console.log("accept")

                      HTTPRequest("/friends/acceptfriend", {
                           targetid: entry
                      }, "POST", function(data) {
                          console.log(data)
                          if (data.result == "success") {
                             new Popup("Success", "Accepted " + target_user.username + "'s friend request").show()
                          } else {
                             new Popup("Error", "An error occured while trying to accept friend request: " + data["error-message"]).show()
                          }
                      })

                   } else if (value.dataset.type == "decline") {
                      console.log("decline")
                   }
               })
           })
       } else {
           node.querySelectorAll(".friend-decision-button").forEach(function(value, index) {
              value.style.display = "none"
           })
       }

       // display preview profile on click
       node.querySelector(".friend-icon").addEventListener("click", function() {
         if (previewid !== target_user.id) {
            let rect = node.querySelector(".friend-icon").getBoundingClientRect()

            profile_preview.style.left = (rect.left + 45) + "px"
            profile_preview.style.top = rect.top + "px"
            PreviewUserProfile(target_user.id)
         } else {
            previewid = undefined
            profile_preview.style.display = "none"
         }

       })


       node.dataset.targetid = entry

       node.style.display = ""
       friends_card.appendChild(node)
     }

      // scroll to bottom (delayed because it takes some ms to load and therefore can happen that it only scrolls halfway)
      //setTimeout(function() {
         //message_area.querySelector(".card").scrollTo(0,message_area.querySelector(".card").scrollHeight)
      //},10)
  }

  friend_display_friends.addEventListener("click", function() {
     current_friend_tab_mode = "Friends"
     UpdateFriendContainer()
  })

  friend_display_requests.addEventListener("click", function() {
     current_friend_tab_mode = "Requests"
     UpdateFriendContainer()
  })

  friend_display_pending.addEventListener("click", function() {
     current_friend_tab_mode = "Pending"
     UpdateFriendContainer()
  })

  friends_open.addEventListener("click", function() {
     if (friends_container.style.visibility == "visible") {
       friends_container.style.visibility = "hidden"
     } else {
      friends_container.style.visibility = "visible"
     }
     UpdateFriendContainer()
  })

  friends_container.querySelector(".nav-bar").querySelector(".close").addEventListener("click", function() {
     friends_container.style.visibility = "hidden"
  })


  var UserCache = {}
  async function GetUser(id) {
      if (UserCache == undefined) UserCache = {}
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

  var user = undefined
   let promise = await fetch("/users/self", {
       method: "GET",
    })
   let res = await promise.json()
   user = res.user
  UpdateNavBarUser()

  var ChatCache = {}
  async function GetChat(id) {
      if (ChatCache[id] == undefined) {
         let promise = await fetch("/chats/get", {
            method: "GET",
            headers: {
               "lookup_chatid": id,
            },
          })
          let res = await promise.json()
          ChatCache[id] = res.chat
          return res.chat
      } else {
         return ChatCache[id]
      }
  }

  function timeAgo (timestamp, locale = 'en'){
   let value;
   const diff = (new Date().getTime() - timestamp.getTime()) / 1000;
   const minutes = Math.floor(diff / 60);
   const hours = Math.floor(minutes / 60);
   const days = Math.floor(hours / 24);
   const months = Math.floor(days / 30);
   const years = Math.floor(months / 12);
   const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
 
   if (years > 0) {
     value = rtf.format(0 - years, "year");
   } else if (months > 0) {
     value = rtf.format(0 - months, "month");
   } else if (days > 0) {
     value = rtf.format(0 - days, "day");
   } else if (hours > 0) {
     value = rtf.format(0 - hours, "hour");
   } else if (minutes > 0) {
     value = rtf.format(0 - minutes, "minute");
   } else {
     value = rtf.format(0 - Math.round(diff), "second");
   }
   return value;
 }

 // Message context menu
 document.addEventListener("contextmenu", function (event) {
   if (event.target == context) {
      event.preventDefault()

      context = undefined
      contextmenu.style.display = "none"
   } else if (context !== event.target && event.target.className.includes("message") && !event.target.className.includes("icon")) {
      event.preventDefault()

      context = event.target

      contextmenu.style.left = (Mouse.x - 1) + "px"
      contextmenu.style.top = (Mouse.y + 1)+ "px"
 
      contextmenu.style.display = ""
   } else {
      event.preventDefault()

      context = undefined
      contextmenu.style.display = "none"
   }
})

 // Contextmenu message: add friend
 contextmenu_addfriend.addEventListener("click", function() {
     new Popup("Error", "This feature sadly isn't implemented yet.").show()
 })

 // Contextmenu message: copy text
 contextmenu_copytext.addEventListener("click", function() {
    let content = context.querySelector(".message-info").querySelector(".message-content")

    content.select()
    content.setSelectionRange(0, 99999); // For mobile devices

     // Copy the text inside the text field
    navigator.clipboard.writeText(content.value);
    
    context = undefined
    contextmenu.style.display = "none"
 })


// Contextmenu message: delete
 contextmenu_delete.addEventListener("click", function() {
    new Popup("Error", "This feature sadly isn't implemented yet.").show()
 })

 navbar_userfield.addEventListener("click", function() {
    location.replace("/profile?edit=true")
 })

  var currentchats = undefined
  HTTPRequest("/chats/getuserchats",{
      "token": cookies.token || undefined
  }, "GET", function(data) {
      if (data.result == "success") {
         currentchats = data.chats
         DisplayDMS(data.chats)
      } else {
         new Popup("Error", "Failed to fetch chats")
      }
  })

   create_dm.addEventListener("click", function() {
      create_dm_form.style.display = ""
   })

   button_dm_cancel.addEventListener("click", function() {
      create_dm_form.style.display = "none"
   })

   // Create DM
   button_dm_create.addEventListener("click", function() {
      if (dm_create_input.value == "") {return}
       p_dm_error.style.display = ""
        p_dm_error.innerText = ""
      
      HTTPRequest("/chats/create",{
         "token": cookies.token || undefined,
         "otheruser": dm_create_input.value
     }, "POST", function(data) {

         if (data["error-message"]) {
            p_dm_error.innerText = data["error-message"]
            p_dm_error.style.display = ""
            return
         }

         create_dm_form.style.display = "none"
         new Popup("Success", "Created chat").show()
     })
   })
  
   // On enter pressed while in dm. Send message
   document.addEventListener("keydown" , function(event) {
       if (event.key == "Enter" && chatopen && currentchat !== undefined) {
         SendMessage()
       }
   })

   let typing_request_cooldown = false

   // On keydown message input box
   message_input.addEventListener("keydown", function(event) {
      if (typing_request_cooldown == true && message_input.value !== "") return
      typing_request_cooldown = true
      Websocket.Send(new SocketMessage("START_TYPING",currentchat["chat-id"]))

      setTimeout(function() {
         typing_request_cooldown = false
      },2000)
   })

   message_input.oninput = (event) => {
      if (message_input.value == "") {
         Websocket.Send(new SocketMessage("STOP_TYPING",currentchat["chat-id"]))
      }
   }

   // Send STOP_TYPING message to server on input focus-out
   message_input.addEventListener("focusout", function() {

      // Only send message if user is typing currently
      if (current_typing[user.id] == true) {
         Websocket.Send(new SocketMessage("STOP_TYPING",currentchat["chat-id"]))
      }
   })

   if (!cookies.token) {
      console.log("Not logged in")
      return
   }

   var Websocket = new WebsocketInterface("ws://localhost:27000/socket")

   Websocket.OnOpen(function() {
      Websocket.register(cookies.token)
   })

    Websocket.OnHeader("MESSAGE", function(message) {
       if (!SocketMessage.validateMessage(message)) return
       console.log("[WEBSOCKET] MESSAGE event recieved:",message)
       
       UpdateCurrentChannelMessages(message.textJSON())
    })

    Websocket.OnHeader("NEWCHAT", function(message) {
       currentchats = message.textJSON()
       DisplayDMS(message.textJSON())
    })

    Websocket.OnHeader("FRIEND_UPDATE", function(message) {
       user = message.textJSON()
       UpdateFriendContainer()
    })

    Websocket.OnHeader("TYPING_UPDATE", async function(message) {
      console.log("Chat typing:", message.textJSON())

      let typing = message.textJSON()
      let length = Object.keys(typing).length

      current_typing = typing

      if (length > 0) {
         let typingstring = ""

         for (key in typing) {
            let typinguser = await GetUser(key)
   
            if (typingstring.length == 0) {
               typingstring = typinguser.username
            } else {
               typingstring = typingstring + " and " + typinguser.username
            }
         }
   
         if (length < 2) {
            typingstring = typingstring + " is typing..."
         } else {
            typingstring = typingstring + " are typing..."
         }
  
         typing_indicator.textContent = typingstring
         typing_indicator.style.visibility = "visible"
      } else {
         typing_indicator.style.visibility = "hidden"
      }

   })

   Websocket.OnHeader("NOTIFICATION_UPDATE", async function(message) {
      console.log("[WEBSOCKET] Recieved notification update:", message.textJSON())
      
      notifications = message.textJSON()
      //console.log(notifications, currentchat)

      //console.log(notifications.length, notifications[notifications.length - 1])
      if (notifications[notifications.length - 1] && notifications[notifications.length - 1].chatid == currentchat["chat-id"]) {
         HTTPRequest("/users/remove_notification", {
            notification_id: notifications[notifications.length- 1].id
         }, "POST", function() {

         })
         return
      }


      UpdateNotifications()
   })

   Websocket.OnClose(function() {
      new Popup("Error", "Lost connection to server").show()
   })

})

function Logout() {
   // Source - https://stackoverflow.com/a
// Posted by Craig Smedley, modified by community. See post 'Timeline' for change history
// Retrieved 2025-12-03, License - CC BY-SA 3.0

document.cookie.split(";").forEach(function(c) { document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/"); });
}