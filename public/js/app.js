// Global variables
const API_BASE_URL = ''; // Alamat API relatif, akan otomatis menggunakan domain saat ini
let currentUser = null;
let html5QrCode = null;
let currentScanMode = 'check_in'; // Default scan mode

// DOM Elements
const loginPage = document.getElementById('login-page');
const scannerPage = document.getElementById('scanner-page');
const adminDashboard = document.getElementById('admin-dashboard');
const loginForm = document.getElementById('login-form');
const logoutBtn = document.getElementById('logout-btn');
const backToLoginBtn = document.getElementById('back-to-login');
const notificationContainer = document.getElementById('notification-container');

// Title elements
const pageTitle = document.getElementById('page-title');
const loginTitle = document.getElementById('login-title');

// Scanner mode elements
const scanModeButtons = document.querySelectorAll('.scan-mode-btn');

// Tab elements
const tabBtns = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');

// Student elements
const addStudentBtn = document.getElementById('add-student-btn');
const studentModal = document.getElementById('student-modal');
const studentForm = document.getElementById('student-form');
const closeModalBtns = document.querySelectorAll('.close');

// User elements
const addUserBtn = document.getElementById('add-user-btn');
const userModal = document.getElementById('user-modal');
const userForm = document.getElementById('user-form');

// QR Code elements
const qrcodeModal = document.getElementById('qrcode-modal');

// Report elements
const generateReportBtn = document.getElementById('generate-report-btn');
const exportExcelBtn = document.getElementById('export-excel-btn');

// Settings elements
const saveSettingsBtn = document.getElementById('save-settings-btn');

// Account elements
const accountForm = document.getElementById('account-form');

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    // Update page title with school name
    updatePageTitle();
    
    // Check if user is already logged in
    const token = localStorage.getItem('token');
    if (token) {
        verifyToken(token);
    }
    
    // Event listeners
    loginForm.addEventListener('submit', handleLogin);
    logoutBtn.addEventListener('click', handleLogout);
    backToLoginBtn.addEventListener('click', showLoginPage);
    
    // Scanner mode selection
    scanModeButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            scanModeButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentScanMode = btn.getAttribute('data-mode');
        });
    });
    
    // Tab switching
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const tab = btn.getAttribute('data-tab');
            switchTab(tab);
        });
    });
    
    // Modal closing
    closeModalBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            studentModal.style.display = 'none';
            userModal.style.display = 'none';
            qrcodeModal.style.display = 'none';
        });
    });
    
    // Close modals when clicking outside
    window.addEventListener('click', (e) => {
        if (e.target === studentModal) studentModal.style.display = 'none';
        if (e.target === userModal) userModal.style.display = 'none';
        if (e.target === qrcodeModal) qrcodeModal.style.display = 'none';
    });
    
    // Form submissions
    studentForm.addEventListener('submit', handleStudentFormSubmit);
    userForm.addEventListener('submit', handleUserFormSubmit);
    accountForm.addEventListener('submit', handleAccountFormSubmit);
    
    // Add buttons
    addStudentBtn.addEventListener('click', () => {
        document.getElementById('modal-title').textContent = 'Tambah Siswa';
        studentForm.reset();
        document.getElementById('student-id').value = '';
        studentModal.style.display = 'block';
    });
    
    // Add import button event listener
    const importStudentBtn = document.createElement('button');
    importStudentBtn.className = 'btn btn-success';
    importStudentBtn.id = 'import-student-btn';
    importStudentBtn.innerHTML = '<i class="fas fa-file-import"></i> Import Excel';
    importStudentBtn.addEventListener('click', showImportModal);
    
    // Insert import button next to add student button
    const addStudentContainer = addStudentBtn.parentNode;
    addStudentContainer.insertBefore(importStudentBtn, addStudentBtn.nextSibling);
    
    // Add print cards button event listener
    const printCardsBtn = document.getElementById('print-cards-btn');
    if (printCardsBtn) {
        printCardsBtn.addEventListener('click', downloadAttendanceCards);
    }
    
    addUserBtn.addEventListener('click', () => {
        document.getElementById('user-modal-title').textContent = 'Tambah Pengguna';
        userForm.reset();
        document.getElementById('user-id').value = '';
        userModal.style.display = 'block';
    });
    
    // Other buttons
    saveSettingsBtn.addEventListener('click', saveSettings);
    generateReportBtn.addEventListener('click', generateReport);
    exportExcelBtn.addEventListener('click', exportToExcel);
    
    // Weekly report buttons
    const sendWeeklyReportBtn = document.getElementById('send-weekly-report-btn');
    const previewWeeklyReportBtn = document.getElementById('preview-weekly-report-btn');
    
    if (sendWeeklyReportBtn) {
        sendWeeklyReportBtn.addEventListener('click', sendWeeklyReportToStudent);
    }
    
    if (previewWeeklyReportBtn) {
        previewWeeklyReportBtn.addEventListener('click', previewWeeklyReport);
    }
});

// Function to update page title with school name
async function updatePageTitle() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/school-name`);
        const data = await response.json();
        
        if (data.schoolName && data.schoolName !== '') {
            if (pageTitle) pageTitle.textContent = data.schoolName;
            if (loginTitle) loginTitle.textContent = data.schoolName;
        }
        
        // Also update the school website link
        updateSchoolWebsiteLink(data.schoolName);
    } catch (error) {
        console.error('Error fetching school name:', error);
        // Keep default title if there's an error
    }
}

// Function to update school website link
async function updateSchoolWebsiteLink(schoolName = null) {
    try {
        // First, try to get school website from settings
        const schoolIdentityData = await apiRequest('/settings/school-identity');
        const schoolWebsite = schoolIdentityData.schoolIdentity.school_website || '';
        
        if (schoolWebsite && schoolWebsite.trim() !== '') {
            // Ensure the URL has the proper protocol
            let formattedUrl = schoolWebsite;
            if (!schoolWebsite.startsWith('http://') && !schoolWebsite.startsWith('https://')) {
                formattedUrl = 'https://' + schoolWebsite;
            }
            
            // Update website links
            const schoolWebsiteLink = document.getElementById('school-website-link');
            const dashboardSchoolWebsiteLink = document.getElementById('dashboard-school-website-link');
            
            if (schoolWebsiteLink) {
                schoolWebsiteLink.href = formattedUrl;
                schoolWebsiteLink.style.display = 'inline';
            }
            
            if (dashboardSchoolWebsiteLink) {
                dashboardSchoolWebsiteLink.href = formattedUrl;
                dashboardSchoolWebsiteLink.style.display = 'inline';
            }
        } else {
            // Hide the links if no website is configured
            const schoolWebsiteLink = document.getElementById('school-website-link');
            const dashboardSchoolWebsiteLink = document.getElementById('dashboard-school-website-link');
            
            if (schoolWebsiteLink) {
                schoolWebsiteLink.style.display = 'none';
            }
            
            if (dashboardSchoolWebsiteLink) {
                dashboardSchoolWebsiteLink.style.display = 'none';
            }
        }
    } catch (error) {
        console.error('Error fetching school website:', error);
        // Hide the links if there's an error
        const schoolWebsiteLink = document.getElementById('school-website-link');
        const dashboardSchoolWebsiteLink = document.getElementById('dashboard-school-website-link');
        
        if (schoolWebsiteLink) {
            schoolWebsiteLink.style.display = 'none';
        }
        
        if (dashboardSchoolWebsiteLink) {
            dashboardSchoolWebsiteLink.style.display = 'none';
        }
    }
}

// ===================================
// API & NOTIFICATION FUNCTIONS
// ===================================

async function apiRequest(endpoint, options = {}) {
    const token = localStorage.getItem('token');
    const defaultOptions = {
        headers: {
            'Content-Type': 'application/json',
        },
    };
    
    if (token) {
        defaultOptions.headers['Authorization'] = `Bearer ${token}`;
    }
    
    const config = { ...defaultOptions, ...options };
    
    try {
        const response = await fetch(`${API_BASE_URL}/api${endpoint}`, config);
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.message || 'Terjadi kesalahan pada server');
        }
        
        return data;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

function showNotification(notification) {
    const notificationElement = document.createElement('div');
    notificationElement.className = `notification ${notification.type}`;
    notificationElement.innerHTML = `
        <strong>${notification.title}</strong>
        <p>${notification.message}</p>
        ${notification.telegramSent ? '<small>✓ Notifikasi Telegram terkirim</small>' : ''}
    `;
    
    notificationContainer.appendChild(notificationElement);
    
    setTimeout(() => notificationElement.classList.add('show'), 100);
    
    setTimeout(() => {
        notificationElement.classList.remove('show');
        setTimeout(() => {
            if (notificationElement.parentNode) {
                notificationElement.parentNode.removeChild(notificationElement);
            }
        }, 300);
    }, notification.duration || 3000);
}

// ===================================
// AUTH & UI SETUP FUNCTIONS
// ===================================

async function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const errorDiv = document.getElementById('login-error');
    
    try {
        const data = await apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ username, password }),
        });
        
        localStorage.setItem('token', data.token);
        currentUser = data.user;
        
        if (data.user.role === 'admin') {
            setupAdminUI();
        } else {
            showScannerPage();
        }
        
        // Update website link after login
        updateSchoolWebsiteLink();
    } catch (error) {
        errorDiv.textContent = error.message;
    }
}

function handleLogout() {
    localStorage.removeItem('token');
    currentUser = null;
    showLoginPage();
}

async function verifyToken(token) {
    try {
        const data = await apiRequest('/auth/me');
        currentUser = data.user;
        
        if (data.user.role === 'admin') {
            setupAdminUI();
        } else {
            showScannerPage();
        }
    } catch (error) {
        localStorage.removeItem('token');
        showLoginPage();
    }
}

function setupAdminUI() {
    showAdminDashboard();
    loadStudents();
    loadUsers();
    loadSettings();
    loadClasses(); // Memuat kelas hanya untuk admin
    displayCurrentUser();
}

function displayCurrentUser() {
    const currentUserElement = document.getElementById('current-user');
    if (currentUserElement) {
        currentUserElement.textContent = `Halo, ${currentUser.username}`;
    }
    document.getElementById('account-username').value = currentUser.username;
}

function showLoginPage() {
    loginPage.classList.add('active');
    scannerPage.classList.remove('active');
    adminDashboard.classList.remove('active');
}

function showScannerPage() {
    loginPage.classList.remove('active');
    scannerPage.classList.add('active');
    adminDashboard.classList.remove('active');
    initializeScanner();
}

function showAdminDashboard() {
    loginPage.classList.remove('active');
    scannerPage.classList.remove('active');
    adminDashboard.classList.add('active');
}

function switchTab(tabName) {
    tabBtns.forEach(btn => btn.classList.toggle('active', btn.getAttribute('data-tab') === tabName));
    tabContents.forEach(content => content.classList.toggle('active', content.id === `${tabName}-tab`));
    
    if (tabName === 'students') loadStudents();
    else if (tabName === 'users') loadUsers();
    else if (tabName === 'settings') loadSettings();
    else if (tabName === 'account') displayCurrentUser();
    else if (tabName === 'reports') initializeWeeklyReportSection();
}

// ===================================
// STUDENT FUNCTIONS
// ===================================

async function loadStudents() {
    try {
        const data = await apiRequest('/students');
        renderStudents(data.students);
    } catch (error) {
        console.error('Error loading students:', error);
    }
}

function renderStudents(students) {
    const tbody = document.querySelector('#students-table tbody');
    tbody.innerHTML = '';
    
    students.forEach(student => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${student.nis}</td>
            <td>${student.full_name}</td>
            <td>${student.class_name}</td>
            <td>${student.parent_phone || '-'}</td>
            <td>
                <button class="btn btn-primary btn-sm" onclick="generateQRCode(${student.id})">QR Code</button>
                <button class="btn btn-secondary btn-sm" onclick="editStudent(${student.id})">Edit</button>
                <button class="btn btn-danger btn-sm" onclick="deleteStudent(${student.id})">Hapus</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

async function handleStudentFormSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('student-id').value;
    const studentData = {
        nis: document.getElementById('nis').value,
        full_name: document.getElementById('full-name').value,
        class_name: document.getElementById('class-name').value,
        parent_phone: document.getElementById('parent-phone').value,
    };
    
    try {
        if (id) {
            await apiRequest(`/students/${id}`, { method: 'PUT', body: JSON.stringify(studentData) });
        } else {
            await apiRequest('/students', { method: 'POST', body: JSON.stringify(studentData) });
        }
        studentModal.style.display = 'none';
        loadStudents();
    } catch (error) {
        console.error('Error saving student:', error);
        alert(error.message);
    }
}

async function editStudent(id) {
    try {
        const data = await apiRequest(`/students/${id}`);
        const student = data.student;
        
        document.getElementById('modal-title').textContent = 'Edit Siswa';
        document.getElementById('student-id').value = student.id;
        document.getElementById('nis').value = student.nis;
        document.getElementById('full-name').value = student.full_name;
        document.getElementById('class-name').value = student.class_name;
        document.getElementById('parent-phone').value = student.parent_phone || '';
        
        studentModal.style.display = 'block';
    } catch (error) {
        console.error('Error loading student:', error);
        alert(error.message);
    }
}

async function deleteStudent(id) {
    if (!confirm('Apakah Anda yakin ingin menghapus siswa ini?')) return;
    
    try {
        await apiRequest(`/students/${id}`, { method: 'DELETE' });
        loadStudents();
    } catch (error) {
        console.error('Error deleting student:', error);
        alert(error.message);
    }
}

async function generateQRCode(studentId) {
    try {
        const data = await apiRequest(`/students/${studentId}/qrcode`);
        const student = data.student;
        
        document.getElementById('qrcode-container').innerHTML = `<img src="${data.qrCode}" alt="QR Code">`;
        document.getElementById('student-info').textContent = `${student.full_name} (${student.nis}) - ${student.class_name}`;
        
        qrcodeModal.style.display = 'block';
    } catch (error) {
        console.error('Error generating QR code:', error);
        alert(error.message);
    }
}

// ===================================
// USER FUNCTIONS
// ===================================

async function loadUsers() {
    try {
        const data = await apiRequest('/auth/users');
        renderUsers(data.users);
    } catch (error) {
        console.error('Error loading users:', error);
    }
}

function renderUsers(users) {
    const tbody = document.querySelector('#users-table tbody');
    tbody.innerHTML = '';
    
    users.forEach(user => {
        if (user.id === currentUser.id) return;
        
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${user.username}</td>
            <td>${user.role === 'admin' ? 'Admin' : 'Guru'}</td>
            <td>
                <button class="btn btn-secondary btn-sm" onclick="editUser(${user.id})">Edit</button>
                <button class="btn btn-danger btn-sm" onclick="deleteUser(${user.id})">Hapus</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

async function handleUserFormSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('user-id').value;
    const password = document.getElementById('user-password').value;
    const userData = {
        username: document.getElementById('user-username').value,
        role: document.getElementById('user-role').value,
    };
    if (password) userData.password = password;
    
    try {
        if (id) {
            await apiRequest(`/auth/users/${id}`, { method: 'PUT', body: JSON.stringify(userData) });
        } else {
            await apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(userData) });
        }
        userModal.style.display = 'none';
        loadUsers();
    } catch (error) {
        console.error('Error saving user:', error);
        alert(error.message);
    }
}

async function editUser(id) {
    try {
        const data = await apiRequest(`/auth/users/${id}`);
        const user = data.user;
        
        document.getElementById('user-modal-title').textContent = 'Edit Pengguna';
        document.getElementById('user-id').value = user.id;
        document.getElementById('user-username').value = user.username;
        document.getElementById('user-password').value = '';
        document.getElementById('user-role').value = user.role;
        
        userModal.style.display = 'block';
    } catch (error) {
        console.error('Error loading user:', error);
        alert(error.message);
    }
}

async function deleteUser(id) {
    if (!confirm('Apakah Anda yakin ingin menghapus pengguna ini?')) return;
    
    try {
        await apiRequest(`/auth/users/${id}`, { method: 'DELETE' });
        loadUsers();
    } catch (error) {
        console.error('Error deleting user:', error);
        alert(error.message);
    }
}

// ===================================
// SETTINGS & ACCOUNT FUNCTIONS
// ===================================

async function loadSettings() {
    try {
        const data = await apiRequest('/settings');
        const settings = data.settings;
        
        const settingMap = settings.reduce((map, setting) => {
            map[setting.setting_name] = setting.setting_value;
            return map;
        }, {});
        
        document.getElementById('check-in-time').value = settingMap['check_in_time'] || '';
        document.getElementById('check-out-time').value = settingMap['check_out_time'] || '';
        document.getElementById('telegram-token').value = settingMap['telegram_token'] || '';
        document.getElementById('telegram-chat-id').value = settingMap['telegram_chat_id'] || '';
        
    } catch (error) {
        console.error('Error loading settings:', error);
    }
}

async function saveSettings() {
    try {
        // Save attendance time settings
        const timeSettings = [
            { name: 'check_in_time', value: document.getElementById('check-in-time').value },
            { name: 'check_out_time', value: document.getElementById('check-out-time').value }
        ];
        
        for (const setting of timeSettings) {
            if (setting.value) { // Only save if value is provided
                await apiRequest(`/settings/${setting.name}`, {
                    method: 'PUT',
                    body: JSON.stringify({ setting_value: setting.value }),
                });
            }
        }
        
        // Save tolerance settings
        const toleranceSettings = [
            { name: 'late_tolerance', value: document.getElementById('late-tolerance').value + ':00' }, // Add seconds
            { name: 'absent_tolerance', value: document.getElementById('absent-tolerance').value + ':00' } // Add seconds
        ];
        
        for (const setting of toleranceSettings) {
            if (setting.value) { // Only save if value is provided
                await apiRequest(`/settings/${setting.name}`, {
                    method: 'PUT',
                    body: JSON.stringify({ setting_value: setting.value }),
                });
            }
        }
        
        // Save Telegram settings
        const telegramSettings = [
            { name: 'telegram_token', value: document.getElementById('telegram-token').value },
            { name: 'telegram_chat_id', value: document.getElementById('telegram-chat-id').value }
        ];
        
        for (const setting of telegramSettings) {
            await apiRequest(`/settings/${setting.name}`, {
                method: 'PUT',
                body: JSON.stringify({ setting_value: setting.value || '' }),
            });
        }
        
        // Save school identity settings
        const schoolIdentityData = {
            school_name: document.getElementById('school-name').value || '',
            school_address: document.getElementById('school-address').value || '',
            school_npsn: document.getElementById('school-npsn').value || '',
            school_email: document.getElementById('school-email').value || '',
            school_website: document.getElementById('school-website').value || '',
            school_phone: document.getElementById('school-phone').value || ''
        };
        
        await apiRequest('/settings/school-identity', {
            method: 'PUT',
            body: JSON.stringify(schoolIdentityData),
        });
        
        showNotification({ type: 'success', title: 'Berhasil', message: 'Pengaturan berhasil disimpan' });
        
        // Update page title and website link after saving settings
        updatePageTitle();
        updateSchoolWebsiteLink();
    } catch (error) {
        console.error('Error saving settings:', error);
        showNotification({ type: 'error', title: 'Error', message: error.message });
    }
}

// Load settings including school identity
async function loadSettings() {
    try {
        // Load regular settings
        const data = await apiRequest('/settings');
        const settings = data.settings;
        
        const settingMap = settings.reduce((map, setting) => {
            map[setting.setting_name] = setting.setting_value;
            return map;
        }, {});
        
        document.getElementById('check-in-time').value = settingMap['check_in_time'] || '';
        document.getElementById('check-out-time').value = settingMap['check_out_time'] || '';
        document.getElementById('telegram-token').value = settingMap['telegram_token'] || '';
        document.getElementById('telegram-chat-id').value = settingMap['telegram_chat_id'] || '';
        
    } catch (error) {
        console.error('Error loading general settings:', error);
    }
    
    try {
        // Load attendance times (including tolerances)
        const attendanceTimesData = await apiRequest('/settings/attendance-times');
        
        document.getElementById('check-in-time').value = attendanceTimesData.check_in_time || '';
        document.getElementById('check-out-time').value = attendanceTimesData.check_out_time || '';
        document.getElementById('late-tolerance').value = formatTimeForInput(attendanceTimesData.late_tolerance || '00:15:00');
        document.getElementById('absent-tolerance').value = formatTimeForInput(attendanceTimesData.absent_tolerance || '01:00:00');
        
    } catch (error) {
        console.error('Error loading attendance times:', error);
        // Set default values if the request fails
        document.getElementById('late-tolerance').value = '00:15';
        document.getElementById('absent-tolerance').value = '01:00';
    }
    
    try {
        // Load school identity settings
        const schoolIdentityData = await apiRequest('/settings/school-identity');
        const schoolIdentity = schoolIdentityData.schoolIdentity;
        
        document.getElementById('school-name').value = schoolIdentity.school_name || '';
        document.getElementById('school-address').value = schoolIdentity.school_address || '';
        document.getElementById('school-npsn').value = schoolIdentity.school_npsn || '';
        document.getElementById('school-email').value = schoolIdentity.school_email || '';
        document.getElementById('school-website').value = schoolIdentity.school_website || '';
        document.getElementById('school-phone').value = schoolIdentity.school_phone || '';
        
    } catch (error) {
        console.error('Error loading school identity settings:', error);
        // Initialize with empty values if the request fails
        document.getElementById('school-name').value = '';
        document.getElementById('school-address').value = '';
        document.getElementById('school-npsn').value = '';
        document.getElementById('school-email').value = '';
        document.getElementById('school-website').value = '';
        document.getElementById('school-phone').value = '';
    }
}

// Helper function to format time for input field (HH:MM from HH:MM:SS)
function formatTimeForInput(timeString) {
    if (!timeString) return '';
    // If timeString is in HH:MM:SS format, convert to HH:MM
    if (timeString.includes(':') && timeString.length === 8) {
        return timeString.substring(0, 5); // Get HH:MM part
    }
    return timeString;
}

async function handleAccountFormSubmit(e) {
    e.preventDefault();
    const password = document.getElementById('account-password').value;
    const userData = { username: document.getElementById('account-username').value };
    if (password) userData.password = password;
    
    try {
        const data = await apiRequest('/auth/me', {
            method: 'PUT',
            body: JSON.stringify(userData),
        });
        
        currentUser = data.user;
        displayCurrentUser();
        showNotification({ type: 'success', title: 'Berhasil', message: 'Profil berhasil diperbarui' });
    } catch (error) {
        console.error('Error updating account:', error);
        showNotification({ type: 'error', title: 'Error', message: error.message });
    }
}

// ===================================
// SCANNER FUNCTIONS
// ===================================

function initializeScanner() {
    if (html5QrCode && html5QrCode.isScanning) {
        html5QrCode.stop().catch(err => console.warn("Gagal menghentikan scanner.", err));
    }
    html5QrCode = new Html5Qrcode("qr-reader");
    const config = { fps: 10, qrbox: { width: 250, height: 250 } };
    
    html5QrCode.start({ facingMode: "environment" }, config, onScanSuccess, onScanFailure)
        .catch(err => {
            console.error(`Unable to start scanning: ${err}`);
            showNotification({ type: 'error', title: 'Error Scanner', message: 'Tidak dapat memulai kamera. Pastikan izin kamera telah diberikan.', duration: 5000 });
        });
}

function onScanSuccess(decodedText, decodedResult) {
    sendAttendance(decodedText, currentScanMode);
}

function onScanFailure(error) {
    // Biarkan kosong agar tidak ada log yang mengganggu di console
}

async function sendAttendance(uniqueId, scanMode) {
    const resultDiv = document.getElementById('scanner-result');
    
    try {
        const data = await apiRequest('/attendance/scan', {
            method: 'POST',
            body: JSON.stringify({ unique_id: uniqueId, type: scanMode }),
        });
        
        resultDiv.textContent = data.message;
        resultDiv.className = `scanner-result ${data.notification.type}`;
        
        if (data.notification) {
            showNotification(data.notification);
        }
        
    } catch (error) {
        resultDiv.textContent = error.message;
        resultDiv.className = 'scanner-result error';
        showNotification({ type: 'error', title: 'Error', message: error.message });
    }
    
    setTimeout(() => {
        resultDiv.textContent = '';
        resultDiv.className = 'scanner-result';
    }, 3000);
}

// ===================================
// REPORT FUNCTIONS
// ===================================

async function loadClasses() {
    try {
        const data = await apiRequest('/students');
        const classes = [...new Set(data.students.map(s => s.class_name))].sort();
        
        const classFilter = document.getElementById('class-filter');
        classFilter.innerHTML = '<option value="">Semua Kelas</option>';
        
        classes.forEach(className => {
            const option = document.createElement('option');
            option.value = className;
            option.textContent = className;
            classFilter.appendChild(option);
        });
    } catch (error) {
        console.error('Error loading classes:', error);
    }
}

async function generateReport() {
    const startDate = document.getElementById('start-date').value;
    const endDate = document.getElementById('end-date').value;
    const className = document.getElementById('class-filter').value;
    
    try {
        const params = new URLSearchParams({ startDate, endDate, className }).toString();
        const data = await apiRequest(`/reports?${params}`);
        renderReport(data.reportData);
    } catch (error) {
        console.error('Error generating report:', error);
        alert(error.message);
    }
}

function renderReport(reportData) {
    const tbody = document.querySelector('#reports-table tbody');
    tbody.innerHTML = '';
    
    reportData.forEach(record => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${record.Tanggal}</td>
            <td>${record.NIS}</td>
            <td>${record['Nama Siswa']}</td>
            <td>${record.Kelas}</td>
            <td>${record['Jam Masuk']}</td>
            <td>${record['Jam Pulang']}</td>
            <td>${record.Durasi}</td>
            <td>${record.Status}</td>
            <td>
                ${currentUser && currentUser.role === 'admin' ? `
                <button class="btn btn-secondary btn-sm" onclick="editAttendance(${record.id})">Edit</button>
                <button class="btn btn-danger btn-sm" onclick="deleteAttendance(${record.id})">Hapus</button>
                <button class="btn btn-primary btn-sm" onclick="backupAttendance(${record.id})">Backup</button>
                ` : '-'}
            </td>
        `;
        tbody.appendChild(tr);
    });
}

async function exportToExcel() {
    const startDate = document.getElementById('start-date').value;
    const endDate = document.getElementById('end-date').value;
    const className = document.getElementById('class-filter').value;
    
    try {
        const params = new URLSearchParams({ startDate, endDate, className }).toString();
        const url = `${API_BASE_URL}/api/reports/excel?${params}`;
        
        const token = localStorage.getItem('token');
        const response = await fetch(url, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (!response.ok) {
            const data = await response.json();
            throw new Error(data.message || 'Gagal mengekspor data');
        }
        
        const blob = await response.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = 'laporan-absensi.xlsx';
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(downloadUrl);
        
    } catch (error) {
        console.error('Error exporting to Excel:', error);
        alert(error.message);
    }
}

// Edit attendance record
async function editAttendance(id) {
    try {
        // First, fetch current attendance data
        const attendanceData = await apiRequest(`/attendance/${id}`);
        const attendance = attendanceData.attendance;
        
        // Format time values for input fields
        const checkInTime = attendance.check_in_time ? new Date(attendance.check_in_time).toTimeString().substring(0, 5) : '';
        const checkOutTime = attendance.check_out_time ? new Date(attendance.check_out_time).toTimeString().substring(0, 5) : '';
        
        // Show edit modal with current attendance details
        const modalHtml = `
            <div id="edit-attendance-modal" class="modal" style="display:block;">
                <div class="modal-content" style="max-width:500px;">
                    <span class="close" onclick="closeEditAttendanceModal()">&times;</span>
                    <h2>Edit Absensi</h2>
                    <div class="form-group">
                        <label for="edit-check-in">Jam Masuk</label>
                        <input type="time" id="edit-check-in" value="${checkInTime}">
                    </div>
                    <div class="form-group">
                        <label for="edit-check-out">Jam Pulang</label>
                        <input type="time" id="edit-check-out" value="${checkOutTime}">
                    </div>
                    <div class="form-group">
                        <label for="edit-status">Status</label>
                        <select id="edit-status">
                            <option value="Hadir" ${attendance.status === 'Hadir' ? 'selected' : ''}>Hadir</option>
                            <option value="Izin" ${attendance.status === 'Izin' ? 'selected' : ''}>Izin</option>
                            <option value="Sakit" ${attendance.status === 'Sakit' ? 'selected' : ''}>Sakit</option>
                            <option value="Alpha" ${attendance.status === 'Alpha' ? 'selected' : ''}>Alpha</option>
                        </select>
                    </div>
                    <button id="save-attendance-btn" class="btn btn-primary">Simpan</button>
                </div>
            </div>
        `;
        
        document.body.insertAdjacentHTML('beforeend', modalHtml);
        
        document.getElementById('edit-attendance-modal').querySelector('#save-attendance-btn')
            .addEventListener('click', () => saveAttendance(id));
        
        document.querySelector('#edit-attendance-modal .close').addEventListener('click', closeEditAttendanceModal);
        
        // Close modal when clicking outside
        document.getElementById('edit-attendance-modal').addEventListener('click', function(e) {
            if (e.target === this) {
                closeEditAttendanceModal();
            }
        });
    } catch (error) {
        console.error('Error opening edit modal:', error);
        showNotification({ 
            type: 'error', 
            title: 'Error', 
            message: error.message 
        });
    }
}

// Close edit attendance modal
function closeEditAttendanceModal() {
    const modal = document.getElementById('edit-attendance-modal');
    if (modal) {
        modal.remove();
    }
}

// Save attendance changes
async function saveAttendance(id) {
    const checkIn = document.getElementById('edit-check-in').value;
    const checkOut = document.getElementById('edit-check-out').value;
    const status = document.getElementById('edit-status').value;
    
    try {
        const data = {
            attendanceId: id,
            status: status,
            checkInTime: checkIn,
            checkOutTime: checkOut
        };
        
        await apiRequest('/attendance/correct', {
            method: 'PUT',
            body: JSON.stringify(data)
        });
        
        closeEditAttendanceModal();
        generateReport(); // Refresh report after update
        showNotification({ 
            type: 'success', 
            title: 'Berhasil', 
            message: 'Data absensi berhasil diperbarui' 
        });
    } catch (error) {
        console.error('Error saving attendance:', error);
        showNotification({ 
            type: 'error', 
            title: 'Error', 
            message: error.message 
        });
    }
}

// Delete attendance record
async function deleteAttendance(id) {
    if (!confirm('Apakah Anda yakin ingin menghapus data absensi ini?')) return;
    
    try {
        await apiRequest(`/attendance/${id}`, {
            method: 'DELETE'
        });
        
        generateReport(); // Refresh report after deletion
        showNotification({ 
            type: 'success', 
            title: 'Berhasil', 
            message: 'Data absensi berhasil dihapus' 
        });
    } catch (error) {
        console.error('Error deleting attendance:', error);
        showNotification({ 
            type: 'error', 
            title: 'Error', 
            message: error.message 
        });
    }
}

// Backup attendance data
async function backupAttendance(id) {
    try {
        // In a real implementation, you might want to backup individual records
        // For now, let's implement a backup of all attendance data
        const startDate = document.getElementById('start-date').value;
        const endDate = document.getElementById('end-date').value;
        const className = document.getElementById('class-filter').value;
        
        // Create a backup of attendance data using the export endpoint
        const params = new URLSearchParams({ startDate, endDate, className }).toString();
        const url = `${API_BASE_URL}/api/reports/excel?${params}`;
        
        const token = localStorage.getItem('token');
        const response = await fetch(url, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (!response.ok) {
            const data = await response.json();
            throw new Error(data.message || 'Gagal membuat backup data');
        }
        
        const blob = await response.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        a.href = downloadUrl;
        a.download = `backup-absensi-${timestamp}.xlsx`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(downloadUrl);
        
        showNotification({ 
            type: 'success', 
            title: 'Berhasil', 
            message: 'Backup data berhasil dibuat' 
        });
    } catch (error) {
        console.error('Error backing up attendance:', error);
        showNotification({ 
            type: 'error', 
            title: 'Error', 
            message: error.message 
        });
    }
}

// Initialize weekly report section when reports tab is loaded
function initializeWeeklyReportSection() {
    const weeklyStudentSelect = document.getElementById('weekly-student-select');
    
    // Load students for the weekly report dropdown
    loadStudentsForWeeklyReport();
}

async function loadStudentsForWeeklyReport() {
    try {
        const data = await apiRequest('/students');
        const students = data.students;
        const selectElement = document.getElementById('weekly-student-select');
        
        // Clear existing options
        selectElement.innerHTML = '<option value="">Pilih siswa...</option>';
        
        // Add students to dropdown
        students.forEach(student => {
            const option = document.createElement('option');
            option.value = student.id;
            option.textContent = `${student.full_name} (${student.class_name})`;
            selectElement.appendChild(option);
        });
    } catch (error) {
        console.error('Error loading students for weekly report:', error);
    }
}

// Send weekly report manually to a specific student
async function sendWeeklyReportToStudent() {
    const studentId = document.getElementById('weekly-student-select').value;
    const startDate = document.getElementById('weekly-start-date').value;
    const endDate = document.getElementById('weekly-end-date').value;
    
    if (!studentId) {
        showNotification({ 
            type: 'error', 
            title: 'Error', 
            message: 'Pilih siswa terlebih dahulu' 
        });
        return;
    }
    
    try {
        const data = {
            studentId: parseInt(studentId),
            startDate: startDate,
            endDate: endDate
        };
        
        const response = await apiRequest('/reports/weekly/send-to-student', {
            method: 'POST',
            body: JSON.stringify(data)
        });
        
        showNotification({ 
            type: 'success', 
            title: 'Berhasil', 
            message: response.message 
        });
    } catch (error) {
        console.error('Error sending weekly report:', error);
        showNotification({ 
            type: 'error', 
            title: 'Error', 
            message: error.message 
        });
    }
}

// Preview weekly report (just generate and display it)
async function previewWeeklyReport() {
    const studentId = document.getElementById('weekly-student-select').value;
    const startDate = document.getElementById('weekly-start-date').value;
    const endDate = document.getElementById('weekly-end-date').value;
    
    if (!studentId) {
        showNotification({ 
            type: 'error', 
            title: 'Error', 
            message: 'Pilih siswa terlebih dahulu' 
        });
        return;
    }
    
    try {
        const params = new URLSearchParams({ 
            studentId: studentId,
            startDate: startDate,
            endDate: endDate
        }).toString();
        
        const data = await apiRequest(`/reports/weekly?${params}`);
        const report = data.weeklyReport[0];
        
        // Show a simple alert with the summary
        let message = `Rekap Mingguan untuk ${report.student.full_name} (${report.student.class_name}):\n\n`;
        message += `Periode: ${new Date(data.dateRange.start).toLocaleDateString('id-ID')} - ${new Date(data.dateRange.end).toLocaleDateString('id-ID')}\n\n`;
        message += `Hadir: ${report.summary.totalHadir} hari\n`;
        message += `Izin: ${report.summary.totalIzin} hari\n`;
        message += `Sakit: ${report.summary.totalSakit} hari\n`;
        message += `Alpha: ${report.summary.totalAlpha} hari\n`;
        message += `Terlambat: ${report.summary.totalTerlambat} hari\n\n`;
        
        // Add daily records if available
        if (report.records && report.records.length > 0) {
            message += `Detail Kehadiran:\n`;
            report.records.forEach(record => {
                message += `- ${record.date}: ${record.checkIn} - ${record.checkOut} (${record.status})\n`;
            });
        }
        
        alert(message);
    } catch (error) {
        console.error('Error previewing weekly report:', error);
        showNotification({ 
            type: 'error', 
            title: 'Error', 
            message: error.message 
        });
    }
}

// Make functions available globally for inline HTML onclick handlers
window.generateQRCode = generateQRCode;
window.editStudent = editStudent;
window.deleteStudent = deleteStudent;
window.editUser = editUser;
window.deleteUser = deleteUser;
window.downloadAttendanceCards = downloadAttendanceCards;
window.editAttendance = editAttendance;
window.deleteAttendance = deleteAttendance;
window.backupAttendance = backupAttendance;
window.sendWeeklyReportToStudent = sendWeeklyReportToStudent;
window.previewWeeklyReport = previewWeeklyReport;

// ===================================
// IMPORT/EXPORT FUNCTIONS
// ===================================

function showImportModal() {
    // Create and show import modal
    const importModal = document.getElementById('import-modal');
    if (importModal) {
        importModal.style.display = 'block';
        return;
    }
    
    // Create modal HTML dynamically
    const modalHtml = `
        <div id="import-modal" class="modal" style="display:block;">
            <div class="modal-content" style="max-width:500px;">
                <span class="close" onclick="closeImportModal()">&times;</span>
                <h2>Import Data Siswa dari Excel</h2>
                <div class="form-group">
                    <label for="excel-file">Pilih File Excel (.xlsx/.xls)</label>
                    <input type="file" id="excel-file" accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel" required>
                    <small>Format: .xlsx atau .xls. <a href="#" onclick="downloadTemplate(event)">Download template</a></small>
                </div>
                <div id="import-progress" class="progress hidden">
                    <div class="progress-bar"></div>
                </div>
                <button id="import-btn" class="btn btn-primary">Import Data</button>
                <div id="import-result" class="import-result"></div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', modalHtml);
    
    // Add event listeners for the new modal
    document.getElementById('import-btn').addEventListener('click', handleImport);
    document.querySelector('#import-modal .close').addEventListener('click', closeImportModal);
    
    // Close modal when clicking outside
    document.getElementById('import-modal').addEventListener('click', function(e) {
        if (e.target === this) {
            closeImportModal();
        }
    });
}

function closeImportModal() {
    const importModal = document.getElementById('import-modal');
    if (importModal) {
        importModal.remove();
    }
}

async function downloadTemplate(e) {
    e.preventDefault();
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/api/students/template`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (!response.ok) {
            const data = await response.json();
            throw new Error(data.message || 'Gagal mengunduh template');
        }
        
        // For file downloads, we don't need to parse as JSON
        const blob = await response.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = 'template_import_siswa.xlsx';
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(downloadUrl);
        
        showNotification({ 
            type: 'success', 
            title: 'Berhasil', 
            message: 'Template berhasil diunduh' 
        });
    } catch (error) {
        console.error('Error downloading template:', error);
        showNotification({ 
            type: 'error', 
            title: 'Error', 
            message: error.message 
        });
    }
}

async function handleImport() {
    const fileInput = document.getElementById('excel-file');
    const importBtn = document.getElementById('import-btn');
    const resultDiv = document.getElementById('import-result');
    const progressDiv = document.getElementById('import-progress');
    const progressBar = document.querySelector('#import-progress .progress-bar');
    
    if (!fileInput.files[0]) {
        showNotification({ 
            type: 'error', 
            title: 'Error', 
            message: 'Pilih file Excel terlebih dahulu' 
        });
        return;
    }
    
    const file = fileInput.files[0];
    
    // Show progress indicator
    progressDiv.classList.remove('hidden');
    progressBar.style.width = '0%';
    resultDiv.innerHTML = '';
    
    // Create FormData object
    const formData = new FormData();
    formData.append('file', file);
    
    try {
        importBtn.disabled = true;
        importBtn.textContent = 'Mengimport...';
        
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/api/students/import`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
                // Don't set Content-Type header - let browser set it with boundary
            },
            body: formData
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.message || 'Terjadi kesalahan saat import');
        }
        
        // Update progress to 100%
        progressBar.style.width = '100%';
        
        // Display result
        resultDiv.innerHTML = `
            <div class="import-success">
                <h3>Import Berhasil!</h3>
                <p><strong>${data.summary.success}</strong> data berhasil ditambahkan</p>
                <p><strong>${data.summary.errors}</strong> data gagal</p>
                ${data.summary.details.length > 0 ? `
                    <details>
                        <summary>Detail Kesalahan</summary>
                        <ul class="error-list">
                            ${data.summary.details.map(error => `<li>${error}</li>`).join('')}
                        </ul>
                    </details>
                ` : ''}
            </div>
        `;
        
        // Reload student list
        loadStudents();
        
        showNotification({ 
            type: 'success', 
            title: 'Berhasil', 
            message: data.message 
        });
        
    } catch (error) {
        console.error('Import error:', error);
        resultDiv.innerHTML = `
            <div class="import-error">
                <h3>Error Import</h3>
                <p>${error.message}</p>
            </div>
        `;
        
        showNotification({ 
            type: 'error', 
            title: 'Error', 
            message: error.message 
        });
    } finally {
        importBtn.disabled = false;
        importBtn.textContent = 'Import Data';
        setTimeout(() => {
            progressDiv.classList.add('hidden');
        }, 2000);
    }
}

// Download attendance cards PDF
async function downloadAttendanceCards() {
    try {
        showNotification({ 
            type: 'info', 
            title: 'Memproses', 
            message: 'Sedang membuat kartu absensi, mohon tunggu...' 
        });
        
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/api/students/attendance-cards`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Gagal membuat kartu absensi');
        }
        
        // Convert response to blob and trigger download
        const blob = await response.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = 'Kartu_Absensi_Siswa.pdf';
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(downloadUrl);
        
        showNotification({ 
            type: 'success', 
            title: 'Berhasil', 
            message: 'Kartu absensi berhasil diunduh' 
        });
    } catch (error) {
        console.error('Error downloading attendance cards:', error);
        showNotification({ 
            type: 'error', 
            title: 'Error', 
            message: error.message 
        });
    }
}
