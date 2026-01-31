# Claude Bulk Delete

A tool to bulk delete conversations on Claude.ai. Adds checkboxes to each conversation in the sidebar, allowing you to select multiple conversations and delete them all at once.

## Features

- **Checkbox Selection**: Adds checkboxes next to each conversation in the sidebar
- **Select All / Deselect All**: Quickly select or deselect all visible conversations
- **Bulk Delete**: Delete multiple conversations with a single confirmation
- **Progress Tracking**: Shows deletion progress with a visual progress bar
- **Error Handling**: Failed deletions keep conversations selected for retry
- **Clean UI**: Styled to blend with Claude's dark theme

## Installation

### Option 1: Bookmarklet (Recommended)

Since Claude.ai blocks Tampermonkey/userscript injection, use a bookmarklet instead:

1. Open `bookmarklet-v2.txt`
2. Copy the entire `javascript:(function()...` line at the bottom
3. Right-click your browser's bookmarks bar → "Add bookmark" or "Add page"
4. Name it: `Claude Bulk Delete`
5. Paste the code into the URL field
6. Save

### Option 2: Console Paste

If you prefer not to use a bookmarklet:

1. Open `claude-bulk-delete-v2.js` in a text editor
2. Copy the entire contents
3. Go to claude.ai and open DevTools (F12 or Cmd+Option+I)
4. Paste into the Console tab and press Enter

## Usage

1. **Go to claude.ai** and log in to your account
2. **Make sure the sidebar is visible** (with your conversation list)
3. **Activate the tool**:
   - Click the "Claude Bulk Delete" bookmark, OR
   - Paste the script into the browser console
4. **Select conversations** using the checkboxes that appear
   - Use "Select All" to select all visible conversations
   - Use "Deselect All" to clear your selection
5. **Click "Delete Selected"** when ready
6. **Confirm the deletion** in the modal
7. Wait for deletion to complete - click "Refresh Page" to see updated list

### Tips

- Scroll down in the sidebar to load more conversations before activating the tool
- Failed deletions will keep those conversations selected, so you can retry
- Click "Exit" to remove the bulk delete UI without deleting anything

## How It Works

The script:
1. Injects UI elements (control panel, checkboxes) into the Claude.ai sidebar
2. Extracts conversation IDs from the sidebar links (`/chat/{conversationId}`)
3. Fetches your organization ID from Claude's API
4. Sends DELETE requests to Claude's conversation API endpoint:
   ```
   DELETE https://claude.ai/api/organizations/{orgId}/chat_conversations/{conversationId}
   ```

## Files

- `claude-bulk-delete-v2.js` - Main script (paste into console)
- `bookmarklet-v2.txt` - Bookmarklet version with installation instructions
- `claude-bulk-delete.user.js` - Tampermonkey version (blocked by Claude's CSP)
- `bookmarklet.js` - Original bookmarklet (deprecated)

## Troubleshooting

### "Could not find sidebar"

Make sure you're on claude.ai with the sidebar visible (not collapsed).

### "Could not get organization ID"

Refresh the page and try again. Make sure you're logged into Claude.ai.

### Deletions failing

- Check your internet connection
- You may be rate-limited - wait a few minutes and try again
- Ensure you're still logged into Claude.ai

### Tampermonkey not working (Chromium/Brave)

If scripts aren't running in Chrome, Brave, or other Chromium browsers:

1. **Enable Developer Mode**: Go to `chrome://extensions` (or `brave://extensions`) and toggle "Developer mode" ON in the top-right corner
2. **Allow userscript injection**: In Tampermonkey Dashboard, click on the script and ensure "Allow userscript" or similar permission is enabled
3. **Restart the browser** completely (not just refresh)
4. **Disable Brave Shields** (if using Brave): Click the lion icon on claude.ai and toggle shields off

If Tampermonkey still doesn't work, use the bookmarklet or console paste method instead.

## Browser Compatibility

Works on:
- Chrome / Chromium
- Firefox
- Safari
- Microsoft Edge

## Disclaimer

This is an unofficial tool that interacts with Claude.ai's internal API. Use at your own risk. The API endpoints could change at any time, which may break this tool.

## License

MIT License - feel free to modify and distribute.
