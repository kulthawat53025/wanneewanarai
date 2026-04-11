const calendarContainer = document.getElementById('calendar-container');
const dateDisplay = document.getElementById('date-display');
const hiddenColorPicker = document.getElementById('hiddenColorPicker');
const visualSquare = document.getElementById('visual-square');
const wordInput = document.getElementById('wordInput');
const confirmBtn = document.getElementById('confirmBtn');
const wordHistory = document.getElementById('word-history');

// 1. Initialize Date & Data
const today = new Date();
const todayKey = `${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`;
let habits = JSON.parse(localStorage.getItem('habits-2026')) || {};

// 2. Render Calendar
function renderCalendar() {
    calendarContainer.innerHTML = '';
    // 12 Months, 31 Days
    for (let m = 0; m < 12; m++) {
        for (let d = 1; d <= 31; d++) {
            const square = document.createElement('div');
            square.className = 'day-square';
            const key = `2026-${m + 1}-${d}`;
            if (habits[key]) square.style.backgroundColor = habits[key].color;
            calendarContainer.appendChild(square);
        }
    }
}

// 3. Update UI & Text Scaling
function updateUI() {
    const data = habits[todayKey];
    const logView = document.getElementById('log-view');
    const lockedView = document.getElementById('locked-view');
    const lockedWord = document.getElementById('locked-word');
    const lockedSquare = document.getElementById('locked-square');
    const lockedHex = document.getElementById('locked-hex');

    if (data) {
        logView.style.display = 'none';
        lockedView.style.display = 'flex';
        lockedWord.innerText = data.word;
        lockedSquare.style.backgroundColor = data.color;
        lockedHex.innerText = data.color;

        // --- Font Scaling Logic ---
        let len = data.word.length;
        if (len <= 4) lockedWord.style.fontSize = "9rem";
        else if (len <= 8) lockedWord.style.fontSize = "5.5rem";
        else if (len <= 12) lockedWord.style.fontSize = "3.8rem";
        else lockedWord.style.fontSize = "2.5rem";

    } else {
        logView.style.display = 'flex';
        lockedView.style.display = 'none';
    }

    // Update History List
    wordHistory.innerHTML = Object.values(habits)
        .map(h => `<span>${h.word} •</span>`)
        .join(' ');
}

// 4. Event Listeners
hiddenColorPicker.addEventListener('input', (e) => {
    visualSquare.style.backgroundColor = e.target.value;
});

confirmBtn.addEventListener('click', () => {
    const word = wordInput.value.trim();
    const color = hiddenColorPicker.value;
    if (!word) return alert("Please enter a word!");

    habits[todayKey] = { word, color };
    localStorage.setItem('habits-2026', JSON.stringify(habits));
    renderCalendar();
    updateUI();
});

// Init
dateDisplay.innerText = today.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
renderCalendar();
updateUI();
