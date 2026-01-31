// ==UserScript==
// @name         Claude Bulk Delete
// @namespace    http://tampermonkey.net/
// @version      1.0.0
// @description  Adds bulk delete functionality to Claude.ai conversations
// @author       You
// @match        https://claude.ai/*
// @icon         https://claude.ai/favicon.ico
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function() {
    'use strict';

    // State management
    const state = {
        selectedConversations: new Set(),
        isSelectionMode: false,
        orgId: null,
        isDeleting: false
    };

    // Styles that match Claude's design
    const styles = `
        .cbd-checkbox-container {
            display: flex;
            align-items: center;
            justify-content: center;
            width: 20px;
            height: 20px;
            margin-right: 8px;
            flex-shrink: 0;
        }

        .cbd-checkbox {
            width: 16px;
            height: 16px;
            border: 1.5px solid rgba(142, 142, 160, 0.5);
            border-radius: 4px;
            cursor: pointer;
            transition: all 0.15s ease;
            display: flex;
            align-items: center;
            justify-content: center;
            background: transparent;
        }

        .cbd-checkbox:hover {
            border-color: rgba(142, 142, 160, 0.8);
            background: rgba(142, 142, 160, 0.1);
        }

        .cbd-checkbox.checked {
            background: #6b5ce7;
            border-color: #6b5ce7;
        }

        .cbd-checkbox.checked::after {
            content: '';
            width: 8px;
            height: 5px;
            border: 2px solid white;
            border-top: none;
            border-right: none;
            transform: rotate(-45deg);
            margin-bottom: 2px;
        }

        .cbd-bulk-controls {
            display: flex;
            flex-direction: column;
            gap: 8px;
            padding: 12px;
            border-bottom: 1px solid rgba(142, 142, 160, 0.2);
            background: var(--bg-100, #f9f9f9);
        }

        @media (prefers-color-scheme: dark) {
            .cbd-bulk-controls {
                background: var(--bg-100, #2a2a2a);
            }
        }

        .cbd-controls-row {
            display: flex;
            gap: 8px;
            align-items: center;
        }

        .cbd-btn {
            padding: 6px 12px;
            border-radius: 6px;
            font-size: 13px;
            font-weight: 500;
            cursor: pointer;
            transition: all 0.15s ease;
            border: none;
            font-family: inherit;
        }

        .cbd-btn-primary {
            background: #6b5ce7;
            color: white;
        }

        .cbd-btn-primary:hover:not(:disabled) {
            background: #5a4bd6;
        }

        .cbd-btn-secondary {
            background: rgba(142, 142, 160, 0.15);
            color: inherit;
        }

        .cbd-btn-secondary:hover:not(:disabled) {
            background: rgba(142, 142, 160, 0.25);
        }

        .cbd-btn-danger {
            background: #dc2626;
            color: white;
        }

        .cbd-btn-danger:hover:not(:disabled) {
            background: #b91c1c;
        }

        .cbd-btn:disabled {
            opacity: 0.5;
            cursor: not-allowed;
        }

        .cbd-selection-count {
            font-size: 13px;
            color: rgba(142, 142, 160, 0.9);
            margin-left: auto;
        }

        .cbd-toggle-btn {
            position: fixed;
            bottom: 20px;
            left: 20px;
            z-index: 10000;
            padding: 10px 16px;
            background: #6b5ce7;
            color: white;
            border: none;
            border-radius: 8px;
            font-size: 14px;
            font-weight: 500;
            cursor: pointer;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
            transition: all 0.15s ease;
            font-family: inherit;
        }

        .cbd-toggle-btn:hover {
            background: #5a4bd6;
            transform: translateY(-1px);
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
        }

        .cbd-toggle-btn.active {
            background: #dc2626;
        }

        .cbd-toggle-btn.active:hover {
            background: #b91c1c;
        }

        /* Modal styles */
        .cbd-modal-overlay {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0, 0, 0, 0.5);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 100000;
        }

        .cbd-modal {
            background: white;
            border-radius: 12px;
            padding: 24px;
            max-width: 400px;
            width: 90%;
            box-shadow: 0 20px 40px rgba(0, 0, 0, 0.2);
        }

        @media (prefers-color-scheme: dark) {
            .cbd-modal {
                background: #2a2a2a;
                color: white;
            }
        }

        .cbd-modal h3 {
            margin: 0 0 12px 0;
            font-size: 18px;
            font-weight: 600;
        }

        .cbd-modal p {
            margin: 0 0 20px 0;
            color: rgba(142, 142, 160, 0.9);
            font-size: 14px;
            line-height: 1.5;
        }

        .cbd-modal-actions {
            display: flex;
            gap: 12px;
            justify-content: flex-end;
        }

        .cbd-progress {
            margin-top: 16px;
            padding: 12px;
            background: rgba(142, 142, 160, 0.1);
            border-radius: 8px;
            font-size: 13px;
        }

        .cbd-progress-bar {
            height: 4px;
            background: rgba(142, 142, 160, 0.2);
            border-radius: 2px;
            margin-top: 8px;
            overflow: hidden;
        }

        .cbd-progress-fill {
            height: 100%;
            background: #6b5ce7;
            transition: width 0.3s ease;
        }

        /* Conversation item modifications for selection mode */
        .cbd-selection-mode li[data-conversation-id] {
            display: flex;
            align-items: center;
        }

        .cbd-selection-mode li[data-conversation-id] > a {
            flex: 1;
        }
    `;

    // Inject styles
    function injectStyles() {
        const styleEl = document.createElement('style');
        styleEl.id = 'claude-bulk-delete-styles';
        styleEl.textContent = styles;
        document.head.appendChild(styleEl);
    }

    // Extract organization ID from page or API
    async function getOrgId() {
        if (state.orgId) return state.orgId;

        // Try to find orgId in the page's JavaScript or cookies
        // Method 1: Check for it in window.__NUXT__ or similar
        try {
            // Look for organization ID in recent network requests or page data
            const scripts = document.querySelectorAll('script');
            for (const script of scripts) {
                const content = script.textContent || '';
                const match = content.match(/organizations\/([a-f0-9-]{36})/);
                if (match) {
                    state.orgId = match[1];
                    return state.orgId;
                }
            }
        } catch (e) {
            console.error('Error extracting orgId from scripts:', e);
        }

        // Method 2: Make an API call to get org info
        try {
            const response = await fetch('https://claude.ai/api/organizations', {
                credentials: 'include'
            });
            if (response.ok) {
                const orgs = await response.json();
                if (orgs && orgs.length > 0) {
                    state.orgId = orgs[0].uuid;
                    return state.orgId;
                }
            }
        } catch (e) {
            console.error('Error fetching organizations:', e);
        }

        console.error('Could not determine organization ID');
        return null;
    }

    // Get all conversation items from the sidebar
    function getConversationItems() {
        const items = [];
        
        // Find conversation links in the sidebar
        const links = document.querySelectorAll('a[href^="/chat/"]');
        
        links.forEach(link => {
            const href = link.getAttribute('href');
            const match = href.match(/\/chat\/([a-f0-9-]+)/);
            if (match) {
                const conversationId = match[1];
                const listItem = link.closest('li');
                if (listItem && !listItem.dataset.conversationId) {
                    listItem.dataset.conversationId = conversationId;
                }
                items.push({
                    id: conversationId,
                    element: listItem || link.parentElement,
                    link: link,
                    title: link.textContent?.trim() || 'Untitled'
                });
            }
        });

        return items;
    }

    // Create checkbox element
    function createCheckbox(conversationId) {
        const container = document.createElement('div');
        container.className = 'cbd-checkbox-container';

        const checkbox = document.createElement('div');
        checkbox.className = 'cbd-checkbox';
        checkbox.dataset.conversationId = conversationId;

        if (state.selectedConversations.has(conversationId)) {
            checkbox.classList.add('checked');
        }

        checkbox.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleSelection(conversationId, checkbox);
        });

        container.appendChild(checkbox);
        return container;
    }

    // Toggle conversation selection
    function toggleSelection(conversationId, checkbox) {
        if (state.selectedConversations.has(conversationId)) {
            state.selectedConversations.delete(conversationId);
            checkbox.classList.remove('checked');
        } else {
            state.selectedConversations.add(conversationId);
            checkbox.classList.add('checked');
        }
        updateSelectionCount();
    }

    // Update the selection count display
    function updateSelectionCount() {
        const countEl = document.querySelector('.cbd-selection-count');
        if (countEl) {
            const count = state.selectedConversations.size;
            countEl.textContent = count > 0 ? `${count} selected` : '';
        }

        const deleteBtn = document.querySelector('.cbd-delete-selected');
        if (deleteBtn) {
            deleteBtn.disabled = state.selectedConversations.size === 0;
        }
    }

    // Select all conversations
    function selectAll() {
        const items = getConversationItems();
        items.forEach(item => {
            state.selectedConversations.add(item.id);
            const checkbox = document.querySelector(`.cbd-checkbox[data-conversation-id="${item.id}"]`);
            if (checkbox) checkbox.classList.add('checked');
        });
        updateSelectionCount();
    }

    // Deselect all conversations
    function deselectAll() {
        state.selectedConversations.clear();
        document.querySelectorAll('.cbd-checkbox.checked').forEach(cb => {
            cb.classList.remove('checked');
        });
        updateSelectionCount();
    }

    // Create the bulk controls UI
    function createBulkControls() {
        const controls = document.createElement('div');
        controls.className = 'cbd-bulk-controls';
        controls.innerHTML = `
            <div class="cbd-controls-row">
                <button class="cbd-btn cbd-btn-secondary cbd-select-all">Select All</button>
                <button class="cbd-btn cbd-btn-secondary cbd-deselect-all">Deselect All</button>
                <span class="cbd-selection-count"></span>
            </div>
            <div class="cbd-controls-row">
                <button class="cbd-btn cbd-btn-danger cbd-delete-selected" disabled>Delete Selected</button>
                <button class="cbd-btn cbd-btn-secondary cbd-cancel-selection">Cancel</button>
            </div>
        `;

        controls.querySelector('.cbd-select-all').addEventListener('click', selectAll);
        controls.querySelector('.cbd-deselect-all').addEventListener('click', deselectAll);
        controls.querySelector('.cbd-delete-selected').addEventListener('click', showDeleteConfirmation);
        controls.querySelector('.cbd-cancel-selection').addEventListener('click', exitSelectionMode);

        return controls;
    }

    // Show delete confirmation modal
    function showDeleteConfirmation() {
        const count = state.selectedConversations.size;
        if (count === 0) return;

        const overlay = document.createElement('div');
        overlay.className = 'cbd-modal-overlay';
        overlay.innerHTML = `
            <div class="cbd-modal">
                <h3>Delete ${count} conversation${count > 1 ? 's' : ''}?</h3>
                <p>This action cannot be undone. The selected conversations will be permanently deleted.</p>
                <div class="cbd-modal-actions">
                    <button class="cbd-btn cbd-btn-secondary cbd-modal-cancel">Cancel</button>
                    <button class="cbd-btn cbd-btn-danger cbd-modal-confirm">Delete</button>
                </div>
            </div>
        `;

        overlay.querySelector('.cbd-modal-cancel').addEventListener('click', () => {
            overlay.remove();
        });

        overlay.querySelector('.cbd-modal-confirm').addEventListener('click', () => {
            overlay.remove();
            performBulkDelete();
        });

        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) overlay.remove();
        });

        document.body.appendChild(overlay);
    }

    // Show progress modal
    function showProgressModal() {
        const overlay = document.createElement('div');
        overlay.className = 'cbd-modal-overlay';
        overlay.id = 'cbd-progress-modal';
        overlay.innerHTML = `
            <div class="cbd-modal">
                <h3>Deleting conversations...</h3>
                <div class="cbd-progress">
                    <span class="cbd-progress-text">Preparing...</span>
                    <div class="cbd-progress-bar">
                        <div class="cbd-progress-fill" style="width: 0%"></div>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);
        return overlay;
    }

    // Update progress modal
    function updateProgress(current, total, failed = 0) {
        const modal = document.getElementById('cbd-progress-modal');
        if (!modal) return;

        const percent = Math.round((current / total) * 100);
        const text = modal.querySelector('.cbd-progress-text');
        const fill = modal.querySelector('.cbd-progress-fill');

        text.textContent = `Deleted ${current} of ${total}${failed > 0 ? ` (${failed} failed)` : ''}`;
        fill.style.width = `${percent}%`;
    }

    // Close progress modal
    function closeProgressModal(success, failed) {
        const modal = document.getElementById('cbd-progress-modal');
        if (!modal) return;

        const modalContent = modal.querySelector('.cbd-modal');
        modalContent.innerHTML = `
            <h3>Deletion Complete</h3>
            <p>Successfully deleted ${success} conversation${success !== 1 ? 's' : ''}.${failed > 0 ? ` ${failed} failed.` : ''}</p>
            <div class="cbd-modal-actions">
                <button class="cbd-btn cbd-btn-primary cbd-modal-close">Close</button>
            </div>
        `;

        modalContent.querySelector('.cbd-modal-close').addEventListener('click', () => {
            modal.remove();
            // Reload the page to refresh the conversation list
            if (success > 0) {
                window.location.reload();
            }
        });
    }

    // Perform the bulk delete operation
    async function performBulkDelete() {
        if (state.isDeleting) return;
        state.isDeleting = true;

        const orgId = await getOrgId();
        if (!orgId) {
            alert('Could not determine your organization ID. Please try refreshing the page.');
            state.isDeleting = false;
            return;
        }

        const conversationsToDelete = Array.from(state.selectedConversations);
        const total = conversationsToDelete.length;
        let deleted = 0;
        let failed = 0;

        showProgressModal();

        for (const conversationId of conversationsToDelete) {
            try {
                const response = await fetch(
                    `https://claude.ai/api/organizations/${orgId}/chat_conversations/${conversationId}`,
                    {
                        method: 'DELETE',
                        credentials: 'include',
                        headers: {
                            'Content-Type': 'application/json',
                            'anthropic-client-sha': 'unknown',
                            'anthropic-client-version': 'unknown'
                        }
                    }
                );

                if (response.ok) {
                    deleted++;
                    state.selectedConversations.delete(conversationId);
                    
                    // Remove the item from the DOM
                    const item = document.querySelector(`[data-conversation-id="${conversationId}"]`);
                    if (item) {
                        item.style.opacity = '0.5';
                        item.style.textDecoration = 'line-through';
                    }
                } else {
                    failed++;
                    console.error(`Failed to delete ${conversationId}: ${response.status}`);
                }
            } catch (error) {
                failed++;
                console.error(`Error deleting ${conversationId}:`, error);
            }

            updateProgress(deleted + failed, total, failed);

            // Small delay between deletions to avoid rate limiting
            await new Promise(resolve => setTimeout(resolve, 300));
        }

        state.isDeleting = false;
        closeProgressModal(deleted, failed);
    }

    // Enter selection mode
    function enterSelectionMode() {
        state.isSelectionMode = true;
        state.selectedConversations.clear();

        // Add selection mode class to body
        document.body.classList.add('cbd-selection-mode');

        // Find the sidebar navigation
        const sidebar = document.querySelector('nav[aria-label="Sidebar"]') || 
                       document.querySelector('[class*="sidebar"]');
        
        if (!sidebar) {
            console.error('Could not find sidebar');
            return;
        }

        // Find a good place to insert controls (after the "Recents" section header)
        const recentsSection = sidebar.querySelector('[aria-label*="Recents"]')?.closest('div') ||
                              sidebar.querySelector('button[aria-expanded]')?.closest('div');
        
        const controls = createBulkControls();
        
        if (recentsSection) {
            recentsSection.after(controls);
        } else {
            // Fallback: insert at the beginning of sidebar
            sidebar.insertBefore(controls, sidebar.firstChild);
        }

        // Add checkboxes to each conversation
        injectCheckboxes();

        // Update toggle button
        const toggleBtn = document.querySelector('.cbd-toggle-btn');
        if (toggleBtn) {
            toggleBtn.textContent = 'Exit Bulk Delete';
            toggleBtn.classList.add('active');
        }
    }

    // Exit selection mode
    function exitSelectionMode() {
        state.isSelectionMode = false;
        state.selectedConversations.clear();

        document.body.classList.remove('cbd-selection-mode');

        // Remove controls
        const controls = document.querySelector('.cbd-bulk-controls');
        if (controls) controls.remove();

        // Remove checkboxes
        document.querySelectorAll('.cbd-checkbox-container').forEach(cb => cb.remove());

        // Update toggle button
        const toggleBtn = document.querySelector('.cbd-toggle-btn');
        if (toggleBtn) {
            toggleBtn.textContent = 'Bulk Delete';
            toggleBtn.classList.remove('active');
        }
    }

    // Inject checkboxes into conversation items
    function injectCheckboxes() {
        const items = getConversationItems();

        items.forEach(item => {
            // Check if checkbox already exists
            if (item.element.querySelector('.cbd-checkbox-container')) return;

            const checkbox = createCheckbox(item.id);
            
            // Insert checkbox at the beginning of the list item
            if (item.element) {
                item.element.insertBefore(checkbox, item.element.firstChild);
            }
        });
    }

    // Create the toggle button
    function createToggleButton() {
        const button = document.createElement('button');
        button.className = 'cbd-toggle-btn';
        button.textContent = 'Bulk Delete';
        button.addEventListener('click', () => {
            if (state.isSelectionMode) {
                exitSelectionMode();
            } else {
                enterSelectionMode();
            }
        });
        document.body.appendChild(button);
    }

    // Initialize the script
    function init() {
        // Don't run on login page
        if (window.location.pathname === '/login') return;

        console.log('Claude Bulk Delete: Initializing...');

        injectStyles();
        createToggleButton();

        // Watch for DOM changes to handle dynamic content loading
        const observer = new MutationObserver((mutations) => {
            if (state.isSelectionMode) {
                // Re-inject checkboxes if new conversations appear
                injectCheckboxes();
            }
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });

        console.log('Claude Bulk Delete: Ready!');
    }

    // Wait for page to be ready
    if (document.readyState === 'complete') {
        init();
    } else {
        window.addEventListener('load', init);
    }
})();
