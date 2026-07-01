import React, { useEffect, useMemo, useState } from 'react';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { FileText, Video, Eye, Calendar, Clock, User, Briefcase, Loader2, Target, Users, MessageSquare, Lightbulb, Download } from 'lucide-react';
import Anthropic from '@anthropic-ai/sdk';
import { AssessmentScores } from './AssessmentScores';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';
import { Document, Page, Text, View, StyleSheet, pdf } from '@react-pdf/renderer';
import { toast } from 'sonner';

type HistoryItem = {
  id?: string | number;
  title?: string;
  company?: string;
  interviewer?: string;
  startedAt?: string | number | Date;
  endedAt?: string | number | Date;
  durationMinutes?: number;
  score?: number;
  type?: string;
  topics?: string[];
  [key: string]: any;
};

const pdfStyles = StyleSheet.create({
  page: {
    paddingTop: 30,
    paddingBottom: 30,
    paddingHorizontal: 40,
    fontSize: 11,
    fontFamily: 'Helvetica',
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  infoSection: {
    marginBottom: 15,
  },
  infoRow: {
    marginBottom: 5,
    fontSize: 10,
  },
  infoLabel: {
    fontWeight: 'bold',
    marginRight: 5,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: '#cccccc',
    marginBottom: 15,
    marginTop: 5,
  },
  transcriptSection: {
    marginTop: 10,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  transcriptEntry: {
    marginBottom: 8,
    paddingBottom: 6,
    borderBottomWidth: 0.5,
    borderBottomColor: '#e0e0e0',
  },
  transcriptRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  speaker: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#07A3D1',
    width: 80,
    flexShrink: 0,
  },
  message: {
    fontSize: 10,
    color: '#333333',
    flex: 1,
    maxWidth: '60%',
  },
  timestamp: {
    fontSize: 9,
    color: '#666666',
    width: 120,
    textAlign: 'right',
    flexShrink: 0,
  },
});

export function InterviewHistory() {
  const [activeTab, setActiveTab] = useState<'all' | 'mock' | 'screening'>('all');
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [triggeredIds] = useState<Set<string | number>>(new Set());
  const [assessing, setAssessing] = useState<Set<string | number>>(new Set());
  const [openTranscriptId, setOpenTranscriptId] = useState<string | number | null>(null);
  const [openJobDetailsId, setOpenJobDetailsId] = useState<string | number | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState<string | number | null>(null);
  const [downloadingDocument, setDownloadingDocument] = useState<string | number | null>(null);
  const [openRecordingId, setOpenRecordingId] = useState<string | number | null>(null);
  const [recordingUrl, setRecordingUrl] = useState<string>('');
  const [loadingRecording, setLoadingRecording] = useState<string | number | null>(null);
  const apiBase = (import.meta as any).env?.VITE_API_BASE_URL as string || 'https://myndq-profile-backend.vercel.app';
  const anthropicsecret = (import.meta as any).env?.VITE_ANTHROPIC_API_KEY as string || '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';

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        setError('');
        const res = await fetch(`${apiBase}/api/interview-rooms/completed`, {
          method: 'GET',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' }
        });
        if (!res.ok) {
          throw new Error(`Request failed (${res.status})`);
        }
        const data = await res.json();
        const list: HistoryItem[] = Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : []);
        if (mounted) setItems(list);
      } catch (e: any) {
        if (mounted) setError(e?.message || 'Failed to load interview history');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    (async () => {
      for (let i = 0; i < items.length; i++) {
        const item = items[i] as any;
        const id = (item?.id ?? i) as string | number;
        if (triggeredIds.has(id)) continue;
        const transcript = item?.transcript || item?.interview_transcript || null;
        if (item?.interview_overview) {
          triggeredIds.add(id);
          continue;
        }
        if (!transcript) continue;

        try {
          triggeredIds.add(id);
          if (!anthropicsecret) {
            console.error('Anthropic assessment skipped: missing VITE_ANTHROPIC_API_KEY');
            continue;
          }

          const candidateProfile = [
            item?.candidate_profile,
            item?.candidate?.profile,
          ]
            .filter(Boolean)
            .join('\n') || 'N/A';

          const jobRequirements = [
            item?.job_requirements,
            item?.description,
            item?.skills ? `Skills: ${(Array.isArray(item.skills) ? item.skills.join(', ') : String(item.skills))}` : '',
            item?.job_title ? `Job Title: ${item.job_title}` : (item?.interview_title ? `Job Title: ${item.interview_title}` : ''),
            item?.company ? `Company: ${item.company}` : '',
            item?.level ? `Level: ${item.level}` : '',
            item?.category ? `Category: ${item.category}` : '',
            item?.job_id ? `Job ID: ${item.job_id}` : '',
          ]
            .filter(Boolean)
            .join('\n');

          let transcriptText = '';
          if (Array.isArray(transcript?.segments)) {
            transcriptText = transcript.segments
              .map((s: any) => `${s.speaker ? `${s.speaker}: ` : ''}${s.text ?? ''}`.trim())
              .join('\n');
          } else if (Array.isArray(transcript)) {
            transcriptText = transcript
              .map((s: any) => {
                if (typeof s === 'string') return s;
                return `${s.speaker ? `${s.speaker}: ` : ''}${s.text || s.message || s.content || ''}`.trim();
              })
              .join('\n');
          } else if (typeof transcript === 'object' && transcript !== null) {
            try {
              transcriptText = JSON.stringify(transcript);
            } catch {
              transcriptText = '';
            }
          } else {
            transcriptText = String(transcript ?? '').trim();
          }
          if (!transcriptText || transcriptText === '[object Object]') {
            transcriptText = 'N/A - Transcript data not available in expected format.';
          }

          setAssessing((prev) => {
            const next = new Set(prev);
            next.add(id);
            return next;
          });

          const anthropic = new Anthropic({ apiKey: anthropicsecret, dangerouslyAllowBrowser: true });

          const contentText = `You are an experienced hiring manager with expertise in assessing candidates across multiple dimensions: technical skills, behavioral competencies, culture fit, experience, problem-solving abilities, and communication skills. You will evaluate a candidate's fit for a specific role based on their profile, the job requirements, and their interview performance.

Here is the candidate's profile:
<candidate_profile>
${candidateProfile}
</candidate_profile>

Here are the job requirements:
<job_requirements>
${jobRequirements}
</job_requirements>

Here is the interview transcript:
<interview_transcript>
${transcriptText}
</interview_transcript>

Your task is to thoroughly assess the candidate across all relevant dimensions and produce a comprehensive JSON evaluation report.

## Assessment Framework

Evaluate the candidate on these six key dimensions, each scored out of 100:

*Technical Skills (0-100): Assess depth of technical knowledge, proficiency with required technologies, coding ability, and technical problem-solving demonstrated during the interview.

Behavioral (0-100): Evaluate leadership qualities, teamwork, adaptability, work ethic, and behavioral responses to situational questions.

Culture Fit (0-100): Determine alignment with company values, work style compatibility, and how well the candidate would integrate with the team and organizational culture.

Experience (0-100): Assess relevance of past experience, career progression, achievements, and how well their background matches the role requirements.

Communication (0-100): Evaluate clarity of expression, listening skills, ability to explain complex concepts, and overall communication effectiveness during the interview.

Problem Solving (0-100)*: Assess analytical thinking, approach to challenges, creativity in solutions, and logical reasoning demonstrated through interview responses.

## Analysis Process

Before providing your final assessment, use the scratchpad below to analyze each dimension:

<scratchpad>
[Analyze each of the six dimensions systematically. For each dimension, note specific evidence from the interview transcript, candidate profile, and job requirements. Consider both strengths and weaknesses. Calculate preliminary scores and justify your reasoning.]
</scratchpad>

## Output Requirements

After your analysis, provide your assessment in the following JSON format. Calculate the overall score as the average of all six dimension scores, rounded to the nearest whole number.

IMPORTANT: All assessment scores must be NUMERIC VALUES between 0 and 100 (integers). Do NOT include "/100" in the score values. If you cannot assess a particular dimension due to insufficient data, use 0 as the default score.

json
{
  "overall_score": "[percentage]%",
  "job_id": "[extract from job requirements if available, otherwise use 'N/A']",
  "job_title": "[extract from job requirements]",
  "interview_type": "[determine from context]",
  "main_interview_goal": "[determine from context - e.g., 'Technical Assessment', 'Behavioral Assessment', 'Mixed Assessment']",
  "interviewers": "[extract from transcript if available]",
  "interview_date_time": "[extract if available, otherwise 'N/A']",
  "interview_id": "[extract if available, otherwise 'N/A']",
  "interview_length": "[extract or estimate from transcript]",
  "topics_covered": "[list main topics discussed during interview]",
  "assessment_scores": {
    "technical_skills": [numeric score 0-100],
    "behavioral": [numeric score 0-100], 
    "culture_fit": [numeric score 0-100],
    "experience": [numeric score 0-100],
    "communication": [numeric score 0-100],
    "problem_solving": [numeric score 0-100]
  },
  "overall_feedback": "[2-3 sentence summary of candidate's performance. If unable to assess due to missing data, clearly state this limitation.]",
  "strengths": "[list 3-5 key strengths observed, or 'Cannot be determined without candidate profile or interview transcript data' if unavailable]",
  "areas_for_improvement": "[list 2-4 areas where candidate could improve, or 'Cannot be determined without candidate profile or interview transcript data' if unavailable]"
}

Note: Each score in assessment_scores must be a number (e.g., 75), not a string (e.g., "75" or "75/100"). If candidate profile or transcript data is insufficient or contains errors, use 0 for all scores and clearly explain the limitation in overall_feedback.


Your final response should contain only the completed JSON assessment report, without any additional text or explanations outside the JSON structure.`;

          const msg = await anthropic.messages.create({
            model: "claude-sonnet-4-5",
            max_tokens: 4000,
            temperature: 1,
            messages: [
              {
                role: "user",
                content: [
                  {
                    type: "text",
                    text: contentText
                  }
                ]
              }
            ]
          });

          const text = Array.isArray((msg as any)?.content)
            ? (msg as any).content
              .map((b: any) => (b?.type === 'text' ? (b?.text ?? '') : ''))
              .filter(Boolean)
              .join('\n')
            : ((msg as any)?.content?.[0]?.text ?? '');

          const normalizeAssessment = (data: any): any => {
            if (!data || typeof data !== 'object') return data;
            
            const normalized: any = { ...data };
            
            // Normalize assessment_scores
            if (normalized.assessment_scores && typeof normalized.assessment_scores === 'object') {
              const scores: any = {};
              const scoreKeys = ['technical_skills', 'behavioral', 'culture_fit', 'experience', 'communication', 'problem_solving'];
              scoreKeys.forEach(key => {
                const scoreValue = normalized.assessment_scores[key];
                if (typeof scoreValue === 'number') {
                  scores[key] = Number.isFinite(scoreValue) && scoreValue >= 0 && scoreValue <= 100 ? Math.round(scoreValue) : 0;
                } else if (typeof scoreValue === 'string') {
                  const match = scoreValue.match(/^(\d+(?:\.\d+)?)/);
                  if (match) {
                    const num = parseFloat(match[1]);
                    scores[key] = Number.isFinite(num) && num >= 0 && num <= 100 ? Math.round(num) : 0;
                  } else {
                    scores[key] = 0;
                  }
                } else {
                  scores[key] = 0;
                }
              });
              normalized.assessment_scores = scores;
            }
            
            // Normalize text fields to avoid [object Object]
            const textFields = ['overall_feedback', 'strengths', 'areas_for_improvement'];
            textFields.forEach(field => {
              if (normalized[field] && typeof normalized[field] !== 'string') {
                try {
                  normalized[field] = JSON.stringify(normalized[field]);
                } catch {
                  normalized[field] = '';
                }
              }
              if (typeof normalized[field] === 'string') {
                normalized[field] = normalized[field].replace(/\[object Object\]/g, 'N/A (data format error)');
              }
            });
            
            return normalized;
          };

          try {
            const json = JSON.parse(text);
            const normalizedJson = normalizeAssessment(json);

            const apiBase = (import.meta as any).env?.VITE_API_BASE_URL as string || 'http://localhost:3030';
            const url = `${apiBase}/api/interview-rooms/${id}`;
            try {
              const saveResp = await fetch(url, {
                method: 'PUT',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ interview_overview: normalizedJson }),
              });
              if (!saveResp.ok) {
                const errTxt = await saveResp.text();
                console.error('Failed to save interview_overview', id, errTxt);
              } else {
                setItems((prev) => prev.map((p, idx) => (idx === i || (p as any)?.id === id ? { ...p, interview_overview: normalizedJson } : p)));
              }
            } catch (persistErr) {
              console.error('Error saving interview_overview', id, persistErr);
            }
          } catch {
            const match = text.match(/\{[\s\S]*\}/);
            if (match) {
              try {
                const extracted = JSON.parse(match[0]);
                const normalizedExtracted = normalizeAssessment(extracted);
                console.log({ id, result: normalizedExtracted });

                const apiBase = (import.meta as any).env?.VITE_API_BASE_URL as string || 'http://localhost:3030';
                const url = `${apiBase}/api/interview-rooms/${id}`;
                try {
                  const saveResp = await fetch(url, {
                    method: 'PUT',
                    credentials: 'include',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ interview_overview: normalizedExtracted }),
                  });
                  if (!saveResp.ok) {
                    const errTxt = await saveResp.text();
                    console.error('Failed to save interview_overview', id, errTxt);
                  } else {
                    setItems((prev) => prev.map((p, idx) => (idx === i || (p as any)?.id === id ? { ...p, interview_overview: normalizedExtracted } : p)));
                  }
                } catch (persistErr) {
                  console.error('Error saving interview_overview', id, persistErr);
                }
              } catch {
                console.log({ id, resultText: text });
              }
            } else {
              console.log({ id, resultText: text });
            }
          }
        } catch (e) {
          console.error('Anthropic assessment error', id, e);
        } finally {
          setAssessing((prev) => {
            const next = new Set(prev);
            next.delete(id);
            return next;
          });
        }
      }
    })();
  }, [items, triggeredIds]);

  const filteredItems = useMemo(() => {
    if (activeTab === 'all') return items;
    return items.filter((it) => {
      const t = String(it.type || it.interviewType || it.interview_type || it.category || it.job_id || '').toLowerCase();
      return activeTab === 'mock' ? t.includes('mock') || (!t.includes('screen') && !t.includes('job')) : t.includes('screen') || t.includes('job');
    });
  }, [items, activeTab]);

  const totals = useMemo(() => {
    const total = items.length;
    const practice = items.filter((it) => {
      const t = String(it.type || it.interviewType || it.interview_type || it.category || it.job_id || '').toLowerCase();
      return t.includes('mock') || (!t.includes('screen') && !t.includes('job'));
    }).length;
    const screening = items.filter((it) => {
      const t = String(it.type || it.interviewType || it.interview_type || it.category || it.job_id || '').toLowerCase();
      return t.includes('screen') || t.includes('job');
    }).length;
    const scores = items.map((it) => Number(it.score)).filter((n) => Number.isFinite(n));
    const avg = scores.length ? Math.round(scores.reduce((s, n) => s + n, 0) / scores.length) : 0;
    return { total, practice, screening, avg };
  }, [items]);

  const formatDate = (value?: any) => {
    if (!value) return '—';
    try {
      const d = new Date(value);
      if (isNaN(d.getTime())) return String(value);
      return d.toLocaleString();
    } catch {
      return String(value);
    }
  };

  const formatDateOnly = (value?: any) => {
    if (!value) return '—';
    try {
      const d = new Date(value);
      if (isNaN(d.getTime())) return String(value);
      return d.toLocaleDateString();
    } catch {
      return String(value);
    }
  };

  const formatTime = (value?: any) => {
    if (!value) return '—';
    try {
      const d = new Date(value);
      if (isNaN(d.getTime())) return '—';
      const hours = String(d.getHours()).padStart(2, '0');
      const minutes = String(d.getMinutes()).padStart(2, '0');
      return `${hours}:${minutes}`;
    } catch {
      return '—';
    }
  };

  // Extract a normalized list of document URLs from a history item
  const extractDocuments = (item: any): string[] => {
    const urls: string[] = [];
    const pushUrl = (u: any) => {
      if (typeof u === 'string' && u.trim()) urls.push(u.trim());
    };
    const doc = (item as any)?.document;
    const docs = (item as any)?.documents;
    if (Array.isArray(doc)) doc.forEach(pushUrl);
    else pushUrl(doc);
    if (Array.isArray(docs)) docs.forEach(pushUrl);
    else if (typeof docs === 'string' && docs.trim()) {
      try {
        const parsed = JSON.parse(docs);
        if (Array.isArray(parsed)) parsed.forEach(pushUrl);
        else pushUrl(docs);
      } catch {
        docs.split(/[\n,]/).map((s: string) => s.trim()).filter(Boolean).forEach(pushUrl);
      }
    }
    // de-duplicate
    return Array.from(new Set(urls));
  };

  const formatDuration = (start?: any, end?: any, minutes?: number) => {
    if (Number.isFinite(minutes)) return `${minutes} mins`;
    try {
      const s = new Date(start as any).getTime();
      const e = new Date(end as any).getTime();
      if (!isNaN(s) && !isNaN(e) && e > s) {
        const mins = Math.round((e - s) / 60000);
        return `${mins} mins`;
      }
    } catch { }
    return '—';
  };

  const parseScore = (score: any): number => {
    if (typeof score === 'number') {
      return Number.isFinite(score) && score >= 0 && score <= 100 ? Math.round(score) : 0;
    }
    if (typeof score === 'string') {
      // Handle formats like "75/100" or just "75"
      const match = score.match(/^(\d+(?:\.\d+)?)/);
      if (match) {
        const num = parseFloat(match[1]);
        if (Number.isFinite(num) && num >= 0 && num <= 100) {
          return Math.round(num);
        }
      }
    }
    // Default to 0 if score is invalid, null, undefined, or an object
    return 0;
  };

  const safeFeedbackText = (feedback: any): string => {
    if (!feedback) return '';
    if (typeof feedback === 'string') {
      // Replace any "[object Object]" occurrences with a clearer message
      return feedback.replace(/\[object Object\]/g, 'N/A (data format error)');
    }
    if (typeof feedback === 'object') {
      try {
        const jsonStr = JSON.stringify(feedback);
        return jsonStr.replace(/\[object Object\]/g, 'N/A (data format error)');
      } catch {
        return 'Unable to display feedback - data format error';
      }
    }
    return String(feedback);
  };

  const getTranscriptData = (item: HistoryItem) => {
    const transcript = (item as any)?.transcript || (item as any)?.interview_transcript || null;
    
    if (transcript?.transcript && Array.isArray(transcript.transcript)) {
      return transcript.transcript;
    }

    if (Array.isArray(transcript)) {
      return transcript;
    }

    if (transcript?.segments && Array.isArray(transcript.segments)) {
      return transcript.segments.map((s: any) => ({
        time: s.time || s.timestamp || '',
        speaker: s.speaker || 'unknown',
        message: s.text || s.message || s.content || ''
      }));
    }
    return [];
  };

  const formatTranscriptTime = (timeStr?: string) => {
    if (!timeStr) return '';
    try {
      const date = new Date(timeStr);
      if (isNaN(date.getTime())) return timeStr;
      return date.toLocaleString();
    } catch {
      return timeStr;
    }
  };

  const handleDownloadPdf = async (item: HistoryItem, transcriptData: any[]) => {
    const id = item.id ?? 'unknown';
    try {
      setDownloadingPdf(id);
      
      const title = item.title || item.interview_title || item.room_name || 'Interview';
      const company = item.company || item.companyName || '—';
      const interviewer = (item as any)?.transcript?.interviewer || item.interviewer || '—';
      const date = formatDate(item.endedAt || item.startedAt || item.createdAt || item.created_at);

      const TranscriptPdf = () => (
        <Document>
          <Page size="A4" style={pdfStyles.page}>
            <View style={pdfStyles.header}>
              <Text style={pdfStyles.title}>Interview Transcript</Text>
            </View>
            
            <View style={pdfStyles.infoSection}>
              <Text style={pdfStyles.infoRow}><Text style={pdfStyles.infoLabel}>Title:</Text> {title}</Text>
              <Text style={pdfStyles.infoRow}><Text style={pdfStyles.infoLabel}>Company:</Text> {company}</Text>
              <Text style={pdfStyles.infoRow}><Text style={pdfStyles.infoLabel}>Interviewer:</Text> {interviewer}</Text>
              <Text style={pdfStyles.infoRow}><Text style={pdfStyles.infoLabel}>Date:</Text> {date}</Text>
            </View>

            <View style={pdfStyles.divider} />

            <View style={pdfStyles.transcriptSection}>
              <Text style={pdfStyles.sectionTitle}>Transcript</Text>
              {transcriptData.map((entry, idx) => {
                const speaker = entry.speaker || 'unknown';
                const message = entry.message || entry.text || '';
                const time = formatTranscriptTime(entry.time || entry.timestamp);
                
                return (
                  <View key={idx} style={pdfStyles.transcriptEntry}>
                    <View style={pdfStyles.transcriptRow}>
                      <Text style={pdfStyles.speaker}>{speaker !== 'unknown' ? speaker : 'Speaker'}</Text>
                      <Text style={pdfStyles.message}>{message.length > 100 ? message.substring(0, 100) + '...' : message}</Text>
                      {time && <Text style={pdfStyles.timestamp}>{time}</Text>}
                    </View>
                  </View>
                );
              })}
            </View>
          </Page>
        </Document>
      );

      const blob = await pdf(<TranscriptPdf />).toBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `interview-transcript-${title.replace(/[^a-z0-9]/gi, '-').toLowerCase()}-${id}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Failed to generate PDF. Please try again.');
    } finally {
      setDownloadingPdf(null);
    }
  };

  const handleViewRecording = async (item: HistoryItem) => {
    const id = item.twilio_room_sid ?? 'unknown';
    if (!id || id === 'unknown') {
      toast.error('recording not found');
      return;
    }

    try {
      setLoadingRecording(id);
      
      const apiBaseUrl = (import.meta as any).env?.VITE_API_BASE_URL as string || 'http://localhost:3030';
      const url = `${apiBaseUrl}/api/interview-rooms/transcript?roomsid=${id}`;
      
      const response = await fetch(url, {
        method: 'GET',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch recordings: ${response.status}`);
      }

      const result = await response.json();
      
      if (!result.success || !result.data?.recordings || !Array.isArray(result.data.recordings)) {
        toast.error('No recordings found');
        return;
      }

      // Find the video recording (prefer video over audio)
      const videoRecording = result.data.recordings.find((rec: any) => rec.type === 'video' && rec.status === 'completed');
      const audioRecording = result.data.recordings.find((rec: any) => rec.type === 'audio' && rec.status === 'completed');
      
      const selectedRecording = videoRecording || audioRecording;

      if (!selectedRecording?.links?.media) {
        toast.error('No recording media available');
        return;
      }

      // Open inside modal player
      console.log('Selected recording:', selectedRecording,selectedRecording.links.media,id);
      setRecordingUrl(selectedRecording.links.media);
      setOpenRecordingId(id);
      
    } catch (error: any) {
      console.error('Error fetching recording:', error);
      toast.error(error?.message || 'Failed to load recording');
    } finally {
      setLoadingRecording(null);
    }
  };

  const handleDownloadDocument = async (item: HistoryItem, documentUrl: string, downloadKey?: string | number) => {
    const id = item.id ?? 'unknown';
    const key = downloadKey ?? id;
    try {
      setDownloadingDocument(key);
      
      // Fetch the document from the URL
      const response = await fetch(documentUrl, {
        method: 'GET',
      });

      if (!response.ok) {
        throw new Error(`Failed to download document: ${response.status}`);
      }

      // Get the blob data
      const blob = await response.blob();
      
      // Extract filename from URL or create a default one
      const urlParts = documentUrl.split('/');
      const filename = urlParts[urlParts.length - 1] || `interview-document-${id}`;
      
      // Create download link
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      toast.success('Document downloaded successfully');
    } catch (error: any) {
      console.error('Error downloading document:', error);
      toast.error(error?.message || 'Failed to download document');
    } finally {
      setDownloadingDocument(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl mb-2">Interview History</h1>
        <p className="text-muted-foreground">Review your past interviews and track your progress</p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Button
          variant={activeTab === 'all' ? 'default' : 'outline'}
          onClick={() => setActiveTab('all')}
          className={activeTab === 'all' ? 'bg-[#07A3D1] hover:bg-[#0689B3]' : ''}
        >
          All Interviews
        </Button>
        <Button
          variant={activeTab === 'mock' ? 'default' : 'outline'}
          onClick={() => setActiveTab('mock')}
          className={activeTab === 'mock' ? 'bg-[#07A3D1] hover:bg-[#0689B3]' : ''}
        >
          Practice Interviews
        </Button>
        <Button
          variant={activeTab === 'screening' ? 'default' : 'outline'}
          onClick={() => {setActiveTab('screening');toast.info('Coming soon')}}
          className={activeTab === 'screening' ? 'bg-[#07A3D1] hover:bg-[#0689B3]' : ''}
        >
          Job Interviews
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-6 bg-card border-border">
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-[#07A3D1]/10 rounded-lg">
              <FileText className="h-6 w-6 text-[#07A3D1]" />
            </div>
            <div>
              <div className="text-3xl">{loading ? '…' : totals.total}</div>
              <div className="text-sm text-muted-foreground">Total Interviews</div>
            </div>
          </div>
        </Card>

        <Card className="p-6 bg-card border-border">
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-green-500/10 rounded-lg">
              <Badge className="h-6 w-6 bg-green-500" />
            </div>
            <div>
              <div className="text-3xl">{loading ? '…' : totals.avg}</div>
              <div className="text-sm text-muted-foreground">Avg Score</div>
            </div>
          </div>
        </Card>

        <Card className="p-6 bg-card border-border">
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-[#FF7900]/10 rounded-lg">
              <Video className="h-6 w-6 text-[#FF7900]" />
            </div>
            <div>
              <div className="text-3xl">{loading ? '…' : totals.practice}</div>
              <div className="text-sm text-muted-foreground">Practice Interviews</div>
            </div>
          </div>
        </Card>

        <Card className="p-6 bg-card border-border">
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-purple-500/10 rounded-lg">
              <Briefcase className="h-6 w-6 text-purple-500" />
            </div>
            <div>
              <div className="text-3xl">{loading ? '…' : totals.screening}</div>
              <div className="text-sm text-muted-foreground">Job Interviews</div>
            </div>
          </div>
        </Card>
      </div>

      {error && (
        <Card className="p-4 bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300">
          {error}
        </Card>
      )}

      {!loading && !error && filteredItems.length === 0 && (
        <Card className="p-6 text-sm text-muted-foreground">No completed interviews found.</Card>
      )}

      <div className="space-y-6">
        {filteredItems.map((it, idx) => {
          const id = it.id ?? idx;
          const type = String(it.type || it.interviewType || it.interview_type || it.category || it.job_id || 'practice').toLowerCase();
          const title = it.title || it.interview_title || it.room_name || it.roomName || it.jobTitle || 'Interview';
          const company = it.company || it.companyName || it.organization || '—';
          const interviewer = it.interviewer || it.interviewerName || '—';
          const startedAt = it.startedAt || it.createdAt || it.created_at || it.startTime || it.started_at;
          const endedAt = it.endedAt || it.completedAt || it.completed_at || it.endTime || it.ended_at;
          const duration = formatDuration(startedAt, endedAt, it.durationMinutes);
          const score = Number(it.score);
          const topics: string[] = Array.isArray(it.topics)
            ? it.topics
            : Array.isArray((it as any).skills)
              ? (it as any).skills
              : Array.isArray((it as any).topicsCovered)
                ? (it as any).topicsCovered
                : [];

          const assessment = (it as any)?.interview_overview;
          const assessmentScores = assessment?.assessment_scores || {};
          const overallScore = assessment?.overall_score || `${score}%`;
          const overallFeedback = safeFeedbackText(assessment?.overall_feedback || '');
          const strengths = safeFeedbackText(assessment?.strengths || '');
          const areasForImprovement = safeFeedbackText(assessment?.areas_for_improvement || '');

          const parseList = (str: any) => {
            if (!str || typeof str !== 'string') return [];
            try {
              const parsed = JSON.parse(str);
              return Array.isArray(parsed) ? parsed : [];
            } catch {
              return str.split(/[,\n]/).map(s => s.trim()).filter(Boolean);
            }
          };

          const strengthsList = parseList(strengths);
          const improvementsList = parseList(areasForImprovement);

          return (
            <Card key={id} className="p-4 bg-card border-border relative">
              {assessing.has(id) && (
                <div className="absolute inset-0 bg-white/80 dark:bg-black/80 backdrop-blur-sm z-10 flex items-center justify-center rounded-lg">
                  <Card className="p-8 text-center max-w-sm">
                    <div className="flex flex-col items-center gap-4">
                      <Loader2 className="h-8 w-8 animate-spin text-[#07A3D1]" />
                      <div>
                        <p className="text-lg font-medium text-[#07A3D1]">Generating Assessment</p>
                        <p className="text-sm text-muted-foreground mt-2">
                          Analyzing interview transcript to create detailed evaluation...
                        </p>
                      </div>
                    </div>
                  </Card>
                </div>
              )}
              <div className="flex flex-col lg:flex-row lg:items-between lg:justify-between mb-4 gap-3">
                <div className="flex flex-col">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <Badge className={type.includes('mock') ? 'bg-[#07A3D1] text-white' : 'bg-purple-500 text-white'}>
                      {type.includes('practice') ? 'Practice Interview' : 'Job Interview'}
                    </Badge>
                    {Number.isFinite(score) && (
                      <Badge className={
                        score >= 90 ? 'bg-green-500 text-white' :
                          score >= 80 ? 'bg-[#FF7900] text-white' :
                            'bg-yellow-500 text-white'
                      }>
                        Score: {overallScore}
                      </Badge>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <h3 className="text-lg mb-0">{title}</h3>

                    <div className="flex gap-2 flex-wrap">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="border-[#07A3D1] text-[#07A3D1] h-8 text-xs flex items-center"
                        onClick={() => setOpenJobDetailsId(id)}
                      >
                        <Eye className="h-3.5 w-3.5 mr-1.5" />
                        Jobs Details
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="border-[#07A3D1] text-[#07A3D1] h-8 text-xs flex items-center"
                        onClick={() => {
                          const transcriptData = getTranscriptData(it);
                          if (transcriptData.length === 0) {
                            toast.error('No transcript available');
                          } else {
                            setOpenTranscriptId(id);
                          }
                        }}
                      >
                        <FileText className="h-3.5 w-3.5 mr-1.5" />
                        Transcript
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="border-[#07A3D1] text-[#07A3D1] h-8 text-xs flex items-center"
                        onClick={() => handleViewRecording(it)}
                        disabled={loadingRecording === id}
                      >
                        {loadingRecording === id ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                            Loading...
                          </>
                        ) : (
                          <>
                            <Video className="h-3.5 w-3.5 mr-1.5" />
                            Recording
                          </>
                        )}
                      </Button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3 text-sm text-muted-foreground mt-2">
                    <div className="flex items-center gap-1.5">
                      <Briefcase className="h-3.5 w-3.5" />
                      {company}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5" />
                      {interviewer}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatDateOnly(endedAt || startedAt)}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" />
                      {formatTime(endedAt || startedAt)}
                    </div>
                  </div>
                </div>
              </div>


              {!!topics.length && (
                <div className="mb-4">
                  <h4 className="text-sm mb-2">Topics Covered</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {topics.map((topic, index) => (
                      <Badge key={index} variant="outline" className="border-border text-xs py-0.5">
                        {topic}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {assessment && Object.keys(assessmentScores).length > 0 && (
                <div className="grid lg:grid-cols-2 gap-4">
                  <div>
                    {(() => {
                      const docUrls = extractDocuments(it);
                      if (docUrls.length > 0) {
                        return (
                          <div className="mb-6">
                            <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                              <FileText className="h-4 w-4 text-[#07A3D1]" />
                              Supported Documents
                            </h4>
                            <div className="space-y-2">
                              {docUrls.map((url, index) => {
                                const parts = String(url).split('/');
                                const fileName = parts[parts.length - 1] || `document-${index + 1}`;
                                const isDownloading = downloadingDocument === `${id}-${index}`;
                                return (
                                  <button
                                    key={`${id}-doc-${index}`}
                                    className="w-full text-left flex items-center gap-2 p-2 rounded-md border border-border hover:bg-muted/50 transition-colors group"
                                    onClick={() => handleDownloadDocument(it, url, `${id}-${index}`)}
                                    disabled={!!downloadingDocument}
                                  >
                                    {isDownloading ? (
                                      <Loader2 className="h-4 w-4 animate-spin text-[#07A3D1] flex-shrink-0" />
                                    ) : (
                                      <Download className="h-4 w-4 text-[#07A3D1] flex-shrink-0" />
                                    )}
                                    <span className="text-sm text-foreground truncate flex-1" title={fileName}>
                                      {fileName}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      }
                      return null;
                    })()}
                    <AssessmentScores
                      variant="compact"
                      scores={[
                        { category: 'technical', score: parseScore(assessmentScores.technical_skills), assessmentDate: formatDate(endedAt || startedAt) },
                        { category: 'behavioral', score: parseScore(assessmentScores.behavioral), assessmentDate: formatDate(endedAt || startedAt) },
                        { category: 'cultural', score: parseScore(assessmentScores.culture_fit), assessmentDate: formatDate(endedAt || startedAt) },
                        { category: 'experience', score: parseScore(assessmentScores.experience), assessmentDate: formatDate(endedAt || startedAt) },
                        { category: 'communication', score: parseScore(assessmentScores.communication), assessmentDate: formatDate(endedAt || startedAt) },
                        { category: 'problemSolving', score: parseScore(assessmentScores.problem_solving), assessmentDate: formatDate(endedAt || startedAt) }
                      ]}
                    />
                  </div>

                  <div>
                    <h4 className="text-sm mb-2">Overall Feedback</h4>
                    <p className="text-sm text-muted-foreground mb-3">{overallFeedback}</p>

                    {strengthsList.length > 0 && (
                      <div className="mb-3">
                        <h5 className="text-sm mb-1.5">Strengths</h5>
                        <ul className="space-y-0.5">
                          {strengthsList.map((strength, index) => (
                            <li key={index} className="text-sm text-muted-foreground flex items-start">
                              <span className="text-green-500 mr-2">•</span>
                              {strength}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {improvementsList.length > 0 && (
                      <div>
                        <h5 className="text-sm mb-1.5">Areas for Improvement</h5>
                        <ul className="space-y-0.5">
                          {improvementsList.map((area, index) => (
                            <li key={index} className="text-sm text-muted-foreground flex items-start">
                              <span className="text-[#FF7900] mr-2">•</span>
                              {area}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </Card>
          );
        })}

        {openTranscriptId !== null && (() => {
          const selectedItem = filteredItems.find((it, idx) => (it.id ?? idx) === openTranscriptId);
          if (!selectedItem) return null;
          
          const transcriptData = getTranscriptData(selectedItem);
          const title = selectedItem.title || selectedItem.interview_title || selectedItem.room_name || 'Interview';
          const company = selectedItem.company || selectedItem.companyName || '—';
          
          return (
            <Dialog open={openTranscriptId !== null} onOpenChange={(open) => !open && setOpenTranscriptId(null)}>
              <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
                <DialogHeader className="relative pr-12 pb-4">
                  <DialogTitle className="text-xl text-left">Interview Transcript</DialogTitle>
                  <DialogDescription className="mt-1.5 text-sm text-left">
                    {title} {company !== '—' && `• ${company}`}
                  </DialogDescription>
                  <div className="absolute top-6 right-12">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDownloadPdf(selectedItem, transcriptData)}
                      disabled={!!downloadingPdf || transcriptData.length === 0}
                      className="border-[#07A3D1] text-[#07A3D1] hover:bg-[#07A3D1] hover:text-white"
                    >
                      {downloadingPdf === openTranscriptId ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                          Generating...
                        </>
                      ) : (
                        <>
                          <Download className="h-3.5 w-3.5 mr-1.5" />
                          Download PDF
                        </>
                      )}
                    </Button>
                  </div>
                </DialogHeader>
                
                <div className="flex-1 overflow-y-auto mt-4 pr-2 max-h-[60vh] min-h-[300px] border-t border-border pt-4">
                  {transcriptData.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      No transcript data available.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {transcriptData.map((entry: any, idx: number) => {
                        const speaker = entry.speaker || 'unknown';
                        const message = entry.message || entry.text || entry.content || '';
                        const time = formatTranscriptTime(entry.time || entry.timestamp);
                        const isInterviewer = speaker && speaker.toLowerCase() !== 'unknown' && 
                          (speaker.toLowerCase().includes('interviewer') || speaker.toLowerCase().includes('bot'));
                        
                        return (
                          <div key={idx} className="flex items-center gap-3 py-2 border-b border-border last:border-0">
                            <span className={`text-sm font-semibold shrink-0 min-w-[80px] ${isInterviewer ? 'text-[#07A3D1]' : 'text-[#FF7900]'}`}>
                              {speaker && speaker !== 'unknown' ? speaker : 'Speaker'}
                            </span>
                            <p className="text-sm text-foreground flex-1 truncate whitespace-nowrap">{message}</p>
                            {time && (
                              <span className="text-xs text-muted-foreground shrink-0 whitespace-nowrap">{time}</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </DialogContent>
            </Dialog>
          );
        })()}

        {recordingUrl && (
            <Dialog open={recordingUrl !== null} onOpenChange={(open) => {
              if (!open) {
                setOpenRecordingId(null);
                setRecordingUrl('');
              }
            }}>
              <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
                <DialogHeader className="relative pr-12 pb-4">
                  <DialogTitle className="text-xl text-left">Recording</DialogTitle>
                  {/* <DialogDescription className="mt-1.5 text-sm text-left">
                    {title} {company !== '—' && `• ${company}`}
                  </DialogDescription> */}
                </DialogHeader>

                <div className="flex-1 overflow-y-auto mt-4 pr-2 space-y-4">
                  {!recordingUrl ? (
                    <div className="text-center py-8 text-muted-foreground">
                      Unable to load recording.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <video
                        className="w-full rounded border border-border"
                        src={recordingUrl}
                        controls
                        playsInline
                      />
                    </div>
                  )}
                </div>
              </DialogContent>
            </Dialog>
)}

        {openJobDetailsId !== null && (() => {
          const selectedItem = filteredItems.find((it, idx) => (it.id ?? idx) === openJobDetailsId);
          if (!selectedItem) return null;
          
          const item = selectedItem as any;
          const title = item.interview_title || item.title || item.job_title || 'Job Details';
          const level = item.level || '—';
          const description = item.description || '—';
          const skills = Array.isArray(item.skills) ? item.skills : [];
          const requirements = item.requirements || {};
          const location = item.location || '—';
          const department = item.department || '—';
          const benefits = item.benefits || {};
          
          return (
            <Dialog open={openJobDetailsId !== null} onOpenChange={(open) => !open && setOpenJobDetailsId(null)}>
              <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
                <DialogHeader className="pb-4">
                  <DialogTitle className="text-xl text-left">Job Details</DialogTitle>
                  <DialogDescription className="mt-1.5 text-sm text-left">
                    {title}
                  </DialogDescription>
                </DialogHeader>
                
                <div className="flex-1 overflow-y-auto mt-4 pr-2 space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold mb-2">Title</h3>
                    <p className="text-sm text-foreground">{title}</p>
                  </div>

                  {level !== '—' && (
                    <div>
                      <h3 className="text-lg font-semibold mb-2">Level</h3>
                      <p className="text-sm text-foreground">{level}</p>
                    </div>
                  )}

                  {description !== '—' && (
                    <div>
                      <h3 className="text-lg font-semibold mb-2">Description</h3>
                      <p className="text-sm text-foreground whitespace-pre-wrap">{description}</p>
                    </div>
                  )}

                  {skills.length > 0 && (
                    <div>
                      <h3 className="text-lg font-semibold mb-2">Skills</h3>
                      <div className="flex flex-wrap gap-2">
                        {skills.map((skill: string, index: number) => (
                          <Badge key={index} variant="outline" className="border-[#07A3D1] text-[#07A3D1]">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {Object.keys(requirements).length > 0 && (
                    <div>
                      <h3 className="text-lg font-semibold mb-2">Requirements</h3>
                      <div className="space-y-3">
                        {requirements.education && (
                          <div>
                            <h4 className="text-sm font-medium mb-1">Education</h4>
                            <p className="text-sm text-muted-foreground">{requirements.education}</p>
                          </div>
                        )}
                        {requirements.experience && (
                          <div>
                            <h4 className="text-sm font-medium mb-1">Experience</h4>
                            <p className="text-sm text-muted-foreground">{requirements.experience}</p>
                          </div>
                        )}
                        {Array.isArray(requirements.required_skills) && requirements.required_skills.length > 0 && (
                          <div>
                            <h4 className="text-sm font-medium mb-1">Required Skills</h4>
                            <div className="flex flex-wrap gap-2">
                              {requirements.required_skills.map((skill: string, index: number) => (
                                <Badge key={index} variant="outline" className="border-border text-xs">
                                  {skill}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                        {Array.isArray(requirements.preferred_skills) && requirements.preferred_skills.length > 0 && (
                          <div>
                            <h4 className="text-sm font-medium mb-1">Preferred Skills</h4>
                            <div className="flex flex-wrap gap-2">
                              {requirements.preferred_skills.map((skill: string, index: number) => (
                                <Badge key={index} variant="outline" className="border-green-500 text-green-600 dark:text-green-400 text-xs">
                                  {skill}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {location !== '—' && (
                    <div>
                      <h3 className="text-lg font-semibold mb-2">Location</h3>
                      <p className="text-sm text-foreground">{location}</p>
                    </div>
                  )}

                  {department !== '—' && (
                    <div>
                      <h3 className="text-lg font-semibold mb-2">Department</h3>
                      <p className="text-sm text-foreground">{department}</p>
                    </div>
                  )}

                  {Object.keys(benefits).length > 0 && (
                    <div>
                      <h3 className="text-lg font-semibold mb-2">Benefits</h3>
                      <div className="space-y-2">
                        {benefits.health_insurance && (
                          <div className="flex items-center gap-2">
                            <Badge className="bg-green-500 text-white">✓</Badge>
                            <span className="text-sm text-foreground">Health Insurance</span>
                          </div>
                        )}
                        {benefits.retirement_plan && (
                          <div className="flex items-center gap-2">
                            <Badge className="bg-green-500 text-white">✓</Badge>
                            <span className="text-sm text-foreground">Retirement Plan</span>
                          </div>
                        )}
                        {benefits.learning_stipend && (
                          <div className="flex items-center gap-2">
                            <Badge className="bg-green-500 text-white">✓</Badge>
                            <span className="text-sm text-foreground">Learning Stipend</span>
                          </div>
                        )}
                        {benefits.remote_option && (
                          <div className="flex items-center gap-2">
                            <Badge className="bg-green-500 text-white">✓</Badge>
                            <span className="text-sm text-foreground">Remote Work Option</span>
                          </div>
                        )}
                        {Array.isArray(benefits.other) && benefits.other.length > 0 && (
                          <div>
                            <h4 className="text-sm font-medium mb-1">Other Benefits</h4>
                            <ul className="list-disc list-inside space-y-1">
                              {benefits.other.map((benefit: string, index: number) => (
                                <li key={index} className="text-sm text-muted-foreground">{benefit}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </DialogContent>
            </Dialog>
          );
        })()}
      </div>
    </div>
  );
}
