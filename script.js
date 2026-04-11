const container = document.getElementById('calendar-container');
const dateDisplay = document.getElementById('date-display');
const historyContainer = document.getElementById('word-history');

// Log View Elements
const logView = document.getElementById('log-view');
const colorPicker = document.getElementById('hiddenColorPicker');
const visualSquare = document.getElementById('visual-square');
const wordInput = document.getElementById('wordInput');
const confirmBtn = document.getElementById('confirmBtn');

// Locked View Elements
const lockedView = document.getElementById('locked-view');
const lockedSquare = document.getElementById('locked-square');
const lockedWord = document.getElementById('locked-word');
const lockedHex = document.getElementById('locked-hex');

// Setup Date
const today = new Date();
const start = new Date(today.getFullYear(), 0, 0);
const diff = today - start;
const currentDayIdx = Math.floor(diff / (1000 * 60 * 60 * 24));

// Display Current Date
if(dateDisplay) {
    dateDisplay.innerText = today.toLocaleDateString('en-US', { month: 'long', day: 'numeric', weekday: 'long' });
}

// Load save data securely
let habitData = JSON.parse(localStorage.getItem('habitDatav2')) || {};

function renderGrid() {
    if(!container) return;
    container.innerHTML = '';
    for (let i = 1; i <= 365; i++) {
        const square = document.createElement('div');
        square.classList.add('day-square');
        
        if (habitData[i] && habitData[i].color) {
            square.style.backgroundColor = habitData[i].color;
            square.title = habitData[i].word; 
        }
        
        if (i === currentDayIdx) {
            square.style.boxShadow = "0 0 10px rgba(255, 255, 255, 0.5)";
            square.style.border = "1px solid #fff";
        }
        container.appendChild(square);
    }
}

// Builds the tiny running text at the bottom of the page
function renderHistory() {
    if(!historyContainer) return;
    historyContainer.innerHTML = '';
    for (let i = 1; i <= 365; i++) {
        if (habitData[i] && habitData[i].word) {
            const wordSpan = document.createElement('span');
            wordSpan.innerText = habitData[i].word + ' • '; 
            historyContainer.appendChild(wordSpan);
        }
    }
}

function updateUI() {
    if (!logView || !lockedView) return;
    
    if (habitData[currentDayIdx]) {
        // Today is logged
        logView.style.display = 'none';
        lockedView.style.display = 'block';
        
        const data = habitData[currentDayIdx];
        if(lockedSquare) lockedSquare.style.backgroundColor = data.color;
        if(lockedWord) lockedWord.innerText = data.word;
        if(lockedHex) lockedHex.innerText = data.color.toUpperCase();
    } else {
        // Needs logging
        logView.style.display = 'flex';
        lockedView.style.display = 'none';
    }
}

// Live update square color while picking
if(colorPicker) {
    colorPicker.addEventListener('input', (e) => {
        if(visualSquare) {
            visualSquare.style.backgroundColor = e.target.value;
            visualSquare.style.border = "none";
        }
    });
}

// Confirm Button Action
if(confirmBtn) {
    confirmBtn.addEventListener('click', () => {
        const chosenColor = colorPicker.value;
        const chosenWord = wordInput.value.trim() || "DONE"; 
        
        // Save to browser memory
        habitData[currentDayIdx] = { color: chosenColor, word: chosenWord };
        localStorage.setItem('habitDatav2', JSON.stringify(habitData));
        
        renderGrid();
        renderHistory();
        updateUI();
    });
}

// Initialize on Load
renderGrid();
renderHistory();
updateUI();
