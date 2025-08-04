// IMPORTING ALL MODULES AND PACKAGES 

const Router = require('express').Router();
const db = require('../../DB');


// ROUTE TO GET ALL PROFESSIONS

Router.get('/', async (req, res)=>{

    try{

        // GET ALL PROFESSIONS FROM DB

        const getAllServices = await db.query('SELECT service_name from services WHERE service_public_profile = true');

        // CHECK THAT getAllProfessions.length != 0

        if (getAllServices.rowCount === 0){

            return res.status(204).json({
                statusMessage: 'failed',
                errorMessage: 'No Content'
            });

        }

        // RETURNING DATA OF getAllProfessions

        return res.status(200).json({
            statusMessage: 'success',
            allServices: getAllServices.rows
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

Router.get('/searchbar/main', async (req, res)=>{

    try{

        // GET THE FIVE PROFESSIONS WITH THE HIGHEST NUMBER OF WORKERS FROM DB

        const getMainServices = await db.query('SELECT service_name FROM services ORDER BY service_counter DESC LIMIT 5');

        // CHECK THAT getMainProfessions.length != 0

        if (getMainServices.rowCount === 0){

            return res.status(204).json({
                statusMessage: 'failed',
                errorMessage: 'No Content'
            });

        }

        // RETURNING DATA OF getMainProfessions

        return res.status(200).json({
            statusMessage: 'success',
            mainServices: getMainServices.rows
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

// ROUTE TO RETURN THE SERVICE BASED ON THE USER QUERY 

Router.get('/searchbar/:service', async (req, res)=>{

    try{

        const {service} = req.params;
        const services = [];

        const getServices = await db.query('SELECT service_name, service_root_name, service_keywords from services ORDER BY service_counter DESC');

        // CHECK THAT getServices.length != 0

        if (getServices.rowCount === 0){

            return res.status(204).json({
                statusMessage: 'failed',
                errorMessage: 'No Content'
            });

        }

        // ASK IF ROOT NAME OF A SERVICE MATCHES USING REGEX

        for(let i = 0; i < getServices.rows.length; i++) {

            
            let regex = new RegExp(`^${service}`,'iu');

            // CHECK IF QUERY IS AT THE START OF THE FULL NAME

            if(regex.test(getServices.rows[i]['service_name'])){

                services.push(getServices.rows[i]);
                continue;

            }

            // CHECK IF QUERY IS AT THE START OF ROOT NAME

            if(regex.test(getServices.rows[i]['service_root_name'])){

                services.push(getServices.rows[i]);
                continue

            }

            // CHECK IF ROOT NAME IS INSIDE THE QUERY

            if(service.match(new RegExp(getServices.rows[i]['service_root_name'],'iu')) != null){

                services.push(getServices.rows[i]);

            }
        }

        // ASK IF IT MATCHES ANY KEYWORDS USING REGEX

        for(let i = 0; i < getServices.rows.length; i++) {

            for(let j = 0; j < getServices.rows[i]['service_keywords'].length; j++) {

                //CHECK IF QUERY IS AT THE START OF KEYWORD

                let regex = new RegExp(`^${service}`,'iu');

                if(regex.test(getServices.rows[i]['service_keywords'][j])){

                    if(!services.includes(getServices.rows[i])){

                        services.push(getServices.rows[i]);

                    }
                    break;
                }

                // CHECK IF KEYWORD IS INSIDE QUERY

                if(service.match(new RegExp(getServices.rows[i]['service_keywords'][j],'iu')) != null){

                    if(!services.includes(getServices.rows[i]['service_name'])){

                        services.push(getServices.rows[i]);

                    }
                    break;
                }
            }
        }

        res.status(200).json({
            statusMessage: 'success',
            services: services.slice(0, 7)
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

// ROUTE TO GET ALL THE PROFESSIONS FOR THE CATEGORIES VIEW

Router.get('/categories', async (req, res)=>{

    try{

        // GET ALL THE PROFESSIONS FOR THE CATEGORIES VIEW FROM DB
        const getAllCategories = await db.query('SELECT profession FROM professions');

        // CHECK THAT getAllCategories.length != 0

        if (getAllCategories.rowCount === 0){

            return res.status(204).json({
                statusMessage: 'failed',
                errorMessage: 'No Content'
            });

        }

        // RETURNING DATA OF getAllCategories

        return res.status(200).json({
            statusMessage: 'success',
            allCategories: getAllCategories.rows
        });

    }
    catch(error){

        // IF THERE IS AN ERROR

        return res.status(400).json({
            statusMessage: 'failed',
            errorMessage: 'Hubo un problema.'
        })

    }

});

//EXPORTING ROUTER TO USE IN THE SERVER

module.exports = Router;
