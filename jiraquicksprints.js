// ==UserScript==
// @name         Jira Sprint Helper
// @version      1.0
// @description  Sprint assignment and change streamlined
// ==/UserScript==

(function () {
    'use strict';

    const CONFIG = {
        panelId: 'jira-sprint-helper-panel',

        sprintFieldId: 'customfield_12501',

        startupDelay: 1000,

        sprints: [
            {
                number: 83,
                label: '83 (december-26)',
                displayName: 'MGS MS 83 30 Nov. - 25 Dec.',
                id: 8756
            },
            {
                number: 84,
                label: '84 (january-27)',
                displayName: 'MGS MS 84 28 Dec. - 29 Jan.',
                id: 8948
            },
            {
                number: 85,
                label: '85 (february-27)',
                displayName: 'MGS MS 85 01 Feb. - 26 Feb',
                id: 9157
            },
            {
                number: 86,
                label: '86 (march-27)',
                displayName: 'MGS MS 86 01 Mar. - 26 Mar.',
                id: 9158
            },
            {
                number: 87,
                label: '87 (april-27)',
                displayName: 'MGS MS 87 29 Mar. - 30 Apr.',
                id: 9159
            },
            {
                number: 88,
                label: '88 (may-27)',
                displayName: 'MGS MS 88 03 May - 28 May',
                id: 9160
            }
        ]
    };

    const sleep = (ms) =>
        new Promise(resolve => setTimeout(resolve, ms));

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

        return !field?.textContent?.trim();
    }

    async function openSprintEditor() {

        const sprintField = getSprintValueField();

        if (!isSprintFieldEmpty() && sprintField) {

            const editIcon = sprintField.querySelector(
                '.overlay-icon, .aui-iconfont-edit'
            );

            if (editIcon) {
                editIcon.click();
                return true;
            }

            sprintField.click();
            return true;
        }

        const genericEditButton =
            document.querySelector(
                '.trigger-label, .edit-link, .edit-field'
            );

        if (genericEditButton) {
            genericEditButton.click();
            return true;
        }

        return false;
    }

    function waitForInput(timeout = 5000) {
        return new Promise(resolve => {

            const started = Date.now();

            const timer = setInterval(() => {

                const field =
                    getSprintInputField();

                if (
                    field &&
                    field.offsetParent !== null
                ) {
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

    async function selectSprintByName(
        sprintName
    ) {

        const opened =
            await openSprintEditor();

        if (!opened) {
            return false;
        }

        await waitForInput();

        const input =
            getSprintInputField();

        if (!input) {
            return false;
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

        if (!suggestions) {
            return false;
        }

        const options =
            suggestions.querySelectorAll(
                '[role="option"], .aui-ss-option, .suggestion, li'
            );

        for (const option of options) {

            if (
                option.textContent.includes(
                    sprintName
                )
            ) {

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

                return true;
            }
        }

        return false;
    }

    async function waitForDialog() {

        for (let i = 0; i < 50; i++) {

            const dialog =
                document.querySelector(
                    '[role="dialog"], .aui-dialog, .dialog'
                );

            if (
                dialog &&
                dialog.offsetParent !== null
            ) {
                await sleep(500);
                return true;
            }

            await sleep(100);
        }

        return false;
    }

    async function findSprintById(id) {

        for (let i = 0; i < 20; i++) {

            let match =
                document.querySelector(
                    `[data-sprint-id="${id}"]`
                );

            if (!match) {
                match =
                    document.querySelector(
                        `[data-id="${id}"]`
                    );
            }

            if (match) {
                return match;
            }

            const allItems =
                document.querySelectorAll(
                    '[role="option"], .ghx-sprint-option, .sprint-item, li[class*="sprint"]'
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
                    String(id)
                ) {
                    return item;
                }
            }

            await sleep(100);
        }

        return null;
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

        const dialogReady =
            await waitForDialog();

        if (!dialogReady) {
            return false;
        }

        const sprintItem =
            await findSprintById(
                sprintId
            );

        if (!sprintItem) {
            return false;
        }

        sprintItem.click();

        await sleep(800);

        const field =
            getSprintValueField();

        if (
            field &&
            field.textContent.includes(
                String(sprintNumber)
            )
        ) {
            return true;
        }

        return true;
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
                    sprint.displayName
                );

            if (success) {
                return true;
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
            box-shadow:0 4px 12px rgba(0,0,0,.15);
            width:170px;
            font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;
        `;

        const header =
            document.createElement(
                'div'
            );

        header.textContent =
            '📋 Sprint Helper';

        header.style.cssText = `
            padding:12px;
            background:#0052CC;
            color:white;
            border-radius:8px 8px 0 0;
            font-weight:600;
            font-size:14px;
        `;

        panel.appendChild(
            header
        );

        const content =
            document.createElement(
                'div'
            );

        content.style.cssText =
            'padding:10px;';

        CONFIG.sprints.forEach(
            sprint => {

                content.appendChild(
                    createSprintButton(
                        sprint
                    )
                );

            }
        );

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