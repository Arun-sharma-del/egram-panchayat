



const SUPABASE_URL = 'https://hwbspcytqkhmqimfwpjb.supabase.co';  
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh3YnNwY3l0cWtobXFpbWZ3cGpiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjUzNDM5MTEsImV4cCI6MjA4MDkxOTkxMX0.xVzMKSG_7llqLJxqJ2YeWoOwfeX34XhCS7Jhnb8EQXQ';  // ← Replace with your anon key

// Initialize Supabase
const { createClient } = supabase;
const supabaseClient = createClient(SUPABASE_URL, SUPABASE_KEY);

// Global variables
let currentUser = null;
let currentUserRole = null;

// Make Supabase available globally
window.supabase = supabaseClient;

console.log('✅ Supabase initialized successfully!');



supabaseClient.auth.onAuthStateChange(async (event, session) => {
    if (session) {
        // USER IS LOGGED IN
        currentUser = session.user;
        window.currentUser = currentUser;
        
        console.log('✅ User logged in:', currentUser.email);
        
        // Load user role
        await loadUserRole(currentUser.id);
        
        // Update UI
        updateUIForRole();
        loadDashboardData();
        
    } else {
        // USER IS LOGGED OUT
        console.log('❌ No user logged in');
        
        currentUser = null;
        currentUserRole = null;
        window.currentUser = null;
        window.currentUserRole = null;
        
        resetUI();
    }
});

// ========================================
// LOAD USER ROLE
// ========================================

async function loadUserRole(userId) {
    try {
        const { data, error } = await supabaseClient
            .from('users')
            .select('role')
            .eq('uid', userId)
            .single();
        
        if (error) throw error;
        
        currentUserRole = data?.role || 'user';
        window.currentUserRole = currentUserRole;
        
        console.log('✅ User role:', currentUserRole);
        
    } catch (error) {
        console.error('❌ Error loading role:', error);
        currentUserRole = 'user';
        window.currentUserRole = 'user';
    }
}

// ========================================
// UPDATE UI BASED ON ROLE
// ========================================

function updateUIForRole() {
    console.log('🎨 Updating UI for role:', currentUserRole);
    
    document.getElementById('heroSection').style.display = 'none';
    document.getElementById('mainNav').style.display = 'flex';
    
    // Hide all role navs
    document.querySelectorAll('.user-nav, .staff-nav, .officer-nav').forEach(el => {
        el.classList.add('hidden');
    });
    
    // Show based on role
    if (currentUserRole === 'user') {
        document.querySelectorAll('.user-nav').forEach(el => el.classList.remove('hidden'));
        showSection('search-services');
    } else if (currentUserRole === 'staff') {
        document.querySelectorAll('.staff-nav').forEach(el => el.classList.remove('hidden'));
        showSection('staff-services');
    } else if (currentUserRole === 'officer') {
        document.querySelectorAll('.officer-nav').forEach(el => el.classList.remove('hidden'));
        showSection('admin-services');
    }
    
    // Update auth buttons
    document.getElementById('loginBtn').classList.add('hidden');
    document.getElementById('registerBtn').classList.add('hidden');
    document.getElementById('logoutBtn').classList.remove('hidden');
    
    const userInfo = document.getElementById('userInfo');
    userInfo.style.display = 'flex';
    document.getElementById('userName').textContent = currentUser.user_metadata?.name || 'User';
    document.getElementById('userRole').textContent = currentUserRole.toUpperCase();
}

// ========================================
// RESET UI
// ========================================

function resetUI() {
    document.getElementById('heroSection').style.display = 'block';
    document.getElementById('mainNav').style.display = 'none';
    
    document.querySelectorAll('.dashboard-section').forEach(section => {
        section.classList.remove('active');
    });
    
    document.getElementById('loginBtn').classList.remove('hidden');
    document.getElementById('registerBtn').classList.remove('hidden');
    document.getElementById('logoutBtn').classList.add('hidden');
    document.getElementById('userInfo').style.display = 'none';
}

// ========================================
// LOAD DASHBOARD DATA
// ========================================

function loadDashboardData() {
    if (currentUserRole === 'user') {
        loadAvailableServices();
        loadUserApplications();
        loadUserProfile();
    } else if (currentUserRole === 'staff') {
        loadStaffServices();
        loadStaffApplications();
    } else if (currentUserRole === 'officer') {
        loadAdminServices();
        loadAllApplications();
    }
}

// ========================================
// HELPER FUNCTIONS
// ========================================

function getServiceIcon(category) {
    const icons = {
        'certificate': '📋',
        'license': '📄',
        'tax': '💰',
        'scheme': '🏠',
        'other': '📌'
    };
    return icons[category] || '📌';
}

window.showAlert = function(message, type) {
    console.log(`🔔 Alert (${type}):`, message);
    
    const alertDiv = document.createElement('div');
    alertDiv.style.cssText = `
        position: fixed;
        top: 80px;
        right: 20px;
        padding: 1rem 2rem;
        border-radius: 10px;
        color: white;
        font-weight: bold;
        z-index: 10000;
        background: ${type === 'success' ? '#27ae60' : '#e74c3c'};
        box-shadow: 0 10px 30px rgba(0,0,0,0.3);
    `;
    alertDiv.textContent = message;
    document.body.appendChild(alertDiv);
    
    setTimeout(() => {
        if (alertDiv.parentElement) {
            document.body.removeChild(alertDiv);
        }
    }, 3000);
};

console.log('🚀 Supabase configuration loaded!');