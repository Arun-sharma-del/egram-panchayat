// ========================================
// APPLICATION MANAGEMENT FUNCTIONS
// ========================================

window.applyForService = function(serviceId, serviceName) {
    console.log('📝 Opening application form for:', serviceName);
    
    window.currentServiceId = serviceId;
    
    document.getElementById('applicationTitle').textContent = `Apply for ${serviceName}`;
    
    if (currentUser) {
        document.getElementById('applicantName').value = currentUser.user_metadata?.name || '';
    }
    
    document.getElementById('dynamicFields').innerHTML = '';
    
    document.getElementById('applicationModal').style.display = 'block';
};

window.submitApplication = async function(serviceType, formData, files) {
    if (!currentUser) {
        showAlert('Please login to submit application', 'error');
        return;
    }
    
    try {
        console.log('📤 Submitting application for:', serviceType);
        
        const applicationData = {
            user_id: currentUser.id,
            user_email: currentUser.email,
            user_name: currentUser.user_metadata?.name || '',
            service_type: serviceType,
            status: 'pending',
            ...formData
        };
        
        // STEP 1: Upload documents if any
        if (files && files.length > 0) {
            console.log('📎 Uploading', files.length, 'documents...');
            
            const uploadedDocs = [];
            
            for (const file of files) {
                const fileName = `${Date.now()}_${file.name}`;
                const filePath = `${currentUser.id}/${fileName}`;
                
                const { data: uploadData, error: uploadError } = await supabase.storage
                    .from('applications')
                    .upload(filePath, file);
                
                if (uploadError) throw uploadError;
                
                const { data: urlData } = supabase.storage
                    .from('applications')
                    .getPublicUrl(filePath);
                
                uploadedDocs.push({
                    name: file.name,
                    url: urlData.publicUrl
                });
                
                console.log('✅ Uploaded:', file.name);
            }
            
            applicationData.documents = uploadedDocs;
            console.log('✅ All documents uploaded');
        }
        
        // STEP 2: Save application to database
        const { error } = await supabase
            .from('applications')
            .insert(applicationData);
        
        if (error) throw error;
        
        console.log('✅ Application submitted');
        
        closeModal('applicationModal');
        showAlert('Application submitted successfully! You will be notified once processed.', 'success');
        
        loadUserApplications();
        
        document.getElementById('applicationForm').reset();
        
    } catch (error) {
        console.error('❌ Error submitting application:', error);
        showAlert('Error submitting application: ' + error.message, 'error');
    }
};

async function loadUserApplications() {
    if (!currentUser) return;
    
    try {
        console.log('📋 Loading applications for user:', currentUser.id);
        
        const { data, error } = await supabase
            .from('applications')
            .select('*')
            .eq('user_id', currentUser.id)
            .order('submitted_at', { ascending: false });
        
        if (error) throw error;
        
        console.log('✅ Loaded', data.length, 'applications');
        
        displayUserApplications(data || []);
        
    } catch (error) {
        console.error('❌ Error loading applications:', error);
        
        const tbody = document.getElementById('userApplicationsTable');
        tbody.innerHTML = '<tr><td colspan="4" class="empty-state">Error loading applications</td></tr>';
    }
}

function displayUserApplications(applications) {
    const tbody = document.getElementById('userApplicationsTable');
    
    if (applications.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" class="empty-state">
                    No applications found. Start by applying for a service!
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = applications.map(app => `
        <tr>
            <td><strong>${app.service_type}</strong></td>
            <td>${formatDate(app.submitted_at)}</td>
            <td><span class="status ${app.status}">${app.status.toUpperCase()}</span></td>
            <td>
                <button class="btn btn-primary" onclick="viewApplicationDetails('${app.id}')">
                    View Details
                </button>
            </td>
        </tr>
    `).join('');
}

async function loadStaffApplications() {
    try {
        console.log('📊 Loading all applications for staff...');
        
        const { data, error } = await supabase
            .from('applications')
            .select('*')
            .order('submitted_at', { ascending: false });
        
        if (error) throw error;
        
        console.log('✅ Loaded', data.length, 'applications');
        
        displayStaffApplications(data || []);
        
    } catch (error) {
        console.error('❌ Error loading applications:', error);
    }
}

function displayStaffApplications(applications) {
    const tbody = document.getElementById('staffApplicationsTable');
    
    if (applications.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" class="empty-state">No applications to review</td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = applications.map(app => `
        <tr>
            <td><strong>${app.applicant_name || app.user_name}</strong></td>
            <td>${app.service_type}</td>
            <td>${formatDate(app.submitted_at)}</td>
            <td><span class="status ${app.status}">${app.status.toUpperCase()}</span></td>
            <td>
                <button class="btn btn-success" 
                        onclick="updateApplicationStatus('${app.id}', 'approved')"
                        ${app.status === 'approved' ? 'disabled' : ''}>
                    Approve
                </button>
                <button class="btn btn-warning" 
                        onclick="updateApplicationStatus('${app.id}', 'in-review')"
                        ${app.status === 'in-review' ? 'disabled' : ''}>
                    Review
                </button>
                <button class="btn btn-danger" 
                        onclick="updateApplicationStatus('${app.id}', 'rejected')"
                        ${app.status === 'rejected' ? 'disabled' : ''}>
                    Reject
                </button>
                <button class="btn btn-primary" onclick="viewApplicationDetails('${app.id}')">
                    View
                </button>
            </td>
        </tr>
    `).join('');
}

async function loadAllApplications() {
    try {
        console.log('📊 Loading all applications for admin...');
        
        const { data, error } = await supabase
            .from('applications')
            .select('*')
            .order('submitted_at', { ascending: false });
        
        if (error) throw error;
        
        console.log('✅ Loaded', data.length, 'applications');
        
        displayAllApplications(data || []);
        
    } catch (error) {
        console.error('❌ Error loading applications:', error);
    }
}

function displayAllApplications(applications) {
    const tbody = document.getElementById('adminApplicationsTable');
    
    if (applications.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="empty-state">No applications submitted yet</td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = applications.map(app => `
        <tr>
            <td><strong>${app.applicant_name || app.user_name}</strong></td>
            <td>${app.service_type}</td>
            <td>${app.user_email}</td>
            <td>${formatDate(app.submitted_at)}</td>
            <td><span class="status ${app.status}">${app.status.toUpperCase()}</span></td>
            <td>
                <button class="btn btn-primary" onclick="viewApplicationDetails('${app.id}')">
                    View
                </button>
                <button class="btn btn-success" onclick="updateApplicationStatus('${app.id}', 'approved')">
                    Approve
                </button>
                <button class="btn btn-danger" onclick="updateApplicationStatus('${app.id}', 'rejected')">
                    Reject
                </button>
            </td>
        </tr>
    `).join('');
}

window.updateApplicationStatus = async function(applicationId, newStatus) {
    try {
        console.log('🔄 Updating application', applicationId, 'to', newStatus);
        
        const { error } = await supabase
            .from('applications')
            .update({
                status: newStatus,
                updated_at: new Date().toISOString(),
                updated_by: currentUser.id,
                updated_by_email: currentUser.email
            })
            .eq('id', applicationId);
        
        if (error) throw error;
        
        console.log('✅ Application status updated');
        showAlert(`Application ${newStatus} successfully!`, 'success');
        
        if (currentUserRole === 'staff') {
            loadStaffApplications();
        } else if (currentUserRole === 'officer') {
            loadAllApplications();
        }
        
    } catch (error) {
        console.error('❌ Error updating application:', error);
        showAlert('Error updating application: ' + error.message, 'error');
    }
};

window.viewApplicationDetails = async function(applicationId) {
    try {
        console.log('👁️ Loading application details:', applicationId);
        
        const { data, error } = await supabase
            .from('applications')
            .select('*')
            .eq('id', applicationId)
            .single();
        
        if (error) throw error;
        
        if (data) {
            let detailsHTML = `
                <div style="background: white; padding: 1.5rem; border-radius: 10px;">
                    <h3 style="color: #2c3e50; margin-bottom: 1rem;">Application Information</h3>
                    
                    <div style="margin-bottom: 1rem;">
                        <strong>Service Type:</strong> ${data.service_type}
                    </div>
                    
                    <div style="margin-bottom: 1rem;">
                        <strong>Applicant Name:</strong> ${data.applicant_name || data.user_name}
                    </div>
                    
                    <div style="margin-bottom: 1rem;">
                        <strong>Email:</strong> ${data.user_email}
                    </div>
                    
                    <div style="margin-bottom: 1rem;">
                        <strong>Phone:</strong> ${data.applicant_phone || 'N/A'}
                    </div>
                    
                    <div style="margin-bottom: 1rem;">
                        <strong>Address:</strong> ${data.applicant_address || 'N/A'}
                    </div>
                    
                    <div style="margin-bottom: 1rem;">
                        <strong>Status:</strong> 
                        <span class="status ${data.status}">${data.status.toUpperCase()}</span>
                    </div>
                    
                    <div style="margin-bottom: 1rem;">
                        <strong>Submitted:</strong> ${formatDate(data.submitted_at)}
                    </div>
            `;
            
            if (data.documents && data.documents.length > 0) {
                detailsHTML += `
                    <div style="margin-top: 1.5rem; padding-top: 1rem; border-top: 2px solid #e1e8ed;">
                        <strong>Uploaded Documents:</strong>
                        <ul style="margin-top: 0.5rem; list-style: none; padding: 0;">
                `;
                
                data.documents.forEach((doc, index) => {
                    detailsHTML += `
                        <li style="margin-bottom: 0.5rem;">
                            <a href="${doc.url}" target="_blank" 
                               style="color: #3498db; text-decoration: none;">
                                📎 ${doc.name || `Document ${index + 1}`}
                            </a>
                        </li>
                    `;
                });
                
                detailsHTML += `
                        </ul>
                    </div>
                `;
            }
            
            detailsHTML += `</div>`;
            
            const modal = document.createElement('div');
            modal.className = 'modal';
            modal.style.display = 'block';
            modal.innerHTML = `
                <div class="modal-content">
                    <div class="modal-header">
                        <h2>Application Details</h2>
                        <span class="close" onclick="this.parentElement.parentElement.parentElement.remove()">&times;</span>
                    </div>
                    ${detailsHTML}
                </div>
            `;
            
            document.body.appendChild(modal);
            
            modal.addEventListener('click', function(e) {
                if (e.target === modal) {
                    document.body.removeChild(modal);
                }
            });
            
            console.log('✅ Application details displayed');
        }
        
    } catch (error) {
        console.error('❌ Error loading application details:', error);
        showAlert('Error loading details: ' + error.message, 'error');
    }
};

function formatDate(timestamp) {
    if (!timestamp) return 'Recently';
    
    const date = new Date(timestamp);
    
    return date.toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

window.loadUserApplications = loadUserApplications;
window.loadStaffApplications = loadStaffApplications;
window.loadAllApplications = loadAllApplications;
window.formatDate = formatDate;

// ========================================
// UI CONTROL FUNCTIONS
// ========================================

window.showSection = function(sectionId) {
    console.log('🔄 Switching to section:', sectionId);
    
    document.querySelectorAll('.dashboard-section').forEach(section => {
        section.classList.remove('active');
    });
    
    const section = document.getElementById(sectionId);
    if (section) {
        section.classList.add('active');
        
        switch(sectionId) {
            case 'search-services':
                loadAvailableServices();
                break;
            case 'my-applications':
                loadUserApplications();
                break;
            case 'my-profile':
                loadUserProfile();
                break;
            case 'staff-services':
                loadStaffServices();
                break;
            case 'staff-applications':
                loadStaffApplications();
                break;
            case 'admin-services':
                loadAdminServices();
                break;
            case 'admin-applications':
                loadAllApplications();
                break;
        }
    }
};

window.showLogin = function() {
    document.getElementById('loginModal').style.display = 'block';
};

window.showRegister = function() {
    document.getElementById('registerModal').style.display = 'block';
};

window.showCreateServiceModal = function() {
    console.log('📝 Opening create service modal');
    
    document.getElementById('serviceForm').reset();
    document.getElementById('serviceId').value = '';
    document.getElementById('serviceModalTitle').textContent = 'Create New Service';
    
    document.getElementById('serviceModal').style.display = 'block';
};

window.closeModal = function(modalId) {
    document.getElementById(modalId).style.display = 'none';
    
    if (modalId === 'serviceModal') {
        document.getElementById('serviceForm').reset();
        document.getElementById('serviceId').value = '';
        document.getElementById('serviceModalTitle').textContent = 'Create New Service';
    } else if (modalId === 'applicationModal') {
        document.getElementById('applicationForm').reset();
    } else if (modalId === 'loginModal') {
        document.getElementById('loginForm').reset();
    } else if (modalId === 'registerModal') {
        document.getElementById('registerForm').reset();
    }
};

// ========================================
// FORM SUBMISSION HANDLERS
// ========================================

document.getElementById('loginForm').addEventListener('submit', function(e) {
    e.preventDefault();
    
    console.log('🔐 Login form submitted');
    
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    const role = document.getElementById('loginRole').value;
    
    if (!role) {
        showAlert('Please select your role', 'error');
        return;
    }
    
    loginUser(email, password, role);
});

document.getElementById('registerForm').addEventListener('submit', function(e) {
    e.preventDefault();
    
    console.log('📝 Register form submitted');
    
    const name = document.getElementById('registerName').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    const phone = document.getElementById('registerPhone').value;
    const address = document.getElementById('registerAddress').value;
    
    if (password.length < 6) {
        showAlert('Password must be at least 6 characters', 'error');
        return;
    }
    
    registerUser(name, email, password, phone, address);
});

document.getElementById('applicationForm').addEventListener('submit', function(e) {
    e.preventDefault();
    
    console.log('📤 Application form submitted');
    
    const formData = {
        applicant_name: document.getElementById('applicantName').value,
        applicant_phone: document.getElementById('applicantPhone').value,
        applicant_address: document.getElementById('applicantAddress').value,
    };
    
    const dynamicFields = document.getElementById('dynamicFields');
    const inputs = dynamicFields.querySelectorAll('input, select, textarea');
    inputs.forEach(input => {
        formData[input.id] = input.value;
    });
    
    const files = document.getElementById('documents').files;
    
    if (files.length > 0) {
        for (let file of files) {
            if (file.size > 10 * 1024 * 1024) {
                showAlert('Each file must be less than 10MB', 'error');
                return;
            }
        }
        
        if (files.length > 5) {
            showAlert('Maximum 5 files allowed', 'error');
            return;
        }
    }
    
    const serviceName = document.getElementById('applicationTitle').textContent.replace('Apply for ', '');
    
    submitApplication(serviceName, formData, files);
});

document.getElementById('serviceForm').addEventListener('submit', function(e) {
    e.preventDefault();
    
    console.log('💾 Service form submitted');
    
    const serviceData = {
        name: document.getElementById('serviceName').value,
        category: document.getElementById('serviceCategory').value,
        description: document.getElementById('serviceDescription').value,
        fee: parseFloat(document.getElementById('serviceFee').value),
        processing_time: parseInt(document.getElementById('serviceProcessingTime').value),
        requirements: document.getElementById('serviceRequirements').value
    };
    
    const serviceId = document.getElementById('serviceId').value;
    
    if (serviceId) {
        updateService(serviceId, serviceData);
    } else {
        createService(serviceData);
    }
});

document.getElementById('profileForm').addEventListener('submit', function(e) {
    e.preventDefault();
    
    console.log('✏️ Profile form submitted');
    
    const name = document.getElementById('profileNameInput').value;
    const phone = document.getElementById('profilePhoneInput').value;
    const address = document.getElementById('profileAddressInput').value;
    
    updateProfile(name, phone, address);
});

// ========================================
// EVENT LISTENERS
// ========================================

window.addEventListener('click', function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.style.display = 'none';
    }
});

document.getElementById('serviceSearchInput').addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        searchServices();
    }
});

document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Digital E Gram Panchayat System Loaded');
    console.log('📦 All modules initialized');
    console.log('👥 Roles: User, Staff, Officer/Admin');
});

console.log('✅ All JavaScript loaded successfully!');
console.log('🎉 Ready to use!');