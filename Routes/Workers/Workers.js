// IMPORTING ALL MODULES AND PACKAGES 

const Router = require('express').Router();
const db = require('../../DB');
const multer = require('multer');
const fs = require('fs');
const util = require('util');
const unlinkFile = util.promisify(fs.unlink);
const upload = multer({ dest: 'uploads/' });
const { uploadWorkerAvatar, uploadWorkerWorks} = require('./../Admin/s3');

// ROUTE TO GET ALL THE WORKERS

Router.get('/', async (req, res)=>{

    try{

        // GET ALL THE WORKERS FROM THE DB

        const getAllWorkers = await db.query('SELECT worker_id, worker_name, worker_last_name, worker_rating, worker_professions, worker_avatar FROM workers WHERE worker_public_profile = $1 ORDER BY worker_rating DESC', [true]);

        // CHECKING THAT getAllWorkers.length != 0 

        if (getAllWorkers.rowCount === 0){

            return res.status(204).json({
                statusMessage: 'failed',
                errorMessage: 'No Content'
            });

        }

        // UPDATE worker_services TO A LIMIT OF 4 SERVICES

        for (let index = 0; index < getAllWorkers.rows.length; index++) {

            if (getAllWorkers.rows[index].worker_services.length > 4){

                getAllWorkers.rows[index].worker_services = getAllWorkers.rows[index].worker_services.slice(0,4);
                getAllWorkers.rows[index].worker_services.push('...');

            }

        }

        // RETURNING THE DATA OF getAllWorkers 

        return res.status(200).json({
            statusMessage: 'success',
            allWorkers: getAllWorkers.rows
        });

    }
    catch(error){
        
        // IF THERE IS AN ERROR
        
        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'Hubo un problema.',
            error: error.message
        });
    }


});

// ROUTE TO GET ALL THE WORKERS FILTER BY PROFESSION

Router.get('/search/:service', async (req, res)=>{

    try{

        // GET ALL WORKERS FILTER BY A SPECIFIC PROFESSIONS FROM DB

        const {service} = req.params;

        const getFilterWorkers = await db.query('SELECT worker_id, worker_name, worker_last_name, worker_rating, worker_services, worker_avatar FROM workers where $1 = ANY(worker_services) AND worker_public_profile = $2', [service, true]);

        // CHECK THAT getFilterWorkers.length != 0

        if (getFilterWorkers.rowCount === 0){

            return res.status(204).json({
                statusMessage: 'failed',
                errorMessage: 'No Content'
            });

        }

        // UPDATE worker_services TO A LIMIT OF 4 SERVICES

        for (let index = 0; index < getFilterWorkers.rows.length; index++) {

            if (getFilterWorkers.rows[index].worker_services.length > 4){

                getFilterWorkers.rows[index].worker_services = getFilterWorkers.rows[index].worker_services.slice(0,4);
                getFilterWorkers.rows[index].worker_services.push('...');

            }

        }

        // RETURNING THE DATA OF getFilterWorkers 
        
        return res.status(200).json({
            statusMessage:'success',
            filterWorkers: getFilterWorkers.rows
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


// ROUTE TO GET WORKER INFORMATION

Router.get('/search/worker/:id', async (req,res)=>{

    try{

        // GET WORKER PERSONAL INFORMATION FROM DB

        const {id} = req.params;
        const getWorkerInfo = await db.query('SELECT worker_id, worker_name, worker_last_name, worker_description, worker_phone_number, worker_avatar FROM workers WHERE worker_id = $1', [id]);

        //CHEKING THAT getWorkerInfo.length =! 0

        if (getWorkerInfo.rowCount === 0){

            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'No Content'
            });

        }

        // GET WORKER REVIEWS FROM DB

        const getWorkerReviews = await db.query('SELECT user_name, user_last_name, review_description, review_rating FROM reviews INNER JOIN users ON user_id = review_user_id WHERE review_worker_id = $1', [id]);

        // CHECKING THAT getWorkerReviews.length != 0

        if (getWorkerReviews.rowCount === 0){

            return res.status(400).json({
                statusMessage: 'failed',
                errorMessage: 'No Content'
            });

        }

        // RETURNING DATA OF getWorkerInfo AND getWorkerReviews

        return res.status(200).json({
            statusMessage:'success',
            worker: getWorkerInfo.rows[0],
            workerReviews: getWorkerReviews.rows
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



// ROUTE TO GET THE REVIEWS OF A SPECIFIC WORKER

Router.get('/worker/review/:id', async (req, res)=>{

    // GET THE WORKER ID 
    const {id} = req.params;

    try{

        // GET WORKER REVIEWS 

        const getWorkerReviews = await db.query('SELECT user_name, user_last_name, review_description, review_rating FROM reviews INNER JOIN users ON user_id = review_user_id WHERE review_worker_id = $1', [id]);

        // RETURN DATA OF WORKER REVIEWS

        return res.status(200).json({
            statusMessage: 'success',
            workerReviews: getWorkerReviews.rows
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

// ROUTE TO VALIDATE IF A WORKER EXISTS TO CREATE THE REVIEWS

Router.get('/search/worker/validate/:id', async (req, res)=>{

    try{

        // VALIDATE IF A WORKER EXISTS LOOKING IN THE DB

        const {id} = req.params;
        const checkWorker = await db.query('SELECT * FROM workers where worker_id = $1', [id]);

        // CHECK THAT checkWorker.length != 0 

        if (checkWorker.rowCount === 0){
            
            return res.status(404).json({
                statusMessage: 'failed',
                errorMessage: 'No Worker'
            });

        }

        // RETURNING DATA OF checkWorker 

        return res.status(200).json({
            statusMessage:'success',
            filterWorkers: checkWorker.rows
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

// ROUTE TO GET WORKER INFORMATION FOR PROFILE

Router.get('/profile/:worker_id', async (req, res)=>{

    try{

        const { worker_id } = req.params;

        const workerProfile = await db.query('SELECT worker_name, worker_last_name, worker_sex, worker_dni, worker_phone_number, worker_description, worker_services, worker_public_profile, worker_groups FROM workers WHERE worker_id = $1', [worker_id]);

        // IF THERE IS NO WORKER

        if(workerProfile.rows.length === 0){

            return res.status(404).json({
                statusMessage: 'failed',
                message: 'Worker not found'
            });

        }

        // IF THERE IS A WORKER

        return res.status(200).json({
            statusMessage: 'success',
            worker: workerProfile.rows[0]
        });

    }
    catch(error){

        // IF THERE IS AN ERROR

        return res.status(500).json({
            statusMessage: 'failed',
            message: 'Internal server error'
        });

    }

});

// ROUTE TO SAVE WORKER INFORMATION FOR PROFILE

Router.put('/profile/:worker_id', upload.any('files'), async (req, res)=>{

    try{

        const { worker_id } = req.params;
        const {phoneNumber, description, professions, accountType, workerAvatar} = JSON.parse(req.body.data);
        let worker_professions = [];
        let filesPaths = [];
        const files = req.files;


        const getWorkerInfo = await db.query('SELECT worker_name, worker_professions, worker_avatar FROM workers WHERE worker_id = $1', [worker_id]);

        let filePath = getWorkerInfo.rows[0].worker_avatar;

        // GET ALL THE WORKER PROFESSIONS

        for (let index = 0; index < professions.length; index++) {
                
            worker_professions.push(professions[index].value);

        }

        if (workerAvatar){

            // SAVING THE IMG ON S3 BUCKET

            const uploadingFile = await uploadWorkerAvatar(files[0]);
            filePath = uploadingFile.Location;
            await unlinkFile(file[0].path);
            files.pop();

        }

        if (files){

            // SAVING THE IMG ON S3 BUCKET

            for (let index = 0; index < files.length; index++) {

                const uploadingFiles = await uploadWorkerWorks(worker_id, getWorkerInfo.rows[0].worker_name, files[index]);
                filesPaths.push(uploadingFiles.Location);
                await unlinkFile(files[index].path);

            }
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

        // UPDATE WORKER INFO

        const workerProfile = await db.query('UPDATE workers SET worker_phone_number = $1, worker_description = $2, worker_professions = $3, worker_public_profile = $4 WHERE worker_id = $5 RETURNING worker_id', [phoneNumber, description, professions, accountType, worker_id]);

        // IF THERE IS NO WORKER

        if(workerProfile.rowCount === 0){

            return res.status(500).json({
                statusMessage: 'failed',
                message: 'Internal server error'
            });

        }

        await db.query('DELETE FROM professions WHERE profession_counter = 0');

        // IF THERE IS A WORKER

        return res.status(200).json({
            statusMessage: 'success'
        });

    }
    catch(error){

        // IF THERE IS AN ERROR
        console.log(error.message)
        return res.status(500).json({
            statusMessage: 'failed',
            message: 'Internal server error'
        });

    }

});

//EXPORTING ROUTER TO USE IN THE SERVER

module.exports = Router;