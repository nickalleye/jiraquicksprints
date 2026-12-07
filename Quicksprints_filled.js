// ==UserScript==
// @name         Jira Sprint Helper - filled fields
// @version      1.0
// ==/UserScript==

(function() {
    'use strict';

    // Sprint mapping (number -> Sprint ID) + dates
    const sprintMap = {
        '79 (august-26)': { id: '8540', num: '79' },
        '80 (september-26)': { id: '8541', num: '80' },
        '81 (october-26)': { id: '8622', num: '81' },
        '82 (november-26)': { id: '8623', num: '82' },
        '83 (december-26)': { id: '8756', num: '83' }
    };

    // Open sprint selection
    function openSprintSelector() {
        const sprintField = document.getElementById('customfield_12501-val');
        if (!sprintField) return false;
        
        const editIcon = sprintField.querySelector('.overlay-icon, .aui-iconfont-edit');
        if (editIcon) {
            editIcon.click();
        } else {
            sprintField.click();
        }
        return true;
    }

    // choosing sprint by ID
    async function selectSprintById(sprintNumber, sprintId) {
        if (!openSprintSelector()) {
            console.error('Не удалось открыть выбор спринта');
            return false;
        }
        
        await waitForDialog();
        
        const sprintItem = await findSprintByIdInDialog(sprintId);
        
        if (sprintItem) {
            sprintItem.click();
            await waitForDialogClose();
            await verifySprintSelected(sprintNumber);
            return true;
        } else {
            // trying through API
            return await setSprintViaAPI(sprintId);
        }
    }
    
    // dialog open awaiting
    function waitForDialog(timeout = 5000) {
        return new Promise((resolve) => {
            const startTime = Date.now();
            const checkDialog = setInterval(() => {
                const dialog = document.querySelector('[role="dialog"], .aui-dialog, .dialog, [class*="sprint-selector"]');
                if (dialog && dialog.offsetParent !== null) {
                    clearInterval(checkDialog);
                    setTimeout(resolve, 500);
                } else if (Date.now() - startTime > timeout) {
                    clearInterval(checkDialog);
                    resolve();
                }
            }, 100);
        });
    }
    
    // dialog close awaiting
    function waitForDialogClose(timeout = 5000) {
        return new Promise((resolve) => {
            const startTime = Date.now();
            const checkClose = setInterval(() => {
                const dialog = document.querySelector('[role="dialog"], .aui-dialog, .dialog');
                if (!dialog || dialog.offsetParent === null) {
                    clearInterval(checkClose);
                    resolve();
                } else if (Date.now() - startTime > timeout) {
                    clearInterval(checkClose);
                    resolve();
                }
            }, 200);
        });
    }
    
    // searching for sprint in dialog
    function findSprintByIdInDialog(sprintId) {
        return new Promise((resolve) => {
            let attempts = 0;
            const maxAttempts = 20;
            
            const searchInterval = setInterval(() => {
                attempts++;
                
                // searching for the element with data-sprint-id
                const byDataAttr = document.querySelector(`[data-sprint-id="${sprintId}"], [data-id="${sprintId}"]`);
                if (byDataAttr) {
                    clearInterval(searchInterval);
                    resolve(byDataAttr);
                    return;
                }
                
                // searching for every possible element
                const items = document.querySelectorAll('[role="option"], .ghx-sprint-option, .sprint-item, li[class*="sprint"]');
                for (let item of items) {
                    const idAttr = item.getAttribute('data-sprint-id') || 
                                  item.getAttribute('data-id') || 
                                  item.getAttribute('data-value');
                    
                    if (idAttr === sprintId) {
                        clearInterval(searchInterval);
                        resolve(item);
                        return;
                    }
                    
                    // checking text for ID
                    if (item.textContent && item.textContent.includes(sprintId)) {
                        clearInterval(searchInterval);
                        resolve(item);
                        return;
                    }
                }
                
                if (attempts >= maxAttempts) {
                    clearInterval(searchInterval);
                    resolve(null);
                }
            }, 100);
        });
    }
    
    // checking sprint selection
    async function verifySprintSelected(sprintNumber) {
        await new Promise(r => setTimeout(r, 800));
        const sprintField = document.getElementById('customfield_12501-val');
        return sprintField && sprintField.textContent.includes(sprintNumber);
    }
    
    // direct API query
    async function setSprintViaAPI(sprintId) {
        const issueKey = window.location.pathname.split('/').pop();
        const apiUrl = `/rest/api/2/issue/${issueKey}`;
        
        try {
            const response = await fetch(apiUrl, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest'
                },
                body: JSON.stringify({
                    fields: {
                        customfield_12501: parseInt(sprintId)
                    }
                })
            });
            
            if (response.ok) {
                console.log(`✅ Спринт установлен через API`);
                return true;
            }
        } catch (error) {
            console.error('API ошибка:', error);
        }
        return false;
    }

    // Panel creation
    function createSprintPanel() {
        if (document.getElementById('jira-sprint-helper-panel')) return;
        
        const sprintField = document.getElementById('customfield_12501-val');
        if (!sprintField) {
            setTimeout(createSprintPanel, 1000);
            return;
        }
        
        const panel = document.createElement('div');
        panel.id = 'jira-sprint-helper-panel';
        panel.style.cssText = `
            position: fixed;
            top: 200px;
            right: 20px;
            z-index: 10000;
            background: white;
            border: 1px solid #DFE1E6;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            width: 170px;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        `;
        
        const header = document.createElement('div');
        header.style.cssText = `
            padding: 12px;
            background: #0052CC;
            color: white;
            border-radius: 8px 8px 0 0;
            font-weight: 600;
            font-size: 14px;
            cursor: move;
            user-select: none;
        `;
        header.textContent = '📋 Sprint-change';
        panel.appendChild(header);
        
        const buttonsContainer = document.createElement('div');
        buttonsContainer.style.cssText = `
            padding: 10px;
            max-height: 400px;
            overflow-y: auto;
        `;
        
        const sprintButtons = document.createElement('div');
        buttonsContainer.appendChild(sprintButtons);
        
        // getting the keys and sorting them
        const sortedKeys = Object.keys(sprintMap).sort((a, b) => {
            return parseInt(sprintMap[a].num) - parseInt(sprintMap[b].num);
        });
        
        // creating buttons in a proper order
        for (let key of sortedKeys) {
            const data = sprintMap[key];
            const id = data.id;
            const num = data.num;
            const btn = document.createElement('button');
            btn.textContent = key;
            btn.style.cssText = `
                display: block;
                width: 100%;
                margin: 5px 0;
                padding: 6px 8px;
                background: #F4F5F7;
                border: none;
                border-radius: 4px;
                cursor: pointer;
                font-size: 11px;
                text-align: left;
                transition: all 0.2s;
                font-family: monospace;
                letter-spacing: 0.3px;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            `;
            btn.title = key;
            
            btn.onmouseover = () => {
                btn.style.background = '#EBECF0';
                btn.style.transform = 'translateX(2px)';
            };
            btn.onmouseout = () => {
                btn.style.background = '#F4F5F7';
                btn.style.transform = 'translateX(0)';
            };
            
            btn.onclick = async () => {
                const originalText = btn.textContent;
                btn.innerHTML = '⏳';
                btn.disabled = true;
                
                const success = await selectSprintById(num, id);
                
                if (success) {
                    btn.innerHTML = '✅';
                    btn.style.background = '#36B37E';
                    btn.style.color = 'white';
                    setTimeout(() => {
                        location.reload();
                    }, 800);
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
        toggleBtn.style.cssText = `
            width: 100%;
            padding: 6px;
            background: #F4F5F7;
            border: none;
            border-radius: 0 0 8px 8px;
            cursor: pointer;
            font-size: 11px;
            font-weight: 500;
        `;
        
        let isExpanded = true;
        toggleBtn.onclick = () => {
            isExpanded = !isExpanded;
            buttonsContainer.style.display = isExpanded ? 'block' : 'none';
            toggleBtn.textContent = isExpanded ? '▲' : '▼';
        };
        
        panel.appendChild(toggleBtn);
        
        // Moving
        let isDragging = false;
        let startX, startY, startLeft, startTop;
        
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
        console.log('✅ Панель спринтов готова (с датами, ширина 170px)');
    }
    
    // Launch
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            setTimeout(createSprintPanel, 1000);
        });
    } else {
        setTimeout(createSprintPanel, 1000);
    }
})();