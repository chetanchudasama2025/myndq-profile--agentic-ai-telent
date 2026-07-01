import React, { useState, useRef, useEffect } from 'react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { ExternalLink, Linkedin, Instagram, Youtube, FolderOpen, Github, Plus, Trash2, Upload, QrCode, Link2, FileText, X, Camera, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext';

interface Step4Props {
  data: any;
  updateData: (data: any) => void;
  onNext: () => void;
  onBack: () => void;
  onComplete: () => void;
  returnToProfile: boolean
}

export function Step4Professional({ data, updateData, onNext, onBack, onComplete, returnToProfile }: Step4Props) {
  const [customUrls, setCustomUrls] = useState(
    (data.professional_connections?.custom_urls || []).map((url: any) => ({
      ...url,
      title: url.title || url.label || ''
    }))
  );
  const [uploadedDocuments, setUploadedDocuments] = useState(data.professional_connections?.uploaded_documents || []);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');
  const [showQrModal, setShowQrModal] = useState(false);
  const [qrUploadId, setQrUploadId] = useState<string>('');
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [linkUploadId, setLinkUploadId] = useState<string>('');
  const [linkUrl, setLinkUrl] = useState<string>('');
  const [updatingResume, setUpdatingResume] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user } = useAuth();
  const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL || "https://myndq-profile-backend.vercel.app";

  useEffect(() => {
    if (data.professional_connections) {
      const mappedUrls = (data.professional_connections.custom_urls || []).map((url: any) => ({
        ...url,
        title: url.title || url.label || ''
      }));

      setCustomUrls(mappedUrls);
      setUploadedDocuments(data.professional_connections.uploaded_documents || []);
    }
  }, [data.professional_connections]);

  useEffect(() => { 
    if (data.resumeUrl) {
      const existingDocs = data.professional_connections?.uploaded_documents || [];
      const resumeDocExists = existingDocs.some((doc: any) => doc.method === 'resume');
      
      if (!resumeDocExists) {
        const resumeDoc = {
          id: `resume_${Date.now()}`,
          url: data.resumeUrl,
          name: 'Resume.pdf',
          size: 0,
          method: 'resume',
          uploadedAt: new Date().toISOString(),
          type: 'application/pdf'
        };
        
        const updatedDocs = [...existingDocs, resumeDoc];
        setUploadedDocuments(updatedDocs);
        
        updateData({
          ...data,
          professional_connections: {
            ...data.professional_connections,
            professional_connections: data.professional_connections?.professional_connections || [],
            custom_urls: data.professional_connections?.custom_urls || [],
            uploaded_documents: updatedDocs
          }
        });
      } else {
        const updatedDocs = existingDocs.map((doc: any) => 
          doc.method === 'resume' 
            ? { ...doc, url: data.resumeUrl, uploadedAt: new Date().toISOString() }
            : doc
        );
        
        setUploadedDocuments(updatedDocs);
        
        updateData({
          ...data,
          professional_connections: {
            ...data.professional_connections,
            professional_connections: data.professional_connections?.professional_connections || [],
            custom_urls: data.professional_connections?.custom_urls || [],
            uploaded_documents: updatedDocs
          }
        });
      }
    }
  }, [data.resumeUrl]);

  const getAuthToken = () => {
    try {
      return (
        localStorage.getItem('access_token') ||
        sessionStorage.getItem('access_token') ||
        ''
      );
    } catch {
      return '';
    }
  };

  const uploadDocumentToServer = async (_file: File) => {
    throw new Error('Deprecated: Use syncProfessionalConnections with file');
  };

  const syncProfessionalConnections = async (_updatedDocs: any[] = uploadedDocuments, filesToUpload?: File[] | undefined) => {
    const formData = new FormData();
    const token = getAuthToken();

    formData.append('professional_connections', JSON.stringify([]));

    const customUrlsData = customUrls.map((u: any) => ({ id: u.id, title: u.title, url: u.url }));
    formData.append('custom_urls', JSON.stringify(customUrlsData));

    formData.append('uploaded_documents', JSON.stringify(_updatedDocs || []));

    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const endpoint = `${API_BASE_URL}/api/profile/step/professional-connections`;

    const res = await fetch(endpoint, {
      method: 'PUT',
      headers,
      credentials: 'include',
      body: formData,
    });

    if (!res.ok) {
      let message = 'Failed to update professional connections';
      try {
        const err = await res.json();
        console.error('Error response:', err);
        message =  err?.message ;
      } catch {
        console.error('Failed to parse error response');
      }
      throw new Error(message);
    }

    const result = await res.json().catch(() => ({}));
    return result;
  };

  const uploadDocumentsToDocumentEndpoint = async (files: File[]) => {
    if (!files || files.length === 0) return;
    const token = getAuthToken();
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const endpoint = `${API_BASE_URL}/api/profile/step/professional-connections/document`;

    for (const file of files) {
      const formData = new FormData();
      formData.append('document', file, file.name);
      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        credentials: 'include',
        body: formData,
      });
      if (!res.ok) {
        let message = 'Failed to upload document';
        try {
          const err = await res.json();
          message = err?.error || err?.message || message;
        } catch { }
        throw new Error(message);
      }
    }
  };

  const connectPlatform = (platform: string) => {
    const connections = { ...data.connections };
    connections[platform] = {
      connected: true,
      connectedAt: new Date().toISOString(),
      username: `user_${platform}`
    };
    updateData({ ...data, connections });
    toast.success(`${platform.charAt(0).toUpperCase() + platform.slice(1)} connected successfully!`);
  };

  const generateUUID = () => {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  };

  const generateQRCode = async (uploadId: string) => {
    try {
      const uploadUrl = `${window.location.origin}/qr-upload/${uploadId}?userId=${user?.id}`;
      const qrDataUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(uploadUrl)}`;
      setQrCodeDataUrl(qrDataUrl);
      setShowQrModal(true);
    } catch (error) {
      console.error('Error generating QR code:', error);
      toast.error('Failed to generate QR code');
    }
  };

  const handleQRCodeUpload = async () => {
    const uploadId = generateUUID();
    setQrUploadId(uploadId);
    await generateQRCode(uploadId);
    startQRUploadPolling(uploadId);
  };

  const handleLinkCodeStart = async () => {
    try {
      const uploadId = generateUUID();
      setLinkUploadId(uploadId);
      const uploadUrl = `${window.location.origin}/qr-upload/${uploadId}`;
      setLinkUrl(uploadUrl);
      setShowLinkModal(true);
      startLinkUploadPolling(uploadId);
    } catch (error) {
      console.error('Error creating link code:', error);
      toast.error('Failed to create link');
    }
  };

  const checkQRUploadStatus = async (uploadId: string) => {
    try {
      const headers: Record<string, string> = {};
      const token = getAuthToken();
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const endpoint = `${API_BASE_URL}/api/profile/step/professional-connections/qr-status/${uploadId}`;
      const res = await fetch(endpoint, {
        method: 'GET',
        headers,
        credentials: 'include',
      });

      if (res.ok) {
        const result = await res.json();
        if (result.uploaded && result.document) {
          const newDoc = {
            id: result.document.id || generateUUID(),
            url: result.document.url,
            name: result.document.name || 'Document uploaded via QR',
            size: result.document.size || 0,
            method: 'qr',
            uploadedAt: result.document.uploaded_at || new Date().toISOString(),
            type: result.document.type || 'application/pdf'
          };

          let nextDocs: any[] = [];
          setUploadedDocuments((prev) => {
            nextDocs = [...prev, newDoc];
            return nextDocs;
          });

          const updatedData = {
            ...data,
            professional_connections: {
              ...data.professional_connections,
              professional_connections: data.professional_connections?.professional_connections || [],
              custom_urls: data.professional_connections?.custom_urls || [],
              uploaded_documents: nextDocs
            }
          };

          updateData(updatedData);

          await syncProfessionalConnections(nextDocs);

          setShowQrModal(false);
          setQrCodeDataUrl('');
          toast.success('Document uploaded successfully via QR code!');
          onNext();
          return true;
        }
      }
      return false;
    } catch (error) {
      console.error('Error checking QR upload status:', error);
      return false;
    }
  };

  const checkLinkUploadStatus = async (uploadId: string) => {
    try {
      const headers: Record<string, string> = {};
      const token = getAuthToken();
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const endpoint = `${API_BASE_URL}/api/profile/step/professional-connections/qr-status/${uploadId}`;
      const res = await fetch(endpoint, {
        method: 'GET',
        headers,
        credentials: 'include',
      });

      if (res.ok) {
        const result = await res.json();
        if (result.uploaded && result.document) {
          const newDoc = {
            id: result.document.id || generateUUID(),
            url: result.document.url,
            name: result.document.name || 'Document uploaded via Link',
            size: result.document.size || 0,
            method: 'link',
            uploadedAt: result.document.uploaded_at || new Date().toISOString(),
            type: result.document.type || 'application/pdf'
          };

          let nextDocs: any[] = [];
          setUploadedDocuments((prev) => {
            nextDocs = [...prev, newDoc];
            return nextDocs;
          });

          const updatedData = {
            ...data,
            professional_connections: {
              ...data.professional_connections,
              professional_connections: data.professional_connections?.professional_connections || [],
              custom_urls: data.professional_connections?.custom_urls || [],
              uploaded_documents: nextDocs
            }
          };

          updateData(updatedData);

          await syncProfessionalConnections(nextDocs);

          setShowLinkModal(false);
          setLinkUrl('');
          toast.success('Document uploaded successfully via Link!');
          onNext();
          return true;
        }
      }
      return false;
    } catch (error) {
      console.error('Error checking Link upload status:', error);
      return false;
    }
  };

  const startQRUploadPolling = (uploadId: string) => {
    const pollInterval = setInterval(async () => {
      const uploaded = await checkQRUploadStatus(uploadId);
      if (uploaded) {
        clearInterval(pollInterval);
      }
    }, 2000);

    setTimeout(() => {
      clearInterval(pollInterval);
      if (showQrModal) {
        toast.error('QR upload timed out. Please try again.');
        setShowQrModal(false);
        setQrCodeDataUrl('');
      }
    }, 300000);
  };

  const startLinkUploadPolling = (uploadId: string) => {
    const pollInterval = setInterval(async () => {
      const uploaded = await checkLinkUploadStatus(uploadId);
      if (uploaded) {
        clearInterval(pollInterval);
      }
    }, 2000);

    setTimeout(() => {
      clearInterval(pollInterval);
      if (showLinkModal) {
        toast.error('Link upload timed out. Please try again.');
        setShowLinkModal(false);
        setLinkUrl('');
      }
    }, 300000);
  };

  const addCustomUrl = () => {
    const newUrl = {
      id: generateUUID(),
      title: '',
      url: ''
    };
    const updated = [...customUrls, newUrl];
    setCustomUrls(updated);
    updateData({
      ...data,
      professional_connections: {
        ...data.professional_connections,
        professional_connections: data.professional_connections?.professional_connections || [],
        custom_urls: updated,
        uploaded_documents: data.professional_connections?.uploaded_documents || []
      }
    });
    toast.success('New URL field added!');
  };

  const updateCustomUrl = (id: string, field: 'title' | 'url', value: string) => {
    const updated = customUrls.map((item: {
      id: string;
      title: string;
      url: string
    }) =>
      item.id === id ? { ...item, [field]: value } : item
    );
    setCustomUrls(updated);
    updateData({
      ...data,
      professional_connections: {
        ...data.professional_connections,
        professional_connections: data.professional_connections?.professional_connections || [],
        custom_urls: updated,
        uploaded_documents: data.professional_connections?.uploaded_documents || []
      }
    });
  };

  const removeCustomUrl = (id: string) => {
    const updated = customUrls.filter((item: { id: string }) => item.id !== id);
    setCustomUrls(updated);
    updateData({
      ...data,
      professional_connections: {
        ...data.professional_connections,
        professional_connections: data.professional_connections?.professional_connections || [],
        custom_urls: updated,
        uploaded_documents: data.professional_connections?.uploaded_documents || []
      }
    });
    toast.success('URL removed successfully!');
  };

  const extractDataWithGemini = async (file: File) => {
    try {
      // Convert file to base64 for Gemini API
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = reader.result as string;
          resolve(result.split(',')[1]); // Remove data:application/pdf;base64, prefix
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const GEMINI_API_KEY = (import.meta as any).env?.VITE_GEMINI_API_KEY || "AIzaSyCXjXCkQjwraFvXM2NzPqYAibffcIpDsUU";
      const MODEL_NAME = "gemini-2.0-flash";

      const prompt = `
        Extract education and work experience information from this resume. 
        Return ONLY a valid JSON object with this exact structure:
        {
          "education": [
            {
              "organization": "University Name",
              "location": "City, State/Country",
              "courseType": "bachelor|master|doctorate|certificate|associate|high_school|other",
              "topics": "Field of Study/Major",
              "yearCompleted": "YYYY",
              "narrative": "Brief description of achievements or relevant details"
            }
          ],
          "workExperience": [
            {
              "company": "Company Name",
              "title": "Job Title",
              "location": "City, State",
              "startDate": "YYYY-MM-DD",
              "endDate": "YYYY-MM-DD or empty string if current",
              "isCurrent": true/false,
              "summary": "Job description and key achievements"
            }
          ]
        }
        
        Rules:
        - If endDate is empty or "Present" or "Current", set isCurrent to true
        - Use standard course types: bachelor, master, doctorate, certificate, associate, high_school, other
        - Format dates as YYYY-MM-DD, use 01-01 for month/day if not specified
        - Extract only the most recent and relevant entries
        - Return empty arrays if no data found
        - Ensure JSON is valid and properly formatted
      `;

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
                parts: [
                  { text: prompt },
                  {
                    inline_data: {
                      mime_type: file.type || 'application/pdf',
                      data: base64
                    }
                  }
                ],
              },
            ],
            generationConfig: {
              temperature: 0.1,
              topK: 32,
              topP: 1,
              maxOutputTokens: 2048,
            },
          }),
        }
      );

      if (!response.ok) {
        throw new Error(`Gemini API failed: ${response.status}`);
      }

      const result = await response.json();
      const generatedText = result?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

      if (!generatedText) {
        throw new Error('No content generated from Gemini');
      }

      // Clean possible markdown code fences and parse JSON robustly
      const cleaned = generatedText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```\s*$/i, '')
        .trim();

      let extractedData: any;
      try {
        extractedData = JSON.parse(cleaned);
      } catch (e) {
        // Fallback: try to extract JSON object substring
        const startIdx = cleaned.indexOf('{');
        const endIdx = cleaned.lastIndexOf('}');
        if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
          const jsonSlice = cleaned.slice(startIdx, endIdx + 1);
          extractedData = JSON.parse(jsonSlice);
        } else {
          console.error('Failed to parse Gemini JSON:', e);
          throw new Error('Gemini returned unparseable JSON');
        }
      }
      return {
        education: extractedData.education || [],
        workExperience: extractedData.workExperience || []
      };
    } catch (error) {
      console.error('Error extracting data with Gemini:', error);
      return { education: [], workExperience: [] };
    }
  };

  const handleResumeUpdate = async (file: File) => {
    setUpdatingResume(true);
    try {
      // Extract data using Gemini API
      const extractedData = await extractDataWithGemini(file);
      
      // Merge extracted data with existing data (prioritize extracted data)
      const mergedEducation = extractedData.education.length > 0 ? extractedData.education : (data.education || []);
      const mergedWorkExperience = extractedData.workExperience.length > 0 ? extractedData.workExperience : (data.workExperience || []);

      // Prepare education and work experience data in the format expected by the API
      const eduPayload = mergedEducation.map((e: any) => {
        const computedStatus = e.yearCompleted ? 
          (new Date(`${e.yearCompleted}-12-31`) > new Date() ? 'in progress' : 'completed') : 
          'in progress';
        return {
          institution: e.organization || '',
          degree: e.courseType || '',
          field_of_study: e.topics || '',
          year: e.yearCompleted || '',
          gpa: undefined,
          location: e.location || '',
          description: e.narrative || '',
          is_current: computedStatus === 'in progress',
          status: computedStatus,
        };
      });

      const workPayload = mergedWorkExperience.map((w: any) => ({
        company: w.company || '',
        position: w.title || '',
        start_date: w.startDate || '',
        end_date: w.isCurrent ? '' : (w.endDate || ''),
        description: w.summary || '',
        is_current: w.isCurrent || false,
        location: w.location || '',
        achievements: [],
      }));

      const formData = new FormData();
      formData.append('resume', file);
      formData.append('education', JSON.stringify(eduPayload));
      formData.append('work_experience', JSON.stringify(workPayload));
      
      const token = getAuthToken();
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      
      const res = await fetch(`${API_BASE_URL}/api/profile/step/education-experience`, {
        method: 'PUT',
        headers,
        credentials: 'include',
        body: formData,
      });
      
      if (!res.ok) {
        const errorText = await res.text();
        console.error('Resume upload failed:', errorText);
        throw new Error(`Failed to upload resume: ${res.status} - ${errorText}`);
      }
      
      const result = await res.json().catch(() => ({}));
      
      const resumeUrl = result?.resume_url || 
                       result?.data?.resume_url || 
                       result?.data?.education_experience?.resume_url ||
                       result?.education_experience?.resume_url;
      
      if (resumeUrl) {
        // Update the main data with extracted education and work experience
        const updatedData = { 
          ...data, 
          resumeUrl,
          education: mergedEducation,
          workExperience: mergedWorkExperience
        };
        
        const existingDocs = data.professional_connections?.uploaded_documents || [];
        const resumeDocExists = existingDocs.some((doc: any) => doc.method === 'resume');
        
        if (!resumeDocExists) {
          const resumeDoc = {
            id: `resume_${Date.now()}`,
            url: resumeUrl,
            name: file.name,
            size: file.size,
            method: 'resume',
            uploadedAt: new Date().toISOString(),
            type: file.type || 'application/pdf'
          };
          
          updatedData.professional_connections = {
            ...data.professional_connections,
            professional_connections: data.professional_connections?.professional_connections || [],
            custom_urls: data.professional_connections?.custom_urls || [],
            uploaded_documents: [...existingDocs, resumeDoc]
          };
        } else {
          const updatedDocs = existingDocs.map((doc: any) => 
            doc.method === 'resume' 
              ? { ...doc, url: resumeUrl, name: file.name, size: file.size, uploadedAt: new Date().toISOString() }
              : doc
          );
          
          updatedData.professional_connections = {
            ...data.professional_connections,
            professional_connections: data.professional_connections?.professional_connections || [],
            custom_urls: data.professional_connections?.custom_urls || [],
            uploaded_documents: updatedDocs
          };
        }
        
        // Update the parent component data with the extracted education and work experience
        updateData(updatedData);
        setUploadedDocuments(updatedData.professional_connections.uploaded_documents);
        
        // Auto-save extracted data to backend (Edit API) after Gemini completes
        try {
          const autoEduPayload = mergedEducation.map((e: any) => {
            const computedStatus = e.yearCompleted ?
              (new Date(`${e.yearCompleted}-12-31`) > new Date() ? 'in progress' : 'completed') :
              'in progress';
            return {
              institution: e.organization || '',
              degree: e.courseType || '',
              field_of_study: e.topics || '',
              year: e.yearCompleted || '',
              gpa: undefined,
              location: e.location || '',
              description: e.narrative || '',
              is_current: computedStatus === 'in progress',
              status: computedStatus,
            };
          });

          const autoWorkPayload = mergedWorkExperience.map((w: any) => ({
            company: w.company || '',
            position: w.title || '',
            start_date: w.startDate || '',
            end_date: w.isCurrent ? '' : (w.endDate || ''),
            description: w.summary || '',
            is_current: w.isCurrent || false,
            location: w.location || '',
            achievements: [],
          }));

          const savePayload = {
            education: autoEduPayload,
            work_experience: autoWorkPayload,
            resume_url: resumeUrl,
          };

          const saveHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
          const bearer = getAuthToken();
          if (bearer) saveHeaders['Authorization'] = `Bearer ${bearer}`;

          const saveRes = await fetch(`${API_BASE_URL}/api/profile/step/education-experience`, {
            method: 'PUT',
            headers: saveHeaders,
            credentials: 'include',
            body: JSON.stringify(savePayload),
          });

          if (!saveRes.ok) {
            const t = await saveRes.text();
            console.error('Auto-save failed:', t);
            toast.error('Resume updated, but auto-save to profile failed.');
          } else {
            if (extractedData.education.length > 0 || extractedData.workExperience.length > 0) {
              toast.success(`Resume updated and saved! Extracted ${extractedData.education.length} education and ${extractedData.workExperience.length} experience entries.`);
            } else {
              toast.success('Resume updated and saved successfully!');
            }
          }
        } catch (autoSaveErr) {
          console.error('Auto-save error:', autoSaveErr);
          toast.error('Resume updated, but auto-save to profile failed.');
        }
      } else {
        console.error('No resume URL found in response');
        toast.error('Failed to get resume URL from server response');
      }
    } catch (err: any) {
      console.error('Error updating resume:', err);
      toast.error(typeof err?.message === 'string' ? err.message : 'Failed to update resume');
    } finally {
      setUpdatingResume(false);
    }
  };

  const handleDocumentUpload = async (method: 'local' | 'qr' | 'link', file?: File) => {
    if (method === 'local' && file) {
      try {
        setPendingFiles((prev) => [...prev, file]);
        const stagedDoc = {
          id: generateUUID(),
          url: undefined,
          name: file.name,
          size: file.size,
          method,
          uploadedAt: new Date().toISOString(),
          type: file.type || 'application/pdf'
        };

        let nextDocs: any[] = [];
        setUploadedDocuments((prev) => {
          nextDocs = [...prev, stagedDoc];
          return nextDocs;
        });
        updateData({
          ...data,
          professional_connections: {
            ...data.professional_connections,
            professional_connections: data.professional_connections?.professional_connections || [],
            custom_urls: data.professional_connections?.custom_urls || [],
            uploaded_documents: nextDocs
          }
        });
        toast.success('Document uploaded successfully.');
      } catch (err: any) {
        toast.error(typeof err?.message === 'string' ? err.message : 'Failed to upload document');
      }
      return;
    }

    if (method === 'qr') {
      await handleQRCodeUpload();
      return;
    }

    if (method === 'link') {
      await handleLinkCodeStart();
      return;
    }
  };

  const removeDocument = (id: string) => {
    const docToRemove = uploadedDocuments.find((doc: any) => doc.id === id);
    const isResumeDoc = docToRemove?.method === 'resume';
    
    let nextDocs: any[] = [];
    setUploadedDocuments((prev) => {
      nextDocs = prev.filter((doc: { id: string }) => doc.id !== id);
      return nextDocs;
    });
    
    const updatedData = {
      ...data,
      professional_connections: {
        ...data.professional_connections,
        professional_connections: data.professional_connections?.professional_connections || [],
        custom_urls: data.professional_connections?.custom_urls || [],
        uploaded_documents: nextDocs
      }
    };
    
    if (isResumeDoc) {
      updatedData.resumeUrl = '';
    }
    
    updateData(updatedData);
    toast.success('Document removed. Changes will be saved on Continue.');
  };

  const handleSaveAndContinue = async () => {
    try {
      const professionalConnectionsData = {
        professional_connections: data.professional_connections?.professional_connections || [],
        custom_urls: customUrls,
        uploaded_documents: uploadedDocuments
      };

      updateData({
        ...data,
        professional_connections: professionalConnectionsData
      });

      const result = await syncProfessionalConnections(uploadedDocuments, undefined);

      if (pendingFiles.length > 0) {
        await uploadDocumentsToDocumentEndpoint(pendingFiles);
      }

      toast.success('Data saved successfully!');
      setPendingFiles([]);
      onComplete();
    } catch (err: any) {
      console.error('Error saving data:', err);
      toast.error(typeof err?.message === 'string' ? err.message : 'Failed to save data');
    }
  };

  const platforms = [
    { key: 'linkedin', name: 'LinkedIn', icon: Linkedin, color: 'bg-blue-600' },
    { key: 'instagram', name: 'Instagram', icon: Instagram, color: 'bg-pink-500' },
    { key: 'youtube', name: 'YouTube', icon: Youtube, color: 'bg-red-600' },
    { key: 'github', name: 'GitHub', icon: Github, color: 'bg-gray-800' },
  ];

  const cloudPlatforms = [
    { key: 'google_drive', name: 'Google Drive', icon: FolderOpen },
    { key: 'onedrive', name: 'OneDrive', icon: FolderOpen },
    { key: 'sharepoint', name: 'SharePoint', icon: FolderOpen },
  ];

  return (
    <div className="space-y-8">
      {showQrModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-[2px] flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Upload via QR Code</h3>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  setShowQrModal(false);
                  setQrCodeDataUrl('');
                }}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
            <div className="text-center space-y-4">
              <div className="flex justify-center">
                {qrCodeDataUrl && (
                  <img
                    src={qrCodeDataUrl}
                    alt="QR Code for document upload"
                    className="w-64 h-64 border rounded-lg"
                  />
                )}
              </div>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  Scan this QR code with your mobile device to upload documents
                </p>
                <p className="text-xs text-muted-foreground">
                  Upload ID: {qrUploadId}
                </p>
              </div>
              <div className="flex justify-center">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowQrModal(false);
                    setQrCodeDataUrl('');
                  }}
                  className="w-32"
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
      {showLinkModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Upload via Link</h3>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  setShowLinkModal(false);
                  setLinkUrl('');
                }}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
            <div className="space-y-4">
              <div>
                <Label className="mb-2 block">Share this link</Label>
                <div className="flex items-center space-x-2">
                  <Input readOnly value={linkUrl} />
                  <Button
                    variant="outline"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(linkUrl);
                        toast.success('Link copied to clipboard');
                      } catch (e) {
                        toast.error('Failed to copy link');
                      }
                    }}
                  >
                    Copy
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mt-2">Upload ID: {linkUploadId}</p>
              </div>
              <div className="flex justify-end">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowLinkModal(false);
                    setLinkUrl('');
                  }}
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* <div>
        <h3 className="mb-4">Professional & Social Platforms</h3>
        <div className="space-y-4">
          {platforms.map((platform) => {
            const Icon = platform.icon;
            const isConnected = data.connections?.[platform.key]?.connected;
            return (
              <div key={platform.key} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className={`p-2 rounded-lg ${platform.color} text-white`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-medium">{platform.name}</p>
                    <p className="text-sm text-muted-foreground">
                      Connect your {platform.name} profile
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  {isConnected && (
                    <Badge variant="secondary" className="bg-green-100 text-green-800">
                      Connected
                    </Badge>
                  )}
                  <Button
                    onClick={() => connectPlatform(platform.key)}
                    variant={isConnected ? "outline" : "default"}
                    size="sm"
                    disabled={isConnected}
                  >
                    {isConnected ? 'Connected' : 'Connect'}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div> */}

      {/* Cloud Storage Platforms */}
      {/* <div>
        <h3 className="mb-4">Cloud Storage Access</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Connect your cloud storage to showcase portfolios, documents, and work samples.
        </p>
        <div className="space-y-4">
          {cloudPlatforms.map((platform) => {
            const Icon = platform.icon;
            const isConnected = data.connections?.[platform.key]?.connected;

            return (
              <div key={platform.key} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="p-2 rounded-lg bg-blue-100 text-blue-600">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-medium">{platform.name}</p>
                    <p className="text-sm text-muted-foreground">
                      Access your {platform.name} files
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  {isConnected && (
                    <Badge variant="secondary" className="bg-green-100 text-green-800">
                      Connected
                    </Badge>
                  )}
                  <Button
                    onClick={() => connectPlatform(platform.key)}
                    variant={isConnected ? "outline" : "default"}
                    size="sm"
                    disabled={isConnected}
                  >
                    {isConnected ? 'Connected' : 'Connect'}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div> */}
      <div>
        <h3 className="mb-4">Professional Resources</h3>
        <Tabs defaultValue="urls" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="urls">URLs</TabsTrigger>
            <TabsTrigger value="documents">Documents</TabsTrigger>
          </TabsList>
          <TabsContent value="urls" className="space-y-4 mt-6">
            <div className="flex items-center justify-between">
              <Label>Professional URLs</Label>
              <Button onClick={addCustomUrl} variant="outline" size="sm">
                <Plus className="w-4 h-4 mr-2" />
                Add URL
              </Button>
            </div>
            <div className="space-y-4">
              {customUrls.map((item: { id: string, title: string, url: string }) => (
                <div key={item.id} className="flex space-x-2">
                  <div className="flex-1">
                    <Input
                      value={item.title}
                      onChange={(e) => updateCustomUrl(item.id, 'title', e.target.value)}
                      placeholder="Label (e.g., Portfolio, Blog, etc.)"
                    />
                  </div>
                  <div className="flex-2">
                    <Input
                      type="url"
                      value={item.url}
                      onChange={(e) => updateCustomUrl(item.id, 'url', e.target.value)}
                      placeholder="https://example.com"
                    />
                  </div>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => removeCustomUrl(item.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    disabled={!item.url}
                    onClick={() => {
                      if (!item.url) return;
                      const hasProtocol = /^(https?:)?\/\//i.test(item.url);
                      const targetUrl = hasProtocol ? item.url : `https://${item.url}`;
                      window.open(targetUrl, '_blank', 'noopener,noreferrer');
                    }}
                  >
                    <ExternalLink className="w-4 h-4" />
                  </Button>
                </div>
              ))}
              {customUrls.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  <Link2 className="w-8 h-8 mx-auto mb-2 text-muted-foreground/50" />
                  <p>No URLs added yet</p>
                  <p className="text-sm">Add your portfolio, blog, or other professional links</p>
                </div>
              )}
            </div>
          </TabsContent>
          <TabsContent value="documents" className="space-y-4 mt-6">
            <div>
              <Label className="mb-4 block">Upload Documents</Label>
              <div className="grid grid-cols-2 md:grid-cols-2 gap-4 mb-6">
                <div className="p-4 border rounded-lg text-center">
                  <Upload className="w-8 h-8 mx-auto mb-2 text-blue-600" />
                  <h4 className="mb-2">Local Device</h4>
                  <p className="text-sm text-muted-foreground mb-3">
                    Upload files from your computer
                  </p>
                  <Button
                    size="sm"
                    onClick={() => {
                      const input = document.createElement('input');
                      input.type = 'file';
                      input.multiple = true;
                      input.accept = '.pdf,.doc,.docx,.txt';
                      input.onchange = async (e) => {
                        const files = (e.target as HTMLInputElement).files;
                        if (files) {
                          for (const file of Array.from(files)) {
                            await handleDocumentUpload('local', file);
                          }
                        }
                      };
                      input.click();
                    }}
                  >
                    Choose Files
                  </Button>
                </div>
                <div className="p-4 border rounded-lg text-center">
                  <QrCode className="w-8 h-8 mx-auto mb-2 text-green-600" />
                  <h4 className="mb-2">QR Code</h4>
                  <p className="text-sm text-muted-foreground mb-3">
                    Scan QR code to upload from mobile
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleDocumentUpload('qr')}
                  >
                    <Camera className="w-4 h-4 mr-2" />
                    Generate QR
                  </Button>
                </div>
                {/* <div className="p-4 border rounded-lg text-center">
                  <Link2 className="w-8 h-8 mx-auto mb-2 text-purple-600" />
                  <h4 className="mb-2">Link Code</h4>
                  <p className="text-sm text-muted-foreground mb-3">
                    Upload via shareable link
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleDocumentUpload('link')}
                  >
                    Get Link
                  </Button>
                </div> */}
              </div>
              <div className="space-y-2">
                <Label>Uploaded Documents</Label>
                {uploadedDocuments.length > 0 ? (
                  <div className="space-y-2">
                    {uploadedDocuments.map((doc: any) => (
                      <div key={doc.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center space-x-3">
                          <FileText className={`w-5 h-5 ${doc.method === 'resume' ? 'text-green-600' : 'text-blue-600'}`} />
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-medium">{doc.name}</p>
                              {doc.method === 'resume' && (
                                <Badge variant="secondary" className="bg-green-100 text-green-800 text-xs">
                                  Resume
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground">
                              Uploaded via {doc.method === 'resume' ? 'Education & Experience' : doc.method} • {new Date(doc.uploadedAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          {doc.method === 'resume' && (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={updatingResume}
                              onClick={() => {
                                const input = document.createElement('input');
                                input.type = 'file';
                                input.accept = '.pdf,.doc,.docx';
                                input.onchange = async (e) => {
                                  const file = (e.target as HTMLInputElement).files?.[0];
                                  if (file) {
                                    await handleResumeUpdate(file);
                                  }
                                };
                                input.click();
                              }}
                            >
                              {updatingResume ? (
                                <>
                                  <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                                  Updating...
                                </>
                              ) : (
                                <>
                                  <Upload className="w-4 h-4 mr-1" />
                                  Update
                                </>
                              )}
                            </Button>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => removeDocument(doc.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6 text-muted-foreground">
                    <FileText className="w-8 h-8 mx-auto mb-2 text-muted-foreground/50" />
                    <p>No documents uploaded yet</p>
                    <p className="text-sm">Upload your resume, portfolio, or certificates</p>
                  </div>
                )}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
      <div className="flex space-x-4">
        <Button onClick={onBack} variant="outline" className="flex-1" disabled={returnToProfile}>
          Back
        </Button>
        <Button onClick={handleSaveAndContinue} className="flex-1">
          Save & Continue
        </Button>
      </div>
    </div>
  );
}