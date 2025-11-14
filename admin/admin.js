// Tenant Management System
class TenantManager {
  constructor() {
    this.tenants = this.loadTenants();
    this.users = this.loadUsers();
    this.patients = this.loadPatients();
    this.visits = this.loadVisits(); // EMR/Clinical notes
    this.appointments = this.loadAppointments();
    this.invoices = this.loadInvoices();
    this.currentView = 'dashboard';
    this.editingTenantId = null;
    this.editingUserId = null;
    this.editingPatientId = null;
    this.editingVisitId = null;
    this.editingAppointmentId = null;
    this.editingInvoiceId = null;
    this.currentPatientIdForEmr = null;
    this.currentTenantId = this.getCurrentTenantId(); // For multi-tenant filtering
    this.init();
  }

  init() {
    this.setupNavigation();
    this.setupModals();
    this.setupForms();
    this.setupSearch();
    this.setupUserModals();
    this.setupUserForms();
    this.setupUserSearch();
    this.setupPatientModals();
    this.setupPatientForms();
    this.setupPatientSearch();
    this.setupEmrModals();
    this.setupEmrForms();
    this.setupAppointmentModals();
    this.setupAppointmentForms();
    this.setupAppointmentSearch();
    this.setupInvoiceModals();
    this.setupInvoiceForms();
    this.setupBillingSearch();
    this.updateTenantUserCounts();
    this.renderDashboard();
    this.renderTenants();
    this.renderUsers();
    this.renderPatients();
    this.renderAppointments();
    this.renderBilling();
    this.populateTenantFilters();
  }

  // Get current tenant ID (in production, this would come from auth context)
  getCurrentTenantId() {
    // For now, return first active tenant or null
    const activeTenant = this.tenants.find(t => t.status === 'active');
    return activeTenant ? activeTenant.id : null;
  }

  // Load tenants from localStorage (in production, this would be an API call)
  loadTenants() {
    const stored = localStorage.getItem('hms_tenants');
    return stored ? JSON.parse(stored) : [];
  }

  // Save tenants to localStorage (in production, this would be an API call)
  saveTenants() {
    localStorage.setItem('hms_tenants', JSON.stringify(this.tenants));
    this.updateTenantUserCounts();
    this.renderDashboard();
    this.renderTenants();
  }

  // Load users from localStorage (in production, this would be an API call)
  loadUsers() {
    const stored = localStorage.getItem('hms_users');
    return stored ? JSON.parse(stored) : [];
  }

  // Save users to localStorage (in production, this would be an API call)
  saveUsers() {
    localStorage.setItem('hms_users', JSON.stringify(this.users));
    this.updateTenantUserCounts();
    this.renderDashboard();
    this.renderUsers();
  }

  // Update user counts for tenants
  updateTenantUserCounts() {
    this.tenants.forEach(tenant => {
      tenant.userCount = this.users.filter(u => u.tenantId === tenant.id).length;
    });
    if (this.tenants.length > 0) {
      localStorage.setItem('hms_tenants', JSON.stringify(this.tenants));
    }
  }

  // Navigation
  setupNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        const view = item.dataset.view;
        this.switchView(view);
      });
    });
  }

  switchView(view) {
    // Update navigation
    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.remove('active');
      if (item.dataset.view === view) {
        item.classList.add('active');
      }
    });

    // Hide all views
    document.querySelectorAll('.view-content').forEach(v => {
      v.classList.add('hidden');
    });

    // Show selected view
    const targetView = document.getElementById(`${view}View`);
    if (targetView) {
      targetView.classList.remove('hidden');
    }

    // Update page title
    const titles = {
      dashboard: { title: 'Dashboard', subtitle: 'Overview of your platform' },
      tenants: { title: 'Tenant Management', subtitle: 'Create and manage tenants' },
      users: { title: 'User Management', subtitle: 'Manage platform users' },
      patients: { title: 'Patient Management', subtitle: 'Register and manage patients' },
      appointments: { title: 'Appointments', subtitle: 'Schedule and manage appointments' },
      billing: { title: 'Billing & Payments', subtitle: 'Manage invoices and payments' },
      settings: { title: 'Settings', subtitle: 'Platform configuration' }
    };

    if (titles[view]) {
      document.getElementById('pageTitle').textContent = titles[view].title;
      document.getElementById('pageSubtitle').textContent = titles[view].subtitle;
    }

    this.currentView = view;

    // Render views when switching
    if (view === 'users') {
      this.renderUsers();
      this.populateTenantFilters();
    } else if (view === 'patients') {
      this.renderPatients();
    } else if (view === 'appointments') {
      this.renderAppointments();
    } else if (view === 'billing') {
      this.renderBilling();
    }
  }

  // Modals
  setupModals() {
    // Create/Edit Tenant Modal
    const tenantModal = document.getElementById('tenantModal');
    const createBtn = document.getElementById('createTenantBtn');
    const closeModal = document.getElementById('closeModal');
    const cancelBtn = document.getElementById('cancelBtn');

    createBtn?.addEventListener('click', () => this.openCreateModal());
    closeModal?.addEventListener('click', () => this.closeModal('tenantModal'));
    cancelBtn?.addEventListener('click', () => this.closeModal('tenantModal'));

    // Tenant Details Modal
    const detailsModal = document.getElementById('tenantDetailsModal');
    const closeDetailsModal = document.getElementById('closeDetailsModal');
    closeDetailsModal?.addEventListener('click', () => this.closeModal('tenantDetailsModal'));

    // Delete Confirmation Modal
    const deleteModal = document.getElementById('deleteModal');
    const closeDeleteModal = document.getElementById('closeDeleteModal');
    const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');
    closeDeleteModal?.addEventListener('click', () => this.closeModal('deleteModal'));
    cancelDeleteBtn?.addEventListener('click', () => this.closeModal('deleteModal'));

    // Close modals on outside click
    [tenantModal, detailsModal, deleteModal].forEach(modal => {
      modal?.addEventListener('click', (e) => {
        if (e.target === modal) {
          this.closeModal(modal.id);
        }
      });
    });
  }

  openCreateModal() {
    this.editingTenantId = null;
    document.getElementById('modalTitle').textContent = 'Create New Tenant';
    document.getElementById('submitBtn').textContent = 'Create Tenant';
    document.getElementById('tenantForm').reset();
    
    // Show admin fields
    const adminFields = document.querySelectorAll('[id^="admin"]');
    adminFields.forEach(field => {
      const formGroup = field.closest('.form-group');
      if (formGroup) formGroup.style.display = '';
    });
    const adminSection = document.querySelector('[style*="border-top"]');
    if (adminSection) adminSection.style.display = '';
    
    this.openModal('tenantModal');
  }

  openEditModal(tenantId) {
    const tenant = this.tenants.find(t => t.id === tenantId);
    if (!tenant) return;

    this.editingTenantId = tenantId;
    document.getElementById('modalTitle').textContent = 'Edit Tenant';
    document.getElementById('submitBtn').textContent = 'Update Tenant';

    // Hide admin fields when editing
    const adminFields = document.querySelectorAll('[id^="admin"]');
    adminFields.forEach(field => {
      const formGroup = field.closest('.form-group');
      if (formGroup) formGroup.style.display = 'none';
      field.required = false;
    });
    const adminSection = document.querySelector('[style*="border-top"]');
    if (adminSection) adminSection.style.display = 'none';

    // Populate form
    document.getElementById('tenantName').value = tenant.name;
    document.getElementById('tenantDomain').value = tenant.domain;
    document.getElementById('contactEmail').value = tenant.email;
    document.getElementById('contactPhone').value = tenant.phone || '';
    document.getElementById('tenantStatus').value = tenant.status;
    document.getElementById('planType').value = tenant.plan || 'basic';
    document.getElementById('tenantAddress').value = tenant.address || '';
    document.getElementById('tenantNotes').value = tenant.notes || '';

    this.openModal('tenantModal');
  }

  openDetailsModal(tenantId) {
    const tenant = this.tenants.find(t => t.id === tenantId);
    if (!tenant) return;

    const content = document.getElementById('tenantDetailsContent');
    content.innerHTML = `
      <div class="details-section">
        <h4>Basic Information</h4>
        <div class="details-grid">
          <div class="detail-item">
            <div class="detail-label">Tenant Name</div>
            <div class="detail-value">${this.escapeHtml(tenant.name)}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Domain</div>
            <div class="detail-value">${this.escapeHtml(tenant.domain)}.hmsvoyager.com</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Status</div>
            <div class="detail-value">
              <span class="status-badge status-${tenant.status}">${tenant.status}</span>
            </div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Plan Type</div>
            <div class="detail-value">${this.escapeHtml(tenant.plan || 'Basic')}</div>
          </div>
        </div>
      </div>

      <div class="details-section">
        <h4>Contact Information</h4>
        <div class="details-grid">
          <div class="detail-item">
            <div class="detail-label">Email</div>
            <div class="detail-value">${this.escapeHtml(tenant.email)}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Phone</div>
            <div class="detail-value">${this.escapeHtml(tenant.phone || 'N/A')}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Address</div>
            <div class="detail-value">${this.escapeHtml(tenant.address || 'N/A')}</div>
          </div>
        </div>
      </div>

      <div class="details-section">
        <h4>Metadata</h4>
        <div class="details-grid">
          <div class="detail-item">
            <div class="detail-label">Created</div>
            <div class="detail-value">${this.formatDate(tenant.createdAt)}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Last Updated</div>
            <div class="detail-value">${this.formatDate(tenant.updatedAt)}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">User Count</div>
            <div class="detail-value">${tenant.userCount || 0}</div>
          </div>
        </div>
      </div>

      ${tenant.notes ? `
      <div class="details-section">
        <h4>Notes</h4>
        <div class="detail-item">
          <div class="detail-value">${this.escapeHtml(tenant.notes)}</div>
        </div>
      </div>
      ` : ''}

      <div class="modal-actions">
        <button class="btn btn-secondary" onclick="tenantManager.closeModal('tenantDetailsModal')">Close</button>
        <button class="btn btn-primary" onclick="tenantManager.openEditModal('${tenant.id}'); tenantManager.closeModal('tenantDetailsModal');">Edit Tenant</button>
      </div>
    `;

    this.openModal('tenantDetailsModal');
  }

  openDeleteModal(tenantId) {
    const tenant = this.tenants.find(t => t.id === tenantId);
    if (!tenant) return;

    document.getElementById('deleteTenantName').textContent = tenant.name;
    document.getElementById('confirmDeleteBtn').onclick = () => this.deleteTenant(tenantId);
    this.openModal('deleteModal');
  }

  openModal(modalId) {
    document.getElementById(modalId).classList.add('active');
  }

  closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
  }

  // Forms
  setupForms() {
    const form = document.getElementById('tenantForm');
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleFormSubmit();
    });

    // Domain validation
    const domainInput = document.getElementById('tenantDomain');
    domainInput?.addEventListener('input', (e) => {
      e.target.value = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '');
    });

    // Username validation
    const usernameInput = document.getElementById('adminUsername');
    usernameInput?.addEventListener('input', (e) => {
      e.target.value = e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '');
    });
  }

  handleFormSubmit() {
    const form = document.getElementById('tenantForm');
    const formData = new FormData(form);

    // Validate
    if (!this.validateForm()) {
      return;
    }

    const tenantData = {
      name: formData.get('name'),
      domain: formData.get('domain'),
      email: formData.get('email'),
      phone: formData.get('phone') || '',
      status: formData.get('status'),
      plan: formData.get('plan'),
      address: formData.get('address') || '',
      notes: formData.get('notes') || ''
    };

    // Check for duplicate domain
    const existingTenant = this.tenants.find(t => 
      t.domain === tenantData.domain && t.id !== this.editingTenantId
    );

    if (existingTenant) {
      this.showFieldError('tenantDomain', 'This domain is already taken');
      return;
    }

    if (this.editingTenantId) {
      // Update existing tenant
      const index = this.tenants.findIndex(t => t.id === this.editingTenantId);
      if (index !== -1) {
        this.tenants[index] = {
          ...this.tenants[index],
          ...tenantData,
          updatedAt: new Date().toISOString()
        };
      }
    } else {
      // Create new tenant
      const newTenant = {
        id: this.generateId(),
        ...tenantData,
        userCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      this.tenants.push(newTenant);

      // Create admin user for the new tenant
      const adminFirstName = formData.get('adminFirstName').trim();
      const adminLastName = formData.get('adminLastName').trim();
      const adminUsername = formData.get('adminUsername').trim().toLowerCase();
      const adminPassword = formData.get('adminPassword');

      // Check for duplicate username
      const existingUser = this.users.find(u => 
        (u.username && u.username.toLowerCase() === adminUsername) || 
        u.email.toLowerCase() === tenantData.email.toLowerCase()
      );

      if (existingUser) {
        this.showFieldError('adminUsername', 'Username or email already exists');
        this.tenants.pop(); // Remove the tenant we just added
        return;
      }

      // Create admin user
      const adminUser = {
        id: this.generateId(),
        firstName: adminFirstName,
        lastName: adminLastName,
        username: adminUsername,
        email: tenantData.email,
        phone: tenantData.phone || '',
        password: adminPassword, // In production, hash this
        role: 'admin',
        tenantId: newTenant.id,
        status: 'active',
        department: '',
        notes: 'Initial admin user created with tenant',
        lastLogin: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      this.users.push(adminUser);
      this.saveUsers();

      // Update tenant user count
      newTenant.userCount = 1;
    }

    this.saveTenants();
    this.renderDashboard();
    this.renderTenants();
    this.closeModal('tenantModal');
    this.showNotification(
      this.editingTenantId ? 'Tenant updated successfully' : 'Tenant and admin user created successfully',
      'success'
    );
  }

  validateForm() {
    let isValid = true;
    const form = document.getElementById('tenantForm');

    // Clear previous errors
    form.querySelectorAll('.form-group').forEach(group => {
      group.classList.remove('error');
    });

    // Validate name
    const name = document.getElementById('tenantName').value.trim();
    if (!name) {
      this.showFieldError('tenantName', 'Tenant name is required');
      isValid = false;
    }

    // Validate domain
    const domain = document.getElementById('tenantDomain').value.trim();
    if (!domain) {
      this.showFieldError('tenantDomain', 'Domain is required');
      isValid = false;
    } else if (!/^[a-z0-9-]+$/.test(domain)) {
      this.showFieldError('tenantDomain', 'Domain can only contain lowercase letters, numbers, and hyphens');
      isValid = false;
    }

    // Validate email
    const email = document.getElementById('contactEmail').value.trim();
    if (!email) {
      this.showFieldError('contactEmail', 'Email is required');
      isValid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.showFieldError('contactEmail', 'Please enter a valid email address');
      isValid = false;
    }

    // Validate admin fields only when creating (not editing)
    if (!this.editingTenantId) {
      // Validate admin first name
      const adminFirstName = document.getElementById('adminFirstName').value.trim();
      if (!adminFirstName) {
        this.showFieldError('adminFirstName', 'Admin first name is required');
        isValid = false;
      }

      // Validate admin last name
      const adminLastName = document.getElementById('adminLastName').value.trim();
      if (!adminLastName) {
        this.showFieldError('adminLastName', 'Admin last name is required');
        isValid = false;
      }

      // Validate admin username
      const adminUsername = document.getElementById('adminUsername').value.trim().toLowerCase();
      if (!adminUsername) {
        this.showFieldError('adminUsername', 'Admin username is required');
        isValid = false;
      } else if (!/^[a-z0-9_]+$/.test(adminUsername)) {
        this.showFieldError('adminUsername', 'Username can only contain lowercase letters, numbers, and underscores');
        isValid = false;
      } else if (adminUsername.length < 3) {
        this.showFieldError('adminUsername', 'Username must be at least 3 characters');
        isValid = false;
      }

      // Validate admin password
      const adminPassword = document.getElementById('adminPassword').value;
      if (!adminPassword) {
        this.showFieldError('adminPassword', 'Admin password is required');
        isValid = false;
      } else if (adminPassword.length < 8) {
        this.showFieldError('adminPassword', 'Password must be at least 8 characters');
        isValid = false;
      }

      // Validate password confirmation
      const adminPasswordConfirm = document.getElementById('adminPasswordConfirm').value;
      if (!adminPasswordConfirm) {
        this.showFieldError('adminPasswordConfirm', 'Please confirm the password');
        isValid = false;
      } else if (adminPassword !== adminPasswordConfirm) {
        this.showFieldError('adminPasswordConfirm', 'Passwords do not match');
        isValid = false;
      }
    }

    return isValid;
  }

  showFieldError(fieldId, message) {
    const field = document.getElementById(fieldId);
    const formGroup = field.closest('.form-group');
    const errorElement = formGroup.querySelector('.error-message');
    
    formGroup.classList.add('error');
    if (errorElement) {
      errorElement.textContent = message;
    }
  }

  // Search and Filter
  setupSearch() {
    const searchInput = document.getElementById('tenantSearch');
    const statusFilter = document.getElementById('statusFilter');

    searchInput?.addEventListener('input', () => this.renderTenants());
    statusFilter?.addEventListener('change', () => this.renderTenants());
  }

  getFilteredTenants() {
    const searchTerm = document.getElementById('tenantSearch').value.toLowerCase();
    const statusFilter = document.getElementById('statusFilter').value;

    return this.tenants.filter(tenant => {
      const matchesSearch = !searchTerm || 
        tenant.name.toLowerCase().includes(searchTerm) ||
        tenant.domain.toLowerCase().includes(searchTerm) ||
        tenant.email.toLowerCase().includes(searchTerm);

      const matchesStatus = statusFilter === 'all' || tenant.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }

  // Rendering
  renderDashboard() {
    const totalTenants = this.tenants.length;
    const activeTenants = this.tenants.filter(t => t.status === 'active').length;
    const inactiveTenants = this.tenants.filter(t => t.status === 'inactive' || t.status === 'suspended').length;
    const totalUsers = this.users.length;
    const totalPatients = this.patients.length;

    const totalTenantsStripEl = document.getElementById('totalTenantsStrip');
    if (totalTenantsStripEl) {
      totalTenantsStripEl.textContent = totalTenants;
    }
    const activeTenantsEl = document.getElementById('activeTenants');
    if (activeTenantsEl) {
      activeTenantsEl.textContent = activeTenants;
    }
    const inactiveTenantsEl = document.getElementById('inactiveTenants');
    if (inactiveTenantsEl) {
      inactiveTenantsEl.textContent = inactiveTenants;
    }
    const totalUsersEl = document.getElementById('totalUsers');
    if (totalUsersEl) {
      totalUsersEl.textContent = totalUsers;
    }

    // Recent tenants
    const recentTenants = [...this.tenants]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 5);

    const recentList = document.getElementById('recentTenants');
    if (recentTenants.length === 0) {
      recentList.innerHTML = '<p class="empty-state">No tenants yet. Create your first tenant to get started.</p>';
    } else {
      recentList.innerHTML = recentTenants.map(tenant => `
        <div class="activity-item">
          <div class="activity-icon">🏢</div>
          <div class="activity-info">
            <h4>${this.escapeHtml(tenant.name)}</h4>
            <p>Created ${this.formatDate(tenant.createdAt)} • ${tenant.domain}.hmsvoyager.com</p>
          </div>
          <span class="status-badge status-${tenant.status}">${tenant.status}</span>
        </div>
      `).join('');
    }
  }

  renderTenants() {
    const filteredTenants = this.getFilteredTenants();
    const tbody = document.getElementById('tenantsTableBody');

    if (filteredTenants.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" class="empty-state">No tenants found. Create your first tenant to get started.</td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = filteredTenants.map(tenant => `
      <tr>
        <td>
          <div class="tenant-name">${this.escapeHtml(tenant.name)}</div>
          <div class="tenant-domain">${this.escapeHtml(tenant.plan || 'Basic')} Plan</div>
        </td>
        <td>${this.escapeHtml(tenant.domain)}.hmsvoyager.com</td>
        <td>${this.escapeHtml(tenant.email)}</td>
        <td><span class="status-badge status-${tenant.status}">${tenant.status}</span></td>
        <td>${this.formatDate(tenant.createdAt)}</td>
        <td>${tenant.userCount || 0}</td>
        <td>
          <div class="action-buttons">
            <button class="btn btn-sm btn-secondary" onclick="tenantManager.openDetailsModal('${tenant.id}')" title="View Details">
              👁️
            </button>
            <button class="btn btn-sm btn-secondary" onclick="tenantManager.openEditModal('${tenant.id}')" title="Edit">
              ✏️
            </button>
            <button class="btn btn-sm btn-danger" onclick="tenantManager.openDeleteModal('${tenant.id}')" title="Delete">
              🗑️
            </button>
          </div>
        </td>
      </tr>
    `).join('');
  }

  // Actions
  deleteTenant(tenantId) {
    this.tenants = this.tenants.filter(t => t.id !== tenantId);
    this.saveTenants();
    this.closeModal('deleteModal');
    this.showNotification('Tenant deleted successfully', 'success');
  }

  // Utilities
  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  showNotification(message, type = 'info') {
    // Simple notification (can be enhanced with a toast library)
    const notification = document.createElement('div');
    let bgColor = 'var(--primary)';
    if (type === 'success') bgColor = 'var(--success)';
    if (type === 'error') bgColor = 'var(--danger)';
    
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: ${bgColor};
      color: white;
      padding: 16px 24px;
      border-radius: 12px;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
      z-index: 10000;
      animation: slideIn 0.3s ease;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
      notification.style.animation = 'slideOut 0.3s ease';
      setTimeout(() => notification.remove(), 300);
    }, 3000);
  }

  // ========== USER MANAGEMENT ==========

  // User Modals
  setupUserModals() {
    const userModal = document.getElementById('userModal');
    const createUserBtn = document.getElementById('createUserBtn');
    const closeUserModal = document.getElementById('closeUserModal');
    const cancelUserBtn = document.getElementById('cancelUserBtn');

    createUserBtn?.addEventListener('click', () => this.openCreateUserModal());
    closeUserModal?.addEventListener('click', () => this.closeModal('userModal'));
    cancelUserBtn?.addEventListener('click', () => this.closeModal('userModal'));

    // User Details Modal
    const userDetailsModal = document.getElementById('userDetailsModal');
    const closeUserDetailsModal = document.getElementById('closeUserDetailsModal');
    closeUserDetailsModal?.addEventListener('click', () => this.closeModal('userDetailsModal'));

    // Delete User Modal
    const deleteUserModal = document.getElementById('deleteUserModal');
    const closeDeleteUserModal = document.getElementById('closeDeleteUserModal');
    const cancelDeleteUserBtn = document.getElementById('cancelDeleteUserBtn');
    closeDeleteUserModal?.addEventListener('click', () => this.closeModal('deleteUserModal'));
    cancelDeleteUserBtn?.addEventListener('click', () => this.closeModal('deleteUserModal'));

    // Close modals on outside click
    [userModal, userDetailsModal, deleteUserModal].forEach(modal => {
      modal?.addEventListener('click', (e) => {
        if (e.target === modal) {
          this.closeModal(modal.id);
        }
      });
    });
  }

  openCreateUserModal() {
    this.editingUserId = null;
    document.getElementById('userModalTitle').textContent = 'Create New User';
    document.getElementById('submitUserBtn').textContent = 'Create User';
    document.getElementById('userForm').reset();
    document.getElementById('passwordGroup').style.display = 'block';
    document.getElementById('userPassword').required = true;
    this.populateTenantSelect();
    this.openModal('userModal');
  }

  openEditUserModal(userId) {
    const user = this.users.find(u => u.id === userId);
    if (!user) return;

    this.editingUserId = userId;
    document.getElementById('userModalTitle').textContent = 'Edit User';
    document.getElementById('submitUserBtn').textContent = 'Update User';
    document.getElementById('passwordGroup').style.display = 'block';
    document.getElementById('userPassword').required = false;

    // Populate form
    document.getElementById('userFirstName').value = user.firstName;
    document.getElementById('userLastName').value = user.lastName;
    document.getElementById('userEmail').value = user.email;
    document.getElementById('userPhone').value = user.phone || '';
    document.getElementById('userRole').value = user.role;
    document.getElementById('userStatus').value = user.status;
    document.getElementById('userDepartment').value = user.department || '';
    document.getElementById('userNotes').value = user.notes || '';
    this.populateTenantSelect(user.tenantId);

    this.openModal('userModal');
  }

  openUserDetailsModal(userId) {
    const user = this.users.find(u => u.id === userId);
    if (!user) return;

    const tenant = this.tenants.find(t => t.id === user.tenantId);

    const content = document.getElementById('userDetailsContent');
    content.innerHTML = `
      <div class="details-section">
        <h4>Personal Information</h4>
        <div class="details-grid">
          <div class="detail-item">
            <div class="detail-label">Full Name</div>
            <div class="detail-value">${this.escapeHtml(user.firstName)} ${this.escapeHtml(user.lastName)}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Email</div>
            <div class="detail-value">${this.escapeHtml(user.email)}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Phone</div>
            <div class="detail-value">${this.escapeHtml(user.phone || 'N/A')}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Department</div>
            <div class="detail-value">${this.escapeHtml(user.department || 'N/A')}</div>
          </div>
        </div>
      </div>

      <div class="details-section">
        <h4>Account Information</h4>
        <div class="details-grid">
          <div class="detail-item">
            <div class="detail-label">Role</div>
            <div class="detail-value">
              <span class="status-badge status-active">${this.escapeHtml(user.role)}</span>
            </div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Status</div>
            <div class="detail-value">
              <span class="status-badge status-${user.status}">${user.status}</span>
            </div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Tenant</div>
            <div class="detail-value">${tenant ? this.escapeHtml(tenant.name) : 'N/A'}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Last Login</div>
            <div class="detail-value">${user.lastLogin ? this.formatDate(user.lastLogin) : 'Never'}</div>
          </div>
        </div>
      </div>

      <div class="details-section">
        <h4>Metadata</h4>
        <div class="details-grid">
          <div class="detail-item">
            <div class="detail-label">Created</div>
            <div class="detail-value">${this.formatDate(user.createdAt)}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Last Updated</div>
            <div class="detail-value">${this.formatDate(user.updatedAt)}</div>
          </div>
        </div>
      </div>

      ${user.notes ? `
      <div class="details-section">
        <h4>Notes</h4>
        <div class="detail-item">
          <div class="detail-value">${this.escapeHtml(user.notes)}</div>
        </div>
      </div>
      ` : ''}

      <div class="modal-actions">
        <button class="btn btn-secondary" onclick="tenantManager.closeModal('userDetailsModal')">Close</button>
        <button class="btn btn-primary" onclick="tenantManager.openEditUserModal('${user.id}'); tenantManager.closeModal('userDetailsModal');">Edit User</button>
      </div>
    `;

    this.openModal('userDetailsModal');
  }

  openDeleteUserModal(userId) {
    const user = this.users.find(u => u.id === userId);
    if (!user) return;

    document.getElementById('deleteUserName').textContent = `${user.firstName} ${user.lastName}`;
    document.getElementById('confirmDeleteUserBtn').onclick = () => this.deleteUser(userId);
    this.openModal('deleteUserModal');
  }

  populateTenantSelect(selectedId = null) {
    const select = document.getElementById('userTenant');
    if (!select) return;

    select.innerHTML = '<option value="">Select Tenant</option>';
    this.tenants.forEach(tenant => {
      const option = document.createElement('option');
      option.value = tenant.id;
      option.textContent = tenant.name;
      if (selectedId === tenant.id) {
        option.selected = true;
      }
      select.appendChild(option);
    });
  }

  populateTenantFilters() {
    const filter = document.getElementById('userTenantFilter');
    if (!filter) return;

    filter.innerHTML = '<option value="all">All Tenants</option>';
    this.tenants.forEach(tenant => {
      const option = document.createElement('option');
      option.value = tenant.id;
      option.textContent = tenant.name;
      filter.appendChild(option);
    });
  }

  // User Forms
  setupUserForms() {
    const form = document.getElementById('userForm');
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleUserFormSubmit();
    });
  }

  handleUserFormSubmit() {
    const form = document.getElementById('userForm');
    const formData = new FormData(form);

    // Validate
    if (!this.validateUserForm()) {
      return;
    }

    const userData = {
      firstName: formData.get('firstName'),
      lastName: formData.get('lastName'),
      email: formData.get('email'),
      phone: formData.get('phone') || '',
      role: formData.get('role'),
      tenantId: formData.get('tenantId'),
      status: formData.get('status'),
      department: formData.get('department') || '',
      notes: formData.get('notes') || ''
    };

    // Check for duplicate email
    const existingUser = this.users.find(u => 
      u.email === userData.email && u.id !== this.editingUserId
    );

    if (existingUser) {
      this.showFieldError('userEmail', 'This email is already registered');
      return;
    }

    if (this.editingUserId) {
      // Update existing user
      const index = this.users.findIndex(u => u.id === this.editingUserId);
      if (index !== -1) {
        const password = formData.get('password');
        const updatedUser = {
          ...this.users[index],
          ...userData,
          updatedAt: new Date().toISOString()
        };
        if (password && password.trim()) {
          updatedUser.password = password; // In production, hash this
        }
        this.users[index] = updatedUser;
      }
    } else {
      // Create new user
      const password = formData.get('password');
      if (!password || password.length < 8) {
        this.showFieldError('userPassword', 'Password must be at least 8 characters');
        return;
      }

      const newUser = {
        id: this.generateId(),
        ...userData,
        password: password, // In production, hash this
        lastLogin: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      this.users.push(newUser);
    }

    this.saveUsers();
    this.closeModal('userModal');
    this.showNotification(
      this.editingUserId ? 'User updated successfully' : 'User created successfully',
      'success'
    );
  }

  validateUserForm() {
    let isValid = true;
    const form = document.getElementById('userForm');

    // Clear previous errors
    form.querySelectorAll('.form-group').forEach(group => {
      group.classList.remove('error');
    });

    // Validate first name
    const firstName = document.getElementById('userFirstName').value.trim();
    if (!firstName) {
      this.showFieldError('userFirstName', 'First name is required');
      isValid = false;
    }

    // Validate last name
    const lastName = document.getElementById('userLastName').value.trim();
    if (!lastName) {
      this.showFieldError('userLastName', 'Last name is required');
      isValid = false;
    }

    // Validate email
    const email = document.getElementById('userEmail').value.trim();
    if (!email) {
      this.showFieldError('userEmail', 'Email is required');
      isValid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.showFieldError('userEmail', 'Please enter a valid email address');
      isValid = false;
    }

    // Validate role
    const role = document.getElementById('userRole').value;
    if (!role) {
      this.showFieldError('userRole', 'Role is required');
      isValid = false;
    }

    // Validate tenant
    const tenantId = document.getElementById('userTenant').value;
    if (!tenantId) {
      this.showFieldError('userTenant', 'Tenant is required');
      isValid = false;
    }

    // Validate password for new users
    if (!this.editingUserId) {
      const password = document.getElementById('userPassword').value;
      if (!password || password.length < 8) {
        this.showFieldError('userPassword', 'Password must be at least 8 characters');
        isValid = false;
      }
    }

    return isValid;
  }

  // User Search and Filter
  setupUserSearch() {
    const searchInput = document.getElementById('userSearch');
    const roleFilter = document.getElementById('userRoleFilter');
    const tenantFilter = document.getElementById('userTenantFilter');
    const statusFilter = document.getElementById('userStatusFilter');

    searchInput?.addEventListener('input', () => this.renderUsers());
    roleFilter?.addEventListener('change', () => this.renderUsers());
    tenantFilter?.addEventListener('change', () => this.renderUsers());
    statusFilter?.addEventListener('change', () => this.renderUsers());
  }

  getFilteredUsers() {
    const searchTerm = document.getElementById('userSearch')?.value.toLowerCase() || '';
    const roleFilter = document.getElementById('userRoleFilter')?.value || 'all';
    const tenantFilter = document.getElementById('userTenantFilter')?.value || 'all';
    const statusFilter = document.getElementById('userStatusFilter')?.value || 'all';

    return this.users.filter(user => {
      const matchesSearch = !searchTerm || 
        user.firstName.toLowerCase().includes(searchTerm) ||
        user.lastName.toLowerCase().includes(searchTerm) ||
        user.email.toLowerCase().includes(searchTerm) ||
        user.role.toLowerCase().includes(searchTerm);

      const matchesRole = roleFilter === 'all' || user.role === roleFilter;
      const matchesTenant = tenantFilter === 'all' || user.tenantId === tenantFilter;
      const matchesStatus = statusFilter === 'all' || user.status === statusFilter;

      return matchesSearch && matchesRole && matchesTenant && matchesStatus;
    });
  }

  // Render Users
  renderUsers() {
    const filteredUsers = this.getFilteredUsers();
    const tbody = document.getElementById('usersTableBody');

    if (filteredUsers.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" class="empty-state">No users found. Create your first user to get started.</td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = filteredUsers.map(user => {
      const tenant = this.tenants.find(t => t.id === user.tenantId);
      const fullName = `${user.firstName} ${user.lastName}`;
      const initials = `${user.firstName[0]}${user.lastName[0]}`.toUpperCase();

      return `
        <tr>
          <td>
            <div style="display: flex; align-items: center; gap: 12px;">
              <div style="background: linear-gradient(135deg, var(--primary), var(--secondary)); border-radius: 50%; width: 40px; height: 40px; display: flex; align-items: center; justify-content: center; color: var(--bg); font-weight: 600;">
                ${initials}
              </div>
              <div>
                <div class="tenant-name">${this.escapeHtml(fullName)}</div>
                ${user.department ? `<div class="tenant-domain">${this.escapeHtml(user.department)}</div>` : ''}
              </div>
            </div>
          </td>
          <td>${this.escapeHtml(user.email)}</td>
          <td><span class="status-badge status-active">${this.escapeHtml(user.role)}</span></td>
          <td>${tenant ? this.escapeHtml(tenant.name) : 'N/A'}</td>
          <td><span class="status-badge status-${user.status}">${user.status}</span></td>
          <td>${user.lastLogin ? this.formatDate(user.lastLogin) : 'Never'}</td>
          <td>
            <div class="action-buttons">
              <button class="btn btn-sm btn-secondary" onclick="tenantManager.openUserDetailsModal('${user.id}')" title="View Details">
                👁️
              </button>
              <button class="btn btn-sm btn-secondary" onclick="tenantManager.openEditUserModal('${user.id}')" title="Edit">
                ✏️
              </button>
              <button class="btn btn-sm btn-danger" onclick="tenantManager.openDeleteUserModal('${user.id}')" title="Delete">
                🗑️
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  // Delete User
  deleteUser(userId) {
    this.users = this.users.filter(u => u.id !== userId);
    this.saveUsers();
    this.closeModal('deleteUserModal');
    this.showNotification('User deleted successfully', 'success');
  }

  // ========== PATIENT MANAGEMENT ==========

  // Load patients from localStorage
  loadPatients() {
    const stored = localStorage.getItem('hms_patients');
    return stored ? JSON.parse(stored) : [];
  }

  // Save patients to localStorage
  savePatients() {
    localStorage.setItem('hms_patients', JSON.stringify(this.patients));
    this.renderDashboard();
    this.renderPatients();
  }

  // Generate unique patient ID
  generatePatientId(tenantId) {
    const tenant = this.tenants.find(t => t.id === tenantId);
    const prefix = tenant ? tenant.domain.substring(0, 3).toUpperCase() : 'PAT';
    const year = new Date().getFullYear().toString().substring(2);
    const count = this.patients.filter(p => p.tenantId === tenantId).length + 1;
    return `${prefix}${year}${String(count).padStart(6, '0')}`;
  }

  // Check for duplicate patients
  checkDuplicatePatient(patientData, excludeId = null) {
    return this.patients.find(p => {
      if (excludeId && p.id === excludeId) return false;
      
      // Check by phone (most reliable)
      if (p.phone && patientData.phone && 
          p.phone.replace(/\D/g, '') === patientData.phone.replace(/\D/g, '')) {
        return true;
      }
      
      // Check by name + DOB
      if (p.firstName.toLowerCase() === patientData.firstName.toLowerCase() &&
          p.lastName.toLowerCase() === patientData.lastName.toLowerCase() &&
          p.dateOfBirth === patientData.dateOfBirth) {
        return true;
      }
      
      return false;
    });
  }

  // Patient Modals
  setupPatientModals() {
    const patientModal = document.getElementById('patientModal');
    const createPatientBtn = document.getElementById('createPatientBtn');
    const closePatientModal = document.getElementById('closePatientModal');
    const cancelPatientBtn = document.getElementById('cancelPatientBtn');

    createPatientBtn?.addEventListener('click', () => this.openCreatePatientModal());
    closePatientModal?.addEventListener('click', () => this.closeModal('patientModal'));
    cancelPatientBtn?.addEventListener('click', () => this.closeModal('patientModal'));

    // Patient Details Modal
    const patientDetailsModal = document.getElementById('patientDetailsModal');
    const closePatientDetailsModal = document.getElementById('closePatientDetailsModal');
    closePatientDetailsModal?.addEventListener('click', () => this.closeModal('patientDetailsModal'));

    // Close modals on outside click
    [patientModal, patientDetailsModal].forEach(modal => {
      modal?.addEventListener('click', (e) => {
        if (e.target === modal) {
          this.closeModal(modal.id);
        }
      });
    });
  }

  openCreatePatientModal() {
    if (!this.currentTenantId) {
      this.showNotification('Please select an active tenant first', 'error');
      return;
    }

    this.editingPatientId = null;
    document.getElementById('patientModalTitle').textContent = 'Register New Patient';
    document.getElementById('submitPatientBtn').textContent = 'Register Patient';
    document.getElementById('patientForm').reset();
    this.openModal('patientModal');
  }

  openEditPatientModal(patientId) {
    const patient = this.patients.find(p => p.id === patientId);
    if (!patient) return;

    this.editingPatientId = patientId;
    document.getElementById('patientModalTitle').textContent = 'Edit Patient';
    document.getElementById('submitPatientBtn').textContent = 'Update Patient';

    // Populate form
    document.getElementById('patientFirstName').value = patient.firstName;
    document.getElementById('patientLastName').value = patient.lastName;
    document.getElementById('patientDateOfBirth').value = patient.dateOfBirth;
    document.getElementById('patientGender').value = patient.gender;
    document.getElementById('patientPhone').value = patient.phone || '';
    document.getElementById('patientEmail').value = patient.email || '';
    document.getElementById('patientAddress').value = patient.address || '';
    document.getElementById('patientBloodGroup').value = patient.bloodGroup || '';
    document.getElementById('patientStatus').value = patient.status;
    document.getElementById('patientEmergencyContact').value = patient.emergencyContact || '';
    document.getElementById('patientAllergies').value = patient.allergies || '';
    document.getElementById('patientMedicalHistory').value = patient.medicalHistory || '';
    document.getElementById('patientNotes').value = patient.notes || '';

    this.openModal('patientModal');
  }

  openPatientDetailsModal(patientId) {
    const patient = this.patients.find(p => p.id === patientId);
    if (!patient) return;

    const age = this.calculateAge(patient.dateOfBirth);

    const content = document.getElementById('patientDetailsContent');
    content.innerHTML = `
      <div class="details-section">
        <h4>Patient Information</h4>
        <div class="details-grid">
          <div class="detail-item">
            <div class="detail-label">Patient ID</div>
            <div class="detail-value">${this.escapeHtml(patient.patientId)}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Full Name</div>
            <div class="detail-value">${this.escapeHtml(patient.firstName)} ${this.escapeHtml(patient.lastName)}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Date of Birth</div>
            <div class="detail-value">${this.formatDate(patient.dateOfBirth)} (Age: ${age})</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Gender</div>
            <div class="detail-value">${this.escapeHtml(patient.gender)}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Blood Group</div>
            <div class="detail-value">${this.escapeHtml(patient.bloodGroup || 'N/A')}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Status</div>
            <div class="detail-value">
              <span class="status-badge status-${patient.status}">${patient.status}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="details-section">
        <h4>Contact Information</h4>
        <div class="details-grid">
          <div class="detail-item">
            <div class="detail-label">Phone</div>
            <div class="detail-value">${this.escapeHtml(patient.phone || 'N/A')}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Email</div>
            <div class="detail-value">${this.escapeHtml(patient.email || 'N/A')}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Address</div>
            <div class="detail-value">${this.escapeHtml(patient.address || 'N/A')}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Emergency Contact</div>
            <div class="detail-value">${this.escapeHtml(patient.emergencyContact || 'N/A')}</div>
          </div>
        </div>
      </div>

      ${patient.allergies ? `
      <div class="details-section">
        <h4>Known Allergies</h4>
        <div class="detail-item">
          <div class="detail-value" style="color: var(--danger);">${this.escapeHtml(patient.allergies)}</div>
        </div>
      </div>
      ` : ''}

      ${patient.medicalHistory ? `
      <div class="details-section">
        <h4>Medical History</h4>
        <div class="detail-item">
          <div class="detail-value">${this.escapeHtml(patient.medicalHistory)}</div>
        </div>
      </div>
      ` : ''}

      <div class="details-section">
        <h4>Metadata</h4>
        <div class="details-grid">
          <div class="detail-item">
            <div class="detail-label">Registered</div>
            <div class="detail-value">${this.formatDate(patient.createdAt)}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Last Updated</div>
            <div class="detail-value">${this.formatDate(patient.updatedAt)}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Last Visit</div>
            <div class="detail-value">${patient.lastVisit ? this.formatDate(patient.lastVisit) : 'Never'}</div>
          </div>
        </div>
      </div>

      ${patient.notes ? `
      <div class="details-section">
        <h4>Notes</h4>
        <div class="detail-item">
          <div class="detail-value">${this.escapeHtml(patient.notes)}</div>
        </div>
      </div>
      ` : ''}

      <div class="details-section">
        <h4>Visit History</h4>
        <div id="patientVisitHistory">
          ${this.renderPatientVisitHistory(patient.id)}
        </div>
      </div>

      <div class="modal-actions">
        <button class="btn btn-secondary" onclick="tenantManager.closeModal('patientDetailsModal')">Close</button>
        <button class="btn btn-primary" onclick="tenantManager.openEmrModal('${patient.id}')">Add Clinical Note</button>
        <button class="btn btn-primary" onclick="tenantManager.openEditPatientModal('${patient.id}'); tenantManager.closeModal('patientDetailsModal');">Edit Patient</button>
      </div>
    `;

    this.openModal('patientDetailsModal');
  }

  calculateAge(dateOfBirth) {
    const today = new Date();
    const birthDate = new Date(dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  }

  renderPatientVisitHistory(patientId) {
    const visits = this.getPatientVisits(patientId);
    if (visits.length === 0) {
      return '<p class="empty-state">No visit history. Add a clinical note to record a visit.</p>';
    }

    return visits.map(visit => `
      <div class="detail-item" style="margin-bottom: 16px;">
        <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 8px;">
          <div>
            <div class="detail-value">${this.formatDate(visit.visitDate)} - ${this.escapeHtml(visit.visitType)}</div>
            <div class="detail-label" style="margin-top: 4px;">${visit.diagnosis ? `Diagnosis: ${this.escapeHtml(visit.diagnosis)}` : ''}</div>
          </div>
        </div>
        <div style="color: var(--muted); font-size: 0.9rem; margin-top: 8px;">
          <strong>Chief Complaint:</strong> ${this.escapeHtml(visit.chiefComplaint)}<br>
          <strong>Notes:</strong> ${this.escapeHtml(visit.clinicalNotes.substring(0, 200))}${visit.clinicalNotes.length > 200 ? '...' : ''}
        </div>
      </div>
    `).join('');
  }

  // Patient Forms
  setupPatientForms() {
    const form = document.getElementById('patientForm');
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handlePatientFormSubmit();
    });
  }

  handlePatientFormSubmit() {
    const form = document.getElementById('patientForm');
    const formData = new FormData(form);

    // Validate
    if (!this.validatePatientForm()) {
      return;
    }

    const patientData = {
      firstName: formData.get('firstName').trim(),
      lastName: formData.get('lastName').trim(),
      dateOfBirth: formData.get('dateOfBirth'),
      gender: formData.get('gender'),
      phone: formData.get('phone').trim(),
      email: formData.get('email').trim() || '',
      address: formData.get('address').trim() || '',
      bloodGroup: formData.get('bloodGroup') || '',
      status: formData.get('status'),
      emergencyContact: formData.get('emergencyContact').trim() || '',
      allergies: formData.get('allergies').trim() || '',
      medicalHistory: formData.get('medicalHistory').trim() || '',
      notes: formData.get('notes').trim() || ''
    };

    // Check for duplicates
    const duplicate = this.checkDuplicatePatient(patientData, this.editingPatientId);
    if (duplicate) {
      this.showNotification('A patient with similar information already exists. Please check for duplicates.', 'error');
      return;
    }

    if (this.editingPatientId) {
      // Update existing patient
      const index = this.patients.findIndex(p => p.id === this.editingPatientId);
      if (index !== -1) {
        this.patients[index] = {
          ...this.patients[index],
          ...patientData,
          updatedAt: new Date().toISOString()
        };
      }
    } else {
      // Create new patient
      const patientId = this.generatePatientId(this.currentTenantId);
      const newPatient = {
        id: this.generateId(),
        patientId: patientId,
        tenantId: this.currentTenantId,
        ...patientData,
        lastVisit: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      this.patients.push(newPatient);
    }

    this.savePatients();
    this.closeModal('patientModal');
    this.showNotification(
      this.editingPatientId ? 'Patient updated successfully' : 'Patient registered successfully',
      'success'
    );
  }

  validatePatientForm() {
    let isValid = true;
    const form = document.getElementById('patientForm');

    // Clear previous errors
    form.querySelectorAll('.form-group').forEach(group => {
      group.classList.remove('error');
    });

    // Validate first name
    const firstName = document.getElementById('patientFirstName').value.trim();
    if (!firstName) {
      this.showFieldError('patientFirstName', 'First name is required');
      isValid = false;
    }

    // Validate last name
    const lastName = document.getElementById('patientLastName').value.trim();
    if (!lastName) {
      this.showFieldError('patientLastName', 'Last name is required');
      isValid = false;
    }

    // Validate date of birth
    const dateOfBirth = document.getElementById('patientDateOfBirth').value;
    if (!dateOfBirth) {
      this.showFieldError('patientDateOfBirth', 'Date of birth is required');
      isValid = false;
    } else {
      const dob = new Date(dateOfBirth);
      const today = new Date();
      if (dob > today) {
        this.showFieldError('patientDateOfBirth', 'Date of birth cannot be in the future');
        isValid = false;
      }
    }

    // Validate gender
    const gender = document.getElementById('patientGender').value;
    if (!gender) {
      this.showFieldError('patientGender', 'Gender is required');
      isValid = false;
    }

    // Validate phone
    const phone = document.getElementById('patientPhone').value.trim();
    if (!phone) {
      this.showFieldError('patientPhone', 'Phone number is required');
      isValid = false;
    }

    return isValid;
  }

  // Patient Search and Filter
  setupPatientSearch() {
    const searchInput = document.getElementById('patientSearch');
    const genderFilter = document.getElementById('patientGenderFilter');
    const statusFilter = document.getElementById('patientStatusFilter');

    searchInput?.addEventListener('input', () => this.renderPatients());
    genderFilter?.addEventListener('change', () => this.renderPatients());
    statusFilter?.addEventListener('change', () => this.renderPatients());
  }

  getFilteredPatients() {
    const searchTerm = document.getElementById('patientSearch')?.value.toLowerCase() || '';
    const genderFilter = document.getElementById('patientGenderFilter')?.value || 'all';
    const statusFilter = document.getElementById('patientStatusFilter')?.value || 'all';

    // Filter by current tenant
    let filtered = this.patients.filter(p => p.tenantId === this.currentTenantId);

    return filtered.filter(patient => {
      const matchesSearch = !searchTerm || 
        patient.patientId.toLowerCase().includes(searchTerm) ||
        patient.firstName.toLowerCase().includes(searchTerm) ||
        patient.lastName.toLowerCase().includes(searchTerm) ||
        `${patient.firstName} ${patient.lastName}`.toLowerCase().includes(searchTerm) ||
        (patient.phone && patient.phone.toLowerCase().includes(searchTerm)) ||
        (patient.email && patient.email.toLowerCase().includes(searchTerm));

      const matchesGender = genderFilter === 'all' || patient.gender === genderFilter;
      const matchesStatus = statusFilter === 'all' || patient.status === statusFilter;

      return matchesSearch && matchesGender && matchesStatus;
    });
  }

  // Render Patients
  renderPatients() {
    const filteredPatients = this.getFilteredPatients();
    const tbody = document.getElementById('patientsTableBody');

    if (filteredPatients.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" class="empty-state">No patients found. Register your first patient to get started.</td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = filteredPatients.map(patient => {
      const fullName = `${patient.firstName} ${patient.lastName}`;
      const age = this.calculateAge(patient.dateOfBirth);

      return `
        <tr>
          <td>
            <div class="tenant-name" style="font-family: monospace; color: var(--primary);">${this.escapeHtml(patient.patientId)}</div>
          </td>
          <td>
            <div class="tenant-name">${this.escapeHtml(fullName)}</div>
            <div class="tenant-domain">Age: ${age} years</div>
          </td>
          <td>${this.escapeHtml(patient.gender)}</td>
          <td>${this.formatDate(patient.dateOfBirth)}</td>
          <td>${this.escapeHtml(patient.phone || 'N/A')}</td>
          <td>${patient.lastVisit ? this.formatDate(patient.lastVisit) : 'Never'}</td>
          <td>
            <div class="action-buttons">
              <button class="btn btn-sm btn-secondary" onclick="tenantManager.openPatientDetailsModal('${patient.id}')" title="View Details">
                👁️
              </button>
              <button class="btn btn-sm btn-secondary" onclick="tenantManager.openEditPatientModal('${patient.id}')" title="Edit">
                ✏️
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  // ========== EMR / CLINICAL NOTES ==========

  loadVisits() {
    const stored = localStorage.getItem('hms_visits');
    return stored ? JSON.parse(stored) : [];
  }

  saveVisits() {
    localStorage.setItem('hms_visits', JSON.stringify(this.visits));
    this.renderPatients();
  }

  setupEmrModals() {
    const emrModal = document.getElementById('emrModal');
    const closeEmrModal = document.getElementById('closeEmrModal');
    const cancelEmrBtn = document.getElementById('cancelEmrBtn');

    closeEmrModal?.addEventListener('click', () => this.closeModal('emrModal'));
    cancelEmrBtn?.addEventListener('click', () => this.closeModal('emrModal'));

    emrModal?.addEventListener('click', (e) => {
      if (e.target === emrModal) this.closeModal('emrModal');
    });
  }

  openEmrModal(patientId) {
    this.currentPatientIdForEmr = patientId;
    this.editingVisitId = null;
    document.getElementById('emrModalTitle').textContent = 'Add Clinical Note';
    document.getElementById('submitEmrBtn').textContent = 'Save Clinical Note';
    document.getElementById('emrForm').reset();
    document.getElementById('visitDate').value = new Date().toISOString().slice(0, 16);
    this.openModal('emrModal');
  }

  setupEmrForms() {
    const form = document.getElementById('emrForm');
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleEmrFormSubmit();
    });
  }

  handleEmrFormSubmit() {
    const form = document.getElementById('emrForm');
    const formData = new FormData(form);

    if (!this.validateEmrForm()) return;

    const visitData = {
      patientId: this.currentPatientIdForEmr,
      tenantId: this.currentTenantId,
      visitDate: formData.get('visitDate'),
      visitType: formData.get('visitType'),
      chiefComplaint: formData.get('chiefComplaint').trim(),
      clinicalNotes: formData.get('clinicalNotes').trim(),
      diagnosis: formData.get('diagnosis').trim() || '',
      prescribedMedications: formData.get('prescribedMedications').trim() || '',
      notes: formData.get('notes').trim() || ''
    };

    if (this.editingVisitId) {
      const index = this.visits.findIndex(v => v.id === this.editingVisitId);
      if (index !== -1) {
        this.visits[index] = { ...this.visits[index], ...visitData, updatedAt: new Date().toISOString() };
      }
    } else {
      const newVisit = {
        id: this.generateId(),
        ...visitData,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      this.visits.push(newVisit);

      // Update patient's last visit
      const patient = this.patients.find(p => p.id === this.currentPatientIdForEmr);
      if (patient) {
        patient.lastVisit = visitData.visitDate;
        this.savePatients();
      }
    }

    this.saveVisits();
    this.closeModal('emrModal');
    this.showNotification('Clinical note saved successfully', 'success');
    
    // Refresh patient details if modal is open
    if (this.currentPatientIdForEmr) {
      this.openPatientDetailsModal(this.currentPatientIdForEmr);
    }
  }

  validateEmrForm() {
    let isValid = true;
    const form = document.getElementById('emrForm');
    form.querySelectorAll('.form-group').forEach(group => group.classList.remove('error'));

    if (!document.getElementById('visitDate').value) {
      this.showFieldError('visitDate', 'Visit date is required');
      isValid = false;
    }
    if (!document.getElementById('visitType').value) {
      this.showFieldError('visitType', 'Visit type is required');
      isValid = false;
    }
    if (!document.getElementById('chiefComplaint').value.trim()) {
      this.showFieldError('chiefComplaint', 'Chief complaint is required');
      isValid = false;
    }
    if (!document.getElementById('clinicalNotes').value.trim()) {
      this.showFieldError('clinicalNotes', 'Clinical notes are required');
      isValid = false;
    }

    return isValid;
  }

  getPatientVisits(patientId) {
    return this.visits.filter(v => v.patientId === patientId).sort((a, b) => 
      new Date(b.visitDate) - new Date(a.visitDate)
    );
  }

  // ========== APPOINTMENTS ==========

  loadAppointments() {
    const stored = localStorage.getItem('hms_appointments');
    return stored ? JSON.parse(stored) : [];
  }

  saveAppointments() {
    localStorage.setItem('hms_appointments', JSON.stringify(this.appointments));
    this.renderAppointments();
    this.renderDashboard();
  }

  setupAppointmentModals() {
    const appointmentModal = document.getElementById('appointmentModal');
    const createAppointmentBtn = document.getElementById('createAppointmentBtn');
    const closeAppointmentModal = document.getElementById('closeAppointmentModal');
    const cancelAppointmentBtn = document.getElementById('cancelAppointmentBtn');

    createAppointmentBtn?.addEventListener('click', () => this.openCreateAppointmentModal());
    closeAppointmentModal?.addEventListener('click', () => this.closeModal('appointmentModal'));
    cancelAppointmentBtn?.addEventListener('click', () => this.closeModal('appointmentModal'));

    appointmentModal?.addEventListener('click', (e) => {
      if (e.target === appointmentModal) this.closeModal('appointmentModal');
    });
  }

  openCreateAppointmentModal() {
    if (!this.currentTenantId) {
      this.showNotification('Please select an active tenant first', 'error');
      return;
    }
    this.editingAppointmentId = null;
    document.getElementById('appointmentModalTitle').textContent = 'Create Appointment';
    document.getElementById('submitAppointmentBtn').textContent = 'Create Appointment';
    document.getElementById('appointmentForm').reset();
    document.getElementById('appointmentDate').value = new Date().toISOString().split('T')[0];
    this.populatePatientSelect('appointmentPatient');
    this.openModal('appointmentModal');
  }

  setupAppointmentForms() {
    const form = document.getElementById('appointmentForm');
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleAppointmentFormSubmit();
    });
  }

  handleAppointmentFormSubmit() {
    const form = document.getElementById('appointmentForm');
    const formData = new FormData(form);

    if (!this.validateAppointmentForm()) return;

    const appointmentData = {
      patientId: formData.get('patientId'),
      tenantId: this.currentTenantId,
      date: formData.get('date'),
      time: formData.get('time'),
      doctor: formData.get('doctor').trim(),
      type: formData.get('type'),
      status: formData.get('status'),
      notes: formData.get('notes').trim() || ''
    };

    if (this.editingAppointmentId) {
      const index = this.appointments.findIndex(a => a.id === this.editingAppointmentId);
      if (index !== -1) {
        this.appointments[index] = { ...this.appointments[index], ...appointmentData, updatedAt: new Date().toISOString() };
      }
    } else {
      const newAppointment = {
        id: this.generateId(),
        ...appointmentData,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      this.appointments.push(newAppointment);
    }

    this.saveAppointments();
    this.closeModal('appointmentModal');
    this.showNotification('Appointment saved successfully', 'success');
  }

  validateAppointmentForm() {
    let isValid = true;
    const form = document.getElementById('appointmentForm');
    form.querySelectorAll('.form-group').forEach(group => group.classList.remove('error'));

    if (!document.getElementById('appointmentPatient').value) {
      this.showFieldError('appointmentPatient', 'Patient is required');
      isValid = false;
    }
    if (!document.getElementById('appointmentDate').value) {
      this.showFieldError('appointmentDate', 'Date is required');
      isValid = false;
    }
    if (!document.getElementById('appointmentTime').value) {
      this.showFieldError('appointmentTime', 'Time is required');
      isValid = false;
    }
    if (!document.getElementById('appointmentDoctor').value.trim()) {
      this.showFieldError('appointmentDoctor', 'Doctor is required');
      isValid = false;
    }
    if (!document.getElementById('appointmentType').value) {
      this.showFieldError('appointmentType', 'Type is required');
      isValid = false;
    }

    return isValid;
  }

  setupAppointmentSearch() {
    const searchInput = document.getElementById('appointmentSearch');
    const statusFilter = document.getElementById('appointmentStatusFilter');
    const dateFilter = document.getElementById('appointmentDateFilter');

    searchInput?.addEventListener('input', () => this.renderAppointments());
    statusFilter?.addEventListener('change', () => this.renderAppointments());
    dateFilter?.addEventListener('change', () => this.renderAppointments());
  }

  getFilteredAppointments() {
    const searchTerm = document.getElementById('appointmentSearch')?.value.toLowerCase() || '';
    const statusFilter = document.getElementById('appointmentStatusFilter')?.value || 'all';
    const dateFilter = document.getElementById('appointmentDateFilter')?.value || '';

    return this.appointments.filter(apt => {
      if (apt.tenantId !== this.currentTenantId) return false;

      const patient = this.patients.find(p => p.id === apt.patientId);
      const patientName = patient ? `${patient.firstName} ${patient.lastName}` : '';

      const matchesSearch = !searchTerm ||
        patientName.toLowerCase().includes(searchTerm) ||
        apt.doctor.toLowerCase().includes(searchTerm) ||
        (patient && patient.patientId.toLowerCase().includes(searchTerm));

      const matchesStatus = statusFilter === 'all' || apt.status === statusFilter;
      const matchesDate = !dateFilter || apt.date === dateFilter;

      return matchesSearch && matchesStatus && matchesDate;
    }).sort((a, b) => {
      const dateA = new Date(`${a.date}T${a.time}`);
      const dateB = new Date(`${b.date}T${b.time}`);
      return dateA - dateB;
    });
  }

  renderAppointments() {
    const filtered = this.getFilteredAppointments();
    const tbody = document.getElementById('appointmentsTableBody');
    const queueList = document.getElementById('queueList');

    // Render queue (in-progress appointments)
    const queueItems = filtered.filter(a => a.status === 'in-progress');
    if (queueItems.length === 0) {
      queueList.innerHTML = '<p class="empty-state">No patients in queue</p>';
    } else {
      queueList.innerHTML = queueItems.map((apt, index) => {
        const patient = this.patients.find(p => p.id === apt.patientId);
        return `
          <div class="queue-item">
            <span class="queue-number">${index + 1}</span>
            <div class="queue-item-info">
              <h4>${patient ? this.escapeHtml(`${patient.firstName} ${patient.lastName}`) : 'Unknown'}</h4>
              <p>${this.escapeHtml(apt.doctor)} • ${apt.time}</p>
            </div>
          </div>
        `;
      }).join('');
    }

    // Render appointments table
    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="empty-state">No appointments found.</td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map(apt => {
      const patient = this.patients.find(p => p.id === apt.patientId);
      return `
        <tr>
          <td>${this.formatDate(apt.date)} ${apt.time}</td>
          <td>${patient ? this.escapeHtml(`${patient.firstName} ${patient.lastName}`) : 'Unknown'}</td>
          <td>${this.escapeHtml(apt.doctor)}</td>
          <td>${this.escapeHtml(apt.type)}</td>
          <td><span class="status-badge status-${apt.status === 'in-progress' ? 'active' : apt.status}">${apt.status}</span></td>
          <td>
            <div class="action-buttons">
              <button class="btn btn-sm btn-secondary" onclick="tenantManager.updateAppointmentStatus('${apt.id}', 'in-progress')" title="Start">▶️</button>
              <button class="btn btn-sm btn-secondary" onclick="tenantManager.updateAppointmentStatus('${apt.id}', 'completed')" title="Complete">✅</button>
              <button class="btn btn-sm btn-danger" onclick="tenantManager.updateAppointmentStatus('${apt.id}', 'cancelled')" title="Cancel">❌</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  updateAppointmentStatus(appointmentId, status) {
    const index = this.appointments.findIndex(a => a.id === appointmentId);
    if (index !== -1) {
      this.appointments[index].status = status;
      this.appointments[index].updatedAt = new Date().toISOString();
      this.saveAppointments();
      this.showNotification('Appointment status updated', 'success');
    }
  }

  // ========== BILLING & INVOICES ==========

  loadInvoices() {
    const stored = localStorage.getItem('hms_invoices');
    return stored ? JSON.parse(stored) : [];
  }

  saveInvoices() {
    localStorage.setItem('hms_invoices', JSON.stringify(this.invoices));
    this.renderBilling();
    this.renderDashboard();
  }

  generateInvoiceNumber() {
    const year = new Date().getFullYear().toString().substring(2);
    const count = this.invoices.filter(i => i.tenantId === this.currentTenantId).length + 1;
    return `INV${year}${String(count).padStart(6, '0')}`;
  }

  setupInvoiceModals() {
    const invoiceModal = document.getElementById('invoiceModal');
    const createInvoiceBtn = document.getElementById('createInvoiceBtn');
    const closeInvoiceModal = document.getElementById('closeInvoiceModal');
    const cancelInvoiceBtn = document.getElementById('cancelInvoiceBtn');

    createInvoiceBtn?.addEventListener('click', () => this.openCreateInvoiceModal());
    closeInvoiceModal?.addEventListener('click', () => this.closeModal('invoiceModal'));
    cancelInvoiceBtn?.addEventListener('click', () => this.closeModal('invoiceModal'));

    invoiceModal?.addEventListener('click', (e) => {
      if (e.target === invoiceModal) this.closeModal('invoiceModal');
    });
  }

  openCreateInvoiceModal() {
    if (!this.currentTenantId) {
      this.showNotification('Please select an active tenant first', 'error');
      return;
    }
    this.editingInvoiceId = null;
    document.getElementById('invoiceModalTitle').textContent = 'Create Invoice';
    document.getElementById('submitInvoiceBtn').textContent = 'Create Invoice';
    document.getElementById('invoiceForm').reset();
    document.getElementById('invoiceDate').value = new Date().toISOString().split('T')[0];
    document.getElementById('invoiceItems').innerHTML = `
      <div class="invoice-item-row">
        <input type="text" placeholder="Service/Item name" class="item-name" required>
        <input type="number" placeholder="Quantity" class="item-quantity" value="1" min="1" required onchange="tenantManager.calculateInvoiceTotal()">
        <input type="number" placeholder="Unit Price (₦)" class="item-price" min="0" step="0.01" required onchange="tenantManager.calculateInvoiceTotal()">
        <span class="item-total">₦0</span>
        <button type="button" class="btn btn-sm btn-danger" onclick="this.closest('.invoice-item-row').remove(); tenantManager.calculateInvoiceTotal();">×</button>
      </div>
    `;
    this.populatePatientSelect('invoicePatient');
    this.calculateInvoiceTotal();
    this.openModal('invoiceModal');
  }

  addInvoiceItem() {
    const itemsContainer = document.getElementById('invoiceItems');
    const newRow = document.createElement('div');
    newRow.className = 'invoice-item-row';
    newRow.innerHTML = `
      <input type="text" placeholder="Service/Item name" class="item-name" required>
      <input type="number" placeholder="Quantity" class="item-quantity" value="1" min="1" required onchange="tenantManager.calculateInvoiceTotal()">
      <input type="number" placeholder="Unit Price (₦)" class="item-price" min="0" step="0.01" required onchange="tenantManager.calculateInvoiceTotal()">
      <span class="item-total">₦0</span>
      <button type="button" class="btn btn-sm btn-danger" onclick="this.closest('.invoice-item-row').remove(); tenantManager.calculateInvoiceTotal();">×</button>
    `;
    itemsContainer.appendChild(newRow);
  }

  calculateInvoiceTotal() {
    const rows = document.querySelectorAll('.invoice-item-row');
    let subtotal = 0;

    rows.forEach(row => {
      const quantity = parseFloat(row.querySelector('.item-quantity').value) || 0;
      const price = parseFloat(row.querySelector('.item-price').value) || 0;
      const total = quantity * price;
      row.querySelector('.item-total').textContent = `₦${total.toFixed(2)}`;
      subtotal += total;
    });

    const discount = parseFloat(document.getElementById('invoiceDiscount').value) || 0;
    const total = subtotal - discount;

    document.getElementById('invoiceSubtotal').value = `₦${subtotal.toFixed(2)}`;
    document.getElementById('invoiceTotal').value = total.toFixed(2);
  }

  setupInvoiceForms() {
    const form = document.getElementById('invoiceForm');
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleInvoiceFormSubmit();
    });
  }

  handleInvoiceFormSubmit() {
    const form = document.getElementById('invoiceForm');
    const items = [];
    const rows = document.querySelectorAll('.invoice-item-row');

    rows.forEach(row => {
      const name = row.querySelector('.item-name').value.trim();
      const quantity = parseFloat(row.querySelector('.item-quantity').value);
      const price = parseFloat(row.querySelector('.item-price').value);
      if (name && quantity && price) {
        items.push({ name, quantity, price, total: quantity * price });
      }
    });

    if (items.length === 0) {
      this.showNotification('Please add at least one invoice item', 'error');
      return;
    }

    const formData = new FormData(form);
    const discount = parseFloat(formData.get('discount')) || 0;
    const subtotal = items.reduce((sum, item) => sum + item.total, 0);
    const total = subtotal - discount;

    const invoiceData = {
      patientId: formData.get('patientId'),
      tenantId: this.currentTenantId,
      invoiceNumber: this.generateInvoiceNumber(),
      date: formData.get('date'),
      dueDate: formData.get('dueDate') || '',
      items: items,
      subtotal: subtotal,
      discount: discount,
      total: total,
      paymentMethod: formData.get('paymentMethod') || '',
      status: formData.get('status'),
      notes: formData.get('notes').trim() || ''
    };

    if (this.editingInvoiceId) {
      const index = this.invoices.findIndex(i => i.id === this.editingInvoiceId);
      if (index !== -1) {
        this.invoices[index] = { ...this.invoices[index], ...invoiceData, updatedAt: new Date().toISOString() };
      }
    } else {
      const newInvoice = {
        id: this.generateId(),
        ...invoiceData,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      this.invoices.push(newInvoice);
    }

    this.saveInvoices();
    this.closeModal('invoiceModal');
    this.showNotification('Invoice created successfully', 'success');
  }

  setupBillingSearch() {
    const searchInput = document.getElementById('billingSearch');
    const statusFilter = document.getElementById('billingStatusFilter');

    searchInput?.addEventListener('input', () => this.renderBilling());
    statusFilter?.addEventListener('change', () => this.renderBilling());
  }

  getFilteredInvoices() {
    const searchTerm = document.getElementById('billingSearch')?.value.toLowerCase() || '';
    const statusFilter = document.getElementById('billingStatusFilter')?.value || 'all';

    return this.invoices.filter(inv => {
      if (inv.tenantId !== this.currentTenantId) return false;

      const patient = this.patients.find(p => p.id === inv.patientId);
      const patientName = patient ? `${patient.firstName} ${patient.lastName}` : '';

      const matchesSearch = !searchTerm ||
        inv.invoiceNumber.toLowerCase().includes(searchTerm) ||
        patientName.toLowerCase().includes(searchTerm);

      const matchesStatus = statusFilter === 'all' || inv.status === statusFilter;

      return matchesSearch && matchesStatus;
    }).sort((a, b) => new Date(b.date) - new Date(a.date));
  }

  renderBilling() {
    const filtered = this.getFilteredInvoices();
    const tbody = document.getElementById('billingTableBody');

    // Calculate statistics
    const totalRevenue = this.invoices.filter(i => i.status === 'paid').reduce((sum, i) => sum + i.total, 0);
    const paidCount = this.invoices.filter(i => i.status === 'paid').length;
    const pendingCount = this.invoices.filter(i => i.status === 'pending').length;
    const overdueCount = this.invoices.filter(i => i.status === 'overdue').length;

    document.getElementById('totalRevenue').textContent = `₦${totalRevenue.toFixed(2)}`;
    document.getElementById('paidInvoices').textContent = paidCount;
    document.getElementById('pendingInvoices').textContent = pendingCount;
    document.getElementById('overdueInvoices').textContent = overdueCount;

    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="empty-state">No invoices found.</td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map(inv => {
      const patient = this.patients.find(p => p.id === inv.patientId);
      return `
        <tr>
          <td><span style="font-family: monospace; color: var(--primary);">${this.escapeHtml(inv.invoiceNumber)}</span></td>
          <td>${patient ? this.escapeHtml(`${patient.firstName} ${patient.lastName}`) : 'Unknown'}</td>
          <td>${this.formatDate(inv.date)}</td>
          <td>₦${inv.total.toFixed(2)}</td>
          <td><span class="status-badge status-${inv.status === 'paid' ? 'active' : inv.status}">${inv.status}</span></td>
          <td>${inv.paymentMethod || 'N/A'}</td>
          <td>
            <div class="action-buttons">
              <button class="btn btn-sm btn-secondary" onclick="tenantManager.viewInvoice('${inv.id}')" title="View">👁️</button>
              <button class="btn btn-sm btn-secondary" onclick="tenantManager.markInvoicePaid('${inv.id}')" title="Mark Paid">💰</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  viewInvoice(invoiceId) {
    const invoice = this.invoices.find(i => i.id === invoiceId);
    if (!invoice) return;

    const patient = this.patients.find(p => p.id === invoice.patientId);
    alert(`Invoice ${invoice.invoiceNumber}\nPatient: ${patient ? `${patient.firstName} ${patient.lastName}` : 'Unknown'}\nTotal: ₦${invoice.total.toFixed(2)}\nStatus: ${invoice.status}`);
  }

  markInvoicePaid(invoiceId) {
    const index = this.invoices.findIndex(i => i.id === invoiceId);
    if (index !== -1) {
      this.invoices[index].status = 'paid';
      this.invoices[index].paymentMethod = this.invoices[index].paymentMethod || 'cash';
      this.invoices[index].updatedAt = new Date().toISOString();
      this.saveInvoices();
      this.showNotification('Invoice marked as paid', 'success');
    }
  }

  populatePatientSelect(selectId) {
    const select = document.getElementById(selectId);
    if (!select) return;

    select.innerHTML = '<option value="">Select Patient</option>';
    this.patients.filter(p => p.tenantId === this.currentTenantId).forEach(patient => {
      const option = document.createElement('option');
      option.value = patient.id;
      option.textContent = `${patient.firstName} ${patient.lastName} (${patient.patientId})`;
      select.appendChild(option);
    });
  }
}

// Initialize the tenant manager when DOM is loaded
let tenantManager;
document.addEventListener('DOMContentLoaded', () => {
  tenantManager = new TenantManager();
});

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
  @keyframes slideIn {
    from {
      transform: translateX(400px);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }
  @keyframes slideOut {
    from {
      transform: translateX(0);
      opacity: 1;
    }
    to {
      transform: translateX(400px);
      opacity: 0;
    }
  }
`;
document.head.appendChild(style);

