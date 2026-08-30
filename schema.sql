-- Railway Ticket Booking - database schema
-- Run this in MySQL before starting the server:  mysql -u root -p < schema.sql

CREATE DATABASE IF NOT EXISTS railway_booking;
USE railway_booking;

DROP TABLE IF EXISTS passengers;
DROP TABLE IF EXISTS bookings;
DROP TABLE IF EXISTS trains;

CREATE TABLE trains (
    id INT AUTO_INCREMENT PRIMARY KEY,
    train_no VARCHAR(10) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    source VARCHAR(50) NOT NULL,
    destination VARCHAR(50) NOT NULL,
    departure_time TIME NOT NULL,
    arrival_time TIME NOT NULL,
    total_seats INT NOT NULL DEFAULT 72,
    fare INT NOT NULL,          -- flat fare per seat for simplicity
    class VARCHAR(20) NOT NULL  -- Sleeper / AC3 / AC2 / AC1
);

CREATE TABLE bookings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pnr VARCHAR(12) NOT NULL UNIQUE,
    train_id INT NOT NULL,
    journey_date DATE NOT NULL,
    total_fare INT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'CONFIRMED',
    booked_on DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (train_id) REFERENCES trains(id)
);

CREATE TABLE passengers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    booking_id INT NOT NULL,
    name VARCHAR(100) NOT NULL,
    age INT NOT NULL,
    gender VARCHAR(10) NOT NULL,
    seat_no INT NOT NULL,
    FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
);

-- some sample trains so the search actually returns results
INSERT INTO trains (train_no, name, source, destination, departure_time, arrival_time, total_seats, fare, class) VALUES
('12345', 'Shatabdi Express', 'Lucknow', 'Delhi', '06:00:00', '12:30:00', 72, 850, 'AC3'),
('12346', 'Lucknow Mail', 'Lucknow', 'Delhi', '21:15:00', '06:45:00', 72, 450, 'Sleeper'),
('22181', 'Ganga Kaveri Exp', 'Lucknow', 'Mumbai', '14:00:00', '18:20:00', 72, 1200, 'AC2'),
('15017', 'Gorakhpur Exp', 'Lucknow', 'Gorakhpur', '05:30:00', '09:15:00', 72, 250, 'Sleeper'),
('12555', 'Gorakhdham Exp', 'Lucknow', 'Delhi', '17:45:00', '01:00:00', 72, 950, 'AC3'),
('19037', 'Avadh Express', 'Lucknow', 'Mumbai', '11:10:00', '15:40:00', 72, 1450, 'AC1');
