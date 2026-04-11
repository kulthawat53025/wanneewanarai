document.addEventListener('DOMContentLoaded', () => {
    const calendarContainer = document.getElementById('calendar-container');
    const dateDisplay = document.getElementById('date-display');
    const wordInput = document.getElementById('wordInput');
    const confirmBtn = document.getElementById('confirmBtn');
    const colorPicker = document.getElementById('hiddenColorPicker');
    const visualSquare = document.getElementById('visual-square');
    const wordHistory = document.getElementById('word-history');

    // State management
    let selectedColor = '#1a1a1a';
    const todayKey = new Date().toISOString().split('T')[0];

    // Initialize Date Display
    const options = { weekday: 'long', month: 'long', day: 'numeric' };
    dateDisplay.innerText = new Date().toLocaleDateString('en-US', options);

    // Load Data
    const savedData = JSON.parse(localStorage.getItem('habitData') || '{}');

    // Create Calendar (31 rows x 12 columns)
    for (let day = 1; day <= 31; day++) {
        for (let month = 0; month < 12; month++) {
            const square = document.createElement('div');
            square.className = 'day-square';
            
            // Check if date is valid for the month
            const date = new Date(2026, month, day);
            if (date.getMonth() === month) {
                const key = date.toISOString().split('T')[0];
                if (savedData[key]) {
                    square.style.backgroundColor = savedData[key].color;
                }
            } else {
                square.style.opacity = '0'; // Hide invalid dates
            }
            calendarContainer.appendChild(square);
        }
    }

    // Load History Labels
    Object.values(savedData).forEach(entry => {
        if(entry.word) {
            const span = document.createElement('span');
            span.innerText = entry.word + " • ";
            wordHistory.appendChild(span);
        }
    });

    // Color Picker logic
    colorPicker.addEventListener('input', (e) => {
        selectedColor = e.target.value;
        visualSquare.style.backgroundColor = selectedColor;
        visualSquare.style.border = 'none';
    });

    // Save & Lock Logic
    confirmBtn.addEventListener('click', () => {
        const word = wordInput.value.trim();
        if (!word) return alert("Please enter a word.");

        savedData[todayKey] = { word: word, color: selectedColor };
        localStorage.setItem('habitData', JSON.stringify(savedData));
        location.reload(); // Refresh to lock UI
    });

    // Handle initial UI state
    if (savedData[todayKey]) {
        updateUI(savedData[todayKey].word, savedData[todayKey].color);
    }

    function updateUI(word, color) {
        const logView = document.getElementById('log-view');
        const lockedView = document.getElementById('locked-view');
        const lockedWord = document.getElementById('locked-word');
        const lockedSquare = document.getElementById('locked-square');
        const lockedHex = document.getElementById('locked-hex');

        if (word) {
            logView.style.display = 'none';
            lockedView.style.display = 'flex';
            lockedWord.innerText = word;
            lockedSquare.style.backgroundColor = color;
            lockedHex.innerText = color;

            // --- FONT SCALING LOGIC ---
            // Forces font to stay on one line based on character length
            let len = word.length;
            if (len <= 4) {
                lockedWord.style.fontSize = "6.5rem";
            } else if (len <= 7) {
                lockedWord.style.fontSize = "4.5rem";
            } else if (len <= 12) {
                lockedWord.style.fontSize = "3rem";
            } else {
                lockedWord.style.fontSize = "2rem";
            }
        }
    }
});
