import { useEffect, useState } from 'react';
import {
  ShieldCheck,
  LayoutDashboard,
  Users,
  FileText,
  DollarSign,
  FileBadge,
  LogOut,
} from 'lucide-react';
import apiClient from './api/client';
import { useAuth } from './context/AuthContext';

function AuthScreen() {
  const { login, registerAgency } = useAuth();
  const [mode, setMode] = useState('login');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    agencyName: '',
    slug: '',
    adminName: '',
    email: 'alex@summitridge.example',
    password: 'StrongPassword123!',
  });

  function updateField(e) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await login({ email: form.email, password: form.password });
      } else {
        await registerAgency(form);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <ShieldCheck size={26} color="#11a863" />
          <h1 className="brand-title">RenewGuardPolicy</h1>
        </div>
        <p className="muted-text">Multi-Tenant B2B Insurance Agency Operations</p>

        <div className="tab-row">
          <button
            type="button"
            className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
            onClick={() => setMode('login')}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`tab-btn ${mode === 'register' ? 'active' : ''}`}
            onClick={() => setMode('register')}
          >
            Register Agency
          </button>
        </div>

        {error && <div className="error-box">{error}</div>}

        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <>
              <div className="form-group">
                <label>Agency Name</label>
                <input
                  className="input"
                  name="agencyName"
                  placeholder="Summit Ridge Insurance"
                  value={form.agencyName}
                  onChange={updateField}
                  required
                />
              </div>
              <div className="form-group">
                <label>Tenant Slug</label>
                <input
                  className="input"
                  name="slug"
                  placeholder="summit-ridge"
                  value={form.slug}
                  onChange={updateField}
                  required
                />
              </div>
              <div className="form-group">
                <label>Admin Full Name</label>
                <input
                  className="input"
                  name="adminName"
                  placeholder="Alex Mercer"
                  value={form.adminName}
                  onChange={updateField}
                  required
                />
              </div>
            </>
          )}

          <div className="form-group">
            <label>Work Email</label>
            <input
              className="input"
              type="email"
              name="email"
              value={form.email}
              onChange={updateField}
              required
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              className="input"
              type="password"
              name="password"
              value={form.password}
              onChange={updateField}
              required
            />
          </div>

          <button className="btn" style={{ width: '100%' }} disabled={loading}>
            {loading
              ? 'Please wait...'
              : mode === 'login'
              ? 'Access Agency Workspace'
              : 'Create Tenant Workspace'}
          </button>
        </form>
      </div>
    </div>
  );
}

function DashboardWorkspace() {
  const { user, agency, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [kpis, setKpis] = useState(null);
  const [leads, setLeads] = useState([]);
  const [policies, setPolicies] = useState([]);
  const [commissions, setCommissions] = useState([]);
  const [cois, setCois] = useState([]);
  const [error, setError] = useState('');

  const [newLead, setNewLead] = useState({
    fullName: '',
    companyName: '',
    lineOfBusiness: 'general_liability',
    estimatedPremium: '',
  });

  const [newPolicy, setNewPolicy] = useState({
    policyNumber: '',
    carrierName: '',
    insuredName: '',
    lineOfBusiness: 'commercial_auto',
    effectiveDate: '',
    expirationDate: '',
    premiumAmount: '',
  });

  const [newCoi, setNewCoi] = useState({
    policyId: '',
    holderName: '',
    holderAddress: '',
    additionalInsured: false,
    waiverOfSubrogation: false,
  });

  async function loadAllData() {
    try {
      setError('');
      const [dashRes, leadsRes, polRes, commRes, coiRes] = await Promise.all([
        apiClient.get('/agency/dashboard'),
        apiClient.get('/leads'),
        apiClient.get('/policies'),
        apiClient.get('/commissions'),
        apiClient.get('/cois'),
      ]);
      setKpis(dashRes.data.data.kpis);
      setLeads(leadsRes.data.data);
      setPolicies(polRes.data.data);
      setCommissions(commRes.data.data);
      setCois(coiRes.data.data);

      if (polRes.data.data.length > 0) {
        setNewCoi((prev) => ({
          ...prev,
          policyId: prev.policyId || polRes.data.data[0]._id,
        }));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load agency workspace data');
    }
  }

  useEffect(() => {
    loadAllData();
  }, []);

  async function handleCreateLead(e) {
    e.preventDefault();
    try {
      setError('');
      await apiClient.post('/leads', {
        ...newLead,
        estimatedPremium: Number(newLead.estimatedPremium || 0),
      });
      setNewLead({
        fullName: '',
        companyName: '',
        lineOfBusiness: 'general_liability',
        estimatedPremium: '',
      });
      loadAllData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create lead');
    }
  }

  async function handleLeadStatusChange(leadId, status) {
    try {
      setError('');
      await apiClient.patch(`/leads/${leadId}`, { status });
      loadAllData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update lead status');
    }
  }

  async function handleCreatePolicy(e) {
    e.preventDefault();
    try {
      setError('');
      await apiClient.post('/policies', {
        ...newPolicy,
        premiumAmount: Number(newPolicy.premiumAmount || 0),
      });
      setNewPolicy({
        policyNumber: '',
        carrierName: '',
        insuredName: '',
        lineOfBusiness: 'commercial_auto',
        effectiveDate: '',
        expirationDate: '',
        premiumAmount: '',
      });
      loadAllData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create policy');
    }
  }

  async function handleCreateCoi(e) {
    e.preventDefault();
    try {
      setError('');
      await apiClient.post('/cois', newCoi);
      setNewCoi((prev) => ({
        policyId: prev.policyId,
        holderName: '',
        holderAddress: '',
        additionalInsured: false,
        waiverOfSubrogation: false,
      }));
      loadAllData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create COI request');
    }
  }

  async function handleCoiStatusChange(coiId, status) {
    try {
      setError('');
      await apiClient.patch(`/cois/${coiId}`, { status });
      loadAllData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update COI status');
    }
  }

  const navItems = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'leads', label: `Leads (${leads.length})`, icon: Users },
    { id: 'policies', label: `Policies (${policies.length})`, icon: FileText },
    { id: 'commissions', label: `Commissions (${commissions.length})`, icon: DollarSign },
    { id: 'cois', label: `COI Requests (${cois.length})`, icon: FileBadge },
  ];

  return (
    <div className="shell">
      <aside className="sidebar">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0 0.5rem' }}>
            <ShieldCheck size={22} color="#11a863" />
            <strong>RenewGuardPolicy</strong>
          </div>
          <p className="muted-text" style={{ padding: '0.35rem 0.5rem 0', fontSize: '0.8rem' }}>
            {agency?.name || 'Agency Tenant'}
          </p>

          <nav className="nav-list">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                  onClick={() => setActiveTab(item.id)}
                >
                  <Icon size={17} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <button
          className="btn btn-ghost"
          onClick={logout}
          style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', justifyContent: 'center' }}
        >
          <LogOut size={16} />
          <span>Sign Out</span>
        </button>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div>
            <h2>{agency?.name || 'Agency Command Center'}</h2>
            <span className="muted-text">
              Signed in as {user?.name} ({user?.role})
            </span>
          </div>
          <span className="badge">Tenant Isolated</span>
        </header>

        {error && <div className="error-box">{error}</div>}

        {activeTab === 'overview' && kpis && (
          <>
            <div className="kpi-grid">
              <div className="card">
                <div className="muted-text">Open Leads</div>
                <div className="kpi-value">{kpis.openLeads}</div>
              </div>
              <div className="card">
                <div className="muted-text">Pipeline Est. Premium</div>
                <div className="kpi-value">${kpis.pipelineEstimatedPremium.toLocaleString()}</div>
              </div>
              <div className="card">
                <div className="muted-text">Active Policies</div>
                <div className="kpi-value">{kpis.activePolicies}</div>
              </div>
              <div className="card">
                <div className="muted-text">Expiring Within 60 Days</div>
                <div className="kpi-value" style={{ color: '#0d8f53' }}>
                  {kpis.expiringWithin60Days}
                </div>
              </div>
              <div className="card">
                <div className="muted-text">Open COI Requests</div>
                <div className="kpi-value">{kpis.openCoiRequests}</div>
              </div>
            </div>

            <div className="card">
              <h3 style={{ marginBottom: '0.75rem' }}>Upcoming Policy Renewals</h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Policy #</th>
                      <th>Insured</th>
                      <th>Carrier</th>
                      <th>Expiration</th>
                      <th>Premium</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {policies.map((p) => (
                      <tr key={p._id}>
                        <td>{p.policyNumber}</td>
                        <td>{p.insuredName}</td>
                        <td>{p.carrierName}</td>
                        <td>{new Date(p.expirationDate).toLocaleDateString()}</td>
                        <td>${p.premiumAmount.toLocaleString()}</td>
                        <td>
                          <span className="badge">{p.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {activeTab === 'leads' && (
          <div className="card">
            <h3 style={{ marginBottom: '1rem' }}>New Prospect Lead</h3>
            <form className="inline-form" onSubmit={handleCreateLead}>
              <input
                className="input"
                placeholder="Contact Full Name"
                value={newLead.fullName}
                onChange={(e) => setNewLead({ ...newLead, fullName: e.target.value })}
                required
              />
              <input
                className="input"
                placeholder="Company Name"
                value={newLead.companyName}
                onChange={(e) => setNewLead({ ...newLead, companyName: e.target.value })}
              />
              <select
                className="input"
                value={newLead.lineOfBusiness}
                onChange={(e) => setNewLead({ ...newLead, lineOfBusiness: e.target.value })}
              >
                <option value="general_liability">General Liability</option>
                <option value="commercial_auto">Commercial Auto</option>
                <option value="workers_comp">Workers Comp</option>
                <option value="property">Property</option>
                <option value="bop">BOP</option>
              </select>
              <input
                className="input"
                type="number"
                placeholder="Est. Premium ($)"
                value={newLead.estimatedPremium}
                onChange={(e) => setNewLead({ ...newLead, estimatedPremium: e.target.value })}
              />
              <button className="btn" type="submit">Add Lead</button>
            </form>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Contact</th>
                    <th>Company</th>
                    <th>Line of Business</th>
                    <th>Est. Premium</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {leads.map((lead) => (
                    <tr key={lead._id}>
                      <td>{lead.fullName}</td>
                      <td>{lead.companyName || '—'}</td>
                      <td>{lead.lineOfBusiness}</td>
                      <td>${(lead.estimatedPremium || 0).toLocaleString()}</td>
                      <td>
                        <select
                          className="input"
                          style={{ padding: '0.35rem 0.5rem', width: 'auto' }}
                          value={lead.status}
                          onChange={(e) => handleLeadStatusChange(lead._id, e.target.value)}
                        >
                          <option value="new">new</option>
                          <option value="contacted">contacted</option>
                          <option value="quoted">quoted</option>
                          <option value="won">won</option>
                          <option value="lost">lost</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'policies' && (
          <div className="card">
            <h3 style={{ marginBottom: '1rem' }}>Bind / Add Policy</h3>
            <form className="inline-form" onSubmit={handleCreatePolicy}>
              <input
                className="input"
                placeholder="Policy Number"
                value={newPolicy.policyNumber}
                onChange={(e) => setNewPolicy({ ...newPolicy, policyNumber: e.target.value })}
                required
              />
              <input
                className="input"
                placeholder="Carrier Name"
                value={newPolicy.carrierName}
                onChange={(e) => setNewPolicy({ ...newPolicy, carrierName: e.target.value })}
                required
              />
              <input
                className="input"
                placeholder="Insured Business"
                value={newPolicy.insuredName}
                onChange={(e) => setNewPolicy({ ...newPolicy, insuredName: e.target.value })}
                required
              />
              <input
                className="input"
                type="date"
                value={newPolicy.effectiveDate}
                onChange={(e) => setNewPolicy({ ...newPolicy, effectiveDate: e.target.value })}
                required
              />
              <input
                className="input"
                type="date"
                value={newPolicy.expirationDate}
                onChange={(e) => setNewPolicy({ ...newPolicy, expirationDate: e.target.value })}
                required
              />
              <input
                className="input"
                type="number"
                placeholder="Annual Premium ($)"
                value={newPolicy.premiumAmount}
                onChange={(e) => setNewPolicy({ ...newPolicy, premiumAmount: e.target.value })}
                required
              />
              <button className="btn" type="submit">Add Policy</button>
            </form>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Policy #</th>
                    <th>Insured</th>
                    <th>Carrier</th>
                    <th>Effective</th>
                    <th>Expiration</th>
                    <th>Premium</th>
                  </tr>
                </thead>
                <tbody>
                  {policies.map((p) => (
                    <tr key={p._id}>
                      <td>{p.policyNumber}</td>
                      <td>{p.insuredName}</td>
                      <td>{p.carrierName}</td>
                      <td>{new Date(p.effectiveDate).toLocaleDateString()}</td>
                      <td>{new Date(p.expirationDate).toLocaleDateString()}</td>
                      <td>${p.premiumAmount.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'commissions' && (
          <div className="card">
            <h3 style={{ marginBottom: '1rem' }}>Carrier Commission Ledger</h3>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Policy</th>
                    <th>Carrier</th>
                    <th>Gross Premium</th>
                    <th>Rate</th>
                    <th>Commission</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {commissions.map((c) => (
                    <tr key={c._id}>
                      <td>{c.policyId?.policyNumber || '—'}</td>
                      <td>{c.carrierName}</td>
                      <td>${c.grossPremium.toLocaleString()}</td>
                      <td>{c.commissionRate}%</td>
                      <td>${c.commissionAmount.toLocaleString()}</td>
                      <td><span className="badge">{c.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'cois' && (
          <div className="card">
            <h3 style={{ marginBottom: '1rem' }}>New Certificate of Insurance (COI) Request</h3>
            <form className="inline-form" onSubmit={handleCreateCoi}>
              <select
                className="input"
                value={newCoi.policyId}
                onChange={(e) => setNewCoi({ ...newCoi, policyId: e.target.value })}
                required
              >
                <option value="">Select Policy</option>
                {policies.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.policyNumber} — {p.insuredName}
                  </option>
                ))}
              </select>
              <input
                className="input"
                placeholder="Certificate Holder Name"
                value={newCoi.holderName}
                onChange={(e) => setNewCoi({ ...newCoi, holderName: e.target.value })}
                required
              />
              <input
                className="input"
                placeholder="Certificate Holder Address"
                value={newCoi.holderAddress}
                onChange={(e) => setNewCoi({ ...newCoi, holderAddress: e.target.value })}
              />
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem' }}>
                <input
                  type="checkbox"
                  checked={newCoi.additionalInsured}
                  onChange={(e) => setNewCoi({ ...newCoi, additionalInsured: e.target.checked })}
                />
                Additional Insured
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem' }}>
                <input
                  type="checkbox"
                  checked={newCoi.waiverOfSubrogation}
                  onChange={(e) => setNewCoi({ ...newCoi, waiverOfSubrogation: e.target.checked })}
                />
                Waiver of Subrogation
              </label>
              <button className="btn" type="submit">Submit COI Request</button>
            </form>

            <h3 style={{ marginBottom: '0.75rem' }}>COI Request Queue</h3>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Certificate Holder</th>
                    <th>Policy</th>
                    <th>Additional Insured</th>
                    <th>Waiver of Subrogation</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {cois.map((coi) => (
                    <tr key={coi._id}>
                      <td>{coi.holderName}</td>
                      <td>{coi.policyId?.policyNumber || '—'}</td>
                      <td>{coi.additionalInsured ? 'Yes' : 'No'}</td>
                      <td>{coi.waiverOfSubrogation ? 'Yes' : 'No'}</td>
                      <td>
                        <select
                          className="input"
                          style={{ padding: '0.35rem 0.5rem', width: 'auto' }}
                          value={coi.status}
                          onChange={(e) => handleCoiStatusChange(coi._id, e.target.value)}
                        >
                          <option value="requested">requested</option>
                          <option value="processing">processing</option>
                          <option value="issued">issued</option>
                          <option value="rejected">rejected</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function App() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <DashboardWorkspace /> : <AuthScreen />;
}