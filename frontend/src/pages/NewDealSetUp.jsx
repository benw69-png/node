import { useState, useEffect } from 'react';
import { api } from '@/App';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { LayoutDashboard, FolderKanban, Users, TrendingUp, LogOut, Menu, X, HardHat, Briefcase, FileText } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function NewDealSetUp({ user, onLogout }) {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showOtherRep, setShowOtherRep] = useState(false);
  const [formData, setFormData] = useState({
    job_no: '',
    job_type: '',
    client_name: '',
    client_email: '',
    client_phone: '',
    site_address: '',
    rep: '',
    ppa_signed_date: '',
    contract_value: '',
    siteworks: '',
    optional_extras: '',
    client_liaison: ''
  });

  const salesReps = [
    'Neil Doran',
    'Ben White',
    'Matt Alban',
    'Paul Colangelo',
    'Yvonne Treasure',
    'Other'
  ];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleRepChange = (value) => {
    if (value === 'Other') {
      setShowOtherRep(true);
      setFormData(prev => ({ ...prev, rep: '' }));
    } else {
      setShowOtherRep(false);
      setFormData(prev => ({ ...prev, rep: value }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const payload = {
        ...formData,
        contract_value: formData.contract_value ? parseFloat(formData.contract_value) : null,
        siteworks: formData.siteworks ? parseFloat(formData.siteworks) : null,
        optional_extras: formData.optional_extras ? parseFloat(formData.optional_extras) : null
      };
      
      await api.post('/presite-jobs', payload);
      toast.success('New job created successfully!');
      
      // Reset form
      setFormData({
        job_no: '',
        job_type: '',
        client_name: '',
        client_email: '',
        client_phone: '',
        site_address: '',
        rep: '',
        ppa_signed_date: '',
        contract_value: '',
        siteworks: '',
        optional_extras: '',
        client_liaison: ''
      });
      setShowOtherRep(false);
      
      // Navigate to Presite page
      setTimeout(() => navigate('/presite'), 1000);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create job');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Mobile Menu Button */}
      <button
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-slate-900 text-white rounded-lg"
        onClick={() => setSidebarOpen(!sidebarOpen)}
      >
        {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
      </button>

      {/* Sidebar */}
      <div className={`sidebar ${sidebarOpen ? 'w-64' : ''} lg:block ${!sidebarOpen && 'hidden lg:block'}`}>
        <div className="p-6 border-b border-slate-700">
          <h1 className="text-2xl font-bold text-white">ClickHome</h1>
          <p className="text-slate-400 text-sm mt-1">Construction Management</p>
        </div>
        <nav className="p-4">
          <a href="/" className="sidebar-item">
            <LayoutDashboard className="w-5 h-5" />
            Dashboard
          </a>
          <a href="/projects" className="sidebar-item">
            <FolderKanban className="w-5 h-5" />
            Onsite Projects
          </a>
          <a href="/workflow-admin" className="sidebar-item">
            <HardHat className="w-5 h-5" />
            Workflow Admin
          </a>
          <a href="/crm" className="sidebar-item">
            <TrendingUp className="w-5 h-5" />
            CRM & Leads
          </a>
          <a href="/new-deal-setup" className="sidebar-item active">
            <Briefcase className="w-5 h-5" />
            New Deal Set Up
          </a>
          <a href="/presite" className="sidebar-item">
            <FileText className="w-5 h-5" />
            Presite
          </a>
        </nav>
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-700">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold">
              {user.name.charAt(0)}
            </div>
            <div className="flex-1">
              <div className="text-white font-medium text-sm">{user.name}</div>
              <div className="text-slate-400 text-xs capitalize">{user.role}</div>
            </div>
          </div>
          <Button
            onClick={onLogout}
            variant="outline"
            className="w-full text-slate-300 border-slate-600 hover:bg-slate-700"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="main-content">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">New Deal Set Up</h1>
          <p className="text-slate-600">Create a new job to begin the presite workflow</p>
        </div>

        <Card className="max-w-3xl">
          <CardHeader>
            <CardTitle>Job Information</CardTitle>
            <CardDescription>
              Enter the basic information for the new job. All automated tasks will be created upon submission.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="job_no">Job No. *</Label>
                  <Input
                    id="job_no"
                    name="job_no"
                    value={formData.job_no}
                    onChange={handleInputChange}
                    required
                    placeholder="e.g., JOB-2025-001"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="job_type">Job Type *</Label>
                  <Select 
                    onValueChange={(value) => setFormData(prev => ({ ...prev, job_type: value }))} 
                    required
                    value={formData.job_type}
                  >
                    <SelectTrigger id="job_type">
                      <SelectValue placeholder="Select job type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="single_storey">Single Storey</SelectItem>
                      <SelectItem value="double_storey">Double Storey</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="client_name">Client Name *</Label>
                  <Input
                    id="client_name"
                    name="client_name"
                    value={formData.client_name}
                    onChange={handleInputChange}
                    required
                    placeholder="e.g., John Smith"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="client_email">Client Email</Label>
                  <Input
                    id="client_email"
                    name="client_email"
                    type="email"
                    value={formData.client_email}
                    onChange={handleInputChange}
                    placeholder="e.g., john.smith@email.com"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="client_phone">Client Phone</Label>
                  <Input
                    id="client_phone"
                    name="client_phone"
                    type="tel"
                    value={formData.client_phone}
                    onChange={handleInputChange}
                    placeholder="e.g., 0400 123 456"
                  />
                </div>

                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="site_address">Site Address *</Label>
                  <Input
                    id="site_address"
                    name="site_address"
                    value={formData.site_address}
                    onChange={handleInputChange}
                    required
                    placeholder="e.g., 123 Main Street, Sydney NSW 2000"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="rep">Sales Rep *</Label>
                  <Select onValueChange={handleRepChange} required>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a sales rep" />
                    </SelectTrigger>
                    <SelectContent>
                      {salesReps.map((rep) => (
                        <SelectItem key={rep} value={rep}>
                          {rep}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {showOtherRep && (
                    <Input
                      id="rep_other"
                      name="rep"
                      value={formData.rep}
                      onChange={handleInputChange}
                      required
                      placeholder="Enter sales rep name"
                      className="mt-2"
                    />
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="client_liaison">Client Liaison</Label>
                  <Input
                    id="client_liaison"
                    name="client_liaison"
                    value={formData.client_liaison}
                    onChange={handleInputChange}
                    placeholder="e.g., Michael Brown"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="ppa_signed_date">PPA Signed Date</Label>
                  <Input
                    id="ppa_signed_date"
                    name="ppa_signed_date"
                    type="date"
                    value={formData.ppa_signed_date}
                    onChange={handleInputChange}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="contract_value">Contract Value</Label>
                  <Input
                    id="contract_value"
                    name="contract_value"
                    type="number"
                    step="0.01"
                    value={formData.contract_value}
                    onChange={handleInputChange}
                    placeholder="e.g., 450000"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="siteworks">Siteworks</Label>
                  <Input
                    id="siteworks"
                    name="siteworks"
                    type="number"
                    step="0.01"
                    value={formData.siteworks}
                    onChange={handleInputChange}
                    placeholder="e.g., 50000"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="optional_extras">Optional Extras</Label>
                  <Input
                    id="optional_extras"
                    name="optional_extras"
                    type="number"
                    step="0.01"
                    value={formData.optional_extras}
                    onChange={handleInputChange}
                    placeholder="e.g., 25000"
                  />
                </div>
              </div>

              <div className="flex gap-4">
                <Button type="submit" disabled={loading} className="flex-1">
                  {loading ? 'Creating...' : 'Create Job'}
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => navigate('/presite')}
                  className="flex-1"
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
