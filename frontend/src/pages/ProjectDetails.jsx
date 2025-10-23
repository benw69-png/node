import { useState, useEffect } from 'react';
import { api } from '@/App';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ArrowLeft, Plus, FileText, ClipboardCheck, Settings, Menu, X, Trash2 } from 'lucide-react';

export default function ProjectDetails({ user, onLogout }) {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [milestones, setMilestones] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [inspections, setInspections] = useState([]);
  const [selections, setSelections] = useState([]);
  const [variations, setVariations] = useState([]);
  const [showMilestoneDialog, setShowMilestoneDialog] = useState(false);
  const [showDocDialog, setShowDocDialog] = useState(false);
  const [showInspectionDialog, setShowInspectionDialog] = useState(false);
  const [showSelectionDialog, setShowSelectionDialog] = useState(false);
  const [showVariationDialog, setShowVariationDialog] = useState(false);

  const [newMilestone, setNewMilestone] = useState({ name: '', due_date: '', status: 'pending', notes: '' });
  const [newDocument, setNewDocument] = useState({ name: '', type: 'plan', content: '' });
  const [newInspection, setNewInspection] = useState({ date: '', status: 'pending_review', notes: '', photos: [] });
  const [newSelection, setNewSelection] = useState({ category: 'flooring', item: '', status: 'pending', notes: '' });
  const [newVariation, setNewVariation] = useState({ description: '', cost: 0, status: 'pending' });

  useEffect(() => {
    loadProjectData();
  }, [projectId]);

  const loadProjectData = async () => {
    try {
      const [projectRes, milestonesRes, docsRes, inspectionsRes, selectionsRes, variationsRes] = await Promise.all([
        api.get(`/projects/${projectId}`),
        api.get(`/milestones/${projectId}`),
        api.get(`/documents/${projectId}`),
        api.get(`/inspections/${projectId}`),
        api.get(`/selections/${projectId}`),
        api.get(`/variations/${projectId}`)
      ]);
      setProject(projectRes.data);
      setMilestones(milestonesRes.data);
      setDocuments(docsRes.data);
      setInspections(inspectionsRes.data);
      setSelections(selectionsRes.data);
      setVariations(variationsRes.data);
    } catch (error) {
      toast.error('Failed to load project data');
    }
  };

  const handleDeleteProject = async () => {
    if (!project) return;
    
    if (!window.confirm(`Are you sure you want to delete the project "${project.name}"? This will permanently delete all associated data including tasks, milestones, documents, and cannot be undone.`)) {
      return;
    }

    try {
      await api.delete(`/projects/${projectId}`);
      toast.success('Project deleted successfully');
      navigate('/projects');
    } catch (error) {
      if (error.response?.status === 403) {
        toast.error('Only admins can delete projects');
      } else {
        toast.error('Failed to delete project');
      }
    }
  };

  const handleCreateMilestone = async (e) => {
    e.preventDefault();
    try {
      await api.post('/milestones', { ...newMilestone, project_id: projectId });
      toast.success('Milestone created');
      setShowMilestoneDialog(false);
      setNewMilestone({ name: '', due_date: '', status: 'pending', notes: '' });
      loadProjectData();
    } catch (error) {
      toast.error('Failed to create milestone');
    }
  };

  const handleUploadDocument = async (e) => {
    e.preventDefault();
    try {
      await api.post('/documents', {
        ...newDocument,
        project_id: projectId,
        uploaded_by_name: user.name
      });
      toast.success('Document uploaded');
      setShowDocDialog(false);
      setNewDocument({ name: '', type: 'plan', content: '' });
      loadProjectData();
    } catch (error) {
      toast.error('Failed to upload document');
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewDocument({ ...newDocument, content: reader.result });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCreateInspection = async (e) => {
    e.preventDefault();
    try {
      await api.post('/inspections', {
        ...newInspection,
        project_id: projectId,
        inspector_name: user.name
      });
      toast.success('Inspection created');
      setShowInspectionDialog(false);
      setNewInspection({ date: '', status: 'pending_review', notes: '', photos: [] });
      loadProjectData();
    } catch (error) {
      toast.error('Failed to create inspection');
    }
  };

  const handleCreateSelection = async (e) => {
    e.preventDefault();
    try {
      await api.post('/selections', { ...newSelection, project_id: projectId });
      toast.success('Selection created');
      setShowSelectionDialog(false);
      setNewSelection({ category: 'flooring', item: '', status: 'pending', notes: '' });
      loadProjectData();
    } catch (error) {
      toast.error('Failed to create selection');
    }
  };

  const handleCreateVariation = async (e) => {
    e.preventDefault();
    try {
      await api.post('/variations', { ...newVariation, project_id: projectId });
      toast.success('Variation created');
      setShowVariationDialog(false);
      setNewVariation({ description: '', cost: 0, status: 'pending' });
      loadProjectData();
    } catch (error) {
      toast.error('Failed to create variation');
    }
  };

  const handleUpdateVariation = async (variationId, status) => {
    try {
      await api.put(`/variations/${variationId}`, { status, approved_by: user.name });
      toast.success('Variation updated');
      loadProjectData();
    } catch (error) {
      toast.error('Failed to update variation');
    }
  };

  const handleUpdateSelection = async (selectionId, status) => {
    try {
      await api.put(`/selections/${selectionId}`, { status });
      toast.success('Selection updated');
      loadProjectData();
    } catch (error) {
      toast.error('Failed to update selection');
    }
  };

  if (!project) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl text-slate-600">Loading...</div>
      </div>
    );
  }

  const isAdmin = user.role === 'admin';
  const isSupervisor = user.role === 'supervisor';
  const isCustomer = user.role === 'customer';

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto p-6">
        <Button
          variant="outline"
          className="mb-6"
          onClick={() => navigate(-1)}
          data-testid="back-button"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>

        {/* Project Header */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8 mb-6">
          <div className="flex items-start justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 mb-2" data-testid="project-detail-title">{project.name}</h1>
              <p className="text-slate-600">{project.address}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`status-badge status-${project.status}`}>
                {project.status.replace('_', ' ')}
              </span>
              {user.role === 'admin' && (
                <Button
                  onClick={handleDeleteProject}
                  variant="outline"
                  className="text-red-600 hover:bg-red-50 border-red-300"
                  data-testid="delete-project-button"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete Project
                </Button>
              )}
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <div className="text-sm text-slate-600 mb-1">Client</div>
              <div className="font-semibold text-slate-900">{project.client_name}</div>
            </div>
            {project.supervisor_name && (
              <div>
                <div className="text-sm text-slate-600 mb-1">Supervisor</div>
                <div className="font-semibold text-slate-900">{project.supervisor_name}</div>
              </div>
            )}
            <div>
              <div className="text-sm text-slate-600 mb-1">Budget</div>
              <div className="font-semibold text-blue-600">${project.budget.toLocaleString()}</div>
            </div>
          </div>
          <div className="mt-6">
            <div className="flex items-center justify-between text-sm text-slate-600 mb-2">
              <span>Overall Progress</span>
              <span className="font-semibold">{project.completion_percentage}%</span>
            </div>
            <div className="progress-bar h-3">
              <div className="progress-fill" style={{ width: `${project.completion_percentage}%` }}></div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="milestones" className="w-full">
          <TabsList className="bg-white border border-slate-200 p-1 rounded-lg mb-6">
            <TabsTrigger value="milestones" data-testid="tab-milestones">Onsite Task</TabsTrigger>
            <TabsTrigger value="documents" data-testid="tab-documents">Documents</TabsTrigger>
            {(isAdmin || isSupervisor) && <TabsTrigger value="inspections" data-testid="tab-inspections">Inspections</TabsTrigger>}
            {isCustomer && <TabsTrigger value="selections" data-testid="tab-selections">Selections</TabsTrigger>}
            <TabsTrigger value="variations" data-testid="tab-variations">Variations</TabsTrigger>
          </TabsList>

          {/* Onsite Tasks Tab */}
          <TabsContent value="milestones">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    {project?.onsite_tasks?.length === 149 
                      ? 'Double Storey Home Timeline' 
                      : project?.onsite_tasks?.length === 91 
                      ? 'Single Storey Home Timeline'
                      : 'Onsite Timeline'}
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    {project?.onsite_tasks?.length || 0} tasks • {project?.completion_percentage || 0}% complete
                  </p>
                </div>
                <div className="flex gap-2">
                  {milestones.length === 0 && (isAdmin || isSupervisor) && (
                    <Button 
                      onClick={async () => {
                        try {
                          await api.post(`/projects/${projectId}/apply-timeline?template_name=Double Storey 2025`);
                          toast.success('Applied Double Storey timeline - 151 tasks created!');
                          loadProjectData();
                        } catch (error) {
                          toast.error('Failed to apply timeline');
                        }
                      }}
                      variant="outline"
                      size="sm"
                      data-testid="apply-timeline-button"
                    >
                      Apply Double Storey Timeline (151 tasks)
                    </Button>
                  )}
                  {(isAdmin || isSupervisor) && (
                    <Dialog open={showMilestoneDialog} onOpenChange={setShowMilestoneDialog}>
                      <DialogTrigger asChild>
                        <Button size="sm" data-testid="add-milestone-button">
                          <Plus className="w-4 h-4 mr-2" />
                          Add Onsite Task
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Create Onsite Task</DialogTitle>
                      </DialogHeader>
                      <form onSubmit={handleCreateMilestone} className="space-y-4 mt-4">
                        <div>
                          <Label>Task Name</Label>
                          <Input
                            data-testid="milestone-name-input"
                            value={newMilestone.name}
                            onChange={(e) => setNewMilestone({ ...newMilestone, name: e.target.value })}
                            required
                          />
                        </div>
                        <div>
                          <Label>Due Date</Label>
                          <Input
                            type="date"
                            data-testid="milestone-date-input"
                            value={newMilestone.due_date}
                            onChange={(e) => setNewMilestone({ ...newMilestone, due_date: e.target.value })}
                            required
                          />
                        </div>
                        <div>
                          <Label>Ordered/Booked For (Optional)</Label>
                          <Input
                            type="text"
                            placeholder="e.g., 15/01/2025 or John Smith"
                            data-testid="milestone-ordered-input"
                            value={newMilestone.ordered_booked_for || ''}
                            onChange={(e) => setNewMilestone({ ...newMilestone, ordered_booked_for: e.target.value })}
                          />
                        </div>
                        <div>
                          <Label>Status</Label>
                          <select
                            data-testid="milestone-status-select"
                            className="w-full px-3 py-2 border border-slate-300 rounded-md"
                            value={newMilestone.status}
                            onChange={(e) => setNewMilestone({ ...newMilestone, status: e.target.value })}
                          >
                            <option value="pending">Pending</option>
                            <option value="in_progress">In Progress</option>
                            <option value="completed">Completed</option>
                            <option value="delayed">Delayed</option>
                          </select>
                        </div>
                        <div>
                          <Label>Notes</Label>
                          <textarea
                            data-testid="milestone-notes-input"
                            className="w-full px-3 py-2 border border-slate-300 rounded-md"
                            rows="3"
                            value={newMilestone.notes}
                            onChange={(e) => setNewMilestone({ ...newMilestone, notes: e.target.value })}
                          />
                        </div>
                        <Button type="submit" className="w-full" data-testid="submit-milestone-button">
                          Create Task
                        </Button>
                      </form>
                    </DialogContent>
                  </Dialog>
                )}
                </div>
              </div>
              <div className="timeline" data-testid="milestones-list">
                {!project?.onsite_tasks || project.onsite_tasks.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-slate-500 mb-4">No onsite tasks loaded yet</p>
                    {project?.status === 'in_progress' && (
                      <p className="text-sm text-slate-400">
                        Tasks will be automatically loaded when job transitions to onsite phase
                      </p>
                    )}
                  </div>
                ) : (
                  project.onsite_tasks.map((task, index) => (
                    <div key={task.id} className="timeline-item border-l-4 border-slate-200 pl-6 pb-6 relative">
                      <div className="absolute left-0 top-0 w-4 h-4 bg-white border-4 border-slate-300 rounded-full -ml-2.5"></div>
                      
                      <div className={`bg-slate-50 rounded-lg p-4 ${task.status === 'completed' ? 'opacity-70 border-l-4 border-green-500' : task.status === 'in_progress' ? 'border-l-4 border-blue-500' : ''}`}>
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-xs font-semibold text-slate-500">#{task.task_number}</span>
                              <span className="text-xs px-2 py-0.5 bg-slate-200 text-slate-700 rounded">
                                {task.department}
                              </span>
                            </div>
                            <h3 className="font-semibold text-slate-900">{task.name}</h3>
                          </div>
                          <span className={`status-badge status-${task.status} ml-4`}>
                            {task.status.replace('_', ' ')}
                          </span>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-3 text-sm mb-3">
                          {task.date_ordered && (
                            <div>
                              <span className="text-slate-600">Ordered:</span>
                              <span className="ml-2 font-medium text-blue-600">
                                {new Date(task.date_ordered).toLocaleDateString()}
                              </span>
                            </div>
                          )}
                          {task.date_started && (
                            <div>
                              <span className="text-slate-600">Started:</span>
                              <span className="ml-2 font-medium">
                                {new Date(task.date_started).toLocaleDateString()}
                              </span>
                            </div>
                          )}
                          {task.date_completed && (
                            <div>
                              <span className="text-slate-600">Completed:</span>
                              <span className="ml-2 font-medium text-green-600">
                                {new Date(task.date_completed).toLocaleDateString()}
                              </span>
                            </div>
                          )}
                          {task.assignee && (
                            <div>
                              <span className="text-slate-600">Assigned to:</span>
                              <span className="ml-2 font-medium">{task.assignee}</span>
                            </div>
                          )}
                        </div>
                        
                        {task.notes && (
                          <p className="text-sm text-slate-600 mb-3 italic">"{task.notes}"</p>
                        )}
                        
                        {task.status !== 'completed' && (isAdmin || isSupervisor) && (
                          <div className="space-y-3 mt-3 pt-3 border-t border-slate-200">
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <Label className="text-xs text-slate-700 mb-1">Date Ordered</Label>
                                <Input
                                  type="date"
                                  value={task.date_ordered || ''}
                                  onChange={async (e) => {
                                    try {
                                      await api.put(`/projects/${projectId}/onsite-tasks/${task.id}`, {
                                        date_ordered: e.target.value
                                      });
                                      loadProjectData();
                                      toast.success('Date ordered updated');
                                    } catch (error) {
                                      toast.error('Failed to update');
                                    }
                                  }}
                                  className="text-sm h-9"
                                />
                              </div>
                              
                              <div>
                                <Label className="text-xs text-slate-700 mb-1">Assignee</Label>
                                <Input
                                  type="text"
                                  placeholder="Assign to..."
                                  value={task.assignee || ''}
                                  onChange={async (e) => {
                                    try {
                                      await api.put(`/projects/${projectId}/onsite-tasks/${task.id}`, {
                                        assignee: e.target.value
                                      });
                                      loadProjectData();
                                      toast.success('Assignee updated');
                                    } catch (error) {
                                      toast.error('Failed to update');
                                    }
                                  }}
                                  className="text-sm h-9"
                                />
                              </div>
                            </div>
                            
                            <div>
                              <Label className="text-xs text-slate-700 mb-1">Notes</Label>
                              <Input
                                type="text"
                                placeholder="Add notes..."
                                value={task.notes || ''}
                                onChange={async (e) => {
                                  try {
                                    await api.put(`/projects/${projectId}/onsite-tasks/${task.id}`, {
                                      notes: e.target.value
                                    });
                                    loadProjectData();
                                    toast.success('Notes updated');
                                  } catch (error) {
                                    toast.error('Failed to update');
                                  }
                                }}
                                className="text-sm h-9"
                              />
                            </div>
                            
                            <Button
                              onClick={async () => {
                                try {
                                  await api.put(`/projects/${projectId}/onsite-tasks/${task.id}`, {
                                    status: 'completed'
                                  });
                                  toast.success('Task completed! Next task started automatically.');
                                  loadProjectData();
                                } catch (error) {
                                  toast.error('Failed to complete task');
                                }
                              }}
                              className="w-full bg-green-600 hover:bg-green-700 h-9"
                            >
                              ✓ Mark as Complete
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
              
              {/* Overall Progress */}
              {project?.onsite_tasks && project.onsite_tasks.length > 0 && (
                <div className="mt-6 pt-6 border-t border-slate-200">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold text-slate-700">Overall Timeline Progress</span>
                    <span className="text-lg font-bold text-blue-600">{project.completion_percentage}%</span>
                  </div>
                  <div className="progress-bar h-3">
                    <div 
                      className="progress-fill bg-gradient-to-r from-blue-500 to-blue-600" 
                      style={{ width: `${project.completion_percentage}%` }}
                    ></div>
                  </div>
                  <div className="flex items-center justify-between mt-2 text-xs text-slate-500">
                    <span>
                      {project.onsite_tasks.filter(t => t.status === 'completed').length} of {project.onsite_tasks.length} tasks completed
                    </span>
                  </div>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Documents Tab */}
          <TabsContent value="documents">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-slate-900">Project Documents</h2>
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
                          data-testid="document-name-input"
                          value={newDocument.name}
                          onChange={(e) => setNewDocument({ ...newDocument, name: e.target.value })}
                          required
                        />
                      </div>
                      <div>
                        <Label>Document Type</Label>
                        <select
                          data-testid="document-type-select"
                          className="w-full px-3 py-2 border border-slate-300 rounded-md"
                          value={newDocument.type}
                          onChange={(e) => setNewDocument({ ...newDocument, type: e.target.value })}
                        >
                          <option value="plan">Plan</option>
                          <option value="permit">Permit</option>
                          <option value="contract">Contract</option>
                          <option value="photo">Photo</option>
                          <option value="report">Report</option>
                        </select>
                      </div>
                      <div>
                        <Label>Upload File</Label>
                        <Input
                          type="file"
                          data-testid="document-file-input"
                          onChange={handleFileUpload}
                          required
                        />
                      </div>
                      <Button type="submit" className="w-full" data-testid="submit-document-button">
                        Upload Document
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

          {/* Inspections Tab */}
          {(isAdmin || isSupervisor) && (
            <TabsContent value="inspections">
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-slate-900">Site Inspections</h2>
                  <Dialog open={showInspectionDialog} onOpenChange={setShowInspectionDialog}>
                    <DialogTrigger asChild>
                      <Button size="sm" data-testid="add-inspection-button">
                        <Plus className="w-4 h-4 mr-2" />
                        New Inspection
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Create Inspection Report</DialogTitle>
                      </DialogHeader>
                      <form onSubmit={handleCreateInspection} className="space-y-4 mt-4">
                        <div>
                          <Label>Inspection Date</Label>
                          <Input
                            type="date"
                            data-testid="inspection-date-input"
                            value={newInspection.date}
                            onChange={(e) => setNewInspection({ ...newInspection, date: e.target.value })}
                            required
                          />
                        </div>
                        <div>
                          <Label>Status</Label>
                          <select
                            data-testid="inspection-status-select"
                            className="w-full px-3 py-2 border border-slate-300 rounded-md"
                            value={newInspection.status}
                            onChange={(e) => setNewInspection({ ...newInspection, status: e.target.value })}
                          >
                            <option value="passed">Passed</option>
                            <option value="failed">Failed</option>
                            <option value="pending_review">Pending Review</option>
                          </select>
                        </div>
                        <div>
                          <Label>Notes</Label>
                          <textarea
                            data-testid="inspection-notes-input"
                            className="w-full px-3 py-2 border border-slate-300 rounded-md"
                            rows="4"
                            value={newInspection.notes}
                            onChange={(e) => setNewInspection({ ...newInspection, notes: e.target.value })}
                            required
                          />
                        </div>
                        <Button type="submit" className="w-full" data-testid="submit-inspection-button">
                          Create Inspection
                        </Button>
                      </form>
                    </DialogContent>
                  </Dialog>
                </div>
                <div className="space-y-4" data-testid="inspections-list">
                  {inspections.length === 0 ? (
                    <p className="text-slate-500 text-center py-8">No inspections yet</p>
                  ) : (
                    inspections.map((inspection) => (
                      <div key={inspection.id} className="border border-slate-200 rounded-lg p-4" data-testid={`inspection-${inspection.id}`}>
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <h3 className="font-semibold text-slate-900">Inspection by {inspection.inspector_name}</h3>
                            <p className="text-sm text-slate-600 mt-1">Date: {inspection.date}</p>
                          </div>
                          <span className={`status-badge status-${inspection.status}`}>
                            {inspection.status.replace('_', ' ')}
                          </span>
                        </div>
                        <p className="text-sm text-slate-700">{inspection.notes}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </TabsContent>
          )}

          {/* Selections Tab */}
          {isCustomer && (
            <TabsContent value="selections">
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-slate-900">My Selections</h2>
                  <Dialog open={showSelectionDialog} onOpenChange={setShowSelectionDialog}>
                    <DialogTrigger asChild>
                      <Button size="sm" data-testid="add-selection-button">
                        <Plus className="w-4 h-4 mr-2" />
                        New Selection
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Submit Selection</DialogTitle>
                      </DialogHeader>
                      <form onSubmit={handleCreateSelection} className="space-y-4 mt-4">
                        <div>
                          <Label>Category</Label>
                          <select
                            data-testid="selection-category-select"
                            className="w-full px-3 py-2 border border-slate-300 rounded-md"
                            value={newSelection.category}
                            onChange={(e) => setNewSelection({ ...newSelection, category: e.target.value })}
                          >
                            <option value="flooring">Flooring</option>
                            <option value="fixtures">Fixtures</option>
                            <option value="colors">Colors</option>
                            <option value="appliances">Appliances</option>
                            <option value="other">Other</option>
                          </select>
                        </div>
                        <div>
                          <Label>Item/Choice</Label>
                          <Input
                            data-testid="selection-item-input"
                            value={newSelection.item}
                            onChange={(e) => setNewSelection({ ...newSelection, item: e.target.value })}
                            required
                          />
                        </div>
                        <div>
                          <Label>Notes</Label>
                          <textarea
                            data-testid="selection-notes-input"
                            className="w-full px-3 py-2 border border-slate-300 rounded-md"
                            rows="3"
                            value={newSelection.notes}
                            onChange={(e) => setNewSelection({ ...newSelection, notes: e.target.value })}
                          />
                        </div>
                        <Button type="submit" className="w-full" data-testid="submit-selection-button">
                          Submit Selection
                        </Button>
                      </form>
                    </DialogContent>
                  </Dialog>
                </div>
                <div className="space-y-4" data-testid="selections-list">
                  {selections.length === 0 ? (
                    <p className="text-slate-500 text-center py-8">No selections yet</p>
                  ) : (
                    selections.map((selection) => (
                      <div key={selection.id} className="border border-slate-200 rounded-lg p-4" data-testid={`selection-${selection.id}`}>
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h3 className="font-semibold text-slate-900 capitalize">{selection.category}</h3>
                            <p className="text-slate-700 mt-1">{selection.item}</p>
                            {selection.notes && <p className="text-sm text-slate-600 mt-2">{selection.notes}</p>}
                          </div>
                          <span className={`status-badge status-${selection.status}`}>
                            {selection.status}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </TabsContent>
          )}

          {/* Variations Tab */}
          <TabsContent value="variations">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-slate-900">Variation Requests</h2>
                <Dialog open={showVariationDialog} onOpenChange={setShowVariationDialog}>
                  <DialogTrigger asChild>
                    <Button size="sm" data-testid="add-variation-button">
                      <Plus className="w-4 h-4 mr-2" />
                      Request Variation
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Request Variation</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleCreateVariation} className="space-y-4 mt-4">
                      <div>
                        <Label>Description</Label>
                        <textarea
                          data-testid="variation-description-input"
                          className="w-full px-3 py-2 border border-slate-300 rounded-md"
                          rows="4"
                          value={newVariation.description}
                          onChange={(e) => setNewVariation({ ...newVariation, description: e.target.value })}
                          required
                        />
                      </div>
                      <div>
                        <Label>Additional Cost ($)</Label>
                        <Input
                          type="number"
                          data-testid="variation-cost-input"
                          value={newVariation.cost}
                          onChange={(e) => setNewVariation({ ...newVariation, cost: parseFloat(e.target.value) })}
                          required
                        />
                      </div>
                      <Button type="submit" className="w-full" data-testid="submit-variation-button">
                        Submit Request
                      </Button>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
              <div className="space-y-4" data-testid="variations-list">
                {variations.length === 0 ? (
                  <p className="text-slate-500 text-center py-8">No variations yet</p>
                ) : (
                  variations.map((variation) => (
                    <div key={variation.id} className="border border-slate-200 rounded-lg p-4" data-testid={`variation-${variation.id}`}>
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <p className="text-slate-700">{variation.description}</p>
                          <p className="text-lg font-semibold text-blue-600 mt-2">
                            ${variation.cost.toLocaleString()}
                          </p>
                        </div>
                        <span className={`status-badge status-${variation.status}`}>
                          {variation.status}
                        </span>
                      </div>
                      {isAdmin && variation.status === 'pending' && (
                        <div className="flex gap-2 mt-3">
                          <Button
                            size="sm"
                            onClick={() => handleUpdateVariation(variation.id, 'approved')}
                            data-testid={`approve-variation-${variation.id}`}
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleUpdateVariation(variation.id, 'rejected')}
                            data-testid={`reject-variation-${variation.id}`}
                          >
                            Reject
                          </Button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}