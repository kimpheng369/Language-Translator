document.addEventListener('DOMContentLoaded', () => {
    const sourceSelect = document.getElementById('source-lang-select');
    const targetSelect = document.getElementById('target-lang-select');
    const sourceInput = document.getElementById('source-input');
    const targetOutput = document.getElementById('target-output');
    const charCounter = document.getElementById('char-counter');
    const translateBtn = document.getElementById('translate-btn');
    const translateLoader = document.getElementById('translate-loader');
    const autoTranslateChk = document.getElementById('auto-translate-chk');
    const swapBtn = document.getElementById('swap-btn');
    const clearBtn = document.getElementById('clear-btn');

    const dictateBtn = document.getElementById('dictate-btn');
    const copyBtn = document.getElementById('copy-btn');
    const speakBtn = document.getElementById('speak-btn');

    const themeToggle = document.getElementById('theme-toggle');
    const historyToggle = document.getElementById('history-toggle');
    const historySidebar = document.getElementById('history-sidebar');
    const closeHistory = document.getElementById('close-history');
    const historyList = document.getElementById('history-list');
    const clearHistoryBtn = document.getElementById('clear-history-btn');

    const toastNotification = document.getElementById('toast-notification');
    const toastMessage = document.getElementById('toast-message');

    let languages = {};
    let debounceTimer;
    let recognition;
    let isRecording = false;
    let isSwapping = false;
    let history = JSON.parse(localStorage.getItem('aura_translate_history')) || [];

    initTheme();
    loadLanguages();
    renderHistory();
    setupSpeechRecognition();

    sourceSelect.addEventListener('change', () => {
        if (sourceInput.value.trim() && !isSwapping) {
            performTranslation();
        }
    });
    targetSelect.addEventListener('change', () => {
        if (sourceInput.value.trim() && !isSwapping) {
            performTranslation();
        }
    });

    function initTheme() {
        const savedTheme = localStorage.getItem('theme') || 'dark';
        if (savedTheme === 'light') {
            document.body.classList.remove('dark-theme');
            document.body.classList.add('light-theme');
        } else {
            document.body.classList.remove('light-theme');
            document.body.classList.add('dark-theme');
        }
    }

    themeToggle.addEventListener('click', () => {
        if (document.body.classList.contains('dark-theme')) {
            document.body.classList.replace('dark-theme', 'light-theme');
            localStorage.setItem('theme', 'light');
        } else {
            document.body.classList.replace('light-theme', 'dark-theme');
            localStorage.setItem('theme', 'dark');
        }
    });

    function showToast(message, type = 'info') {
        toastMessage.innerText = message;
        toastNotification.className = `toast ${type === 'error' ? 'toast-error' : ''}`;
        toastNotification.classList.remove('hidden');
        setTimeout(() => {
            toastNotification.classList.add('hidden');
        }, 3000);
    }

    // API Calls 
    async function loadLanguages() {
        try {
            const response = await fetch('/api/languages');
            const data = await response.json();
            
            if (data.success) {
                languages = data.languages;
                populateLanguageDropdowns();
            } else {
                throw new Error(data.error || 'Failed to fetch languages');
            }
        } catch (error) {
            console.error('Error loading languages:', error);
            showToast('Using local backup language list.', 'error');
            // Fallback list
            languages = {
                "English": "en",
                "Spanish": "es",
                "French": "fr",
                "German": "de",
                "Italian": "it",
                "Turkish": "tr",
                "Chinese (Simplified)": "zh-CN",
                "Japanese": "ja",
                "Russian": "ru",
                "Portuguese": "pt",
                "Arabic": "ar"
            };
            populateLanguageDropdowns();
        }
    }

    function populateLanguageDropdowns() {

        const sortedLangs = Object.keys(languages).sort();
        
        sortedLangs.forEach(lang => {
            const code = languages[lang];

            const sourceOpt = document.createElement('option');
            sourceOpt.value = code;
            sourceOpt.textContent = lang;
            sourceSelect.appendChild(sourceOpt);

            const targetOpt = document.createElement('option');
            targetOpt.value = code;
            targetOpt.textContent = lang;
            targetSelect.appendChild(targetOpt);
        });

        sourceSelect.value = 'auto';

        if (languages['Spanish']) {
            targetSelect.value = 'es';
        } else if (languages['Spanish (Spain)']) {
            targetSelect.value = languages['Spanish (Spain)'];
        } else {
            targetSelect.value = 'es';
        }

        buildCustomSelect(sourceSelect);
        buildCustomSelect(targetSelect);
    }

    async function performTranslation() {
        const text = sourceInput.value.trim();
        const sourceLang = sourceSelect.value;
        const targetLang = targetSelect.value;

        if (!text) {
            targetOutput.value = '';
            return;
        }

        translateLoader.classList.remove('hidden');

        try {
            const response = await fetch('/api/translate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    text: text,
                    source_lang: sourceLang,
                    target_lang: targetLang
                })
            });
            const data = await response.json();

            if (data.success) {
                targetOutput.value = data.translated_text;
                saveToHistory(text, data.translated_text, sourceLang, targetLang);
            } else {
                throw new Error(data.error || 'Translation failed');
            }
        } catch (error) {
            console.error('Translation error:', error);
            showToast('Translation error. Check connection.', 'error');
            targetOutput.value = `[Error: ${error.message}]`;
        } finally {
            translateLoader.classList.add('hidden');
        }
    }

    sourceInput.addEventListener('input', () => {
        const textLength = sourceInput.value.length;
        charCounter.textContent = `${textLength} / 5000`;

        if (autoTranslateChk.checked) {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
                performTranslation();
            }, 800);
        }
    });

    translateBtn.addEventListener('click', performTranslation);

    swapBtn.addEventListener('click', () => {
        isSwapping = true;
        const sourceVal = sourceSelect.value;
        const targetVal = targetSelect.value;
        
        const sourceText = sourceInput.value.trim();
        const targetText = targetOutput.value.trim();
        if (sourceVal === 'auto') {

            sourceSelect.value = targetVal;
            targetSelect.value = 'en';
        } else {
            sourceSelect.value = targetVal;
            targetSelect.value = sourceVal;
        }

        sourceSelect.dispatchEvent(new Event('change'));
        targetSelect.dispatchEvent(new Event('change'));
        isSwapping = false;

        sourceInput.value = targetText;
        targetOutput.value = sourceText;
        charCounter.textContent = `${sourceInput.value.length} / 5000`;

        if (sourceInput.value.trim()) {
            performTranslation();
        }
    });


    clearBtn.addEventListener('click', () => {
        sourceInput.value = '';
        targetOutput.value = '';
        charCounter.textContent = '0 / 5000';
        translateLoader.classList.add('hidden');
        if (isRecording) {
            recognition.stop();
        }
    });

    copyBtn.addEventListener('click', () => {
        const text = targetOutput.value.trim();
        if (!text || text.startsWith('[Error:')) {
            showToast('Nothing to copy!', 'error');
            return;
        }

        navigator.clipboard.writeText(text)
            .then(() => {
                showToast('Translation copied to clipboard!');
            })
            .catch(err => {
                showToast('Failed to copy text.', 'error');
            });
    });

    speakBtn.addEventListener('click', () => {
        const text = targetOutput.value.trim();
        if (!text || text.startsWith('[Error:')) {
            showToast('Nothing to play!', 'error');
            return;
        }

        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        const targetLang = targetSelect.value;

        utterance.lang = targetLang;

        speakBtn.classList.add('playing');
        speakBtn.querySelector('i').setAttribute('data-lucide', 'volume-x');
        lucide.createIcons();

        utterance.onend = () => {
            speakBtn.classList.remove('playing');
            speakBtn.querySelector('i').setAttribute('data-lucide', 'volume-2');
            lucide.createIcons();
        };
        utterance.onerror = () => {
            speakBtn.classList.remove('playing');
            speakBtn.querySelector('i').setAttribute('data-lucide', 'volume-2');
            lucide.createIcons();
            showToast('Voice playback error.', 'error');
        };

        window.speechSynthesis.speak(utterance);
    });

    function setupSpeechRecognition() {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            dictateBtn.style.display = 'none'; 
            return;
        }

        recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;

        recognition.onstart = () => {
            isRecording = true;
            dictateBtn.classList.add('recording');
            dictateBtn.querySelector('i').style.color = '#ef4444';
            showToast('Listening... Speak now.');
        };

        recognition.onresult = (event) => {
            const speechToText = event.results[0][0].transcript;
            sourceInput.value = sourceInput.value ? sourceInput.value + ' ' + speechToText : speechToText;
            charCounter.textContent = `${sourceInput.value.length} / 5000`;

            performTranslation();
        };

        recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            showToast(`Voice error: ${event.error}`, 'error');
            stopDictation();
        };

        recognition.onend = () => {
            stopDictation();
        };
    }

    function stopDictation() {
        isRecording = false;
        dictateBtn.classList.remove('recording');
        dictateBtn.querySelector('i').removeAttribute('style');
    }

    dictateBtn.addEventListener('click', () => {
        if (!recognition) {
            showToast('Speech recognition not supported in this browser.', 'error');
            return;
        }

        if (isRecording) {
            recognition.stop();
        } else {
            const currentSourceLang = sourceSelect.value;
            recognition.lang = currentSourceLang === 'auto' ? 'en-US' : currentSourceLang;
            recognition.start();
        }
    });

    function saveToHistory(source, translated, srcLang, targetLang) {
        if (history.length > 0) {
            const last = history[0];
            if (last.source === source && last.srcLang === srcLang && last.targetLang === targetLang) {
                return;
            }
        }

        const historyItem = {
            id: Date.now(),
            source,
            translated,
            srcLang,
            targetLang,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };

        history.unshift(historyItem);
        if (history.length > 20) {
            history.pop();
        }

        localStorage.setItem('aura_translate_history', JSON.stringify(history));
        renderHistory();
    }

    function renderHistory() {
        historyList.innerHTML = '';
        
        if (history.length === 0) {
            historyList.innerHTML = `
                <li class="history-empty">
                    <i data-lucide="folder-open"></i>
                    <p>No translation history yet.<br>Start translating to see them here.</p>
                </li>
            `;
            lucide.createIcons();
            return;
        }

        history.forEach(item => {
            const li = document.createElement('li');
            li.className = 'history-item';
            li.dataset.id = item.id;
            
            li.innerHTML = `
                <div class="history-item-langs">
                    <span>${item.srcLang === 'auto' ? 'Auto' : item.srcLang}</span>
                    <i data-lucide="arrow-right"></i>
                    <span>${item.targetLang}</span>
                </div>
                <div class="history-item-text">${escapeHtml(item.source)}</div>
                <div class="history-item-translated">${escapeHtml(item.translated)}</div>
                <button class="history-item-delete" title="Delete entry">
                    <i data-lucide="x"></i>
                </button>
            `;

            const delBtn = li.querySelector('.history-item-delete');
            delBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                deleteHistoryItem(item.id);
            });

            li.addEventListener('click', () => {
                sourceSelect.value = item.srcLang;
                targetSelect.value = item.targetLang;
                sourceSelect.dispatchEvent(new Event('change'));
                targetSelect.dispatchEvent(new Event('change'));
                sourceInput.value = item.source;
                targetOutput.value = item.translated;
                charCounter.textContent = `${item.source.length} / 5000`;
                closeHistorySidebar();
            });

            historyList.appendChild(li);
        });

        lucide.createIcons();
    }

    function deleteHistoryItem(id) {
        history = history.filter(item => item.id !== id);
        localStorage.setItem('aura_translate_history', JSON.stringify(history));
        renderHistory();
    }

    clearHistoryBtn.addEventListener('click', () => {
        history = [];
        localStorage.removeItem('aura_translate_history');
        renderHistory();
        showToast('History cleared.');
    });

    function openHistorySidebar() {
        historySidebar.classList.add('open');
    }

    function closeHistorySidebar() {
        historySidebar.classList.remove('open');
    }

    historyToggle.addEventListener('click', openHistorySidebar);
    closeHistory.addEventListener('click', closeHistorySidebar);

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeHistorySidebar();
        }
    });

    function buildCustomSelect(selectElement) {
        const container = document.createElement('div');
        container.className = 'custom-select-container';
        if (selectElement.id === 'source-lang-select') {
            container.id = 'source-select-container';
        } else {
            container.id = 'target-select-container';
        }

        const trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.className = 'custom-select-trigger';
        
        const triggerText = document.createElement('span');
        triggerText.textContent = selectElement.options[selectElement.selectedIndex].text;
        trigger.appendChild(triggerText);

        const chevron = document.createElement('i');
        chevron.setAttribute('data-lucide', 'chevron-down');
        trigger.appendChild(chevron);
        container.appendChild(trigger);

        // Panel
        const panel = document.createElement('div');
        panel.className = 'custom-select-dropdown hidden';

        // Search box
        const searchWrapper = document.createElement('div');
        searchWrapper.className = 'custom-select-search-wrapper';
        
        const searchIcon = document.createElement('i');
        searchIcon.setAttribute('data-lucide', 'search');
        searchWrapper.appendChild(searchIcon);

        const searchInput = document.createElement('input');
        searchInput.type = 'text';
        searchInput.className = 'custom-select-search';
        searchInput.placeholder = 'Search...';
        searchWrapper.appendChild(searchInput);
        panel.appendChild(searchWrapper);

        // Options List
        const optionsList = document.createElement('ul');
        optionsList.className = 'custom-select-options';

        // Add option items
        const updateOptions = () => {
            optionsList.innerHTML = '';
            Array.from(selectElement.options).forEach((opt) => {
                const li = document.createElement('li');
                li.className = 'custom-select-option';
                li.dataset.value = opt.value;
                li.textContent = opt.text;
                
                if (opt.value === selectElement.value) {
                    li.classList.add('selected');
                    const checkIcon = document.createElement('i');
                    checkIcon.setAttribute('data-lucide', 'check');
                    li.appendChild(checkIcon);
                }

                li.addEventListener('click', (e) => {
                    e.stopPropagation();
                    selectElement.value = opt.value;
                    selectElement.dispatchEvent(new Event('change'));
                    closeDropdown();
                });

                optionsList.appendChild(li);
            });
            lucide.createIcons();
        };

        panel.appendChild(optionsList);
        container.appendChild(panel);

        // Insert container right next to the native select
        selectElement.parentNode.insertBefore(container, selectElement.nextSibling);

        // Event handlers
        const toggleDropdown = (e) => {
            e.stopPropagation();
            // Close other open custom selects
            document.querySelectorAll('.custom-select-container').forEach(c => {
                if (c !== container) {
                    c.classList.remove('open');
                    c.querySelector('.custom-select-dropdown').classList.add('hidden');
                }
            });

            container.classList.toggle('open');
            panel.classList.toggle('hidden');
            if (container.classList.contains('open')) {
                searchInput.value = '';
                Array.from(optionsList.children).forEach(li => li.classList.remove('hidden'));
                searchInput.focus();
            }
        };

        const closeDropdown = () => {
            container.classList.remove('open');
            panel.classList.add('hidden');
        };

        trigger.addEventListener('click', toggleDropdown);

        // Search filtering
        searchInput.addEventListener('input', () => {
            const query = searchInput.value.toLowerCase().trim();
            Array.from(optionsList.children).forEach((li) => {
                const text = li.textContent.toLowerCase();
                if (text.includes(query)) {
                    li.classList.remove('hidden');
                } else {
                    li.classList.add('hidden');
                }
            });
        });

        panel.addEventListener('click', (e) => e.stopPropagation());

        // Listen to programmatic updates of the native select value
        selectElement.addEventListener('change', () => {
            triggerText.textContent = selectElement.options[selectElement.selectedIndex].text;
            Array.from(optionsList.children).forEach((li) => {
                if (li.dataset.value === selectElement.value) {
                    li.classList.add('selected');
                    if (!li.querySelector('i')) {
                        const checkIcon = document.createElement('i');
                        checkIcon.setAttribute('data-lucide', 'check');
                        li.appendChild(checkIcon);
                        lucide.createIcons();
                    }
                } else {
                    li.classList.remove('selected');
                    const check = li.querySelector('i');
                    if (check) check.remove();
                }
            });
        });

        // Initialize options list
        updateOptions();

        // Close when clicking anywhere else
        document.addEventListener('click', closeDropdown);
    }

    // Helper Utilities
    function escapeHtml(text) {
        return text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }
});
