import React, { useState, useEffect } from 'react';
import { GoogleOAuthProvider, useGoogleLogin } from '@react-oauth/google';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { loginStart, loginSuccess, loginFailure } from '../store/authSlice';
import api from '../services/api';
import './GoogleAuthButton.css';

function PlainGoogleButton({ redirectPath = '/', isLoading, setIsLoading }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const startGoogleLogin = useGoogleLogin({
    scope: 'openid email profile',
    prompt: 'select_account',
    onSuccess: async (tokenResponse) => {
      if (!tokenResponse?.access_token) {
        dispatch(loginFailure('No Google access token returned. Please try again.'));
        return;
      }

      setIsLoading(true);
      dispatch(loginStart());

      try {
        const response = await api.post('/auth/google', {
          accessToken: tokenResponse.access_token
        });

        dispatch(loginSuccess(response.data));
        navigate(redirectPath, { replace: true });
      } catch (err) {
        console.error('[Google Login Error]', err);
        const msg = err.response?.data?.error || err.message || 'Google authentication failed.';
        dispatch(loginFailure(msg));
      } finally {
        setIsLoading(false);
      }
    },
    onError: () => {
      console.error('[Google Sign-In Error]');
      dispatch(loginFailure('Google Sign-In was cancelled or encountered an error.'));
    }
  });

  return (
    <button
      type="button"
      className="google-plain-btn"
      onClick={() => startGoogleLogin()}
      disabled={isLoading}
    >
      <svg className="google-g-svg" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
        <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
        <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
        <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
      </svg>
      <span>{isLoading ? 'Signing in with Google...' : 'Continue with Google'}</span>
    </button>
  );
}

function GoogleAuthButton({ redirectPath = '/' }) {
  const [clientId, setClientId] = useState(
    import.meta.env.VITE_GOOGLE_CLIENT_ID || 
    import.meta.env.GOOGLE_CLIENT_ID || 
    '220280867914-jc46hpuih04umftqsu396vi2pbhbmns3.apps.googleusercontent.com'
  );
  const [isLoading, setIsLoading] = useState(false);

  // If Client ID isn't in Vite frontend env, fetch it from backend /api/auth/google/config
  useEffect(() => {
    if (!clientId) {
      let isMounted = true;
      api.get('/auth/google/config')
        .then((res) => {
          if (isMounted && res.data?.clientId) {
            setClientId(res.data.clientId.trim());
          }
        })
        .catch((err) => {
          console.warn('[Google Auth Config Notice]', err.message);
        });
      return () => { isMounted = false; };
    }
  }, [clientId]);

  if (!clientId) {
    return (
      <div className="google-auth-placeholder" title="Add GOOGLE_CLIENT_ID or VITE_GOOGLE_CLIENT_ID to .env to activate Google OAuth">
        <span className="google-g-icon-fallback">G</span>
        <span>Google Sign-In (Save GOOGLE_CLIENT_ID in .env to activate)</span>
      </div>
    );
  }

  return (
    <div className="google-auth-wrapper">
      <GoogleOAuthProvider clientId={clientId}>
        <div className="google-btn-inner">
          <PlainGoogleButton
            redirectPath={redirectPath}
            isLoading={isLoading}
            setIsLoading={setIsLoading}
          />
        </div>
      </GoogleOAuthProvider>
      {isLoading && (
        <div className="google-auth-loading-banner">
          Authenticating with Google...
        </div>
      )}
    </div>
  );
}

export default GoogleAuthButton;
