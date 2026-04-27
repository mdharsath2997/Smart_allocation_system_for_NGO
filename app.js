// Mock Data
const MOCK_TASKS = [
    { id: 'T101', title: 'Medical Supplies Needed', category: 'Health', urgency: 'high', lat: 13.0827, lng: 80.2707, status: 'pending', description: 'Urgent need for first aid kits and basic medicines.' },
    { id: 'T102', title: 'Flood Relief Food Distribution', category: 'Disaster Response', urgency: 'high', lat: 13.0600, lng: 80.2400, status: 'pending', description: 'Distribute 500 food packets to stranded families.' },
    { id: 'T103', title: 'English Tutoring for Orphans', category: 'Education', urgency: 'low', lat: 13.0100, lng: 80.2000, status: 'pending', description: 'Weekend tutoring for high school students.' },
    { id: 'T104', title: 'Clean Water Tank Setup', category: 'Infrastructure', urgency: 'medium', lat: 13.1000, lng: 80.2100, status: 'pending', description: 'Help install a 1000L water tank in the community center.' },
    { id: 'T105', title: 'Vaccination Drive Assistance', category: 'Health', urgency: 'medium', lat: 12.9800, lng: 80.2500, status: 'pending', description: 'Manage crowd and registration at local clinic.' }
];

const MOCK_VOLUNTEERS = [];

// App State
let map;
let heatmapMap;
let taskMarkers = [];
let heatmapMarkers = [];
let selectedTaskId = null;
let currentRole = null; // 'admin' or 'volunteer'
let currentVolunteer = null;

// Initialization
document.addEventListener('DOMContentLoaded', () => {
    initMap();
    renderTasks();
    renderVolunteerDirectory();
    updateUIState();
    setupEventListeners();
    
    // Start strictly in logged out state
    showLoginModal();
});

// Map Initialization
function initMap() {
    // Centered around Chennai, India for the mock data
    map = L.map('map').setView([13.0400, 80.2400], 11);
    
    // Also initialize the dedicated Heatmap section map
    heatmapMap = L.map('heatmap-container').setView([13.0400, 80.2400], 11);

    const tileOptions = {
        attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
        subdomains: 'abcd',
        maxZoom: 20
    };

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', tileOptions).addTo(map);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', tileOptions).addTo(heatmapMap);

    plotTasksOnMap();
}

function plotTasksOnMap() {
    // Clear existing markers
    taskMarkers.forEach(m => map.removeLayer(m));
    heatmapMarkers.forEach(m => heatmapMap.removeLayer(m));
    taskMarkers = [];
    heatmapMarkers = [];

    MOCK_TASKS.forEach(task => {
        let color = task.urgency === 'high' ? '#ef4444' : task.urgency === 'medium' ? '#f59e0b' : '#10b981';
        
        // Main Dashboard Marker
        const circle = L.circleMarker([task.lat, task.lng], {
            radius: task.urgency === 'high' ? 12 : 8,
            fillColor: color,
            color: color,
            weight: 1,
            opacity: 0.8,
            fillOpacity: 0.5
        }).addTo(map);
        
        // Heatmap Section Marker
        const hCircle = L.circleMarker([task.lat, task.lng], {
            radius: task.urgency === 'high' ? 15 : 10,
            fillColor: color,
            color: color,
            weight: 2,
            opacity: 0.8,
            fillOpacity: 0.3
        }).addTo(heatmapMap);
        
        circle.bindTooltip(`<b>${task.title}</b><br>Urgency: ${task.urgency}`);
        hCircle.bindTooltip(`<b>Area Need: ${task.category}</b><br>Priority: ${task.urgency}`);
        
        circle.on('click', () => {
            selectTask(task.id);
        });
        
        taskMarkers.push(circle);
        heatmapMarkers.push(hCircle);
    });
}

function renderVolunteerDirectory() {
    const grid = document.getElementById('volunteer-grid');
    if (!grid) return;
    grid.innerHTML = '';
    
    MOCK_VOLUNTEERS.forEach(vol => {
        const card = document.createElement('div');
        card.className = 'match-item';
        card.style.margin = '0';
        card.innerHTML = `
            <div class="volunteer-avatar">${vol.avatar}</div>
            <div class="volunteer-info">
                <h4 class="volunteer-name">${vol.name}</h4>
                <div class="match-metrics">
                    <span><i class="ph ph-star"></i> ${vol.reputation}</span>
                    <span><i class="ph ph-briefcase"></i> ${vol.skills.join(', ')}</span>
                </div>
                <div class="status-indicator ${vol.status === 'busy' ? 'busy' : ''}" style="font-size: 0.7rem; margin-top: 4px;">
                    ${vol.status === 'busy' ? 'On Assignment' : 'Available'}
                </div>
            </div>
            <button class="btn btn-sm btn-ghost" onclick="alert('Viewing profile of ${vol.name}')">View</button>
        `;
        grid.appendChild(card);
    });
}

function renderVolunteerPortal() {
    const container = document.getElementById('volunteer-active-task');
    const statusText = document.getElementById('vol-status-text');
    
    // Check if the current volunteer has any task assigned to them (dispatched or accepted)
    const task = MOCK_TASKS.find(t => t.assignedVolunteerId === currentVolunteer.id);
    
    if (task) {
        if (task.status === 'dispatched') {
            statusText.innerText = 'Invite Pending';
            statusText.className = 'status-indicator';
            statusText.style.color = 'var(--urgency-medium)';
            
            container.innerHTML = `
                <div class="task-item selected" style="cursor: default; border-color: var(--urgency-medium);">
                    <div class="task-header">
                        <h4 class="task-title">${task.title}</h4>
                        <span class="urgency-badge medium">New Invite</span>
                    </div>
                    <p style="margin: 8px 0;">${task.description}</p>
                    <div style="display: flex; gap: 12px; margin-top: 16px;">
                        <button class="btn btn-primary" style="flex: 1;" onclick="acceptJob('${task.id}')">
                            <i class="ph ph-check"></i> Accept Task
                        </button>
                        <button class="btn btn-ghost" style="flex: 1; border: 1px solid var(--border-glass);" onclick="declineJob('${task.id}')">
                            Decline
                        </button>
                    </div>
                </div>
            `;
        } else if (task.status === 'accepted') {
            statusText.innerText = 'On Assignment';
            statusText.className = 'status-indicator busy';
            
            container.innerHTML = `
                <div class="task-item selected" style="cursor: default;">
                    <div class="task-header">
                        <h4 class="task-title">${task.title}</h4>
                        <span class="urgency-badge ${task.urgency}">${task.urgency}</span>
                    </div>
                    <p style="margin: 8px 0;">${task.description}</p>
                    <div class="task-meta">
                        <span><i class="ph ph-map-pin"></i> ${task.lat}, ${task.lng}</span>
                    </div>
                    <button class="btn btn-primary" style="margin-top: 16px; width: 100%;" onclick="completeJob('${task.id}')">
                        <i class="ph ph-check-circle"></i> Mark as Completed
                    </button>
                </div>
            `;
        }
    } else {
        statusText.innerText = 'Available';
        statusText.className = 'status-indicator';
        container.innerHTML = `
            <div class="empty-state">
                <i class="ph ph-sparkle"></i>
                <p>You are currently available. New jobs assigned by administrators will appear here.</p>
            </div>
        `;
    }
}

window.acceptJob = function(taskId) {
    const task = MOCK_TASKS.find(t => t.id === taskId);
    if (task) {
        task.status = 'accepted';
        currentVolunteer.status = 'busy';
        currentVolunteer.activeTaskId = taskId;
        
        alert("Task accepted! The administrator has been notified.");
        renderVolunteerPortal();
        updateUIState();
        renderVolunteerDirectory();
    }
}

window.declineJob = function(taskId) {
    const task = MOCK_TASKS.find(t => t.id === taskId);
    if (task) {
        task.status = 'pending';
        task.assignedVolunteerId = null;
        
        alert("Task declined. It will return to the pending pool.");
        renderVolunteerPortal();
        updateUIState();
    }
}

window.completeJob = function(taskId) {
    const task = MOCK_TASKS.find(t => t.id === taskId);
    if (task) {
        task.status = 'completed';
        task.assignedVolunteerId = null;
    }
    
    currentVolunteer.status = 'available';
    currentVolunteer.activeTaskId = null;
    
    alert("Job completed! You are now available for new assignments.");
    renderVolunteerPortal();
    updateUIState();
    renderVolunteerDirectory();
}

// UI Rendering
function renderTasks() {
    const list = document.getElementById('task-list');
    list.innerHTML = '';
    
    const pendingTasks = MOCK_TASKS.filter(t => t.status === 'pending');
    
    if (pendingTasks.length === 0) {
        list.innerHTML = '<div class="empty-state"><i class="ph ph-check-circle"></i><p>All clear! No pending tasks.</p></div>';
        return;
    }

    pendingTasks.forEach(task => {
        const item = document.createElement('div');
        item.className = `task-item ${selectedTaskId === task.id ? 'selected' : ''}`;
        item.onclick = () => selectTask(task.id);
        
        item.innerHTML = `
            <div class="task-header">
                <div>
                    <h4 class="task-title">${task.title}</h4>
                    <span class="task-category">${task.category}</span>
                </div>
                <span class="urgency-badge ${task.urgency}">${task.urgency}</span>
            </div>
            <div class="task-meta">
                <span><i class="ph ph-map-pin"></i> ${task.lat.toFixed(2)}, ${task.lng.toFixed(2)}</span>
                <span><i class="ph ph-clock"></i> Just now</span>
            </div>
        `;
        list.appendChild(item);
    });
}

function updateUIState() {
    // 1. Update Alerts Badge (Pending + Dispatched tasks that are high urgency)
    const highUrgencyCount = MOCK_TASKS.filter(t => (t.status === 'pending' || t.status === 'dispatched') && t.urgency === 'high').length;
    const badge = document.getElementById('alerts-badge');
    if (badge) {
        badge.innerText = highUrgencyCount;
        badge.style.display = highUrgencyCount > 0 ? 'inline-block' : 'none';
    }

    // 2. Update KPI: High Urgency
    const kpiHigh = document.getElementById('kpi-high-urgency');
    if (kpiHigh) kpiHigh.innerText = highUrgencyCount;

    // 3. Update KPI: Active Volunteers
    const kpiVol = document.getElementById('kpi-active-volunteers');
    if (kpiVol) kpiVol.innerText = MOCK_VOLUNTEERS.length;
    
    // 4. Update KPI: Resolved Tasks
    const resolvedCount = MOCK_TASKS.filter(t => t.status === 'completed').length;
    const kpiRes = document.getElementById('kpi-resolved');
    if (kpiRes) kpiRes.innerText = 156 + resolvedCount; 

    // 5. Refresh Map markers to remove assigned/completed tasks
    plotTasksOnMap();
}

// Task Selection and Matching
function selectTask(id) {
    selectedTaskId = id;
    renderTasks(); // Update selection styling
    runMatchingEngine(id);
}

// --- Smart Matching Algorithm Simulation ---
// Score = (W1 * Distance) + (W2 * Skill) + (W3 * Reputation)
function runMatchingEngine(taskId) {
    const panel = document.getElementById('matching-panel');
    const task = MOCK_TASKS.find(t => t.id === taskId);
    
    if (!task) return;

    panel.innerHTML = `
        <div class="empty-state" style="height: 100px;">
            <i class="ph ph-spinner ph-spin"></i>
            <p>AI Engine calculating optimal matches...</p>
        </div>
    `;

    // Simulate network delay
    setTimeout(() => {
        const matches = calculateMatches(task);
        renderMatches(task, matches);
    }, 800);
}

// Haversine distance in km
function calcDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; 
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
}

function calculateMatches(task) {
    return MOCK_VOLUNTEERS
    .filter(v => v.status === 'available') // Only show available volunteers
    .map(vol => {
        // 1. Distance Score (0 to 1, where closer is better, max 50km)
        const dist = calcDistance(task.lat, task.lng, vol.lat, vol.lng);
        const distScore = Math.max(0, 1 - (dist / 50));
        
        // 2. Skill Score (1 if exact category match, 0.5 if related, 0 else)
        const skillScore = vol.skills.includes(task.category) ? 1.0 : 0.2;
        
        // 3. Reputation Score (Normalized 0 to 1)
        const repScore = vol.reputation / 5.0;
        
        // Weights
        const W_DIST = 0.4;
        const W_SKILL = 0.4;
        const W_REP = 0.2;
        
        const finalScore = (distScore * W_DIST) + (skillScore * W_SKILL) + (repScore * W_REP);
        
        return {
            volunteer: vol,
            distance: dist.toFixed(1),
            score: Math.round(finalScore * 100)
        };
    })
    .filter(m => m.score > 40) // Thresholding
    .sort((a, b) => b.score - a.score)
    .slice(0, 3); // Top 3
}

function renderMatches(task, matches) {
    const panel = document.getElementById('matching-panel');
    
    let html = `<p style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 8px;">Top matches for: <strong>${task.title}</strong></p>`;
    
    if (matches.length === 0) {
        html += `<div class="empty-state"><i class="ph ph-warning"></i><p>No suitable volunteers found nearby.</p></div>`;
    } else {
        matches.forEach(m => {
            const scoreClass = m.score > 80 ? 'score-high' : 'score-med';
            html += `
                <div class="match-item">
                    <div class="volunteer-avatar">${m.volunteer.avatar}</div>
                    <div class="volunteer-info">
                        <h4 class="volunteer-name">${m.volunteer.name}</h4>
                        <div class="match-metrics">
                            <span><i class="ph ph-star"></i> ${m.volunteer.reputation}</span>
                            <span><i class="ph ph-map-pin"></i> ${m.distance} km</span>
                            <span><i class="ph ph-briefcase"></i> ${m.volunteer.skills[0]}</span>
                        </div>
                    </div>
                    <div class="match-score-circle ${scoreClass}">
                        ${m.score}%
                    </div>
                    <button class="btn btn-primary btn-icon" title="Dispatch Task" onclick="dispatchTask('${task.id}', '${m.volunteer.name}')">
                        <i class="ph ph-paper-plane-tilt"></i>
                    </button>
                </div>
            `;
        });
    }
    
    panel.innerHTML = html;
}

// Global dispatch function for the prototype
window.dispatchTask = function(taskId, volunteerName) {
    const task = MOCK_TASKS.find(t => t.id === taskId);
    const volunteer = MOCK_VOLUNTEERS.find(v => v.name === volunteerName);

    if (task && volunteer) {
        task.status = 'dispatched';
        task.assignedVolunteerId = volunteer.id;
        
        // Visual feedback for Admin
        const panel = document.getElementById('matching-panel');
        panel.innerHTML = `
            <div class="empty-state" style="color: var(--urgency-medium);">
                <i class="ph ph-paper-plane-tilt"></i>
                <p><strong>Invitation Sent!</strong><br>Waiting for ${volunteerName} to accept the task.</p>
                <button class="btn btn-sm btn-ghost" onclick="resetMatching()">Done</button>
            </div>
        `;
        
        // Update UI (Map, List, KPIs)
        selectedTaskId = null;
        updateUIState();
        renderTasks();
        renderVolunteerDirectory();
        
        // Notification
        appendMessage('system', `Admin: Dispatched invitation for "${task.title}" to ${volunteerName}.`);
    }
}

window.resetMatching = function() {
    selectedTaskId = null;
    renderTasks();
    document.getElementById('matching-panel').innerHTML = `
        <div class="empty-state">
            <i class="ph ph-robot"></i>
            <p>Select a task from the list to see AI-powered volunteer matches.</p>
        </div>
    `;
}

// --- Chatbot & Gemini Integration ---
function setupEventListeners() {
    // Navigation Handling
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const section = item.getAttribute('data-section');
            
            // UI Toggle
            navItems.forEach(i => i.classList.remove('active'));
            item.classList.add('active');
            
            // Hide all sections
            document.querySelectorAll('.section').forEach(sec => sec.classList.add('hidden'));
            
            // Show target section
            const targetId = `section-${section}`;
            const targetSec = document.getElementById(targetId);
            
            if (targetSec) {
                targetSec.classList.remove('hidden');
                
                if (section === 'portal') {
                    renderVolunteerPortal();
                }
                
                // Leaflet map fix when switching sections
                if (section === 'dashboard') {
                    setTimeout(() => map.invalidateSize(), 100);
                } else if (section === 'heatmap') {
                    setTimeout(() => heatmapMap.invalidateSize(), 100);
                }
            }
        });
    });

    // User Profile -> Logout
    document.getElementById('user-profile-btn').addEventListener('click', () => {
        logout();
    });

    document.getElementById('refresh-tasks').addEventListener('click', () => {
        resetMatching();
    });

    // Add Volunteer Modal
    const modalOverlay = document.getElementById('modal-overlay');
    const addVolModal = document.getElementById('modal-add-volunteer');
    
    document.getElementById('btn-add-volunteer-modal').addEventListener('click', () => {
        modalOverlay.classList.remove('hidden');
        addVolModal.classList.remove('hidden');
    });

    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', () => {
            modalOverlay.classList.add('hidden');
            document.querySelectorAll('.modal').forEach(m => m.classList.add('hidden'));
        });
    });

    document.getElementById('btn-save-volunteer').addEventListener('click', () => {
        const name = document.getElementById('new-vol-name').value;
        const skills = document.getElementById('new-vol-skills').value.split(',').map(s => s.trim());
        const lat = parseFloat(document.getElementById('new-vol-lat').value);
        const lng = parseFloat(document.getElementById('new-vol-lng').value);

        if (name && lat && lng) {
            const newVol = {
                id: 'V' + (MOCK_VOLUNTEERS.length + 1).toString().padStart(2, '0'),
                name: name,
                skills: skills,
                lat: lat,
                lng: lng,
                reputation: 5.0,
                avatar: '👤',
                status: 'available',
                activeTaskId: null
            };
            MOCK_VOLUNTEERS.push(newVol);
            renderVolunteerDirectory();
            modalOverlay.classList.add('hidden');
            addVolModal.classList.add('hidden');
            populateLoginDropdown(); // Update dropdown for next login
            alert(`Volunteer ${name} successfully registered!`);
        } else {
            alert('Please fill in all fields correctly.');
        }
    });

    // Login logic bindings are global

// Authentication Logic
window.showLoginModal = function() {
    currentRole = null;
    currentVolunteer = null;
    document.getElementById('modal-overlay').classList.remove('hidden');
    document.getElementById('modal-login').classList.remove('hidden');
    populateLoginDropdown();
}

window.populateLoginDropdown = function() {
    const select = document.getElementById('login-volunteer-select');
    select.innerHTML = '';
    if (MOCK_VOLUNTEERS.length === 0) {
        select.innerHTML = '<option value="">No volunteers registered</option>';
        select.disabled = true;
    } else {
        select.disabled = false;
        MOCK_VOLUNTEERS.forEach(v => {
            const opt = document.createElement('option');
            opt.value = v.id;
            opt.innerText = v.name;
            select.appendChild(opt);
        });
    }
}

window.loginAsAdmin = function() {
    currentRole = 'admin';
    document.getElementById('modal-overlay').classList.add('hidden');
    document.getElementById('modal-login').classList.add('hidden');
    
    // Update Profile UI
    document.getElementById('user-name').innerText = 'NGO Admin';
    document.getElementById('user-role-label').innerText = 'System Administrator';
    document.getElementById('user-avatar').src = 'https://ui-avatars.com/api/?name=Admin&background=random';
    
    // UI Segregation
    document.querySelector('[data-section="dashboard"]').style.display = 'flex';
    document.querySelector('[data-section="heatmap"]').style.display = 'flex';
    document.querySelector('[data-section="volunteers"]').style.display = 'flex';
    document.querySelector('[data-section="alerts"]').style.display = 'flex';
    document.getElementById('nav-portal').style.display = 'none'; // Hide portal from admin
    
    // Go to dashboard
    document.querySelector('[data-section="dashboard"]').click();
    appendMessage('system', 'System Administrator logged in.');
}

window.loginAsVolunteer = function() {
    const select = document.getElementById('login-volunteer-select');
    if (select.disabled || !select.value) {
        alert("No volunteers available to log in as.");
        return;
    }
    
    const volId = select.value;
    currentVolunteer = MOCK_VOLUNTEERS.find(v => v.id === volId);
    currentRole = 'volunteer';
    
    document.getElementById('modal-overlay').classList.add('hidden');
    document.getElementById('modal-login').classList.add('hidden');
    
    // Update Profile UI
    document.getElementById('user-name').innerText = currentVolunteer.name;
    document.getElementById('user-role-label').innerText = 'Field Volunteer';
    document.getElementById('user-avatar').src = `https://ui-avatars.com/api/?name=${currentVolunteer.name}&background=random`;
    
    // UI Segregation
    document.querySelector('[data-section="dashboard"]').style.display = 'none';
    document.querySelector('[data-section="heatmap"]').style.display = 'none';
    document.querySelector('[data-section="volunteers"]').style.display = 'none';
    document.querySelector('[data-section="alerts"]').style.display = 'none';
    document.getElementById('nav-portal').style.display = 'flex'; // Show portal
    
    // Go to portal
    document.querySelector('[data-section="portal"]').click();
    appendMessage('system', `Volunteer ${currentVolunteer.name} logged in.`);
}

window.logout = function() {
    // Hide all sections just to be clean
    document.querySelectorAll('.section').forEach(sec => sec.classList.add('hidden'));
    document.getElementById('user-name').innerText = 'Not Logged In';
    document.getElementById('user-role-label').innerText = 'System';
    showLoginModal();
}

    document.getElementById('btn-simulate-ingestion').addEventListener('click', () => {
        alert("Simulating NLP Data Ingestion from OCR... \n(Adding a new task to map)");
        const newTask = { 
            id: 'T106', title: 'Emergency Blood Donation', category: 'Health', urgency: 'high', 
            lat: 13.0650, lng: 80.2300, status: 'pending', description: 'O- blood required immediately at GH.' 
        };
        MOCK_TASKS.unshift(newTask);
        renderTasks();
        updateUIState();
        
        // Notification in chat
        appendMessage('system', `AI Ingestion: New High-Urgency task detected via OCR/NLP.`);
    });

    // Chat UI Toggles
    const fab = document.getElementById('fab-chat');
    const sidebar = document.getElementById('chatbot-sidebar');
    const closeChat = document.getElementById('toggle-chat');
    
    fab.addEventListener('click', () => {
        sidebar.classList.add('open');
        fab.style.transform = 'scale(0)';
    });
    
    closeChat.addEventListener('click', () => {
        sidebar.classList.remove('open');
        fab.style.transform = 'scale(1)';
    });

    // Chat Logic
    const sendBtn = document.getElementById('send-chat');
    const chatInput = document.getElementById('chat-input');
    
    sendBtn.addEventListener('click', handleChat);
    chatInput.addEventListener('keypress', (e) => {
        if(e.key === 'Enter') handleChat();
    });
}

async function handleChat() {
    const input = document.getElementById('chat-input');
    const text = input.value.trim();
    if (!text) return;
    
    const apiKey = document.getElementById('gemini-api-key').value.trim();
    
    appendMessage('user', text);
    input.value = '';
    
    if (!apiKey) {
        appendMessage('system', 'Please enter your Gemini API key above to use AI features.');
        return;
    }

    // Show typing indicator
    const typingId = 'typing-' + Date.now();
    appendTyping(typingId);
    
    try {
        const response = await callGeminiAPI(text, apiKey);
        document.getElementById(typingId).remove();
        appendMessage('ai', response);
    } catch (error) {
        document.getElementById(typingId).remove();
        appendMessage('system', 'Error connecting to Gemini: ' + error.message);
    }
}

function appendMessage(role, text) {
    const chatMessages = document.getElementById('chat-messages');
    const div = document.createElement('div');
    div.className = `message ${role}`;
    
    // Simple markdown parsing for bolding
    let formattedText = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    div.innerHTML = formattedText;
    
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function appendTyping(id) {
    const chatMessages = document.getElementById('chat-messages');
    const div = document.createElement('div');
    div.className = 'message ai typing-indicator';
    div.id = id;
    div.innerHTML = `<div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div>`;
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Raw fetch implementation for Gemini REST API
async function callGeminiAPI(prompt, apiKey) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
    
    // Inject context so Gemini knows what it's supposed to do
    const contextPrompt = `You are the AI assistant for 'ImpactNode', a smart resource allocation platform for NGOs.
Here is the current system state (Mock Data):
Tasks pending: ${MOCK_TASKS.length}
High urgency tasks: ${MOCK_TASKS.filter(t=>t.urgency==='high').length}
Available Volunteers: ${MOCK_VOLUNTEERS.length}

User query: ${prompt}

Answer concisely and helpfully.`;

    const payload = {
        contents: [{
            parts: [{ text: contextPrompt }]
        }]
    };

    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });

    if (!response.ok) {
        throw new Error(`API Error ${response.status}`);
    }

    const data = await response.json();
    return data.candidates[0].content.parts[0].text;
}
