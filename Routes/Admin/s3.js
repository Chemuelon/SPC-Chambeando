const S3 = require('aws-sdk/clients/s3')
require('dotenv').config()
const fs = require('fs')
const bucketName = process.env.AWS_BUCKET_NAME 
const region = process.env.AWS_BUCKET_REGION 
const accessKeyId = process.env.AWS_ACCESS_KEY 
const secretAccessKey = process.env.AWS_SECRET_KEY 

// CREATING AN ACCESS TO AWS S3

const s3 = new S3({
    region,
    accessKeyId,
    secretAccessKey
    
})

// UPLOADING THE WORKER AVATAR TO AWS S3

function uploadWorkerAvatar(file){
    const fileStream = fs.createReadStream(file.path)

    const uploadParams = {
        Bucket: bucketName,
        Body: fileStream,
        Key: file.filename
    }

    return s3.upload(uploadParams).promise()
}

// DELETING THE WORKER AVATAR FROM AWS S3

function deleteWorkerAvatar(url){
    
    try{
    
        const deleteParams = {
            Bucket: bucketName,
            Key: url.slice(49)
        }

        return s3.deleteObject(deleteParams).promise();
    }
    catch(error){
        
        return ''

    }
    
}

// UPLOADING THE WORKER FILES TO AWS S3

function uploadWorkerWorks(worker_id, worker_name, file){

    const fileStream = fs.createReadStream(file.path);

    const uploadParams = {
        Bucket: bucketName,
        Body: fileStream,
        Key: `${worker_name}-${worker_id}/` + file.filename
    }

    return s3.upload(uploadParams).promise();

}



exports.uploadWorkerAvatar = uploadWorkerAvatar;
exports.deleteWorkerAvatar = deleteWorkerAvatar;
exports.uploadWorkerWorks = uploadWorkerWorks;
