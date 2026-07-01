import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export function LoginSuccess() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { user, getProfileMe } = useAuth();

  // useEffect(() => {
  //   // Optionally read uid from query string (for analytics/debug)
  //   const uid = params.get('uid');
  //   void (async () => {
  //     try {
  //       const profileResponse = await getProfileMe();
  //       const profileOrUser = profileResponse?.profile ?? profileResponse?.user ?? user;
  //       const onboardingCompleted = Boolean(profileOrUser?.onboardingCompleted || profileOrUser?.profileCompleted || profileOrUser?.isOnboardingComplete);
  //       if (onboardingCompleted) {
  //         navigate('/dashboard');
  //         return;
  //       }
  //       // Prefer explicit step index from backend if present
  //       const stepFromBackend = Number(
  //         profileOrUser?.onboardingStep ??
  //         profileOrUser?.nextStep ??
  //         profileOrUser?.incompleteStep
  //       );
  //       const stepFromQuery = Number(params.get('step'));
  //       const step = Number.isFinite(stepFromBackend) ? stepFromBackend : (Number.isFinite(stepFromQuery) ? stepFromQuery : 1);
  //       // Clamp to valid step range of SignupFlow (0-based: 0..8; 1 maps to Step1Identity)
  //       const clamped = Math.min(Math.max(step, 0), 8);
  //       navigate(`/?step=${clamped}`);
  //     } catch {
  //       // Fallback: if anything fails, go to dashboard to avoid blocking login
  //       navigate('/dashboard');
  //     }
  //   })();
  // }, [getProfileMe, navigate, params, user]);

  useEffect(() => {
    // Optionally read uid from query string (for analytics/debug)
    const uid = params.get('uid');
    void (async () => {
      try {
        if (!user) {
          await getProfileMe();
        }
      } finally {
        // Redirect to step 1 of the stepper form instead of dashboard
        navigate('/?step=1');
      }
    })();
  }, [getProfileMe, navigate, params, user]);
  return (
    <div className="max-w-md mx-auto text-center mt-20">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#FF7900] mx-auto mb-4"></div>
      <p className="text-gray-600">Signing you in…</p>
    </div>
  );
}


