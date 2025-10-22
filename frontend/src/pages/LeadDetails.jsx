import { useState, useEffect } from 'react';
import { api } from '@/App';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, Upload, FileText, Image as ImageIcon, Plus, Edit, Save, X } from 'lucide-react';

export default function LeadDetails({ user, onLogout }) {
  const { leadId } = useParams();
  const navigate = useNavigate();
  const [lead, setLead] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [photos, setPhotos] = useState([]);
  const [notes, setNotes] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [showOtherSalesRep, setShowOtherSalesRep] = useState(false);

  const salesReps = [
    'Neil Doran',
    'Ben White',
    'Matt Alban',
    'Paul Colangelo',
    'Yvonne Treasure',
    'Other'
  ];
  const [editing, setEditing] = useState(false);
  const [editedLead, setEditedLead] = useState(null);
  const [showDocDialog, setShowDocDialog] = useState(false);
  const [showPhotoDialog, setShowPhotoDialog] = useState(false);
  const [showNoteDialog, setShowNoteDialog] = useState(false);
  const [showWorkflowDialog, setShowWorkflowDialog] = useState(false);
  
  const [newDocument, setNewDocument] = useState({ name: '', type: 'contract', content: '' });
  const [newPhoto, setNewPhoto] = useState({ caption: '', content: '' });
  const [newNote, setNewNote] = useState({ content: '' });
  const [jobTypes, setJobTypes] = useState([]);
  const [showAddJobType, setShowAddJobType] = useState(false);
  const [newJobType, setNewJobType] = useState({ name: '', display_name: '' });

  useEffect(() => {
    loadLeadData();
    loadJobTypes();
  }, [leadId]);

  const loadJobTypes = async () => {
    try {
      const res = await api.get('/job-types');
      setJobTypes(res.data);
    } catch (error) {
      console.error('Failed to load job types');
    }
  };

  const handleAddJobType = async () => {
    if (!newJobType.name || !newJobType.display_name) {
      toast.error('Please fill in all fields');
      return;
    }
    
    try {
      await api.post('/job-types', newJobType);
      toast.success('Job type added successfully');
      setShowAddJobType(false);
      setNewJobType({ name: '', display_name: '' });
      loadJobTypes();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add job type');
    }
  };

  const loadLeadData = async () => {
    try {
      // Load lead
      const leadsRes = await api.get('/leads');
      const foundLead = leadsRes.data.find(l => l.id === leadId);
      if (!foundLead) {
        toast.error('Lead not found');
        navigate('/crm');
        return;
      }
      setLead(foundLead);
      setEditedLead(foundLead);
      
      // Load documents for this lead
      try {
        const docsRes = await api.get(`/leads/${leadId}/documents`);
        setDocuments(docsRes.data);
      } catch (e) {
        setDocuments([]);
      }
      
      // Load photos
      try {
        const photosRes = await api.get(`/leads/${leadId}/photos`);
        setPhotos(photosRes.data);
      } catch (e) {
        setPhotos([]);
      }
      
      // Load notes
      try {
        const notesRes = await api.get(`/leads/${leadId}/notes`);
        setNotes(notesRes.data);
      } catch (e) {
        setNotes([]);
      }
      
      // Load tasks if workflow started
      try {
        const tasksRes = await api.get(`/tasks/lead/${leadId}`);
        setTasks(tasksRes.data);
      } catch (e) {
        setTasks([]);
      }
    } catch (error) {
      toast.error('Failed to load lead data');
    }
  };

  const handleSaveLead = async () => {
    try {
      await api.put(`/leads/${leadId}`, editedLead);
      toast.success('Lead updated successfully');
      setLead(editedLead);
      setEditing(false);
      setShowOtherSalesRep(false);
      loadLeadData();
    } catch (error) {
      toast.error('Failed to update lead');
    }
  };

  const handleSalesRepChange = (value) => {
    if (value === 'Other') {
      setShowOtherSalesRep(true);
      setEditedLead({ ...editedLead, sales_rep: '' });
    } else {
      setShowOtherSalesRep(false);
      setEditedLead({ ...editedLead, sales_rep: value });
    }
  };

  const handleFileUpload = (e, type) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (type === 'document') {
          setNewDocument({ ...newDocument, content: reader.result });
        } else {
          setNewPhoto({ ...newPhoto, content: reader.result });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUploadDocument = async (e) => {
    e.preventDefault();
    try {
      await api.post('/leads/documents', {
        lead_id: leadId,
        ...newDocument,
        uploaded_by_name: user.name
      });
      toast.success('Document uploaded');
      setShowDocDialog(false);
      setNewDocument({ name: '', type: 'contract', content: '' });
      loadLeadData();
    } catch (error) {
      toast.error('Failed to upload document');
    }
  };

  const handleUploadPhoto = async (e) => {
    e.preventDefault();
    try {
      await api.post('/leads/photos', {
        lead_id: leadId,
        ...newPhoto,
        uploaded_by_name: user.name
      });
      toast.success('Photo uploaded');
      setShowPhotoDialog(false);
      setNewPhoto({ caption: '', content: '' });
      loadLeadData();
    } catch (error) {
      toast.error('Failed to upload photo');
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    try {
      await api.post('/leads/notes', {
        lead_id: leadId,
        content: newNote.content,
        created_by_name: user.name
      });
      toast.success('Note added');
      setShowNoteDialog(false);
      setNewNote({ content: '' });
      loadLeadData();
    } catch (error) {
      toast.error('Failed to add note');
    }
  };

  const handleStartWorkflow = async () => {
    try {
      // Create a project for this lead first
      const projectRes = await api.post('/projects', {
        name: `${lead.name} - ${lead.email}`,
        client_id: lead.id,
        client_name: lead.name,
        address: lead.notes || 'TBD',
        status: 'planning',
        budget: lead.budget || 0,
        description: `Lead converted from CRM`
      });
      
      // Start task workflow
      await api.post('/tasks/start-workflow', null, {
        params: {
          project_id: projectRes.data.id,
          lead_id: leadId,
          sales_consultant_id: user.id
        }
      });
      
      toast.success('Workflow started! First task has been assigned.');
      setShowWorkflowDialog(false);
      loadLeadData();
    } catch (error) {
      toast.error('Failed to start workflow');
    }
  };

  if (!lead) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl text-slate-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto p-6">
        <Button
          variant="outline"
          className="mb-6"
          onClick={() => navigate('/crm')}
          data-testid="back-to-crm-button"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to CRM
        </Button>

        {/* Lead Header */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8 mb-6">
          <div className="flex items-start justify-between mb-6">
            <div className="flex-1">
              {!editing ? (
                <>
                  <h1 className="text-3xl font-bold text-slate-900 mb-2" data-testid="lead-detail-title">{lead.name}</h1>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                    <div>
                      <div className="text-sm text-slate-600 mb-1">Email</div>
                      <div className="font-semibold text-slate-900">{lead.email}</div>
                    </div>
                    <div>
                      <div className="text-sm text-slate-600 mb-1">Phone</div>
                      <div className="font-semibold text-slate-900">{lead.phone}</div>
                    </div>
                    <div>
                      <div className="text-sm text-slate-600 mb-1">Source</div>
                      <div className="font-semibold text-slate-900">{lead.source}</div>
                    </div>
                    {lead.budget > 0 && (
                      <div>
                        <div className="text-sm text-slate-600 mb-1">Budget</div>
                        <div className="font-semibold text-blue-600">${lead.budget.toLocaleString()}</div>
                      </div>
                    )}
                    {lead.address && (
                      <div>
                        <div className="text-sm text-slate-600 mb-1">Address</div>
                        <div className="font-semibold text-slate-900">{lead.address}</div>
                      </div>
                    )}
                    {lead.job_type && (
                      <div>
                        <div className="text-sm text-slate-600 mb-1">Job Type</div>
                        <div className="font-semibold text-slate-900">
                          {lead.job_type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </div>
                      </div>
                    )}
                    {lead.sales_rep && (
                      <div>
                        <div className="text-sm text-slate-600 mb-1">Sales Rep</div>
                        <div className="font-semibold text-slate-900">{lead.sales_rep}</div>
                      </div>
                    )}
                  </div>
                  {lead.notes && (
                    <div className="mt-4">
                      <div className="text-sm text-slate-600 mb-1">Notes</div>
                      <div className="text-slate-700">{lead.notes}</div>
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-4">
                  <div>
                    <Label>Name</Label>
                    <Input
                      value={editedLead.name}
                      onChange={(e) => setEditedLead({ ...editedLead, name: e.target.value })}
                      data-testid="edit-lead-name"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Email</Label>
                      <Input
                        type="email"
                        value={editedLead.email}
                        onChange={(e) => setEditedLead({ ...editedLead, email: e.target.value })}
                        data-testid="edit-lead-email"
                      />
                    </div>
                    <div>
                      <Label>Phone</Label>
                      <Input
                        value={editedLead.phone}
                        onChange={(e) => setEditedLead({ ...editedLead, phone: e.target.value })}
                        data-testid="edit-lead-phone"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Source</Label>
                      <Input
                        value={editedLead.source}
                        onChange={(e) => setEditedLead({ ...editedLead, source: e.target.value })}
                        data-testid="edit-lead-source"
                      />
                    </div>
                    <div>
                      <Label>Budget</Label>
                      <Input
                        type="number"
                        value={editedLead.budget}
                        onChange={(e) => setEditedLead({ ...editedLead, budget: parseFloat(e.target.value) })}
                        data-testid="edit-lead-budget"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Address</Label>
                      <Input
                        value={editedLead.address || ''}
                        onChange={(e) => setEditedLead({ ...editedLead, address: e.target.value })}
                        placeholder="Enter full address"
                        data-testid="edit-lead-address"
                      />
                    </div>
                    <div>
                      <Label>Job Type</Label>
                      <div className="flex gap-2">
                        <select
                          className="flex-1 px-3 py-2 border border-slate-300 rounded-md"
                          value={editedLead.job_type || ''}
                          onChange={(e) => {
                            if (e.target.value === '__add_new__') {
                              setShowAddJobType(true);
                            } else {
                              setEditedLead({ ...editedLead, job_type: e.target.value });
                            }
                          }}
                          data-testid="edit-lead-job-type"
                        >
                          <option value="">Select Job Type</option>
                          {jobTypes.map((jt) => (
                            <option key={jt.id} value={jt.name}>{jt.display_name}</option>
                          ))}
                          <option value="__add_new__">+ Add New Job Type</option>
                        </select>
                      </div>
                    </div>
                  </div>
                  <div>
                    <Label>Sales Rep</Label>
                    <Select 
                      onValueChange={handleSalesRepChange}
                      value={editedLead.sales_rep && !showOtherSalesRep ? editedLead.sales_rep : undefined}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select Sales Rep" />
                      </SelectTrigger>
                      <SelectContent>
                        {salesReps.map((rep) => (
                          <SelectItem key={rep} value={rep}>
                            {rep}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {showOtherSalesRep && (
                      <Input
                        value={editedLead.sales_rep || ''}
                        onChange={(e) => setEditedLead({ ...editedLead, sales_rep: e.target.value })}
                        placeholder="Enter sales rep name"
                        className="mt-2"
                        data-testid="edit-lead-sales-rep-other"
                      />
                    )}
                  </div>
                  <div>
                    <Label>Notes</Label>
                    <Textarea
                      value={editedLead.notes || ''}
                      onChange={(e) => setEditedLead({ ...editedLead, notes: e.target.value })}
                      rows="3"
                      data-testid="edit-lead-notes"
                    />
                  </div>
                </div>
              )}
            </div>
            <div className="flex gap-2">
              {!editing ? (
                <>
                  <span className={`status-badge status-${lead.status}`}>
                    {lead.status.replace('_', ' ')}
                  </span>
                  <Button onClick={() => setEditing(true)} variant="outline" data-testid="edit-lead-button">
                    <Edit className="w-4 h-4 mr-2" />
                    Edit
                  </Button>
                  {tasks.length === 0 && (
                    <Button onClick={() => setShowWorkflowDialog(true)} data-testid="start-workflow-button">
                      Start Workflow
                    </Button>
                  )}
                </>
              ) : (
                <>
                  <Button onClick={handleSaveLead} data-testid="save-lead-button">
                    <Save className="w-4 h-4 mr-2" />
                    Save
                  </Button>
                  <Button onClick={() => {
                    setEditing(false);
                    setEditedLead(lead);
                  }} variant="outline" data-testid="cancel-edit-button">
                    <X className="w-4 h-4 mr-2" />
                    Cancel
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="documents" className="w-full">
          <TabsList className="bg-white border border-slate-200 p-1 rounded-lg mb-6">
            <TabsTrigger value="documents" data-testid="tab-documents">Documents ({documents.length})</TabsTrigger>
            <TabsTrigger value="photos" data-testid="tab-photos">Photos ({photos.length})</TabsTrigger>
            <TabsTrigger value="notes" data-testid="tab-notes">Notes ({notes.length})</TabsTrigger>
            {tasks.length > 0 && <TabsTrigger value="tasks" data-testid="tab-tasks">Tasks ({tasks.length})</TabsTrigger>}
          </TabsList>

          {/* Documents Tab */}
          <TabsContent value="documents">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-slate-900">Documents</h2>
                <Dialog open={showDocDialog} onOpenChange={setShowDocDialog}>
                  <DialogTrigger asChild>
                    <Button size="sm" data-testid="add-document-button">
                      <Plus className="w-4 h-4 mr-2" />
                      Upload Document
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Upload Document</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleUploadDocument} className="space-y-4 mt-4">
                      <div>
                        <Label>Document Name</Label>
                        <Input
                          value={newDocument.name}
                          onChange={(e) => setNewDocument({ ...newDocument, name: e.target.value })}
                          required
                          data-testid="document-name-input"
                        />
                      </div>
                      <div>
                        <Label>Type</Label>
                        <select
                          className="w-full px-3 py-2 border border-slate-300 rounded-md"
                          value={newDocument.type}
                          onChange={(e) => setNewDocument({ ...newDocument, type: e.target.value })}
                          data-testid="document-type-select"
                        >
                          <option value="contract">Contract</option>
                          <option value="plan">Plan</option>
                          <option value="quote">Quote</option>
                          <option value="other">Other</option>
                        </select>
                      </div>
                      <div>
                        <Label>Upload File</Label>
                        <Input
                          type="file"
                          onChange={(e) => handleFileUpload(e, 'document')}
                          required
                          data-testid="document-file-input"
                        />
                      </div>
                      <Button type="submit" className="w-full" data-testid="submit-document-button">
                        Upload
                      </Button>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4" data-testid="documents-list">
                {documents.length === 0 ? (
                  <p className="text-slate-500 text-center py-8 col-span-full">No documents yet</p>
                ) : (
                  documents.map((doc) => (
                    <div key={doc.id} className="document-card" data-testid={`document-${doc.id}`}>
                      <FileText className="w-10 h-10 text-blue-600" />
                      <div className="flex-1">
                        <h3 className="font-semibold text-slate-900">{doc.name}</h3>
                        <p className="text-sm text-slate-600 capitalize">{doc.type}</p>
                        <p className="text-xs text-slate-500 mt-1">
                          By {doc.uploaded_by_name} • {new Date(doc.uploaded_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </TabsContent>

          {/* Photos Tab */}
          <TabsContent value="photos">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-slate-900">Photos</h2>
                <Dialog open={showPhotoDialog} onOpenChange={setShowPhotoDialog}>
                  <DialogTrigger asChild>
                    <Button size="sm" data-testid="add-photo-button">
                      <Plus className="w-4 h-4 mr-2" />
                      Upload Photo
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Upload Photo</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleUploadPhoto} className="space-y-4 mt-4">
                      <div>
                        <Label>Caption</Label>
                        <Input
                          value={newPhoto.caption}
                          onChange={(e) => setNewPhoto({ ...newPhoto, caption: e.target.value })}
                          placeholder="e.g., Site photo, Reference image"
                          required
                          data-testid="photo-caption-input"
                        />
                      </div>
                      <div>
                        <Label>Upload Photo</Label>
                        <Input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleFileUpload(e, 'photo')}
                          required
                          data-testid="photo-file-input"
                        />
                      </div>
                      <Button type="submit" className="w-full" data-testid="submit-photo-button">
                        Upload
                      </Button>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4" data-testid="photos-list">
                {photos.length === 0 ? (
                  <p className="text-slate-500 text-center py-8 col-span-full">No photos yet</p>
                ) : (
                  photos.map((photo) => (
                    <div key={photo.id} className="border border-slate-200 rounded-lg overflow-hidden" data-testid={`photo-${photo.id}`}>
                      <img src={photo.content} alt={photo.caption} className="w-full h-48 object-cover" />
                      <div className="p-3">
                        <p className="text-sm font-semibold text-slate-900">{photo.caption}</p>
                        <p className="text-xs text-slate-500 mt-1">
                          {new Date(photo.uploaded_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </TabsContent>

          {/* Notes Tab */}
          <TabsContent value="notes">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-slate-900">Notes & Comments</h2>
                <Dialog open={showNoteDialog} onOpenChange={setShowNoteDialog}>
                  <DialogTrigger asChild>
                    <Button size="sm" data-testid="add-note-button">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Note
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add Note</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleAddNote} className="space-y-4 mt-4">
                      <div>
                        <Label>Note</Label>
                        <Textarea
                          value={newNote.content}
                          onChange={(e) => setNewNote({ content: e.target.value })}
                          rows="5"
                          placeholder="Add meeting notes, comments, or important information..."
                          required
                          data-testid="note-content-input"
                        />
                      </div>
                      <Button type="submit" className="w-full" data-testid="submit-note-button">
                        Add Note
                      </Button>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
              <div className="space-y-4" data-testid="notes-list">
                {notes.length === 0 ? (
                  <p className="text-slate-500 text-center py-8">No notes yet</p>
                ) : (
                  notes.map((note) => (
                    <div key={note.id} className="border border-slate-200 rounded-lg p-4" data-testid={`note-${note.id}`}>
                      <div className="flex items-start justify-between mb-2">
                        <div className="font-semibold text-slate-900">{note.created_by_name}</div>
                        <div className="text-xs text-slate-500">
                          {new Date(note.created_at).toLocaleString()}
                        </div>
                      </div>
                      <p className="text-slate-700 whitespace-pre-wrap">{note.content}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </TabsContent>

          {/* Tasks Tab */}
          {tasks.length > 0 && (
            <TabsContent value="tasks">
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <h2 className="text-xl font-bold text-slate-900 mb-4">Workflow Tasks</h2>
                <div className="space-y-3" data-testid="lead-tasks-list">
                  {tasks.map((task) => (
                    <div key={task.id} className="border border-slate-200 rounded-lg p-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="font-semibold text-slate-900">{task.name}</h3>
                          <p className="text-sm text-slate-600 mt-1">
                            Assigned to: {task.assignee_name || 'Unassigned'}
                          </p>
                        </div>
                        <span className={`status-badge status-${task.status}`}>
                          {task.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4">
                  <Button onClick={() => navigate('/tasks')} variant="outline">
                    View All Tasks
                  </Button>
                </div>
              </div>
            </TabsContent>
          )}
        </Tabs>
      </div>

      {/* Start Workflow Dialog */}
      <Dialog open={showWorkflowDialog} onOpenChange={setShowWorkflowDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Start Sales Workflow</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <p className="text-slate-600">
              This will create a project for this lead and start the automated 46-step sales workflow.
              The first task will be assigned to you.
            </p>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm text-blue-900">
                <strong>First Task:</strong> New Lead - Information Entry
              </p>
              <p className="text-sm text-blue-700 mt-1">
                You'll need to input client information and specify dwelling type.
              </p>
            </div>
            <div className="flex gap-3">
              <Button onClick={handleStartWorkflow} className="flex-1" data-testid="confirm-start-workflow">
                Start Workflow
              </Button>
              <Button onClick={() => setShowWorkflowDialog(false)} variant="outline">
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Job Type Dialog */}
      <Dialog open={showAddJobType} onOpenChange={setShowAddJobType}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Job Type</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Job Type Name (internal)</Label>
              <Input
                placeholder="e.g. triple_storey"
                value={newJobType.name}
                onChange={(e) => setNewJobType({ ...newJobType, name: e.target.value.toLowerCase().replace(/\s+/g, '_') })}
                data-testid="new-job-type-name"
              />
              <p className="text-xs text-slate-500 mt-1">Use lowercase with underscores (e.g. triple_storey)</p>
            </div>
            <div>
              <Label>Display Name</Label>
              <Input
                placeholder="e.g. Triple Storey"
                value={newJobType.display_name}
                onChange={(e) => setNewJobType({ ...newJobType, display_name: e.target.value })}
                data-testid="new-job-type-display-name"
              />
              <p className="text-xs text-slate-500 mt-1">This is what users will see</p>
            </div>
            <div className="flex gap-3">
              <Button onClick={handleAddJobType} className="flex-1" data-testid="submit-job-type">
                Add Job Type
              </Button>
              <Button onClick={() => {
                setShowAddJobType(false);
                setNewJobType({ name: '', display_name: '' });
              }} variant="outline">
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}