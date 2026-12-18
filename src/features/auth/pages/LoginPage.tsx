import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button, Form, Input, Segmented } from 'antd';
import { showToast } from '@/shared/components/ui/composed/Toast.utils';
import { AuthLayout } from '@/shared/components/layout/AuthLayout';
import {
  useRequestOTPMutation,
  useLoginWithOTPMutation,
} from '../api/authApiSlice';
import { useAuth } from '../hooks/useAuth';
import { motion } from 'framer-motion';

const LoginPage = () => {
  const [loginMode, setLoginMode] = useState<'password' | 'otp'>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);

  const [isPasswordLoading, setIsPasswordLoading] = useState(false);

  const navigate = useNavigate();
  const { login: authLogin } = useAuth();

  const [requestOTP, { isLoading: isOtpRequestLoading }] = useRequestOTPMutation();
  const [loginWithOTP, { isLoading: isOtpLoginLoading }] = useLoginWithOTPMutation();

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const handlePasswordLogin = async () => {
    if (!email.trim()) {
      showToast({ severity: 'error', summary: 'Error', detail: 'Email is required', life: 3000 });
      return;
    }

    if (!emailRegex.test(email)) {
      showToast({
        severity: 'error',
        summary: 'Error',
        detail: 'Please enter a valid email address',
        life: 3000,
      });
      return;
    }

    if (!password.trim()) {
      showToast({
        severity: 'error',
        summary: 'Error',
        detail: 'Password is required',
        life: 3000,
      });
      return;
    }

    setIsPasswordLoading(true);
    try {
      await authLogin({ email, password });
      const savedUser = JSON.parse(localStorage.getItem('user') || 'null');
      const needsOnboarding =
        savedUser?.is_temporary_password === true || savedUser?.is_onboarded === false;
      if (needsOnboarding) {
        sessionStorage.setItem('newly_invited_user_onboarded', 'true');
      }
      navigate(needsOnboarding ? '/auth/onboarding-setup' : '/');
    } catch (err: unknown) {
      console.error('Login failed', err);
      showToast({
        severity: 'error',
        summary: 'Error',
        detail: (err as { data?: { message?: string } }).data?.message || 'Login failed',
        life: 3000,
      });
    } finally {
      setIsPasswordLoading(false);
    }
  };

  const handleRequestOTP = async () => {
    try {
      await requestOTP({ email }).unwrap();
      setOtpSent(true);
      showToast({
        severity: 'success',
        summary: 'Success',
        detail: 'OTP sent to your email!',
        life: 3000,
      });
    } catch (err: unknown) {
      console.error('OTP Request failed', err);
      showToast({
        severity: 'error',
        summary: 'Error',
        detail: (err as { data?: { message?: string } }).data?.message || 'Failed to send OTP',
        life: 3000,
      });
    }
  };

  const handleOtpLogin = async () => {
    try {
      const response = await loginWithOTP({ email, otp }).unwrap();
      if (response && response.token) {
        localStorage.setItem('token', response.token);
        localStorage.setItem('user', JSON.stringify(response.user));
        localStorage.setItem('aether_last_activity', String(Date.now()));
        window.location.href = '/';
      }
    } catch (err: unknown) {
      console.error('OTP Login failed', err);
      const errorMessage =
        (err as { data?: { message?: string } })?.data?.message || 'Invalid OTP or login failed';
      showToast({ severity: 'error', summary: 'Error', detail: errorMessage, life: 3000 });
    }
  };

  return (
    <AuthLayout
      title={loginMode === 'password' ? 'Welcome back' : 'Login with OTP'}
      subtitle={
        loginMode === 'password'
          ? 'PLEASE ENTER YOUR CREDENTIALS TO ACCESS YOUR WORKSPACE.'
          : "WE'LL SEND A SECURE CODE TO YOUR REGISTERED EMAIL."
      }>
      <div className="mb-6">
        <Segmented
          block
          size="large"
          value={loginMode}
          onChange={(val) => setLoginMode(val as 'password' | 'otp')}
          options={[
            { label: 'PASSWORD', value: 'password' },
            { label: 'SECURE OTP', value: 'otp' },
          ]}
        />
      </div>

      {loginMode === 'password' ? (
        <Form layout="vertical" onFinish={() => void handlePasswordLogin()} className="space-y-4">
          <Form.Item label="Work Email" required>
            <Input
              size="large"
              type="email"
              placeholder="e.g. agimonopoly@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Form.Item>

          <Form.Item label="Password" required style={{ marginBottom: 8 }}>
            <Input.Password
              size="large"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Form.Item>

          <div className="flex items-center justify-between pb-2">
            <Link
              to="/auth/forgot-password"
              title="Forgot Password"
              className="text-xs font-bold text-primary hover:underline">
              Forgot password?
            </Link>
          </div>

          <Button
            type="primary"
            htmlType="submit"
            block
            size="large"
            loading={isPasswordLoading}>
            GET STARTED
          </Button>
        </Form>
      ) : (
        <Form layout="vertical" onFinish={() => void handleOtpLogin()} className="space-y-4">
          <Form.Item label="Work Email" required>
            <Input
              size="large"
              type="email"
              placeholder="e.g. agimonopoly@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={otpSent}
              suffix={
                !otpSent ? (
                  <Button
                    type="primary"
                    size="small"
                    onClick={handleRequestOTP}
                    loading={isOtpRequestLoading}
                    disabled={!email}>
                    {isOtpRequestLoading ? 'SENDING...' : 'SEND CODE'}
                  </Button>
                ) : null
              }
            />
          </Form.Item>

          {otpSent && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <Form.Item label="Enter 6-digit OTP" required>
                <Input
                  size="large"
                  placeholder="000000"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  className="text-center text-2xl font-black tracking-[0.5em]"
                />
              </Form.Item>
            </motion.div>
          )}

          <Button
            type="primary"
            htmlType="submit"
            block
            size="large"
            disabled={!otpSent || !otp}
            loading={isOtpLoginLoading}>
            VERIFY & LOGIN
          </Button>

          {otpSent && (
            <Button
              type="link"
              block
              onClick={() => {
                setOtpSent(false);
                setOtp('');
              }}>
              Didn&apos;t receive code? Try again
            </Button>
          )}
        </Form>
      )}

      <div className="mt-10 pt-8 border-t border-border-subtle text-center">
        <p className="text-xs font-bold text-muted uppercase tracking-widest">
          New to Aetheradix?{' '}
          <Link to="/auth/signup" className="text-primary hover:underline ml-1">
            Request an Account
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
};

export default LoginPage;
