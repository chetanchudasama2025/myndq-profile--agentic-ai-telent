import React, { useState } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Card } from './ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Badge } from './ui/badge';
import { Separator } from './ui/separator';
import { VoiceTextInput } from './VoiceTextInput';
import {
  ArrowLeft,
  Edit,
  Save,
  X,
  Plus,
  Trash2,
  User,
  Briefcase,
  GraduationCap,
  Globe,
  FileText,
  MessageSquare,
  Settings,
  Eye,
  EyeOff,
  ExternalLink,
  Download,
  Share
} from 'lucide-react';

interface ManageProfileProps {
  data: any;
  updateData: (data: any) => void;
  onBack: () => void;
  setJumpState: (step: number) => void;
}

export function ManageProfile({ data, updateData, onBack, setJumpState }: ManageProfileProps) {
  const [activeTab, setActiveTab] = useState('personal');
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [tempData, setTempData] = useState<any>({});

  const startEditing = (section: string) => {
    setEditingSection(section);
    setTempData({ ...data });
  };

  const saveSection = () => {
    updateData(tempData);
    setEditingSection(null);
    setTempData({});
  };

  const cancelEditing = () => {
    setEditingSection(null);
    setTempData({});
  };

  const updateTempData = (newData: any) => {
    setTempData(newData);
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'Present';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short'
    });
  };

  const getCompletionPercentage = () => {
    const fields = [
      data.firstName, data.lastName, data.email, data.phone,
      data.address, data.workAuthorization, data.education?.length,
      data.workExperience?.length, data.narratives?.accomplishments
    ];
    const completed = fields.filter(field => field && field !== '').length;
    return Math.round((completed / fields.length) * 100);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl">Manage Profile</h1>
        <p className="text-muted-foreground">
          View and edit your professional information
        </p>
      </div>
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button onClick={onBack} variant="outline" size="sm">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Signup
          </Button>
        </div>

        <div className="flex items-center space-x-3">
          <div className="text-center pl-3">
            <p className="text-sm text-muted-foreground">Profile Completion</p>
            <div className="flex items-center space-x-2">
              <div className="w-24 h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#FF7900] to-[#07A3D1] rounded-full transition-all"
                  style={{ width: `${getCompletionPercentage()}%` }}
                />
              </div>
              <span className="text-sm font-medium">{getCompletionPercentage()}%</span>
            </div>
          </div>

          <div className="flex space-x-2">
            <Button size="sm" variant="outline">
              <Eye className="w-4 h-4 mr-2" />
              Preview
            </Button>
            <Button size="sm" variant="outline">
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
            <Button size="sm" className="bg-gradient-to-r from-[#FF7900] to-[#07A3D1] hover:opacity-90">
              <Share className="w-4 h-4 mr-2" />
              Share
            </Button>
          </div>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="personal" className="flex items-center">
            <User className="w-4 h-4" />
            <span className="hidden sm:inline">Personal</span>
          </TabsTrigger>
          <TabsTrigger value="experience" className="flex items-center">
            <Briefcase className="w-4 h-4" />
            <span className="hidden sm:inline">Experience</span>
          </TabsTrigger>
          <TabsTrigger value="education" className="flex items-center">
            <GraduationCap className="w-4 h-4" />
            <span className="hidden sm:inline">Education</span>
          </TabsTrigger>
          <TabsTrigger value="connections" className="flex items-center">
            <Globe className="w-4 h-4" />
            <span className="hidden sm:inline">Connections</span>
          </TabsTrigger>
          <TabsTrigger value="narratives" className="flex items-center">
            <MessageSquare className="w-4 h-4" />
            <span className="hidden sm:inline">Stories</span>
          </TabsTrigger>
          <TabsTrigger value="preferences" className="flex items-center">
            <Settings className="w-4 h-4" />
            <span className="hidden sm:inline">Preferences</span>
          </TabsTrigger>
        </TabsList>

        {/* Personal Information Tab */}
        <TabsContent value="personal" className="space-y-6">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h3>Personal Information</h3>
              {editingSection !== 'personal' ? (
                <Button onClick={() => {
                  onBack()
                  setJumpState(1);
                }} size="sm" variant="outline">
                  <Edit className="w-4 h-4 mr-2" />
                  Edit
                </Button>
              ) : (
                <div className="space-x-2">
                  <Button onClick={saveSection} size="sm">
                    <Save className="w-4 h-4 mr-2" />
                    Save
                  </Button>
                  <Button onClick={cancelEditing} size="sm" variant="outline">
                    <X className="w-4 h-4 mr-2" />
                    Cancel
                  </Button>
                </div>
              )}
            </div>

            {/* {editingSection === 'personal' ? (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>First Name</Label>
                  <Input
                    value={tempData.firstName || ''}
                    onChange={(e) => updateTempData({ ...tempData, firstName: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Last Name</Label>
                  <Input
                    value={tempData.lastName || ''}
                    onChange={(e) => updateTempData({ ...tempData, lastName: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Email</Label>
                  <Input
                    type="email"
                    value={tempData.email || ''}
                    onChange={(e) => updateTempData({ ...tempData, email: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Phone</Label>
                  <Input
                    value={tempData.phone || ''}
                    onChange={(e) => updateTempData({ ...tempData, phone: e.target.value })}
                  />
                </div>
                <div className="col-span-2">
                  <Label>Address</Label>
                  <Input
                    value={tempData.address || ''}
                    onChange={(e) => updateTempData({ ...tempData, address: e.target.value })}
                  />
                </div>
              </div>
            ) : ( */}
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <Label className="text-muted-foreground">Name</Label>
                  <p>{data.legalFirstName} {data.legalLastName}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Email</Label>
                  <p>{data.email}</p>
                </div>
              </div>
              <div className="space-y-4">
                <div>
                  <Label className="text-muted-foreground">Phone</Label>
                  <p>{data.cellNumber}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Address</Label>
                  <p>{data.address}</p>
                </div>
              </div>
            </div>
            {/* )} */}
          </Card>

          {/* Employment Verification */}
          <Card className="p-6">
            <h3 className="mb-4">Employment Verification</h3>
            <div className="grid grid-cols-2 gap-6">
              <div>
                <Label className="text-muted-foreground">Work Authorization</Label>
                <p>{data.workAuthorization || 'Not specified'}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">SSN Status</Label>
                <Badge variant="secondary" className="bg-green-100 text-green-800">
                  Verified
                </Badge>
              </div>
            </div>
          </Card>
        </TabsContent>

        {/* Work Experience Tab */}
        <TabsContent value="experience" className="space-y-6">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h3>Work Experience</h3>
              <Button size="sm" variant="outline" onClick={() => {
                
                setJumpState(3);
              }}>
                <Plus className="w-4 h-4 mr-2" />
                Add Experience
              </Button>
            </div>

            <div className="space-y-4">
              {data.workExperience?.map((work: any, index: number) => (
                <div key={work.id} className="p-4 border rounded-lg">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h4>{work.title}</h4>
                      <p className="text-muted-foreground">{work.company} • {work.location}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatDate(work.startDate)} - {formatDate(work.endDate)}
                      </p>
                    </div>
                    <div className="flex space-x-2">
                      <Button size="sm" variant="outline" onClick={() => {
                        
                        setJumpState(3);
                      }}>
                        <Edit className="w-3 h-3" />
                      </Button>
                      <Button size="sm" variant="outline">
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                  <p className="text-sm">{work.summary}</p>
                </div>
              )) || (
                  <div className="text-center py-8 text-muted-foreground">
                    <Briefcase className="w-8 h-8 mx-auto mb-2 text-muted-foreground/50" />
                    <p>No work experience added yet</p>
                  </div>
                )}
            </div>
          </Card>
        </TabsContent>

        {/* Education Tab */}
        <TabsContent value="education" className="space-y-6">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h3>Education</h3>
              <Button size="sm" variant="outline" onClick={() => {
                
                setJumpState(3);
              }}>
                <Plus className="w-4 h-4 mr-2" />
                Add Education
              </Button>
            </div>

            <div className="space-y-4">
              {data.education?.map((edu: any, index: number) => (
                <div key={edu.id} className="p-4 border rounded-lg">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h4>{edu.courseType}</h4>
                      <p className="text-muted-foreground">{edu.organization} • {edu.location}</p>
                      <p className="text-sm text-muted-foreground">
                        {edu.topics} • {edu.yearCompleted}
                      </p>
                    </div>
                    <div className="flex space-x-2">
                      <Button size="sm" variant="outline" onClick={() => {
                        
                        setJumpState(3);
                      }}>
                        <Edit className="w-3 h-3" />
                      </Button>
                      <Button size="sm" variant="outline">
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                  {edu.narrative && (
                    <p className="text-sm">{edu.narrative}</p>
                  )}
                </div>
              )) || (
                  <div className="text-center py-8 text-muted-foreground">
                    <GraduationCap className="w-8 h-8 mx-auto mb-2 text-muted-foreground/50" />
                    <p>No education added yet</p>
                  </div>
                )}
            </div>
          </Card>
        </TabsContent>

        {/* Professional Connections Tab */}
        <TabsContent value="connections" className="space-y-6">
          <Card className="p-6">
            <h3 className="mb-6">Professional Connections</h3>

            <div className="space-y-6">
              {/* Connected Platforms */}
              <div>
                <Label className="mb-3 block">Connected Platforms</Label>
                <div className="grid grid-cols-2 gap-4">
                  {Object.entries(data.connections || {}).map(([platform, info]: [string, any]) => (
                    <div key={platform} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-blue-100 rounded-lg"></div>
                        <div>
                          <p className="font-medium capitalize">{platform}</p>
                          {info.connected && (
                            <Badge variant="secondary" className="bg-green-100 text-green-800">
                              Connected
                            </Badge>
                          )}
                        </div>
                      </div>
                      <Button size="sm" variant="outline">
                        <ExternalLink className="w-3 h-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Custom URLs */}
              <div>
                <Label className="mb-3 block">Professional URLs</Label>
                <div className="space-y-2">
                  {data.customUrls?.map((url: any) => (
                    <div key={url.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium">{url.label}</p>
                        <p className="text-sm text-blue-600">{url.url}</p>
                      </div>
                      <div className="flex space-x-2">
                        <Button size="sm" variant="outline">
                          <Edit className="w-3 h-3" />
                        </Button>
                        <Button size="sm" variant="outline">
                          <ExternalLink className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  )) || (
                      <p className="text-muted-foreground">No URLs added yet</p>
                    )}
                </div>
              </div>

              {/* Uploaded Documents */}
              <div>
                <Label className="mb-3 block">Documents</Label>
                <div className="space-y-2">
                  {data.uploadedDocuments?.map((doc: any) => (
                    <div key={doc.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center space-x-3">
                        <FileText className="w-5 h-5 text-blue-600" />
                        <div>
                          <p className="font-medium">{doc.name}</p>
                          <p className="text-sm text-muted-foreground">
                            Uploaded via {doc.method} • {new Date(doc.uploadedAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <Button size="sm" variant="outline">
                          <Eye className="w-3 h-3" />
                        </Button>
                        <Button size="sm" variant="outline">
                          <Download className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  )) || (
                      <p className="text-muted-foreground">No documents uploaded yet</p>
                    )}
                </div>
              </div>
            </div>
          </Card>
        </TabsContent>

        {/* Narratives Tab */}
        <TabsContent value="narratives" className="space-y-6">
          <Card className="p-6">
            <h3 className="mb-6">Professional Stories</h3>

            <div className="space-y-6">
              {/* Accomplishments */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <Label>Accomplishments & Honors</Label>
                  <Button size="sm" variant="outline" onClick={() => {
                    
                    setJumpState(5);
                  }}>
                    <Edit className="w-3 h-3" />
                  </Button>
                </div>
                <div className="p-4 bg-muted/50 rounded-lg">
                  <p className="text-sm">
                    {data.narratives?.accomplishments || 'No accomplishments added yet.'}
                  </p>
                </div>
              </div>

              {/* Personal Interests */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <Label>Personal Interests & Hobbies</Label>
                  <Button size="sm" variant="outline" onClick={() => {
                    
                    setJumpState(5);
                  }}>
                    <Edit className="w-3 h-3" />
                  </Button>
                </div>
                <div className="p-4 bg-muted/50 rounded-lg">
                  <p className="text-sm">
                    {data.narratives?.personalInterests || 'No interests added yet.'}
                  </p>
                </div>
              </div>

              {/* Additional Stories */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <Label>Additional Professional Stories</Label>
                  <Button size="sm" variant="outline" onClick={() => {
                    
                    setJumpState(5);
                  }}>
                    <Plus className="w-3 h-3 mr-2" />
                    Add Story
                  </Button>
                </div>
                <div className="space-y-3">
                  {data.additionalStories?.map((story: any) => (
                    <div key={story.id} className="p-4 border rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <h4>{story.title}</h4>
                        <div className="flex space-x-2">
                          <Button size="sm" variant="outline" onClick={() => {
                            
                            setJumpState(5);
                          }}>
                            <Edit className="w-3 h-3" />
                          </Button>
                          <Button size="sm" variant="outline">
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                      <p className="text-sm">{story.content}</p>
                    </div>
                  )) || (
                      <p className="text-muted-foreground">No additional stories added yet.</p>
                    )}
                </div>
              </div>
            </div>
          </Card>
        </TabsContent>

        {/* Work Preferences Tab */}
        <TabsContent value="preferences" className="space-y-6">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h3>Work Preferences</h3>
              <Button size="sm" variant="outline" onClick={() => {
                setJumpState(6);
              }}>
                <Edit className="w-4 h-4 mr-2" />
                Edit
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <Label className="text-muted-foreground">Salary Range</Label>
                  <p>${data.minSalary?.toLocaleString()} - ${data.maxSalary?.toLocaleString()}</p>
                </div>

                <div>
                  <Label className="text-muted-foreground">Work Environment</Label>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {Object.entries(data.workEnvironments || {})
                      .filter(([_, selected]) => selected)
                      .map(([env, _]) => (
                        <Badge key={env} variant="secondary">{env}</Badge>
                      ))}
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <Label className="text-muted-foreground">Work Types</Label>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {Object.entries(data.workTypes || {})
                      .filter(([_, selected]) => selected)
                      .map(([type, _]) => (
                        <Badge key={type} variant="secondary">{type}</Badge>
                      ))}
                  </div>
                </div>

                <div>
                  <Label className="text-muted-foreground">Travel Preferences</Label>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {Object.entries(data.travelPreferences || {})
                      .filter(([_, selected]) => selected)
                      .map(([pref, _]) => (
                        <Badge key={pref} variant="secondary">{pref}</Badge>
                      ))}
                  </div>
                </div>
              </div>
            </div>

            {data.rolesInterested && (
              <div className="mt-6">
                <Label className="text-muted-foreground">Roles of Interest</Label>
                <p className="mt-2">{data.rolesInterested}</p>
              </div>
            )}
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}