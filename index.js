// NAME IDEAS
// Pawpal
// Pawprint(s)
// Whiskr
// Pawsy
// Pawsta


const { QuickDB } = require("quick.db");
var bcrypt = require('bcryptjs');
const express = require("express")
const session = require('express-session');
const cors = require("cors");
const jwt = require("jsonwebtoken")
const path = require('path');
const dotenv = require('dotenv');
const crypto = require('crypto');
const fs = require('node:fs');
const cookieparser = require('cookie-parser');
const WebSocket = require("ws");
const { client } = require("websocket");
const { rateLimit } = require("express-rate-limit")
const multer = require("multer");
const sharp = require("sharp");
const { type } = require("node:os");
const { BADFAMILY } = require("node:dns");
const { unescape } = require("node:querystring");
const localtunnel = require('localtunnel');
const { encrypt, decrypt } = require('./mx_8_nodejs/mx_8.js')


dotenv.config()

const Presence = require("./server/PresenceManager");
Presence.loadPresenceData();

const use_tunnel = false

const cryptPassword = (plaintextPassword) => {
   const salt = bcrypt.genSaltSync(10);
   return bcrypt.hashSync(plaintextPassword, salt);
}

const comparePassword = (plaintextPassword, hashword) => {
   return bcrypt.compareSync(plaintextPassword, hashword);
}

const Tokens = {
  generate: (username,id) => {
     return jwt.sign({username: username, id: id}, process.env.TOKEN_SECRET, { expiresIn: '100h' });
  },

  verify: (token) => {
     let result
     try {
       result = jwt.verify(token, "sjrtt578u578tugr4t4t874t874")
     } 

     catch(err) {
       //console.log(err,token)
     }
     return result
  }

}

function OnStartup() {
   //const encrypted = encrypt("mykey", "hello worldhello worldhello worldhello worldhello worldhello worldhello worldhello worldhello worldhello worldhello worldhello worldhello worldhello worldhello worldhello worldhello worldhello worldhello worldhello worldhello worldhello worldhello worldhello worldhello worldhello worldhello worldhello world");
   //const decrypted = decrypt("mykey", encrypted);
   //console.log(encrypted,decrypted)
}
OnStartup()

const users = new QuickDB({ filePath: "data/users.sqlite" });
const chats = new QuickDB({ filePath: "data/chats.sqlite" });
const usermeta = new QuickDB({ filePath: "data/usermeta.sqlite" });
const globals = new QuickDB({ filePath: "data/globals.sqlite" });

const app = express();

app.use(session({
	secret: 'sjrtt578u578tugr4t4t874t874',
	resave: true,
	saveUninitialized: true
}));

const limiter = rateLimit({
	windowMs: 1 * 60 * 1000,
	limit: 10000, // Limit each IP to 100 requests per `window` (here, per 15 minutes).
	standardHeaders: 'draft-8', // draft-6: `RateLimit-*` headers; draft-7 & draft-8: combined `RateLimit` header
	legacyHeaders: false, // Disable the `X-RateLimit-*` headers.
	// store: ... , // Redis, Memcached, etc. See below.
})

 const MulterFileFilter = (req, file, cb) => {
   const filetypes = /\.(png|jpg|jpeg|webp)$/i
   const extname = filetypes.test(path.extname(file.originalname).toLowerCase())
 
   if (extname) {
     return cb(null, true);
   } else {
     cb('Error: only .png .jpg .jpeg and .webp are supported');
   }
 };
 
 const multer_storage = multer.diskStorage({
    destination: function(req, file, cb) {
       if (req.path == "/chats/sendmessage") {
           if (!req.headers.chatid) return

           cb(null, 'uploads/temp')
       } else {
         if (req.headers.upload_type == "pfp" || req.headers.upload_type == "banner") {
            cb(null, 'uploads/temp/');
         } else {
            console.log("reject")
            return
         }
       }
    },

    filename: function(req, file, cb) {
      if (req.path == "/chats/sendmessage") {
          let Session = Tokens.verify(req.cookies.token)
          if (Session == false || !req.headers.chatid) return

          cb(null, "TEMP_ATTACHMENT_" + file.originalname + "-" + Session.id + "-" + req.headers.chatid + path.extname(file.originalname));
      } else {
          if (!req.headers.token) return
          let Session = Tokens.verify(req.headers.token)
          if (Session == false) return

          cb(null, "TEMP_" + req.headers.upload_type + "-" + Session.id + path.extname(file.originalname));
      }
    }
  });

const upload = multer({ 
   dest: "uploads/temp/", 
   limits: { fileSize: 25000000 },
   fileFilter: MulterFileFilter,
   storage: multer_storage
 });


app.use(cookieparser());
app.use(limiter)
app.use(express.urlencoded({ extended: true }));

app.use(express.static(__dirname + '/public'));
app.use(express.static(__dirname + '/pages'));
app.use('/uploads', express.static(__dirname + '/uploads'));
app.use('/assets', express.static(__dirname + '/assets'));

//app.use(express.static(path.join(__dirname, '/uploads/pfps'),{extensions:['png','jpg','jpeg']}));


//app.use(express.static(path.join(__dirname, 'static')));


const corsOptions ={
   origin:'*', 
   credentials:true,            //access-control-allow-credentials:true
   optionSuccessStatus:200,
}
app.use(cors(corsOptions)) // Use this after the variable declaration

app.use((req, res, next) => {
  const start = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - start;
    //console.log(`${req.method} ${req.url} - ${duration}ms`);

    // Alert on slow responses
    if (duration > 5000) {
      console.warn(`Slow response: ${req.url} took ${duration}ms`);
    }
  });

  next();
});

const compression = require('compression');
app.use(compression());

const port = process.env.PORT || 27000;
var server = app.listen(port, () => {
  console.log(`API backend runnning on ${port}`);
});

const wsServer = new WebSocket.Server({
   noServer: true
})    

app.set('trust proxy', 'loopback'); // if only localhost / tunnels

if (use_tunnel) {

const tunnel = localtunnel(port, { subdomain: 'senecca'}, (err, tunnel) => {
    console.log("tunnel open at", tunnel.url)
});

}

//users.get("users.0734e5416c0fa060d003bd89d827e454").then((a) => console.log(a))

async function Authenticate(username, password) {
    if (await DoesUsernameExist(username)) {
        // If user with username exists in database

        let user = await UserFromUsername(username)
        if (!user) {console.warn("user with username doesn't exist: " + username); return {"login": false,  "error-message": "User does not exist." }}

        // Check if password parameter matches the encrypted password
        if (await comparePassword(password,user.password) == true) {
           // Return a token
           return {
               "login": true,
               "token": Tokens.generate(user.username, user.id),
           }
        } else {
           return {
            "login": false,
            "error-message": "Invalid username or password",
           }
        }
    } else {
        return {
            "login": false,
            "error-message": "User does not exist."
        }
    }
}

function VerifyToken(token) {
   let jwtdata = Tokens.verify(token)
   if (jwtdata !== undefined) {
      return jwtdata
   } else {
      return false
   }
}

async function DoesUsernameExist(username) {
   let exists = await users.get("usernames." + username)
   if (exists) {
      return exists
   } else {
      return
   }
}

async function GetUser(id) {
   let user = await users.get("users." + id)
   if (!user) {return}

   return user
}

async function GetChat(id) {
   let chat = await chats.get("chats." + id)
   if (!chat) return

   let memberlist = await GetMemberListDeep(chat)
   chat.members = memberlist
   return chat
}

async function UserFromUsername(username) {
   let userid = await DoesUsernameExist(username)
   if (!userid) {console.warn("no user with username: " + username); return}

   let user = await users.get("users." + userid)
   if (!user) {console.warn("no user with userid: " + userid); return}
   return user
}


async function AddNotification(userid, type, chatid) {
   let _notification = {
      type: type,
      id: crypto.randomBytes(10).toString('hex')
   }
   if (type == "new-message") {
      _notification.chatid = chatid
   }


   let operation = await usermeta.push("meta." + userid + ".notifications", _notification)
   if (operation) {
     return operation[userid].notifications
   } else {
      console.warn("couldn't add notification:", userid, _notification)
      return -1
   }
}

async function RemoveNotification(userid, notification_id) {
   let notifications = await usermeta.get("meta." + userid + ".notifications")

   let i = 0
   while (i < notifications.length) {
      if (notifications[i].type == "new-message" && notifications[i].id == notification_id) {
         notifications.splice(i, 1)
         return await usermeta.set("meta."+ userid + ".notifications", notifications)
      }
      i++
   }
   
   console.warn("[RemoveNotification] Notification", notification_id, "for user", userid, "not found")
}

function ArrayRemoveIndex(array, index) {
  if (index > -1) {
    array = array.splice(index, 1);
  }
  
  return array;
}

const SearchForValueInArray = (value, array) => {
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

const SearchForValueInArray_ReturnIndex = (value, array) => {
   let i = 0;
   while (i < array.length) {
      if (array[i] == value) {
         return i
      }
      i++;
   }
}

const SearchForValueInArray_ReturnIndicies = (value, array) => {
   let i = 0;
   while (i < array.length) {
      if (array[i] == value) {
         return i
      }
      i++;
   }
}


function SafeCircularStructure() {
      const visited = new WeakSet();
      return (key, value) => {
        if (typeof value === "object" && value !== null) {
          if (visited.has(value)) {
            return;
          }
          visited.add(value);
        }
        return value;
      };
}

async function GetMemberListDeep(chat) {
   let memberlist = []
   for (let i = 0; i < chat.members.length; i++) {
      let user = await GetUser(chat.members[i])
      if (user) {
         delete user.password
         delete user.chats
         delete user.friend_requests
         delete user.pending_requests
         memberlist.push(user)
      }
   }
   return memberlist
}

async function GetChatsDeep(user) {
   let chatcopies_deep = []

   for (let i = 0; i < user.chats.length; i++) {
      let chat = user.chats[i]
      chat = await GetChat(chat)
      if (chat) chatcopies_deep.push(chat)
   }

   return chatcopies_deep
}


function ServeFile(path, res, content_type) {
   res.setHeader("Content-Type", content_type);
   fs.readFile(path, 'utf8', (err, data) => {
     if (err) {
        console.error(err);
        res.status(500)
        return;
      }
      res.end(data);
    });
}






app.post('/auth', async function(req, res) {
    if (!req.headers.username && req.headers.password) {
      res.status(400)
      return
    }

    let Login = await Authenticate(req.headers.username, req.headers.password)

    if (Login.login == true) {
      let user = await UserFromUsername(req.headers.username)


       res.cookie("token", Login["token"])
       res.cookie("username", user.username)
       res.cookie("id", user.id)

       res.json({
         "login-result": "sucessful",
         "id": user.id,
         "token": Login["token"],
         "username": user.username
      })
      return
    } else {
       res.status(404)
       res.json({
         "login-result": "denied",
         "error-message": Login["error-message"],
         "username": req.headers.username
      })
    }
});


// special startup run code
async function extracode() {
   var runextracode = false
   if (runextracode) {
        await usermeta.set("meta.8c858ab88bbd199a6a94ced1020f243f", {
            "notifications": [],
        })

         await usermeta.set("meta.d4cb0ff55f095f2d5097a127b93526dd", {
            "notifications": [],
         })

         await usermeta.set("meta.6a2df36db4ec677dfc083f766fc21203", {
            "notifications": [],
         })
}
}

extracode()






// USER API ///////////////////////////////////////////////////////////////////////////////

app.post('/new', async function(req,res) {
   if (!req.headers.username || !req.headers.password) {
      res.status(400)
      res.end()
      return
   }

   let taken = await DoesUsernameExist(req.headers.username)

   if (taken == undefined) {
      let id = crypto.randomBytes(16).toString('hex')
      let encryptedpassword = cryptPassword(req.headers.password)
      let token = Tokens.generate(req.headers.username, id)

      let userobject =  {
         "username": req.headers.username,
         "display": req.headers.username,
         "description": "",
         "status": "",

         "online": false,
         "last_online": null,

         "friends": [],
         "friend_requests": {},
         "pending_requests": {},
         "chats": [],

         "created_at": new Date().getTime(),
         "id": id,
         "password": encryptedpassword,
       }

      await users.set("users." + id, userobject)
      await users.set("usernames." + req.headers.username, id)

      await usermeta.set("meta." + id, {
          "notifications": [],
      })

      // set default pfp
      //await sharp("./assets/misc/default_pfp.png").toFile("/uploads/pfps/pfp-" + id, function(error) {
         //console.warn("an error occured while trying to set default pfp for user " + id + error)
      //})

       // set default banner
      //await sharp("./assets/misc/default_banner.png").toFile("/uploads/banners/banner-" + id, function(error) {
        // console.warn("an error occured while trying to set default banner for user " + id + error)
      //})


      res.status(201)

      res.cookie("token",token)
      res.cookie("username", req.headers.username)
      res.cookie("id", id)
      res.cookie("display", req.headers.username)

      res.json({
         "creation-result": "created",
         "token": token,
         "user": userobject
      })
      console.log("created account")
   } else {
      res.status(400)
      res.json({
         "creation-result": "denied",
         "error-message": "Username taken."
      })
      console.log("username taken")
   }
   res.end()
})

app.post("/api/heartbeat",async function(req, res) {
    if (!req.cookies.token) {
       res.status(400);
       res.json({
         success: false,
         message: "Missing token"
       })
       res.end()
       return
    }

    let Session = VerifyToken(req.cookies.token)
    if (Session == false) {
      res.status(400)
      res.json({
         success: false,
         message: "Invalid token"
       })
      res.end()
      return
    }  

    Presence.heartbeat(Session.id)

    res.status(200)
    res.json({"success": true})
})


app.get("/users/get", async function(req, res) {
   if (!req.headers.lookup_id) { res.status(400); return}

    //let before = new Date().getTime()
    let requesteduser = await GetUser(req.headers.lookup_id)
    //console.log("get individual user db query took:", new Date().getTime() - before,"ms")
    if (requesteduser) {
     delete requesteduser.password
     delete requesteduser.pending_requests 
     delete requesteduser.friend_requests
       res.status(200)
       res.json({
         "request-status": "completed",
         "user": requesteduser,
         "looked-up-id": req.headers.lookup_id
       })
    } else {
      res.status(400)
      res.json({
        "request-status": "failed",
        "error-message": "User doesn't exist.",
        "looked-up-id": req.headers.lookup_id,
      })
    }
})

app.get("/users/self", async function(req, res) {
   if (!req.cookies.token) { res.status(400); return}
   let Session = VerifyToken(req.cookies.token)
   if (Session == false) {
      res.status(400)
      res.end()
      return
   }

   let self = await GetUser(Session.id)
   delete self.password

    res.status(200)
    res.json({
      "result": "success",
      "user": self,
    })
})


app.post("/friends/addfriend", async function(req, res) {
   if (!req.cookies.token || !req.headers.id) { res.status(400); return}
   let Session = VerifyToken(req.cookies.token)
   if (Session == false) {
      res.status(400)
      res.end()
      return
   }

   let user = await GetUser(Session.id)
   let friend = await GetUser(req.headers.id)
   if (!user || !friend) {
      res.status(400)
      res.json({
         "result": "failed",
         "error-message": "User doesn't exist."
      })
      return
   }

   if (user.id == friend.id) {
      res.status(400)
      res.json({
         "result": "failed",
         "error-message": "Can't send a friend request to yourself silly :3"
      })
      return
   }

   if (user.friends[req.headers.id] == undefined && friend.friend_requests[Session.id] == undefined) {
      // send friend request
      await users.set("users." + friend.id + ".friend_requests." + Session.id, true)
      await users.set("users." + user.id + ".pending_requests." + friend.id, true)

      res.status(200)
      res.json({
         "result": "success",
         "target": req.headers.id,
         "user": Session.id,
      })
      res.end()
   } else {
      // User is already friends with this user
      res.status(400)
      res.json({
         "result": "failed",
         "error-message": "User is already your friend or your request is already pending."
      })
      return
   }
})

app.get("/friends/getfriendrequests", async function(req, res) {
   if (!req.cookies.token) { res.status(400); return}
    let Session = VerifyToken(req.cookies.token)
    if (Session == false) {
       res.status(400)
       res.end()
       return
   }

   let friendrequests = await users.get("users." + Session.id + ".friend_requests")
   
   res.status(200)
   res.json({
      "result": "success",
      "friend_requests": friendrequests
   })
})

app.get("/friends/getpending", async function(req, res) {
   if (!req.cookies.token) { res.status(400); return}
    let Session = VerifyToken(req.cookies.token)
    if (Session == false) {
       res.status(400)
       res.end()
       return
   }

   let pendingrequests = await users.get("users." + Session.id + ".pending_requests")
   
   res.status(200)
   res.json({
      "result": "success",
      "pending_requests": pendingrequests
   })
})

app.post("/friends/acceptfriend", async function(req, res) {
    if (!req.cookies.token || !req.headers.targetid) { res.status(400); res.end(); return}
    let Session = VerifyToken(req.cookies.token)
    if (Session == false) {
       res.status(400)
       res.end()
       return
   }

   if (req.headers.targetid == Session.id) {
      res.status(400)
      res.json({
         "result": "failed",
         "error-message": "You cannot accept your own friend request."
      })
      return
   }

   let target = await GetUser(req.headers.targetid)
   let user = await GetUser(Session.id)
   if (target == undefined) {
      res.status(400)
      res.json({
         "result": "failed",
         "error-message": "User doesn't exist."
      })
      return
   }



   //console.log(user.friend_requests, Session.id, user)
   if (!user.friend_requests.hasOwnProperty(target.id)) {
      res.status(400)
      res.json({
         "result": "failed",
         "error-message": "Friend request not found."
      })
      return
   }

   // User
   await users.delete("users." + Session.id + ".friend_requests." + req.headers.targetid)
   await users.push("users." + Session.id + ".friends", req.headers.targetid)

   if (!user.pending_requests.hasOwnProperty(target.id)) {
      await users.delete("users." + Session.id + ".pending_requests." + req.headers.targetid)
   }

   // Target
   await users.push("users." + target.id + ".friends", Session.id)
   await users.delete("users." + target.id + ".pending_requests." + Session.id)

   let upd_user = await users.get("users." + Session.id)
   delete upd_user.password

    let upd_target = await users.get("users." + target.id)
   delete upd_target.password


   WEBSOCKET_UserSendMessage(user.id, "::FRIEND_UPDATE#" + JSON.stringify(upd_user))
   WEBSOCKET_UserSendMessage(target.id, "::FRIEND_UPDATE#" + JSON.stringify(upd_target))
   res.status(200)
   res.json({
      "result": "success",
      "friend": await GetUser(target.id)
   })
})

app.post("/friends/declinefriend", async function(req, res) {
    if (!req.cookies.token || !req.headers.targetid) { res.status(400); return}
    let Session = VerifyToken(req.cookies.token)
    if (Session == false) {
       res.status(400)
       res.end()
       return
   }

   if (req.headers.targetid == Session.id) {
      res.status(400)
      res.json({
         "result": "failed",
         "error-message": "You cannot decline your own friend request."
      })
      return
   }

   let target = await GetUser(req.headers.targetid)
   let user = await GetUser(Session.id)
   if (target == undefined) {
      res.status(400)
      res.json({
         "result": "failed",
         "error-message": "User doesn't exist."
      })
      return
   }

   //console.log(user.friend_requests, Session.id, user)
   if (!user.friend_requests.hasOwnProperty(target.id)) {
      res.status(400)
      res.json({
         "result": "failed",
         "error-message": "Friend request not found."
      })
      return
   }

   // User
   await users.delete("users." + Session.id + ".friend_requests." + req.headers.targetid)
   await users.push("users." + Session.id + ".friends", req.headers.targetid)

   // Target
   await users.push("users." + target.id + ".friends", Session.id)
   await users.delete("users." + target.id + ".pending_requests." + Session.id)

   res.status(200)
   res.json({
      "result": "success",
      "friend": await GetUser(target.id)
   })
})


app.get("/friends/friends", async function(req, res) {
   if (!req.cookies.token) { res.status(400); return}
   let Session = VerifyToken(req.cookies.token)
   if (Session == false) {
      res.status(400)
      res.end()
      return
   }

   let user = await GetUser(Session.id)
   if (!user) {
      res.status(400)
      res.json({
         "result": "failed",
         "error-message": "User doesn't exist."
      })
      return
   }

   //console.log(user)

   let friends = []
   for (let i = 0; i < user.friends.length; i++) {
      let friend = await GetUser(user.friends[i])
      if (friend) {
         delete friend.password
         delete friend.pending_requests
         delete friend.friend_requests
         friends.push(friend)
      }
   }

   res.status(200)
   res.json({
      "result": "success",
      "friends": friends
   })
})


app.post("/users/changedisplay", async function(req, res) {
   if (!req.cookies.token || !req.headers.newdisplay) { res.status(400); return}
   let Session = VerifyToken(req.cookies.token)
   if (Session == false) {
      res.status(400)
      res.end()
      return
    }

    if (req.headers.newdisplay == "" || req.headers.newdisplay.length <= 2) {
      res.status(400)
      res.json({
         "result": "failed",
         "error-message": "Display name has to be 3 characters or over"
      })
      return
    }

    await users.set("users." + Session.id + ".display", req.headers.newdisplay)
    res.cookie("display", req.headers.newdisplay)

    res.status(200)
    res.json({
      "result": "success",
      "display": req.headers.newdisplay
    })
})


app.post("/users/changeusername", async function(req, res) {
   if (!req.cookies.token || !req.headers.newusername) { res.status(400); return}
   let Session = VerifyToken(req.cookies.token)
   if (Session == false) {
      res.status(400)
      res.end()
      return
    }

    if (req.headers.newusername == "" || req.headers.newusername.length <= 2) {
      res.status(400)
      res.json({
         "result": "failed",
         "error-message": "Username has to be 3 characters or over"
      })
      return
    }

    // change username in actual user object
    await users.set("users." + Session.id + ".username", req.headers.newusername)

    // clear old username reference and create new one
    await users.delete("usernames." + Session.username)
    await users.set("usernames." + req.headers.newusername, Session.id)
    
    // Generate new token because old token contains the old username still
    let newtoken = Tokens.generate(req.headers.newusername, Session.id)
    res.cookie("token", newtoken)
    res.cookie("username", req.headers.newusername)

    res.status(200)
    res.json({
      "result": "success",
      "username": req.headers.newusername,
      "token": newtoken
    })
    console.log("changed username")
})


app.post("/users/status", async function(req, res) {
   if (!req.cookies.token) { res.status(400); return}
   let Session = VerifyToken(req.cookies.token)
   if (Session == false) {
      res.status(400)
      res.end()
      return
    }

    if (req.headers.status == undefined) req.headers.status = ""

    if (req.headers.status.length > 30) {
      res.status(400)
      res.end()
      return
    }

    await users.set("users." + Session.id + ".status", req.headers.status)

    res.status(200)
    res.json({
      "result": "success",
      "status": req.headers.status,
    })
})

app.post("/users/description", async function(req, res) {
   if (!req.cookies.token) { res.status(400); return}
   let Session = VerifyToken(req.cookies.token)
   if (Session == false) {
      res.status(400)
      res.end()
      return
    }

    if (req.headers.description == undefined) req.headers.description = ""

    if (req.headers.description.length > 30) {
      res.status(400)
      res.end()
      return
    }

    await users.set("users." + Session.id + ".description", req.headers.description)

    res.status(200)
    res.json({
      "result": "success",
      "description": req.headers.description,
    })
})


app.get("/users/notifications", async function(req, res) {
   if (!req.cookies.token) { res.status(400); return}
   let Session = VerifyToken(req.cookies.token)
   if (Session == false) {
      res.status(400)
      res.end()
      return
    }

    let notifications = await usermeta.get("meta." + Session.id)

    res.status(200)
    res.json({
      "result": "success",
      "notifications": notifications.notifications
    })
})

app.post("/users/remove_notification", async function(req, res) {
   if (!req.cookies.token || !req.headers.notification_id) { res.status(400); return}
   let Session = VerifyToken(req.cookies.token)
   if (Session == false) {
      res.status(400)
      res.end()
      return
   }

   let result = await RemoveNotification(Session.id, req.headers.notification_id)
   if (result == undefined) {
      res.status(400)
      res.json({
         "result": "failed",
         "error-message": "Notification not found"
      })
      return
   }

   let notifications = await usermeta.get("meta." + Session.id + ".notifications")

   WEBSOCKET_UserSendMessage(Session.id, "::NOTIFICATION_UPDATE#" + JSON.stringify(notifications))

   res.status(200)
   res.json({
      "result": "success",
      "notifications": notifications
   })
})


app.get('/users/usernametaken', async function(req, res) {
   if (!req.headers.username) {res.status(400); res.json({"error-message": "Missing username header 3:"}); return}

   let exists = await DoesUsernameExist(req.headers.username)

   if (exists) {
      res.status(200)
      res.json({
         "exits": true,
         "username": req.headers.username
      })
   } else {
      res.status(400)
      res.json({
         "exits": false,
         "username": req.headers.username
      })
   }
})









// CHATS API /////////////////////////////////////////////////////////////////////////////////

app.post('/chats/create', async function(req,res) {
   if (!req.cookies.token || !req.headers.otheruser) { res.status(400); return}
   let Session = VerifyToken(req.headers.token)
   if (Session == false) {
      // Invalid token, redirect to some page where you dont have to bee logged in?
      return
   }
   
   let userobject = await GetUser(Session.id)
   let otheruserobject = await UserFromUsername(req.headers.otheruser)
   if (!userobject || !otheruserobject) { res.status(400); res.json({"error-message": "Invalid user(s)"}); return}

   let chatobject = {
      "chat-id": "chat_" + crypto.randomBytes(16).toString('hex'),
      "members": [
            userobject.id,
            otheruserobject.id,
      ],
   }
   await chats.set("chats." + chatobject["chat-id"], chatobject)

   // Update user objects with chats
   await users.push("users." + userobject.id + ".chats", chatobject["chat-id"])
   await users.push("users." + otheruserobject.id+ ".chats", chatobject["chat-id"])

   let userupd = await GetChatsDeep(await GetUser(userobject.id))
   let otheruserupd  = await GetChatsDeep(await GetUser(otheruserobject.id))


   res.status(201)
   res.json({
      "creation-result": "created",
      "chat": await chats.get("chats." + chatobject["chat-id"])
   })

   WEBSOCKET_UserSendMessage(userobject.id, "::NEWCHAT#" + JSON.stringify(userupd))
   WEBSOCKET_UserSendMessage(otheruserobject.id, "::NEWCHAT#" + JSON.stringify(otheruserupd))
})

app.get('/chats/getuserchats', async function(req,res) {
   if (!req.cookies.token) { res.status(400); return}
   let Session = VerifyToken(req.headers.token)
   if (Session == false) {
      res.status(400)
      res.end()
      return
   }
   
   let userobject = await GetUser(Session.id)
   if (!userobject) {res.status(400); res.json({"error-message": "User doesn't exist"}); return}

   let chatcopies_deep = []

   for (let i = 0; i < userobject.chats.length; i++) {
      let chat = userobject.chats[i]
      //let before = new Date().getTime()
      chat = await GetChat(chat)
      //console.log("get full chat db query took:", new Date().getTime() - before,"ms")
      if (chat) chatcopies_deep.push(chat)
   }

   res.status(200)
   res.json({
      "result": "success",
      "chats": chatcopies_deep
   })
   res.end()
})

const createDirIfNotExists = dir =>
  !fs.existsSync(dir) ? fs.mkdirSync(dir) : undefined;

app.post('/chats/sendmessage', upload.single("image"), async function(req,res) {
   if (!req.cookies.token || !req.headers.chatid || !req.headers.text) { res.status(400); return}
   let Session = VerifyToken(req.cookies.token)
   if (Session == false) {
      res.status(400)
      res.json({
         "error-message": "Not logged in"
      })
      return
   }

   let userobject = await GetUser(Session.id)
   if (!userobject) {res.status(400); res.json({"error-message": "User doesn't exist"}); return}

   if (SearchForValueInArray(req.headers.chatid, userobject.chats) == false) {
      // User is not apart of chat so theey should not be able to send a message.
      res.status(403)
      res.json({
         "error-message": "You are not able to send a message to a chat you are not apart of."
      })
      return
   }

   let chat = await chats.get("chats." + req.headers.chatid)
   if (!chat) {res.status(400); res.json({"error-message": "Chat doesn't exist"}); return}

   var hasAttachment = false

    if (req.file) {
      //console.log(req.file)
      try {
        var fileLocation = req.file.path
        var outputPath = "uploads/attachments/" + req.headers.chatid + "/" + req.file.originalname

        createDirIfNotExists("uploads/attachments/" + req.headers.chatid)

        //console.log("uploading attachment, output path:", outputPath)
        
        if (fs.existsSync(outputPath)) {
          outputPath = "uploads/attachments/" + req.headers.chatid + "/" + crypto.randomBytes(10).toString('hex') + path.extname(req.file.filename)
        }

        await sharp(req.file.path)
          //.toFormat("png")
          //.resize({ width: 512, height: 512, fit: "cover" })
          .toFile(outputPath);
        fs.unlinkSync(fileLocation);
      } catch (err) {
        try {
          fs.unlinkSync(fileLocation);
        } catch {}

        console.warn(err)

        res.status(500)
        res.json({
           "success": false,
           "message": "Attachment upload failed: " + err,
        })

        return
      }
      console.log("successfully uploaded attachment")
      hasAttachment = true
    }

   let memberlist = await GetMemberListDeep(chat)
   //console.log("mbmlist:", memberlist)
   for (let i = 0; i < memberlist.length; i++) {
        // give notification to ALL chat members for debug purposes.
        let notifs = await AddNotification(memberlist[i].id, "new-message", req.headers.chatid)
        WEBSOCKET_UserSendMessage(memberlist[i].id, "::NOTIFICATION_UPDATE#" + JSON.stringify(notifs))
        if (memberlist[i].id !== userobject.id) {
            // AddNotification
        }
   }

   let message = {
      "text": req.headers.text,
      "sent_at": new Date().getTime(),
      "author_id": userobject.id,
   }

   if (hasAttachment) {
      message.attachments = {outputPath}
   }


   // update messages
   await chats.push("messages." + req.headers.chatid, message)

   // get messages
   let updatedmessages = await chats.get("messages." + req.headers.chatid)
   
   res.status(200)
   res.json({
      "message": message,
      "messages": updatedmessages
   })
   //console.log(message)

   //console.log(await GetMemberListDeep(chat))
   //console.log("chat:", chat)
   let memberIds = chat.members  // Use member IDs directly instead of deep objects
   for (let memberid in memberIds) {
      WEBSOCKET_UserSendMessage(memberid, "::MESSAGE#" + JSON.stringify(updatedmessages))
   }
   //WEBSOCKET_SendMessageToUsers(memberIds, "::MESSAGE#" + JSON.stringify(updatedmessages))
})

app.get('/chats/get', async function(req,res) {
   if (!req.cookies.token || !req.headers.lookup_chatid) { res.status(400); return}
   let Session = VerifyToken(req.cookies.token)
   if (Session == false) {
      res.status(400)
      res.end()
      return
   }
   
   let userobject = await GetUser(Session.id)
   if (!userobject) {res.status(400); res.json({"error-message": "User doesn't exist"}); return}

   let chatobject = await GetChat(req.headers.lookup_chatid)
   if (!chatobject) {res.status(400); res.json({"error-message": "Chat doesn't exist"}); return}

   if (SearchForValueInArray( userobject.id, chatobject.members) == false) {
      // User is not apart of chat so theey should not be able to send a message.
      res.status(403)
      res.json({
         "error-message": "You are not able to view a chat you are not apart of."
      })
      return
   }

   res.status(200)
   res.json({
      "request-result": "completed",
      "chat": chatobject
   })
})

app.get('/chats/messages', async function(req,res) {
   if (!req.cookies.token || !req.headers.chatid) { res.status(400); return}
   let Session = VerifyToken(req.cookies.token)
   if (Session == false) {
      res.status(400)
      res.end()
      return
   }
   
   let userobject = await GetUser(Session.id)
   if (!userobject) {res.status(400); res.json({"error-message": "User doesn't exist"}); return}

   let chatobject = await GetChat(req.headers.chatid)
   if (!chatobject) {res.status(400); res.json({"error-message": "Chat doesn't exist"}); return}

   if (SearchForValueInArray(req.headers.chatid, userobject.chats) == false) {
      // User is not apart of chat so theey should not be able to send a message.
      res.status(403)
      res.json({
         "error-message": "You are not able to send a message to a chat you are not apart of."
      })
      return
   }

   let messages = await chats.get("messages." + req.headers.chatid) ?? {}

   
   let user_notifs = await usermeta.get("meta." + Session.id + ".notifications")
   let removedanything = false

   let i = 0
   while (i < user_notifs.length) {
      if (user_notifs[i].type == "new-message" && user_notifs[i].chatid == req.headers.chatid) {
         await RemoveNotification(Session.id, user_notifs[i].id)
         removedanything = true
      }
      i++
   }

   if (removedanything) {
      WEBSOCKET_UserSendMessage(Session.id, "::NOTIFICATION_UPDATE#" +JSON.stringify(await usermeta.get("meta." + Session.id + ".notifications")))
   }
   

   res.status(200)
   res.json({
      "request-result": "completed",
      "messages": messages
   })
})




// UPLOAD //////////////////////////////////////////////////////////////////////////////////



app.post("/profile/pfp", upload.single("image"), async (req, res) => {
    if (!req.headers.token || !req.headers.upload_type) return
    
    let Session = Tokens.verify(req.headers.token)
    if (Session == false) return

     const fileLocation = 'uploads/temp/TEMP_' + req.headers.upload_type + "-" + Session.id + path.extname(req.file.originalname)
   const outputPath = "uploads/" + (req.headers.upload_type + "s") + "/" + req.headers.upload_type + "-" + Session.id + ".png"

    //convert to png and delete temp file
    try {
      await sharp(fileLocation).toFormat("png").resize({width: 512, height: 512, fit: "cover"}).toFile(outputPath);
      fs.unlinkSync(fileLocation);

      res.status(200)
      res.json({
          "result": "success",
          "image-url": outputPath
       });
    } catch(err) {
      try {
         fs.unlinkSync(fileLocation);
      } catch {}

      res.status(400)
      res.json({
         "result": "error",
         "error": err
      });
    }
});

app.post("/profile/banner", upload.single("image"), async (req, res) => {
   if (!req.headers.token || !req.headers.upload_type) return
    
   let Session = Tokens.verify(req.headers.token)
   if (Session == false) return

    const fileLocation = 'uploads/temp/TEMP_' + req.headers.upload_type + "-" + Session.id + path.extname(req.file.originalname)
    const outputPath = "uploads/" + (req.headers.upload_type + "s") + "/" + req.headers.upload_type + "-" + Session.id + ".png"

   //convert to png and delete temp file
   try {
     await sharp(fileLocation).toFormat("png").toFile(outputPath);
     fs.unlinkSync(fileLocation);

     res.status(200)
     res.json({
         "result": "success",
         "image-url": outputPath
      });
   } catch(err) {
     try {
        fs.unlinkSync(fileLocation);
     } catch {}

     res.status(400)
     res.json({
        "result": "error",
        "error": err
     });
   }
});

// PAGES ///////////////////////////////////////////////////////////////////////////////////

app.get('/login', async function(req,res) {
   if (req.cookies.token) {
      let Session = VerifyToken(req.cookies.token)
      if (Session !== false) {
         res.redirect("./chat")
         return
      }
   }

   ServeFile('./pages/login.html', res, "text/html")
})

app.get('/signup', async function(req,res) {
   let Session = VerifyToken(req.cookies.token)
   if (Session !== false) {
      res.redirect('./chat')
      return
   }

   ServeFile('./pages/signup.html', res, "text/html")
})


app.get('/home', async function(req,res) {
   if (!req.cookies.token) {
      // Not logged in, redirect to login page
       res.redirect('./login')
       return
   }

   let Session = VerifyToken(req.cookies.token)
   if (Session == false) {
      // Invalid token, redirect to some page where you dont have to be logged in?
      res.redirect('./login')
      return
   }

   ServeFile('./pages/home.html', res, "text/html")
})

app.get('/chat', async function(req,res) {
   if (!req.cookies.token) {
      // Not logged in, redirect to login page
       res.redirect('./login')
       return
   }

   let Session = VerifyToken(req.cookies.token)
   if (Session == false) {
      res.redirect('./login')
      return
   } else {
      ServeFile('./pages/chats.html', res, "text/html")
   }
})


app.get('/profile', async function(req,res) {
   ServeFile('./pages/profile.html', res, "text/html")
})

app.get('/upload_demo', async function(req,res) {
   ServeFile('./pages/upload_demo.html', res, "text/html")
})

app.get('/landing', async function(req,res) {
   ServeFile('./pages/landing.html', res, "text/html")
})


app.get('/', async function(req,res) {
   ServeFile('./pages/landing.html', res, "text/html")
})

app.use((req, res) => {
   if (req.url.includes("uploads/pfps/")) {
      ServeFile("./assets/misc/default_pfp.png", res, "text/plain")
   } else if (req.url.includes("uploads/banners/")) {
      ServeFile("./assets/misc/default_banner.png", res, "text/plain")
   } else {
      res.status(404);
      ServeFile("./pages/404.html", res, "text/html")
      //res.send('<!DOCTYPE html> <h1>Error 404: Resource not found</h1>')
   }
 })











 // WEBSOCKET

 var calls = {}

 function WEBSOCKET_UserSendMessage(id, data, cc) {
     let websocket = WebsocketClients[id]
     if (websocket) { // && websocket.readyState === WebSocket.OPEN
       if (cc) {
         console.log("websocket message to " + id + " via SendMessageToUsers")
       } else {
        //console.log("websocket message to " + id)
       }
        websocket.send(data)
     } else {
        WebsocketClients[id] = undefined
        console.log("unregistered websocket:", id)
     }
 }

 function WEBSOCKET_SendMessageToUsers(users, message) {
  for (let i = 0; i < users.length; i++) {
      // users could be either user objects or just IDs
      //console.log(users)
      let userId = users[i]
      WEBSOCKET_UserSendMessage(userId, message, true)
  }
 }

 const typingTimeouts = {};
 var WebsocketClients = {}

 server.on('upgrade', async function upgrade(request, socket, head) {      //handling upgrade(http to websocket) event

   //emit connection when request accepted
   wsServer.handleUpgrade(request, socket, head, function done(ws) {
     wsServer.emit('connection', ws, request);
   });
   
});

 wsServer.on("connection", async function(ws) {    // what should a websocket do on connection
   let WebsocketUserId

   ws.on("close", function(code,reason) {
      delete WebsocketClients[WebsocketUserId]
   })

    ws.on("message", async function(data) {        // what to do on message event
      let text = data.toString()
      
      if (text.startsWith("::REGISTER")) {
         console.log("register signal recieved")
         let token = text.slice(11, text.length)
         if (token == undefined || token == -1) {
            ws.send("Error on register: no token provided")
            console.warn("Error on register: no token provided")
            return
         }

         let User = VerifyToken(token)
         if (!User) {
            console.warn("Error on register: invalid token")
            ws.send("Error on register: invalid token")
            return
         }

         WebsocketClients[User.id] = ws
         WebsocketUserId = User.id
         console.log("registered")
         ws.send("Websocket registered on server")
      }
      

if (text.startsWith("::START_TYPING")) {
    let chatid = text.slice(15);
    let userKey = `${chatid}-${WebsocketUserId}`; // Unique key for each user's typing state
    let chat = await chats.get("chats." + chatid) || { typing: {} };
    let memberlist = await GetMemberListDeep(chat)

   // console.log(WebsocketUserId)

    let is_override = false

    // Clear previous timeout if it exists
    if (typingTimeouts[userKey]) {
       // console.log("Clearing existing timeout for:", WebsocketUserId, "Timeout object : " + typingTimeouts[userKey]);
        clearTimeout(typingTimeouts[userKey]);
        is_override = true
    }

    // Set new timeout and store reference
    typingTimeouts[userKey] = setTimeout(async () => {
        //console.log("Timeout executed, removing typing state for:", WebsocketUserId);

        // Get latest chat state to prevent overwriting data
        let updatedChat = await chats.get("chats." + chatid) || { typing: {} };

        // Ensure user is still marked as typing before deleting
        if (updatedChat.typing && updatedChat.typing[WebsocketUserId]) {
            delete updatedChat.typing[WebsocketUserId];
            await chats.set("chats." + chatid, updatedChat);
            //console.log("User typing status removed from DB.");
        }

        delete typingTimeouts[userKey]; // Remove timeout reference
        //ws.send("stopped typing indicator");
        WEBSOCKET_SendMessageToUsers(chat.members, "::TYPING_UPDATE#" + JSON.stringify(updatedChat.typing))

    }, 6000);

    // Store only the typing status (not the timeout object)
    if (chat.typing == undefined ) { chat.typing = {}}
    chat.typing[WebsocketUserId] = true; 
    await chats.set("chats." + chatid, chat);

    if (!is_override) {
      WEBSOCKET_SendMessageToUsers(chat.members, "::TYPING_UPDATE#" + JSON.stringify(chat.typing))
    }

    //console.log("Updated typing state:", chat.typing);
}

if (text.startsWith("::STOP_TYPING")) {
   let chatid = text.slice(14);
   let userKey = `${chatid}-${WebsocketUserId}`;


   let chat = await chats.get("chats." + chatid) || { typing: {} };

      if (chat.typing && chat.typing[WebsocketUserId]) {
         clearTimeout(typingTimeouts[userKey]);

         delete chat.typing[WebsocketUserId];
         delete typingTimeouts[userKey]
         await chats.set("chats." + chatid, chat);
         WEBSOCKET_SendMessageToUsers(chat.members, "::TYPING_UPDATE#" + JSON.stringify(chat.typing))
      }
}

if (text.startsWith("::HEARTBEART")) {
   Presence.heartbeat(WebsocketUserId)
}


if (text.startsWith("::CALL_OFFER#")) {
    const data = JSON.parse(text.slice(13));

    WEBSOCKET_UserSendMessage(
        data.target,
        "::CALL_OFFER#" +
        JSON.stringify({
            from: WebsocketUserId,
            offer: data.offer
        })
    );
}

if (text.startsWith("::CALL_ANSWER")) {

}

if (text.startsWith("::CALL_REJECT")) {

}

if (text.startsWith("::CALL_END")) {

}

if (text.startsWith("::CALL_ICE#")) {
    const data = JSON.parse(text.slice(11));

    WEBSOCKET_UserSendMessage(
        data.target,
        "::CALL_ICE#" +
        JSON.stringify({
            from: WebsocketUserId,
            candidate: data.candidate
        })
    );
}
   })
})



