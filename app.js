// IMPORTING NPM AND PACKAGES 

const express = require('express');
require('dotenv').config();
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('path');

// IMPORTING ROUTES

const Workers = require('./Routes/Workers/Workers') ;
const Services = require('./Routes/Workers/Services');
const Users = require('./Routes/Users/Users');
const Groups = require('./Routes/Groups/Groups');
const Admin = require('./Routes/Admin/admin');

//SETTING UP THE SERVER

const Server = express();
Server.use(express.json());
Server.use(cors());
Server.use(cookieParser(process.env.COOKIE_PARSER_SECRETE_KEY))
Server.use('/api/v3/workers', Workers);
Server.use('/api/v3/services', Services);
Server.use('/api/v3/users', Users);
Server.use('/api/v3/groups', Groups);
Server.use('/api/v3/admin', Admin)

//RENDERING SERVER SIDE

Server.use(express.static(path.join(__dirname, "build")));

/*
Server.get("/*", (req, res)=>{
    res.sendFile(path.join(__dirname, "build", "index.html"))
});
*/




// ASSIGNING PORT NUMBER AND STARTING SERVER

const PORT = process.env.PORT || 8000;

Server.listen(PORT, ()=>{
    console.log(`Servidor funcionando ${PORT}`)
});

