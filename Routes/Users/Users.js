// IMPORTING ALL MODULES AND PACKAGES 

const Router = require('express').Router();
const db = require('../../DB');
const {google} = require('googleapis');
const bcrypt = require('bcryptjs');
require('dotenv').config();
const queryString = require('query-string');
const axios = require('axios');
const {sendPasswordForgotEmail} = require('../../Middleware/forgotPassword');
const jwt = require('jsonwebtoken');

// ROUTE TO CHECK IF A USER ACCOUNT EXIST

Router.post('/sign-up/check-user-exist', async (req, res)=>{

    try{

        // SEARCH USER ACCOUNT IN THE DB

        const {email, accountType} = req.body;

        // CHECK THE ACCOUNT TYPE

        if (accountType === 'worker'){

            return res.status(200).json({
                statusMessage: 'success'
            });

        }

        const checkUser = await db.query('SELECT user_email FROM users where user_email = $1', [email]);

        // CHECK THAT checkUser.length != 0

        if (checkUser.rowCount === 0){

            return res.status(200).json({
                statusMessage: 'success'
            });

        }

        // IF checkUser.rowCount > 0, MEANS THAT USER EXITS

        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'Ya hay un correo con esa cuenta.'
        });

    }
    catch(error){

        // IF THERE IS AN ERROR

        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'Hubo un problema.'
        });

    }
});

// ROUTE TO CREATE A NEW USER PROFILE 

Router.post('/sign-up/create-profile', async (req, res)=>{

    try{

        // SAVE THE INFORMATION SEND FROM THE CLIENT

        const saltRounds = 10;
        const {name, lastName, sex, email, phoneNumber, password} = req.body;

        // CHECK IF THE USER SIGNUP WITH GOOGLE OR IN THE TRADITIONAL WAY

        if (!password){

            // INSERT NEW GOOGLE USER IN THE DB

            const newUser =  await db.query('INSERT INTO users (user_name, user_last_name, user_sex, user_email, user_phone_number, user_sign_in_extra, user_password, user_in_group, user_groups) VALUES ($1, $2, $3, $4, $5, true, null, false, null) RETURNING user_id', [name, lastName, sex, email, phoneNumber]);

            // CHECK THAT newUser.length != 0

            if (newUser.rowCount === 0){

                return res.status(500).json({
                    statusMessage: 'failed',
                    errorMessage: 'Hubo un problema.'
                });

            }

            // IF USER WAS CREATED, CREATE THE COOKIE AND RETURN USER INFORMATION

            res.cookie('CHPE_5EE6B98', newUser.rows[0].user_id, {
                httpOnly: true,
                sameSite: true,
                signed: true,
                secure: process.env.NODE_ENV === 'DEVELOPMENT' ? false : true,
                maxAge: 21 * 60 *60 * 1000
            });

            // RETURN THE DATA

            return res.status(200).json({
                statusMessage: 'success'
            });

            

        }
        
        // IF USER SIGNUP IN THE TRADITION WAY, HASH THE PASSWORD TO SAVE IN DB

        bcrypt.hash(password, saltRounds, async function(error, hash){

            if (error){

                // IF THERE IS AN ERROR

                return res.status(500).json({
                    statusMessage: 'failed',
                    errorMessage: 'Hubo un problema.'
                });

            }

            // INSERT THE NEW USER IN THE DB

            try{

                const newUser = await db.query('INSERT INTO users (user_name, user_last_name, user_sex, user_email, user_phone_number, user_sign_in_extra, user_password, user_in_group, user_groups) VALUES ($1, $2, $3, $4, $5, false, $6, false, null) RETURNING user_id', [name, lastName, sex, email, phoneNumber, hash]);

                // CHECK THAT newUser.length != 0

                if (newUser.rowCount === 0){

                    return res.status(400).json({
                        statusMessage: 'failed',
                        errorMessage: 'Hubo un problema.'
                    });

                }

                // IF USER WAS CREATED, CREATE THE COOKIE AND RETURN USER INFORMATION

                res.cookie('CHPE_5EE6B98', newUser.rows[0].user_id, {
                    httpOnly: true,
                    sameSite: true,
                    signed: true,
                    secure: process.env.NODE_ENV === 'DEVELOPMENT' ? false : true,
                    maxAge: 21 * 60 *60 * 1000
                });

                // RETURN THE DATA

                return res.status(200).json({
                    statusMessage: 'success'
                });

            }
            catch(error){

                // IF THERE IS AN ERROR
                
                return res.status(400).json({
                    statusMessage: 'failed',
                    errorMessage: 'Hubo un problema.'
                });

            }

        })

    }
    catch(error){

        // IF THERE IS AN ERROR

        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'Hubo un problema.'
        });

    }

});

// ROUTER TO CREATE A NEW WORKER PROFILE

Router.post('/sign-up/create-worker-profile', async (req, res)=>{

    try{

        const {name, lastName, sex, phoneNumber, DNI, password} = req.body;
        const saltRounds = 10;

        // HASH THE PASSWORD

        bcrypt.hash(password, saltRounds, async function(error, hash){

            if (error){

                // IF THERE IS AN ERROR

                return res.status(500).json({
                    statusMessage: 'failed',
                    errorMessage: 'Hubo un problema.'
                });

            }

            // INSERT THE NEW WORKER IN THE DB

            try{

                // UPDATE WORKER PROFILE IN THE DB

                const updateWorker = await db.query('UPDATE workers set worker_name = $1, worker_last_name = $2, worker_sex = $3, worker_dni = $4, worker_phone_number = $5, worker_password = $6 WHERE worker_phone_number = $7', [name, lastName, sex, DNI, phoneNumber, hash, phoneNumber] )

                // CHECK THAT updateWorker.length != 0

                if (updateWorker.rowCount === 0){

                    return res.status(400).json({
                        statusMessage: 'failed',
                        errorMessage: 'Hubo un problema.'
                    });

                }

                // RETURN THE DATA

                return res.status(200).json({
                    statusMessage: 'success'
                });


            }
            catch(error){

                // IF THERE IS AN ERROR

                return res.status(400).json({
                    statusMessage: 'failed',
                    errorMessage: 'Hubo un problema.'
                });

            }

        })


    }
    catch(error){

        // iF THERE IS AN ERROR

        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'Hubo un problema.'
        });

    }


});

// ROUTE TO LOGIN IN THE TRADITIONAL WAY

Router.post('/sign-in', async (req, res)=>{

    try{

        // CHECK IF THE USER EXIST

        const {email, password, accountType} = req.body;

        if (accountType === 'worker'){

            // CHECK IF THE WORKER EXIST

            const checkWorker = await db.query('SELECT worker_id, worker_password FROM workers WHERE worker_phone_number = $1', [email]);

            // CHECK THAT checkUser.length != 0

            if (checkWorker.rowCount === 0){

                return res.status(400).json({
                    statusMessage: 'failed',
                    errorMessage: 'No existe ninguna cuenta con ese correo.'
                });

            }

            // CHECK THAT REQ.BODY.PASSWORD === PASSWORD DB

            bcrypt.compare(password, checkWorker.rows[0].worker_password, function(error, result){

                try{

                    // IF THERE IS AN ERROR

                    if (error){

                        // IF THERE IS AN ERROR

                        return res.status(500).json({
                            statusMessage: 'failed',
                            errorMessage: 'Hubo un problema.'
                        });

                    }

                    else if (result){

                        // IF REQ.BODY.PASSWORD === PASSWORD FROM DB, CREATE THE COOKIE AND RETURN USER INFORMATION

                        res.cookie('CHPE_5EE6B98', checkWorker.rows[0].worker_id, {
                            httpOnly: true,
                            sameSite: true,
                            signed: true,
                            secure: process.env.NODE_ENV === 'DEVELOPMENT' ? false : true,
                            maxAge: 21 * 60 *60 * 1000
                        });

                        // RETURN THE DATA

                        return res.status(200).json({
                            statusMessage: 'success'
                        });

                    }


                    else{

                        // IF THE REQ.BODY.PASSWORD != PASSWORD FROM DB
                        
                        return res.status(400).json({
                            statusMessage: 'failed',
                            errorMessage: 'Correo o contraseña incorrectos'
                        });

                    }

                }

                catch(error){

                    // IF THERE IS AN ERROR

                    return res.status(400).json({
                        statusMessage: 'failed',
                        errorMessage: 'Hubo un problema.'
                    });

                }

            });

        }

        else{
            const checkUser = await db.query('SELECT user_id, user_password FROM users WHERE user_email = $1', [email]);

        // CHECK THAT checkUser.length != 0

        if (checkUser.rowCount === 0){

            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'No existe ninguna cuenta con ese correo.'
            });

        }

        // CHECK THAT REQ.BODY.PASSWORD === PASSWORD DB

        bcrypt.compare(password, checkUser.rows[0].user_password, function(error, result){

            try{

                // IF THERE IS AN ERROR

                if (error){

                    // IF THERE IS AN ERROR

                    return res.status(500).json({
                        statusMessage: 'failed',
                        errorMessage: 'Hubo un problema.'
                    });

                }

                else if (result){

                    // IF REQ.BODY.PASSWORD === PASSWORD FROM DB, CREATE THE COOKIE AND RETURN USER INFORMATION

                    res.cookie('CHPE_5EE6B98', checkUser.rows[0].user_id, {
                        httpOnly: true,
                        sameSite: true,
                        signed: true,
                        secure: process.env.NODE_ENV === 'DEVELOPMENT' ? false : true,
                        maxAge: 21 * 60 *60 * 1000
                    });

                    // RETURN THE DATA

                    return res.status(200).json({
                        statusMessage: 'success'
                    });

                }

                else{

                    // IF THE REQ.BODY.PASSWORD != PASSWORD FROM DB

                    return res.status(400).json({
                        statusMessage: 'failed',
                        errorMessage: 'Correo o contraseña incorrectos'
                    });

                }

            }
            catch(error){

                // IF THEERE IS AN ERROR

                return res.status(400).json({
                    statusMessage: 'failed',
                    errorMessage: 'Hubo un problema.'
                });

            }

        });
        }

    }
    catch(error){

        // IF THERE IS AN ERROR
        console.log(error.message)
        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'Hubo un problema.'
        });

    }

});

    /* BEGIN OF GOOGLE LOGIN ROUTES */


// ROUTE TO GET THE GOOGLE OAUTH URL

Router.post('/google/auth', async(req, res)=>{

    try{

        // CREATING THE OAUTH CLIENT

        const {URL} = req.body;
        const auth = new google.auth.OAuth2(
            process.env.GOOGLE_SIGN_IN_CLIENT_ID,
            process.env.GOOGLE_SIGN_IN_CLIENT_SECRET,
            // WE USE THE VARIABLE URL TO ALLOW THE SIGN IN AND SIGN UP TO MAKE REQUEST
            `${process.env.PUBLIC_URL}/${URL}/google` 
        );

        // GENERATING GOOGLE OAUTH URL
        
        const authURL = await auth.generateAuthUrl({
            access_type: 'online',
            scope: [

                // WE SET THE SCOPE TO GET THE PROFILE INFO

                'https://www.googleapis.com/auth/userinfo.profile',
                'https://www.googleapis.com/auth/userinfo.email',
                'https://www.googleapis.com/auth/contacts'

            ]
        });

        // CHECK THAT authURL EXISTS

        if (!authURL){

            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'Hubo un problema.'
            });

        }

        // RETURNING DATA OF authURL

        return res.status(200).json({
            statusMessage: 'success',
            authURL

        });

    }
    catch(error){

        // IF THERE IS AN ERROR

        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'Hubo un problema.'
        });
    }

});


// USER GOOGLE SIGN IN FUNCTION

const googleSignIn = async(code, URL)=>{


    try{

        // CREATING THE OAUTH CLIENT

        const auth = new google.auth.OAuth2(
            process.env.GOOGLE_SIGN_IN_CLIENT_ID,
            process.env.GOOGLE_SIGN_IN_CLIENT_SECRET,
            // WE USE THE VARIABLE URL TO ALLOW THE SIGN IN AND SIGN UP TO MAKE REQUEST
            `${process.env.PUBLIC_URL}/${URL}/google` 

        );

        // GET USER TOKEN THAT ALLOWS TO GET USER INFO

        const {tokens} = await auth.getToken(code);
        
        // CHECK THAT tokens EXISTS

        if (!tokens){
            
            return null;

        }

        // SET TOKEN TO THE GOOGLE USER CREDENTIALS

        auth.setCredentials(tokens);

        // GET THE INFORMATION FROM GOOGLE

        const {data} = await google.people({version: 'v1', auth}).people.get({
            resourceName: 'people/me',
            personFields: 'names,emailAddresses'
        });

        const contacts = await google.people({version: 'v1', auth}).people.connections.list({
            resourceName: 'people/me',
            personFields: 'names,phoneNumbers'
        })
        
        
        console.log(contacts.data.connections[0]) // array


        // CHECK THAT data.LENGTH != 0

        if(!data){

            return null;

        }

        // RETURNING USER INFO

        return {userInfo: data};

    }
    catch(error){

        // IF THERE IS AN ERROR

        return null;

    }

};

// ROUTE TO SIGN IN WITH GOOGLE

Router.post('/google/auth/login', async (req, res)=>{

    try{

        // GET THE USER INFORMATION FROM GOOGLE

        const {code, URL} = req.body;
        const {userInfo} = await googleSignIn(code, URL);

        // CHECK THAT userInfo EXISTS

        if(!userInfo){

            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'Hubo un problema.'
            });

        }

        // VALIDATE NAME/EMAIL LISTS FROM GOOGLE

        const userNameList = userInfo.names && userInfo.names.length ? userInfo.names : null;

        const userEmailsList = userInfo.emailAddresses && userInfo.emailAddresses.length ? userInfo.emailAddresses : null;

        // GETTING DATA FROM THE LISTS

        const userName = userNameList ? userNameList[0].givenName : null;
        
        const userLastName = userNameList ? userNameList[0].familyName : null;

        const userEmail = userEmailsList && userEmailsList[0].value ? userEmailsList[0].value : null;

        // CHECK THAT THE DATA EXISTS

        if (!userName || !userLastName || !userEmail){

            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'Hubo un problema.'
            });

        }

        // CHECK IF USER ALREADY EXISTS

        const checkUser = await db.query('SELECT user_id FROM users where user_email = $1', [userEmail]);
        
        // CHECK THAT user.length != 0 (IF LENGTH = 0 THAT MEANS THAT THE USER DOESN'T EXISTS)

        if (checkUser.rowCount === 0){

            // RETURN USERINFO TO CONTINUE WITH THE PROCESS OF SIGN UP

            return res.status(200).json({
                statusMessage: 'success',
                redirect: true,
                userInfo: [{
                    userName,
                    userLastName,
                    userEmail
                }]

            });

        }

        // IF USER EXITS, CREATE THE COOKIE AND RETURN USER INFORMATION

        res.cookie('CHPE_5EE6B98', checkUser.rows[0].user_id, {
            httpOnly: true,
            sameSite: true,
            signed: true,
            secure: process.env.NODE_ENV === 'DEVELOPMENT' ? false : true,
            maxAge: 21 * 60 *60 * 1000
        });

        // RETURN THE DATA

        return res.status(200).json({
            statusMessage: 'success',
            redirect: false
        });




    }
    catch(error){

        // IF THERE IS AN ERROR
        
        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'Hubo un problema.'
        });

    }
});

    /* END OF GOOGLE LOGIN ROUTES */

    /* BEGIN OF FACEBOOK LOGIN ROUTES */

// ROUTE TO GET FACEBOOK OAUTH URL

Router.post('/facebook/auth', async (req, res)=>{

    try{    
        
        // SETTING UP THE PARAMS FOR THE FACEBOOK URL

        const {URL} = req.body;
        const params = queryString.stringify({
            client_id: process.env.FACEBOOK_CLIENT_ID,
            redirect_uri: `https://chambeando.pe/${URL}/facebook`,
            scope: ['email', 'public_profile'].join(','),
            response_type: 'code',
        });

        // CREATE THE URL

        const authURL = `https://www.facebook.com/v4.0/dialog/oauth?${params}`;

        // RETURN THE URL

        return res.status(200).json({
            statusMessage: 'success',
            authURL: authURL
        });

    }

    catch(error){

        // IF THERE IS AN ERROR

        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'Hubo un problema.'
        });

    }


});

// ROUTE TO GET FACEBOOK USER INFO

Router.post('/facebook/auth/login', async (req, res)=>{

    try{    
        
        // GET THE CODE AND THE URL FROM THE CLIENT

        const {code, URL} = req.body;
        
        // GET THE USER ACCESS TOKEN
        
        const accessToken = await axios({
            url: 'https://graph.facebook.com/v4.0/oauth/access_token',
            method: 'get',
            params: {
              client_id: process.env.FACEBOOK_CLIENT_ID,
              client_secret: process.env.FACEBOOK_CLIENT_SECRET_KEY,
              redirect_uri: `https://chambeando.pe/${URL}/facebook`,
              code,
            },
        });

        // CHECK THAT accessToken.length != 0

        if (!accessToken){

            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'Hubo un problema.'
            });

        }

        // GET THE USER DATA

        const {data} = await axios({
            url: 'https://graph.facebook.com/me',
            method: 'get',
            params: {
            fields: ['id', 'email', 'first_name', 'last_name'].join(','),
            access_token: accessToken.data.access_token
            }
        });

        // CHECK THAT DATA EXIST

        if (!data){

            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'Hubo un problema.'
            });

        }

        // IF DATA EXIST CHECK IF THE USER IS LOGIN OR SIGNUP

        const checkUser = await db.query('SELECT user_id FROM users WHERE user_email = $1', [data.email]);

        // CHECK IF THE USER EXIST OR REDIRECT TO CREATE PROFILE

        if (checkUser.rowCount === 0){

            // RETURN THE DATA TO CONTINUE WITH THE PROCESS OF SIGNUP

            return res.status(200).json({
                statusMessage: 'success',
                redirect: true,
                userInfo: [
                    {
                        name: data.first_name,
                        lastName: data.last_name,
                        email: data.email
                    }
                ]
            });

        }

        // IF USER EXITS, CREATE THE COOKIE AND RETURN USER INFORMATION

        res.cookie('CHPE_5EE6B98', checkUser.rows[0].user_id, {
            httpOnly: true,
            sameSite: true,
            signed: true,
            secure: process.env.NODE_ENV === 'DEVELOPMENT' ? false : true,
            maxAge: 21 * 60 *60 * 1000
        });

        // RETURN THE DATA

        return res.status(200).json({
            statusMessage: 'success',
            redirect: false
        });


    }
    catch(error){

        // IF THERE IS AN ERROR
        
        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'Hubo un problema.'
        });
    }

});

    /* END OF FACEBOOK LOGIN ROUTES */

// ROUTE TO LOGIN VIA COOKIES => (AUTO LOGIN)

Router.post('/sign-in/cookies', async (req, res)=>{

    try{

        // GET THE COOKIE AND SEARCH THE USER IN THE DB

        const loginCookie = req.signedCookies.CHPE_5EE6B98;

        // CHECK THAT THE COOKIE EXIST

        if (!loginCookie){

            return res.status(400).json({

                statusMessage: 'failed',
                errorMessage: 'Usuario no ha iniciado sesion'

            });

        }

        // IF THE COOKIE EXIST, SEARCH THE USER IN DB

        const getUser = await db.query('SELECT user_id, user_name, user_last_name FROM users WHERE user_id = $1', [loginCookie]);

        // CHECK THAT getUser.length != 0

        if (getUser.rowCount === 0){

            const getWorker = await db.query('SELECT worker_id, worker_name, worker_last_name FROM workers WHERE worker_id = $1', [loginCookie]);

            // CHECK THAT getWorker.length != 0

            if (getWorker.rowCount === 0){

                return res.status(400).json({
                    statusMessage: 'failed',
                    errorMessage: 'Hubo un problema.'
                });

            }

            // IF THE WORKER EXIST, RETURN THE DATA

            return res.status(200).json({
                statusMessage: 'success',
                userInfo: [{
                    user_id: getWorker.rows[0].worker_id,
                    user_name: getWorker.rows[0].worker_name,
                    user_last_name: getWorker.rows[0].worker_last_name,
                    user_role: 'worker'

                }]

            });

        }

        // RETURNING DATA OF getUser

        return res.status(200).json({
            statusMessage: 'success',
            userInfo: getUser.rows

        });

    }
    catch(error){

        // IF THERE IS AN ERROR

        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'Hubo un problema.'
        });

    }


});

// ROUTE TO LOGOUT THE USER

Router.post('/logout', async(req,res)=>{

    try{

        // CHECK THAT THE COOKIE STILL VALID

        if (!req.signedCookies.CHPE_5EE6B98){

            return res.status(200).json({
                statusMessage: 'success'
            });

        }

        // IF THE COOKIE EXIST, DELETE

        res.clearCookie('CHPE_5EE6B98');
        res.clearCookie('CHPE_GAC03');

        // RETURN A SUCCESS MESSAGE

        return res.status(200).json({
            statusMessage: 'success'
        });


    }
    catch(error){

        // IF THERE IS AN ERROR

        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'Hubo un problema.'
        });

    }

});

// ROUTE TO SEND RESET PASSWORD LINK

Router.post('/sign-in/forgot-password', async (req, res)=>{
    
    try{

        const {email} = req.body;

        // CHECK IF USER EXIST

        const checkUser = await db.query('SELECT user_id, user_email, user_password from users where user_email = $1', [email]);

        // CHECK THAT checkUser.length != 0

        if (checkUser.rowCount === 0){
            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'La cuenta no existe.'
            });
        }

        // CREATING JWTOKEN

        const jwt_scret = process.env.JWT_SECRET + checkUser.rows[0].user_password;

        const payload = {
            user_email: email,
            user_password: checkUser.rows[0].user_password
        };

        const token = jwt.sign(payload, jwt_scret, {expiresIn: '1d'});

        const link = `https://chambeando.pe/iniciar-sesion/olvidar/contraseña/${token}`;

        const emailResponse = await sendPasswordForgotEmail(email, link);

        // CHECK IF THE EMAIL WAS SEND

        if (emailResponse){

            return res.status(200).json({
                statusMessage: 'success'
            });
        }

        // IF THE EMAIL WAS NOT SEND

        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'Hubo un problema. Vuelve a intentarlo más tarde.'
        });

    }catch(error){
        
        // IF THERE IS AN ERROR

        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'Hubo un problema. Vuelve a intentarlo más tarde.'
        });
    }

})

// ROUTE TO VERIFY THE TOKEN OF THE RESET PASSWORD LINK

Router.get('/sign-in/forgot-password/reset/:token', (req, res)=>{
    
    try{

        // GETTING JWTOKEN INFO

        const { token } = req.params;
        const tokenDecode = jwt.decode(token);
        const secret = process.env.JWT_SECRET + tokenDecode.user_password;

        // VERIFY THAT JWTOKEN IS CORRECT

        const Tokenverify = jwt.verify(token, secret);

        if (Tokenverify){

            return res.status(200).json({
                statusMessage: 'success',
                user_email: tokenDecode.user_email
            });
        }
    }

    catch(error){

        // IF THERE IS AN ERROR

        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'La URL ya no es valida'
        });
    } 

})

// ROUTE TO RESET THE PASSWORD

Router.patch('/sign-in/forgot-password/reset', async (req, res)=>{
    
    try{

        // SETTING-UP VARIABLES 

        const {email, password} = req.body;
        const saltRounds = 10;

        bcrypt.hash(password, saltRounds, async function(error, hash){

            if (error){

                return res.status(500).json({
                    statusMessage: 'failed',
                    errorMessage: 'No se pudo completar el registro'
                });
            }
            try{

                // UPDATE PASSWORD ON THE DB

                const updatePassword = await db.query('UPDATE users set user_password = $1 where user_email = $2', [hash, email]);

                // CHECK THAT NEW PASSWORD IS SAVE CORRECTLY

                if (updatePassword.rowCount === 0){
                    return res.status(500).json({
                        statusMessage: 'failed',
                        errorMessage: 'No se pudo completar la solicitud'
                    });
                }

                return res.status(201).json({
                    statusMessage: 'success'
                });
            }
            catch(error){

                // IF THERE IS AN ERROR

                return res.status(400).json({
                    statusMessage: 'failed',
                    errorMessage: 'Hubo un problema. Vuelve a intentarlo más tarde.'
                });
            }
            

        });


    }
    catch(error){

        // IF THERE IS AN ERROR

        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'La URL ya no es valida'
        });
    }
});

// ROUTE TO CREATE REVIEW

Router.post('/user/create/review', async (req, res)=>{

    try{

        // Getting user_id AND CHECK IF THE USER ALREADY CREATE A REVIEW

        const {worker_id, userId, reviewDescription, reviewRating} = req.body;

        const getUserId = await db.query('Select user_id from users where user_id = $1', [userId]);

        const checkCreationReview = await db.query('Select review_id from reviews where review_worker_id = $1 and review_user_id = $2 ', [worker_id, getUserId.rows[0].user_id ]);

        // CHECK IF THE USER ALREADY COMMENT IT

        if (checkCreationReview.rows.length !== 0){

            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'Hubo un error. Intentalo más tarde'
            });
        }

        // CREATE THE REVIEW

        const newReview = await db.query('INSERT INTO reviews (review_worker_id, review_user_id, review_description, review_rating) values ($1,$2,$3,$4)', [worker_id, getUserId.rows[0].user_id, reviewDescription, reviewRating]);

        if (newReview.rowCount === 0){

            return res.status(500).json({
                statusMessage: 'failed',
                errorMessage: 'Hubo un error. Intentalo más tarde'
            });
        }

        // UPDATING WORKER RATING

        // IF WORKER RATING EQUAL TO ZERO NOT DIVIDE BY TWO

        const checkRatingValue = await db.query('SELECT worker_rating from workers where worker_id = $1', [worker_id]);

        if(checkRatingValue.rows[0].worker_rating === '0'){

            const updateWorkerRating = await db.query('UPDATE workers set worker_rating = (worker_rating + $1) where worker_id = $2', [reviewRating, worker_id]);

            // CHECK THAT THE RATING WAS UPDATED

            if (updateWorkerRating.rowCount === 0){

                return res.status(400).json({
                    statusMessage: 'failed',
                    errorMessage: 'Hubo un error. Intentalo más tarde'
                })
            }

            return res.status(200).json({
                statusMessage: 'success'
            })
        }
        // UPDATING THE WORKER RATING

        let tempRating = 0;
        const gettingAllRatings = await db.query('SELECT review_rating from reviews where review_worker_id = $1', [worker_id]);
        
        // LOOPING TO GET A TEMP RATING VALUE 

        for (let index = 0; index < gettingAllRatings.rows.length; index++) {
            const element = gettingAllRatings.rows[index].review_rating;
            tempRating += parseFloat(element)
        };

        // DIVEDE BY THE NUMBER OF REVIEWS IN DB AND UPDATE VALUE IN DB

        tempRating = tempRating / (gettingAllRatings.rows.length);
        const updateWorkerRating = await db.query('UPDATE workers set worker_rating = $1 where worker_id = $2', [tempRating, worker_id]);

        // CHECK THAT THE RATING WAS UPDATED

        if (updateWorkerRating.rowCount === 0){

            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'Hubo un error. Intentalo más tarde'
            })
        }

        return res.status(200).json({
            statusMessage: 'success'
        })

    }
    catch(error){

        // IF THERE IS AN ERROR
        
        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: error.message
        })
    }
    

})

//EXPORTING ROUTER TO USE IN THE SERVER

module.exports = Router;





