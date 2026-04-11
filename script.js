document.addEventListener('DOMContentLoaded', () => {
    const calendarContainer = document.getElementById('calendar-container');
    const dateDisplay = document.getElementById('date-display');
    const wordInput = document.getElementById('wordInput');
    const confirmBtn = document.getElementById('confirmBtn');
    const colorPicker = document.getElementById('hiddenColorPicker');
    const visualSquare = document.getElementById('visual-square');
    const wordHistory = document.getElementById('word-history');

    // 1. Get Today's Date (e.g., "2026-04-12")
    const now = new Date();
    const todayKey = now.toISOString().split('T')[0];

    // 2. Set Header Date
    const options = { weekday: 'long', month: 'long', day: 'numeric' };
    dateDisplay.innerText = now.toLocaleDateString('en-US', options);

    // 3. Load Data from Browser Storage
    let savedData = JSON.parse(localStorage.getItem('habitData') || '{}');

    // 4. Build the Calendar Grid
    function buildCalendar() {
        calendarContainer.innerHTML = "";
        for (let day = 1; day <= 31; day++) {
            for (let month = 0; month < 12; month++) {
                const square = document.createElement('div');
                square.className = 'day-square';
                
                const date = new Date(2026, month, day);
                
                if (date.getMonth() === month) {
                    const key = date.toISOString().split('T')[0];
                    // If we have a color saved for this date, show it
                    if (savedData[key]) {
                        square.style.backgroundColor = savedData[key].color;
                    }
                } else {
                    square.style.opacity = '0'; // Space for invalid dates
                }
                calendarContainer.appendChild(square);
            }
        }
    }

    // 5. Build Word History
    function loadHistory() {
        wordHistory.innerHTML = "";
        Object.keys(savedData).sort().forEach(key => {
            if(savedData[key].word) {
                const span = document.createElement('span');
                span.innerText = savedData[key].word + " • ";
                wordHistory.appendChild(span);
            }
        });
    }

    // 6. Select Color Interaction
    let selectedColor = '#1a1a1a';
    colorPicker.addEventListener('input', (e) => {
        selectedColor = e.target.value;
        visualSquare.style.backgroundColor = selectedColor;
        visualSquare.style.border = 'none';
    });

    // 7. Save and Lock for Today
    confirmBtn.addEventListener('click', () => {
        const word = wordInput.value.trim();
        if (!word) return alert("Enter a word to lock in your day.");

        savedData[todayKey] = { word: word, color: selectedColor };
        localStorage.setItem('habitData', JSON.stringify(savedData));
        location.reload(); // Refresh to lock the view
    });

    // 8. Decide which UI to show
    if (savedData[todayKey]) {
        // Today is already done - show locked view
        showLockedView(savedData[todayKey].word, savedData[todayKey].color);
    } else {
        // New day - show selection view
        showLogView();
    }

    function showLogView() {
        document.getElementById('log-view').style.display = 'flex';
        document.getElementById('locked-view').style.display = 'none';
    }

    function showLockedView(word, color) {
        const logView = document.getElementById('log-view');
        const lockedView = document.getElementById('locked-view');
        const lockedWord = document.getElementById('locked-word');
        const lockedSquare = document.getElementById('locked-square');
        const lockedHex = document.getElementById('locked-hex');

        logView.style.display = 'none';
        lockedView.style.display = 'flex';
        lockedWord.innerText = word;
        lockedSquare.style.backgroundColor = color;
        lockedHex.innerText = color;

        // Auto-Scale Font Size
        let len = word.length;
        if (len <= 4) lockedWord.style.fontSize = "10rem";
        else if (len <= 7) lockedWord.style.fontSize = "7.5rem";
        else if (len <= 12) lockedWord.style.fontSize = "4.5rem";
        else lockedWord.style.fontSize = "3rem";
    }

    buildCalendar();
    loadHistory();
});
