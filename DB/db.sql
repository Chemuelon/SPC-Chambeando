-- CREATE DATABASE WITH THE FOLLOWING SETTINGS

CREATE DATABASE chambeando WITH
    ENCODING = 'utf8'
    TEMPLATE template0
    LC_COLLATE = 'es_ES.UTF-8'
    LC_CTYPE = 'es_ES.UTF-8';

-- CREATE TABLE WORKERS

CREATE TABLE workers (
    worker_id bigserial primary key not null,
    worker_name varchar(100) not null,
    worker_last_name varchar(100) not null,
    worker_sex varchar(50) not null,
    worker_dni int not null unique,
    worker_phone_number int unique not null
        check(worker_phone_number > 900000000),
    worker_rating numeric default 0 not null
        check(worker_rating >= 0 and worker_rating <=5),
    worker_description text not null,
    worker_professions text[] not null, -- ARRAY OF LENGTH 1 WITH MULTIPLE COMMAS
    worker_avatar text not null,
    worker_public_profile boolean not null, -- TO KNOW IS A WORKER IS ONLY DISPLAY IN A GROUP O IN THE MAIN VIEW
    worker_in_group boolean not null,
    worker_groups text[] null, -- AHORITA ESTA COMO WORKER GROUP
    worker_create_at timestamp default now()
);

-- CREATE TABLE PROFESSIONS

CREATE TABLE professions (
    profession_id bigserial primary key not null,
    profession varchar(200) not null,
    profession_counter int not null default 1,
    profession_root_name varchar(200) not null, -- USED IN THE SEARCH ALGORITHM
    profession_group_family varchar(200) not null -- USED IN THE SEARCH ALGORITHM
);

-- CREATE TABLE USERS

CREATE TABLE users (
    user_id bigserial primary key not null,
    user_name varchar(100) not null,
    user_last_name varchar(100) not null,
    user_sex varchar(100) not null,
    user_email varchar(200) not null unique,
    user_phone_number int unique not null
        check(user_phone_number > 900000000),
    user_sign_in_extra boolean not null, -- TO KNOW IF THE HAD SIGN IN WITH GOOGLE OR FACEBOOK -- change conditional google facebook
    user_password varchar(200) null,
    user_in_group boolean not null,
    user_groups text[] null,
    -- USER_GROUPS -- ARRAY THAT CONTAINS ALL THE GROUPS THAT A USER IS 
    user_create_at timestamp default now()
);

-- CREATE TABLE REVIEWS
CREATE TABLE reviews (
    review_id bigserial primary key not null,
    review_worker_id bigserial not null REFERENCES workers(worker_id),
    review_user_id bigserial not null REFERENCES users(user_id),
    review_description text not null,
    review_rating numeric not null
        check (review_rating >=1 and review_rating <= 5),
    review_create_at timestamp default now()
);

-- CREATE TABLE GROUPS
CREATE TABLE groups (
    group_id bigserial primary key not null,
    group_name varchar(100) not null unique,
    group_admin_id bigserial not null REFERENCES users(user_id),
    group_admin_name varchar(50) not null,
    group_admin_last_name varchar(50) not null,
    group_access_code varchar(20) not null unique,
    group_create_at timestamp default now()
);

-- CREATE TABLE PROFESSIONS FOR GROUPS

CREATE TABLE group_professions (
    group_profession_id bigserial primary key not null,
    group_profession varchar(200) not null,
    group_profession_counter int not null default 1,
    group_profession_root_name varchar(200) not null, -- USED IN THE SEARCH ALGORITHM
    group_profession_group_family varchar(200) not null, -- USED IN THE SEARCH ALGORITHM
    group_profession_groups text[] not null -- USE IN SEARCH BAR ALGORITHM (fusionado)!
);

-- CREATE TABLE ADMIN

CREATE TABLE admins (
    admin_id bigserial not null primary key,
    admin_username varchar(50) not null,
    admin_email varchar(200) unique not null,
    admin_password varchar(200) not null,
    admin_token varchar(100) not null unique,
    admin_create_at timestamp default now()
);

DROP TABLE workers;
DROP TABLE users;
DROP TABLE professions;
DROP TABLE reviews;
DROP TABLE groups;
DROP TABLE group_professions;
DROP TABLE admins;

SELECT * FROM workers;
SELECT * FROM users;
SELECT * FROM services;
SELECT * FROM professions; -- SE VA
SELECT * FROM service_families;
SELECT * FROM reviews;
SELECT * FROM groups;
SELECT * FROM group_professions; -- SE VA
SELECT * FROM admins;




SELECT * FROM users WHERE user_phone_number = 989444654;
UPDATE professions SET profession_counter = 7 WHERE profession_id = 5;

INSERT INTO reviews (review_worker_id, review_user_id, review_description, review_rating) VALUES (1, 18, 'Muy buen trabajador', 5);



---- 


INSERT INTO professions (
    profession, profession_counter, profession_root_name, profession_group_family
) VALUES
('Electricista', 34, 'electricista', 'servicios_tecnicos'),
('Plomero', 33, 'plomero', 'servicios_tecnicos'),
('Carpintero', 33, 'carpintero', 'servicios_tecnicos'),
('Pintor', 2, 'pintor', 'servicios_tecnicos');