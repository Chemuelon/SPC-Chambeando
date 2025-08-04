// IMPORTING ALL MODULES AND PACKAGES

const Router = require('express').Router();
const db = require('../../DB');
const {sendRequestGroupEmail} = require('../../Middleware/RequestGroup')
const jwt = require('jsonwebtoken');

// ROUTE TO CHECK IF THE USER IS ALLOW TO ENTER A GROUP

Router.post('/user/allow', async (req, res)=>{

    try{

        // GET THE USER ID AND SEE IF THE USER IS ALLOW TO ENTER THE GROUP

        const {user_id} = req.body;

        if (!user_id){

            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'Usuario no ha iniciado sesión'
            });
        }

        const checkUserAllow = await db.query('SELECT user_in_group FROM users WHERE user_id = $1', [user_id]);


        // CHECK IF THE USER IS ALLOW OR NOT

        if (!checkUserAllow.rows[0].user_in_group){

            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'Usuario no en grupo'
            });
        }

        // IF THE USER IS ALLOW

        return res.status(200).json({
            statusMessage: 'success',
            redirectLink: '/grupos/dashboard'
        });


    }
    catch(error){

        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'Hubo un problema.'
        });

    }


});

// ROUTE TO CHECK IF THE USER IS ALLOW TO AUTO ENTER GROUPS

Router.post('/user/allow/cookies', async (req, res)=>{

    try{

        // GET THE ACCESS CODE AND SEE IF THE USER IS ALLOW TO ENTER THE GROUP

        const accessCode = req.signedCookies.CHPE_GAC03;

        if (!accessCode){

            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'Usuario no ha iniciado sesión'
            });
        }

        // CHECK IF THE ACCESS CODE IS VALID

        const checkAccessCode = await db.query('SELECT group_id, group_name FROM groups WHERE group_access_code = $1', [accessCode]);

        // CHECK IF THE ACCESS CODE IS VALID

        if (checkAccessCode.rowCount === 0){

            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'Hubo un problema.'
            });

        }

        // IF THE ACCESS CODE IS VALID

        return res.status(200).json({
            statusMessage: 'success',
            redirectLink: `/grupos/${checkAccessCode.rows[0].group_name}/${checkAccessCode.rows[0].group_id}`
        });
    }
    catch(error){

        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'Hubo un problema.'
        });

    }

});


// ROUTE TO ACCESS USING ACCESS CODE

Router.post('/access/access-code', async (req, res)=>{

    try{

        // GET THE ACCESS CODE

        const {accessCode} = req.body;

        // CHECK IF THE ACCESS CODE IS VALID

        const checkAccessCode = await db.query('SELECT group_id, group_name FROM groups WHERE group_access_code = $1', [accessCode]);

        // CHECK IF THE ACCESS CODE IS VALID

        if (checkAccessCode.rowCount === 0){

            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'Hubo un problema.'
            });

        }

        // IF THE ACCESS CODE IS VALID

        return res.status(200).json({
            statusMessage: 'success',
            redirectLink: `/grupos/${checkAccessCode.rows[0].group_name}/${checkAccessCode.rows[0].group_id}`
        });

    }
    catch(error){

        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'Hubo un problema.'
        });

    }

});

// ROUTE TO GET ALL GROUPS

Router.get('/all-groups', async (req, res)=>{

    try{

        // GET ALL GROUPS FROM DB

        const getAllGroups = await db.query('SELECT group_id, group_name FROM groups');

        // CHECK THAT getAllGroups.length != 0

        if (getAllGroups.rowCount === 0){

            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'Hubo un problema. Vuelve a intentarlo más tarde.'
            });

        }

        return res.status(200).json({
            statusMessage: 'success',
            allGroups: getAllGroups.rows 
        });

    }
    catch(error){

        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'Hubo un problema.'
        });

    }

});

// ROUTE TO SEND THE USER ADMISSION REQUEST

Router.post('/user/request', async (req, res)=>{

    try{

        // GETTING USER INFO AND GROUP ID

        const {user_id, user_name, user_last_name,  group_id} = req.body;

        // GET GROUP_ADMIN INFO FROM DB

        const getAdminInfo = await db.query('SELECT group_name, user_id, user_name, user_last_name, user_email FROM users INNER JOIN groups on user_id = group_admin_id WHERE group_id = $1', [group_id]);

        // CREATING JWT

        const jwt_secret = process.env.JWT_SECRET;

        const payload = {
            user_id,
            admin_id: getAdminInfo.rows[0].user_id,
            group_id
        };

        const token = jwt.sign(payload, jwt_secret, {expiresIn: '1w'});

        // LINK TO ACCEPT THE REQUEST OF THE USER ASKING TO ENTER THE GROUP

        const link =  `https://chambeando.pe/grupos/solicitud/${token}`;

        // SENDING EMAIL TO THE ADMIN

        const emailResponse = await sendRequestGroupEmail(user_name, user_last_name, getAdminInfo.rows[0].user_name, getAdminInfo.rows[0].user_last_name, getAdminInfo.rows[0].user_email, getAdminInfo.rows[0].group_name, link);

        if (emailResponse){

            return res.status(200).json({
                statusMessage: 'success',
                message: 'Se envió la solicitud al administrador del grupo. Espera su respuesta.'
            });
        }

        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'Hubo un problema. Vuelve a intentarlo más tarde.'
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

// ROUTE TO VALIDATE THE TOKEN AND GET THE TOKEN INFO

Router.get('/request/validation/:token', async (req, res)=>{

    try{

        // GET THE JWT TOKEN

        const { token } = req.params;

        // DECODE THE JWT TOKEN

        const tokenDecode = jwt.decode(token);

        // GET THE SECRET

        const secret_jwt = process.env.JWT_SECRET;

        // VERIFY THAT THE TOKEN IS NOT EXPIRED

        const Tokenverify = jwt.verify(token, secret_jwt);

        if (Tokenverify){

            // GET THE USER INFO

            const getUserInfo = await db.query('SELECT user_id, user_name, user_last_name FROM users WHERE user_id = $1', [tokenDecode.user_id]);

            // GET THE GROUP INFO

            const getGroupInfo = await db.query('SELECT group_id, group_name, group_admin_name FROM groups WHERE group_id = $1', [tokenDecode.group_id]);

            // CHECK IF THE USER AND GROUP EXIST

            if (getUserInfo.rowCount === 0 || getGroupInfo.rowCount === 0){

                return res.status(400).json({
                    statusMessage: 'failed',
                    errorMessage: 'La URL ya no es valida'
                });

            }

            // IF THE USER AND GROUP EXIST

            return res.status(200).json({
                statusMessage: 'success',
                userInfo: getUserInfo.rows[0],
                groupInfo: getGroupInfo.rows[0]
            });


            
        }

        // IF THE TOKEN IS EXPIRED
       
        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'La URL ya no es valida'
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

// ROUTE TO ACCEPT THE USER REQUEST

Router.patch('/request/accept', async (req, res)=>{

    try{

        // GETTING THE INFORMATION OF THE USER AND THE GROUP

        const {user_id, group_name} = req.body;

        // GET USER_GROUPS

        const getUserGroups = await db.query('SELECT user_groups FROM users WHERE user_id = $1', [user_id]);

        const newUserGroups = getUserGroups.rows[0].user_groups;

        newUserGroups.push(group_name);

        // UPDATE USER GROUPS

        const updateUserGroups = await db.query('UPDATE users SET user_groups = $1 WHERE user_id = $2', [newUserGroups, user_id]);

        // CHECK IF USER INFO WAS UPDATED

        if (updateUserGroups.rowCount === 1){

            return res.status(200).json({
                statusMessage: 'success',
                message: 'Se aceptó la solicitud del usuario'
            });
        }

    }
    catch(error){

        // IF THERE IS AN ERROR

        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'Hubo un problema. Vuelve a intentarlo más tarde.'
        });

    }


})



// ROUTE GET ALL GROUP WORKERS

Router.get('/:group_id/:group_name/workers', async (req, res)=>{

    try{
        // GET WORKER ID
        
        const {group_name} = req.params;
        
        // GET ALL GROUPS WORKERS FROM DB

        const getWorkers = await db.query('SELECT worker_id, worker_name, worker_last_name, worker_rating, worker_professions, worker_avatar FROM workers WHERE $1 = ANY(worker_groups)', [group_name]);
        // CHECK IF THE GROUP HAS WORKERS

        if (getWorkers.rowCount === 0){
            
            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'Hubo un error'
            });

        }

        // IF getWorkers EXISTS

        return res.status(200).json({
            statusMessage: 'success',
            groupWorkers: getWorkers.rows
        });



    }catch(error){

        // IF THERE IS AN ERROR

        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'Hubo un error.'
        });
    }

});




// ROUTE TO GET ALL PROFESSIONS

Router.get('/professions/:group_name', async (req, res)=>{

    try{

        const {group_name} = req.params;

        // GET ALL PROFESSIONS FROM DB

        const getAllProfessions = await db.query('SELECT group_profession, SUBSTRING(group_profession_root_name FROM 1 FOR LENGTH(group_profession_root_name)-1) AS group_profession_root_name FROM group_professions WHERE $1 = ANY(group_profession_groups)', [group_name]);

        // CHECK THAT getAllProfessions.length != 0

        if (getAllProfessions.rowCount === 0){

            return res.status(204).json({
                statusMessage: 'failed',
                errorMessage: 'No Content'
            });

        }

        // RETURNING DATA OF getAllProfessions

        return res.status(200).json({
            statusMessage: 'success',
            allProfessions: getAllProfessions.rows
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


// ROUTE TO GET THE FIVE PROFESSIONS WITH THE HIGHEST NUMBER OF WORKERS

Router.get('/searchbar/main/:group_name', async (req, res)=>{

    try{

        // GET THE FIVE PROFESSIONS WITH THE HIGHEST NUMBER OF WORKERS FROM DB

        const {group_name} = req.params;

        const getMainProfessions = await db.query('SELECT group_profession FROM group_professions WHERE $1 = ANY(group_profession_groups) ORDER BY group_profession_counter DESC LIMIT 5', [group_name]);

        // CHECK THAT getMainProfessions.length != 0

        if (getMainProfessions.rowCount === 0){

            return res.status(204).json({
                statusMessage: 'failed',
                errorMessage: 'No Content'
            });

        }

        // RETURNING DATA OF getMainProfessions

        return res.status(200).json({
            statusMessage: 'success',
            mainProfessions: getMainProfessions.rows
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

// ROUTE TO GET FILTER WORKERS

Router.get('/:group_id/:group_name/workers/search/:profession', async (req, res)=>{


    const {profession, group_name} = req.params;
    const getFilterWorkers = await db.query('SELECT worker_id, worker_name, worker_last_name, worker_rating, worker_professions, worker_avatar FROM workers where $1 = ANY(worker_professions) AND worker_in_group = $2 AND $3 = ANY(worker_groups) ', [profession, true, group_name]);

    // CHECK THAT getFilterWorkers.length != 0

    if (getFilterWorkers.rowCount === 0){

        return res.status(204).json({
            statusMessage: 'failed',
            errorMessage: 'No Content'
        });

    }

    // RETURNING THE DATA OF getFilterWorkers 
    
    return res.status(200).json({
        statusMessage:'success',
        filterWorkers: getFilterWorkers.rows
    });
});

//ROUTE TO GET ALL GROUPS TO DISPLAY WHEN USER WANTS TO SEND A ADMIN REQUEST

Router.get('/all-groups', async (req, res)=>{

    try{

        // GET ALL GROUPS NAME TO DISPLAY WHEN USER TRYING TO SEND A ADMIN REQUEST

        const getAllGroups = await db.query('SELECT group_name FROM groups');

        // CHECK THAT getAllGroups.length != 0

        if (getAllGroups.rowCount === 0){

            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'Hubo un problema. Vuelve a intentarlo más tarde.'
            });

        }

        return res.status(200).json({
            statusMessage: 'success',
            allGroups: getAllGroups.rows 
        });

    }catch(error){

        // IF THERE IS AN ERROR

        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'Hubo un problema. Vuelve a intentarlo más tarde.'
        });

    }

});

// ROUTE TO GET ALL USER GROUPS WHEN USER_GROUPS.LENGTH > 1

Router.post('/dashboard', async (req, res)=>{

    try{

        const {user_id} = req.body;

        const getUserGroups = await db.query('SELECT user_groups FROM users WHERE user_id = $1', [user_id]);

        if (getUserGroups.rowCount === 0){

            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'Hubo un problema.'
            });

        }

        // GET GROUP_ID

        const getGroupInformation = await db.query('SELECT group_id, group_name FROM groups WHERE group_name = ANY($1)', [getUserGroups.rows[0].user_groups]);

        return res.status(200).json({
            userGroupsInfo: getGroupInformation.rows
        });

    }catch(error){
        
        // IF THERE IS AN ERROR

        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'Hubo un problema.'
        });

    }

})


module.exports = Router;