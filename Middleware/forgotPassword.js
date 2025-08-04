// importing dependencias, packages and modules

const nodemailer = require('nodemailer');
require('dotenv').config();
const hbs = require('nodemailer-express-handlebars')
const path = require('path')



async function sendPasswordForgotEmail (user_email, user_reset_password_link) {

    const mailToField = `mailto:${user_email}`


    try{
        
        // creating transporter 

        let transporter = nodemailer.createTransport({

            service: 'gmail',
            auth: {
                user: process.env.CHAMBEANDO_EMAIL,
                pass: process.env.CHAMBEANDO_PASSWORD 
            },
        })
        const handlebarOptions = {
            viewEngine: {
                extName: '.html',
                partialsDir: path.resolve('./view'),
                defaultLayout: false,
            },
            viewPath: path.resolve('./view'),
            extName: '.handlebars'
        }
        transporter.use('compile', hbs(handlebarOptions))

        // Building the email 
        let mailOptions = {
            from: `Chambeando <${process.env.CHAMBEANDO_EMAIL}>`,
            to: `${user_email}`,
            subject: 'Restablece tu contraseña',
            template: 'forgotpassword',
            context: {
                mailToField: mailToField,
                user_reset_password_link: user_reset_password_link,
                user_email: user_email
            }
        }

        // sending mail
        await transporter.sendMail(mailOptions)
        return true

    }catch(error){

        return false
    }
}

module.exports.sendPasswordForgotEmail = sendPasswordForgotEmail;


