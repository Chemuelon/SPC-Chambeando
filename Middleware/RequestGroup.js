// importing modules, packages and files

const nodemailer = require('nodemailer');
require('dotenv').config();
const hbs = require('nodemailer-express-handlebars')
const css = require('nodemailer-juice')
const path = require('path')


async function sendRequestGroupEmail (user_name, user_last_name, admin_name, admin_last_name, admin_email, group_name, admin_request_group_link) {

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
        transporter.use('compile', css())

        // Building the email 
        let mailOptions = {
            from: `Chambeando <${process.env.CHAMBEANDO_EMAIL}>`,
            to: `${'renagarciavilela123@hotmail.com'}`,
            subject: 'Solicitud de acceso a grupo',
            template: 'requestgroup',
            context: {
                admin_name: admin_name,
                admin_last_name: admin_last_name,
                user_name: user_name,
                user_last_name: user_last_name,
                group_name: group_name,
                admin_request_group_link: admin_request_group_link,
            }
        }

        // sending mail
        await transporter.sendMail(mailOptions)
        return true

    }catch(error){

        return false
    }
}

module.exports.sendRequestGroupEmail = sendRequestGroupEmail;