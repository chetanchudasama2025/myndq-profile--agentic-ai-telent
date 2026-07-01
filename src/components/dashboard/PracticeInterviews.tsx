import React, { useState, useEffect, useRef } from 'react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Badge } from '../ui/badge';
import { Card } from '../ui/card';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import { Label } from '../ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../ui/accordion';
import { Search, Play, FileText, Sparkles, Upload, Link2, Loader2, ChevronDown } from 'lucide-react';
import { projectId, publicAnonKey } from '../../utils/supabase/info';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext';

interface PracticeInterviewsProps {
  data: any;
  updateData: (data: any) => void;
}

export function PracticeInterviews({ data, updateData }: PracticeInterviewsProps) {
  const [activeTab, setActiveTab] = useState<'trending' | 'custom'>('trending');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [trendingInterviewFocus, setTrendingInterviewFocus] = useState('mix');
  const [practiceJobs, setPracticeJobs] = useState<any[]>([]);
  const [isLoadingJobs, setIsLoadingJobs] = useState(false);
  const [showFocusDialog, setShowFocusDialog] = useState(false);
  const [isGeneratingDescription, setIsGeneratingDescription] = useState(false);
  const [customRole, setCustomRole] = useState({
    title: '',
    interviewFocus: 'mix',
    description: '',
    documents: [] as File[]
  });
  const [showUrlDialog, setShowUrlDialog] = useState(false);
  const [jobUrl, setJobUrl] = useState('');
  const [isExtractingUrl, setIsExtractingUrl] = useState(false);
  const { user } = useAuth();
  const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL as string;
  const interviewRoomBaseUrl = (import.meta as any).env?.VITE_INTERVIEW_ROOM_BASE_URL as string;
  const GEMINI_API_KEY = (import.meta as any).env?.VITE_GEMINI_API_KEY || "AIzaSyCXjXCkQjwraFvXM2NzPqYAibffcIpDsUU";
  const GEMINI_MODEL = "gemini-2.0-flash";
  const hasRequestedRef = useRef(false);

  // Helper function to get the correct interview room base URL
  const getInterviewRoomBaseUrl = () => {
    // Always use the dedicated interview room domain
    return 'https://ai-interviews-black.vercel.app';
  };

  // Helper function to fix URLs that might contain old domains or be malformed
  const fixRedirectUrl = (url: string) => {
    
    // If it's a relative URL, make it absolute with interview room domain
    if (url.startsWith('/')) {
      const fixedUrl = `https://ai-interviews-black.vercel.app${url}`;
      return fixedUrl;
    }
    
    // If it contains the interview room domain, ensure it has proper protocol
    if (url.includes('localhost:3000')) {
      if (url.startsWith('http://') || url.startsWith('https://')) {
        return url;
      } else {
        const fixedUrl = `https://ai-interviews-black.vercel.app${url}`;
        return fixedUrl;
      }
    }
    
    // If it's already a proper absolute URL, return as is
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    
    // Fallback: treat as relative and prepend interview room domain
    const fixedUrl = `https://ai-interviews-black.vercel.app/${url}`;
    return fixedUrl;
  };

  const filteredJobs = practiceJobs.filter((job) => {
    const title = (job.job_title || job.title || '').toLowerCase();
    const company = (job.company || '').toLowerCase();
    const skills: string[] = Array.isArray(job.job_skills)
      ? job.job_skills
      : Array.isArray(job?.requirements?.required_skills)
      ? job.requirements.required_skills
      : [];
    const query = searchQuery.toLowerCase();
    if (!query) return true;
    return (
      title.includes(query) ||
      company.includes(query) ||
      skills.some((s) => (s || '').toLowerCase().includes(query))
    );
  });

  const handleStartInterview = (jobId: string) => {
    setSelectedJobId(jobId);
    setShowFocusDialog(true);
  };

  const handleConfirmInterview = async () => {
    const credits = user?.credit || 0;
    if (credits <= 0) {
      toast.error('Insufficient credits. Please buy credits before starting the interview');
      return;
    }

    const role = practiceJobs.find((j) => j.jobId === selectedJobId);
    const generateCandidateId = () => `candidate-${Date.now()}`;
    const generateRoomCode = (length = 6) => {
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      let result = '';
      for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      return result;
    };

    const payload = {
      room_name: generateRoomCode(),
      role: 'candidate',
      candidate_id: generateCandidateId(),
      job_id: 'general-interview',
      bot_role: 'main_interviewer',
      interview_title: role?.job_title || role?.title || 'Practice Interview',
      company: role?.company || 'MyndQ',
      level: role?.level || 'Junior',
      skills: role?.job_skills || role?.requirements?.required_skills || [],
      description: role?.job_description || '',
      category: 'Practice',
      status: 'pending',
      interview_type: 'practice',
      requirements: role?.requirements || {},
      benefits: role?.benefits || {},
      department: role?.department || '',
      location: role?.location || '',
    };

    try {
      
      const response = await fetch(`${API_BASE_URL}/api/interview-rooms`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(payload)
      });

      let redirectUrl: string | null = null;
      try {
        const data = await response.clone().json();
        if (data && data.redirectUrl) {
          redirectUrl = data.redirectUrl as string;
        }
      } catch (error) {
        console.log('JSON parse error:', error);
        // ignore JSON parse errors, fall back to Location header
      }
      if (!redirectUrl) {
        const locationHeader = response.headers.get('Location');
        if (locationHeader) redirectUrl = locationHeader;
      }
      if (!redirectUrl && response.redirected && response.url) {
        redirectUrl = response.url;
      }

      if (!redirectUrl) {
        // Fallback for local dev when /api is unavailable: construct URL locally
        const baseUrl = getInterviewRoomBaseUrl();
        const fallbackUrl = `${baseUrl}/interview-room?roomName=${payload.room_name}&role=candidate&candidateId=${payload.candidate_id}&jobId=${payload.job_id}&botRole=${payload.bot_role}`;
        window.location.replace(fallbackUrl);
      } else {
        const fixedUrl = fixRedirectUrl(redirectUrl);
        window.location.replace(fixedUrl);
      }

      setShowFocusDialog(false);
      setSelectedJobId(null);
      setTrendingInterviewFocus('mix');
    } catch (error) {
      console.error('Error starting interview:', error);
      // Final fallback on hard failure
      const baseUrl = getInterviewRoomBaseUrl();
      const fallbackUrl = `${baseUrl}/interview-room?roomName=${generateRoomCode()}&role=candidate&candidateId=${generateCandidateId()}&jobId=general-interview&botRole=main_interviewer`;
      console.log('Error fallback URL:', fallbackUrl);
      window.open(fallbackUrl, '_blank');
      toast.message('Starting interview with fallback URL');
    }
  };

  const handleGenerateDescription = async () => {
    // Check if role title is entered
    if (!customRole.title || !customRole.title.trim()) {
      toast.error('Please enter a role title');
      return;
    }

    setIsGeneratingDescription(true);
    try {
      if (!GEMINI_API_KEY) {
        toast.error('Gemini API key is not configured');
        return;
      }

      // Build prompt for role description generation
      const prompt = `Generate a job description for the role: "${customRole.title.trim()}".

The job description should include:
- Brief overview of the role
- Key responsibilities
- Required skills
- Experience level

IMPORTANT: The description must be exactly 200 to 500 characters long. Be concise and focus on the most important details.

Return only the job description text without any markdown formatting, no code blocks, and no meta-commentary.`;

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [{ text: prompt }],
              },
            ],
            generationConfig: {
              temperature: 0.7,
              topP: 0.9,
              maxOutputTokens: 200, // Limit tokens for 200-500 character output
            },
          }),
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Gemini API error:', response.status, errorText);
        toast.error('Failed to generate description. Please try again.');
        return;
      }

      const data = await response.json();
      const generatedText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';

      if (!generatedText) {
        toast.error('No description generated. Please try again.');
        return;
      }

      // Clean up the response text (remove markdown code blocks if present)
      let cleanedText = generatedText.trim();
      if (cleanedText.startsWith('```')) {
        cleanedText = cleanedText.replace(/^```[\w]*\n?/i, '').replace(/\n?```$/i, '').trim();
      }

      // Ensure the description is within 200-500 characters
      if (cleanedText.length < 200) {
        // If too short, try to append more context or use as is
        // (We'll use it as is since we can't regenerate easily)
      } else if (cleanedText.length > 500) {
        // If too long, truncate to 500 characters at the last complete sentence
        cleanedText = cleanedText.substring(0, 500);
        const lastPeriod = cleanedText.lastIndexOf('.');
        const lastExclamation = cleanedText.lastIndexOf('!');
        const lastQuestion = cleanedText.lastIndexOf('?');
        const lastSentenceEnd = Math.max(lastPeriod, lastExclamation, lastQuestion);
        if (lastSentenceEnd > 200) {
          cleanedText = cleanedText.substring(0, lastSentenceEnd + 1);
        }
      }

      // Update the description
      setCustomRole({ ...customRole, description: cleanedText });
      toast.success('Role description generated successfully!');
    } catch (error) {
      console.error('Error generating description:', error);
      toast.error('Failed to generate description. Please try again.');
    } finally {
      setIsGeneratingDescription(false);
    }
  };

  // Build a cleaned, dynamic snapshot for the prompt (omit sensitive PII)
  const buildCandidateSnapshot = (raw: any) => {
    const data = raw?.data ?? raw ?? {};
    const idv = data.identity_verification || {};
    const edu = data.education_experience || {};
    const wp = data.work_preferences || {};
    const pn = data.personal_narratives || {};

    const workTypes = wp.work_types || {};
    const travel = wp.travel_preferences || {};
    const envs = wp.work_environments || {};

    const workExperience = Array.isArray(edu.work_experience)
      ? edu.work_experience.map((w: any) => ({
          company: w?.company || '',
          position: w?.position || '',
          location: w?.location || '',
          start_date: w?.start_date || '',
          end_date: w?.end_date || '',
          is_current: !!w?.is_current,
          summary: w?.description || '',
        }))
      : [];

    const education = Array.isArray(edu.education)
      ? edu.education.map((e: any) => ({
          institution: e?.institution || '',
          degree: e?.degree || '',
          field_of_study: e?.field_of_study || '',
          location: e?.location || '',
          year: e?.year || '',
          status: e?.status || '',
        }))
      : [];

    const preferences = {
      salary_min: wp.min_salary ?? null,
      salary_max: wp.max_salary ?? null,
      industries: wp.industry_preferences || null,
      roles_interested: wp.roles_interested || [],
      job_types: Object.keys(workTypes).filter((k) => !!workTypes[k]),
      travel_preferences: Object.keys(travel).filter((k) => !!travel[k]),
      environments: Object.keys(envs).filter((k) => !!envs[k]),
      location_preference: idv.address || '',
    };

    const narratives = {
      accomplishments: pn.accomplishments || '',
      personal_interests: pn.personal_interests || '',
      professional_philosophy: pn.professional_philosophy || '',
    };

    // Avoid employment_verification (PII) entirely
    return {
      identity: {
        first_name: idv.legal_first_name || idv.preferred_name || '',
        last_name: idv.legal_last_name || '',
        email: idv.email || '',
        location: idv.address || '',
      },
      education,
      work_experience: workExperience,
      preferences,
      narratives,
      demographics: data.demographics || {},
    };
  };

  // Helper: build prompt for Gemini using cleaned snapshot
  const buildMockJobsPrompt = (candidateProfile: any) => {
    const snapshot = buildCandidateSnapshot(candidateProfile);
    const profileJson = JSON.stringify(snapshot, null, 2);
    return `Prompt for mock_job creation to practice personalized interviews based on candidate profiel.

You are a savvy HR consultant who researches the latest job market trends across industries and geographies. Your goal is to match in-demand roles to an individual candidate’s background, preferences, and career aspirations.

You must:
1. Analyze the {Candidate profile} (skills, experience, interests, career goals, and location preferences).
2. Research current job market trends to identify what roles are in demand (use realistic and timely insights).
3. Generate 10 suggested job roles that align both with market demand and the candidate’s background.
4. Each suggested job must be output in JSON format matching the structure of the public.mock_jobs table.

---

Candidate profile (cleaned and summarized - no sensitive PII):
${profileJson}

Output Format (JSON Array of 10 Job Objects)

Each job object must contain the following keys and follow this exact schema. Return ONLY a valid JSON array with 10 objects and no commentary, no markdown fences:

[
  {
    "job_title": "string",
    "company": "string",
    "location": "string",
    "job_type": "string",
    "level": "string",
    "salary_range": "string",
    "job_description": "string",
    "requirements": {
      "required_skills": ["string"],
      "preferred_skills": ["string"],
      "experience": "string",
      "education": "string"
    },
    "benefits": {
      "health_insurance": true,
      "remote_option": true,
      "retirement_plan": true,
      "learning_stipend": true,
      "other": ["string"]
    },
    "title": "string",
    "department": "string",
    "jobId": "unique_string_identifier",
    "ai_screening_questions": [
      {
        "question": "string",
        "type": "open-ended"
      }
    ],
    "ai_interviewer_template": null,
    "publish_status": "Draft",
    "job_skills": ["string"],
    "scheduled_publish_date": null,
    "actual_publish_date": null,
    "application_deadline": null,
    "publish_to": [],
    "created_at": null
  }
]
`;
  };

  // Compact prompt variant to reduce token usage if truncation occurs
  const buildCompactMockJobsPrompt = (candidateProfile: any) => {
    const base = buildMockJobsPrompt(candidateProfile);
    return `${base}

CONSTRAINTS:
- Keep strings concise.
- job_description max 60 words.
- requirements.required_skills and preferred_skills: max 6 items combined.
- benefits.other: max 2 items.
- ai_screening_questions: exactly 1 item.
- Ensure a VALID JSON array of exactly 10 objects. No comments, no backticks.`;
  };

  // On mount: check user-practices-jobs; if empty -> fetch profile and generate with Gemini
  useEffect(() => {
    const run = async () => {
      try {
        if (!API_BASE_URL || !user) return;
        if (hasRequestedRef.current) return; // Prevent duplicate calls (e.g., StrictMode)
        hasRequestedRef.current = true;

        // 1) Check existing practice jobs
        const existingRes = await fetch(`${API_BASE_URL}/api/user-practices-jobs`, {
          method: 'GET',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
        });

        if (existingRes.ok) {
          const existingData = await existingRes.json().catch(() => null);
          // Backend may return { success: true, data: null | [] | {} }
          const dataField = existingData?.data ?? existingData;
          let jobsFromApi: any[] = [];
          if (Array.isArray(dataField)) {
            const rec = dataField.find((r: any) => r?.user_id && user?.id && r.user_id === user.id);
            if (rec?.jobs && Array.isArray(rec.jobs)) jobsFromApi = rec.jobs;
            else if (dataField.length > 0 && dataField[0]?.job_title) jobsFromApi = dataField as any[];
          } else if (dataField && typeof dataField === 'object') {
            if (dataField?.user_id && user?.id && dataField.user_id === user.id && Array.isArray(dataField.jobs)) {
              jobsFromApi = dataField.jobs;
            } else if (Array.isArray((dataField as any).jobs)) {
              jobsFromApi = (dataField as any).jobs;
            }
          }
          if (jobsFromApi.length > 0) {
            setPracticeJobs(jobsFromApi);
            console.log('Existing practice jobs found. Skipping Gemini.');
            return; // Do not call Gemini if anything exists
          }
        }

        // 2) Start loading state for Gemini generation
        setIsLoadingJobs(true);

        // 3) Fetch profile from backend
        const profileRes = await fetch(`${API_BASE_URL}/api/profile`, { credentials: 'include' });
        if (!profileRes.ok) {
          setIsLoadingJobs(false);
          return;
        }
        const profileRaw = await profileRes.json();
        const profileData = profileRaw?.data ?? profileRaw;

        // 4) Build prompt
        const prompt = buildMockJobsPrompt(profileData);
        console.log('Prompt:', prompt);

        // 5) Call Gemini only if API key present
        if (!GEMINI_API_KEY) {
          setIsLoadingJobs(false);
          return;
        }
        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  role: 'user',
                  parts: [{ text: prompt }],
                },
              ],
              generationConfig: { temperature: 0.6, topP: 0.9, maxOutputTokens: 4096, responseMimeType: 'application/json' },
            }),
          }
        );

        if (!geminiRes.ok) {
          console.error('Gemini API error:', geminiRes.status);
          setIsLoadingJobs(false);
          return;
        }
        const geminiData = await geminiRes.json();
        const text = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        if (!text) {
          console.error('No text in Gemini response');
          setIsLoadingJobs(false);
          return;
        }

        // Check if response was truncated
        const finishReason = geminiData?.candidates?.[0]?.finishReason;
        console.log('Gemini finish reason:', finishReason);

        // 5) Normalize to pure JSON
        let jsonText = text.trim();
        if (jsonText.startsWith('```')) {
          jsonText = jsonText.replace(/^```json\n?|^```/i, '').replace(/```$/,'').trim();
        }
        
        // Handle truncated JSON by attempting to complete it
        if (finishReason === 'MAX_TOKENS' && !jsonText.endsWith(']')) {
          console.log('Response truncated, attempting to fix JSON...');
          // Find the last complete job object and close the array
          const lastCompleteJob = jsonText.lastIndexOf('}');
          if (lastCompleteJob !== -1) {
            jsonText = jsonText.substring(0, lastCompleteJob + 1) + ']';
            console.log('Fixed truncated JSON');
          }
        }
        
        let jobs: any[] = [];
        try {
          const parsed = JSON.parse(jsonText);
          jobs = Array.isArray(parsed) ? parsed : [];
          console.log('Successfully parsed', jobs.length, 'jobs');
        } catch (parseError) {
          console.error('JSON parse error:', parseError);
          console.log('Raw text length:', jsonText.length);
          console.log('Text ends with:', jsonText.slice(-50));
          
          // Try to extract the first JSON array substring
          const start = jsonText.indexOf('[');
          const end = jsonText.lastIndexOf(']');
          if (start !== -1 && end !== -1 && end > start) {
            try { 
              jobs = JSON.parse(jsonText.slice(start, end + 1)); 
              console.log('Successfully parsed', jobs.length, 'jobs from substring');
            } catch { 
              console.error('Substring parse also failed');
              jobs = []; 
            }
          }

          // If still empty, RETRY once with compact prompt to guarantee valid JSON
          if (!jobs || jobs.length === 0) {
            try {
              console.log('Retrying Gemini with compact prompt...');
              const retryPrompt = buildCompactMockJobsPrompt(profileData);
              const retryRes = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`,
                {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    contents: [
                      { role: 'user', parts: [{ text: retryPrompt }] },
                    ],
                    generationConfig: { temperature: 0.5, topP: 0.9, maxOutputTokens: 3072, responseMimeType: 'application/json' },
                  }),
                }
              );
              if (retryRes.ok) {
                const retryData = await retryRes.json();
                let retryText = retryData?.candidates?.[0]?.content?.parts?.[0]?.text || '';
                if (retryText.startsWith('```')) {
                  retryText = retryText.replace(/^```json\n?|^```/i, '').replace(/```$/,'').trim();
                }
                try {
                  const parsedRetry = JSON.parse(retryText);
                  jobs = Array.isArray(parsedRetry) ? parsedRetry : [];
                  console.log('Retry parsed', jobs.length, 'jobs');
                } catch {
                  const s = retryText.indexOf('[');
                  const e = retryText.lastIndexOf(']');
                  if (s !== -1 && e !== -1 && e > s) {
                    try { jobs = JSON.parse(retryText.slice(s, e + 1)); } catch {}
                  }
                }
              }
            } catch {
              // ignore retry errors
            }
          }
        }
        if (!jobs || jobs.length === 0) {
          console.error('No valid jobs parsed from Gemini response');
          setIsLoadingJobs(false);
          return;
        }

        // 6) Persist to backend if endpoint exists
        try {
          console.log('Attempting to save', jobs.length, 'jobs to backend...');
          const saveRes = await fetch(`${API_BASE_URL}/api/user-practices-jobs`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ jobs }),
          });
          
          if (saveRes.ok) {
            console.log('✅ Successfully saved jobs to backend');
            setPracticeJobs(jobs);
          } else {
            console.error('❌ Failed to save jobs:', saveRes.status, await saveRes.text());
          }
        } catch (error) {
          console.error('❌ Error saving jobs:', error);
        } finally {
          setIsLoadingJobs(false);
        }
      } catch (_) {
        // silent fail on mount
        setIsLoadingJobs(false);
      }
    };
    run();
  }, [API_BASE_URL, user]);

  const handleExtractFromUrl = async () => {
    if (!jobUrl.trim()) {
      toast.error('Please enter a valid URL');
      return;
    }

    setIsExtractingUrl(true);
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-1237c7bc/extract-job-description`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${publicAnonKey}`
          },
          body: JSON.stringify({ url: jobUrl })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to extract job description');
      }

      if (data.description) {
        setCustomRole({ ...customRole, description: data.description });
        toast.success('Job description extracted successfully!');
        setShowUrlDialog(false);
        setJobUrl('');
      } else {
        toast.error('No job description found at the provided URL');
      }
    } catch (error) {
      console.error('Error extracting job description:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to extract job description');
    } finally {
      setIsExtractingUrl(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      setCustomRole({ ...customRole, documents: files });
    }
  };

  const handleStartCustomInterview = async () => {
    // Check credits
    const credits = user?.credit || 0;
    if (credits <= 0) {
      toast.error('Insufficient credits. Please buy credits before starting the interview');
      return;
    }

    // Validate required fields
    if (!customRole.title || !customRole.title.trim()) {
      toast.error('Please enter a role title');
      return;
    }

    if (!customRole.description || !customRole.description.trim()) {
      toast.error('Please enter a role description');
      return;
    }

    const generateCandidateId = () => `candidate-${Date.now()}`;
    const generateRoomCode = (length = 6) => {
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      let result = '';
      for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      return result;
    };

    const payload = {
      room_name: generateRoomCode(),
      role: 'candidate',
      candidate_id: generateCandidateId(),
      job_id: 'general-interview',
      bot_role: 'main_interviewer',
      interview_title: customRole.title.trim(),
      description: customRole.description.trim(),
      category: 'Practice',
      status: 'pending',
      interview_type: 'practice',
      interview_focus: customRole.interviewFocus || 'mix',
    };

    try {
      let response: Response;

      // If documents are uploaded, use FormData
      if (Array.isArray(customRole.documents) && customRole.documents.length > 0) {
        const formData = new FormData();
        customRole.documents.forEach((file) => {
          formData.append('document', file);
        });
        formData.append('room_name', payload.room_name);
        formData.append('role', payload.role);
        formData.append('candidate_id', payload.candidate_id);
        formData.append('job_id', payload.job_id);
        formData.append('bot_role', payload.bot_role);
        formData.append('interview_title', payload.interview_title);
        formData.append('description', payload.description);
        formData.append('category', payload.category);
        formData.append('status', payload.status);
        formData.append('interview_type', payload.interview_type);
        formData.append('interview_focus', payload.interview_focus);

        response = await fetch(`${API_BASE_URL}/api/interview-rooms`, {
          method: 'POST',
          headers: {
            // Don't set Content-Type header when using FormData - browser will set it with boundary
          },
          credentials: 'include',
          body: formData,
        });
      } else {
        // No document, send as JSON
        response = await fetch(`${API_BASE_URL}/api/interview-rooms`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify(payload),
        });
      }

      // Check if the API call was successful
      if (!response.ok) {
        const errorText = await response.text().catch(() => 'Unknown error');
        console.error('API error:', response.status, errorText);
        toast.error(`Failed to start interview: ${response.status} ${errorText}`);
        return;
      }

      // Show success message
      toast.success('Interview room created successfully! Redirecting...');

      // Handle response (same as handleConfirmInterview)
      let redirectUrl: string | null = null;
      try {
        const data = await response.clone().json();
        if (data && data.redirectUrl) {
          redirectUrl = data.redirectUrl as string;
        }
      } catch (error) {
        console.log('JSON parse error:', error);
        // ignore JSON parse errors, fall back to Location header
      }
      
      if (!redirectUrl) {
        const locationHeader = response.headers.get('Location');
        if (locationHeader) redirectUrl = locationHeader;
      }
      
      if (!redirectUrl && response.redirected && response.url) {
        redirectUrl = response.url;
      }

      // Reset form before navigation
      setCustomRole({
        title: '',
        interviewFocus: 'mix',
        description: '',
        documents: [],
      });

      // Navigate to interview room
      if (redirectUrl) {
        const fixedUrl = fixRedirectUrl(redirectUrl);
        window.location.replace(fixedUrl);
      } else {
        // Fallback for local dev when /api is unavailable: construct URL locally
        const baseUrl = getInterviewRoomBaseUrl();
        const fallbackUrl = `${baseUrl}/interview-room?roomName=${payload.room_name}&role=candidate&candidateId=${payload.candidate_id}&jobId=${payload.job_id}&botRole=${payload.bot_role}`;
        window.location.replace(fallbackUrl);
      }
    } catch (error) {
      console.error('Error starting custom interview:', error);
      // Final fallback on hard failure
      const baseUrl = getInterviewRoomBaseUrl();
      const generateRoomCodeFallback = (length = 6) => {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let result = '';
        for (let i = 0; i < length; i++) {
          result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
      };
      const generateCandidateIdFallback = () => `candidate-${Date.now()}`;
      const fallbackUrl = `${baseUrl}/interview-room?roomName=${generateRoomCodeFallback()}&role=candidate&candidateId=${generateCandidateIdFallback()}&jobId=general-interview&botRole=main_interviewer`;
      console.log('Error fallback URL:', fallbackUrl);
      window.open(fallbackUrl, '_blank');
      toast.message('Starting interview with fallback URL');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl mb-2">Practice Interviews</h1>
      </div>

      <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <h4 className="text-blue-900 mb-2">🎯 Practice Makes Perfect</h4>
        <p className="text-sm text-blue-800 mb-3">
          You can participate in <strong>30 mins of free credits to get a feel of how AI led interviews work.</strong> Practice with AI-powered interviews across multiple modalities. Flexible pay-as-you-go. 1 credits per 5 minute increments of AI interviewing time (1 credit for 0-5 mins; 2 credits for 6-10 mins; so on). Choose interview focus area: Technical, Behavioural, or Mix. <br /> Note: For best outcomes, complete all steps of your myndQ profile. Also, human-in-loop AI recruiter interviews and AI led group discussions are by invite only.</p>
        <div className="text-xs text-blue-700">
          Free practice credits remaining: {6 - (data.practiceSessionsUsed || 0)} of 6
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Search jobs by title, company, or skills..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10 bg-input-background border-border"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Button
          variant={activeTab === 'trending' ? 'default' : 'outline'}
          onClick={() => setActiveTab('trending')}
          className={activeTab === 'trending' ? 'bg-[#07A3D1] hover:bg-[#0689B3]' : ''}
        >
          Trending Job Roles
        </Button>
        <Button
          variant={activeTab === 'custom' ? 'default' : 'outline'}
          onClick={() => setActiveTab('custom')}
          className={activeTab === 'custom' ? 'bg-[#07A3D1] hover:bg-[#0689B3]' : ''}
        >
          Custom Role
        </Button>
      </div>

      {activeTab === 'trending' && (
        <div className="space-y-4">
          {isLoadingJobs ? (
            <Card className="p-8 text-center">
              <div className="flex flex-col items-center gap-4">
                <Loader2 className="h-8 w-8 animate-spin text-[#07A3D1]" />
                <div>
                  <p className="text-lg font-medium text-[#07A3D1]">Generating Personalized Job Recommendations</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Analyzing your profile to create tailored practice interview opportunities...
                  </p>
                </div>
              </div>
            </Card>
          ) : filteredJobs.length === 0 ? (
            <Card className="p-8 text-center">
              <p className="text-muted-foreground">No roles found matching your search.</p>
            </Card>
          ) : (
            filteredJobs.map((job) => (
              <Card key={job.jobId || job.id || job.title} className="p-6 hover:shadow-lg transition-shadow">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="flex-1 space-y-4">
                    <div>
                      <div className="flex items-center gap-3 mb-2 flex-wrap">
                        <h3 className="text-xl">{job.job_title || job.title}</h3>
                        <Badge
                          variant={job.level === 'Senior' ? 'default' : job.level === 'Mid-Level' ? 'secondary' : 'outline'}
                          className={job.level === 'Senior' ? 'bg-[#07A3D1]' : ''}
                        >
                          {job.level || 'Entry-level'}
                        </Badge>
                      </div>
                      <p className="text-muted-foreground mb-3">{job.company}</p>
                      <div className="flex flex-wrap gap-2">
                        {(Array.isArray(job.job_skills)
                          ? job.job_skills
                          : Array.isArray(job?.requirements?.required_skills)
                          ? job.requirements.required_skills
                          : []
                        ).map((skill: string) => (
                          <Badge key={skill} variant="outline" className="bg-muted">{skill}</Badge>
                        ))}
                      </div>
                    </div>

                    {/* Job Description Accordion */}
                    {(job.job_description || job.description) && (
                      <Accordion type="single" collapsible className="w-full">
                        <AccordionItem value="description" className="border-none">
                          <AccordionTrigger className="text-sm text-[#07A3D1] hover:text-[#0689B3] py-2 hover:no-underline">
                            <span className="flex items-center gap-2">
                              <FileText className="h-4 w-4" />
                              View Job Description
                            </span>
                          </AccordionTrigger>
                          <AccordionContent className="text-sm text-muted-foreground pt-3 pb-1">{job.job_description || job.description}</AccordionContent>
                        </AccordionItem>
                      </Accordion>
                    )}
                  </div>
                  <Button
                    onClick={() => handleStartInterview(job.jobId || job.id || (job.job_title || job.title))}
                    className="bg-[#07A3D1] hover:bg-[#0689B3] text-white px-8 w-full lg:w-auto lg:self-start"
                  >
                    <Play className="h-4 w-4 mr-2" />
                    Start Interview
                  </Button>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {activeTab === 'custom' && (
        <Card className="p-8 max-w-4xl mx-auto">
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl mb-2">Create Custom Interview</h2>
              <p className="text-muted-foreground">Define your own role for a personalized interview experience.</p>
            </div>
            <div className="space-y-2">
              <label className="text-sm">Role Title</label>
              <Input
                type="text"
                placeholder="e.g., Senior React Developer, Marketing Manager..."
                value={customRole.title}
                onChange={(e) => setCustomRole({ ...customRole, title: e.target.value })}
                className="bg-input-background"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm">Interview Focus</label>
              <RadioGroup
                value={customRole.interviewFocus}
                onValueChange={(value) => setCustomRole({ ...customRole, interviewFocus: value })}
                className="grid grid-cols-3 gap-3"
              >
                <div className="flex items-center space-x-2 p-3 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer">
                  <RadioGroupItem value="behavioral" id="behavioral" />
                  <Label htmlFor="behavioral" className="cursor-pointer text-sm">
                    Behavioral
                  </Label>
                </div>
                <div className="flex items-center space-x-2 p-3 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer">
                  <RadioGroupItem value="technical" id="technical" />
                  <Label htmlFor="technical" className="cursor-pointer text-sm">
                    Technical
                  </Label>
                </div>
                <div className="flex items-center space-x-2 p-3 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer">
                  <RadioGroupItem value="mix" id="mix" />
                  <Label htmlFor="mix" className="cursor-pointer text-sm">
                    Mix Set
                  </Label>
                </div>
              </RadioGroup>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm">Role Description</label>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => toast.info('Feature coming soon')}
                    className="border-[#FF7900] text-[#FF7900] hover:bg-[#FF7900]/10"
                  >
                    <Link2 className="h-4 w-4 mr-2" />
                    Extract from URL
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleGenerateDescription}
                    disabled={isGeneratingDescription}
                    className="border-[#07A3D1] text-[#07A3D1] hover:bg-[#07A3D1]/10"
                  >
                    {isGeneratingDescription ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4 mr-2" />
                        Generate with AI
                      </>
                    )}
                  </Button>
                </div>
              </div>
              <Textarea
                placeholder="Describe the role responsibilities, required skills, and key qualifications..."
                value={customRole.description}
                onChange={(e) => setCustomRole({ ...customRole, description: e.target.value })}
                className="bg-input-background min-h-[200px]"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm">Upload Supporting Documents</label>
              <div className="border-2 border-dashed border-border rounded-lg p-12 text-center hover:border-[#07A3D1] transition-colors">
                <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground mb-4">Upload hiring company and job related information</p>
                <label htmlFor="file-upload">
                  <Button
                    variant="outline"
                    className="border-[#07A3D1] text-[#07A3D1] hover:bg-[#07A3D1]/10"
                    onClick={() => document.getElementById('file-upload')?.click()}
                    type="button"
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    Choose Files
                  </Button>
                </label>
                <input
                  id="file-upload"
                  type="file"
                  accept=".pdf,.doc,.docx,.txt"
                  multiple
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <p className="text-xs text-muted-foreground mt-2">
                  PDF, DOC, or TXT files (you can select multiple)
                </p>
                {Array.isArray(customRole.documents) && customRole.documents.length > 0 && (
                  <div className="text-sm text-[#07A3D1] mt-2 space-y-1">
                    {customRole.documents.map((f, idx) => (
                      <div key={idx}>{f.name}</div>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <Button
              onClick={handleStartCustomInterview}
              disabled={!customRole.title || !customRole.description}
              className="w-full bg-[#07A3D1] hover:bg-[#0689B3] text-white py-6"
            >
              <Play className="h-5 w-5 mr-2" />
              Start Custom Interview
            </Button>
          </div>
        </Card>
      )}

      <Dialog open={showFocusDialog} onOpenChange={setShowFocusDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Select Interview Focus</DialogTitle>
            <DialogDescription>
              Choose the focus area for your practice interview
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <RadioGroup
              value={trendingInterviewFocus}
              onValueChange={setTrendingInterviewFocus}
              className="space-y-2"
            >
              <div className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer">
                <RadioGroupItem value="behavioral" id="dialog-behavioral" />
                <Label htmlFor="dialog-behavioral" className="cursor-pointer flex-1">
                  <div>Behavioral/Culture Fit</div>
                </Label>
              </div>
              <div className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer">
                <RadioGroupItem value="technical" id="dialog-technical" />
                <Label htmlFor="dialog-technical" className="cursor-pointer flex-1">
                  <div>Technical/Experience</div>
                </Label>
              </div>
              <div className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer">
                <RadioGroupItem value="mix" id="dialog-mix" />
                <Label htmlFor="dialog-mix" className="cursor-pointer flex-1">
                  <div>Mix Set</div>
                </Label>
              </div>
            </RadioGroup>
            <div className="flex space-x-3 pt-4">
              <Button
                variant="outline"
                onClick={() => setShowFocusDialog(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={handleConfirmInterview}
                className="flex-1 bg-[#07A3D1] hover:bg-[#0689B3] text-white"
              >
                <Play className="h-4 w-4 mr-2" />
                Start Interview
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showUrlDialog} onOpenChange={setShowUrlDialog}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Extract Job Description from URL</DialogTitle>
            <DialogDescription>
              Enter a job portal URL (e.g., LinkedIn, Indeed, Glassdoor) to automatically extract the job description
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label htmlFor="job-url">Job Portal URL</Label>
              <Input
                id="job-url"
                type="url"
                placeholder="https://www.linkedin.com/jobs/view/..."
                value={jobUrl}
                onChange={(e) => setJobUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleExtractFromUrl();
                  }
                }}
                className="bg-input-background"
              />
              <p className="text-xs text-muted-foreground">
                Supported platforms: LinkedIn, Indeed, Glassdoor, and most job portals
              </p>
            </div>
            <div className="flex space-x-3 pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  setShowUrlDialog(false);
                  setJobUrl('');
                }}
                className="flex-1"
                disabled={isExtractingUrl}
              >
                Cancel
              </Button>
              <Button
                onClick={handleExtractFromUrl}
                className="flex-1 bg-gradient-to-r from-[#FF7900] to-[#07A3D1] hover:opacity-90 text-white"
                disabled={!jobUrl.trim() || isExtractingUrl}
              >
                {isExtractingUrl ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Extracting...
                  </>
                ) : (
                  <>
                    <Link2 className="h-4 w-4 mr-2" />
                    Extract Description
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}