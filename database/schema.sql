-- Student Management API schema
-- Field set follows the Week 2 React student form (studentId, fullName, email,
-- phone, course, year) so the frontend can switch from localStorage to this API.

CREATE DATABASE IF NOT EXISTS student_management
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE student_management;

CREATE TABLE IF NOT EXISTS students (
  id          INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  student_id  VARCHAR(20)      NOT NULL,
  full_name   VARCHAR(100)     NOT NULL,
  email       VARCHAR(150)     NOT NULL,
  phone       VARCHAR(20)      NULL,
  course      VARCHAR(100)     NOT NULL,
  year        TINYINT UNSIGNED NOT NULL,
  created_at  TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP
                               ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_students_email (email),
  UNIQUE KEY uq_students_student_id (student_id),
  CONSTRAINT chk_students_year CHECK (year BETWEEN 1 AND 4)
) ENGINE=InnoDB;
