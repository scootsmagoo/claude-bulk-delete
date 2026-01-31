// Claude Bulk Delete v2 - Console/Bookmarklet version
// Paste this into the browser console on claude.ai

(function() {
    'use strict';
    
    // Remove any previous instance
    document.getElementById('cbd-test')?.remove();
    document.getElementById('cbd-styles')?.remove();
    document.querySelectorAll('.cbd-controls, .cbd-checkbox-wrap').forEach(el => el.remove());

    const state = {
        selected: new Set(),
        orgId: null,
        deleting: false
    };

    // Inject styles
    const style = document.createElement('style');
    style.id = 'cbd-styles';
    style.textContent = `
        .cbd-controls {
            padding: 12px;
            background: #1a1a1a;
            border-bottom: 1px solid #333;
            display: flex;
            flex-direction: column;
            gap: 8px;
        }
        .cbd-row {
            display: flex;
            gap: 8px;
            align-items: center;
            flex-wrap: wrap;
        }
        .cbd-btn {
            padding: 6px 12px;
            border-radius: 6px;
            border: none;
            font-size: 13px;
            font-weight: 500;
            cursor: pointer;
            font-family: inherit;
        }
        .cbd-btn-secondary {
            background: #333;
            color: #fff;
        }
        .cbd-btn-secondary:hover {
            background: #444;
        }
        .cbd-btn-danger {
            background: #dc2626;
            color: #fff;
        }
        .cbd-btn-danger:hover:not(:disabled) {
            background: #b91c1c;
        }
        .cbd-btn:disabled {
            opacity: 0.5;
            cursor: not-allowed;
        }
        .cbd-count {
            color: #888;
            font-size: 13px;
            margin-left: auto;
        }
        .cbd-checkbox-wrap {
            position: absolute;
            left: 4px;
            top: 50%;
            transform: translateY(-50%);
            z-index: 100;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .cbd-checkbox {
            width: 16px;
            height: 16px;
            border: 2px solid #666;
            border-radius: 4px;
            cursor: pointer;
            background: transparent;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .cbd-checkbox:hover {
            border-color: #888;
            background: rgba(255,255,255,0.1);
        }
        .cbd-checkbox.checked {
            background: #6b5ce7;
            border-color: #6b5ce7;
        }
        .cbd-checkbox.checked::after {
            content: '';
            width: 6px;
            height: 4px;
            border: 2px solid white;
            border-top: none;
            border-right: none;
            transform: rotate(-45deg);
            margin-bottom: 2px;
        }
        .cbd-modal-bg {
            position: fixed;
            inset: 0;
            background: rgba(0,0,0,0.6);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 999999;
        }
        .cbd-modal {
            background: #1e1e1e;
            border-radius: 12px;
            padding: 24px;
            max-width: 400px;
            width: 90%;
            color: #fff;
        }
        .cbd-modal h3 {
            margin: 0 0 12px;
            font-size: 18px;
        }
        .cbd-modal p {
            margin: 0 0 20px;
            color: #888;
        }
        .cbd-modal-btns {
            display: flex;
            gap: 12px;
            justify-content: flex-end;
        }
        .cbd-progress {
            background: #333;
            border-radius: 8px;
            padding: 12px;
            margin-top: 16px;
        }
        .cbd-progress-bar {
            height: 6px;
            background: #444;
            border-radius: 3px;
            margin-top: 8px;
            overflow: hidden;
        }
        .cbd-progress-fill {
            height: 100%;
            background: #6b5ce7;
            width: 0%;
            transition: width 0.2s;
        }
        /* Make li relative for checkbox positioning */
        nav li {
            position: relative !important;
            padding-left: 28px !important;
        }
    `;
    document.head.appendChild(style);

    // Get org ID
    async function getOrgId() {
        if (state.orgId) return state.orgId;
        try {
            const res = await fetch('https://claude.ai/api/organizations', { credentials: 'include' });
            const data = await res.json();
            if (data?.[0]?.uuid) {
                state.orgId = data[0].uuid;
                console.log('Got org ID:', state.orgId);
                return state.orgId;
            }
        } catch (e) {
            console.error('Failed to get org ID:', e);
        }
        return null;
    }

    // Find all conversation items
    function getConversations() {
        const items = [];
        document.querySelectorAll('a[href^="/chat/"]').forEach(link => {
            const match = link.getAttribute('href').match(/\/chat\/([a-f0-9-]+)/);
            if (match) {
                const li = link.closest('li');
                if (li) {
                    items.push({ id: match[1], li, link });
                }
            }
        });
        return items;
    }

    // Update selection count display
    function updateCount() {
        const countEl = document.querySelector('.cbd-count');
        if (countEl) {
            countEl.textContent = state.selected.size > 0 ? `${state.selected.size} selected` : '';
        }
        const deleteBtn = document.querySelector('.cbd-delete-btn');
        if (deleteBtn) {
            deleteBtn.disabled = state.selected.size === 0;
        }
    }

    // Toggle checkbox
    function toggle(id, checkbox) {
        if (state.selected.has(id)) {
            state.selected.delete(id);
            checkbox.classList.remove('checked');
        } else {
            state.selected.add(id);
            checkbox.classList.add('checked');
        }
        updateCount();
    }

    // Select all
    function selectAll() {
        getConversations().forEach(conv => {
            state.selected.add(conv.id);
            const cb = conv.li.querySelector('.cbd-checkbox');
            if (cb) cb.classList.add('checked');
        });
        updateCount();
    }

    // Deselect all
    function deselectAll() {
        state.selected.clear();
        document.querySelectorAll('.cbd-checkbox').forEach(cb => cb.classList.remove('checked'));
        updateCount();
    }

    // Add checkboxes to conversations
    function addCheckboxes() {
        getConversations().forEach(conv => {
            if (conv.li.querySelector('.cbd-checkbox-wrap')) return;
            
            const wrap = document.createElement('div');
            wrap.className = 'cbd-checkbox-wrap';
            
            const cb = document.createElement('div');
            cb.className = 'cbd-checkbox';
            if (state.selected.has(conv.id)) cb.classList.add('checked');
            
            cb.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                toggle(conv.id, cb);
            });
            
            wrap.appendChild(cb);
            conv.li.appendChild(wrap);
        });
    }

    // Show confirmation modal
    function showConfirm() {
        if (state.selected.size === 0) return;
        
        const modal = document.createElement('div');
        modal.className = 'cbd-modal-bg';
        modal.innerHTML = `
            <div class="cbd-modal">
                <h3>Delete ${state.selected.size} conversation${state.selected.size > 1 ? 's' : ''}?</h3>
                <p>This action cannot be undone.</p>
                <div class="cbd-modal-btns">
                    <button class="cbd-btn cbd-btn-secondary cbd-cancel">Cancel</button>
                    <button class="cbd-btn cbd-btn-danger cbd-confirm">Delete</button>
                </div>
            </div>
        `;
        
        modal.querySelector('.cbd-cancel').onclick = () => modal.remove();
        modal.querySelector('.cbd-confirm').onclick = () => {
            modal.remove();
            performDelete();
        };
        modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
        
        document.body.appendChild(modal);
    }

    // Perform deletion
    async function performDelete() {
        if (state.deleting) return;
        state.deleting = true;
        
        const orgId = await getOrgId();
        if (!orgId) {
            alert('Could not get organization ID. Please refresh and try again.');
            state.deleting = false;
            return;
        }
        
        const ids = Array.from(state.selected);
        let success = 0, failed = 0;
        
        // Show progress modal
        const modal = document.createElement('div');
        modal.className = 'cbd-modal-bg';
        modal.innerHTML = `
            <div class="cbd-modal">
                <h3>Deleting conversations...</h3>
                <div class="cbd-progress">
                    <span class="cbd-progress-text">0 / ${ids.length}</span>
                    <div class="cbd-progress-bar">
                        <div class="cbd-progress-fill"></div>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        
        const progressText = modal.querySelector('.cbd-progress-text');
        const progressFill = modal.querySelector('.cbd-progress-fill');
        
        for (const id of ids) {
            try {
                const res = await fetch(
                    `https://claude.ai/api/organizations/${orgId}/chat_conversations/${id}`,
                    {
                        method: 'DELETE',
                        credentials: 'include',
                        headers: { 'Content-Type': 'application/json' }
                    }
                );
                
                if (res.ok) {
                    success++;
                    state.selected.delete(id);
                    // Fade out the deleted item
                    const conv = getConversations().find(c => c.id === id);
                    if (conv) {
                        conv.li.style.opacity = '0.3';
                        conv.li.style.pointerEvents = 'none';
                    }
                } else {
                    failed++;
                    console.error(`Failed to delete ${id}: ${res.status}`);
                }
            } catch (e) {
                failed++;
                console.error(`Error deleting ${id}:`, e);
            }
            
            const done = success + failed;
            progressText.textContent = `${done} / ${ids.length}${failed > 0 ? ` (${failed} failed)` : ''}`;
            progressFill.style.width = `${(done / ids.length) * 100}%`;
            
            // Small delay to avoid rate limiting
            await new Promise(r => setTimeout(r, 250));
        }
        
        state.deleting = false;
        
        // Show completion
        modal.querySelector('.cbd-modal').innerHTML = `
            <h3>Deletion Complete</h3>
            <p>Successfully deleted ${success} conversation${success !== 1 ? 's' : ''}.${failed > 0 ? ` ${failed} failed.` : ''}</p>
            <div class="cbd-modal-btns">
                <button class="cbd-btn cbd-btn-secondary cbd-close">Close</button>
                ${success > 0 ? '<button class="cbd-btn cbd-btn-danger cbd-refresh">Refresh Page</button>' : ''}
            </div>
        `;
        
        modal.querySelector('.cbd-close').onclick = () => modal.remove();
        modal.querySelector('.cbd-refresh')?.addEventListener('click', () => location.reload());
    }

    // Create control panel
    function createControls() {
        const controls = document.createElement('div');
        controls.className = 'cbd-controls';
        controls.innerHTML = `
            <div class="cbd-row">
                <button class="cbd-btn cbd-btn-secondary cbd-select-all">Select All</button>
                <button class="cbd-btn cbd-btn-secondary cbd-deselect-all">Deselect All</button>
                <span class="cbd-count"></span>
            </div>
            <div class="cbd-row">
                <button class="cbd-btn cbd-btn-danger cbd-delete-btn" disabled>Delete Selected</button>
                <button class="cbd-btn cbd-btn-secondary cbd-exit">Exit Bulk Delete</button>
            </div>
        `;
        
        controls.querySelector('.cbd-select-all').onclick = selectAll;
        controls.querySelector('.cbd-deselect-all').onclick = deselectAll;
        controls.querySelector('.cbd-delete-btn').onclick = showConfirm;
        controls.querySelector('.cbd-exit').onclick = cleanup;
        
        return controls;
    }

    // Cleanup / exit
    function cleanup() {
        document.getElementById('cbd-styles')?.remove();
        document.querySelectorAll('.cbd-controls, .cbd-checkbox-wrap').forEach(el => el.remove());
        console.log('Claude Bulk Delete: Exited');
    }

    // Initialize
    function init() {
        console.log('Claude Bulk Delete v2: Starting...');
        
        const nav = document.querySelector('nav');
        if (!nav) {
            alert('Could not find sidebar navigation. Make sure you are on claude.ai with the sidebar visible.');
            return;
        }
        
        // Insert controls at the top of nav
        const controls = createControls();
        nav.insertBefore(controls, nav.firstChild);
        
        // Add checkboxes
        addCheckboxes();
        
        // Watch for new conversations being loaded
        const observer = new MutationObserver(() => addCheckboxes());
        observer.observe(nav, { childList: true, subtree: true });
        
        console.log('Claude Bulk Delete v2: Ready! Found', getConversations().length, 'conversations.');
    }

    init();
})();
