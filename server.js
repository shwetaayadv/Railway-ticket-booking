require('dotenv').config();
const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// mysql credentials come from .env file (see .env.example)
const db = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'railway_booking'
});

const dbPromise = db.promise();

// quick check on startup so we know if db connection works
db.getConnection((err, conn) => {
  if (err) {
    console.log('DB connection failed:', err.message);
  } else {
    console.log('MySQL connected!');
    conn.release();
  }
});

// ---------- helper ----------
function generatePNR() {
  // 10 digit random PNR, first digit non-zero
  let pnr = Math.floor(1 + Math.random() * 9).toString();
  for (let i = 0; i < 9; i++) {
    pnr += Math.floor(Math.random() * 10);
  }
  return pnr;
}

// ---------- search trains ----------
app.get('/api/trains', async (req, res) => {
  const { from, to } = req.query;

  if (!from || !to) {
    return res.status(400).json({ error: 'from and to stations are required' });
  }

  try {
    const [rows] = await dbPromise.query(
      'SELECT * FROM trains WHERE source LIKE ? AND destination LIKE ?',
      [`%${from}%`, `%${to}%`]
    );
    res.json(rows);
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: 'something went wrong while searching trains' });
  }
});

// ---------- get seat status for a train on a given date ----------
app.get('/api/trains/:id/seats', async (req, res) => {
  const trainId = req.params.id;
  const date = req.query.date;

  if (!date) return res.status(400).json({ error: 'date is required' });

  try {
    const [trainRows] = await dbPromise.query('SELECT total_seats FROM trains WHERE id = ?', [trainId]);
    if (trainRows.length === 0) return res.status(404).json({ error: 'train not found' });

    const totalSeats = trainRows[0].total_seats;

    // find seats already booked for this train + date combo
    const [bookedRows] = await dbPromise.query(
      `SELECT p.seat_no FROM passengers p
       JOIN bookings b ON p.booking_id = b.id
       WHERE b.train_id = ? AND b.journey_date = ? AND b.status = 'CONFIRMED'`,
      [trainId, date]
    );

    const bookedSeats = bookedRows.map(r => r.seat_no);
    res.json({ totalSeats, bookedSeats });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: 'could not fetch seat info' });
  }
});

// ---------- create a booking ----------
app.post('/api/bookings', async (req, res) => {
  const { trainId, journeyDate, passengers, seats } = req.body;

  if (!trainId || !journeyDate || !passengers || !seats || passengers.length === 0) {
    return res.status(400).json({ error: 'missing booking details' });
  }

  if (passengers.length !== seats.length) {
    return res.status(400).json({ error: 'passenger count and seat count do not match' });
  }

  const conn = await dbPromise.getConnection();

  try {
    await conn.beginTransaction();

    const [trainRows] = await conn.query('SELECT fare FROM trains WHERE id = ?', [trainId]);
    if (trainRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'train not found' });
    }

    const farePerSeat = trainRows[0].fare;
    const totalFare = farePerSeat * passengers.length;
    const pnr = generatePNR();

    const [bookingResult] = await conn.query(
      'INSERT INTO bookings (pnr, train_id, journey_date, total_fare) VALUES (?, ?, ?, ?)',
      [pnr, trainId, journeyDate, totalFare]
    );

    const bookingId = bookingResult.insertId;

    for (let i = 0; i < passengers.length; i++) {
      const p = passengers[i];
      await conn.query(
        'INSERT INTO passengers (booking_id, name, age, gender, seat_no) VALUES (?, ?, ?, ?, ?)',
        [bookingId, p.name, p.age, p.gender, seats[i]]
      );
    }

    await conn.commit();
    res.json({ pnr, totalFare, message: 'Booking confirmed!' });
  } catch (err) {
    await conn.rollback();
    console.log(err);
    res.status(500).json({ error: 'booking failed, please try again' });
  } finally {
    conn.release();
  }
});

// ---------- get booking by pnr ----------
app.get('/api/bookings/:pnr', async (req, res) => {
  try {
    const [bookingRows] = await dbPromise.query(
      `SELECT b.*, t.name AS train_name, t.train_no, t.source, t.destination,
              t.departure_time, t.arrival_time, t.class
       FROM bookings b JOIN trains t ON b.train_id = t.id
       WHERE b.pnr = ?`,
      [req.params.pnr]
    );

    if (bookingRows.length === 0) return res.status(404).json({ error: 'PNR not found' });

    const booking = bookingRows[0];
    const [passengerRows] = await dbPromise.query(
      'SELECT name, age, gender, seat_no FROM passengers WHERE booking_id = ?',
      [booking.id]
    );

    booking.passengers = passengerRows;
    res.json(booking);
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: 'could not fetch booking' });
  }
});

// ---------- cancel booking ----------
app.delete('/api/bookings/:pnr', async (req, res) => {
  try {
    const [result] = await dbPromise.query(
      "UPDATE bookings SET status = 'CANCELLED' WHERE pnr = ?",
      [req.params.pnr]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'PNR not found' });
    res.json({ message: 'Booking cancelled' });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: 'cancellation failed' });
  }
});

const PORT = 3000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
