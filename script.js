function updateUI(word, color) {
    const logView = document.getElementById('log-view');
    const lockedView = document.getElementById('locked-view');
    const lockedWord = document.getElementById('locked-word');
    const lockedSquare = document.getElementById('locked-square');
    const lockedHex = document.getElementById('locked-hex');

    if (word) {
        logView.style.display = 'none';
        lockedView.style.display = 'block';
        lockedWord.innerText = word;
        lockedSquare.style.backgroundColor = color;
        lockedHex.innerText = color;

        // --- NEW: DYNAMIC FONT RESIZING ---
        // If the word is long, make the font smaller
        if (word.length > 6) {
            lockedWord.style.fontSize = "10vw"; 
        } else if (word.length > 4) {
            lockedWord.style.fontSize = "12vw";
        } else {
            lockedWord.style.fontSize = "15vw";
        }
    } else {
        logView.style.display = 'block';
        lockedView.style.display = 'none';
    }
}
