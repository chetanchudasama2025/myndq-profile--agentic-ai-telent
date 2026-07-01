import React, { useState, useRef } from 'react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Textarea } from '../ui/textarea';
import { VoiceTextInput } from '../VoiceTextInput';
import { Plus, Trash2, Wand2, Loader2, CheckCircle2, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { handleApiError, handleApiErrorWithToast, withErrorHandling } from '../../utils/errorHandler';
import { capitalizeFirst } from '../../utils/string';
import { ResumeUpload } from '../ResumeUpload';
import { StandaloneSearchBox, useJsApiLoader } from '@react-google-maps/api';

interface Step3Props {
  data: any;
  updateData: (data: any) => void;
  onNext: () => void;
  onBack: () => void;
  returnToProfile: boolean
}

interface Education {
  id: string;
  organization: string;
  location: string;
  courseType: string;
  topics: string;
  yearCompleted: string;
  narrative?: string;
  status?: 'In Progress' | 'Completed';
}

interface WorkExperience {
  id: string;
  company: string;
  title: string;
  location: string;
  startDate: string;
  endDate: string;
  summary: string;
  isCurrent: boolean;
}

export function Step3Demographics({ data, updateData, onNext, onBack, returnToProfile }: Step3Props) {
  const apiBase = (import.meta as any).env?.VITE_API_BASE_URL || "https://myndq-profile-backend.vercel.app";
  const [education, setEducation] = useState<Education[]>(data.education || []);
  const [workExperience, setWorkExperience] = useState<WorkExperience[]>(data.workExperience || []);
  const [generatingContent, setGeneratingContent] = useState<{ [key: string]: boolean }>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [parsedDataAdded, setParsedDataAdded] = useState(false);
  const [parsedDataCount, setParsedDataCount] = useState({ education: 0, workExperience: 0 });

  // Sync local state when parent data changes (e.g., from resume parsing in Step4)
  React.useEffect(() => {
    let educationChanged = false;
    let workExperienceChanged = false;
    
    if (data.education && JSON.stringify(data.education) !== JSON.stringify(education)) {
      setEducation(data.education);
      educationChanged = true;
    }
    if (data.workExperience && JSON.stringify(data.workExperience) !== JSON.stringify(workExperience)) {
      setWorkExperience(data.workExperience);
      workExperienceChanged = true;
    }
    
    // Show notification if data was updated from external source (like resume parsing)
    if (educationChanged || workExperienceChanged) {
      const educationCount = data.education?.length || 0;
      const workExperienceCount = data.workExperience?.length || 0;
      if (educationCount > 0 || workExperienceCount > 0) {
        setParsedDataAdded(true);
        setParsedDataCount({ education: educationCount, workExperience: workExperienceCount });
        toast.success(`Data updated! ${educationCount} education entries and ${workExperienceCount} work experience entries loaded.`);
      }
    }
  }, [data.education, data.workExperience, education, workExperience]);

  // Google Maps API setup
  const { isLoaded } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: (import.meta as any).env?.VITE_GOOGLEMAPS_API_KEY || 'AIzaSyDZvklUe9yhtZqSfTCLPoPzqd0p85zL4Sg',
    libraries: ['places'],
  });

  // Refs for search boxes
  const educationLocationRefs = useRef<{ [key: string]: any }>({});
  const workLocationRefs = useRef<{ [key: string]: any }>({});

  const isFutureDate = (dateString: string): boolean => {
    if (!dateString) return false;
    const inputDate = new Date(dateString);
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    return inputDate > today;
  };

  const calculateEducationStatus = (yearCompleted: string): 'In Progress' | 'Completed' => {
    if (!yearCompleted) return 'In Progress';
    const completionDate = new Date(`${yearCompleted}-12-31`);
    const today = new Date();
    return completionDate > today ? 'In Progress' : 'Completed';
  };

  // Character validation functions
  const validateCharacterLimit = (text: string, maxLength: number = 5000): boolean => {
    return text.length <= maxLength;
  };

  const getCharacterCount = (text: string): number => {
    return text ? text.length : 0;
  };

  const getRemainingCharacters = (text: string, maxLength: number = 5000): number => {
    return maxLength - getCharacterCount(text);
  };

  const generateAIContent = async (
    type: 'narrative' | 'summary',
    id: string,
    contextData: any,
    existingText: string = ''
  ) => {

    setGeneratingContent((prev) => ({ ...prev, [`${type}_${id}`]: true }));

    try {
      const GEMINI_API_KEY = (import.meta as any).env?.VITE_GEMINI_API_KEY || "AIzaSyCXjXCkQjwraFvXM2NzPqYAibffcIpDsUU";

      const MODEL_NAME = "gemini-2.0-flash";

      let prompt = '';

      if (type === 'narrative') {
        prompt = `
      You are a professional career writer helping a user describe their education background.
      
      Education Context:
      ${JSON.stringify(contextData, null, 2)}
      
      Before writing:
      - Match all date formats to 'MM-DD-YYYY'. If any date is missing the day (DD), default it to '01'.
      - For courseType, match to the closest predefined value: "bachelor's", "master's", "certificate", etc.
      
      Now write a compelling, professional narrative (2–3 paragraphs, 150–200 words) in the first person
      that describes their learning journey, key skills, and professional growth from this education experience.
      Avoid repetition, keep it authentic, and ensure the writing feels natural and specific.
        `;
      } else if (type === 'summary') {
        prompt = `
      You are a professional career writer helping a user describe their work experience.
      
      Work Experience Context:
      ${JSON.stringify(contextData, null, 2)}
      
      Before writing:
      - Match all date formats to 'MM-DD-YYYY'. If any date is missing the day (DD), default it to '01'.
      - For position titles or job types, select the best fit from predefined role categories.
      
      Write a compelling professional summary (2–3 paragraphs, 150–200 words) in the first person
      that highlights their achievements, impact, and leadership qualities.
      Make it sound confident, concise, and achievement-oriented.
        `;
      }

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [{ text: prompt }],
              },
            ],
            generationConfig: {
              temperature: 0.7,
              topK: 40,
              topP: 0.95,
              maxOutputTokens: 400, // Reduced to ensure under 500 characters
            },
          }),
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`❌ Gemini API error: ${response.status} - ${errorText}`);
        throw new Error(`Gemini API failed: ${response.status}`);
      }

      const data = await response.json();

      const generatedText = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

      if (!generatedText) {
        console.error("⚠️ No content generated. Full response:", data);
        throw new Error("No generated text received from Gemini.");
      }

      if (type === 'narrative') {
        updateEducation(id, 'narrative', generatedText);
      } else {
        updateWorkExperience(id, 'summary', generatedText);
      }

    } catch (error) {
      console.error("Error generating AI content:", error);
    } finally {
      setGeneratingContent((prev) => ({ ...prev, [`${type}_${id}`]: false }));
    }
  };

  const addEducation = () => {
    const newEducation: Education = {
      id: Date.now().toString(),
      organization: '',
      location: '',
      courseType: '',
      topics: '',
      yearCompleted: '',
      narrative: '',
      status: 'In Progress'
    };
    const updated = [...education, newEducation];
    setEducation(updated);
    updateData({ ...data, education: updated });
  };

  const updateEducation = (id: string, field: keyof Education, value: string) => {
    // Validate character limit for narrative field
    if (field === 'narrative' && !validateCharacterLimit(value)) {
      toast.error('Narrative cannot exceed 5000 characters');
      return;
    }

    const updated = education.map(edu => {
      if (edu.id === id) {
        const updatedEdu = { ...edu, [field]: value };
        if (field === 'yearCompleted') {
          updatedEdu.status = calculateEducationStatus(value);
        }
        return updatedEdu;
      }
      return edu;
    });
    setEducation(updated);
    updateData({ ...data, education: updated });
  };

  const removeEducation = (id: string) => {
    const updated = education.filter(edu => edu.id !== id);
    setEducation(updated);
    updateData({ ...data, education: updated });
  };

  const addWorkExperience = () => {
    const newWork: WorkExperience = {
      id: Date.now().toString(),
      company: '',
      title: '',
      location: '',
      startDate: '',
      endDate: '',
      summary: '',
      isCurrent: false
    };
    const updated = [...workExperience, newWork];
    setWorkExperience(updated);
    updateData({ ...data, workExperience: updated });
  };

  const updateWorkExperience = (id: string, field: keyof WorkExperience, value: string | boolean) => {
    // Validate character limit for summary field
    if (field === 'summary' && typeof value === 'string' && !validateCharacterLimit(value)) {
      toast.error('Summary cannot exceed 5000 characters');
      return;
    }

    const updated = workExperience.map(work => {
      if (work.id === id) {
        const updatedWork = { ...work, [field]: value };
        if (field === 'isCurrent' && value === true) {
          updatedWork.endDate = '';
        }
        return updatedWork;
      }
      return work;
    });
    setWorkExperience(updated);
    updateData({ ...data, workExperience: updated });
  };

  const removeWorkExperience = (id: string) => {
    const updated = workExperience.filter(work => work.id !== id);
    setWorkExperience(updated);
    updateData({ ...data, workExperience: updated });
  };

  const canProceed = () => {
    if (education.length === 0 || workExperience.length === 0) return false;

    const educationValid = education.every(edu =>
      edu.organization && edu.courseType && edu.topics && edu.yearCompleted
    );

    const workExperienceValid = workExperience.every(work => {
      const hasRequiredFields = work.company && work.title && work.startDate;
      const hasEndDateOrCurrent = work.isCurrent || work.endDate;
      return hasRequiredFields && hasEndDateOrCurrent;
    });

    return educationValid && workExperienceValid;
  };

  const submitEducationExperience = async (): Promise<void> => {
    setSaving(true);
    setSaveError(null);
    try {
      const eduPayload = education.map((e) => {
        const computedStatus = calculateEducationStatus(e.yearCompleted); // 'In Progress' | 'Completed'
        const backendStatus = computedStatus === 'In Progress' ? 'in progress' : 'completed';
        const endDate = computedStatus === 'Completed' && e.yearCompleted ? `${e.yearCompleted}-12-31` : '';
        return {
          institution: e.organization,
          degree: e.courseType,
          field_of_study: e.topics,
          year: e.yearCompleted,
          gpa: undefined,
          location: e.location,
          description: e.narrative || '',
          is_current: computedStatus === 'In Progress',
          status: backendStatus,
        };
      });

      const workPayload = workExperience.map((w) => ({
        company: w.company,
        position: w.title,
        start_date: w.startDate || '',
        end_date: w.isCurrent ? '' : (w.endDate || ''),
        description: w.summary || '',
        is_current: w.isCurrent,
        location: w.location || '',
        achievements: [],
      }));

      let res: Response;

      if (resumeFile) {
        const formData = new FormData();
        formData.append('education', JSON.stringify(eduPayload));
        formData.append('work_experience', JSON.stringify(workPayload));
        formData.append('resume', resumeFile);

        res = await fetch(`${apiBase}/api/profile/step/education-experience`, {
          method: 'PUT',
          credentials: 'include',
          body: formData,
        });
      } else {
        const payload: any = {
          education: eduPayload,
          work_experience: workPayload
        };

        // Include existing resume URL if available
        if (data?.resumeUrl) {
          payload.resume_url = data.resumeUrl;
        }

        res = await fetch(`${apiBase}/api/profile/step/education-experience`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(payload),
        });
      }

      if (!res.ok) {
        const errorMessage = await handleApiError(res, 'Failed to save education & experience');
        throw new Error(errorMessage);
      }

      // Try to capture resume URL from response so it persists without full refresh
      try {
        const json = await res.json().catch(() => null);
        const resumeUrlFromResponse =
          json?.resume_url ||
          json?.data?.resume_url ||
          json?.data?.education_experience?.resume_url ||
          json?.education_experience?.resume_url ||
          null;

        if (resumeUrlFromResponse) {
          // Update resume URL and sync to professional_connections documents
          const updatedData = { ...data, resumeUrl: resumeUrlFromResponse };
          
          // Add resume to professional_connections documents if not already present
          const existingDocs = data.professional_connections?.uploaded_documents || [];
          const resumeDocExists = existingDocs.some((doc: any) => doc.method === 'resume');
          
          if (!resumeDocExists) {
            const resumeDoc = {
              id: `resume_${Date.now()}`,
              url: resumeUrlFromResponse,
              name: resumeFile?.name || 'Resume.pdf',
              size: resumeFile?.size || 0,
              method: 'resume',
              uploadedAt: new Date().toISOString(),
              type: resumeFile?.type || 'application/pdf'
            };
            
            updatedData.professional_connections = {
              ...data.professional_connections,
              professional_connections: data.professional_connections?.professional_connections || [],
              custom_urls: data.professional_connections?.custom_urls || [],
              uploaded_documents: [...existingDocs, resumeDoc]
            };
          } else {
            // Update existing resume document
            const updatedDocs = existingDocs.map((doc: any) => 
              doc.method === 'resume' 
                ? { ...doc, url: resumeUrlFromResponse, name: resumeFile?.name || doc.name }
                : doc
            );
            
            updatedData.professional_connections = {
              ...data.professional_connections,
              professional_connections: data.professional_connections?.professional_connections || [],
              custom_urls: data.professional_connections?.custom_urls || [],
              uploaded_documents: updatedDocs
            };
          }
          
          updateData(updatedData);
        } else if (resumeFile && !data?.resumeUrl) {
          // If backend doesn't return URL, at least keep a placeholder to keep UI state
          // UI will still show selected file until refresh pulls actual URL
          updateData({ ...data, resumeUrl: data?.resumeUrl || '' });
        }
      } catch (e) {
        // Non-fatal: continue navigation even if parsing fails
        console.warn('Could not parse resume_url from response:', e);
      }

      // Clear local file state after successful save
      setResumeFile(null);

      onNext();
      toast.success('Education and work experience saved successfully!');
    } catch (e: any) {
      setSaveError(e?.message || 'Failed to save');
      toast.error(e?.message || 'Failed to save education and work experience');
    } finally {
      setSaving(false);
    }
  };

  const handleResumeParsed = (parsedData: { education: any[], workExperience: any[] }) => {
    // Replace existing entries with newly parsed data from resume
    // This ensures re-uploading a resume updates the fields instead of creating duplicates
    const replacedEducation = [...parsedData.education];
    const replacedWorkExperience = [...parsedData.workExperience];

    setEducation(replacedEducation);
    setWorkExperience(replacedWorkExperience);

    // Update parent data with replaced arrays
    updateData({
      ...data,
      education: replacedEducation,
      workExperience: replacedWorkExperience
    });

    // Show feedback that data was added
    setParsedDataAdded(true);
    setParsedDataCount({
      education: parsedData.education.length,
      workExperience: parsedData.workExperience.length
    });

  };

  // Location change handlers for Google Places
  const handleEducationLocationChanged = (id: string) => {
    if (educationLocationRefs.current[id]) {
      const places = educationLocationRefs.current[id].getPlaces();
      if (places && places.length > 0) {
        const place = places[0];
        const formattedAddress = place.formatted_address || '';
        updateEducation(id, 'location', formattedAddress);
      }
    }
  };

  const handleWorkLocationChanged = (id: string) => {
    if (workLocationRefs.current[id]) {
      const places = workLocationRefs.current[id].getPlaces();
      if (places && places.length > 0) {
        const place = places[0];
        const formattedAddress = place.formatted_address || '';
        updateWorkExperience(id, 'location', formattedAddress);
      }
    }
  };


  return (
    <div className="space-y-8">
      {/* Resume Upload Section */}
      <div>
        <div className="mb-4">
          <ResumeUpload
            onParsed={handleResumeParsed}
            onFileSelected={setResumeFile}
            existingResumeUrl={data?.resumeUrl}
          />
        </div>
        {parsedDataAdded && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-green-600" />
              <span className="text-sm text-green-800">
                Data updated from resume: {parsedDataCount.education} education entries, {parsedDataCount.workExperience} work experience entries
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Education Section */}
      <div>

        <div className="flex items-center justify-between mb-4">
          <h3>Education</h3>
          <Button onClick={addEducation} variant="outline" size="sm">
            <Plus className="w-4 h-4 mr-2" />
            Add Education
          </Button>
        </div>

        {education.map((edu, index) => (
          <div key={edu.id} className="p-4 border rounded-lg mb-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <h4>Education {index + 1}</h4>
                {edu.status && (
                  <span className={`px-2 py-1 text-xs rounded-full ${edu.status === 'In Progress'
                    ? 'bg-blue-100 text-blue-800'
                    : 'bg-green-100 text-green-800'
                    }`}>
                    {edu.status}
                  </span>
                )}
              </div>
              <Button
                onClick={() => removeEducation(edu.id)}
                variant="ghost"
                size="sm"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <Label>Organization*</Label>
                <Input
                  value={edu.organization}
                  onChange={(e) => updateEducation(edu.id, 'organization', capitalizeFirst(e.target.value))}
                  placeholder="University or institution name"
                />
              </div>
              <div>
                <Label>Location</Label>
                {isLoaded ? (
                  <StandaloneSearchBox
                    onLoad={(ref) => educationLocationRefs.current[edu.id] = ref}
                    onPlacesChanged={() => handleEducationLocationChanged(edu.id)}
                  >
                    <Input
                      value={edu.location}
                      onChange={(e) => updateEducation(edu.id, 'location', e.target.value)}
                      placeholder="Start typing location or select from suggestions"
                    />
                  </StandaloneSearchBox>
                ) : (
                  <Input
                    value={edu.location}
                    onChange={(e) => updateEducation(edu.id, 'location', capitalizeFirst(e.target.value))}
                    placeholder="City, State/Country"
                  />
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <Label>Course Type*</Label>
                <Select
                  value={edu.courseType}
                  onValueChange={(value: string) => updateEducation(edu.id, 'courseType', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select degree type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="high_school">High School</SelectItem>
                    <SelectItem value="associate">Associate Degree</SelectItem>
                    <SelectItem value="bachelor">Bachelor's Degree</SelectItem>
                    <SelectItem value="master">Master's Degree</SelectItem>
                    <SelectItem value="doctorate">Doctorate</SelectItem>
                    <SelectItem value="certificate">Certificate</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Year of Completion*</Label>
                <Input
                  type="number"
                  value={edu.yearCompleted}
                  onChange={(e) => {
                    const year = e.target.value;
                    updateEducation(edu.id, 'yearCompleted', year);
                  }}
                  placeholder="2020"
                  min="1950"
                  max={new Date().getFullYear()}
                />
              </div>
            </div>

            <div className="mb-4">
              <Label>Topics/Major*</Label>
              <Input
                value={edu.topics}
                onChange={(e) => updateEducation(edu.id, 'topics', capitalizeFirst(e.target.value))}
                placeholder="Computer Science, Business Administration, etc."
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <Label>Narrative (Optional)</Label>
                <div className="flex items-center gap-2">
                  <span className={`text-xs ${getCharacterCount(edu.narrative || '') > 5000 ? 'text-red-500' : 'text-gray-500'}`}>
                    {getCharacterCount(edu.narrative || '')}/5000
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => generateAIContent('narrative', edu.id, edu, edu.narrative || '')}
                    // disabled={generatingContent[`narrative_${edu.id}`] || !edu.organization || !edu.topics}
                    className="text-xs"
                  >
                    {generatingContent[`narrative_${edu.id}`] ? (
                      <>
                        <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Wand2 className="w-3 h-3 mr-1" />
                        AI Generate
                      </>
                    )}
                  </Button>
                </div>
              </div>
              <VoiceTextInput
                value={edu.narrative || ''}
                onChange={(value) => updateEducation(edu.id, 'narrative', value)}
                placeholder="Additional details about your education experience"
                label=""
              />
              {getCharacterCount(edu.narrative || '') > 5000 && (
                <p className="text-xs text-red-500 mt-1">
                  Character limit exceeded. Please reduce the text to 5000 characters or less.
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Work Experience Section */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3>Work Experience</h3>
          <Button onClick={addWorkExperience} variant="outline" size="sm">
            <Plus className="w-4 h-4 mr-2" />
            Add Experience
          </Button>
        </div>

        {workExperience.map((work, index) => (
          <div key={work.id} className="p-4 border rounded-lg mb-4">
            <div className="flex items-center justify-between mb-4">
              <h4>Experience {index + 1}</h4>
              <Button
                onClick={() => removeWorkExperience(work.id)}
                variant="ghost"
                size="sm"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <Label>Company*</Label>
                <Input
                  value={work.company}
                  onChange={(e) => updateWorkExperience(work.id, 'company', capitalizeFirst(e.target.value))}
                  placeholder="Company name"
                />
              </div>
              <div>
                <Label>Job Title*</Label>
                <Input
                  value={work.title}
                  onChange={(e) => updateWorkExperience(work.id, 'title', capitalizeFirst(e.target.value))}
                  placeholder="Your role/position"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 mb-4">
              <div>
                <Label>Location</Label>
                {isLoaded ? (
                  <StandaloneSearchBox
                    onLoad={(ref) => workLocationRefs.current[work.id] = ref}
                    onPlacesChanged={() => handleWorkLocationChanged(work.id)}
                  >
                    <Input
                      value={work.location}
                      onChange={(e) => updateWorkExperience(work.id, 'location', e.target.value)}
                      placeholder="Start typing location or select from suggestions"
                    />
                  </StandaloneSearchBox>
                ) : (
                  <Input
                    value={work.location}
                    onChange={(e) => updateWorkExperience(work.id, 'location', capitalizeFirst(e.target.value))}
                    placeholder="City, State"
                  />
                )}
              </div>
              <div>
                <Label>Start Date*</Label>
                <Input
                  type="date"
                  value={work.startDate}
                  onChange={(e) => {
                    const date = e.target.value;
                    if (date && isFutureDate(date)) {
                      toast.error('Start date cannot be in the future');
                      return;
                    }
                    updateWorkExperience(work.id, 'startDate', date);
                  }}
                  max={new Date().toISOString().split('T')[0]}
                />
              </div>
              <div>
                <Label>End Date{!work.isCurrent ? '*' : ''}</Label>
                <Input
                  type="date"
                  value={work.endDate}
                  onChange={(e) => {
                    const date = e.target.value;
                    if (date && isFutureDate(date)) {
                      toast.error('End date cannot be in the future');
                      return;
                    }
                    updateWorkExperience(work.id, 'endDate', date);
                  }}
                  placeholder="Leave blank if current"
                  max={new Date().toISOString().split('T')[0]}
                  disabled={work.isCurrent}
                />
              </div>
            </div>

            <div className="mb-4">
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id={`current-${work.id}`}
                  checked={work.isCurrent}
                  onChange={(e) => updateWorkExperience(work.id, 'isCurrent', e.target.checked)}
                  className="rounded border-gray-300"
                />
                <Label htmlFor={`current-${work.id}`} className="text-sm font-medium">
                  Currently employed
                </Label>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <Label>Summary*</Label>
                <div className="flex items-center gap-2">
                  <span className={`text-xs ${getCharacterCount(work.summary || '') > 5000 ? 'text-red-500' : 'text-gray-500'}`}>
                    {getCharacterCount(work.summary || '')}/5000
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => generateAIContent('summary', work.id, work, work.summary || '')}
                    // disabled={generatingContent[`summary_${work.id}`] || !work.company || !work.title}
                    className="text-xs"
                  >
                    {generatingContent[`summary_${work.id}`] ? (
                      <>
                        <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Wand2 className="w-3 h-3 mr-1" />
                        AI Generate
                      </>
                    )}
                  </Button>
                </div>
              </div>
              <VoiceTextInput
                value={work.summary}
                onChange={(value) => updateWorkExperience(work.id, 'summary', value)}
                placeholder="Describe your responsibilities and achievements"
                label=""
              />
              {getCharacterCount(work.summary || '') > 5000 && (
                <p className="text-xs text-red-500 mt-1">
                  Character limit exceeded. Please reduce the text to 5000 characters or less.
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="flex space-x-4">
        <Button onClick={onBack} variant="outline" className="flex-1" disabled={returnToProfile || saving}>
          Back
        </Button>
        <Button
          onClick={submitEducationExperience}
          className="flex-1"
          disabled={!canProceed() || saving}
        >
          {saving ? 'Saving...' : 'Save & Continue'}
        </Button>
      </div>
      {saveError && (
        <div className="mt-3 text-sm text-red-600">{saveError}</div>
      )}
    </div>
  );
}