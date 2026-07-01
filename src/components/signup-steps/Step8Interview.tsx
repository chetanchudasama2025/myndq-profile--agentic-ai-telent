import React from 'react';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Alert, AlertDescription } from '../ui/alert';
import { Calendar as CalendarIcon, Video, Mic, MessageSquare, Share, Code, Info, User } from 'lucide-react';
import { Calendar } from '../ui/calendar';
import { toast } from 'sonner';
import { handleApiError, handleApiErrorWithToast, withErrorHandling } from '../../utils/errorHandler';

interface Step8Props {
  data: any;
  updateData: (data: any) => void;
  onComplete: () => void;
  onBack: () => void;
  onViewProfile?: () => void;
  returnToProfile:boolean
}

export function Step8Interview({ data, updateData, onComplete, onBack, onViewProfile,returnToProfile }: Step8Props) {
  const [showBehavioralPicker, setShowBehavioralPicker] = React.useState(false);
  const [showTechnicalPicker, setShowTechnicalPicker] = React.useState(false);
  const [selectedBehavioralDate, setSelectedBehavioralDate] = React.useState<Date | undefined>(undefined);
  const [selectedTechnicalDate, setSelectedTechnicalDate] = React.useState<Date | undefined>(undefined);

  const handleScheduleInterview = (interviewType: string, selectedDate?: Date) => {
    // In a real implementation, this would open a booking calendar or redirect to scheduling system
    updateData({
      ...data,
      [`${interviewType}InterviewScheduled`]: true,
      [`${interviewType}InterviewBookingId`]: `booking_${Date.now()}`,
      [`${interviewType}InterviewDate`]: selectedDate ? selectedDate.toISOString() : undefined
    });
    toast.success(`${interviewType.charAt(0).toUpperCase() + interviewType.slice(1)} interview scheduled successfully!`);
  };

  const handleStartPracticeInterview = (interviewType: string) => {
    // In a real implementation, this would launch the interview platform
    window.open('#', '_blank'); // Replace with actual interview platform URL
    toast.success(`Starting practice ${interviewType} interview!`);
  };

  return (
    <div className="space-y-8">
      <div className="text-center mb-6">
        <h3 className="mb-2">Interview Scheduling</h3>
        <p className="text-muted-foreground">
          Schedule your interviews to complete your profile and connect with employers.
          Practice interviews are available to help you prepare.
        </p>
      </div>

      {/* Technical Requirements Alert */}
      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          <strong>Technical Requirements:</strong> Interviews require working audio, video, chat, 
          screen sharing, and coding capabilities. Please ensure your device and internet connection 
          support these features for a successful interview experience.
        </AlertDescription>
      </Alert>

      {/* Practice Interview Info */}
      <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <h4 className="text-blue-900 mb-2">🎯 Practice Makes Perfect</h4>
        <p className="text-sm text-blue-800 mb-3">
          You can participate in <strong>3 free practice interviews</strong> before scheduling 
          your final human-in-loop AI interview. Practice interviews help you get familiar 
          with the platform and improve your performance.
        </p>
        <div className="text-xs text-blue-700">
          Practice sessions remaining: {3 - (data.practiceSessionsUsed || 0)} of 3
        </div>
      </div>

      {/* Behavioral Interview */}
      <div className="p-6 border rounded-lg">
        <div className="flex items-center space-x-3 mb-4">
          <div className="p-2 bg-blue-100 rounded-lg">
            <MessageSquare className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <h4>Behavioral Interview</h4>
            <p className="text-sm text-muted-foreground">
              Assessment of soft skills, cultural fit, and past experiences
            </p>
          </div>
        </div>

        {/* Required Capabilities */}
        <div className="mb-6">
          <Label className="mb-3 block">Required Capabilities:</Label>
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="flex items-center space-x-2 text-sm">
              <Video className="w-4 h-4 text-green-600" />
              <span>Video</span>
            </div>
            <div className="flex items-center space-x-2 text-sm">
              <Mic className="w-4 h-4 text-green-600" />
              <span>Audio</span>
            </div>
            <div className="flex items-center space-x-2 text-sm">
              <MessageSquare className="w-4 h-4 text-green-600" />
              <span>Chat</span>
            </div>
            <div className="flex items-center space-x-2 text-sm">
              <Share className="w-4 h-4 text-green-600" />
              <span>Screen Share</span>
            </div>
          </div>
        </div>

        {/* Interview Actions */}
        <div className="space-y-3">
          {!data.behavioralInterviewScheduled && (
            <div className="space-y-3">
              <div className="flex space-x-3">
                <Button 
                  onClick={() => handleStartPracticeInterview('behavioral')}
                  variant="outline"
                  className="flex-1"
                  disabled={(data.practiceSessionsUsed || 0) >= 3}
                >
                  Start Practice Interview
                </Button>
                <Button 
                  onClick={() => {
                    if (!showBehavioralPicker) {
                      setShowBehavioralPicker(true);
                      return;
                    }
                    if (selectedBehavioralDate) {
                      handleScheduleInterview('behavioral', selectedBehavioralDate);
                      setShowBehavioralPicker(false);
                    }
                  }}
                  className="flex-1"
                >
                  <CalendarIcon className="w-4 h-4 mr-2" />
                  Schedule Final Interview
                </Button>
              </div>
              {showBehavioralPicker && !data.behavioralInterviewScheduled && (
                <div className="mt-3 p-3 border rounded-md">
                  <Calendar
                    mode="single"
                    selected={selectedBehavioralDate}
                    onSelect={(date) => {
                      setSelectedBehavioralDate(date);
                      if (date) {
                        setShowBehavioralPicker(false);
                      }
                    }}
                    fromDate={new Date()}
                  />
                  <div className="text-xs text-muted-foreground mt-2">
                    {selectedBehavioralDate ? `Selected: ${selectedBehavioralDate.toDateString()}` : 'Select a date, then click the button to schedule.'}
                  </div>
                </div>
              )}
              {!showBehavioralPicker && selectedBehavioralDate && !data.behavioralInterviewScheduled && (
                <div className="flex items-center justify-between text-xs text-muted-foreground mt-2">
                  <span>Selected: {selectedBehavioralDate.toDateString()}</span>
                  <button className="underline" onClick={() => setShowBehavioralPicker(true)}>Change</button>
                </div>
              )}
              <p className="text-xs text-muted-foreground">
                Practice sessions help you prepare for the final AI-moderated interview
              </p>
            </div>
          )}

          {data.behavioralInterviewScheduled && (
            <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center space-x-2 text-green-800">
                <CalendarIcon className="w-4 h-4" />
                <span className="font-medium">Interview Scheduled</span>
              </div>
              <p className="text-sm text-green-700 mt-1">
                Your behavioral interview has been scheduled. Check your email for confirmation details.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Technical Interview */}
      <div className="p-6 border rounded-lg">
        <div className="flex items-center space-x-3 mb-4">
          <div className="p-2 bg-purple-100 rounded-lg">
            <Code className="w-6 h-6 text-purple-600" />
          </div>
          <div>
            <h4>Technical Interview</h4>
            <p className="text-sm text-muted-foreground">
              Assessment of technical skills, problem-solving, and domain expertise
            </p>
          </div>
        </div>

        {/* Required Capabilities */}
        <div className="mb-6">
          <Label className="mb-3 block">Required Capabilities:</Label>
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="flex items-center space-x-2 text-sm">
              <Video className="w-4 h-4 text-green-600" />
              <span>Video</span>
            </div>
            <div className="flex items-center space-x-2 text-sm">
              <Mic className="w-4 h-4 text-green-600" />
              <span>Audio</span>
            </div>
            <div className="flex items-center space-x-2 text-sm">
              <MessageSquare className="w-4 h-4 text-green-600" />
              <span>Chat</span>
            </div>
            <div className="flex items-center space-x-2 text-sm">
              <Share className="w-4 h-4 text-green-600" />
              <span>Screen Share</span>
            </div>
            <div className="flex items-center space-x-2 text-sm">
              <Code className="w-4 h-4 text-green-600" />
              <span>Coding Environment</span>
            </div>
          </div>
        </div>

        {/* Interview Actions */}
        <div className="space-y-3">
          {!data.technicalInterviewScheduled && (
            <div className="space-y-3">
              <div className="flex space-x-3">
                <Button 
                  onClick={() => handleStartPracticeInterview('technical')}
                  variant="outline"
                  className="flex-1"
                  disabled={(data.practiceSessionsUsed || 0) >= 3}
                >
                  Start Practice Interview
                </Button>
                <Button 
                  onClick={() => {
                    if (!showTechnicalPicker) {
                      setShowTechnicalPicker(true);
                      return;
                    }
                    if (selectedTechnicalDate) {
                      handleScheduleInterview('technical', selectedTechnicalDate);
                      setShowTechnicalPicker(false);
                    }
                  }}
                  className="flex-1"
                >
                  <CalendarIcon className="w-4 h-4 mr-2" />
                  Schedule Final Interview
                </Button>
              </div>
              {showTechnicalPicker && !data.technicalInterviewScheduled && (
                <div className="mt-3 p-3 border rounded-md">
                  <Calendar
                    mode="single"
                    selected={selectedTechnicalDate}
                    onSelect={(date) => {
                      setSelectedTechnicalDate(date);
                      if (date) {
                        setShowTechnicalPicker(false);
                      }
                    }}
                    fromDate={new Date()}
                  />
                  <div className="text-xs text-muted-foreground mt-2">
                    {selectedTechnicalDate ? `Selected: ${selectedTechnicalDate.toDateString()}` : 'Select a date, then click the button to schedule.'}
                  </div>
                </div>
              )}
              {!showTechnicalPicker && selectedTechnicalDate && !data.technicalInterviewScheduled && (
                <div className="flex items-center justify-between text-xs text-muted-foreground mt-2">
                  <span>Selected: {selectedTechnicalDate.toDateString()}</span>
                  <button className="underline" onClick={() => setShowTechnicalPicker(true)}>Change</button>
                </div>
              )}
              <p className="text-xs text-muted-foreground">
                Technical interviews include live coding, system design, and problem-solving
              </p>
            </div>
          )}

          {data.technicalInterviewScheduled && (
            <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center space-x-2 text-green-800">
                <CalendarIcon className="w-4 h-4" />
                <span className="font-medium">Interview Scheduled</span>
              </div>
              <p className="text-sm text-green-700 mt-1">
                Your technical interview has been scheduled. Check your email for confirmation details.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Interview Process Information */}
      <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
        <h4 className="text-amber-900 mb-2">📋 Interview Process</h4>
        <div className="text-sm text-amber-800 space-y-2">
          <p><strong>Practice Interviews:</strong> Unlimited attempts to familiarize yourself with the platform</p>
          <p><strong>Final Interview:</strong> Human-in-loop AI moderated session with real-time evaluation</p>
          <p><strong>Duration:</strong> 45-60 minutes per interview type</p>
          <p><strong>Results:</strong> Detailed feedback and scoring provided within 24 hours</p>
        </div>
      </div>

      {/* Additional Notes */}
      <div>
        <Label htmlFor="additionalInterviewInfo">Additional Notes or Special Accommodations (Optional)</Label>
        <Textarea
          id="additionalInterviewInfo"
          value={data.additionalInterviewInfo || ''}
          onChange={(e) => updateData({ ...data, additionalInterviewInfo: e.target.value })}
          placeholder="Any special accommodations needed, preferred interview times, or other considerations..."
          rows={3}
        />
      </div>

      <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
        <h4 className="text-green-800 mb-2">🎉 Almost Done!</h4>
        <p className="text-sm text-green-700">
          You're about to complete your professional profile setup. Once submitted, 
          you'll be able to connect with employers and start exploring opportunities 
          tailored to your skills and preferences.
        </p>
      </div>

      <div className="space-y-4">
        <div className="flex space-x-4">
          <Button onClick={onBack} variant="outline" className="flex-1" disabled={returnToProfile}>
            Back
          </Button>
          <Button onClick={() => {
            toast.success('Profile setup completed successfully!');
            onComplete();
          }} className="flex-1 bg-gradient-to-r from-[#FF7900] to-[#07A3D1] hover:opacity-90 text-white">
            Complete Profile Setup
          </Button>
        </div>
        
        {onViewProfile && (
          <div className="flex justify-center">
            <Button 
              onClick={onViewProfile} 
              variant="outline" 
              className="w-full max-w-md"
            >
              <User className="w-4 h-4 mr-2" />
              View/Edit Profile
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}