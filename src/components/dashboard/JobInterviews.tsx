import React, { useState } from 'react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Alert, AlertDescription } from '../ui/alert';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../ui/dialog';
import {
  Calendar,
  Clock,
  MapPin,
  Building2,
  Video,
  Phone,
  Mail,
  FileText,
  CheckCircle,
  Star,
  TrendingUp,
  AlertCircle,
  ExternalLink,
  ArrowLeft,
  Info,
  Shield,
  Award,
  Briefcase
} from 'lucide-react';

interface JobInterviewsProps {
  data: any;
  updateData: (data: any) => void;
  onBack: () => void;
}

interface Interview {
  id: string;
  jobTitle: string;
  company: string;
  companyLogo?: string;
  date: string;
  time: string;
  duration: number;
  type: 'video' | 'phone' | 'in-person';
  location?: string;
  interviewers: string[];
  stage: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  notes?: string;
  score?: number;
  feedback?: string;
  meetingLink?: string;
  contactEmail?: string;
  contactPhone?: string;
}

// Mock data for scheduled interviews
const scheduledInterviews: Interview[] = [
  {
    id: '1',
    jobTitle: 'Senior Software Engineer',
    company: 'TechCorp Inc.',
    date: '2025-10-15',
    time: '10:00 AM',
    duration: 60,
    type: 'video',
    interviewers: ['Sarah Johnson (Engineering Manager)', 'Mike Chen (Tech Lead)'],
    stage: 'Technical Round 2',
    status: 'scheduled',
    meetingLink: 'https://meet.google.com/abc-defg-hij',
    contactEmail: 'sarah.johnson@techcorp.com',
    notes: 'Bring questions about the tech stack and team structure. Review system design concepts.'
  },
  {
    id: '2',
    jobTitle: 'Product Manager',
    company: 'InnovateCo',
    date: '2025-10-18',
    time: '2:00 PM',
    duration: 45,
    type: 'phone',
    interviewers: ['Emma Davis (Director of Product)'],
    stage: 'Initial Screening',
    status: 'scheduled',
    contactPhone: '+1 (555) 234-5678',
    contactEmail: 'emma.davis@innovateco.com',
    notes: 'Discuss previous PM experience and familiarity with agile methodologies.'
  },
  {
    id: '3',
    jobTitle: 'Full Stack Developer',
    company: 'StartupXYZ',
    date: '2025-10-22',
    time: '11:30 AM',
    duration: 90,
    type: 'in-person',
    location: '123 Tech Street, San Francisco, CA 94105',
    interviewers: ['Alex Rodriguez (CTO)', 'Jamie Lee (Senior Developer)', 'Taylor Morgan (HR Manager)'],
    stage: 'Final Round',
    status: 'scheduled',
    contactEmail: 'alex.rodriguez@startupxyz.com',
    notes: 'On-site interview including technical assessment, team lunch, and culture fit discussion.'
  }
];

// Mock data for completed interviews
const completedInterviews: Interview[] = [
  {
    id: '4',
    jobTitle: 'Frontend Developer',
    company: 'DesignHub',
    date: '2025-09-28',
    time: '3:00 PM',
    duration: 60,
    type: 'video',
    interviewers: ['Chris Park (Lead Designer)', 'Pat Rivera (Engineering Manager)'],
    stage: 'Technical Round 1',
    status: 'completed',
    score: 88,
    feedback: 'Strong technical skills and good communication. Demonstrated excellent problem-solving abilities during the coding challenge. Team felt you would be a great fit.',
    meetingLink: 'https://zoom.us/j/123456789'
  },
  {
    id: '5',
    jobTitle: 'DevOps Engineer',
    company: 'CloudFirst',
    date: '2025-09-20',
    time: '10:00 AM',
    duration: 75,
    type: 'video',
    interviewers: ['Jordan Smith (Director of Infrastructure)'],
    stage: 'Technical Deep Dive',
    status: 'completed',
    score: 92,
    feedback: 'Exceptional knowledge of containerization and CI/CD pipelines. Very impressed with your experience scaling production systems. Moving forward to final round.',
    meetingLink: 'https://meet.google.com/xyz-abcd-efg'
  },
  {
    id: '6',
    jobTitle: 'Backend Engineer',
    company: 'DataSystems Co',
    date: '2025-09-15',
    time: '1:00 PM',
    duration: 45,
    type: 'phone',
    interviewers: ['Sam Wilson (Technical Recruiter)'],
    stage: 'Initial Screening',
    status: 'completed',
    score: 75,
    feedback: 'Good foundational knowledge. Would like to see more experience with distributed systems. Proceeding with technical assessment.',
    contactPhone: '+1 (555) 987-6543'
  }
];

export function JobInterviews({ data, updateData, onBack }: JobInterviewsProps) {
  const [selectedTab, setSelectedTab] = useState('scheduled');
  const [selectedInterview, setSelectedInterview] = useState<Interview | null>(null);
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);

  const handleViewDetails = (interview: Interview) => {
    setSelectedInterview(interview);
    setShowDetailsDialog(true);
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'video':
        return <Video className="w-4 h-4" />;
      case 'phone':
        return <Phone className="w-4 h-4" />;
      case 'in-person':
        return <MapPin className="w-4 h-4" />;
      default:
        return <Calendar className="w-4 h-4" />;
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'video':
        return 'Video Call';
      case 'phone':
        return 'Phone Call';
      case 'in-person':
        return 'In-Person';
      default:
        return type;
    }
  };

  const renderInterviewCard = (interview: Interview) => (
    <Card
      key={interview.id}
      className="hover:shadow-md transition-shadow cursor-pointer"
      onClick={() => handleViewDetails(interview)}
    >
      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-lg">{interview.jobTitle}</h3>
              {interview.status === 'completed' && interview.score && interview.score >= 85 && (
                <Badge className="bg-gradient-to-r from-[#FF7900] to-[#07A3D1] text-white">
                  <Star className="w-3 h-3 mr-1" />
                  Top Performer
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Building2 className="w-4 h-4" />
              <span>{interview.company}</span>
              <span>•</span>
              <Badge variant="outline">{interview.stage}</Badge>
            </div>
          </div>
          {interview.status === 'completed' && interview.score && (
            <div className="ml-4 text-center">
              <div className="text-2xl bg-gradient-to-r from-[#FF7900] to-[#07A3D1] bg-clip-text text-transparent">
                {interview.score}
              </div>
              <div className="text-xs text-muted-foreground">Score</div>
            </div>
          )}
        </div>

        <div className="space-y-2 mb-4">
          <div className="flex items-center gap-2 text-sm">
            <Calendar className="w-4 h-4 text-muted-foreground" />
            <span>{new Date(interview.date).toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Clock className="w-4 h-4 text-muted-foreground" />
            <span>{interview.time} ({interview.duration} minutes)</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            {getTypeIcon(interview.type)}
            <span>{getTypeLabel(interview.type)}</span>
            {interview.type === 'in-person' && interview.location && (
              <>
                <span>•</span>
                <span className="text-muted-foreground">{interview.location}</span>
              </>
            )}
          </div>
        </div>

        {interview.interviewers.length > 0 && (
          <div className="mb-4">
            <p className="text-xs text-muted-foreground mb-1">Interviewers:</p>
            <div className="flex flex-wrap gap-1">
              {interview.interviewers.map((interviewer, idx) => (
                <Badge key={idx} variant="secondary" className="text-xs">
                  {interviewer}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {interview.status === 'scheduled' && interview.notes && (
          <Alert className="mb-4 bg-[#FF7900]/5 border-[#FF7900]/20">
            <Info className="h-4 w-4 text-[#FF7900]" />
            <AlertDescription className="text-sm">
              {interview.notes}
            </AlertDescription>
          </Alert>
        )}

        {interview.status === 'completed' && interview.feedback && (
          <div className="mb-4 p-3 bg-muted/50 rounded-lg">
            <p className="text-xs text-muted-foreground mb-1">Feedback:</p>
            <p className="text-sm">{interview.feedback}</p>
          </div>
        )}

        <div className="flex items-center justify-between pt-4 border-t border-border">
          <Button variant="outline" size="sm">
            View Details
            <ExternalLink className="w-3 h-3 ml-2" />
          </Button>
          {interview.status === 'scheduled' && interview.meetingLink && (
            <Button
              size="sm"
              className="bg-gradient-to-r from-[#FF7900] to-[#07A3D1] hover:opacity-90"
              onClick={(e) => {
                e.stopPropagation();
                window.open(interview.meetingLink, '_blank');
              }}
            >
              <Video className="w-3 h-3 mr-2" />
              Join Meeting
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-10">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button variant="ghost" size="sm" onClick={onBack}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              <div>
                <div className="flex items-center gap-3">
                  <h1 className="text-2xl">Job Interviews</h1>
                  <Badge className="bg-gradient-to-r from-[#FF7900] to-[#07A3D1] text-white">
                    <Shield className="w-3 h-3 mr-1" />
                    By Invite Only
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">Manage your scheduled and completed job interviews</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-8 max-w-7xl">
        {/* Info Alert */}
        <Alert className="mb-6 border-[#07A3D1]/20 bg-[#07A3D1]/5">
          <Info className="h-4 w-4 text-[#07A3D1]" />
          <AlertDescription>
            <span className="block mb-1">This feature is available by invitation only for employers who have invited you to interview.</span>
            <span className="block text-sm">Interviews will appear here automatically when employers schedule them through the myndQ platform.</span>
          </AlertDescription>
        </Alert>

        {/* Stats Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="border-2 bg-gradient-to-br from-[#FF7900]/5 to-transparent">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm">Upcoming Interviews</CardTitle>
              <Calendar className="h-4 w-4 text-[#FF7900]" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl bg-gradient-to-r from-[#FF7900] to-[#07A3D1] bg-clip-text text-transparent">
                {scheduledInterviews.length}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Scheduled this month
              </p>
            </CardContent>
          </Card>

          <Card className="border-2 bg-gradient-to-br from-[#07A3D1]/5 to-transparent">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm">Completed Interviews</CardTitle>
              <CheckCircle className="h-4 w-4 text-[#07A3D1]" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl bg-gradient-to-r from-[#FF7900] to-[#07A3D1] bg-clip-text text-transparent">
                {completedInterviews.length}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Total completed
              </p>
            </CardContent>
          </Card>

          <Card className="border-2 bg-gradient-to-br from-green-500/5 to-transparent">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm">Average Score</CardTitle>
              <TrendingUp className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl text-green-600">
                {completedInterviews.length > 0
                  ? Math.round(completedInterviews.reduce((sum, i) => sum + (i.score || 0), 0) / completedInterviews.length)
                  : 0}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Across all interviews
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Tabs for Scheduled and Completed */}
        <Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 max-w-md">
            <TabsTrigger value="scheduled" className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Scheduled ({scheduledInterviews.length})
            </TabsTrigger>
            <TabsTrigger value="completed" className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4" />
              Completed ({completedInterviews.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="scheduled" className="space-y-4">
            {scheduledInterviews.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center">
                  <Calendar className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
                  <h3 className="text-lg mb-2">No Scheduled Interviews</h3>
                  <p className="text-muted-foreground text-sm">
                    When employers invite you to interview, they will appear here.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {scheduledInterviews.map(interview => renderInterviewCard(interview))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="completed" className="space-y-4">
            {completedInterviews.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center">
                  <CheckCircle className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
                  <h3 className="text-lg mb-2">No Completed Interviews</h3>
                  <p className="text-muted-foreground text-sm">
                    Your completed interviews and feedback will appear here.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {completedInterviews.map(interview => renderInterviewCard(interview))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Interview Details Dialog */}
      {selectedInterview && (
        <Dialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-[#FF7900]" />
                {selectedInterview.jobTitle}
              </DialogTitle>
              <DialogDescription>
                {selectedInterview.company} • {selectedInterview.stage}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-6 py-4">
              {/* Interview Details */}
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                  <Calendar className="w-5 h-5 text-[#FF7900]" />
                  <div>
                    <p className="text-sm">Date & Time</p>
                    <p className="text-sm text-muted-foreground">
                      {new Date(selectedInterview.date).toLocaleDateString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })} at {selectedInterview.time}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                  <Clock className="w-5 h-5 text-[#07A3D1]" />
                  <div>
                    <p className="text-sm">Duration</p>
                    <p className="text-sm text-muted-foreground">{selectedInterview.duration} minutes</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                  {getTypeIcon(selectedInterview.type)}
                  <div className="flex-1">
                    <p className="text-sm">Interview Type</p>
                    <p className="text-sm text-muted-foreground">{getTypeLabel(selectedInterview.type)}</p>
                    {selectedInterview.type === 'in-person' && selectedInterview.location && (
                      <p className="text-sm text-muted-foreground mt-1">
                        <MapPin className="w-3 h-3 inline mr-1" />
                        {selectedInterview.location}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Interviewers */}
              {selectedInterview.interviewers.length > 0 && (
                <div>
                  <h4 className="text-sm mb-2">Interview Panel</h4>
                  <div className="space-y-2">
                    {selectedInterview.interviewers.map((interviewer, idx) => (
                      <div key={idx} className="flex items-center gap-2 p-2 bg-muted/30 rounded">
                        <Award className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm">{interviewer}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Contact Information */}
              {(selectedInterview.contactEmail || selectedInterview.contactPhone) && (
                <div>
                  <h4 className="text-sm mb-2">Contact Information</h4>
                  <div className="space-y-2">
                    {selectedInterview.contactEmail && (
                      <div className="flex items-center gap-2 text-sm">
                        <Mail className="w-4 h-4 text-muted-foreground" />
                        <a href={`mailto:${selectedInterview.contactEmail}`} className="text-[#07A3D1] hover:underline">
                          {selectedInterview.contactEmail}
                        </a>
                      </div>
                    )}
                    {selectedInterview.contactPhone && (
                      <div className="flex items-center gap-2 text-sm">
                        <Phone className="w-4 h-4 text-muted-foreground" />
                        <a href={`tel:${selectedInterview.contactPhone}`} className="text-[#07A3D1] hover:underline">
                          {selectedInterview.contactPhone}
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Notes */}
              {selectedInterview.notes && (
                <div>
                  <h4 className="text-sm mb-2">Interview Notes</h4>
                  <Alert className="bg-[#FF7900]/5 border-[#FF7900]/20">
                    <Info className="h-4 w-4 text-[#FF7900]" />
                    <AlertDescription className="text-sm">
                      {selectedInterview.notes}
                    </AlertDescription>
                  </Alert>
                </div>
              )}

              {/* Score and Feedback */}
              {selectedInterview.status === 'completed' && (
                <>
                  {selectedInterview.score && (
                    <div>
                      <h4 className="text-sm mb-2">Performance Score</h4>
                      <div className="flex items-center gap-4 p-4 bg-gradient-to-br from-[#FF7900]/10 to-[#07A3D1]/10 rounded-lg border border-[#FF7900]/20">
                        <div className="text-4xl bg-gradient-to-r from-[#FF7900] to-[#07A3D1] bg-clip-text text-transparent">
                          {selectedInterview.score}
                        </div>
                        <div className="flex-1">
                          <p className="text-sm text-muted-foreground">
                            {selectedInterview.score >= 90 ? 'Excellent Performance!' :
                              selectedInterview.score >= 80 ? 'Strong Performance' :
                                selectedInterview.score >= 70 ? 'Good Performance' : 'Room for Improvement'}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {selectedInterview.feedback && (
                    <div>
                      <h4 className="text-sm mb-2">Interviewer Feedback</h4>
                      <div className="p-4 bg-muted/50 rounded-lg">
                        <p className="text-sm">{selectedInterview.feedback}</p>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setShowDetailsDialog(false)}>
                Close
              </Button>
              {selectedInterview.status === 'scheduled' && selectedInterview.meetingLink && (
                <Button
                  className="bg-gradient-to-r from-[#FF7900] to-[#07A3D1] hover:opacity-90"
                  onClick={() => {
                    window.open(selectedInterview.meetingLink, '_blank');
                    setShowDetailsDialog(false);
                  }}
                >
                  <Video className="w-4 h-4 mr-2" />
                  Join Meeting
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
