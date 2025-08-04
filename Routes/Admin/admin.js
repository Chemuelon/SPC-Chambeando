// import packages, modules and dependecies

const Router = require("express").Router();
const db = require("../../DB");
const bcrypt = require("bcryptjs");
require('dotenv').config();
const multer = require('multer');
const fs = require('fs');
const util = require('util');
const unlinkFile = util.promisify(fs.unlink);
const upload = multer({ dest: 'uploads/' });
const { uploadWorkerAvatar, deleteWorkerAvatar } = require('./s3');

// ROUTE TO CREATE AN ADMIN USER

Router.post('/create', async (req, res)=>{

    try{

        // GET NEW ADMIN USER INFORMATION 

        const {username, email, password, token} = req.body;

        // HASH ADMIN PASSWORD

        bcrypt.hash(password, 10, async (error, hash)=>{

            // IF THERE IS AN ERROR

            if (error){
                
                return res.status(500).json({
                    statusMessage: 'failed',
                    errorMessage: 'Hubo un problema.'
                });

            }

            // INSERT NEW ADMIN USER INTO THE DB

            const newAdmin = await db.query('INSERT INTO admins (admin_username, admin_email, admin_password, admin_token) VALUES ($1, $2, $3, $4)', [username, email, hash, token]);

            // CHECK IF THE ADMIN USER WAS CREATED

            if (newAdmin.rowCount === 0){

                return res.status(500).json({
                    statusMessage: 'failed',
                    errorMessage: 'Hubo un problema.'
                });

            }

            // IF THE NEW ADMIN USER WAS CREATED 

            return res.status(201).json({
                statusMessage: 'success'
            });

        })
        
    }
    catch(error){
        
        // IF THERE IS AN ERROR 
        
        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'Hubo un problema.'
        });

    }

})

// ROUTE TO LOGIN ADMIN IN THE TRADITIONAL WAY

Router.post('/login', async (req, res)=>{

    try{

        // GET ADMIN INFORMATION FROM BODY

        const {username, password} = req.body;

        // GET ADMIN INFORMATION FROM DB

        const dbAdmin = await db.query('SELECT admin_password, admin_token FROM admins WHERE admin_username = $1', [username]);

        // CHECK IF THE ADMIN USER EXIST

        if (dbAdmin.rowCount === 0){

            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'Hubo un problema.'
            });

        }

        // COMPARE ADMIN PASSWORD WITH DB PASSWORD

        bcrypt.compare(password,  dbAdmin.rows[0].admin_password, (error, result)=>{

            // IF THERE IS AN ERROR

            if (error){

                return res.status(500).json({
                    statusMessage: 'failed',
                    errorMessage: 'Hubo un problema.'
                });

            }

            // IF THE PASSWORD IS CORRECT

            if (result){

                res.cookie('CHPE_AALO21', dbAdmin.rows[0].admin_token, {
                    httpOnly: true,
                    sameSite: true,
                    signed: true,
                    secure: process.env.NODE_ENV === 'DEVELOPMENT' ? false : true,
                    maxAge: 7 * 60 *60 * 1000
                });

                return res.status(200).json({
                    statusMessage: 'success'
                })
            }

            // IF THE PASSWORD IS INCORRECT

            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'Hubo un problema.'
            });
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

// ROUTE TO AUTO LOGIN ADMIN

Router.post('/login/cookies', async (req, res)=>{

    try{

        const adminToken = req.signedCookies.CHPE_AALO21;

        // CHECK IF ADMINTOKEN CORRESPONDS TO THE DB.ADMINTOKEN

        const checkAdminToken = await db.query('SELECT admin_username FROM admins WHERE admin_token = $1', [adminToken]);

        // IF THE TOKEN IS INCORRECT

        if (checkAdminToken.rowCount === 0){

            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'Hubo un problema.'
            });

        }

        // IF THE TOKEN IS CORRECT

        return res.status(200).json({
            statusMessage: 'success',
            adminInfo: checkAdminToken.rows[0].admin_username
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

// ROUTE TO LOGOUT ADMIN

Router.post('/logout', async (req, res)=>{ 

    try{

        // DELETE COOKIE

        res.clearCookie('CHPE_AALO21');

        // IF THE COOKIE WAS DELETED

        return res.status(200).json({
            statusMessage: 'success'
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

// ROUTE TO GET ALL INFORMATION FOR THE ADMIN DASHBOARD

Router.get('/dashboard', async (req, res)=>{

    try{

        // GET THE LENGTH OF WORKERS, USERS, AND REVIEWS

        const getCountWorkers = await db.query('SELECT COUNT(worker_id) FROM workers');
        const getCountUsers = await db.query('SELECT COUNT(user_id) FROM users');
        const getCountReviews = await db.query('SELECT COUNT(review_id) FROM reviews');

        // GET THE LAST 10 NEW USERS AND WORKERS

        const getLastUsers = await db.query('SELECT user_name, user_last_name, user_email, user_phone_number, user_create_at FROM users ORDER BY user_create_at DESC LIMIT 10');
        const getLastWorkers = await db.query('SELECT worker_name, worker_last_name, worker_phone_number FROM workers ORDER BY worker_create_at DESC LIMIT 10');

        return res.status(200).json({
            statusMessage: 'success',
            allInfo: [{
                countWorkers: getCountWorkers.rows,
                countUsers: getCountUsers.rows,
                countReviews: getCountReviews.rows,
                lastUsers: getLastUsers.rows,
                lastWorkers: getLastWorkers.rows 
            }]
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

// ROUTE TO GET ALL THE WORKERS

Router.get('/dashboard/workers', async (req, res)=>{

    try{

        // GET ALL THE WORKERS FROM THE DB

        const getAllWorkers = await db.query('SELECT worker_id, worker_name, worker_last_name, worker_phone_number, worker_create_at FROM workers');

        // CHECK IF THERE ARE WORKERS

        if (getAllWorkers.rowCount === 0){
                
            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'Hubo un problema.'
            });
    
        }

        // IF THERE ARE WORKERS

        return res.status(200).json({
            statusMessage: 'success',
            allWorkers: getAllWorkers.rows
        })

    }
    catch(error){
        
        // IF THERE IS AN ERROR

        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'Hubo un problema.'
        })

    }

});

// ROUTE TO GET ALL PROFESSIONS FOR THE ADMIN PROFESSIONS SEARCHBAR  // admin role

Router.get('/create/worker/searchbar', async (req, res)=>{

    try{

        // GET ALL THE PROFESSIONS FOR THE PROFESSIONS SEARCHBAR FROM DB

        const getSearchbarProfessions = await db.query('SELECT profession, profession_root_name, profession_group_family from professions ORDER BY profession_counter DESC');

        //  CHECK THAT getSearchbarProfessions.length != 0

        if (getSearchbarProfessions.rowCount === 0){

            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'No Content'
            });

        }

        // RETURNING DATA OF getSearchbarProfessions 

        return res.status(200).json({
            statusMessage: 'success',
            searchbarProfessions: getSearchbarProfessions.rows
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

// ROUTE TO GET ALL THE GROUPS FOR WORKERS CREATION

Router.get('/create/worker/groups', async (req, res)=>{

    try{

        const getAllGroups = await db.query('SELECT group_name FROM groups');

        // CHECK IF THERE ARE GROUPS

        if (getAllGroups.rowCount === 0){

            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'Hubo un problema. Vuelve a intentarlo más tarde.'
            })

        }

        return res.status(200).json({
            statusMessage: 'success',
            allGroups: getAllGroups.rows
        })

    }
    catch(error){

        // IF THERE IS AN ERROR

        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'Hubo un problema. Vuelve a intentarlo más tarde.'
        })

    }

});

// ROUTE TO CREATE A NEW WORKER

Router.post('/create/worker', upload.single('image'), async (req, res)=>{
    
    try{

        // GET ALL THE WORKER INFO AND DECLARE VARIABLES

        const {name, lastName, dni, phoneNumber, description, sex, professions, accountType, groups} = JSON.parse(req.body.data);
        let worker_professions = [];
        let worker_groups = [];
        const file = req.file;
        let filePath = 'u';

        // GET ALL THE WORKER PROFESSIONS

        for (let index = 0; index < professions.length; index++) {

            worker_professions.push(professions[index].value);

        }

        // GET ALL THE WORKER GROUPS

        for (let index = 0; index < groups.length; index++) {
                
            worker_groups.push(groups[index].value);
    
        }

        // GET THE WORKER AVATAR

        if (file){

            // SAVING THE IMG ON S3 BUCKET

            const uploadingFile = await uploadWorkerAvatar(file);
            filePath = uploadingFile.Location;
            await unlinkFile(file.path);

        }

        // INSERT NEW WORKER ON THE DB

        const newWorker = await db.query('INSERT INTO workers (worker_name, worker_last_name, worker_sex, worker_dni, worker_phone_number, worker_description, worker_professions, worker_avatar, worker_public_profile, worker_in_group, worker_groups) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING worker_id', [name, lastName, sex, dni, phoneNumber, description, worker_professions, filePath, accountType, worker_groups.length > 0 ? true : false, worker_groups]);

        // CHECK IF THE WORKER WAS CREATED

        if (newWorker.rowCount === 0){
                
            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'Hubo un problema. Vuelve a intentarlo más tarde.'
            })
    
        }

        // UPDATING OR ADDING PROFESSIONS

        professions.forEach(async profession => {

            const updatingProfession = await db.query('UPDATE professions SET profession_counter = profession_counter + 1 WHERE profession = $1', [profession.value]);

            if (updatingProfession.rowCount === 0){
                
                // creating a new profession
                const newProfession = await db.query('INSERT INTO professions (profession, profession_root_name, profession_group_family) VALUES ($1,$2, $3)', [profession.value, profession.profession_root_name, profession.profession_group_family]);

                if (newProfession.rowCount  === 0){
                    return res.status(400).json({
                        statusMessage: 'failed',
                        errorMessage: 'Hubo un problema. Vuelve a intentarlo más tarde.'
                    })
                }
            }

        }
        );

        // IF THE WORKER AND THE PROFESSIONS WERE CREATED

        return res.status(200).json({
            statusMessage: 'success'
        })


    }
    catch(error){
        
        console.log(error.message)
        // IF THERE IS AN ERROR

        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'Hubo un problema. Vuelve a intentarlo más tarde.'
        })

    }


})

// ROUTE TO GET WORKER INFORMATION FOR EDITING

Router.get('/worker/edit/:worker_id', async (req, res)=>{

    try{

        // GET WORKER ID FROM PARAMS

        const {worker_id} = req.params;

        // GET WORKER INFORMATION FROM DB

        const getWorkerInfo = await db.query('SELECT worker_name, worker_last_name, worker_sex, worker_dni, worker_phone_number, worker_description, worker_professions, worker_public_profile, worker_groups FROM workers WHERE worker_id = $1', [worker_id]);

        // CHECK IF THERE IS A WORKER

        if (getWorkerInfo.rowCount === 0){

            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'Hubo un problema. Vuelve a intentarlo más tarde.'
            })

        }

        // IF THERE IS A WORKER

        return res.status(200).json({
            statusMessage: 'success',
            workerInfo: getWorkerInfo.rows
        })


    }
    catch(error){

        // IF THERE IS AN ERROR

        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'Hubo un problema. Vuelve a intentarlo más tarde.'
        })
    
    }

});

// ROUTE TO EDIT WORKER INFORMATION

Router.put('/worker/edit/:worker_id', upload.single('image'), async (req, res)=>{

    try{

        const {worker_id} = req.params;
        const {name, lastName, dni, phoneNumber, description, sex, professions, accountType, groups} = JSON.parse(req.body.data);
        let worker_professions = [];
        let worker_groups = [];
        const file = req.file;
        

        const getWorkerInfo = await db.query('SELECT worker_professions, worker_groups, worker_avatar FROM workers WHERE worker_id = $1', [worker_id]);

        // CHECK IF THERE IS A WORKER

        if (getWorkerInfo.rowCount === 0){

            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'Hubo un problema. Vuelve a intentarlo más tarde.'
            })

        }

        let filePath = getWorkerInfo.rows[0].worker_avatar;

        // GET ALL THE WORKER PROFESSIONS

        for (let index = 0; index < professions.length; index++) {
                
            worker_professions.push(professions[index].value);

        }

        // GET ALL THE WORKER GROUPS

        for (let index = 0; index < groups.length; index++) {
                    
            worker_groups.push(groups[index].value);
        
        }

        // CHECK IF THERE IS A NEW WORKER AVARTAR

        if (file){

            // SAVING THE IMG ON S3 BUCKET

            const uploadingFile = await uploadWorkerAvatar(file);
            filePath = uploadingFile.Location;
            await unlinkFile(file.path);

        }

        // REVIEW PROFESSIONS

        if (JSON.stringify(getWorkerInfo.rows[0].worker_professions) !== JSON.stringify(worker_professions)){

            // DELETE OLD PROFESSIONS

            for (let index = 0; index < getWorkerInfo.rows[0].worker_professions.length; index++) {

                const deletingProfession = await db.query('UPDATE professions SET profession_counter = profession_counter - 1 WHERE profession = $1', [getWorkerInfo.rows[0].worker_professions[index]]);

                if (deletingProfession.rowCount === 0){

                    return res.status(400).json({
                        statusMessage: 'failed',
                        errorMessage: 'Hubo un problema. Vuelve a intentarlo más tarde.'
                    })

                }



            }

            // ADD NEW PROFESSIONS

            for (let index = 0; index < professions.length; index++) {

                const addingProfession = await db.query('UPDATE professions SET profession_counter = profession_counter + 1 WHERE profession = $1', [professions[index].value]);

                if (addingProfession.rowCount === 0){

                    const createProfession = await db.query('INSERT INTO professions (profession, profession_root_name, profession_group_family) VALUES ($1,$2, $3)', [profession[index].value, profession[index].profession_root_name, profession[index].profession_group_family]);

                    if (createProfession.rowCount === 0){

                        return res.status(400).json({
                            statusMessage: 'failed',
                            errorMessage: 'Hubo un problema. Vuelve a intentarlo más tarde.'
                        })

                    }

                }

            }

        }
        

        // UPDATE WORKER

        const updateWorker = await db.query('UPDATE workers SET worker_name = $1, worker_last_name = $2, worker_sex = $3, worker_dni = $4, worker_phone_number = $5, worker_description = $6, worker_professions = $7, worker_avatar = $8, worker_public_profile = $9, worker_in_group = $10, worker_groups = $11 WHERE worker_id = $12', [name, lastName, sex, dni, phoneNumber, description, worker_professions, filePath, accountType, worker_groups.length > 0 ? true : false, worker_groups, worker_id]);

        // CHECK IF THE WORKER WAS UPDATED

        if (updateWorker.rowCount === 0){

            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'Hubo un problema. Vuelve a intentarlo más tarde.'
            })

        }

        // IF THE WORKER WAS UPDATED

        await db.query('DELETE FROM professions WHERE profession_counter = 0');

        // DELETE OLD WORKER AVATAR

        await deleteWorkerAvatar(getWorkerInfo.rows[0].worker_avatar);

        return res.status(200).json({
            statusMessage: 'success'
        })

    }
    catch(error){

        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'Hubo un problema. Vuelve a intentarlo más tarde.'
        })
        
    }

});

// ROUTE TO DELETE A WORKER

Router.delete('/worker/delete/:worker_id', async (req, res)=>{

    try{

        // GET WORKER ID FROM PARAMS

        const {worker_id} = req.params;

        // GET WORKER INFORMATION FROM DB

        const getWorkerInfo = await db.query('SELECT worker_id, worker_professions FROM workers WHERE worker_id = $1', [worker_id]);

        // CHECK IF THERE IS A WORKER

        if (getWorkerInfo.rowCount === 0){

            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'Hubo un problema. Vuelve a intentarlo más tarde.'
            })

        }


        // DELETE WORKER

        const deleteWorker = await db.query('DELETE FROM workers WHERE worker_id = $1', [worker_id]);

        // CHECK IF THE WORKER WAS DELETED

        if (deleteWorker.rowCount === 0){

            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'Hubo un problema. Vuelve a intentarlo más tarde.'
            })

        }

        // DELETE WORKER PROFESSIONS

        for (let index = 0; index < getWorkerInfo.rows[0].worker_professions.length; index++) {

            const deletingProfession = await db.query('UPDATE professions SET profession_counter = profession_counter - 1 WHERE profession = $1', [getWorkerInfo.rows[0].worker_professions[index]]);

            if (deletingProfession.rowCount === 0){

                return res.status(400).json({
                    statusMessage: 'failed',
                    errorMessage: 'Hubo un problema. Vuelve a intentarlo más tarde.'
                })

            }

        }

        // DELETE ALL PROFESSION WITH COUNTER = 0

        await db.query('DELETE FROM professions WHERE profession_counter = 0');

        // DELETE WORKER AVATAR

        await deleteWorkerAvatar(getWorkerInfo.rows[0].worker_avatar);

        // DELETE WORKER REVIEWS 

        const deleteWorkerReviews = await db.query('DELETE FROM reviews WHERE review_worker_id = $1', [worker_id]);

        // CHECK IF THE WORKER REVIEWS WERE DELETED

        if (deleteWorkerReviews.rowCount === 0){

            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'Hubo un problema. Vuelve a intentarlo más tarde.'
            })

        }

        // IF THE WORKER WAS DELETED

        return res.status(200).json({
            statusMessage: 'success'
        })


    }
    catch(error){

        // IF THERE IS AN ERROR

        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'Hubo un problema. Vuelve a intentarlo más tarde.'
        })

    }

});

// ROUTE TO GET ALL THE USERS

Router.get('/dashboard/users', async (req, res)=>{

    try{

        const getAllUsers = await db.query('SELECT user_id, user_name, user_last_name, user_email, user_phone_number, user_create_at FROM users');

        // CHECK IF THERE ARE USERS

        if (getAllUsers.rowCount === 0){

            return res.status(400).json({
                statusMessage: 'failed',
                message: 'Hubo un problema. Vuelve a intentarlo más tarde.'
            })

        }

        // IF THERE ARE USERS

        return res.status(200).json({
            statusMessage: 'success',
            allUsers: getAllUsers.rows
        })


    }
    catch(error){

        // IF THERE IS AN ERROR

        return res.status(400).json({
            statusMessage: 'failed',
            message: 'Hubo un problema.'
        })

    }

});

// ROUTE TO DELETE A USER

Router.delete('/user/delete/:user_id', async (req, res)=>{

    try{

        const {user_id} = req.params;

        const deleteUser = await db.query('DELETE FROM users WHERE user_id = $1', [user_id]);

        // CHECK IF THE USER WAS DELETED

        if (deleteUser.rowCount === 0){
                
            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'Hubo un problema.'
            })

        }

        // UPDATE WORKERS RATINGS

        const getAllUserReviews = await db.query('SELECT review_rating, review_worker_id FROM reviews WHERE review_worker_id = $1', [user_id]);

        // CHECK IF THERE ARE REVIEWS

        if (getAllUserReviews.rowCount === 0){

            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'Hubo un problema.'

            })

        }

        for (let index = 0; index < getAllUserReviews.rows.length; index++) {

            const getWorkerRating = await db.query('SELECT worker_rating FROM workers WHERE worker_id = $1', [getAllUserReviews.rows[index].review_worker_id]);

            // CHECK IF THERE IS A WORKER

            if (getWorkerRating.rowCount === 0){

                return res.status(400).json({
                    statusMessage: 'failed',
                    errorMessage: 'Hubo un problema.'
                })

            }

            const getWorkerReviews = await db.query('SELECT review_id FROM reviews WHERE review_worker_id = $1', [getAllUserReviews.rows[index].review_worker_id]);

            // CHECK IF THERE ARE REVIEWS

            if (getWorkerReviews.rowCount === 0){

                return res.status(400).json({
                    statusMessage: 'failed',
                    errorMessage: 'Hubo un problema.'
                })
                
            }

            // IF THE WORKER HAS ONLY ONE REVIEW

            if (getWorkerReviews.rowCount === 1){

                const updateWorkerRating = await db.query('UPDATE workers SET worker_rating = $1 WHERE worker_id = $2', [0, getAllUserReviews.rows[index].review_worker_id]);

                // CHECK IF THE WORKER RATING WAS UPDATED

                if (updateWorkerRating.rowCount === 0){

                    return res.status(400).json({
                        statusMessage: 'failed',
                        errorMessage: 'Hubo un problema.'
                    })

                }

                continue;

            }


            let newWorkerRating = (getWorkerRating.rows[0].worker_rating * getWorkerReviews.rowCount - getAllUserReviews.rows[index].review_rating) / (getWorkerReviews.rowCount - 1);

            const updateWorkerRating = await db.query('UPDATE workers SET worker_rating = $1 WHERE worker_id = $2', [newWorkerRating, getAllUserReviews.rows[index].review_worker_id]);

            // CHECK IF THE WORKER RATING WAS UPDATED

            if (updateWorkerRating.rowCount === 0){
                    
                return res.status(400).json({
                    statusMessage: 'failed',
                    errorMessage: 'Hubo un problema.'
                })
                    
            }


        }

        // DELETE USER REVIEWS

        const deleteUserReviews = await db.query('DELETE FROM reviews WHERE review_user_id = $1', [user_id]);

        // CHECK IF THE USER REVIEWS WERE DELETED

        if (deleteUserReviews.rowCount === 0){

            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'Hubo un problema.'

            })

        }
        
        // IF THE USER WAS DELETED

        return res.status(200).json({
            statusMessage: 'success'
        })


    }
    catch(error){

        // IF THERE IS AN ERROR

        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'Hubo un problema.'
        })

    }

});

// ROUTE TO GET ALL THE REVIEWS

Router.get('/dashboard/reviews', async (req, res)=>{

    try{

        const getAllReviews = await db.query('SELECT user_name, user_last_name, worker_name, worker_last_name, review_id, review_description, review_rating FROM reviews INNER JOIN users ON user_id = review_user_id INNER JOIN workers ON worker_id = review_worker_id');

        // CHECK IF THERE ARE REVIEWS

        if (getAllReviews.rowCount === 0){

            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'Hubo un problema.'
            })

        }

        // GET WORKER AND USER INFORMATION
        


        // IF THERE ARE REVIEWS

        return res.status(200).json({
            statusMessage: 'success',
            allReviews: getAllReviews.rows
        })


    }
    catch(error){

        // IF THERE IS AN ERROR

        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'Hubo un problema.'
        })

    }

});

// ROUTE TO DELETE A REVIEW

Router.delete('/review/delete/:review_id', async (req, res)=>{

    try{

        const {review_id} = req.params;

        const deleteReview = await db.query('DELETE FROM reviews WHERE review_id = $1', [review_id]);

        // CHECK IF THE REVIEW WAS DELETED

        if (deleteReview.rowCount === 0){

            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'Hubo un problema.'
            })

        }

        // IF THE REVIEW WAS DELETED

        return res.status(200).json({
            statusMessage: 'success'
        })

    }
    catch(error){

        // IF THERE IS AN ERROR

        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'Hubo un problema.'
        })

    }

});

module.exports = Router;