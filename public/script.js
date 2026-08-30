const API = '/api';

// keeps track of what the user is currently doing
let selectedTrain = null;
let selectedSeats = [];
let journeyDate = '';

const searchForm = document.getElementById('searchForm');
const trainResults = document.getElementById('trainResults');
const searchError = document.getElementById('searchError');

// set min date on the date picker to today, no point booking for yesterday
const dateInput = document.getElementById('journeyDate');
const today = new Date().toISOString().split('T')[0];
dateInput.min = today;

// ---------------- NAVIGATION ----------------
const navHome = document.getElementById('navHome');
const navBookings = document.getElementById('navBookings');
const sections = {
  home: document.getElementById('searchSection'),
  bookings: document.getElementById('bookingsSection')
};

navHome.addEventListener('click', () => showPage('home'));
navBookings.addEventListener('click', () => {
  showPage('bookings');
  renderSavedPnrs();
});

function showPage(page) {
  document.getElementById('searchSection').classList.add('hidden');
  document.getElementById('bookingsSection').classList.add('hidden');
  document.getElementById('seatSection').classList.add('hidden');
  document.getElementById('passengerSection').classList.add('hidden');
  document.getElementById('confirmSection').classList.add('hidden');

  navHome.classList.remove('active');
  navBookings.classList.remove('active');

  if (page === 'home') {
    sections.home.classList.remove('hidden');
    navHome.classList.add('active');
  } else {
    sections.bookings.classList.remove('hidden');
    navBookings.classList.add('active');
  }
}

// ---------------- SEARCH ----------------
searchForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  searchError.classList.add('hidden');
  trainResults.innerHTML = '<p>Searching...</p>';

  const from = document.getElementById('fromStation').value.trim();
  const to = document.getElementById('toStation').value.trim();
  journeyDate = document.getElementById('journeyDate').value;

  try {
    const res = await fetch(`${API}/trains?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || 'search failed');
    }

    if (data.length === 0) {
      trainResults.innerHTML = '<p class="hint">No trains found for this route. Try Lucknow - Delhi or Lucknow - Mumbai.</p>';
      return;
    }

    renderTrains(data);
  } catch (err) {
    trainResults.innerHTML = '';
    searchError.textContent = err.message;
    searchError.classList.remove('hidden');
  }
});

function renderTrains(trains) {
  trainResults.innerHTML = '';
  trains.forEach(train => {
    const div = document.createElement('div');
    div.className = 'train-card';
    div.innerHTML = `
      <div class="train-info">
        <h3>${train.name} (${train.train_no})</h3>
        <p>${train.source} &rarr; ${train.destination}</p>
        <span class="class-tag">${train.class}</span>
      </div>
      <div class="train-timing">
        <div>${train.departure_time.slice(0,5)} - ${train.arrival_time.slice(0,5)}</div>
      </div>
      <div class="train-fare">
        <div class="price">₹${train.fare}</div>
        <button class="btn-primary" data-id="${train.id}">Select Seats</button>
      </div>
    `;
    trainResults.appendChild(div);

    div.querySelector('button').addEventListener('click', () => openSeatSelection(train));
  });
}

// ---------------- SEAT SELECTION ----------------
const seatSection = document.getElementById('seatSection');
const seatMap = document.getElementById('seatMap');
const seatTrainTitle = document.getElementById('seatTrainTitle');
const selectedCountEl = document.getElementById('selectedCount');
const proceedBtn = document.getElementById('proceedToPassengers');

async function openSeatSelection(train) {
  selectedTrain = train;
  selectedSeats = [];
  seatTrainTitle.textContent = `${train.name} - Select Seats`;

  document.getElementById('searchSection').classList.add('hidden');
  seatSection.classList.remove('hidden');

  seatMap.innerHTML = '<p>Loading seat map...</p>';

  try {
    const res = await fetch(`${API}/trains/${train.id}/seats?date=${journeyDate}`);
    const data = await res.json();
    buildSeatMap(data.totalSeats, data.bookedSeats);
  } catch (err) {
    seatMap.innerHTML = '<p class="error-text">Could not load seats, try again.</p>';
  }
}

function buildSeatMap(totalSeats, bookedSeats) {
  seatMap.innerHTML = '';
  for (let i = 1; i <= totalSeats; i++) {
    const btn = document.createElement('button');
    btn.className = 'seat';
    btn.textContent = i;

    if (bookedSeats.includes(i)) {
      btn.classList.add('booked');
      btn.disabled = true;
    } else {
      btn.classList.add('available');
      btn.addEventListener('click', () => toggleSeat(i, btn));
    }
    seatMap.appendChild(btn);
  }
  updateSeatSummary();
}

function toggleSeat(seatNo, btn) {
  const idx = selectedSeats.indexOf(seatNo);
  if (idx > -1) {
    selectedSeats.splice(idx, 1);
    btn.classList.remove('selected');
    btn.classList.add('available');
  } else {
    if (selectedSeats.length >= 6) {
      alert('You can book max 6 seats at a time');
      return;
    }
    selectedSeats.push(seatNo);
    btn.classList.remove('available');
    btn.classList.add('selected');
  }
  updateSeatSummary();
}

function updateSeatSummary() {
  selectedCountEl.textContent = `${selectedSeats.length} seat(s) selected`;
  proceedBtn.disabled = selectedSeats.length === 0;
}

document.getElementById('backToSearch').addEventListener('click', () => showPage('home'));

proceedBtn.addEventListener('click', () => {
  seatSection.classList.add('hidden');
  buildPassengerForm();
  document.getElementById('passengerSection').classList.remove('hidden');
});

// ---------------- PASSENGER DETAILS ----------------
const passengerFields = document.getElementById('passengerFields');
const passengerForm = document.getElementById('passengerForm');

document.getElementById('backToSeats').addEventListener('click', () => {
  document.getElementById('passengerSection').classList.add('hidden');
  seatSection.classList.remove('hidden');
});

function buildPassengerForm() {
  passengerFields.innerHTML = '';
  selectedSeats.forEach((seat, i) => {
    const block = document.createElement('div');
    block.className = 'passenger-block';
    block.innerHTML = `
      <h4>Passenger ${i + 1} - Seat ${seat}</h4>
      <div class="form-row">
        <div class="form-group">
          <label>Full Name</label>
          <input type="text" class="p-name" required>
        </div>
        <div class="form-group">
          <label>Age</label>
          <input type="number" class="p-age" min="1" max="120" required>
        </div>
        <div class="form-group">
          <label>Gender</label>
          <select class="p-gender">
            <option>Male</option>
            <option>Female</option>
            <option>Other</option>
          </select>
        </div>
      </div>
    `;
    passengerFields.appendChild(block);
  });
}

passengerForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const names = document.querySelectorAll('.p-name');
  const ages = document.querySelectorAll('.p-age');
  const genders = document.querySelectorAll('.p-gender');

  const passengers = [];
  for (let i = 0; i < names.length; i++) {
    const age = parseInt(ages[i].value);
    if (!names[i].value.trim() || !age || age <= 0) {
      alert('Please fill valid details for all passengers');
      return;
    }
    passengers.push({
      name: names[i].value.trim(),
      age: age,
      gender: genders[i].value
    });
  }

  try {
    const res = await fetch(`${API}/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        trainId: selectedTrain.id,
        journeyDate: journeyDate,
        passengers: passengers,
        seats: selectedSeats
      })
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'booking failed');

    savePnrLocally(data.pnr);
    showConfirmation(data.pnr, data.totalFare);
  } catch (err) {
    alert(err.message);
  }
});

// ---------------- CONFIRMATION ----------------
function showConfirmation(pnr, fare) {
  document.getElementById('passengerSection').classList.add('hidden');
  document.getElementById('confirmSection').classList.remove('hidden');
  document.getElementById('pnrDisplay').textContent = pnr;
  document.getElementById('fareDisplay').textContent = `Total Fare Paid: ₹${fare}`;
}

document.getElementById('bookAnother').addEventListener('click', () => {
  document.getElementById('confirmSection').classList.add('hidden');
  trainResults.innerHTML = '';
  searchForm.reset();
  showPage('home');
});

// ---------------- MY BOOKINGS ----------------
// we don't have user accounts here, so just remember PNRs in this browser
function savePnrLocally(pnr) {
  const list = JSON.parse(localStorage.getItem('myPnrs') || '[]');
  list.unshift(pnr);
  localStorage.setItem('myPnrs', JSON.stringify(list));
}

function renderSavedPnrs() {
  const listDiv = document.getElementById('savedPnrList');
  const pnrs = JSON.parse(localStorage.getItem('myPnrs') || '[]');

  if (pnrs.length === 0) {
    listDiv.innerHTML = '<p class="hint">No bookings made from this browser yet.</p>';
    return;
  }

  listDiv.innerHTML = '';
  pnrs.forEach(pnr => {
    const btn = document.createElement('button');
    btn.textContent = `PNR: ${pnr}`;
    btn.addEventListener('click', () => lookupPnr(pnr));
    listDiv.appendChild(btn);
  });
}

document.getElementById('lookupBtn').addEventListener('click', () => {
  const pnr = document.getElementById('pnrInput').value.trim();
  if (pnr) lookupPnr(pnr);
});

async function lookupPnr(pnr) {
  const detailsDiv = document.getElementById('bookingDetails');
  detailsDiv.innerHTML = '<p>Loading...</p>';

  try {
    const res = await fetch(`${API}/bookings/${pnr}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'PNR not found');

    let passengersHtml = data.passengers.map(p =>
      `<li>${p.name} (${p.age}, ${p.gender}) - Seat ${p.seat_no}</li>`
    ).join('');

    detailsDiv.innerHTML = `
      <div class="train-card" style="flex-direction:column; align-items:flex-start;">
        <h3>${data.train_name} (${data.train_no})</h3>
        <p>${data.source} &rarr; ${data.destination} | ${data.departure_time.slice(0,5)} - ${data.arrival_time.slice(0,5)}</p>
        <p>Journey Date: ${data.journey_date.split('T')[0]}</p>
        <p>Status: <strong>${data.status}</strong></p>
        <p>Fare Paid: ₹${data.total_fare}</p>
        <ul style="margin-top:10px; margin-left:18px;">${passengersHtml}</ul>
        ${data.status === 'CONFIRMED' ? `<button id="cancelBtn" class="btn-secondary" style="margin-top:12px;">Cancel Booking</button>` : ''}
      </div>
    `;

    const cancelBtn = document.getElementById('cancelBtn');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', async () => {
        if (!confirm('Are you sure you want to cancel this ticket?')) return;
        await fetch(`${API}/bookings/${pnr}`, { method: 'DELETE' });
        lookupPnr(pnr);
      });
    }
  } catch (err) {
    detailsDiv.innerHTML = `<p class="error-text">${err.message}</p>`;
  }
}
