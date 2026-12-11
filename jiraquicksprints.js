// ==UserScript==
// @name         Jira Sprint Helper
// @version      1.1.3
// @description  Sprint and Fix Version assignment streamlined
// ==/UserScript==

// Changelog:
// 1.0.1 - Confirm sprint selections and scope interactions to visible Sprint controls.
// 1.0.2 - Preserve opening the Jira edit dialog when the Sprint field is absent.
// 1.0.3 - Find sprint options in the field's visible suggestion overlay.
// 1.0.4 - Activate the field-local edit icon for populated Sprint values.
// 1.0.5 - Restore the working field click path and allow a unique visible ID match.
// 1.0.6 - Restore sprint-ID text matching and Jira REST fallback for changes.
// 1.1.0 - Add Fix Version controls using Jira REST API updates.
// 1.1.1 - Group configurable Fix Versions in an easy-to-edit text list.
// 1.1.2 - Clear Due Date before changing Fix Version.
// 1.1.3 - Add a collapsible helper panel.

(function () {
    'use strict';

    const CONFIG = {
        panelId: 'jira-sprint-helper-panel',

        sprintFieldId: 'customfield_12501',

        startupDelay: 1000,

        sprints: [
            {
                number: 1,
                label: '1 (january-27)',
                displayName: 'Sprint 01',
                id: 1111
            },
            {
                number: 2,
                label: '2 (february-27)',
                displayName: 'Sprint 02',
                id: 1112
            },
            {
                number: 3,
                label: '3 (march-27)',
                displayName: 'Sprint 03',
                id: 1113
            },
            {
                number: 4,
                label: '4 (april-27)',
                displayName: 'Sprint 04',
                id: 1114
            },
            {
                number: 5,
                label: '5 (may-27)',
                displayName: 'Sprint 05',
                id: 1115
            },
            {
                number: 6,
                label: '6 (june-27)',
                displayName: 'Sprint 06',
                id: 1116
            }
        ],

        // Add group headings with # and versions as: ID | Version name.
        // Replace these example IDs with the actual Fix Version IDs from Jira.
        fixVersions: `
# Releases
M-44342324234 | 10.0
M-44342324222 | 11.0
`
    };

    const sleep = (ms) =>
        new Promise(resolve => setTimeout(resolve, ms));

    function isVisible(element) {
        if (!element || !element.isConnected) {
            return false;
        }

        const style = window.getComputedStyle(element);

        return (
            style.display !== 'none' &&
            style.visibility === 'visible' &&
            element.getClientRects().length > 0
        );
    }

    function getSprintValueField() {
        return document.getElementById(
            `${CONFIG.sprintFieldId}-val`
        );
    }

    function getSprintInputField() {
        return document.getElementById(
            `${CONFIG.sprintFieldId}-field`
        );
    }

    function getSuggestionsContainer() {
        return document.getElementById(
            `${CONFIG.sprintFieldId}-suggestions`
        );
    }

    function isSprintFieldEmpty() {
        const field = getSprintValueField();

        return !String(field?.textContent || '').trim();
    }

    async function openSprintEditor() {

        const sprintField = getSprintValueField();

        if (!sprintField) {
            return openIssueEditDialog();
        }

        if (!isSprintFieldEmpty() && sprintField) {

            const editIcon =
                sprintField.querySelector(
                    '.overlay-icon, .aui-iconfont-edit'
                );

            if (editIcon) {
                editIcon.click();
                return true;
            }

            sprintField.click();
            return true;
        }

        const fieldContainer =
            sprintField.closest(
                `[data-field-id="${CONFIG.sprintFieldId}"], #${CONFIG.sprintFieldId}, .field-group`
            ) ||
            sprintField.parentElement;

        const editButton = fieldContainer &&
            Array.from(
                fieldContainer.querySelectorAll(
                    '.trigger-label, .edit-link, .edit-field'
                )
            ).find(isVisible);

        if (editButton) {
            editButton.click();
            return true;
        }

        if (isSprintFieldEmpty() && openIssueEditDialog()) {
            return true;
        }

        if (isVisible(sprintField)) {
            sprintField.click();
            return true;
        }

        return false;
    }

    function openIssueEditDialog() {
        const issueEditButton =
            Array.from(
                document.querySelectorAll(
                    '#edit-issue, .issueaction-edit'
                )
            ).find(isVisible);

        if (isVisible(issueEditButton)) {
            issueEditButton.click();
            return true;
        }

        const genericEditButtons =
            Array.from(
                document.querySelectorAll(
                    '.trigger-label, .edit-link, .edit-field'
                )
            ).filter(isVisible);

        if (genericEditButtons.length !== 1) {
            return false;
        }

        genericEditButtons[0].click();
        return true;
    }

    function waitForInput(timeout = 5000) {
        return new Promise(resolve => {

            const started = Date.now();

            const timer = setInterval(() => {

                const field =
                    getSprintInputField();

                if (isVisible(field)) {
                    clearInterval(timer);
                    resolve(true);
                }

                if (
                    Date.now() - started >
                    timeout
                ) {
                    clearInterval(timer);
                    resolve(false);
                }

            }, 100);

        });
    }

    async function waitForSprintValue(
        matchesSprint,
        timeout = 3000,
        includeInputValue = false
    ) {
        const started = Date.now();

        while (Date.now() - started <= timeout) {
            const field = getSprintValueField();
            const input = getSprintInputField();

            if (
                field &&
                matchesSprint(field.textContent || '')
            ) {
                return true;
            }

            if (
                includeInputValue &&
                input &&
                matchesSprint(input.value || '')
            ) {
                return true;
            }

            await sleep(100);
        }

        return false;
    }

    function matchesSprintNumber(value, sprintNumber) {
        return new RegExp(
            `\\b0?${sprintNumber}\\b`
        ).test(value);
    }

    async function selectSprintByName(
        sprintName,
        sprintNumber
    ) {

        const opened =
            await openSprintEditor();

        if (!opened) {
            return null;
        }

        const inputReady =
            await waitForInput();

        if (!inputReady) {
            return null;
        }

        const input =
            getSprintInputField();

        if (!isVisible(input)) {
            return null;
        }

        input.focus();
        input.click();

        await sleep(200);

        input.value = sprintName;

        input.dispatchEvent(
            new Event('input', {
                bubbles: true
            })
        );

        input.dispatchEvent(
            new Event('change', {
                bubbles: true
            })
        );

        await sleep(700);

        const suggestions =
            getSuggestionsContainer();

        if (!isVisible(suggestions)) {
            return false;
        }

        const options =
            suggestions.querySelectorAll(
                '[role="option"], .aui-ss-option, .suggestion, li'
            );

        const expectedName =
            sprintName.toLowerCase();

        const option =
            Array.from(options).find(item =>
                isVisible(item) &&
                item.textContent
                    .trim()
                    .toLowerCase()
                    .includes(expectedName)
            );

        if (!option) {
            return false;
        }

        option.click();

        await sleep(500);

        input.dispatchEvent(
            new KeyboardEvent(
                'keydown',
                {
                    key: 'Enter',
                    code: 'Enter',
                    keyCode: 13,
                    which: 13,
                    bubbles: true
                }
            )
        );

        const expectedText =
            sprintName.toLowerCase();

        return await waitForSprintValue(
            value => (
                value.toLowerCase().includes(expectedText) ||
                matchesSprintNumber(value, sprintNumber)
            )
        );
    }

    async function waitForDialog() {

        for (let i = 0; i < 50; i++) {

            const dialogs =
                Array.from(
                    document.querySelectorAll(
                        '[role="dialog"], .aui-dialog, .dialog, [class*="sprint-selector"]'
                    )
                ).filter(isVisible);

            if (dialogs.length) {
                await sleep(500);
                return dialogs;
            }

            await sleep(100);
        }

        return null;
    }

    async function waitForDialogClose(timeout = 5000) {
        const started = Date.now();

        while (Date.now() - started <= timeout) {
            const dialog = Array.from(
                document.querySelectorAll(
                    '[role="dialog"], .aui-dialog, .dialog, [class*="sprint-selector"]'
                )
            ).find(isVisible);

            if (!dialog) {
                return true;
            }

            await sleep(200);
        }

        return false;
    }

    async function findSprintById(id, dialogs) {
        const containers = dialogs.slice();
        const suggestions = getSuggestionsContainer();

        if (isVisible(suggestions) && !containers.includes(suggestions)) {
            containers.push(suggestions);
        }

        for (let i = 0; i < 20; i++) {

            for (const container of containers) {
                if (!isVisible(container)) {
                    continue;
                }

                const allItems =
                    container.querySelectorAll(
                        '[data-sprint-id], [data-id], [data-value], [role="option"], .aui-ss-option, .suggestion, .ghx-sprint-option, .sprint-item, li[class*="sprint"], li'
                    );

                for (const item of allItems) {

                    const currentId =
                        item.getAttribute(
                            'data-sprint-id'
                        ) ||
                        item.getAttribute(
                            'data-id'
                        ) ||
                        item.getAttribute(
                            'data-value'
                        );

                    if (
                        String(currentId) ===
                        String(id) &&
                        isVisible(item)
                    ) {
                        return item;
                    }

                    if (
                        item.textContent &&
                        item.textContent.includes(String(id)) &&
                        isVisible(item)
                    ) {
                        return item;
                    }
                }
            }

            await sleep(100);
        }

        const visibleMatches =
            Array.from(
                document.querySelectorAll(
                    '[data-sprint-id], [data-id], [data-value], [role="option"], .aui-ss-option, .suggestion, .ghx-sprint-option, .sprint-item, li[class*="sprint"], li'
                )
            ).filter(item => {
                const currentId =
                    item.getAttribute(
                        'data-sprint-id'
                    ) ||
                    item.getAttribute(
                        'data-id'
                    ) ||
                    item.getAttribute(
                        'data-value'
                    );

                return (
                    isVisible(item) &&
                    (
                        String(currentId) === String(id) ||
                        (item.textContent || '').includes(String(id))
                    )
                );
            });

        return visibleMatches.length === 1
            ? visibleMatches[0]
            : null;
    }

    async function selectSprintById(
        sprintNumber,
        sprintId
    ) {

        const opened =
            await openSprintEditor();

        if (!opened) {
            return false;
        }

        const dialogs =
            await waitForDialog();

        if (!dialogs || !dialogs.length) {
            console.warn(
                'Sprint editor dialog did not open'
            );
            return await setSprintViaAPI(sprintId);
        }

        const sprintItem =
            await findSprintById(
                sprintId,
                dialogs
            );

        if (!sprintItem) {
            console.warn(
                `Could not find a visible option for sprint ID ${sprintId}`
            );
            return await setSprintViaAPI(sprintId);
        }

        sprintItem.click();

        await waitForDialogClose();

        const selected =
            await waitForSprintValue(
                value =>
                    matchesSprintNumber(value, sprintNumber),
                3000,
                true
            );

        if (!selected) {
            console.warn(
                `Sprint ${sprintNumber} was not confirmed in the field`
            );
        }

        if (selected) {
            return true;
        }

        console.warn(
            'Sprint change was not confirmed after selecting the dialog option; trying Jira REST API'
        );
        return await setSprintViaAPI(sprintId);
    }

    async function setSprintViaAPI(sprintId) {
        const issueKey =
            window.location.pathname.split('/').pop();

        if (!issueKey) {
            console.warn('Could not determine Jira issue key for Sprint update');
            return false;
        }

        try {
            const response = await fetch(
                `/rest/api/2/issue/${issueKey}`,
                {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-Requested-With': 'XMLHttpRequest'
                    },
                    body: JSON.stringify({
                        fields: {
                            [CONFIG.sprintFieldId]: Number(sprintId)
                        }
                    })
                }
            );

            if (!response.ok) {
                console.warn(
                    `Jira Sprint update failed with HTTP ${response.status}`
                );
                return false;
            }

            return true;
        } catch (error) {
            console.error('Jira Sprint API error:', error);
            return false;
        }
    }

    async function setFixVersionsViaAPI(versionId) {
        const issueKey =
            window.location.pathname.split('/').filter(Boolean).pop();

        if (!issueKey) {
            return {
                success: false,
                error: 'Could not determine Jira issue key'
            };
        }

        let dueDateCleared = false;

        try {
            const issueUrl =
                `/rest/api/2/issue/${encodeURIComponent(issueKey)}`;
            const requestOptions = fields => ({
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest'
                },
                body: JSON.stringify({ fields })
            });

            const dueDateResponse = await fetch(
                issueUrl,
                requestOptions({ duedate: null })
            );

            if (!dueDateResponse.ok) {
                return {
                    success: false,
                    error: `Could not clear Due Date (HTTP ${dueDateResponse.status}${dueDateResponse.statusText ? ` ${dueDateResponse.statusText}` : ''})`
                };
            }
            dueDateCleared = true;

            const fixVersionResponse = await fetch(
                issueUrl,
                requestOptions({
                    fixVersions: [
                        { id: String(versionId) }
                    ]
                })
            );

            if (!fixVersionResponse.ok) {
                return {
                    success: false,
                    error: `Due Date was cleared, but Jira could not set Fix Version (HTTP ${fixVersionResponse.status}${fixVersionResponse.statusText ? ` ${fixVersionResponse.statusText}` : ''})`
                };
            }

            return { success: true };
        } catch (error) {
            return {
                success: false,
                error: dueDateCleared
                    ? `Due Date was cleared, but Fix Version update failed: ${error.message || 'Network request failed'}`
                    : `Could not clear Due Date: ${error.message || 'Network request failed'}`
            };
        }
    }

    function parseFixVersionConfig() {
        const groups = [];
        const errors = [];
        let currentGroup = null;

        CONFIG.fixVersions.split(/\r?\n/).forEach((rawLine, index) => {
            const line = rawLine.trim();

            if (!line || line.startsWith('//')) {
                return;
            }

            if (line.startsWith('#')) {
                const label = line.slice(1).trim();

                if (!label) {
                    errors.push(`Line ${index + 1}: group name is missing`);
                    currentGroup = null;
                    return;
                }

                currentGroup = {
                    label,
                    versions: []
                };
                groups.push(currentGroup);
                return;
            }

            const separatorIndex = line.indexOf('|');
            const id = separatorIndex < 0
                ? ''
                : line.slice(0, separatorIndex).trim();
            const label = separatorIndex < 0
                ? ''
                : line.slice(separatorIndex + 1).trim();

            if (!/^[A-Za-z0-9_-]+$/.test(id) || !label) {
                errors.push(`Line ${index + 1}: use ID | Version name`);
                return;
            }

            if (!currentGroup) {
                currentGroup = {
                    label: 'Fix Version',
                    versions: []
                };
                groups.push(currentGroup);
            }

            currentGroup.versions.push({ id, label });
        });

        return {
            groups: groups.filter(group => group.versions.length),
            errors
        };
    }

    async function assignSprint(
        sprint
    ) {

        if (isSprintFieldEmpty()) {

            console.log(
                `Using autocomplete mode for sprint ${sprint.number}`
            );

            const success =
                await selectSprintByName(
                    sprint.displayName,
                    sprint.number
                );

            if (success === true) {
                return true;
            }

            if (success === null) {
                return false;
            }

            console.warn(
                'Autocomplete failed, trying ID mode'
            );
        }

        console.log(
            `Using dialog mode for sprint ${sprint.number}`
        );

        return await selectSprintById(
            sprint.number,
            sprint.id
        );
    }

    function createSprintButton(
        sprint
    ) {

        const btn =
            document.createElement(
                'button'
            );

        btn.textContent =
            sprint.label;

        btn.title =
            sprint.displayName;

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
            transition:.2s;
            font-family:monospace;
            white-space:nowrap;
            overflow:hidden;
            text-overflow:ellipsis;
        `;

        btn.addEventListener(
            'mouseenter',
            () => {
                btn.style.background =
                    '#EBECF0';
            }
        );

        btn.addEventListener(
            'mouseleave',
            () => {
                btn.style.background =
                    '#F4F5F7';
            }
        );

        btn.addEventListener(
            'click',
            async () => {

                const original =
                    btn.textContent;

                btn.textContent =
                    '⏳';

                btn.disabled = true;

                const success =
                    await assignSprint(
                        sprint
                    );

                if (success) {

                    btn.textContent =
                        '✅';

                    btn.style.background =
                        '#36B37E';

                    btn.style.color =
                        'white';

                    setTimeout(
                        () =>
                            location.reload(),
                        800
                    );

                    return;
                }

                btn.textContent =
                    '❌';

                btn.style.background =
                    '#FF5630';

                btn.style.color =
                    'white';

                setTimeout(() => {

                    btn.textContent =
                        original;

                    btn.disabled =
                        false;

                    btn.style.background =
                        '#F4F5F7';

                    btn.style.color =
                        '';

                }, 1500);

            }
        );

        return btn;
    }

    function createFixVersionButton(version) {
        const btn = document.createElement('button');
        btn.textContent = version.label;
        btn.title = `Set Fix Version: ${version.label}`;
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
            transition:.2s;
            font-family:monospace;
            white-space:nowrap;
            overflow:hidden;
            text-overflow:ellipsis;
        `;

        btn.addEventListener('mouseenter', () => {
            if (!btn.disabled) {
                btn.style.background = '#EBECF0';
            }
        });

        btn.addEventListener('mouseleave', () => {
            if (!btn.disabled) {
                btn.style.background = '#F4F5F7';
            }
        });

        btn.addEventListener('click', async () => {
            const originalLabel = version.label;
            btn.textContent = '⏳';
            btn.disabled = true;

            const result = await setFixVersionsViaAPI(version.id);

            if (result.success) {
                btn.textContent = '✅';
                btn.title = `Fix Version set: ${version.label}`;
                btn.style.background = '#36B37E';
                btn.style.color = 'white';
                setTimeout(() => location.reload(), 800);
                return;
            }

            btn.textContent = '❌';
            btn.title = `Update failed: ${result.error}`;
            btn.style.background = '#FF5630';
            btn.style.color = 'white';

            setTimeout(() => {
                btn.textContent = originalLabel;
                btn.title = `Set Fix Version: ${version.label}`;
                btn.disabled = false;
                btn.style.background = '#F4F5F7';
                btn.style.color = '';
            }, 3000);
        });

        return btn;
    }

    function createSprintPanel() {

        if (
            document.getElementById(
                CONFIG.panelId
            )
        ) {
            return;
        }

        const panel =
            document.createElement(
                'div'
            );

        panel.id =
            CONFIG.panelId;

        panel.style.cssText = `
            position:fixed;
            top:200px;
            right:20px;
            z-index:10000;
            background:white;
            border:1px solid #DFE1E6;
            border-radius:8px;
            overflow:hidden;
            box-shadow:0 4px 12px rgba(0,0,0,.15);
            width:170px;
            font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;
        `;

        const header =
            document.createElement(
                'div'
            );

        header.style.cssText = `
            display:flex;
            align-items:center;
            justify-content:space-between;
            padding:8px 10px;
            background:#0052CC;
            color:white;
            border-radius:8px 8px 0 0;
            font-weight:600;
            font-size:14px;
        `;

        const headerTitle = document.createElement('span');
        headerTitle.textContent = '📋 Sprint Helper';
        header.appendChild(headerTitle);

        const toggleButton = document.createElement('button');
        toggleButton.type = 'button';
        toggleButton.textContent = '−';
        toggleButton.title = 'Collapse panel';
        toggleButton.setAttribute('aria-label', 'Collapse panel');
        toggleButton.setAttribute('aria-expanded', 'true');
        toggleButton.style.cssText = `
            width:24px;
            height:24px;
            padding:0;
            border:0;
            border-radius:4px;
            background:transparent;
            color:white;
            cursor:pointer;
            font-size:18px;
            line-height:1;
        `;
        header.appendChild(toggleButton);

        panel.appendChild(
            header
        );

        const content =
            document.createElement(
                'div'
            );

        content.style.cssText =
            'padding:10px;';
        content.id = `${CONFIG.panelId}-content`;
        toggleButton.setAttribute('aria-controls', content.id);

        toggleButton.addEventListener('click', () => {
            content.hidden = !content.hidden;
            const isExpanded = !content.hidden;
            toggleButton.textContent = isExpanded ? '−' : '+';
            toggleButton.title = isExpanded ? 'Collapse panel' : 'Expand panel';
            toggleButton.setAttribute('aria-label', toggleButton.title);
            toggleButton.setAttribute('aria-expanded', String(isExpanded));
        });

        CONFIG.sprints.forEach(
            sprint => {

                content.appendChild(
                    createSprintButton(
                        sprint
                    )
                );

            }
        );

        const divider = document.createElement('hr');
        divider.style.cssText = `
            border:0;
            border-top:1px solid #DFE1E6;
            margin:10px 0;
        `;
        content.appendChild(divider);

        const fixVersionHeader = document.createElement('div');
        fixVersionHeader.textContent = 'Fix Version';
        fixVersionHeader.style.cssText = `
            margin:0 0 5px;
            color:#172B4D;
            font-size:12px;
            font-weight:600;
        `;
        content.appendChild(fixVersionHeader);

        const fixVersionConfig = parseFixVersionConfig();

        fixVersionConfig.groups.forEach(group => {
            const groupHeader = document.createElement('div');
            groupHeader.textContent = group.label;
            groupHeader.style.cssText = `
                margin:8px 0 4px;
                color:#6B778C;
                font-size:11px;
                font-weight:600;
            `;
            content.appendChild(groupHeader);

            group.versions.forEach(version => {
                content.appendChild(
                    createFixVersionButton(version)
                );
            });
        });

        if (!fixVersionConfig.groups.length && !fixVersionConfig.errors.length) {
            const hint = document.createElement('div');
            hint.textContent = 'Add groups and versions in CONFIG';
            hint.style.cssText = `
                color:#6B778C;
                font-size:11px;
                padding:4px 0;
            `;
            content.appendChild(hint);
        }

        fixVersionConfig.errors.forEach(error => {
            const errorMessage = document.createElement('div');
            errorMessage.textContent = error;
            errorMessage.style.cssText = `
                color:#BF2600;
                font-size:10px;
                padding:3px 0;
            `;
            content.appendChild(errorMessage);
        });

        panel.appendChild(
            content
        );

        document.body.appendChild(
            panel
        );

        console.log(
            '✅ Jira Sprint Helper v3 loaded'
        );
    }

    if (
        document.readyState ===
        'loading'
    ) {

        document.addEventListener(
            'DOMContentLoaded',
            () => {
                setTimeout(
                    createSprintPanel,
                    CONFIG.startupDelay
                );
            }
        );

    } else {

        setTimeout(
            createSprintPanel,
            CONFIG.startupDelay
        );

    }

})();