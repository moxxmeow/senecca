// NAME IDEAS
// Pawpal
// Pawprint(s)
// Whiskr
// Pawsy
// Pawsta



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

dotenv.config()

const db = require("./Database.js");

const cryptPassword = (plaintextPassword) => {
   const salt = bcrypt.genSaltSync(10);
   return bcrypt.hashSync(plaintextPassword, salt);
}

const comparePassword = (plaintextPassword, hashword) => {
   return bcrypt.compareSync(plaintextPassword, hashword);
}

const Tokens = {
  generate: (username,id) => {
     return jwt.sign({username: username, id: id}, "sjrtt578u578tugr4t4t874t874", { expiresIn: '100h' });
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
   const filetypes = /.png|.jpg|.jpeg|.webp/
   const extname = filetypes.test(path.extname(file.originalname).toLowerCase())
 
   if (extname) {
     return cb(null, true);
   } else {
     cb('Error: only .png .jpg .jpeg and .webp are supported');
   }
 };
 
 const multer_storage = multer.diskStorage({
    destination: function(req, file, cb) {
       if (req.headers.upload_type == "pfp" || req.headers.upload_type == "banner") {
         cb(null, 'uploads/temp/');
       } else {
         console.log("reject")
         return
       }
    },

    filename: function(req, file, cb) {
      if (!req.headers.token) return
      let Session = Tokens.verify(req.headers.token)
      if (Session == false) return

       cb(null, "TEMP_" + req.headers.upload_type + "-" + Session.id + path.extname(file.originalname));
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

const port = process.env.PORT || 27000;
var server = app.listen(port, () => {
  console.log(`API backend runnning on ${port}`);
});

const wsServer = new WebSocket.Server({
   noServer: true
})    

async function Authenticate(username, password) {
   if (DoesUsernameExist(username)) {
       let user = UserFromUsername(username);
       if (!user) {
           console.warn("User not found: " + username);
           return { "login": false, "error-message": "User does not exist." };
       }

       if (comparePassword(password, user.password)) {
           return {
               "login": true,
               "token": Tokens.generate(user.username, user.id),
           };
       } else {
           return {
               "login": false,
               "error-message": "Invalid username or password",
           };
       }
   } else {
       return {
           "login": false,
           "error-message": "User does not exist."
       };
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

function DoesUsernameExist(username) {
   const user = db.prepare("SELECT id FROM users WHERE username = ?").get(username);
   return !!user; // Returns true if the user exists, false otherwise
}
async function GetUser(id) {
   return db.prepare("SELECT id, username, display, description, status FROM users WHERE id = ?").get(id);
}

async function GetChat(id) {
   let chat = db.prepare("SELECT id, members FROM chats WHERE id = ?").get(id);
   if (!chat) return null;

   chat.members = JSON.parse(chat.members); // Convert JSON string to array
   return chat;
}

function UserFromUsername(username) {
   return db.prepare("SELECT id, username, password, display FROM users WHERE username = ?").get(username);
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







// USER API ///////////////////////////////////////////////////////////////////////////////

app.post('/new', async function(req, res) {
   if (!req.headers.username || !req.headers.password) {
       res.status(400).end();
       return;
   }

   let taken = DoesUsernameExist(req.headers.username);
   if (taken) {
       res.status(400).json({ "creation-result": "denied", "error-message": "Username taken." });
       return;
   }

   let id = crypto.randomBytes(16).toString('hex');
   let encryptedPassword = cryptPassword(req.headers.password);
   let token = Tokens.generate(req.headers.username, id);

   db.prepare("INSERT INTO users (id, username, display, password, created_at, chats) VALUES (?, ?, ?, ?, ?)")
     .run(id, req.headers.username, req.headers.username, encryptedPassword, Date.now());

   res.status(201)
      .cookie("token", token)
      .cookie("username", req.headers.username)
      .cookie("id", id)
      .cookie("display", req.headers.username)
      .json({ "creation-result": "created", "token": token, "user": { id, username: req.headers.username, display: req.headers.username } });

   console.log("Created account:", req.headers.username);
});


app.get("/users/get", async function(req, res) {
   if (!req.headers.lookup_id) { res.status(400); return}

    //let before = new Date().getTime()
    let requesteduser = await GetUser(req.headers.lookup_id)
    //console.log("get individual user db query took:", new Date().getTime() - before,"ms")
    if (requesteduser) {
      requesteduser.password = undefined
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


app.post("/users/changedisplay", async function(req, res) {
   if (!req.cookies.token || !req.headers.newdisplay) {
       res.status(400).end();
       return;
   }

   let Session = VerifyToken(req.cookies.token);
   if (!Session || req.headers.newdisplay.length <= 2) {
       res.status(400).json({ "result": "failed", "error-message": "Display name must be 3+ characters." });
       return;
   }

   db.prepare("UPDATE users SET display = ? WHERE id = ?").run(req.headers.newdisplay, Session.id);

   res.cookie("display", req.headers.newdisplay);
   res.status(200).json({ "result": "success", "display": req.headers.newdisplay });
});


app.post("/users/changeusername", async function(req, res) {
   if (!req.cookies.token || !req.headers.newusername) {
       res.status(400).end();
       return;
   }

   let Session = VerifyToken(req.cookies.token);
   if (!Session || req.headers.newusername.length <= 2) {
       res.status(400).json({ "result": "failed", "error-message": "Username must be 3+ characters." });
       return;
   }

   let taken = await DoesUsernameExist(req.headers.newusername);
   if (taken) {
       res.status(400).json({ "result": "failed", "error-message": "Username taken." });
       return;
   }

   db.prepare("UPDATE users SET username = ? WHERE id = ?").run(req.headers.newusername, Session.id);

   let newToken = Tokens.generate(req.headers.newusername, Session.id);
   res.cookie("token", newToken).cookie("username", req.headers.newusername);

   res.status(200).json({ "result": "success", "username": req.headers.newusername, "token": newToken });
   console.log("Changed username:", req.headers.newusername);
});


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
      if (!req.cookies.token || !req.headers.otheruser) { res.status(400); return; }
      
      let Session = VerifyToken(req.headers.token);
      if (!Session) { return; }
  
      let user = GetUser(Session.id);
      let otherUser = UserFromUsername(req.headers.otheruser);
      if (!user || !otherUser) {
          res.status(400).json({ "error-message": "Invalid user(s)" });
          return;
      }
  
      let chatId = "chat_" + crypto.randomBytes(16).toString('hex');
      let members = JSON.stringify([user.id, otherUser.id]);
  
      db.prepare("INSERT INTO chats (id, members) VALUES (?, ?)").run(chatId, members);
  
      res.status(201).json({ "creation-result": "created", "chat": GetChat(chatId) });
  
   //WEBSOCKET_UserSendMessage(userobject.id, "::NEWCHAT#" + JSON.stringify(userupd))
   //WEBSOCKET_UserSendMessage(otheruserobject.id, "::NEWCHAT#" + JSON.stringify(otheruserupd))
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
   console.log(userobject)
   if (!userobject) {res.status(400); res.json({"error-message": "User doesn't exist"}); return}

   let chatcopies_deep = []

   if (userobject.chats == undefined) {
      userobject.chats = {}
   }

   for (let i = 0; i < userobject.chats.length; i++) {
      let chat = userobject.chats[i]
      //let before = new Date().getTime()
      chat = await GetChat(chat)
      //console.log("get full chat db query took:", new Date().getTime() - before,"ms")
      if (chat) chatcopies_deep.push(chat)
   }

   res.status(200)
   res.json(chatcopies_deep)
})

app.post('/chats/sendmessage', async function(req, res) {
   if (!req.cookies.token || !req.headers.chatid || !req.headers.text) {
       res.status(400); return;
   }

   let Session = VerifyToken(req.cookies.token);
   if (!Session) {
       res.status(400).json({ "error-message": "Not logged in" });
       return;
   }

   let user = GetUser(Session.id);
   if (!user) {
       res.status(400).json({ "error-message": "User doesn't exist" });
       return;
   }

   let chat = GetChat(req.headers.chatid);
   if (!chat || !chat.members.includes(user.id)) {
       res.status(403).json({ "error-message": "You are not in this chat." });
       return;
   }

   let messageId = crypto.randomBytes(16).toString("hex");
   let timestamp = Date.now();

   db.prepare("INSERT INTO messages (id, chat_id, sender, text, timestamp) VALUES (?, ?, ?, ?, ?)")
     .run(messageId, req.headers.chatid, user.id, req.headers.text, timestamp);

   res.status(200).json({ "message": { messageId, chatId: req.headers.chatid, sender: user.id, text: req.headers.text, timestamp } });
});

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

app.get('/chats/messages', async function(req, res) {
   if (!req.cookies.token || !req.headers.chatid) { res.status(400); return; }

   let Session = VerifyToken(req.cookies.token);
   if (!Session) {
       res.status(400).end();
       return;
   }

   let user = GetUser(Session.id);
   if (!user) {
       res.status(400).json({ "error-message": "User doesn't exist." });
       return;
   }

   let chat = GetChat(req.headers.chatid);
   if (!chat || !chat.members.includes(user.id)) {
       res.status(403).json({ "error-message": "You cannot view this chat." });
       return;
   }

   let lastTimestamp = parseInt(req.headers.lastTimestamp) || Date.now();
   let limit = parseInt(req.headers.limit) || 50;

   let messages = db.prepare("SELECT * FROM messages WHERE chat_id = ? AND timestamp < ? ORDER BY timestamp DESC LIMIT ?")
                     .all(req.headers.chatid, lastTimestamp, limit);

   res.status(200).json({ "messages": messages });
});






// UPLOAD //////////////////////////////////////////////////////////////////////////////////



app.post("/profile/pfp", upload.single("image"), async (req, res) => {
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
      res.redirect('./home')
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
   ServeFile('./pages/chats.html', res, "text/html")
})

app.get('/profile', async function(req,res) {
   ServeFile('./pages/profile.html', res, "text/html")
})

app.get('/upload_demo', async function(req,res) {
   ServeFile('./pages/upload_demo.html', res, "text/html")
})

app.use((req, res) => {
   res.status(404);
   res.send('<!DOCTYPE html> <h1>Error 404: Resource not found</h1>')
 })











 // WEBSOCKET

 function WEBSOCKET_UserSendMessage(id, data) {
     let websocket = WebsocketClients[id]
     if (websocket && websocket.OPEN) {
        websocket.send(data)
     } else if (websocket && websocket.CLOSED) {
        WebsocketClients[id] = undefined
        console.log("unregistered websocket")
     }
 }

 function WEBSOCKET_SendMessageToUsers(users, message) {
   for (let i = 0; i < users.length; i++) {
       WEBSOCKET_UserSendMessage(users[i].id, message)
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
         let id = text.slice(11, text.length)
         WebsocketUserId = id
         WebsocketClients[id] = ws
         ws.send("Websocket registered on server")
      }
      

if (text.startsWith("::START_TYPING")) {
    let chatid = text.slice(15);
    let userKey = `${chatid}-${WebsocketUserId}`; // Unique key for each user's typing state
    let chat = await chats.get("chats." + chatid) || { typing: {} };
    let memberlist = await GetMemberListDeep(chat)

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
        WEBSOCKET_SendMessageToUsers(memberlist, "::TYPING_UPDATE#" + JSON.stringify(updatedChat.typing))

    }, 6000);

    // Store only the typing status (not the timeout object)
    chat.typing[WebsocketUserId] = true; 
    await chats.set("chats." + chatid, chat);

    if (!is_override) {
      WEBSOCKET_SendMessageToUsers(memberlist, "::TYPING_UPDATE#" + JSON.stringify(chat.typing))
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
         WEBSOCKET_SendMessageToUsers(await GetMemberListDeep(chat), "::TYPING_UPDATE#" + JSON.stringify(chat.typing))
      }
}
   })
})