// ==UserScript==
// @name         Jira Sprint Helper - empty fields
// @version      1.0
// ==/UserScript==

(function() {
    'use strict';

    const sprintNames = {
        '79 (august-26)': 'MGS MS 79 3 Aug. - 28 Aug.',
        '80 (september-26)': 'MGS MS 80 31 Aug. - 25 Sep.',
        '81 (october-26)': 'MGS MS 81 28 Sep. - 30 Oct.',
        '82 (november-26)': 'MGS MS 82 02 Nov. - 27 Nov.',
        '83 (december-26)': 'MGS MS 83 30 Nov. - 25 Dec.'
    };

    async function openSprintSelector() {
        const editButton = document.querySelector('.trigger-label, .edit-link, .edit-field');
        if (editButton && editButton.textContent.includes('Edit')) {
            editButton.click();
            await waitForInputField();
            return true;
        }
        return false;
    }

    function waitForInputField(timeout = 3000) {
        return new Promise((resolve) => {
            const startTime = Date.now();
            const checkInput = setInterval(() => {
                const input = document.getElementById('customfield_12501-field');
                if (input && input.offsetParent !== null) {
                    clearInterval(checkInput);
                    setTimeout(resolve, 300);
                } else if (Date.now() - startTime > timeout) {
                    clearInterval(checkInput);
                    resolve();
                }
            }, 100);
        });
    }

    async function selectSprintViaInput(sprintName) {
        const input = document.getElementById('customfield_12501-field');
        if (!input) return false;
        
        input.focus();
        input.click();
        await new Promise(r => setTimeout(r, 200));
        
        input.value = '';
        input.value = sprintName;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        
        await waitForSuggestions();
        
        const suggestionsContainer = document.getElementById('customfield_12501-suggestions');
        if (suggestionsContainer) {
            const suggestions = suggestionsContainer.querySelectorAll('[role="option"], .aui-ss-option, .suggestion, li');
            for (let suggestion of suggestions) {
                if (suggestion.textContent.includes(sprintName)) {
                    suggestion.click();
                    await new Promise(r => setTimeout(r, 500));
                    const enterEvent = new KeyboardEvent('keydown', {
                        key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true
                    });
                    input.dispatchEvent(enterEvent);
                    return true;
                }
            }
        }
        return false;
    }

    function waitForSuggestions(timeout = 3000) {
        return new Promise((resolve) => {
            const startTime = Date.now();
            const checkSuggest = setInterval(() => {
                const suggestions = document.getElementById('customfield_12501-suggestions');
                if (suggestions && suggestions.children.length > 0 && suggestions.offsetParent !== null) {
                    clearInterval(checkSuggest);
                    setTimeout(resolve, 300);
                } else if (Date.now() - startTime > timeout) {
                    clearInterval(checkSuggest);
                    resolve();
                }
            }, 100);
        });
    }

    async function selectSprint(sprintNumber, sprintName) {
        if (!await openSprintSelector()) return false;
        return await selectSprintViaInput(sprintName);
    }

    function createSprintPanel() {
        if (document.getElementById('jira-sprint-helper-panel')) return;
        
        // Проверяем, что поле пустое
        const sprintField = document.getElementById('customfield_12501-val');
        if (sprintField && sprintField.textContent.trim()) {
            return;
        }
        
        // Проверяем наличие кнопки Edit
        const editButton = document.querySelector('.trigger-label, .edit-link, .edit-field');
        if (!editButton) {
            setTimeout(createSprintPanel, 1000);
            return;
        }
        
        const panel = document.createElement('div');
        panel.id = 'jira-sprint-helper-panel';
        panel.style.cssText = `position:fixed;top:200px;right:20px;z-index:10000;background:white;border:1px solid #DFE1E6;border-radius:8px;box-shadow:0 4px 12px rgba(0,0,0,0.15);width:170px;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;`;
        
        const header = document.createElement('div');
        header.style.cssText = `padding:12px;background:#0052CC;color:white;border-radius:8px 8px 0 0;font-weight:600;font-size:14px;cursor:move;user-select:none;`;
        header.textContent = '📋 Sprint-set';
        panel.appendChild(header);
        
        const buttonsContainer = document.createElement('div');
        buttonsContainer.style.cssText = `padding:10px;max-height:400px;overflow-y:auto;`;
        const sprintButtons = document.createElement('div');
        buttonsContainer.appendChild(sprintButtons);
        
        const sortedNumbers = Object.keys(sprintNames).sort((a,b) => parseInt(a)-parseInt(b));
        for (let number of sortedNumbers) {
            const name = sprintNames[number];
            const btn = document.createElement('button');
            btn.textContent = `${number}`;
            btn.style.cssText = `
                display:block;
                width:100%;
                margin:5px 0;
                padding:6px 8px;
                background:#F4F5F7;
                border:none;
                border-radius:4px;
                cursor:pointer;
                font-size:11px;
                text-align:left;
                transition:all 0.2s;
                font-family:monospace;
                letter-spacing:0.3px;
                white-space:nowrap;
                overflow:hidden;
                text-overflow:ellipsis;
            `;
            btn.title = `${number}`;
            
            btn.onmouseover = () => { btn.style.background = '#EBECF0'; btn.style.transform = 'translateX(2px)'; };
            btn.onmouseout = () => { btn.style.background = '#F4F5F7'; btn.style.transform = 'translateX(0)'; };
            btn.onclick = async () => {
                const originalText = btn.textContent;
                btn.innerHTML = '⏳';
                btn.disabled = true;
                const success = await selectSprint(number, name);
                if (success) {
                    btn.innerHTML = '✅';
                    btn.style.background = '#36B37E';
                    btn.style.color = 'white';
                    setTimeout(() => location.reload(), 800);
                } else {
                    btn.innerHTML = '❌';
                    btn.style.background = '#FF5630';
                    btn.style.color = 'white';
                    setTimeout(() => {
                        btn.textContent = originalText;
                        btn.style.background = '#F4F5F7';
                        btn.style.color = '';
                        btn.disabled = false;
                    }, 1500);
                }
            };
            sprintButtons.appendChild(btn);
        }
        
        panel.appendChild(buttonsContainer);
        
        const toggleBtn = document.createElement('button');
        toggleBtn.textContent = '▲';
        toggleBtn.style.cssText = `width:100%;padding:6px;background:#F4F5F7;border:none;border-radius:0 0 8px 8px;cursor:pointer;font-size:11px;font-weight:500;`;
        let isExpanded = true;
        toggleBtn.onclick = () => {
            isExpanded = !isExpanded;
            buttonsContainer.style.display = isExpanded ? 'block' : 'none';
            toggleBtn.textContent = isExpanded ? '▲' : '▼';
        };
        panel.appendChild(toggleBtn);
        
        let isDragging = false, startX, startY, startLeft, startTop;
        header.onmousedown = (e) => {
            isDragging = true;
            startX = e.clientX;
            startY = e.clientY;
            startLeft = panel.offsetLeft;
            startTop = panel.offsetTop;
            panel.style.right = 'auto';
            panel.style.left = startLeft + 'px';
            panel.style.top = startTop + 'px';
            header.style.cursor = 'grabbing';
            e.preventDefault();
        };
        document.addEventListener('mousemove', (e) => {
            if (isDragging) {
                panel.style.left = (startLeft + (e.clientX - startX)) + 'px';
                panel.style.top = (startTop + (e.clientY - startY)) + 'px';
            }
        });
        document.addEventListener('mouseup', () => {
            isDragging = false;
            header.style.cursor = 'move';
        });
        
        document.body.appendChild(panel);
        console.log('✅ Панель спринтов (пустые поля) - обновлена до версии 3.0');
    }
    
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(createSprintPanel, 1000));
    } else {
        setTimeout(createSprintPanel, 1000);
    }
})();