import { AuthLayout } from '@/shared/components/layout/AuthLayout';
import { PhoneInput } from '@/shared/components/ui/composed/PhoneInput';
import { showToast } from '@/shared/components/ui/composed/Toast.utils';
import { validateCompositePhone } from '@/utils/countryCodes';
import { Button, Col, Form, Input, Row, Select } from 'antd';
import { useGetDepartmentsQuery, useRegisterMutation } from '../api/authApiSlice';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const SignupPage = () => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const navigate = useNavigate();
  const [register, { isLoading: isRegistering }] = useRegisterMutation();
  const { data: departmentsData, isLoading: isLoadingDepts } = useGetDepartmentsQuery({});

  const deptOptions = useMemo(
    () =>
      (departmentsData as { data?: { department_name: string }[] })?.data?.map((dep) => ({
        label: dep.department_name,
        value: dep.department_name,
      })) || [],
    [departmentsData]
  );

  const department = selectedDepartment || deptOptions[0]?.value || '';

  const getPasswordScore = (val: string) => {
    let score = 0;
    if (val.length >= 8) score++;
    if (/[A-Z]/.test(val)) score++;
    if (/[a-z]/.test(val)) score++;
    if (/[0-9]/.test(val)) score++;
    if (/[^A-Za-z0-9]/.test(val)) score++;
    return score;
  };
  const passwordScore = getPasswordScore(password);

  const passwordStrength = (() => {
    if (!password) return null;
    if (passwordScore <= 2) return { label: 'Weak', color: 'text-red-500' };
    if (passwordScore === 3 || passwordScore === 4) {
      return { label: 'Medium', color: 'text-yellow-500' };
    }
    return { label: 'Strong', color: 'text-green-600' };
  })();

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const handleSignup = async () => {
    if (!username.trim()) {
      showToast({
        severity: 'error',
        summary: 'Error',
        detail: 'Full name is required',
        life: 3000,
      });
      return;
    }

    if (!email.trim()) {
      showToast({
        severity: 'error',
        summary: 'Error',
        detail: 'Email is required',
        life: 3000,
      });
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

    if (!contactNumber.trim()) {
      showToast({
        severity: 'error',
        summary: 'Error',
        detail: 'Contact number is required',
        life: 3000,
      });
      return;
    }

    const phoneCheck = validateCompositePhone(contactNumber);
    if (!phoneCheck.valid) {
      showToast({
        severity: 'error',
        summary: 'Error',
        detail: phoneCheck.message || 'Enter a valid mobile number',
        life: 3000,
      });
      return;
    }

    if (password.length < 8) {
      showToast({
        severity: 'error',
        summary: 'Error',
        detail: 'Password must be at least 8 characters long',
        life: 3000,
      });
      return;
    }

    if (!/[A-Z]/.test(password)) {
      showToast({
        severity: 'error',
        summary: 'Error',
        detail: 'Password must contain at least one uppercase letter',
        life: 3000,
      });
      return;
    }

    if (!/[a-z]/.test(password)) {
      showToast({
        severity: 'error',
        summary: 'Error',
        detail: 'Password must contain at least one lowercase letter',
        life: 3000,
      });
      return;
    }

    if (!/[0-9]/.test(password)) {
      showToast({
        severity: 'error',
        summary: 'Error',
        detail: 'Password must contain at least one number',
        life: 3000,
      });
      return;
    }

    if (!/[^A-Za-z0-9]/.test(password)) {
      showToast({
        severity: 'error',
        summary: 'Error',
        detail: 'Password must contain at least one special character',
        life: 3000,
      });
      return;
    }

    if (password !== confirmPassword) {
      showToast({
        severity: 'error',
        summary: 'Error',
        detail: "Passwords don't match",
        life: 3000,
      });
      return;
    }

    try {
      await register({
        username,
        email,
        password,
        contact_number: contactNumber,
        department: department || 'Engineering',
      }).unwrap();

      setIsSuccess(true);
    } catch (err: unknown) {
      const error = err as { data?: { message?: string } };
      showToast({
        severity: 'error',
        summary: 'Error',
        detail: error.data?.message || 'Signup failed',
        life: 3000,
      });
      console.error('Signup failed', err);
    }
  };

  if (isSuccess) {
    return (
      <AuthLayout title="Account Created" subtitle="YOUR SECURE WORKSPACE IS NOW READY FOR USE.">
        <div className="text-center space-y-8 animate-in fade-in zoom-in duration-500 py-6">
          <div className="w-20 h-20 bg-emerald-500/10 rounded-[32px] flex items-center justify-center text-emerald-500 mx-auto mb-6">
            <i className="pi pi-check-circle text-4xl" />
          </div>
          <div className="space-y-4">
            <h2 className="text-2xl font-black text-foreground uppercase tracking-tight">
              Welcome Aboard!
            </h2>
            <p className="text-muted text-sm leading-relaxed max-w-xs mx-auto font-medium">
              Your employee account has been successfully registered. You can now sign in to access
              your ERP workspace.
            </p>
          </div>
          <Button
            type="primary"
            block
            size="large"
            onClick={() => navigate('/auth/login')}>
            GO TO LOGIN
          </Button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Create Your Account"
      subtitle="ENTER YOUR DETAILS TO REGISTER ON AETHERERP WORKSPACE.">
      <Form layout="vertical" onFinish={() => void handleSignup()} className="space-y-3">
        <Form.Item label="Full Name" required>
          <Input
            size="large"
            placeholder="e.g. Ameer Ismail"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </Form.Item>

        <Form.Item label="Work Email" required>
          <Input
            size="large"
            type="email"
            placeholder="e.g. agimonopoly@gmail.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Form.Item>

        <Row gutter={[12, 0]}>
          <Col xs={24} md={12}>
            <Form.Item style={{ marginBottom: 14 }}>
              <PhoneInput
                id="signup-phone"
                label="Contact Number"
                required
                value={contactNumber}
                onChange={setContactNumber}
                className="rounded-xl!"
              />
            </Form.Item>
          </Col>

          <Col xs={24} md={12}>
            <Form.Item label="Department" style={{ marginBottom: 14 }}>
              <Select
                size="large"
                value={department || undefined}
                options={deptOptions}
                onChange={(val) => setSelectedDepartment(val)}
                placeholder={isLoadingDepts ? 'Loading...' : 'Select Department'}
                loading={isLoadingDepts}
              />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item
          label="Create Password"
          required
          help={
            password && passwordStrength ? (
              <span className={`text-xs font-semibold ${passwordStrength.color}`}>
                Password strength: {passwordStrength.label}
              </span>
            ) : undefined
          }>
          <Input.Password
            size="large"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Form.Item>

        <Form.Item label="Confirm Password" required>
          <Input.Password
            size="large"
            placeholder="••••••••"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </Form.Item>

        <Button
          type="primary"
          htmlType="submit"
          block
          size="large"
          loading={isRegistering}
          className="mt-2">
          CREATE ACCOUNT
        </Button>
      </Form>

      <div className="mt-8 pt-6 border-t border-border-subtle text-center">
        <p className="text-sm text-muted font-medium">
          Already have an account?{' '}
          <Link to="/auth/login" className="text-primary font-black hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
};

export default SignupPage;
