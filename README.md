# Railway Ticket Booking System

A simple railway ticket booking web app built as a mini project. Users can search trains between two stations, pick their seats from a visual seat map, enter passenger details, and get a PNR number for their booking. Bookings can later be checked or cancelled using the PNR.

## Tech Stack
- **Frontend:** HTML, CSS, JavaScript (vanilla, no framework)
- **Backend:** Node.js + Express
- **Database:** MySQL

## Features
- Search trains by source and destination
- Visual seat map (available / booked / selected)
- Passenger details form with validation
- Auto-generated PNR on booking
- Look up bookings by PNR, cancel ticket
- Locally remembers your PNRs in the browser (localStorage) so you don't have to note them down

## Project Structure
```
railway-booking/
├── server.js           -> Express server + API routes
├── package.json
├── db/
│   └── schema.sql       -> run this first to create the database & sample trains
└── public/
    ├── index.html
    ├── css/style.css
    └── js/script.js
```

## Setup

1. **Install MySQL** if you don't already have it, and make sure it's running.

2. **Create the database:**
   ```
   mysql -u root -p < db/schema.sql
   ```
   This creates the `railway_booking` database with `trains`, `bookings` and `passengers` tables, plus a few sample trains (Lucknow-Delhi, Lucknow-Mumbai, etc).

3. **Set up your environment file:**
   ```
   cp .env.example .env
   ```
   Then open `.env` and put your actual MySQL password in `DB_PASSWORD`.

4. **Install dependencies:**
   ```
   npm install
   ```

5. **Run the server:**
   ```
   npm start
   ```

6. Open `http://localhost:3000` in your browser.

## Try it
Search for a train from **Lucknow** to **Delhi** or **Lucknow** to **Mumbai** with any future date to see results (based on the sample data in schema.sql).

## Possible improvements
- User login/signup instead of just localStorage
- Payment gateway integration (dummy)
- Admin panel to add/edit trains
- Email/SMS confirmation
