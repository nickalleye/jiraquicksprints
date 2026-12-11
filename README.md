# ⚠️DISCLAIMER - VIBECODE WARNING⚠️

I have zero programming experience. I only have basic system administration / helpdesk / tool support skills. This code was created by Microsoft Copilot with my prompts. I merely tested it and suggested improvements. Therefore, it works for my use case, but no guarantees are provided. Always keep backups before importing generated XML files.

# Jira Quick Sprints

Quickly set / change sprints and fixversions in a JIRA ticket

# Requirements

User JavaScript and CSS Chrome Extension - https://chromewebstore.google.com/detail/user-javascript-and-css/nbhcbdghjpllgmfilhnhkllmkecfmpld?hl=ru

- install the Extension according to the guide provided on the webstore
- create a new script and paste the contents of the `jiraquicksprints.js` file into its body
- fill `CONFIG.sprints` in the script with your project's sprint information
- add Fix Versions as plain-text lines in `CONFIG.fixVersions`: use `# Group name` for a section heading and `ID | Version name` for each version; each button clears Due Date first, then replaces the ticket's current Fix Version
- in the URL pattern field on the upper part of the screen, add "https://jira.yourproject.net/browse/*" depending on your project Jira infrastructure
- open a Jira ticket and Ctrl+F5 to check if the window has appeared
