import React, { useState, useEffect } from 'react';
import { VoiceTextInput } from '../VoiceTextInput';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { Plus, Trash2, Wand2, Loader2 } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { toast } from 'sonner';
import { capitalizeFirst } from '../../utils/string';

interface Step5Props {
  data: any;
  updateData: (data: any) => void;
  onNext: () => void;
  onBack: () => void;
  returnToProfile: boolean
}

export function Step5Narratives({ data, updateData, onNext, onBack, returnToProfile }: Step5Props) {
  const [additionalStories, setAdditionalStories] = useState(data.additionalStories || []);
  const [selectedWorkId, setSelectedWorkId] = useState<string>(data.workExperience?.[0]?.id || '');
  const [selectedEduId, setSelectedEduId] = useState<string>(data.education?.[0]?.id || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [generatingContent, setGeneratingContent] = useState<{ [key: string]: boolean }>({});

  const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL || "https://myndq-profile-backend.vercel.app";

  // Keep local stories in sync with mapped profile data
  useEffect(() => {
    setAdditionalStories(Array.isArray(data.additionalStories) ? data.additionalStories : []);
  }, [data.additionalStories]);

  const updateNarrative = (field: string, value: string) => {
    const narratives = { ...data.narratives };
    narratives[field] = value;
    updateData({ ...data, narratives });
    // No auto-save - only save when buttons are clicked
  };

  const getCharacterCount = (text: string): number => (text ? text.length : 0);

  const generateAIContent = async (
    field: 'personalInterests' | 'professionalPhilosophy',
    contextData: any
  ) => {
    setGeneratingContent((prev) => ({ ...prev, [field]: true }));
    try {
      const GEMINI_API_KEY = (import.meta as any).env?.VITE_GEMINI_API_KEY || "AIzaSyCXjXCkQjwraFvXM2NzPqYAibffcIpDsUU";
      const MODEL_NAME = "gemini-2.0-flash";

      let prompt = '';
      if (field === 'personalInterests') {
        prompt = `You are helping a user write a concise, authentic personal interests section for their professional profile.\n\nUser Context (may include work, education, skills):\n${JSON.stringify(contextData, null, 2)}\n\nWrite 1–2 short paragraphs (120–180 words) in first person about hobbies, volunteer work, community involvement, creative pursuits, or passions outside work, and briefly tie them to personal qualities (e.g., curiosity, discipline, teamwork). Avoid repetition and clichés.`;
      } else if (field === 'professionalPhilosophy') {
        prompt = `You are helping a user express a professional philosophy for their profile.\n\nUser Context (may include work, education, skills):\n${JSON.stringify(contextData, null, 2)}\n\nWrite 1–2 short paragraphs (120–180 words) in first person describing core values, work style, principles, and what makes them effective. Keep it specific, confident, and free of buzzword fluff.`;
      }

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.7, topK: 40, topP: 0.95, maxOutputTokens: 400 }
          })
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Gemini API error: ${response.status} - ${errorText}`);
        throw new Error('Failed to generate content');
      }

      const json = await response.json();
      const generatedText = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (!generatedText) throw new Error('No generated text received');

      updateNarrative(field, generatedText);
      toast.success('AI content generated');
    } catch (e: any) {
      console.error(e);
      toast.error(e?.message || 'Failed to generate content');
    } finally {
      setGeneratingContent((prev) => ({ ...prev, [field]: false }));
    }
  };

  const generateStoryContent = async (storyId: string) => {
    setGeneratingContent((prev) => ({ ...prev, [`story-content-${storyId}`]: true }));
    try {
      const GEMINI_API_KEY = (import.meta as any).env?.VITE_GEMINI_API_KEY || "AIzaSyCXjXCkQjwraFvXM2NzPqYAibffcIpDsUU";
      const MODEL_NAME = "gemini-2.0-flash";

      const prompt = `You are helping a user write a compelling professional story for their profile.\n\nUser Context (work experience, education, skills):\n${JSON.stringify({
        workExperience: data.workExperience || [],
        education: data.education || [],
        skills: data.skills || []
      }, null, 2)}\n\nWrite a professional story (200-300 words) in first person that showcases:\n- A specific challenge or project\n- Actions taken and skills demonstrated\n- Results achieved and lessons learned\n- How it shaped your professional growth\n\nMake it engaging, specific, and authentic. Focus on impact and personal development.`;

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.7, topK: 40, topP: 0.95, maxOutputTokens: 500 }
          })
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Gemini API error: ${response.status} - ${errorText}`);
        throw new Error('Failed to generate story content');
      }

      const json = await response.json();
      const generatedText = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (!generatedText) throw new Error('No generated text received');

      updateStory(storyId, 'content', capitalizeFirst(generatedText));
      toast.success('Story content generated');
    } catch (e: any) {
      console.error(e);
      toast.error(e?.message || 'Failed to generate story content');
    } finally {
      setGeneratingContent((prev) => ({ ...prev, [`story-content-${storyId}`]: false }));
    }
  };

  const generateWorkExperienceNarrative = async (workId: string) => {
    setGeneratingContent((prev) => ({ ...prev, [`work-narrative-${workId}`]: true }));
    try {
      const GEMINI_API_KEY = (import.meta as any).env?.VITE_GEMINI_API_KEY || "AIzaSyCXjXCkQjwraFvXM2NzPqYAibffcIpDsUU";
      const MODEL_NAME = "gemini-2.0-flash";

      const work = (data.workExperience || []).find((w: any) => w.id === workId);
      if (!work) throw new Error('Work experience not found');

      const prompt = `You are helping a user write a compelling work experience narrative for their profile.\n\nWork Experience Details:\n${JSON.stringify(work, null, 2)}\n\nUser Context (education, skills, other work):\n${JSON.stringify({
        education: data.education || [],
        skills: data.skills || [],
        otherWorkExperience: (data.workExperience || []).filter((w: any) => w.id !== workId)
      }, null, 2)}\n\nWrite a professional narrative (150-250 words) in first person that describes:\n- Key responsibilities and achievements in this role\n- Specific projects or challenges you tackled\n- Skills you developed or demonstrated\n- Impact you made on the organization or team\n- What you learned and how you grew professionally\n\nMake it specific, engaging, and authentic. Focus on concrete examples and measurable outcomes.`;

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.7, topK: 40, topP: 0.95, maxOutputTokens: 400 }
          })
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Gemini API error: ${response.status} - ${errorText}`);
        throw new Error('Failed to generate work experience narrative');
      }

      const json = await response.json();
      const generatedText = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (!generatedText) throw new Error('No generated text received');

      updateWorkNarrative(workId, capitalizeFirst(generatedText));
      toast.success('Work experience narrative generated');
    } catch (e: any) {
      console.error(e);
      toast.error(e?.message || 'Failed to generate work experience narrative');
    } finally {
      setGeneratingContent((prev) => ({ ...prev, [`work-narrative-${workId}`]: false }));
    }
  };

  const generateEducationNarrative = async (eduId: string) => {
    setGeneratingContent((prev) => ({ ...prev, [`edu-narrative-${eduId}`]: true }));
    try {
      const GEMINI_API_KEY = (import.meta as any).env?.VITE_GEMINI_API_KEY || "AIzaSyCXjXCkQjwraFvXM2NzPqYAibffcIpDsUU";
      const MODEL_NAME = "gemini-2.0-flash";

      const education = (data.education || []).find((e: any) => e.id === eduId);
      if (!education) throw new Error('Education not found');

      const prompt = `You are helping a user write a compelling education narrative for their profile.  
\nEducation Details:  
${JSON.stringify(education, null, 2)}  

User Context (work experience, skills, other education):  
${JSON.stringify({
        workExperience: data.workExperience || [],
        skills: data.skills || [],
        otherEducation: (data.education || []).filter((e) => e.id !== eduId)
      }, null, 2)}  

Write a professional narrative (120-200 words) in the first person that highlights:  
- Key learning experiences and academic achievements  
- Relevant projects, research, or coursework  
- Skills and knowledge gained  
- How this education prepared you for your career  
- Notable accomplishments or recognition received  

Ensure the narrative is specific, engaging, and authentic. Focus on how this education contributed to your professional development and how it shaped your career trajectory. Make it personalized, reflecting both academic and professional growth.`;

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.7, topK: 40, topP: 0.95, maxOutputTokens: 350 }
          })
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Gemini API error: ${response.status} - ${errorText}`);
        throw new Error('Failed to generate education narrative');
      }

      const json = await response.json();
      const generatedText = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (!generatedText) throw new Error('No generated text received');

      updateEducationNarrative(eduId, capitalizeFirst(generatedText));
      toast.success('Education narrative generated');
    } catch (e: any) {
      console.error(e);
      toast.error(e?.message || 'Failed to generate education narrative');
    } finally {
      setGeneratingContent((prev) => ({ ...prev, [`edu-narrative-${eduId}`]: false }));
    }
  };


  const saveToAPI = async (): Promise<boolean> => {
    if (isSaving) return false;

    setIsSaving(true);
    setSaveError(null);

    try {
      const payload = {
        accomplishments: data.narratives?.accomplishments || '',
        personal_interests: data.narratives?.personalInterests || '',
        professional_philosophy: data.narratives?.professionalPhilosophy || '',
        additional_stories: additionalStories.map(story => ({
          title: story.title,
          content: story.content,
          category: story.category || 'General'
        }))
      };

      const response = await fetch(`${API_BASE_URL}/api/profile/step/personal-narratives`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        let errorMessage = '';

        if (response.status === 401) {
          errorMessage = 'Authentication failed. Please sign in again.';
        } else if (response.status === 400) {
          errorMessage = 'Invalid data. Please check your input and try again.';
        } else if (response.status === 500) {
          errorMessage = 'Server error. Please try again later.';
        } else {
          errorMessage = errorData.error || `Failed to save narratives (${response.status})`;
        }

        setSaveError(errorMessage);
        toast.error(errorMessage);
        return false;
      }

      toast.success('Narratives saved successfully');
      setSaveError(null);
      return true;
    } catch (error: any) {
      const errorMessage = error.message || 'Failed to save narratives. Please check your connection and try again.';
      setSaveError(errorMessage);
      toast.error(errorMessage);
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const addStory = () => {
    const newStory = {
      id: Date.now().toString(),
      title: '',
      content: '',
      category: 'General'
    };
    const updated = [...additionalStories, newStory];
    setAdditionalStories(updated);
    updateData({ ...data, additionalStories: updated });
    // No auto-save - only save when buttons are clicked
  };

  const updateEducationNarrative = (id: string, value: string) => {
    const updatedEducation = (data.education || []).map((edu: any) =>
      edu.id === id ? { ...edu, narrative: value } : edu
    );
    updateData({ ...data, education: updatedEducation });
  };


  const updateWorkNarrative = (id: string, value: string) => {
    const updatedworkExperience = (data.workExperience || []).map((work: any) =>
      work.id == id ? { ...work, summary: value } : work
    );
    updateData({ ...data, workExperience: updatedworkExperience });
  };

  const updateStory = (id: string, field: 'title' | 'content', value: string) => {
    const updated = additionalStories.map((story: { id: string }) =>
      story.id === id ? { ...story, [field]: value } : story
    );
    setAdditionalStories(updated);
    updateData({ ...data, additionalStories: updated });
    // No auto-save - only save when buttons are clicked
  };

  const removeStory = (id: string) => {
    const updated = additionalStories.filter((story: { id: string }) => story.id !== id);
    setAdditionalStories(updated);
    updateData({ ...data, additionalStories: updated });
    // No auto-save - only save when buttons are clicked
  };

  const resetForm = () => {
    setAdditionalStories([]);
    updateData({
      ...data,
      narratives: {
        accomplishments: '',
        personalInterests: '',
        professionalPhilosophy: ''
      },
      // additionalStories: []
    });
  };

  const handleContinue = async () => {
    const saveSuccess = await saveToAPI();
    if (saveSuccess) {
      // Reset form before moving to next step
      resetForm();
      onNext();
    }
    // If save failed, stay on current page and show error
  };

  // Rely on profile GET mapping from parent; no extra GET needed here

  if (isLoading) {
    return (
      <div className="space-y-8">
        <div className="text-center mb-6">
          <h3 className="mb-2">Tell Your Professional Story</h3>
          <p className="text-muted-foreground">
            Share your experiences in your own words using text or voice input.
            These narratives help employers understand your unique value.
          </p>
        </div>
        <div className="text-center py-12">
          <div className="inline-flex items-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mr-3"></div>
            Loading your narratives...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="text-center mb-6">
        <h3 className="mb-2">Tell Your Professional Story</h3>
        <p className="text-muted-foreground">
          Share your experiences in your own words using text or voice input.
          These narratives help employers understand your unique value.
        </p>
      </div>

      {/* Additional Professional Stories */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h4>Additional Professional Stories</h4>
          <Button onClick={addStory} variant="outline" size="sm">
            <Plus className="w-4 h-4 mr-2" />
            Add Story
          </Button>
        </div>
        <p className="text-sm text-muted-foreground mb-4">
          Share other significant experiences, projects, challenges, or moments that shaped your professional journey.
        </p>

        {additionalStories.map((story: any, index: any) => (
          <div key={story.id || `story-${index}`} className="p-4 border rounded-lg mb-4">
            <div className="flex items-center justify-between mb-4">
              <h5>Story {index + 1}</h5>
              <Button
                onClick={() => removeStory(story.id)}
                variant="ghost"
                size="sm"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Story Title</Label>
                  <input
                    type="text"
                    value={story.title}
                    onChange={(e) => updateStory(story.id, 'title', capitalizeFirst(e.target.value))}
                    placeholder="Give your story a descriptive title"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label>Story Content</Label>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs ${getCharacterCount(story.content) > 5000 ? 'text-red-500' : 'text-gray-500'}`}>
                      {getCharacterCount(story.content)}/5000
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => generateStoryContent(story.id)}
                      disabled={generatingContent[`story-content-${story.id}`]}
                      className="text-xs"
                    >
                      {generatingContent[`story-content-${story.id}`] ? (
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
                  value={story.content}
                  onChange={(value) => updateStory(story.id, 'content', capitalizeFirst(value))}
                  placeholder="Tell your story... What happened? What did you learn? How did it impact your career?"
                  label=""
                />
                {getCharacterCount(story.content) > 5000 && (
                  <p className="text-xs text-red-500 mt-1">Character limit exceeded. Please reduce the text to 5000 characters or less.</p>
                )}
              </div>
            </div>
          </div>
        ))}

        {additionalStories.length === 0 && (
          <div className="text-center py-6 text-muted-foreground border rounded-lg">
            <p>No additional stories yet</p>
            <p className="text-sm">Add stories about projects, challenges, or key moments in your career</p>
          </div>
        )}
      </div>


      {/* Work Experience Narratives */}
      <div>
        <h4 className="mb-4">Work Experience Stories</h4>
        {data.workExperience && data.workExperience.length > 0 ? (
          <div className="mb-6 p-4 border rounded-lg">
            <div className="mb-3">
              <Label>Select Experience</Label>
              <Select value={selectedWorkId} onValueChange={(v) => setSelectedWorkId(v)}>
                <SelectTrigger className="mt-1 w-full">
                  <SelectValue placeholder="Choose a role" />
                </SelectTrigger>
                <SelectContent>
                  {data.workExperience.map((w: any, index: number) => (
                    <SelectItem key={w.id || `work-${index}`} value={w.id}>
                      {w.company} • {w.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {(() => {
              const work = (data.workExperience || []).find((w: any) => w.id === selectedWorkId) || data.workExperience[0];
              return (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Label>Experience Narrative</Label>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs ${getCharacterCount(work?.summary || '') > 5000 ? 'text-red-500' : 'text-gray-500'}`}>
                        {getCharacterCount(work?.summary || '')}/5000
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => generateWorkExperienceNarrative(work.id)}
                        disabled={generatingContent[`work-narrative-${work.id}`]}
                        className="text-xs"
                      >
                        {generatingContent[`work-narrative-${work.id}`] ? (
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
                    value={work?.summary || ''}
                    onChange={(value) => updateWorkNarrative(work.id, value)}
                    placeholder={`Tell us about your experience as ${work?.title || ''}. What were your key responsibilities, achievements, and learnings?`}
                    label=""
                  />
                  {getCharacterCount(work?.summary || '') > 5000 && (
                    <p className="text-xs text-red-500 mt-1">Character limit exceeded. Please reduce the text to 5000 characters or less.</p>
                  )}
                </div>
              );
            })()}
          </div>
        ) : (
          <p className="text-muted-foreground">No work experience added yet.</p>
        )}
      </div>

      {/* Education Narratives */}
      <div>
        <h4 className="mb-4">Education Stories</h4>
        {data.education && data.education.length > 0 ? (
          <div className="mb-6 p-4 border rounded-lg">
            <div className="mb-3">
              <Label>Select Education</Label>
              <Select value={selectedEduId} onValueChange={(v) => setSelectedEduId(v)}>
                <SelectTrigger className="mt-1 w-full">
                  <SelectValue placeholder="Choose an education" />
                </SelectTrigger>
                <SelectContent>
                  {data.education.map((e: any, index: number) => (
                    <SelectItem key={e.id || `edu-${index}`} value={e.id}>
                      {e.organization} • {e.courseType}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {(() => {
              const edu = (data.education || []).find((e: any) => e.id === selectedEduId) || data.education[0];
              return (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Label>Education Narrative</Label>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs ${getCharacterCount(edu?.narrative || '') > 5000 ? 'text-red-500' : 'text-gray-500'}`}>
                        {getCharacterCount(edu?.narrative || '')}/5000
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => generateEducationNarrative(edu.id)}
                        disabled={generatingContent[`edu-narrative-${edu.id}`]}
                        className="text-xs"
                      >
                        {generatingContent[`edu-narrative-${edu.id}`] ? (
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
                    value={edu?.narrative || ''}
                    onChange={(value) => updateEducationNarrative(edu.id, value)}
                    placeholder={`Share highlights from your education at ${edu?.organization || ''}. What projects, research, or experiences stood out?`}
                    label=""
                  />
                  {getCharacterCount(edu?.narrative || '') > 5000 && (
                    <p className="text-xs text-red-500 mt-1">Character limit exceeded. Please reduce the text to 5000 characters or less.</p>
                  )}
                </div>
              );
            })()}
          </div>
        ) : (
          <p className="text-muted-foreground">No education added yet.</p>
        )}
      </div>

      {/* Accomplishments and Honors */}
      {/* <div>
        <VoiceTextInput
          value={data.narratives?.accomplishments || ''}
          onChange={(value) => updateNarrative('accomplishments', capitalizeFirst(value))}
          placeholder="Share your professional accomplishments, awards, recognitions, certifications, or notable achievements that showcase your expertise and dedication."
          label="Accomplishments & Honors"
        />
      </div> */}

      {/* Personal Interests */}
      {/* <div>
        <div className="flex items-center justify-between mb-2">
          <Label>Things Outside of Work & Hobbies (Optional)</Label>
          <div className="flex items-center gap-2">
            <span className={`text-xs ${getCharacterCount(data.narratives?.personalInterests || '') > 5000 ? 'text-red-500' : 'text-gray-500'}`}>
              {getCharacterCount(data.narratives?.personalInterests || '')}/5000
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => generateAIContent('personalInterests', {
                personalInterests: data.narratives?.personalInterests || '',
                workExperience: data.workExperience || [],
                education: data.education || []
              })}
              className="text-xs"
            >
              {generatingContent['personalInterests'] ? (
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
          value={data.narratives?.personalInterests || ''}
          onChange={(value) => updateNarrative('personalInterests', capitalizeFirst(value))}
          placeholder="Tell us about your interests, hobbies, volunteer work, or activities outside of work. What drives your passion and creativity?"
          label=""
        />
        {getCharacterCount(data.narratives?.personalInterests || '') > 5000 && (
          <p className="text-xs text-red-500 mt-1">Character limit exceeded. Please reduce the text to 5000 characters or less.</p>
        )}
      </div> */}

      {/* Professional Philosophy */}
      {/* <div>
        <div className="flex items-center justify-between mb-2">
          <Label>Professional Philosophy (Optional)</Label>
          <div className="flex items-center gap-2">
            <span className={`text-xs ${getCharacterCount(data.narratives?.professionalPhilosophy || '') > 5000 ? 'text-red-500' : 'text-gray-500'}`}>
              {getCharacterCount(data.narratives?.professionalPhilosophy || '')}/5000
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => generateAIContent('professionalPhilosophy', {
                professionalPhilosophy: data.narratives?.professionalPhilosophy || '',
                workExperience: data.workExperience || [],
                education: data.education || []
              })}
              className="text-xs"
            >
              {generatingContent['professionalPhilosophy'] ? (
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
          value={data.narratives?.professionalPhilosophy || ''}
          onChange={(value) => updateNarrative('professionalPhilosophy', capitalizeFirst(value))}
          placeholder="What motivates you professionally? What are your core values, work philosophy, or what makes you unique as a professional?"
          label=""
        />
        {getCharacterCount(data.narratives?.professionalPhilosophy || '') > 5000 && (
          <p className="text-xs text-red-500 mt-1">Character limit exceeded. Please reduce the text to 5000 characters or less.</p>
        )}
      </div> */}

      {/* Error Display */}
      {saveError && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Save Failed</h3>
              <div className="mt-2 text-sm text-red-700">
                <p>{saveError}</p>
              </div>
              <div className="mt-3">
                <button
                  onClick={() => setSaveError(null)}
                  className="text-sm font-medium text-red-800 hover:text-red-600"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="flex space-x-4">
        <Button onClick={onBack} variant="outline" className="flex-1" disabled={returnToProfile || isSaving}>
          Back
        </Button>
        <Button onClick={handleContinue} className="flex-1" disabled={isSaving}>
          {isSaving ? 'Saving...' : 'Save & Continue'}
        </Button>
      </div>

      {isSaving && (
        <div className="text-center text-sm text-muted-foreground">
          <div className="inline-flex items-center">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary mr-2"></div>
            Saving your narratives...
          </div>
        </div>
      )}
    </div>
  );
}