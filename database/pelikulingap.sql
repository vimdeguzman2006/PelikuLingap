-- MySQL dump 10.13  Distrib 8.0.45, for Win64 (x86_64)
--
-- Host: 127.0.0.1    Database: pelikulingap_db
-- ------------------------------------------------------
-- Server version	8.0.45

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `activity_logs`
--

DROP TABLE IF EXISTS `activity_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `activity_logs` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int DEFAULT NULL,
  `action` varchar(100) NOT NULL,
  `details` varchar(500) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `activity_logs_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=288 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `activity_logs`
--

LOCK TABLES `activity_logs` WRITE;
/*!40000 ALTER TABLE `activity_logs` DISABLE KEYS */;
INSERT INTO `activity_logs` VALUES (1,1,'LOGIN','admin logged in','2026-11-16 11:07:57'),(2,1,'LOGIN','admin logged in','2026-11-16 11:26:41'),(3,1,'LOGIN','admin logged in','2026-11-16 11:27:03'),(4,2,'LOGIN','cashier logged in','2026-11-16 11:28:11'),(5,2,'LOGIN','cashier logged in','2026-11-16 11:28:18'),(6,2,'LOGIN','cashier logged in','2026-11-16 11:30:29'),(7,2,'BOOK_TICKETS','Reservation #1, 2 seat(s), total 600','2026-11-16 11:31:55'),(8,2,'COUNTER_SALE','Sale #1, total 810','2026-11-16 13:52:41'),(9,1,'LOGIN','admin logged in','2026-11-16 13:59:51'),(10,1,'LOGIN','admin logged in','2026-11-16 21:35:37'),(11,3,'REGISTER','New customer: lizholmes@outlook.com','2026-11-16 22:58:51'),(12,3,'LOGIN','customer logged in','2026-11-16 22:59:14'),(13,4,'REGISTER','New customer: adminn@pelikulingap.com','2026-11-16 23:01:14'),(14,4,'LOGIN','customer logged in','2026-11-16 23:02:15'),(15,1,'LOGIN','admin logged in','2026-11-16 23:02:41'),(16,2,'LOGIN','cashier logged in','2026-11-16 23:03:19'),(17,3,'LOGIN','customer logged in','2026-11-16 23:48:06'),(18,3,'BOOK_TICKETS','Reservation #3, 4 seat(s), total 1200','2026-11-16 23:53:35'),(19,2,'LOGIN','cashier logged in','2026-11-16 23:54:44'),(20,3,'LOGIN','customer logged in','2026-11-17 00:09:17'),(21,4,'LOGIN','customer logged in','2026-11-17 00:09:29'),(22,4,'BOOK_TICKETS','Reservation #4, 3 seat(s), total 1140','2026-11-17 00:10:11'),(23,4,'BOOK_TICKETS','Reservation #6, 4 seat(s), total 1520','2026-11-17 00:28:11'),(24,4,'BOOK_TICKETS','Reservation #7, 2 seat(s), total 760','2026-11-17 00:28:15'),(25,3,'LOGIN','customer logged in','2026-11-17 00:51:35'),(26,3,'CANCEL_RESERVATION','Reservation #3','2026-11-17 00:52:27'),(27,3,'LOGIN','customer logged in','2026-11-17 00:56:35'),(28,3,'BOOK_TICKETS','Reservation #8, 2 seat(s), total 760','2026-11-17 00:59:33'),(29,3,'CANCEL_RESERVATION','Reservation #8','2026-11-17 00:59:41'),(30,NULL,'REGISTER','New customer: nathanfielder@outlook.com','2026-11-17 01:06:45'),(31,NULL,'LOGIN','customer logged in','2026-11-17 01:06:58'),(32,2,'LOGIN','cashier logged in','2026-11-17 01:38:38'),(33,2,'BOOK_TICKETS','Reservation #9, 2 seat(s), total 700','2026-11-17 02:48:33'),(34,2,'BOOK_TICKETS','Reservation #11, 1 seat(s), total 350','2026-11-17 02:49:43'),(35,2,'COUNTER_SALE','Sale #2, total 1440','2026-11-17 02:51:32'),(36,2,'CANCEL_RESERVATION','Reservation #11','2026-11-17 02:52:17'),(37,2,'CANCEL_RESERVATION','Reservation #9','2026-11-17 02:52:19'),(38,2,'CANCEL_RESERVATION','Reservation #1','2026-11-17 02:52:22'),(39,3,'LOGIN','customer logged in','2026-11-17 02:53:21'),(40,3,'BOOK_TICKETS','Reservation #13, 2 seat(s), total 600','2026-11-17 02:53:32'),(41,2,'LOGIN','cashier logged in','2026-11-17 02:53:59'),(42,2,'COUNTER_SALE','Sale #3, total 360','2026-11-17 03:53:53'),(43,2,'CANCEL_SALE','Sale #3','2026-11-17 03:54:49'),(44,2,'CANCEL_SALE','Sale #2','2026-11-17 03:54:58'),(45,1,'LOGIN','admin logged in','2026-11-17 04:14:40'),(46,3,'LOGIN','customer logged in','2026-11-17 04:20:40'),(47,1,'LOGIN','admin logged in','2026-11-17 04:21:28'),(48,3,'LOGIN','customer logged in','2026-11-17 04:22:28'),(49,3,'BOOK_TICKETS','Reservation #14, 4 seat(s), total 1520','2026-11-17 04:22:58'),(50,1,'LOGIN','admin logged in','2026-11-17 04:23:17'),(51,3,'LOGIN','customer logged in','2026-11-17 21:12:31'),(52,2,'LOGIN','cashier logged in','2026-11-17 22:09:26'),(53,3,'LOGIN','customer logged in','2026-11-18 02:13:41'),(54,3,'BOOK_TICKETS','Reservation #15, 3 seat(s), total 1140','2026-11-18 02:13:52'),(55,1,'LOGIN','admin logged in','2026-11-18 02:16:14'),(56,2,'LOGIN','cashier logged in','2026-11-18 03:18:58'),(57,2,'COUNTER_SALE','Sale #4, total 2000','2026-11-18 03:20:01'),(58,2,'CANCEL_SALE','Sale #4','2026-11-18 03:20:22'),(59,2,'COUNTER_SALE','Sale #5, total 1290','2026-11-18 03:20:46'),(60,2,'CANCEL_SALE','Sale #5','2026-11-18 03:21:01'),(61,1,'LOGIN','admin logged in','2026-11-18 03:21:27'),(62,1,'RESTOCK_ITEM','PelikuLingap Tote Bag: added 2, stock is now 10','2026-11-18 03:22:56'),(63,1,'RESTOCK_ITEM','PelikuLingap Tote Bag: added 2, stock is now 12','2026-11-18 03:23:03'),(64,1,'EDIT_ITEM','Item #9: Alcohol (500ml)','2026-11-18 03:24:04'),(65,1,'RESTOCK_ITEM','Alcohol (500ml): added 6, stock is now 6','2026-11-18 03:25:26'),(66,2,'LOGIN','cashier logged in','2026-11-18 05:19:24'),(67,2,'COUNTER_SALE','Sale #6, total 1290','2026-11-18 05:21:25'),(68,1,'LOGIN','admin logged in','2026-11-18 05:39:48'),(69,1,'CANCEL_SALE','Sale #6. Reason: testing','2026-11-18 05:43:13'),(70,1,'LOGIN','admin logged in','2026-11-18 07:28:42'),(71,NULL,'REGISTER','New customer: billyevans@outlook.com','2026-11-18 07:50:58'),(72,NULL,'LOGIN','customer logged in','2026-11-18 07:51:08'),(73,1,'LOGIN','admin logged in','2026-11-18 07:51:22'),(74,1,'DELETE_USER','User #5: Nathan Fielder (nathanfielder@outlook.com)','2026-11-18 07:57:14'),(75,1,'DELETE_USER','User #6: Billy Evans (billyevans@outlook.com)','2026-11-18 07:57:16'),(76,7,'REGISTER','New customer: nathanfielder@outlook.com','2026-11-18 07:58:07'),(77,7,'LOGIN','customer logged in','2026-11-18 07:58:14'),(78,1,'LOGIN','admin logged in','2026-11-18 07:58:36'),(79,1,'RESTOCK_ITEM','Alcohol (500ml): added 2, stock is now 8','2026-11-18 09:03:56'),(80,3,'LOGIN','customer logged in','2026-11-18 09:17:19'),(81,2,'LOGIN','cashier logged in','2026-11-18 09:17:44'),(82,1,'LOGIN','admin logged in','2026-11-18 09:19:31'),(83,3,'LOGIN','customer logged in','2026-11-18 09:21:04'),(84,2,'LOGIN','cashier logged in','2026-11-18 09:31:56'),(85,1,'LOGIN','admin logged in','2026-11-18 09:34:29'),(86,3,'LOGIN','customer logged in','2026-11-19 08:11:40'),(87,3,'LOGIN','customer logged in','2026-11-19 08:14:17'),(88,3,'LOGIN','customer logged in','2026-11-19 08:15:04'),(89,3,'LOGIN','customer logged in','2026-11-19 08:17:09'),(90,2,'LOGIN','cashier logged in','2026-11-19 08:17:41'),(91,1,'LOGIN','admin logged in','2026-11-19 08:20:09'),(92,3,'LOGIN','customer logged in','2026-11-19 08:22:18'),(93,3,'LOGIN','customer logged in','2026-11-19 08:25:14'),(94,3,'LOGIN','customer logged in','2026-11-19 08:32:15'),(95,3,'LOGIN','customer logged in','2026-11-19 08:58:45'),(96,2,'LOGIN','cashier logged in','2026-11-19 08:59:57'),(97,1,'LOGIN','admin logged in','2026-11-19 09:00:27'),(98,3,'LOGIN','customer logged in','2026-11-19 09:02:08'),(99,1,'LOGIN','admin logged in','2026-11-19 09:05:08'),(100,3,'LOGIN','customer logged in','2026-11-19 10:06:21'),(101,3,'ADD_BIRTHDATE','Birthdate added to the account','2026-11-19 10:07:29'),(102,1,'LOGIN','admin logged in','2026-11-19 13:11:29'),(103,3,'LOGIN','customer logged in','2026-11-19 13:18:31'),(104,3,'LOGIN','customer logged in','2026-11-19 13:45:19'),(105,3,'LOGIN','customer logged in','2026-11-19 20:48:38'),(106,3,'LOGIN','customer logged in','2026-11-19 20:50:00'),(107,3,'PROFILE_UPDATED','Name or phone was updated','2026-11-19 20:51:53'),(108,3,'BIRTHDATE_CHANGED','Birthdate was changed','2026-11-19 20:55:23'),(109,1,'LOGIN','admin logged in','2026-11-19 20:55:43'),(110,3,'LOGIN','customer logged in','2026-11-19 20:58:51'),(111,3,'BOOK_TICKETS','Reservation #16, 2 seat(s), total 1140','2026-11-19 20:59:11'),(112,1,'LOGIN','admin logged in','2026-11-19 20:59:46'),(113,3,'LOGIN','customer logged in','2026-11-19 21:00:07'),(114,3,'PAYMENT_ADDED','Mastercard ending 4444','2026-11-19 21:02:55'),(115,3,'PAYMENT_ADDED','GCash ending 8860','2026-11-19 21:03:34'),(116,3,'PAYMENT_ADDED','Visa ending 1111','2026-11-19 21:05:07'),(117,7,'LOGIN','customer logged in','2026-11-19 21:06:44'),(118,7,'ADD_BIRTHDATE','Birthdate added to the account','2026-11-19 21:07:38'),(119,7,'ACCOUNT_DELETED','Customer deleted their account','2026-11-19 21:08:02'),(120,7,'ACCOUNT_RESTORED','Account restored: nathanfielder@outlook.com','2026-11-19 21:10:15'),(121,7,'LOGIN','customer logged in','2026-11-19 21:10:24'),(122,1,'LOGIN','admin logged in','2026-11-19 21:11:09'),(123,2,'LOGIN','cashier logged in','2026-11-19 22:12:32'),(124,3,'LOGIN','customer logged in','2026-11-19 22:13:20'),(125,2,'LOGIN','cashier logged in','2026-11-20 03:07:10'),(126,2,'COUNTER_SALE','Sale SNK-20261120-3THS, total 520','2026-11-20 03:07:21'),(127,3,'LOGIN','customer logged in','2026-11-20 03:08:04'),(128,1,'LOGIN','admin logged in','2026-11-20 03:23:47'),(129,1,'CREATE_USER','Cashier 1 (cashier1@pelikulingap.com)','2026-11-20 03:24:19'),(130,1,'USER_DEACTIVATED','Counter Cashier (cashier@pelikulingap.com)','2026-11-20 03:24:29'),(131,1,'LOGIN','admin logged in','2026-11-20 03:27:44'),(132,NULL,'LOGIN','cashier logged in','2026-11-20 03:28:13'),(133,1,'LOGIN','admin logged in','2026-11-20 03:28:26'),(134,1,'DELETE_USER','Cashier 1 (cashier1@pelikulingap.com)','2026-11-20 03:28:30'),(135,1,'CREATE_USER','Cashier 1 (cashier1@pelikulingap.com)','2026-11-20 03:28:59'),(136,1,'DELETE_USER','Cashier 1 (cashier1@pelikulingap.com)','2026-11-20 03:29:09'),(137,3,'LOGIN','customer logged in','2026-11-20 03:36:57'),(138,1,'LOGIN','admin logged in','2026-11-20 04:53:21'),(139,1,'LOGIN','admin logged in','2026-11-20 05:02:10'),(140,3,'LOGIN','customer logged in','2026-11-20 05:04:16'),(141,3,'BIRTHDATE_CHANGED','Birthdate was changed','2026-11-20 05:04:37'),(142,1,'LOGIN','admin logged in','2026-11-20 08:54:25'),(143,1,'USER_REACTIVATED','Counter Cashier (cashier@pelikulingap.com)','2026-11-20 08:54:33'),(144,1,'LOGIN','admin logged in','2026-11-21 11:39:22'),(145,1,'PASSWORD_CHANGED','Admin changed their own password','2026-11-21 11:41:01'),(146,3,'LOGIN','customer logged in','2026-11-21 11:42:56'),(147,3,'LOGIN','customer logged in','2026-11-21 11:43:10'),(148,3,'PASSWORD_CHANGED','Password was changed','2026-11-21 11:44:05'),(149,3,'PASSWORD_CHANGED','Password was changed','2026-11-21 11:45:39'),(150,3,'PASSWORD_CHANGED','Password was changed','2026-11-21 11:46:01'),(151,3,'LOGIN','customer logged in','2026-11-21 11:47:19'),(152,1,'LOGIN','admin logged in','2026-11-21 11:48:40'),(153,1,'LOGIN','admin logged in','2026-11-21 11:49:33'),(154,1,'LOGIN','admin logged in','2026-11-21 12:16:38'),(155,1,'PASSWORD_RESET','Counter Cashier (cashier@pelikulingap.com)','2026-11-21 12:17:36'),(156,2,'LOGIN','cashier logged in','2026-11-21 12:17:48'),(157,3,'LOGIN','customer logged in','2026-11-21 12:18:28'),(158,3,'LOGIN','customer logged in','2026-11-21 12:18:56'),(159,2,'LOGIN','cashier logged in','2026-11-21 12:20:15'),(160,1,'LOGIN','admin logged in','2026-11-21 12:21:03'),(161,1,'ADD_SHOWTIME','Showtime #20: You Can See Everything in Cinema 1 on 2026-11-21 at 21:30, price 450','2026-11-21 12:21:30'),(162,1,'ADD_SHOWTIME','Showtime #21: The Devil Wears Prada in Cinema 2 on 2026-11-21 at 21:30, price 350','2026-11-21 12:21:58'),(163,2,'LOGIN','cashier logged in','2026-11-21 12:22:10'),(164,1,'LOGIN','admin logged in','2026-11-21 12:22:56'),(165,3,'LOGIN','customer logged in','2026-11-21 12:34:22'),(166,1,'LOGIN','admin logged in','2026-11-21 12:35:21'),(167,3,'LOGIN','customer logged in','2026-11-21 22:42:49'),(168,10,'REGISTER','New customer: swiftivy429@gmail.com','2026-11-21 22:52:01'),(169,10,'LOGIN','customer logged in','2026-11-21 22:52:21'),(170,10,'PASSWORD_RESET_REQUESTED','A password reset code was requested','2026-11-21 22:53:41'),(171,10,'PASSWORD_RESET_DONE','Password was reset with an emailed code','2026-11-21 22:55:34'),(172,10,'LOGIN','customer logged in','2026-11-21 22:55:45'),(173,1,'LOGIN','admin logged in','2026-11-21 22:57:12'),(174,10,'LOGIN','customer logged in','2026-11-23 09:05:34'),(175,10,'LOGIN','customer logged in','2026-11-23 20:34:37'),(176,2,'LOGIN','cashier logged in','2026-11-24 00:06:32'),(177,1,'LOGIN','admin logged in','2026-11-24 00:06:53'),(178,2,'LOGIN','cashier logged in','2026-11-24 00:09:30'),(179,2,'COUNTER_SALE','Sale SNK-20261124-HMCQ, total 260','2026-11-24 00:09:44'),(180,1,'LOGIN','admin logged in','2026-11-24 00:10:04'),(181,10,'LOGIN','customer logged in','2026-11-24 00:13:00'),(182,1,'LOGIN','admin logged in','2026-11-24 00:13:11'),(183,1,'ADD_SHOWTIME','Showtime #22: Manila in the Claws of Light in Cinema 1 on 2026-11-24 at 10:30, price 350','2026-11-24 00:14:22'),(184,1,'EDIT_SHOWTIME','Showtime #22 Manila in the Claws of Light. film: Manila in the Claws of Light to Finding Nemo','2026-11-24 00:15:11'),(185,10,'LOGIN','customer logged in','2026-11-24 00:25:39'),(186,2,'LOGIN','cashier logged in','2026-11-24 00:28:53'),(187,10,'LOGIN','customer logged in','2026-11-24 00:29:20'),(188,10,'PAYMENT_ADDED','GCash ending 8860','2026-11-24 00:30:52'),(189,10,'BOOK_TICKETS','TKT-20261124-9XB3, 4 seat(s), total 1400, paid with GCash','2026-11-24 00:31:02'),(190,1,'LOGIN','admin logged in','2026-11-24 00:31:50'),(191,1,'ADD_HALL','Cinema 7: 5 rows x 5 seats (25 seats)','2026-11-24 00:34:05'),(192,1,'DELETE_HALL','Cinema 7 (hall #7)','2026-11-24 00:34:13'),(193,1,'ADD_SHOWTIME','Showtime #23: Manila in the Claws of Light in Cinema 2 on 2026-11-24 at 09:00, price 350','2026-11-24 00:34:58'),(194,1,'ADD_SHOWTIME','Showtime #24: Manila in the Claws of Light in Cinema 2 on 2026-11-24 at 15:00, price 350','2026-11-24 00:38:23'),(195,11,'LOGIN','superadmin logged in','2026-11-26 22:10:46'),(196,1,'LOGIN','admin logged in','2026-11-26 23:37:11'),(197,11,'LOGIN','superadmin logged in','2026-11-26 23:37:25'),(198,10,'LOGIN','customer logged in','2026-11-27 02:43:12'),(199,11,'LOGIN','superadmin logged in','2026-11-27 02:49:53'),(200,11,'RESTOCK_ITEM','Alcohol (500ml): added 4, stock is now 12','2026-11-27 02:50:08'),(201,11,'ADD_SHOWTIME','Showtime #25: You Can See Everything in Cinema 1 on 2026-11-27 at 19:00, price 350','2026-11-27 02:59:06'),(202,11,'ADD_SHOWTIME','Showtime #26: Parasite in Cinema 2 on 2026-11-27 at 19:00, price 6969','2026-11-27 03:01:54'),(203,11,'EDIT_SHOWTIME','Showtime #26 Parasite. price: 6969 to 400','2026-11-27 03:02:13'),(204,11,'EDIT_SHOWTIME','Showtime #26 Parasite. film: Parasite to The Devil Wears Prada, hall: Cinema 2 to Cinema 1, time: 19:00 to 12:00','2026-11-27 03:03:23'),(205,11,'ADD_SHOWTIME','Showtime #27: Parasite in Cinema 2 on 2026-11-27 at 19:00, price 350','2026-11-27 03:04:32'),(206,2,'LOGIN','cashier logged in','2026-11-27 03:17:14'),(207,2,'BOOK_TICKETS','CTR-20261127-26ZK, 2 seat(s), total 800, paid with Cash','2026-11-27 03:19:59'),(208,11,'LOGIN','superadmin logged in','2026-11-27 03:20:17'),(209,10,'LOGIN','customer logged in','2026-11-27 03:21:46'),(210,10,'BOOK_TICKETS','TKT-20261127-9UJ8, 2 seat(s), total 700, paid with GCash','2026-11-27 03:23:17'),(211,1,'LOGIN','admin logged in','2026-11-27 03:24:04'),(212,1,'CANCEL_RESERVATION','Reservation CTR-20261127-26ZK. Reason: idk','2026-11-27 03:28:25'),(213,1,'DELETE_SHOWTIME','Showtime #26: The Devil Wears Prada on 2026-11-27 at 12:00:00','2026-11-27 03:28:45'),(214,1,'DELETE_SHOWTIME','Showtime #25: You Can See Everything on 2026-11-27 at 19:00:00','2026-11-27 03:30:58'),(215,1,'CANCEL_RESERVATION','Reservation TKT-20261127-9UJ8. Reason: testing','2026-11-27 03:32:14'),(216,1,'DELETE_SHOWTIME','Showtime #27: Parasite on 2026-11-27 at 19:00:00','2026-11-27 03:32:49'),(217,1,'ADD_SHOWTIME','Showtime #25: Everything Everywhere All at Once in Cinema 1 on 2026-11-27 at 18:00, price 350','2026-11-27 03:35:25'),(218,2,'LOGIN','cashier logged in','2026-11-27 03:35:57'),(219,2,'BOOK_TICKETS','CTR-20261127-4CNH, 4 seat(s), total 1400, paid with Cash','2026-11-27 03:36:26'),(220,11,'LOGIN','superadmin logged in','2026-11-27 03:36:37'),(221,10,'LOGIN','customer logged in','2026-11-27 04:13:05'),(222,2,'LOGIN','cashier logged in','2026-11-27 04:16:05'),(223,1,'LOGIN','admin logged in','2026-11-27 07:49:15'),(224,2,'LOGIN','cashier logged in','2026-11-27 07:50:13'),(225,2,'BOOK_TICKETS','CTR-20261127-V23U, 2 seat(s), total 700, paid with Cash','2026-11-27 07:50:28'),(226,11,'LOGIN','superadmin logged in','2026-11-27 07:50:44'),(227,2,'LOGIN','cashier logged in','2026-11-27 07:59:57'),(228,2,'BOOK_TICKETS','CTR-20261127-M7FF, 4 seat(s), total 1400, paid with Cash','2026-11-27 08:00:45'),(229,11,'LOGIN','superadmin logged in','2026-11-27 08:00:57'),(230,2,'LOGIN','cashier logged in','2026-11-27 12:54:23'),(231,2,'COUNTER_SALE','Sale SNK-20261127-CUCU, total 520','2026-11-27 12:54:31'),(232,11,'LOGIN','superadmin logged in','2026-11-27 12:54:43'),(233,2,'LOGIN','cashier logged in','2026-11-27 13:18:55'),(234,11,'LOGIN','superadmin logged in','2026-11-27 13:19:32'),(235,11,'CREATE_USER','Snack Bar 1 (snackbar1@pelikulingap.com)','2026-11-27 13:20:12'),(236,11,'CREATE_USER','Usher 1 (usher1@pelikulingap.com)','2026-11-27 13:20:24'),(237,11,'LOGIN','superadmin logged in','2026-11-27 13:20:47'),(238,12,'LOGIN','cashier logged in','2026-11-27 13:21:21'),(239,11,'LOGIN','superadmin logged in','2026-11-27 13:22:22'),(240,11,'PASSWORD_RESET','Snack Bar 1 (snackbar1@pelikulingap.com)','2026-11-27 13:23:02'),(241,11,'PASSWORD_RESET','Snack Bar 1 (snackbar1@pelikulingap.com)','2026-11-27 13:23:16'),(242,11,'PASSWORD_RESET','Usher 1 (usher1@pelikulingap.com)','2026-11-27 13:23:27'),(243,NULL,'LOGIN','cashier logged in','2026-11-27 13:23:43'),(244,12,'LOGIN','cashier logged in','2026-11-27 13:23:59'),(245,11,'LOGIN','superadmin logged in','2026-11-27 21:37:32'),(246,11,'PROMO_CREATED','CHRISTMASWISHES: Christmas Promo, 10% off','2026-11-27 21:42:00'),(247,11,'LOGIN','superadmin logged in','2026-11-28 20:27:25'),(248,3,'LOGIN','customer logged in','2026-11-29 04:50:12'),(249,11,'LOGIN','superadmin logged in','2026-11-29 04:51:16'),(250,11,'ADD_SHOWTIME','Showtime #26: Everything Everywhere All at Once in Cinema 1 on 2026-11-29 at 16:30, price 350','2026-11-29 04:51:55'),(251,10,'LOGIN','customer logged in','2026-11-29 04:52:22'),(252,10,'BOOK_TICKETS','TKT-20261129-79KY, 4 seat(s), total 1400, paid with GCash','2026-11-29 04:53:20'),(253,10,'PASSWORD_RESET_REQUESTED','A password reset code was requested','2026-11-29 04:57:38'),(254,10,'PASSWORD_RESET_DONE','Password was reset with an emailed code','2026-11-29 04:59:29'),(255,10,'LOGIN','customer logged in','2026-11-29 04:59:43'),(256,11,'LOGIN','superadmin logged in','2026-11-29 20:43:18'),(257,10,'LOGIN','customer logged in','2026-11-29 20:57:16'),(258,2,'LOGIN','cashier logged in','2026-11-29 20:58:47'),(259,12,'LOGIN','cashier logged in','2026-11-29 20:59:13'),(260,1,'LOGIN','admin logged in','2026-11-29 21:00:09'),(261,11,'LOGIN','superadmin logged in','2026-11-29 21:00:54'),(262,1,'LOGIN','admin logged in','2026-11-29 21:01:17'),(263,3,'LOGIN','customer logged in','2026-11-29 21:01:57'),(264,11,'LOGIN','superadmin logged in','2026-11-29 21:02:50'),(265,11,'CREATE_USER','Usher 2 (usher2@pelikulingap.com)','2026-11-29 21:03:02'),(266,11,'DELETE_USER','Usher 2 (usher2@pelikulingap.com)','2026-11-29 21:03:12'),(267,11,'LOGIN','superadmin logged in','2026-11-29 21:03:45'),(268,11,'DELETE_USER','Usher 1 (usher1@pelikulingap.com)','2026-11-29 21:03:51'),(269,11,'CREATE_USER','Usher 1 (usher1@pelikulingap.com)','2026-11-29 21:04:01'),(270,15,'LOGIN','cashier logged in','2026-11-29 21:04:21'),(271,11,'LOGIN','superadmin logged in','2026-11-29 21:05:38'),(272,11,'PASSWORD_RESET','Usher 1 (usher1@pelikulingap.com)','2026-11-29 21:06:15'),(273,15,'LOGIN','cashier logged in','2026-11-29 21:06:30'),(274,11,'LOGIN','superadmin logged in','2026-11-29 21:30:14'),(275,11,'COMBO_CREATED','gg, ₱180','2026-11-29 21:31:54'),(276,11,'COMBO_DEACTIVATED','gg','2026-11-29 21:32:06'),(277,11,'COMBO_UPDATED','Super Meal Deal, ₱350','2026-11-29 22:06:06'),(278,11,'LOGIN','superadmin logged in','2026-11-29 22:32:27'),(279,10,'LOGIN','customer logged in','2026-11-29 22:32:54'),(280,11,'LOGIN','superadmin logged in','2026-11-30 21:06:14'),(281,11,'ADD_SHOWTIME','Showtime #27: The Devil Wears Prada in Cinema 1 on 2026-12-01 at 16:30, price 350','2026-11-30 21:08:30'),(282,10,'LOGIN','customer logged in','2026-11-30 21:09:41'),(283,10,'BOOK_TICKETS','TKT-20261201-QN8N, 4 seat(s), total 1400, paid with GCash','2026-11-30 21:10:01'),(284,10,'BOOK_TICKETS','TKT-20261201-36J9, 4 seat(s), total 1400, paid with GCash','2026-11-30 21:10:08'),(285,12,'LOGIN','cashier logged in','2026-11-30 21:11:35'),(286,12,'COUNTER_SALE','Sale SNK-20261201-ZWMK, total 2600','2026-11-30 21:11:53'),(287,11,'LOGIN','superadmin logged in','2026-11-30 23:50:22');
/*!40000 ALTER TABLE `activity_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `combo_items`
--

DROP TABLE IF EXISTS `combo_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `combo_items` (
  `combo_id` int NOT NULL,
  `item_id` int NOT NULL,
  `quantity` int NOT NULL,
  PRIMARY KEY (`combo_id`,`item_id`),
  KEY `item_id` (`item_id`),
  CONSTRAINT `combo_items_ibfk_1` FOREIGN KEY (`combo_id`) REFERENCES `combos` (`id`) ON DELETE CASCADE,
  CONSTRAINT `combo_items_ibfk_2` FOREIGN KEY (`item_id`) REFERENCES `inventory_items` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `combo_items`
--

LOCK TABLES `combo_items` WRITE;
/*!40000 ALTER TABLE `combo_items` DISABLE KEYS */;
INSERT INTO `combo_items` VALUES (1,2,1),(1,3,1),(1,4,1);
/*!40000 ALTER TABLE `combo_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `combos`
--

DROP TABLE IF EXISTS `combos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `combos` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(60) NOT NULL,
  `price` decimal(10,2) NOT NULL,
  `is_active` tinyint NOT NULL DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `combos`
--

LOCK TABLES `combos` WRITE;
/*!40000 ALTER TABLE `combos` DISABLE KEYS */;
INSERT INTO `combos` VALUES (1,'Super Meal Deal',350.00,0,'2026-11-29 21:31:54');
/*!40000 ALTER TABLE `combos` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `films`
--

DROP TABLE IF EXISTS `films`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `films` (
  `id` int NOT NULL AUTO_INCREMENT,
  `title` varchar(200) NOT NULL,
  `genre` varchar(100) DEFAULT NULL,
  `duration_minutes` int NOT NULL,
  `rating` varchar(10) DEFAULT NULL,
  `synopsis` text,
  `poster_url` varchar(1000) DEFAULT NULL,
  `status` enum('Now Showing','Coming Soon','Archived') DEFAULT 'Now Showing',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `films`
--

LOCK TABLES `films` WRITE;
/*!40000 ALTER TABLE `films` DISABLE KEYS */;
INSERT INTO `films` VALUES (1,'Manila in the Claws of Light','Drama',125,'R-16','A fisherman from the province goes to Manila to search for the girl he loves.','/posters/Kuko.jpg','Now Showing','2026-11-16 09:49:21'),(2,'Mean Girls','Comedy',97,'R-13','A new student gets pulled into the most powerful clique at her high school.','/posters/MeanGirls.jpg','Now Showing','2026-11-16 09:49:21'),(3,'Finding Nemo','Animation',100,'G','A worried clownfish crosses the ocean to find his lost son.','/posters/FindingNemo.jpg','Now Showing','2026-11-16 09:49:21'),(4,'The Devil Wears Prada','Comedy',109,'R-13','A young assistant struggles to survive working for a powerful fashion editor.','/posters/TDWP.jpg','Now Showing','2026-11-16 09:49:21'),(5,'You Can See Everything','Documentary',174,'R-16','A documentary about trust and perception, built around a filmmaker and a famous fraudster.','/posters/YCSE.jpg','Now Showing','2026-11-16 09:49:21'),(6,'Barber\'s Tales','Drama',120,'R-13','A widow takes over her late husband\'s barbershop during the last years of the Marcos era.','/posters/BarbersTales.jpg','Now Showing','2026-11-16 09:49:21'),(7,'Parasite','Thriller & Suspense',132,'R-16','A poor family slowly works its way into the life of a wealthy household.','/posters/Parasite.jpg','Now Showing','2026-11-16 09:49:21'),(8,'Midsommar','Horror',147,'R-18','A grieving couple joins a friend\'s trip to a Swedish midsummer festival.','/posters/Midsommar.jpg','Now Showing','2026-11-16 09:49:21'),(9,'Pinocchio','Animation',88,'G','A wooden puppet comes to life and must prove himself brave and honest to become a real boy.','/posters/Pinocchio.jpg','Now Showing','2026-11-16 09:49:21'),(10,'Everything Everywhere All at Once','Science Fiction (Sci-Fi)',139,'R-16','A tired laundromat owner is pulled into a fight across many universes.','/posters/EEAAO.jpg','Now Showing','2026-11-16 09:49:21');
/*!40000 ALTER TABLE `films` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `halls`
--

DROP TABLE IF EXISTS `halls`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `halls` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `total_rows` int NOT NULL,
  `seats_per_row` int NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `halls`
--

LOCK TABLES `halls` WRITE;
/*!40000 ALTER TABLE `halls` DISABLE KEYS */;
INSERT INTO `halls` VALUES (1,'Cinema 1',5,8),(2,'Cinema 2',4,6),(3,'Cinema 3',6,10),(4,'Cinema 4',5,10),(5,'Cinema 5',4,8),(6,'Cinema 6',6,8);
/*!40000 ALTER TABLE `halls` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inventory_items`
--

DROP TABLE IF EXISTS `inventory_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inventory_items` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(150) NOT NULL,
  `category` enum('Snack','Drink','Merchandise','Supply') NOT NULL,
  `stock` int NOT NULL DEFAULT '0',
  `reorder_level` int NOT NULL DEFAULT '10',
  `unit_price` decimal(10,2) NOT NULL DEFAULT '0.00',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inventory_items`
--

LOCK TABLES `inventory_items` WRITE;
/*!40000 ALTER TABLE `inventory_items` DISABLE KEYS */;
INSERT INTO `inventory_items` VALUES (1,'Salted Popcorn (Large)','Snack',63,20,180.00,'2026-11-16 09:49:21'),(2,'Caramel Popcorn (Large)','Snack',60,20,200.00,'2026-11-16 09:49:21'),(3,'Chocolate Chip Cookies','Snack',30,15,80.00,'2026-11-16 09:49:21'),(4,'Soda (Medium)','Drink',120,30,90.00,'2026-11-16 09:49:21'),(5,'Bottled Water','Drink',60,25,40.00,'2026-11-16 09:49:21'),(6,'PelikuLingap Tumbler','Merchandise',17,10,450.00,'2026-11-16 09:49:21'),(7,'PelikuLingap Tote Bag','Merchandise',12,10,250.00,'2026-11-16 09:49:21'),(8,'Tissue Roll','Supply',40,20,0.00,'2026-11-16 09:49:21'),(9,'Alcohol (500ml)','Supply',12,10,0.00,'2026-11-16 09:49:21'),(10,'Floor Cleaner (1L)','Supply',12,5,0.00,'2026-11-16 09:49:21');
/*!40000 ALTER TABLE `inventory_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `password_resets`
--

DROP TABLE IF EXISTS `password_resets`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `password_resets` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `code_hash` varchar(100) NOT NULL,
  `expires_at` datetime NOT NULL,
  `attempts` int NOT NULL DEFAULT '0',
  `used` tinyint NOT NULL DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `password_resets_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `password_resets`
--

LOCK TABLES `password_resets` WRITE;
/*!40000 ALTER TABLE `password_resets` DISABLE KEYS */;
INSERT INTO `password_resets` VALUES (2,10,'$2b$10$Vvq7YfgepEkirOCd4cnm1u2zri0.Q/WvxvuoGZXv62FfXlAfyW3k2','2026-11-29 13:07:36',1,1,'2026-11-29 04:57:36');
/*!40000 ALTER TABLE `password_resets` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payment_methods`
--

DROP TABLE IF EXISTS `payment_methods`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payment_methods` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `provider` varchar(20) NOT NULL,
  `nickname` varchar(40) NOT NULL,
  `last4` char(4) NOT NULL,
  `expiry` char(5) DEFAULT NULL,
  `is_default` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `payment_methods_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payment_methods`
--

LOCK TABLES `payment_methods` WRITE;
/*!40000 ALTER TABLE `payment_methods` DISABLE KEYS */;
INSERT INTO `payment_methods` VALUES (1,3,'Mastercard','Mastercard ending 4444','4444','12/35',1,'2026-11-19 21:02:55'),(2,3,'GCash','GCash ending 8860','8860',NULL,0,'2026-11-19 21:03:34'),(3,3,'Visa','Visa ending 1111','1111','11/26',0,'2026-11-19 21:05:07'),(4,10,'GCash','GCash ending 8860','8860',NULL,1,'2026-11-24 00:30:52');
/*!40000 ALTER TABLE `payment_methods` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `promos`
--

DROP TABLE IF EXISTS `promos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `promos` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(80) NOT NULL,
  `kind` enum('code','senior','pwd','student') NOT NULL,
  `code` varchar(20) DEFAULT NULL,
  `percent` decimal(5,2) NOT NULL,
  `description` varchar(200) DEFAULT NULL,
  `valid_until` date DEFAULT NULL,
  `max_uses` int DEFAULT NULL,
  `per_user_limit` int NOT NULL DEFAULT '1',
  `is_active` tinyint NOT NULL DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `promos`
--

LOCK TABLES `promos` WRITE;
/*!40000 ALTER TABLE `promos` DISABLE KEYS */;
INSERT INTO `promos` VALUES (1,'Senior Citizen','senior',NULL,20.00,'Valid senior citizen ID required at the counter',NULL,NULL,1,1,'2026-11-27 21:16:09'),(2,'Person with Disability','pwd',NULL,20.00,'Valid PWD ID required at the counter',NULL,NULL,1,1,'2026-11-27 21:16:09'),(3,'Student','student',NULL,10.00,'Valid student ID required at the counter',NULL,NULL,1,1,'2026-11-27 21:16:09'),(4,'Christmas Promo','code','CHRISTMASWISHES',10.00,'Enjoy the christmas spirit with a 10% discount on all tickets!','2026-12-30',NULL,1,1,'2026-11-27 21:42:00');
/*!40000 ALTER TABLE `promos` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `reservation_seats`
--

DROP TABLE IF EXISTS `reservation_seats`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `reservation_seats` (
  `id` int NOT NULL AUTO_INCREMENT,
  `reservation_id` int NOT NULL,
  `showtime_id` int NOT NULL,
  `seat_id` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `showtime_id` (`showtime_id`,`seat_id`),
  KEY `reservation_id` (`reservation_id`),
  KEY `seat_id` (`seat_id`),
  CONSTRAINT `reservation_seats_ibfk_1` FOREIGN KEY (`reservation_id`) REFERENCES `reservations` (`id`) ON DELETE CASCADE,
  CONSTRAINT `reservation_seats_ibfk_2` FOREIGN KEY (`seat_id`) REFERENCES `seats` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=66 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `reservation_seats`
--

LOCK TABLES `reservation_seats` WRITE;
/*!40000 ALTER TABLE `reservation_seats` DISABLE KEYS */;
INSERT INTO `reservation_seats` VALUES (8,4,15,99),(9,4,15,129),(10,4,15,159),(12,6,15,105),(13,6,15,135),(14,6,15,165),(15,6,15,193),(16,7,11,108),(17,7,11,138),(25,13,17,103),(26,13,17,133),(27,14,12,99),(28,14,12,129),(29,14,12,159),(30,14,12,188),(31,15,15,181),(32,15,15,207),(33,15,15,233),(34,16,18,103),(35,16,18,133),(36,17,22,73),(37,17,22,103),(38,17,22,133),(39,17,22,163),(44,20,25,73),(45,20,25,103),(46,20,25,133),(47,20,25,163),(48,21,25,97),(49,21,25,127),(50,22,25,79),(51,22,25,109),(52,22,25,139),(53,22,25,169),(54,23,26,25),(55,23,26,55),(56,23,26,85),(57,23,26,115),(58,24,27,73),(59,24,27,103),(60,24,27,133),(61,24,27,163),(62,25,27,79),(63,25,27,109),(64,25,27,139),(65,25,27,169);
/*!40000 ALTER TABLE `reservation_seats` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `reservations`
--

DROP TABLE IF EXISTS `reservations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `reservations` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int DEFAULT NULL,
  `customer_name` varchar(150) DEFAULT NULL,
  `showtime_id` int NOT NULL,
  `channel` enum('Online','Counter') NOT NULL DEFAULT 'Online',
  `sold_by` int DEFAULT NULL,
  `total_amount` decimal(10,2) NOT NULL,
  `status` enum('Booked','Cancelled') DEFAULT 'Booked',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `reference_code` varchar(24) DEFAULT NULL,
  `payment_method` varchar(30) DEFAULT NULL,
  `payment_last4` char(4) DEFAULT NULL,
  `subtotal_amount` decimal(10,2) DEFAULT NULL,
  `discount_amount` decimal(10,2) NOT NULL DEFAULT '0.00',
  `promo_id` int DEFAULT NULL,
  `promo_label` varchar(60) DEFAULT NULL,
  `checked_in_at` datetime DEFAULT NULL,
  `checked_in_by` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `reference_code` (`reference_code`),
  KEY `user_id` (`user_id`),
  KEY `sold_by` (`sold_by`),
  KEY `showtime_id` (`showtime_id`),
  KEY `fk_reservations_promo` (`promo_id`),
  CONSTRAINT `fk_reservations_promo` FOREIGN KEY (`promo_id`) REFERENCES `promos` (`id`),
  CONSTRAINT `reservations_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `reservations_ibfk_2` FOREIGN KEY (`sold_by`) REFERENCES `users` (`id`),
  CONSTRAINT `reservations_ibfk_3` FOREIGN KEY (`showtime_id`) REFERENCES `showtimes` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=26 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `reservations`
--

LOCK TABLES `reservations` WRITE;
/*!40000 ALTER TABLE `reservations` DISABLE KEYS */;
INSERT INTO `reservations` VALUES (1,NULL,'Test Walk-in',2,'Counter',2,600.00,'Cancelled','2026-11-16 11:31:54','CTR-20261116-A78F','Cash',NULL,600.00,0.00,NULL,NULL,NULL,NULL),(3,3,NULL,16,'Online',NULL,1200.00,'Cancelled','2026-11-16 23:53:35','TKT-20261117-3555',NULL,NULL,1200.00,0.00,NULL,NULL,NULL,NULL),(4,4,NULL,15,'Online',NULL,1140.00,'Booked','2026-11-17 00:10:11','TKT-20261117-479A',NULL,NULL,1140.00,0.00,NULL,NULL,NULL,NULL),(6,4,NULL,15,'Online',NULL,1520.00,'Booked','2026-11-17 00:28:11','TKT-20261117-DF8A',NULL,NULL,1520.00,0.00,NULL,NULL,NULL,NULL),(7,4,NULL,11,'Online',NULL,760.00,'Booked','2026-11-17 00:28:15','TKT-20261117-4195',NULL,NULL,760.00,0.00,NULL,NULL,NULL,NULL),(8,3,NULL,11,'Online',NULL,760.00,'Cancelled','2026-11-17 00:59:33','TKT-20261117-871B',NULL,NULL,760.00,0.00,NULL,NULL,NULL,NULL),(9,NULL,'Robert Pattinson',10,'Counter',2,700.00,'Cancelled','2026-11-17 02:48:33','CTR-20261117-7F2B','Cash',NULL,700.00,0.00,NULL,NULL,NULL,NULL),(11,NULL,'Kirstie',10,'Counter',2,350.00,'Cancelled','2026-11-17 02:49:43','CTR-20261117-D759','Cash',NULL,350.00,0.00,NULL,NULL,NULL,NULL),(13,3,NULL,17,'Online',NULL,600.00,'Booked','2026-11-17 02:53:32','TKT-20261117-5259',NULL,NULL,600.00,0.00,NULL,NULL,NULL,NULL),(14,3,NULL,12,'Online',NULL,1520.00,'Booked','2026-11-17 04:22:58','TKT-20261117-659C',NULL,NULL,1520.00,0.00,NULL,NULL,NULL,NULL),(15,3,NULL,15,'Online',NULL,1140.00,'Booked','2026-11-18 02:13:52','TKT-20261118-803B',NULL,NULL,1140.00,0.00,NULL,NULL,NULL,NULL),(16,3,NULL,18,'Online',NULL,1140.00,'Booked','2026-11-19 20:59:11','TKT-20261120-CA98',NULL,NULL,1140.00,0.00,NULL,NULL,NULL,NULL),(17,10,NULL,22,'Online',NULL,1400.00,'Booked','2026-11-24 00:31:02','TKT-20261124-9XB3','GCash','8860',1400.00,0.00,NULL,NULL,NULL,NULL),(20,NULL,'Vim',25,'Counter',2,1400.00,'Booked','2026-11-27 03:36:26','CTR-20261127-4CNH','Cash',NULL,1400.00,0.00,NULL,NULL,NULL,NULL),(21,NULL,'Walk-in',25,'Counter',2,700.00,'Booked','2026-11-27 07:50:27','CTR-20261127-V23U','Cash',NULL,700.00,0.00,NULL,NULL,NULL,NULL),(22,NULL,'Jimmy Dean',25,'Counter',2,1400.00,'Booked','2026-11-27 08:00:45','CTR-20261127-M7FF','Cash',NULL,1400.00,0.00,NULL,NULL,NULL,NULL),(23,10,NULL,26,'Online',NULL,1400.00,'Booked','2026-11-29 04:53:20','TKT-20261129-79KY','GCash','8860',1400.00,0.00,NULL,NULL,NULL,NULL),(24,10,NULL,27,'Online',NULL,1400.00,'Booked','2026-11-30 21:10:01','TKT-20261201-QN8N','GCash','8860',1400.00,0.00,NULL,NULL,NULL,NULL),(25,10,NULL,27,'Online',NULL,1400.00,'Booked','2026-11-30 21:10:08','TKT-20261201-36J9','GCash','8860',1400.00,0.00,NULL,NULL,NULL,NULL);
/*!40000 ALTER TABLE `reservations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sale_items`
--

DROP TABLE IF EXISTS `sale_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sale_items` (
  `id` int NOT NULL AUTO_INCREMENT,
  `sale_id` int NOT NULL,
  `item_id` int NOT NULL,
  `quantity` int NOT NULL,
  `unit_price` decimal(10,4) NOT NULL,
  `combo_label` varchar(60) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `sale_id` (`sale_id`),
  KEY `item_id` (`item_id`),
  CONSTRAINT `sale_items_ibfk_1` FOREIGN KEY (`sale_id`) REFERENCES `sales` (`id`) ON DELETE CASCADE,
  CONSTRAINT `sale_items_ibfk_2` FOREIGN KEY (`item_id`) REFERENCES `inventory_items` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=19 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sale_items`
--

LOCK TABLES `sale_items` WRITE;
/*!40000 ALTER TABLE `sale_items` DISABLE KEYS */;
INSERT INTO `sale_items` VALUES (1,1,1,2,180.0000,NULL),(2,1,6,1,450.0000,NULL),(3,2,1,3,180.0000,NULL),(4,2,6,2,450.0000,NULL),(5,3,1,2,180.0000,NULL),(6,4,7,8,250.0000,NULL),(7,5,1,3,180.0000,NULL),(8,5,7,3,250.0000,NULL),(9,6,7,3,250.0000,NULL),(10,6,1,3,180.0000,NULL),(11,7,1,2,180.0000,NULL),(12,7,3,2,80.0000,NULL),(13,8,3,1,80.0000,NULL),(14,8,1,1,180.0000,NULL),(15,9,1,2,180.0000,NULL),(16,9,3,2,80.0000,NULL),(17,10,1,10,180.0000,NULL),(18,10,3,10,80.0000,NULL);
/*!40000 ALTER TABLE `sale_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sales`
--

DROP TABLE IF EXISTS `sales`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sales` (
  `id` int NOT NULL AUTO_INCREMENT,
  `cashier_id` int NOT NULL,
  `total_amount` decimal(10,2) NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `status` enum('Completed','Cancelled') NOT NULL DEFAULT 'Completed',
  `reference_code` varchar(24) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `reference_code` (`reference_code`),
  KEY `cashier_id` (`cashier_id`),
  CONSTRAINT `sales_ibfk_1` FOREIGN KEY (`cashier_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sales`
--

LOCK TABLES `sales` WRITE;
/*!40000 ALTER TABLE `sales` DISABLE KEYS */;
INSERT INTO `sales` VALUES (1,2,810.00,'2026-11-16 13:52:41','Completed','SNK-20261116-A78F'),(2,2,1440.00,'2026-11-17 02:51:32','Cancelled','SNK-20261117-004E'),(3,2,360.00,'2026-11-17 03:53:53','Cancelled','SNK-20261117-3555'),(4,2,2000.00,'2026-11-18 03:20:01','Cancelled','SNK-20261118-479A'),(5,2,1290.00,'2026-11-18 03:20:46','Cancelled','SNK-20261118-C8B6'),(6,2,1290.00,'2026-11-18 05:21:25','Cancelled','SNK-20261118-DF8A'),(7,2,520.00,'2026-11-20 03:07:21','Completed','SNK-20261120-3THS'),(8,2,260.00,'2026-11-24 00:09:44','Completed','SNK-20261124-HMCQ'),(9,2,520.00,'2026-11-27 12:54:31','Completed','SNK-20261127-CUCU'),(10,12,2600.00,'2026-11-30 21:11:53','Completed','SNK-20261201-ZWMK');
/*!40000 ALTER TABLE `sales` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `seats`
--

DROP TABLE IF EXISTS `seats`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `seats` (
  `id` int NOT NULL AUTO_INCREMENT,
  `hall_id` int NOT NULL,
  `row_label` char(1) NOT NULL,
  `seat_number` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `hall_id` (`hall_id`,`row_label`,`seat_number`),
  CONSTRAINT `seats_ibfk_1` FOREIGN KEY (`hall_id`) REFERENCES `halls` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=1653 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `seats`
--

LOCK TABLES `seats` WRITE;
/*!40000 ALTER TABLE `seats` DISABLE KEYS */;
INSERT INTO `seats` VALUES (25,1,'A',1),(55,1,'A',2),(85,1,'A',3),(115,1,'A',4),(145,1,'A',5),(175,1,'A',6),(202,1,'A',7),(228,1,'A',8),(19,1,'B',1),(49,1,'B',2),(79,1,'B',3),(109,1,'B',4),(139,1,'B',5),(169,1,'B',6),(197,1,'B',7),(223,1,'B',8),(13,1,'C',1),(43,1,'C',2),(73,1,'C',3),(103,1,'C',4),(133,1,'C',5),(163,1,'C',6),(192,1,'C',7),(218,1,'C',8),(7,1,'D',1),(37,1,'D',2),(67,1,'D',3),(97,1,'D',4),(127,1,'D',5),(157,1,'D',6),(187,1,'D',7),(213,1,'D',8),(3,1,'E',1),(33,1,'E',2),(63,1,'E',3),(93,1,'E',4),(123,1,'E',5),(153,1,'E',6),(183,1,'E',7),(209,1,'E',8),(26,2,'A',1),(56,2,'A',2),(86,2,'A',3),(116,2,'A',4),(146,2,'A',5),(176,2,'A',6),(20,2,'B',1),(50,2,'B',2),(80,2,'B',3),(110,2,'B',4),(140,2,'B',5),(170,2,'B',6),(14,2,'C',1),(44,2,'C',2),(74,2,'C',3),(104,2,'C',4),(134,2,'C',5),(164,2,'C',6),(8,2,'D',1),(38,2,'D',2),(68,2,'D',3),(98,2,'D',4),(128,2,'D',5),(158,2,'D',6),(27,3,'A',1),(57,3,'A',2),(87,3,'A',3),(117,3,'A',4),(147,3,'A',5),(177,3,'A',6),(203,3,'A',7),(229,3,'A',8),(242,3,'A',9),(253,3,'A',10),(21,3,'B',1),(51,3,'B',2),(81,3,'B',3),(111,3,'B',4),(141,3,'B',5),(171,3,'B',6),(198,3,'B',7),(224,3,'B',8),(240,3,'B',9),(251,3,'B',10),(15,3,'C',1),(45,3,'C',2),(75,3,'C',3),(105,3,'C',4),(135,3,'C',5),(165,3,'C',6),(193,3,'C',7),(219,3,'C',8),(238,3,'C',9),(249,3,'C',10),(9,3,'D',1),(39,3,'D',2),(69,3,'D',3),(99,3,'D',4),(129,3,'D',5),(159,3,'D',6),(188,3,'D',7),(214,3,'D',8),(236,3,'D',9),(247,3,'D',10),(4,3,'E',1),(34,3,'E',2),(64,3,'E',3),(94,3,'E',4),(124,3,'E',5),(154,3,'E',6),(184,3,'E',7),(210,3,'E',8),(234,3,'E',9),(245,3,'E',10),(1,3,'F',1),(31,3,'F',2),(61,3,'F',3),(91,3,'F',4),(121,3,'F',5),(151,3,'F',6),(181,3,'F',7),(207,3,'F',8),(233,3,'F',9),(244,3,'F',10),(28,4,'A',1),(58,4,'A',2),(88,4,'A',3),(118,4,'A',4),(148,4,'A',5),(178,4,'A',6),(204,4,'A',7),(230,4,'A',8),(243,4,'A',9),(254,4,'A',10),(22,4,'B',1),(52,4,'B',2),(82,4,'B',3),(112,4,'B',4),(142,4,'B',5),(172,4,'B',6),(199,4,'B',7),(225,4,'B',8),(241,4,'B',9),(252,4,'B',10),(16,4,'C',1),(46,4,'C',2),(76,4,'C',3),(106,4,'C',4),(136,4,'C',5),(166,4,'C',6),(194,4,'C',7),(220,4,'C',8),(239,4,'C',9),(250,4,'C',10),(10,4,'D',1),(40,4,'D',2),(70,4,'D',3),(100,4,'D',4),(130,4,'D',5),(160,4,'D',6),(189,4,'D',7),(215,4,'D',8),(237,4,'D',9),(248,4,'D',10),(5,4,'E',1),(35,4,'E',2),(65,4,'E',3),(95,4,'E',4),(125,4,'E',5),(155,4,'E',6),(185,4,'E',7),(211,4,'E',8),(235,4,'E',9),(246,4,'E',10),(29,5,'A',1),(59,5,'A',2),(89,5,'A',3),(119,5,'A',4),(149,5,'A',5),(179,5,'A',6),(205,5,'A',7),(231,5,'A',8),(23,5,'B',1),(53,5,'B',2),(83,5,'B',3),(113,5,'B',4),(143,5,'B',5),(173,5,'B',6),(200,5,'B',7),(226,5,'B',8),(17,5,'C',1),(47,5,'C',2),(77,5,'C',3),(107,5,'C',4),(137,5,'C',5),(167,5,'C',6),(195,5,'C',7),(221,5,'C',8),(11,5,'D',1),(41,5,'D',2),(71,5,'D',3),(101,5,'D',4),(131,5,'D',5),(161,5,'D',6),(190,5,'D',7),(216,5,'D',8),(30,6,'A',1),(60,6,'A',2),(90,6,'A',3),(120,6,'A',4),(150,6,'A',5),(180,6,'A',6),(206,6,'A',7),(232,6,'A',8),(24,6,'B',1),(54,6,'B',2),(84,6,'B',3),(114,6,'B',4),(144,6,'B',5),(174,6,'B',6),(201,6,'B',7),(227,6,'B',8),(18,6,'C',1),(48,6,'C',2),(78,6,'C',3),(108,6,'C',4),(138,6,'C',5),(168,6,'C',6),(196,6,'C',7),(222,6,'C',8),(12,6,'D',1),(42,6,'D',2),(72,6,'D',3),(102,6,'D',4),(132,6,'D',5),(162,6,'D',6),(191,6,'D',7),(217,6,'D',8),(6,6,'E',1),(36,6,'E',2),(66,6,'E',3),(96,6,'E',4),(126,6,'E',5),(156,6,'E',6),(186,6,'E',7),(212,6,'E',8),(2,6,'F',1),(32,6,'F',2),(62,6,'F',3),(92,6,'F',4),(122,6,'F',5),(152,6,'F',6),(182,6,'F',7),(208,6,'F',8);
/*!40000 ALTER TABLE `seats` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `showtimes`
--

DROP TABLE IF EXISTS `showtimes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `showtimes` (
  `id` int NOT NULL AUTO_INCREMENT,
  `film_id` int NOT NULL,
  `hall_id` int NOT NULL,
  `show_date` date NOT NULL,
  `show_time` time NOT NULL,
  `price` decimal(10,2) NOT NULL,
  `promo_label` varchar(40) DEFAULT NULL,
  `regular_price` decimal(10,2) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_hall_slot` (`hall_id`,`show_date`,`show_time`),
  KEY `film_id` (`film_id`),
  CONSTRAINT `showtimes_ibfk_1` FOREIGN KEY (`film_id`) REFERENCES `films` (`id`),
  CONSTRAINT `showtimes_ibfk_2` FOREIGN KEY (`hall_id`) REFERENCES `halls` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=28 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `showtimes`
--

LOCK TABLES `showtimes` WRITE;
/*!40000 ALTER TABLE `showtimes` DISABLE KEYS */;
INSERT INTO `showtimes` VALUES (1,3,4,'2026-11-16','11:00:00',250.00,NULL,NULL),(2,1,1,'2026-11-16','13:00:00',300.00,NULL,NULL),(3,2,2,'2026-11-16','14:00:00',280.00,NULL,NULL),(4,5,3,'2026-11-16','15:00:00',380.00,NULL,NULL),(5,6,1,'2026-11-16','17:00:00',300.00,NULL,NULL),(6,7,5,'2026-11-16','18:00:00',350.00,NULL,NULL),(7,4,2,'2026-11-16','18:30:00',300.00,NULL,NULL),(8,10,6,'2026-11-16','19:00:00',380.00,NULL,NULL),(9,3,2,'2026-11-17','10:30:00',250.00,NULL,NULL),(10,7,1,'2026-11-17','14:00:00',350.00,NULL,NULL),(11,5,6,'2026-11-17','16:00:00',380.00,NULL,NULL),(12,10,3,'2026-11-17','17:00:00',380.00,NULL,NULL),(13,2,4,'2026-11-17','19:30:00',280.00,NULL,NULL),(14,1,5,'2026-11-17','20:00:00',300.00,NULL,NULL),(15,5,3,'2026-11-18','14:00:00',380.00,NULL,NULL),(16,4,4,'2026-11-18','23:00:00',300.00,NULL,NULL),(17,6,1,'2026-11-18','18:00:00',300.00,NULL,NULL),(18,5,1,'2026-11-20','18:00:00',570.00,NULL,NULL),(19,1,1,'2026-11-20','22:30:00',450.00,NULL,NULL),(20,5,1,'2026-11-21','21:30:00',450.00,NULL,NULL),(21,4,2,'2026-11-21','21:30:00',350.00,NULL,NULL),(22,3,1,'2026-11-24','10:30:00',350.00,NULL,NULL),(23,1,2,'2026-11-24','09:00:00',350.00,NULL,NULL),(24,1,2,'2026-11-24','15:00:00',350.00,NULL,NULL),(25,10,1,'2026-11-27','18:00:00',350.00,NULL,NULL),(26,10,1,'2026-11-29','16:30:00',350.00,NULL,NULL),(27,4,1,'2026-12-01','16:30:00',350.00,NULL,NULL);
/*!40000 ALTER TABLE `showtimes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `full_name` varchar(150) NOT NULL,
  `email` varchar(150) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role` enum('superadmin','admin','cashier','customer') NOT NULL DEFAULT 'customer',
  `terms_accepted_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `birth_date` date DEFAULT NULL,
  `phone` varchar(11) DEFAULT NULL,
  `status` enum('active','deactivated','deleted') NOT NULL DEFAULT 'active',
  `deleted_at` datetime DEFAULT NULL,
  `must_change_password` tinyint(1) NOT NULL DEFAULT '0',
  `station` enum('counter','snack','usher') DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'System Admin','admin@pelikulingap.com','$2b$10$sFZSrCHnkmmau4ippADozOBZDKTw6kl5HSxI5dUt4ZkH6hb.iDxdK','admin','2026-11-16 11:04:09','2026-11-16 11:04:09',NULL,NULL,'active',NULL,0,NULL),(2,'Counter Cashier','cashier@pelikulingap.com','$2b$10$AE26JwUb2Cy0L3ZhQY.Q/uJMD2gHAs1HKH0O9QEvj5VgaXjpgkxO6','cashier','2026-11-16 11:04:09','2026-11-16 11:04:09',NULL,NULL,'active',NULL,0,'counter'),(3,'Liz Holmes','lizholmes@outlook.com','$2b$10$5QjjI4jjd36.OQKWmWfxyOu03CzlRNfuvrqAe7nNt7.d0vg4XjKl.','customer','2026-11-16 22:58:51','2026-11-16 22:58:51','1984-02-03',NULL,'active',NULL,0,NULL),(4,'Admin','adminn@pelikulingap.com','$2b$10$KTqq0tzepdMYUN/ElDk.NORt/sJuLtaQM02zsnw87w4257TenOhz6','customer','2026-11-16 23:01:14','2026-11-16 23:01:14',NULL,NULL,'active',NULL,0,NULL),(7,'Nathan Fielder','nathanfielder@outlook.com','$2b$10$Dl1ck0bu2yM6LVZOb3AUPOu9rmrFmVpBOZYQYE.L3aPTQQMNStFQC','customer','2026-11-19 21:10:15','2026-11-18 07:58:07','1983-05-12',NULL,'active',NULL,0,NULL),(10,'Ivy Swift','swiftivy429@gmail.com','$2b$10$b8BSKSxxK/f4H6nmMR8J8.RgJl1yvA4b6jr3GRno9PZy7WAz0DbAG','customer','2026-11-21 22:52:01','2026-11-21 22:52:01','1989-12-13',NULL,'active',NULL,0,NULL),(11,'Super Admin','superadmin@pelikulingap.com','$2b$10$2XwxSExvC178z6/4N.cF5ugNSmpkSXW5jwR5gmFLzw9sgYrdUiNi2','superadmin','2026-11-26 12:46:55','2026-11-26 12:46:55',NULL,NULL,'active',NULL,0,NULL),(12,'Snack Bar 1','snackbar1@pelikulingap.com','$2b$10$nYmSL9aXg5Aw634.b9M0eOxvldVpzN6xtXyYOyKjvw7BepwjvJ7wO','cashier','2026-11-27 13:20:12','2026-11-27 13:20:12',NULL,NULL,'active',NULL,0,'snack'),(15,'Usher 1','usher1@pelikulingap.com','$2b$10$0mjASggnnB6hZKTqxzNGueATvgeEVs3jl4RQgsYxFmUGYHdQShjFu','cashier','2026-11-29 21:04:01','2026-11-29 21:04:01',NULL,NULL,'active',NULL,0,'usher');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-01  8:30:22
